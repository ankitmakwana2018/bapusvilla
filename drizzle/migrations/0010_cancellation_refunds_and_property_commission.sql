ALTER TABLE public.properties ADD COLUMN commission_percentage numeric NOT NULL DEFAULT 0;
ALTER TABLE public.properties ADD CONSTRAINT properties_commission_percentage_range CHECK (commission_percentage >= 0 AND commission_percentage <= 100);

CREATE OR REPLACE FUNCTION public.protect_property_commission() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('service_role', 'postgres', 'supabase_admin') OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.commission_percentage := 0;
  ELSIF NEW.commission_percentage IS DISTINCT FROM OLD.commission_percentage THEN
    RAISE EXCEPTION 'Only an administrator can change the commission';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER protect_property_commission BEFORE INSERT OR UPDATE ON public.properties
FOR EACH ROW EXECUTE FUNCTION public.protect_property_commission();

ALTER TABLE public.bookings
  ADD COLUMN subtotal_amount numeric NOT NULL DEFAULT 0,
  ADD COLUMN tax_amount numeric NOT NULL DEFAULT 0,
  ADD COLUMN commission_percentage numeric NOT NULL DEFAULT 0,
  ADD COLUMN commission_amount numeric NOT NULL DEFAULT 0,
  ADD COLUMN refund_percentage numeric,
  ADD COLUMN refund_amount numeric,
  ADD COLUMN cancelled_at timestamptz,
  ADD COLUMN cancelled_by text;

UPDATE public.bookings
SET subtotal_amount = round(total_amount / 1.18), tax_amount = total_amount - round(total_amount / 1.18)
WHERE subtotal_amount = 0 AND total_amount > 0;

CREATE OR REPLACE FUNCTION public.price_new_room_booking()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE r public.room_types%ROWTYPE; n integer; i integer; remaining integer; allocations integer[] := '{}'; room_sum numeric := 0; night date; rate numeric; meal text; option jsonb; meal_price numeric; quantity integer; subtotal numeric; c numeric; owner_rate numeric; listed numeric; commission_sum numeric := 0;
BEGIN
  SELECT * INTO r FROM public.room_types WHERE id = NEW.room_type_id;
  IF NOT FOUND OR r.property_id <> NEW.property_id THEN RAISE EXCEPTION 'Select a valid room for this property'; END IF;
  IF NEW.check_out <= NEW.check_in THEN RAISE EXCEPTION 'Check-out must be after check-in'; END IF;
  IF NEW.guests_count < 1 OR NEW.room_count < 1 OR NEW.room_count > r.total_rooms THEN RAISE EXCEPTION 'Select a valid number of guests and rooms'; END IF;
  IF NEW.guests_count > (r.max_occupancy + 1) * NEW.room_count THEN RAISE EXCEPTION 'Only one extra guest is allowed per room. Add another room and split your guests.'; END IF;
  IF NEW.guests_count < NEW.room_count THEN RAISE EXCEPTION 'Each room must have at least one guest'; END IF;
  SELECT coalesce(commission_percentage, 0) INTO c FROM public.properties WHERE id = NEW.property_id;
  c := coalesce(c, 0);
  n := NEW.check_out - NEW.check_in;
  remaining := NEW.guests_count;
  FOR i IN 1..NEW.room_count LOOP
    allocations := array_append(allocations, (remaining + NEW.room_count - i) / (NEW.room_count - i + 1));
    remaining := remaining - allocations[i];
  END LOOP;
  NEW.guest_allocation := allocations;
  NEW.extra_bed_total := greatest(0, NEW.guests_count - r.max_occupancy * NEW.room_count) * r.extra_bed_price * n;
  FOR night IN SELECT generate_series(NEW.check_in::timestamp, (NEW.check_out - 1)::timestamp, interval '1 day')::date LOOP
    SELECT price INTO rate FROM public.room_pricing WHERE room_type_id = r.id AND start_date <= night AND end_date >= night ORDER BY created_at, id LIMIT 1;
    owner_rate := coalesce(rate, r.base_price);
    -- The listed nightly rate is the owner's rate plus the property's commission, in whole rupees.
    listed := CASE WHEN c > 0 THEN round(owner_rate * (100 + c) / 100) ELSE owner_rate END;
    room_sum := room_sum + listed * NEW.room_count;
    commission_sum := commission_sum + (listed - owner_rate) * NEW.room_count;
  END LOOP;
  IF EXISTS (SELECT 1 FROM unnest(NEW.selected_meals) AS m WHERE m IS NULL OR m NOT IN ('breakfast','lunch','dinner') OR coalesce((r.meal_options->m->>'available')::boolean, false) = false) THEN RAISE EXCEPTION 'A selected meal is not available for this room'; END IF;
  IF coalesce((r.meal_options->'breakfast'->>'available')::boolean, false) AND coalesce((r.meal_options->'breakfast'->>'price')::numeric, 0) = 0 THEN
    NEW.selected_meals := array_append(NEW.selected_meals, 'breakfast');
  END IF;
  NEW.selected_meals := ARRAY(SELECT DISTINCT m FROM unnest(NEW.selected_meals) AS m ORDER BY m);
  NEW.meal_total := 0;
  NEW.meal_details := '[]'::jsonb;
  quantity := NEW.guests_count * n;
  FOREACH meal IN ARRAY ARRAY['breakfast','lunch','dinner'] LOOP
    IF meal = ANY(NEW.selected_meals) THEN
      option := r.meal_options->meal;
      meal_price := coalesce((option->>'price')::numeric, 0);
      NEW.meal_total := NEW.meal_total + meal_price * quantity;
      NEW.meal_details := NEW.meal_details || jsonb_build_array(jsonb_build_object('meal', meal, 'price', meal_price, 'quantity', quantity, 'total', meal_price * quantity));
    END IF;
  END LOOP;
  subtotal := room_sum + NEW.extra_bed_total + NEW.meal_total;
  NEW.subtotal_amount := subtotal;
  NEW.tax_amount := round(subtotal * 0.18);
  NEW.total_amount := subtotal + NEW.tax_amount;
  NEW.commission_percentage := c;
  NEW.commission_amount := commission_sum;
  RETURN NEW;
