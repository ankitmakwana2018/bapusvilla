-- ===== 1. Commission moves to an admin-only table =====
CREATE TABLE public.property_commissions (
  property_id uuid PRIMARY KEY REFERENCES public.properties(id) ON DELETE CASCADE,
  commission_percentage numeric NOT NULL DEFAULT 0 CHECK (commission_percentage >= 0 AND commission_percentage <= 100),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.property_commissions TO authenticated;
GRANT ALL ON public.property_commissions TO service_role;
ALTER TABLE public.property_commissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage property commissions" ON public.property_commissions FOR ALL TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

INSERT INTO public.property_commissions (property_id, commission_percentage)
SELECT id, commission_percentage FROM public.properties WHERE commission_percentage > 0;
UPDATE public.properties SET commission_percentage = 0 WHERE commission_percentage <> 0;
COMMENT ON COLUMN public.properties.commission_percentage IS 'DEPRECATED: replaced by property_commissions.commission_percentage (admin only); always 0';

-- Published properties are approved properties.
UPDATE public.properties SET status = 'approved' WHERE is_published AND status IS DISTINCT FROM 'approved';

CREATE OR REPLACE FUNCTION public.listed_amount(_amount numeric, _pct numeric)
 RETURNS numeric LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $$ SELECT CASE WHEN coalesce(_pct, 0) > 0 THEN round(_amount * (100 + _pct) / 100) ELSE _amount END $$;

-- ===== 2. Property approval fields are admin only =====
CREATE OR REPLACE FUNCTION public.protect_property_commission()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
BEGIN
  -- The commission lives in property_commissions (admin only); this column stays 0.
  NEW.commission_percentage := 0;
  IF current_user IN ('service_role', 'postgres', 'supabase_admin') OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.is_published := false; NEW.status := 'pending'; NEW.is_featured := false; NEW.rating := 0; NEW.review_count := 0;
    RETURN NEW;
  END IF;
  IF NEW.owner_id IS DISTINCT FROM OLD.owner_id OR NEW.status IS DISTINCT FROM OLD.status
     OR NEW.is_featured IS DISTINCT FROM OLD.is_featured OR NEW.rating IS DISTINCT FROM OLD.rating
     OR NEW.review_count IS DISTINCT FROM OLD.review_count THEN
    RAISE EXCEPTION 'Only an administrator can change a property''s approval, featured status or rating';
  END IF;
  IF NEW.is_published AND NOT coalesce(OLD.is_published, false) AND OLD.status IS DISTINCT FROM 'approved' THEN
    RAISE EXCEPTION 'This property is waiting for admin approval before it can be published';
  END IF;
  RETURN NEW;
END $function$;

-- ===== 3. Booking pricing reads the admin-only commission =====
CREATE OR REPLACE FUNCTION public.price_new_room_booking()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE r public.room_types%ROWTYPE; n integer; i integer; remaining integer; allocations integer[] := '{}'; room_sum numeric := 0; night date; rate numeric; meal text; option jsonb; meal_price numeric; quantity integer; subtotal numeric; c numeric; owner_rate numeric; listed numeric; commission_sum numeric := 0; extra_guests integer;
BEGIN
  SELECT * INTO r FROM public.room_types WHERE id = NEW.room_type_id;
  IF NOT FOUND OR r.property_id <> NEW.property_id THEN RAISE EXCEPTION 'Select a valid room for this property'; END IF;
  IF NEW.check_out <= NEW.check_in THEN RAISE EXCEPTION 'Check-out must be after check-in'; END IF;
  IF NEW.guests_count < 1 OR NEW.room_count < 1 OR NEW.room_count > r.total_rooms THEN RAISE EXCEPTION 'Select a valid number of guests and rooms'; END IF;
  IF NEW.guests_count > (r.max_occupancy + 1) * NEW.room_count THEN RAISE EXCEPTION 'Only one extra guest is allowed per room. Add another room and split your guests.'; END IF;
  IF NEW.guests_count < NEW.room_count THEN RAISE EXCEPTION 'Each room must have at least one guest'; END IF;
  SELECT commission_percentage INTO c FROM public.property_commissions WHERE property_id = NEW.property_id;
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

-- ===== 4. Booking rows: status, payment and guest input are checked on the server =====
CREATE OR REPLACE FUNCTION public.protect_booking_payment_fields()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
BEGIN
  IF current_user IN ('service_role', 'postgres', 'supabase_admin') THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.status := 'pending';
    NEW.payment_status := 'pending';
    NEW.razorpay_order_id := NULL; NEW.razorpay_payment_id := NULL; NEW.razorpay_refund_id := NULL;
    NEW.refund_status := NULL; NEW.refund_error := NULL; NEW.refunded_at := NULL;
    NEW.refund_amount := NULL; NEW.refund_percentage := NULL; NEW.cancelled_at := NULL; NEW.cancelled_by := NULL;
    IF NEW.check_in < (now() AT TIME ZONE 'Asia/Kolkata')::date THEN RAISE EXCEPTION 'Check-in cannot be in the past'; END IF;
    IF NOT EXISTS (SELECT 1 FROM public.properties WHERE id = NEW.property_id AND is_published) THEN RAISE EXCEPTION 'This property is not open for booking'; END IF;
    IF length(trim(coalesce(NEW.guest_name, ''))) = 0 OR length(NEW.guest_name) > 200 THEN RAISE EXCEPTION 'Please enter a valid guest name'; END IF;
    IF NEW.guest_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR length(NEW.guest_email) > 255 THEN RAISE EXCEPTION 'Please enter a valid email address'; END IF;
    IF length(coalesce(NEW.guest_phone, '')) > 30 OR length(coalesce(NEW.special_requests, '')) > 2000 THEN RAISE EXCEPTION 'Phone number or special requests are too long'; END IF;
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
  IF (NEW.payment_status IS DISTINCT FROM OLD.payment_status OR NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.property_id IS DISTINCT FROM OLD.property_id)
     AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only an administrator can change the payment status of a booking';
  END IF;
  RETURN NEW;
END $function$;

-- Owners reject and complete bookings through checked functions, not direct edits.
CREATE OR REPLACE FUNCTION public.reject_booking(_booking_id uuid)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE b public.bookings%ROWTYPE; is_admin boolean;
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_active) THEN RAISE EXCEPTION 'Please sign in'; END IF;
  is_admin := public.has_role(auth.uid(), 'admin');
  SELECT * INTO b FROM public.bookings WHERE id = _booking_id FOR UPDATE;
  IF NOT FOUND OR (NOT is_admin AND NOT EXISTS (SELECT 1 FROM public.properties WHERE id = b.property_id AND owner_id = auth.uid())) THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;
  IF b.status <> 'pending' THEN RAISE EXCEPTION 'Only a pending booking can be rejected'; END IF;
  IF b.payment_status <> 'pending' THEN RAISE EXCEPTION 'A paid booking must be cancelled by an administrator so the refund is handled'; END IF;
  UPDATE public.bookings SET status = 'cancelled', refund_percentage = 0, refund_amount = 0, refund_status = 'not_required', refund_error = NULL,
    cancelled_at = now(), cancelled_by = CASE WHEN is_admin THEN 'admin' ELSE 'owner' END, updated_at = now() WHERE id = b.id;
