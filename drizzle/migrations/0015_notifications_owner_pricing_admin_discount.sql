ALTER TABLE public.bookings
  ADD COLUMN owner_amount numeric NOT NULL DEFAULT 0,
  ADD COLUMN original_total_amount numeric,
  ADD COLUMN discount_amount numeric NOT NULL DEFAULT 0,
  ADD COLUMN discount_reason text;

ALTER TABLE public.bookings DISABLE TRIGGER update_bookings_updated_at;
UPDATE public.bookings SET owner_amount = CASE WHEN subtotal_amount > 0 THEN subtotal_amount - commission_amount ELSE total_amount END;
ALTER TABLE public.bookings ENABLE TRIGGER update_bookings_updated_at;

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
  -- The owner's share is the price before commission and tax; repricing clears any admin discount.
  NEW.owner_amount := subtotal - commission_sum;
  NEW.original_total_amount := NULL;
  NEW.discount_amount := 0;
  NEW.discount_reason := NULL;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.protect_booking_payment_fields()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF current_user IN ('service_role', 'postgres', 'supabase_admin') THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.payment_status := 'pending';
    NEW.razorpay_order_id := NULL; NEW.razorpay_payment_id := NULL; NEW.razorpay_refund_id := NULL;
    NEW.refund_status := NULL; NEW.refund_error := NULL; NEW.refunded_at := NULL;
    NEW.refund_amount := NULL; NEW.refund_percentage := NULL; NEW.cancelled_at := NULL; NEW.cancelled_by := NULL;
    RETURN NEW;
  END IF;
  IF NEW.razorpay_order_id IS DISTINCT FROM OLD.razorpay_order_id
     OR NEW.razorpay_payment_id IS DISTINCT FROM OLD.razorpay_payment_id
     OR NEW.razorpay_refund_id IS DISTINCT FROM OLD.razorpay_refund_id
     OR NEW.refund_status IS DISTINCT FROM OLD.refund_status
     OR NEW.refund_error IS DISTINCT FROM OLD.refund_error
     OR NEW.refunded_at IS DISTINCT FROM OLD.refunded_at
     OR NEW.refund_amount IS DISTINCT FROM OLD.refund_amount
     OR NEW.refund_percentage IS DISTINCT FROM OLD.refund_percentage
     OR NEW.cancelled_at IS DISTINCT FROM OLD.cancelled_at
     OR NEW.cancelled_by IS DISTINCT FROM OLD.cancelled_by THEN
    RAISE EXCEPTION 'Payment and refund details can only be changed by the payment system';
  END IF;
  IF NEW.total_amount IS DISTINCT FROM OLD.total_amount
     OR NEW.subtotal_amount IS DISTINCT FROM OLD.subtotal_amount
     OR NEW.tax_amount IS DISTINCT FROM OLD.tax_amount
     OR NEW.commission_amount IS DISTINCT FROM OLD.commission_amount
     OR NEW.commission_percentage IS DISTINCT FROM OLD.commission_percentage
     OR NEW.owner_amount IS DISTINCT FROM OLD.owner_amount
     OR NEW.original_total_amount IS DISTINCT FROM OLD.original_total_amount
     OR NEW.discount_amount IS DISTINCT FROM OLD.discount_amount
     OR NEW.discount_reason IS DISTINCT FROM OLD.discount_reason THEN
    RAISE EXCEPTION 'Booking amounts can only be changed by the booking system';
  END IF;
  RETURN NEW;
END $function$;

