-- Run as privileged test data, never change real listings. All fixtures are removed.
DO $test$
DECLARE
  pid uuid := gen_random_uuid();
  rid uuid := gen_random_uuid();
  owner_id uuid;
  admin_id uuid;
  expected integer;
  actual integer;
BEGIN
  SELECT r.user_id INTO owner_id FROM public.user_roles r
  WHERE r.role = 'property_owner' AND NOT EXISTS (
    SELECT 1 FROM public.user_roles a WHERE a.user_id = r.user_id AND a.role IN ('admin', 'super_admin')
  ) LIMIT 1;
  IF owner_id IS NULL THEN RAISE EXCEPTION 'Test requires a non-admin property owner'; END IF;
  SELECT count(DISTINCT r.user_id), min(r.user_id::text)::uuid INTO expected, admin_id
  FROM public.user_roles r JOIN public.profiles p ON p.id = r.user_id
  WHERE r.role IN ('admin', 'super_admin') AND p.is_active;
  IF expected = 0 THEN RAISE EXCEPTION 'Test requires an active admin'; END IF;

  INSERT INTO public.properties(id, owner_id, name, address, city, country, status, is_published)
  VALUES(pid, owner_id, 'Review notification test', 'Test address', 'Test city', 'India', 'pending', false);
  IF EXISTS(SELECT 1 FROM public.property_review_notifications WHERE property_id = pid) THEN
    RAISE EXCEPTION 'New submissions must not create returned-to-review alerts';
  END IF;
  INSERT INTO public.room_types(id, property_id, name, base_price) VALUES(rid, pid, 'Test room', 1000);
  UPDATE public.properties SET status = 'approved', is_published = true WHERE id = pid;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated')::text, true);
  UPDATE public.room_types SET base_price = 1100 WHERE id = rid;
  IF NOT EXISTS(SELECT 1 FROM public.properties WHERE id = pid AND status = 'pending' AND NOT is_published) THEN
    RAISE EXCEPTION 'Owner price change must return property to pending';
  END IF;
  SELECT count(*) INTO actual FROM public.property_review_notifications WHERE property_id = pid;
  IF actual <> expected THEN RAISE EXCEPTION 'Expected one notification per active admin: % vs %', actual, expected; END IF;
  IF EXISTS(SELECT 1 FROM public.property_review_notifications n WHERE n.property_id = pid AND NOT EXISTS(
    SELECT 1 FROM public.user_roles r JOIN public.profiles p ON p.id = r.user_id
    WHERE r.user_id = n.user_id AND r.role IN ('admin','super_admin') AND p.is_active
  )) THEN RAISE EXCEPTION 'Non-admin or inactive recipient'; END IF;
  UPDATE public.room_types SET base_price = 1200 WHERE id = rid;
  SELECT count(*) INTO actual FROM public.property_review_notifications WHERE property_id = pid;
  IF actual <> expected THEN RAISE EXCEPTION 'Repeated pending saves must not duplicate alerts'; END IF;
  IF EXISTS(SELECT 1 FROM public.my_dashboard_notifications() WHERE property_id = pid) THEN
    RAISE EXCEPTION 'Owner must not receive property review notifications';
  END IF;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', admin_id, 'role', 'authenticated')::text, true);
  SELECT count(*) INTO actual FROM public.my_dashboard_notifications() WHERE property_id = pid AND type = 'property_pending_review';
  IF actual <> 1 THEN RAISE EXCEPTION 'Admin must see exactly their own alert'; END IF;

  UPDATE public.properties SET status = 'approved', is_published = false WHERE id = pid;
  UPDATE public.room_types SET base_price = 1300 WHERE id = rid;
  SELECT count(*) INTO actual FROM public.property_review_notifications WHERE property_id = pid;
  IF actual <> expected THEN RAISE EXCEPTION 'Admin price edit must not return property to review'; END IF;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated')::text, true);
  UPDATE public.room_types SET base_price = 1400 WHERE id = rid;
  SELECT count(*) INTO actual FROM public.property_review_notifications WHERE property_id = pid;
  IF actual <> expected * 2 THEN RAISE EXCEPTION 'A second review cycle must create fresh alerts'; END IF;
  PERFORM set_config('request.jwt.claims', '{}', true);
  DELETE FROM public.properties WHERE id = pid;
  RAISE NOTICE 'PASS: initial submission, owner price change, active-admin recipients, no duplicates, recipient isolation, admin edits and second review cycle';
END
$test$;