-- Guest alerts on booking updates
CREATE OR REPLACE FUNCTION public.notify_guest_booking_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.user_id IS NULL THEN RETURN NEW; END IF;
  BEGIN
    INSERT INTO public.notifications (user_id, booking_id, type)
    SELECT NEW.user_id, NEW.id, e.type
    FROM (VALUES
      ('booking_confirmed', NEW.status = 'confirmed' AND OLD.status IS DISTINCT FROM 'confirmed'),
      ('booking_cancelled', NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM 'cancelled'),
      ('booking_completed', NEW.status = 'completed' AND OLD.status IS DISTINCT FROM 'completed'),
      ('payment_received', NEW.payment_status = 'paid' AND OLD.payment_status IS DISTINCT FROM 'paid'),
      ('refund_processed', NEW.refund_status = 'processed' AND OLD.refund_status IS DISTINCT FROM 'processed')
    ) AS e(type, fired)
    WHERE e.fired AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = NEW.user_id);
  EXCEPTION WHEN OTHERS THEN
    -- An alert must never block the booking update itself.
    RAISE WARNING 'Guest booking notification failed: %', SQLERRM;
  END;
  RETURN NEW;
END $function$;

REVOKE EXECUTE ON FUNCTION public.notify_guest_booking_update() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_booking_notify_guest ON public.bookings;
CREATE TRIGGER on_booking_notify_guest
AFTER UPDATE ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.notify_guest_booking_update();

-- Own alerts, newest first, now with their type
DROP FUNCTION IF EXISTS public.my_notifications();
CREATE FUNCTION public.my_notifications()
RETURNS TABLE(id uuid, read_at timestamp with time zone, created_at timestamp with time zone, booking_id uuid, guest_name text, check_in date, check_out date, status text, property_name text, type text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT n.id, n.read_at, n.created_at, b.id, b.guest_name, b.check_in, b.check_out, b.status, p.name, n.type
  FROM public.notifications n
  JOIN public.bookings b ON b.id = n.booking_id
  JOIN public.properties p ON p.id = b.property_id
  WHERE n.user_id = auth.uid()
  ORDER BY n.created_at DESC, n.id DESC
$function$;

REVOKE EXECUTE ON FUNCTION public.my_notifications() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_notifications() TO authenticated, service_role;

-- The dashboard bell stays staff-only: booking requests and properties returned to review
CREATE OR REPLACE FUNCTION public.my_dashboard_notifications()
RETURNS TABLE(id uuid, read_at timestamp with time zone, created_at timestamp with time zone, booking_id uuid, guest_name text, check_in date, check_out date, status text, property_name text, type text, property_id uuid)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
 SELECT n.id,n.read_at,n.created_at,n.booking_id,n.guest_name,n.check_in,n.check_out,n.status,n.property_name,n.type,NULL::uuid
 FROM public.my_notifications() n WHERE n.type = 'booking_request'
 UNION ALL
 SELECT n.id,n.read_at,n.created_at,NULL::uuid,NULL::text,NULL::date,NULL::date,p.status,p.name,'property_pending_review'::text,p.id
 FROM public.property_review_notifications n JOIN public.properties p ON p.id = n.property_id
 WHERE n.user_id = auth.uid() AND public.has_role(auth.uid(), 'admin')
$function$;

-- Signed-in people read their own alerts and may only change read_at
REVOKE UPDATE ON public.notifications FROM authenticated;
GRANT SELECT ON public.notifications TO authenticated;
GRANT UPDATE (read_at) ON public.notifications TO authenticated;

CREATE INDEX IF NOT EXISTS notifications_user_unread_idx ON public.notifications (user_id, type) WHERE read_at IS NULL;