-- Confirms a pending booking for an admin or the property's owner. Only an admin may lower the price;
-- the discount comes out of the commission, so the owner's amount is unchanged.
CREATE OR REPLACE FUNCTION public.confirm_booking(_booking_id uuid, _final_price numeric DEFAULT NULL, _discount_reason text DEFAULT NULL)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE b public.bookings%ROWTYPE; is_admin boolean; new_subtotal numeric;
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_active) THEN RAISE EXCEPTION 'Please sign in'; END IF;
  is_admin := public.has_role(auth.uid(), 'admin');
  SELECT * INTO b FROM public.bookings WHERE id = _booking_id FOR UPDATE;
  IF NOT FOUND OR (NOT is_admin AND NOT EXISTS (SELECT 1 FROM public.properties WHERE id = b.property_id AND owner_id = auth.uid())) THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;
  IF b.status <> 'pending' THEN RAISE EXCEPTION 'Only a pending booking can be confirmed'; END IF;
  IF _final_price IS NOT NULL AND _final_price <> b.total_amount THEN
    IF NOT is_admin THEN RAISE EXCEPTION 'Only an administrator can change the price'; END IF;
    IF b.payment_status = 'paid' THEN RAISE EXCEPTION 'A paid booking cannot be repriced'; END IF;
    IF _final_price <> round(_final_price) OR _final_price < 1 OR _final_price > b.total_amount THEN
      RAISE EXCEPTION 'Enter a whole-rupee price from 1 up to the current total';
    END IF;
    IF length(coalesce(_discount_reason, '')) > 300 THEN RAISE EXCEPTION 'Discount reason is too long'; END IF;
    new_subtotal := CASE WHEN b.tax_amount > 0 THEN round(_final_price / 1.18) ELSE _final_price END;
    UPDATE public.bookings SET status = 'confirmed',
      original_total_amount = b.total_amount, discount_amount = b.total_amount - _final_price,
      discount_reason = nullif(trim(_discount_reason), ''),
      total_amount = _final_price, subtotal_amount = new_subtotal, tax_amount = _final_price - new_subtotal,
      commission_amount = CASE WHEN b.subtotal_amount > 0 THEN new_subtotal - b.owner_amount ELSE b.commission_amount END,
      updated_at = now()
    WHERE id = b.id;
  ELSE
    UPDATE public.bookings SET status = 'confirmed', updated_at = now() WHERE id = b.id;
  END IF;
  SELECT * INTO b FROM public.bookings WHERE id = _booking_id;
  RETURN CASE WHEN is_admin
    THEN jsonb_build_object('status', b.status, 'total_amount', b.total_amount, 'subtotal_amount', b.subtotal_amount, 'tax_amount', b.tax_amount,
      'commission_amount', b.commission_amount, 'original_total_amount', b.original_total_amount, 'discount_amount', b.discount_amount, 'discount_reason', b.discount_reason)
    ELSE jsonb_build_object('status', b.status) END;