END $function$;

CREATE OR REPLACE FUNCTION public.complete_booking(_booking_id uuid)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE b public.bookings%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_active) THEN RAISE EXCEPTION 'Please sign in'; END IF;
  SELECT * INTO b FROM public.bookings WHERE id = _booking_id FOR UPDATE;
  IF NOT FOUND OR (NOT public.has_role(auth.uid(), 'admin') AND NOT EXISTS (SELECT 1 FROM public.properties WHERE id = b.property_id AND owner_id = auth.uid())) THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;
  IF b.status <> 'confirmed' THEN RAISE EXCEPTION 'Only a confirmed booking can be marked completed'; END IF;
  UPDATE public.bookings SET status = 'completed', updated_at = now() WHERE id = b.id;
END $function$;

-- ===== 5. Role-safe reads =====
-- Guests: their own bookings without the owner's price or the commission.
CREATE OR REPLACE FUNCTION public.my_bookings()
 RETURNS TABLE (id uuid, property_id uuid, room_type_id uuid, check_in date, check_out date, guests_count integer, room_count integer,
   guest_allocation integer[], selected_meals text[], extra_bed_total numeric, meal_details jsonb, meal_total numeric,
   total_amount numeric, subtotal_amount numeric, tax_amount numeric, original_total_amount numeric, discount_amount numeric,
   refund_percentage numeric, refund_amount numeric, refund_status text, status text, payment_status text,
   guest_name text, guest_email text, guest_phone text, special_requests text, created_at timestamptz, room_name text, property jsonb)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT b.id, b.property_id, b.room_type_id, b.check_in, b.check_out, b.guests_count, b.room_count,
    b.guest_allocation, b.selected_meals, b.extra_bed_total, b.meal_details, b.meal_total,
    b.total_amount, b.subtotal_amount, b.tax_amount, b.original_total_amount, b.discount_amount,
    b.refund_percentage, b.refund_amount, b.refund_status, b.status, b.payment_status,
    b.guest_name, b.guest_email, b.guest_phone, b.special_requests, b.created_at, rt.name,
    jsonb_build_object('name', p.name, 'city', p.city, 'country', p.country, 'state', p.state)
      || CASE WHEN b.payment_status = 'paid' THEN jsonb_build_object('address', p.address, 'zip_code', p.zip_code,
           'latitude', p.latitude, 'longitude', p.longitude, 'google_map_link', p.google_map_link,
           'contact_email', p.contact_email, 'contact_phone', p.contact_phone) ELSE '{}'::jsonb END
  FROM public.bookings b
  JOIN public.properties p ON p.id = b.property_id
  JOIN public.room_types rt ON rt.id = b.room_type_id
  WHERE b.user_id = auth.uid()
