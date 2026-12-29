-- Run as privileged test data on a throwaway booking; the booking and its alerts are removed at the end.
DO $test$
DECLARE
  bid uuid := gen_random_uuid();
  guest uuid; pid uuid; rid uuid; actual integer; kinds text[];
BEGIN
  SELECT p.id, rt.id INTO pid, rid FROM public.properties p JOIN public.room_types rt ON rt.property_id = p.id WHERE p.is_published LIMIT 1;
  IF pid IS NULL THEN RAISE EXCEPTION 'Test requires a published property with a room'; END IF;
  SELECT pr.id INTO guest FROM public.profiles pr WHERE pr.is_active AND pr.id <> (SELECT owner_id FROM public.properties WHERE id = pid)
    AND NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = pr.id AND r.role IN ('admin','super_admin')) LIMIT 1;
  IF guest IS NULL THEN RAISE EXCEPTION 'Test requires an active non-staff account'; END IF;

  INSERT INTO public.bookings(id, property_id, room_type_id, user_id, guest_name, guest_email, check_in, check_out, guests_count, room_count, selected_meals)
  VALUES(bid, pid, rid, guest, 'Guest alert test', 'guest-alert-test@example.com', current_date + 400, current_date + 401, 1, 1, '{}');
  IF EXISTS(SELECT 1 FROM public.notifications WHERE booking_id = bid AND user_id = guest) THEN RAISE EXCEPTION 'A new request must not alert the guest'; END IF;

  UPDATE public.bookings SET special_requests = 'none' WHERE id = bid;
  IF EXISTS(SELECT 1 FROM public.notifications WHERE booking_id = bid AND user_id = guest) THEN RAISE EXCEPTION 'An unrelated edit must not alert the guest'; END IF;

  UPDATE public.bookings SET status = 'confirmed' WHERE id = bid;
  UPDATE public.bookings SET status = 'confirmed', special_requests = 'again' WHERE id = bid;
  UPDATE public.bookings SET payment_status = 'paid' WHERE id = bid;
  UPDATE public.bookings SET status = 'completed' WHERE id = bid;
  UPDATE public.bookings SET status = 'cancelled', refund_status = 'pending' WHERE id = bid;
  UPDATE public.bookings SET refund_status = 'processed' WHERE id = bid;

  SELECT array_agg(type ORDER BY type), count(*) INTO kinds, actual FROM public.notifications WHERE booking_id = bid AND user_id = guest;
  IF kinds IS DISTINCT FROM ARRAY['booking_cancelled','booking_completed','booking_confirmed','payment_received','refund_processed'] THEN
    RAISE EXCEPTION 'Expected one alert per update, got %', kinds;
  END IF;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', guest, 'role', 'authenticated')::text, true);
  SELECT count(*) INTO actual FROM public.my_notifications() WHERE booking_id = bid;
  IF actual <> 5 THEN RAISE EXCEPTION 'Guest must see their five alerts, saw %', actual; END IF;
  IF EXISTS(SELECT 1 FROM public.my_dashboard_notifications() WHERE booking_id = bid) THEN RAISE EXCEPTION 'Guest alerts must stay out of the dashboard bell'; END IF;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', (SELECT owner_id FROM public.properties WHERE id = pid), 'role', 'authenticated')::text, true);
  IF EXISTS(SELECT 1 FROM public.my_notifications() WHERE booking_id = bid AND type <> 'booking_request') THEN RAISE EXCEPTION 'Another person must not see the guest alerts'; END IF;
  PERFORM set_config('request.jwt.claims', '{}', true);

  DELETE FROM public.bookings WHERE id = bid;
  RAISE NOTICE 'PASS: one alert per booking update, none for unrelated edits, visible only to the guest, hidden from the dashboard bell';
END
$test$;
