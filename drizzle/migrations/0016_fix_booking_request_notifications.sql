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
    SELECT DISTINCT r.u, NEW.id FROM (
      SELECT owner_id AS u FROM public.properties WHERE id = NEW.property_id
      UNION
      SELECT user_id FROM public.user_roles WHERE role = 'admin'
    ) r JOIN public.profiles p ON p.id = r.u AND p.is_active;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'Booking notification failed: %', SQLERRM;
  END;
  RETURN NEW;
END $function$;