$function$;

-- Owners: bookings at their properties with only their own base amount.
CREATE OR REPLACE FUNCTION public.owner_bookings()
 RETURNS TABLE (id uuid, property_id uuid, room_type_id uuid, guest_name text, guest_email text, guest_phone text,
   check_in date, check_out date, guests_count integer, room_count integer, guest_allocation integer[], selected_meals text[],
   owner_amount numeric, status text, payment_status text, special_requests text, created_at timestamptz,
   property_name text, property_city text, property_state text, room_name text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT b.id, b.property_id, b.room_type_id, b.guest_name, b.guest_email, b.guest_phone,
    b.check_in, b.check_out, b.guests_count, b.room_count, b.guest_allocation, b.selected_meals,
    b.owner_amount, b.status, b.payment_status, b.special_requests, b.created_at,
    p.name, p.city, p.state, rt.name
  FROM public.bookings b
  JOIN public.properties p ON p.id = b.property_id
  JOIN public.room_types rt ON rt.id = b.room_type_id
  WHERE p.owner_id = auth.uid()
$function$;

-- Bell: the caller's own booking alerts with the few booking details it shows.
CREATE OR REPLACE FUNCTION public.my_notifications()
 RETURNS TABLE (id uuid, read_at timestamptz, created_at timestamptz, booking_id uuid, guest_name text, check_in date, check_out date, status text, property_name text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT n.id, n.read_at, n.created_at, b.id, b.guest_name, b.check_in, b.check_out, b.status, p.name
  FROM public.notifications n
  JOIN public.bookings b ON b.id = n.booking_id
  JOIN public.properties p ON p.id = b.property_id
  WHERE n.user_id = auth.uid()
$function$;

-- Public pages: listed prices only (owner price plus commission), never the parts.
CREATE OR REPLACE FUNCTION public.listed_rooms(_property_id uuid)
 RETURNS TABLE (id uuid, property_id uuid, name text, description text, base_price numeric, max_occupancy integer, bed_type text,
   room_size text, image_url text, total_rooms integer, extra_bed_price numeric, meal_options jsonb, created_at timestamptz)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT rt.id, rt.property_id, rt.name, rt.description, public.listed_amount(rt.base_price, c.pct), rt.max_occupancy, rt.bed_type,
    rt.room_size, rt.image_url, rt.total_rooms, public.listed_amount(rt.extra_bed_price, c.pct),
    coalesce((SELECT jsonb_object_agg(e.key, CASE WHEN jsonb_typeof(e.value -> 'price') = 'number'
        THEN jsonb_set(e.value, '{price}', to_jsonb(public.listed_amount((e.value ->> 'price')::numeric, c.pct))) ELSE e.value END)
      FROM jsonb_each(rt.meal_options) e), '{}'::jsonb),
    rt.created_at
  FROM public.room_types rt
  JOIN public.properties p ON p.id = rt.property_id
  CROSS JOIN LATERAL (SELECT coalesce((SELECT pc.commission_percentage FROM public.property_commissions pc WHERE pc.property_id = p.id), 0) AS pct) c
  WHERE rt.property_id = _property_id
    AND (p.is_published OR p.owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  ORDER BY rt.created_at, rt.id
$function$;

CREATE OR REPLACE FUNCTION public.listed_room_pricing(_property_id uuid)
 RETURNS TABLE (id uuid, room_type_id uuid, start_date date, end_date date, price numeric, label text, created_at timestamptz)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT rp.id, rp.room_type_id, rp.start_date, rp.end_date, public.listed_amount(rp.price, c.pct), rp.label, rp.created_at
  FROM public.room_pricing rp
  JOIN public.room_types rt ON rt.id = rp.room_type_id
  JOIN public.properties p ON p.id = rt.property_id
  CROSS JOIN LATERAL (SELECT coalesce((SELECT pc.commission_percentage FROM public.property_commissions pc WHERE pc.property_id = p.id), 0) AS pct) c
  WHERE rt.property_id = _property_id
    AND (p.is_published OR p.owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  ORDER BY rp.created_at, rp.id
$function$;

CREATE OR REPLACE FUNCTION public.listed_property_prices()
 RETURNS TABLE (property_id uuid, price_from numeric)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT p.id, min(public.listed_amount(rt.base_price, coalesce(pc.commission_percentage, 0)))
  FROM public.properties p
  JOIN public.room_types rt ON rt.property_id = p.id
  LEFT JOIN public.property_commissions pc ON pc.property_id = p.id
  WHERE p.is_published
  GROUP BY p.id
$function$;

-- Reports: computed for the caller only (admins: everything; owners: their properties, base amounts).
CREATE OR REPLACE FUNCTION public.booking_report(_from date, _to date, _basis text DEFAULT 'booked'::text)
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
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
      CASE WHEN me.is_admin THEN bk.commission_amount ELSE 0 END AS commission_amount,
      bk.check_in, bk.check_out, bk.room_count,
      p.name AS property_name, p.city, p.state, rt.name AS room_name,
      bk.payment_status IN ('paid', 'refunded') AS is_paid,
      bk.status = 'cancelled' AS is_cancelled,
      CASE WHEN _basis = 'checkin' THEN bk.check_in
           ELSE (bk.created_at AT TIME ZONE 'Asia/Kolkata')::date END AS report_date
    FROM public.bookings bk
    CROSS JOIN me
    JOIN public.properties p ON p.id = bk.property_id
    JOIN public.room_types rt ON rt.id = bk.room_type_id
    WHERE auth.uid() IS NOT NULL AND (me.is_admin OR p.owner_id = auth.uid())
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

-- ===== 6. Access rules =====
DROP POLICY IF EXISTS "Property owners can view their property bookings" ON public.bookings;
DROP POLICY IF EXISTS "Property owners can update their property bookings" ON public.bookings;
DROP POLICY IF EXISTS "Users can view their own bookings" ON public.bookings;

DROP POLICY IF EXISTS "Anyone can view room types" ON public.room_types;
DROP POLICY IF EXISTS "Owners can manage room types" ON public.room_types;
CREATE POLICY "Owners and admins manage room types" ON public.room_types FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = room_types.property_id AND p.owner_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = room_types.property_id AND p.owner_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)));

DROP POLICY IF EXISTS "Anyone can view room pricing" ON public.room_pricing;
DROP POLICY IF EXISTS "Owners can manage room pricing" ON public.room_pricing;
CREATE POLICY "Owners and admins manage room pricing" ON public.room_pricing FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.room_types rt JOIN public.properties p ON p.id = rt.property_id WHERE rt.id = room_pricing.room_type_id AND p.owner_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK (EXISTS (SELECT 1 FROM public.room_types rt JOIN public.properties p ON p.id = rt.property_id WHERE rt.id = room_pricing.room_type_id AND p.owner_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)));

