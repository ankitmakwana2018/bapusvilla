CREATE OR REPLACE FUNCTION public.review_owner_price_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE pid uuid;
BEGIN
  -- Server code and admins set prices freely; an owner's change on a live listing needs a fresh admin review.
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN RETURN NULL; END IF;
  IF TG_TABLE_NAME = 'room_types' THEN
    IF TG_OP = 'UPDATE' AND NEW.base_price = OLD.base_price AND NEW.extra_bed_price = OLD.extra_bed_price
       AND NEW.meal_options = OLD.meal_options AND NEW.property_id = OLD.property_id THEN
      RETURN NULL;
    END IF;
    pid := NEW.property_id;
  ELSIF TG_OP = 'DELETE' THEN
    SELECT property_id INTO pid FROM public.room_types WHERE id = OLD.room_type_id;
  ELSE
    IF TG_OP = 'UPDATE' AND NEW.price = OLD.price AND NEW.start_date = OLD.start_date
       AND NEW.end_date = OLD.end_date AND NEW.room_type_id = OLD.room_type_id THEN
      RETURN NULL;
    END IF;
    SELECT property_id INTO pid FROM public.room_types WHERE id = NEW.room_type_id;
  END IF;
  UPDATE public.properties SET is_published = false, status = 'pending' WHERE id = pid AND is_published;
  RETURN NULL;
END $function$;

REVOKE EXECUTE ON FUNCTION public.review_owner_price_change() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER review_owner_price_change AFTER INSERT OR UPDATE ON public.room_types
  FOR EACH ROW EXECUTE FUNCTION public.review_owner_price_change();
CREATE TRIGGER review_owner_price_change AFTER INSERT OR UPDATE OR DELETE ON public.room_pricing
  FOR EACH ROW EXECUTE FUNCTION public.review_owner_price_change();

CREATE OR REPLACE FUNCTION public.edit_and_resume_my_booking(_booking_id uuid, _room_type_id uuid, _check_in date, _check_out date, _guests_count integer, _room_count integer, _selected_meals text[], _guest_name text, _guest_email text, _guest_phone text, _special_requests text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE b public.bookings%ROWTYPE;
BEGIN
  SELECT * INTO b FROM public.bookings WHERE id = _booking_id AND user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND OR b.status <> 'cancelled' OR b.payment_status <> 'pending' THEN RAISE EXCEPTION 'Only your cancelled, unpaid booking can be edited'; END IF;
  -- Prices of an unpublished property may be waiting for admin review, so it cannot be repriced.
  IF NOT EXISTS (SELECT 1 FROM public.properties WHERE id = b.property_id AND is_published) THEN RAISE EXCEPTION 'This property is not open for booking'; END IF;
  IF _check_in IS NULL OR _check_out IS NULL OR _check_in < current_date OR _check_out <= _check_in THEN RAISE EXCEPTION 'Please select valid future stay dates'; END IF;
  IF _guests_count IS NULL OR _room_count IS NULL OR _selected_meals IS NULL THEN RAISE EXCEPTION 'Guests, rooms and meal selections are required'; END IF;
  IF coalesce(trim(_guest_name), '') = '' OR coalesce(trim(_guest_email), '') = '' OR coalesce(trim(_guest_phone), '') = '' THEN RAISE EXCEPTION 'Please enter guest name, email and phone'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.room_types WHERE id = _room_type_id AND property_id = b.property_id) THEN RAISE EXCEPTION 'Select a room at the booked property'; END IF;
  UPDATE public.bookings SET room_type_id = _room_type_id, check_in = _check_in, check_out = _check_out, guests_count = _guests_count, room_count = _room_count, selected_meals = _selected_meals, guest_name = trim(_guest_name), guest_email = trim(_guest_email), guest_phone = trim(_guest_phone), special_requests = nullif(trim(_special_requests), ''), status = 'pending', updated_at = now() WHERE id = b.id;
END $function$;