END;
$function$;

-- Refund tier by time left before check-in (start of the check-in day, India time).
CREATE OR REPLACE FUNCTION public.booking_refund_percentage(_check_in date, _at timestamptz DEFAULT now()) RETURNS numeric
LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT CASE WHEN h > 360 THEN 100 WHEN h >= 168 THEN 50 WHEN h >= 48 THEN 30 ELSE 0 END::numeric
  FROM (SELECT extract(epoch FROM ((_check_in::timestamp AT TIME ZONE 'Asia/Kolkata') - _at)) / 3600 AS h) t
$$;

CREATE OR REPLACE FUNCTION public.cancel_booking_with_refund(_booking_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE b public.bookings%ROWTYPE; pct numeric; amt numeric;
BEGIN
  SELECT * INTO b FROM public.bookings WHERE id = _booking_id AND user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND OR b.status NOT IN ('pending', 'confirmed') THEN RAISE EXCEPTION 'Booking cannot be cancelled'; END IF;
  pct := public.booking_refund_percentage(b.check_in, now());
  amt := CASE WHEN b.payment_status = 'paid' THEN round(b.subtotal_amount * pct / 100) ELSE 0 END;
  UPDATE public.bookings SET status = 'cancelled', refund_percentage = pct, refund_amount = amt, cancelled_at = now(), cancelled_by = 'guest', updated_at = now() WHERE id = b.id;
  RETURN jsonb_build_object('refund_percentage', pct, 'refund_amount', amt, 'subtotal_amount', b.subtotal_amount, 'tax_amount', b.tax_amount, 'total_amount', b.total_amount, 'paid', b.payment_status = 'paid');
END $$;

CREATE OR REPLACE FUNCTION public.admin_cancel_booking(_booking_id uuid, _refund_percentage numeric) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE b public.bookings%ROWTYPE; amt numeric;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admin privileges required'; END IF;
  IF _refund_percentage IS NULL OR _refund_percentage < 0 OR _refund_percentage > 100 THEN RAISE EXCEPTION 'Refund percentage must be between 0 and 100'; END IF;
  SELECT * INTO b FROM public.bookings WHERE id = _booking_id FOR UPDATE;
  IF NOT FOUND OR b.status NOT IN ('pending', 'confirmed') THEN RAISE EXCEPTION 'Booking cannot be cancelled'; END IF;
  amt := CASE WHEN b.payment_status = 'paid' THEN round(b.subtotal_amount * _refund_percentage / 100) ELSE 0 END;
  UPDATE public.bookings SET status = 'cancelled', refund_percentage = _refund_percentage, refund_amount = amt, cancelled_at = now(), cancelled_by = 'admin', updated_at = now() WHERE id = b.id;
  RETURN jsonb_build_object('refund_percentage', _refund_percentage, 'refund_amount', amt, 'subtotal_amount', b.subtotal_amount, 'tax_amount', b.tax_amount, 'total_amount', b.total_amount, 'paid', b.payment_status = 'paid');
END $$;

REVOKE ALL ON FUNCTION public.cancel_booking_with_refund(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_cancel_booking(uuid, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_booking_with_refund(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_cancel_booking(uuid, numeric) TO authenticated;