DROP POLICY IF EXISTS "Owners can manage property images" ON public.property_images;
CREATE POLICY "Owners and admins manage property images" ON public.property_images FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_images.property_id AND p.owner_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_images.property_id AND p.owner_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)));

DROP POLICY IF EXISTS "Owners can manage property amenities" ON public.property_amenities;
CREATE POLICY "Owners and admins manage property amenities" ON public.property_amenities FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_amenities.property_id AND p.owner_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_amenities.property_id AND p.owner_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)));

-- Image files stay viewable by link; listing the bucket is limited to each uploader's own folder.
DROP POLICY IF EXISTS "Anyone can view property images" ON storage.objects;
CREATE POLICY "Users can list their own property images" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'property-images' AND (select auth.uid())::text = (storage.foldername(name))[1]);

-- ===== 7. Value checks =====
ALTER TABLE public.room_types ADD CONSTRAINT room_types_base_price_check CHECK (base_price >= 0);
ALTER TABLE public.room_types ADD CONSTRAINT room_types_max_occupancy_check CHECK (max_occupancy >= 1);
ALTER TABLE public.room_types ADD CONSTRAINT room_types_total_rooms_check CHECK (total_rooms >= 1);
ALTER TABLE public.room_pricing ADD CONSTRAINT room_pricing_price_check CHECK (price >= 0);
ALTER TABLE public.bookings ADD CONSTRAINT bookings_guests_count_check CHECK (guests_count >= 1);

