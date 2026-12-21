CREATE OR REPLACE FUNCTION public.price_new_room_booking()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE r public.room_types%ROWTYPE; n integer; i integer; remaining integer; allocations integer[] := '{}'; room_sum numeric := 0; night date; rate numeric; meal text; option jsonb; meal_price numeric; quantity integer; subtotal numeric; c numeric; owner_rate numeric; listed numeric; commission_sum numeric := 0; extra_guests integer;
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
  -- Every listed unit price is the owner's price plus the property's commission, in whole rupees.
  extra_guests := greatest(0, NEW.guests_count - r.max_occupancy * NEW.room_count);
  listed := CASE WHEN c > 0 THEN round(r.extra_bed_price * (100 + c) / 100) ELSE r.extra_bed_price END;
  NEW.extra_bed_total := extra_guests * listed * n;
  commission_sum := commission_sum + extra_guests * (listed - r.extra_bed_price) * n;
  FOR night IN SELECT generate_series(NEW.check_in::timestamp, (NEW.check_out - 1)::timestamp, interval '1 day')::date LOOP
    SELECT price INTO rate FROM public.room_pricing WHERE room_type_id = r.id AND start_date <= night AND end_date >= night ORDER BY created_at, id LIMIT 1;
    owner_rate := coalesce(rate, r.base_price);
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
      owner_rate := coalesce((option->>'price')::numeric, 0);
      meal_price := CASE WHEN c > 0 THEN round(owner_rate * (100 + c) / 100) ELSE owner_rate END;
      NEW.meal_total := NEW.meal_total + meal_price * quantity;
      commission_sum := commission_sum + (meal_price - owner_rate) * quantity;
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

CREATE OR REPLACE FUNCTION public.cancel_booking_with_refund(_booking_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE b public.bookings%ROWTYPE; pct numeric; amt numeric;
BEGIN
  SELECT * INTO b FROM public.bookings WHERE id = _booking_id AND user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND OR b.status NOT IN ('pending', 'confirmed') THEN RAISE EXCEPTION 'Booking cannot be cancelled'; END IF;
  pct := public.booking_refund_percentage(b.check_in, now());
  -- 100% returns the price before tax (only tax is kept); lower tiers are a share of the full amount paid.
  amt := CASE WHEN b.payment_status <> 'paid' THEN 0 WHEN pct >= 100 THEN b.subtotal_amount ELSE round(b.total_amount * pct / 100) END;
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
  amt := CASE WHEN b.payment_status = 'paid' THEN round(b.total_amount * _refund_percentage / 100) ELSE 0 END;
  UPDATE public.bookings SET status = 'cancelled', refund_percentage = _refund_percentage, refund_amount = amt, cancelled_at = now(), cancelled_by = 'admin', updated_at = now() WHERE id = b.id;
  RETURN jsonb_build_object('refund_percentage', _refund_percentage, 'refund_amount', amt, 'subtotal_amount', b.subtotal_amount, 'tax_amount', b.tax_amount, 'total_amount', b.total_amount, 'paid', b.payment_status = 'paid');
END $$;