END $function$;
REVOKE EXECUTE ON FUNCTION public.confirm_booking(uuid, numeric, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.confirm_booking(uuid, numeric, text) TO authenticated, service_role;

-- Notifications for owners and admins
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'booking_request',
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_created_idx ON public.notifications (user_id, created_at DESC);
CREATE INDEX notifications_booking_id_idx ON public.notifications (booking_id);
GRANT SELECT, UPDATE (read_at) ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read their own notifications" ON public.notifications FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users mark their own notifications read" ON public.notifications FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.notify_booking_request()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status <> 'pending' OR (TG_OP = 'UPDATE' AND OLD.status = 'pending') THEN RETURN NEW; END IF;
  BEGIN
    INSERT INTO public.notifications (user_id, booking_id)
    SELECT DISTINCT r.u FROM (
      SELECT owner_id AS u FROM public.properties WHERE id = NEW.property_id
      UNION
      SELECT user_id FROM public.user_roles WHERE role = 'admin'
    ) r JOIN public.profiles p ON p.id = r.u AND p.is_active;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'Booking notification failed: %', SQLERRM;
  END;
  RETURN NEW;
END $function$;
CREATE TRIGGER notify_booking_request AFTER INSERT OR UPDATE OF status ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.notify_booking_request();

-- Profile email follows the confirmed sign-in email and cannot be edited directly.
CREATE OR REPLACE FUNCTION public.protect_profile_active_flag()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF current_user IN ('service_role', 'postgres', 'supabase_admin') THEN RETURN NEW; END IF;
  IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
    RAISE EXCEPTION 'Account status can only be changed by an administrator';
  END IF;
  IF NEW.email IS DISTINCT FROM OLD.email THEN
    RAISE EXCEPTION 'Change your email from Account Settings; it updates once the new address is confirmed';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_user_email_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.profiles SET email = NEW.email WHERE id = NEW.id AND email IS DISTINCT FROM NEW.email;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RETURN NEW;
END $function$;
CREATE TRIGGER on_auth_user_email_changed AFTER UPDATE OF email ON auth.users
  FOR EACH ROW WHEN (OLD.email IS DISTINCT FROM NEW.email) EXECUTE FUNCTION public.handle_user_email_change();

-- Reports: owners see their own base-price amounts; admins see full totals.
CREATE OR REPLACE FUNCTION public.booking_report(_from date, _to date, _basis text DEFAULT 'booked'::text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
WITH me AS (
  SELECT public.has_role(auth.uid(), 'admin'::public.app_role) AS is_admin
), f AS (
  SELECT x.*,
    CASE WHEN x.is_paid THEN x.total_amount ELSE 0 END AS gross,
    CASE WHEN x.is_paid AND x.is_cancelled THEN coalesce(x.refund_amount, 0) ELSE 0 END AS refund,
    CASE WHEN x.is_paid AND NOT x.is_cancelled THEN x.tax_amount ELSE 0 END AS tax,
    CASE WHEN x.is_paid AND NOT x.is_cancelled THEN x.commission_amount ELSE 0 END AS commission,
    CASE WHEN NOT x.is_paid AND NOT x.is_cancelled THEN x.total_amount ELSE 0 END AS unpaid,
    CASE WHEN x.is_cancelled THEN 0 ELSE greatest(x.check_out - x.check_in, 0) * x.room_count END AS room_nights
  FROM (
    SELECT bk.id, bk.property_id, bk.room_type_id, bk.status,
      CASE WHEN me.is_admin THEN bk.total_amount ELSE bk.owner_amount END AS total_amount,
      CASE WHEN me.is_admin THEN bk.refund_amount
           ELSE round(coalesce(bk.refund_amount, 0) * bk.owner_amount / nullif(bk.total_amount, 0)) END AS refund_amount,
      CASE WHEN me.is_admin THEN bk.tax_amount ELSE 0 END AS tax_amount,
      bk.commission_amount, bk.check_in, bk.check_out, bk.room_count,
      p.name AS property_name, p.city, p.state, rt.name AS room_name,
      bk.payment_status IN ('paid', 'refunded') AS is_paid,
      bk.status = 'cancelled' AS is_cancelled,
      CASE WHEN _basis = 'checkin' THEN bk.check_in
           ELSE (bk.created_at AT TIME ZONE 'Asia/Kolkata')::date END AS report_date
    FROM public.bookings bk
    CROSS JOIN me
    JOIN public.properties p ON p.id = bk.property_id
    JOIN public.room_types rt ON rt.id = bk.room_type_id
  ) x
  WHERE x.report_date BETWEEN _from AND _to
)
SELECT jsonb_build_object(
  'is_admin', (SELECT is_admin FROM me),
  'totals', (
    SELECT jsonb_build_object(
      'bookings', count(*),
      'cancelled', count(*) FILTER (WHERE is_cancelled),
      'paid_bookings', count(*) FILTER (WHERE is_paid),
      'room_nights', coalesce(sum(room_nights), 0),
      'gross', coalesce(sum(gross), 0),
      'refunds', coalesce(sum(refund), 0),
      'net', coalesce(sum(gross - refund), 0),
      'tax', coalesce(sum(tax), 0),
      'unpaid', coalesce(sum(unpaid), 0),
      'commission', CASE WHEN (SELECT is_admin FROM me) THEN coalesce(sum(commission), 0) END
    ) FROM f
  ),
  'by_month', coalesce((
    SELECT jsonb_agg(to_jsonb(m) ORDER BY m.month) FROM (
      SELECT to_char(date_trunc('month', report_date), 'YYYY-MM') AS month,
        count(*) AS bookings, coalesce(sum(room_nights), 0) AS room_nights,
        coalesce(sum(gross), 0) AS gross, coalesce(sum(refund), 0) AS refunds,
        coalesce(sum(gross - refund), 0) AS net
      FROM f GROUP BY 1
    ) m
  ), '[]'::jsonb),
  'by_property', coalesce((
    SELECT jsonb_agg(to_jsonb(r) ORDER BY r.net DESC, r.bookings DESC, r.property_id) FROM (
      SELECT property_id, property_name AS name, city, state,
        count(*) AS bookings, count(*) FILTER (WHERE is_cancelled) AS cancelled,
        coalesce(sum(room_nights), 0) AS room_nights,
        coalesce(sum(gross), 0) AS gross, coalesce(sum(refund), 0) AS refunds,
        coalesce(sum(gross - refund), 0) AS net,
        CASE WHEN (SELECT is_admin FROM me) THEN coalesce(sum(commission), 0) END AS commission
      FROM f GROUP BY property_id, property_name, city, state
    ) r
  ), '[]'::jsonb),
  'by_area', coalesce((
    SELECT jsonb_agg(to_jsonb(a) ORDER BY a.net DESC, a.bookings DESC, a.city) FROM (
      SELECT city, coalesce(state, '') AS state,
        count(DISTINCT property_id) AS properties, count(*) AS bookings,
        count(*) FILTER (WHERE is_cancelled) AS cancelled,
        coalesce(sum(room_nights), 0) AS room_nights,
        coalesce(sum(gross), 0) AS gross, coalesce(sum(refund), 0) AS refunds,
        coalesce(sum(gross - refund), 0) AS net
      FROM f GROUP BY city, coalesce(state, '')
    ) a
  ), '[]'::jsonb),
  'by_room', coalesce((
    SELECT jsonb_agg(to_jsonb(r) ORDER BY r.net DESC, r.bookings DESC, r.room_type_id) FROM (
      SELECT room_type_id, room_name AS name, property_name,
        count(*) AS bookings, coalesce(sum(room_nights), 0) AS room_nights,
        coalesce(sum(gross - refund), 0) AS net
      FROM f GROUP BY room_type_id, room_name, property_name
    ) r
  ), '[]'::jsonb),
  'by_status', coalesce((
    SELECT jsonb_agg(to_jsonb(s) ORDER BY s.bookings DESC, s.status) FROM (
      SELECT status, count(*) AS bookings, coalesce(sum(total_amount), 0) AS booked_value,
        coalesce(sum(gross - refund), 0) AS net
      FROM f GROUP BY status
    ) s
  ), '[]'::jsonb)
);
$function$;