-- ===== 8. Who may call what =====
REVOKE EXECUTE ON FUNCTION public.handle_new_user(), public.handle_user_email_change(), public.notify_booking_request(),
  public.price_new_room_booking(), public.protect_booking_payment_fields(), public.protect_profile_active_flag(),
  public.protect_property_commission(), public.update_updated_at_column(), public.validate_room_meals() FROM PUBLIC, anon, authenticated;
-- Old booking shortcuts the app no longer uses; resume could reopen a paid, refunded booking.
REVOKE EXECUTE ON FUNCTION public.resume_my_booking(uuid), public.cancel_my_booking(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.my_bookings(), public.owner_bookings(), public.my_notifications(), public.reject_booking(uuid),
  public.complete_booking(uuid), public.booking_report(date, date, text), public.confirm_booking(uuid, numeric, text),
  public.admin_cancel_booking(uuid, numeric), public.cancel_booking_with_refund(uuid),
  public.edit_and_resume_my_booking(uuid, uuid, date, date, integer, integer, text[], text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_bookings(), public.owner_bookings(), public.my_notifications(), public.reject_booking(uuid),
  public.complete_booking(uuid), public.booking_report(date, date, text), public.confirm_booking(uuid, numeric, text),
  public.admin_cancel_booking(uuid, numeric), public.cancel_booking_with_refund(uuid),
  public.edit_and_resume_my_booking(uuid, uuid, date, date, integer, integer, text[], text, text, text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.listed_rooms(uuid), public.listed_room_pricing(uuid), public.listed_property_prices(), public.listed_amount(numeric, numeric) TO anon, authenticated, service_role;