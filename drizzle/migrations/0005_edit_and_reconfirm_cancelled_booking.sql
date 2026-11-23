CREATE TRIGGER price_edited_room_booking BEFORE UPDATE OF room_type_id, check_in, check_out, guests_count, room_count, selected_meals ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.price_new_room_booking();
CREATE OR REPLACE FUNCTION public.edit_and_resume_my_booking(_booking_id uuid, _room_type_id uuid, _check_in date, _check_out date, _guests_count integer, _room_count integer, _selected_meals text[], _guest_name text, _guest_email text, _guest_phone text, _special_requests text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE b public.bookings%ROWTYPE;
BEGIN
  SELECT * INTO b FROM public.bookings WHERE id = _booking_id AND user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND OR b.status <> 'cancelled' OR b.payment_status <> 'pending' THEN RAISE EXCEPTION 'Only your cancelled, unpaid booking can be edited'; END IF;
  IF _check_in IS NULL OR _check_out IS NULL OR _check_in < current_date OR _check_out <= _check_in THEN RAISE EXCEPTION 'Please select valid future stay dates'; END IF;
  IF _guests_count IS NULL OR _room_count IS NULL OR _selected_meals IS NULL THEN RAISE EXCEPTION 'Guests, rooms and meal selections are required'; END IF;
  IF coalesce(trim(_guest_name), '') = '' OR coalesce(trim(_guest_email), '') = '' OR coalesce(trim(_guest_phone), '') = '' THEN RAISE EXCEPTION 'Please enter guest name, email and phone'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.room_types WHERE id = _room_type_id AND property_id = b.property_id) THEN RAISE EXCEPTION 'Select a room at the booked property'; END IF;
  UPDATE public.bookings SET room_type_id = _room_type_id, check_in = _check_in, check_out = _check_out, guests_count = _guests_count, room_count = _room_count, selected_meals = _selected_meals, guest_name = trim(_guest_name), guest_email = trim(_guest_email), guest_phone = trim(_guest_phone), special_requests = nullif(trim(_special_requests), ''), status = 'pending', updated_at = now() WHERE id = b.id;
END $$;
REVOKE ALL ON FUNCTION public.edit_and_resume_my_booking(uuid,uuid,date,date,integer,integer,text[],text,text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.edit_and_resume_my_booking(uuid,uuid,date,date,integer,integer,text[],text,text,text,text) TO authenticated;