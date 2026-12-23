CREATE TABLE public.property_review_notifications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
 read_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX property_review_notifications_user_created_idx ON public.property_review_notifications(user_id, created_at DESC, id DESC);
CREATE INDEX property_review_notifications_property_idx ON public.property_review_notifications(property_id);
GRANT SELECT, UPDATE(read_at) ON public.property_review_notifications TO authenticated;
GRANT ALL ON public.property_review_notifications TO service_role;
ALTER TABLE public.property_review_notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active admin reads own review alerts" ON public.property_review_notifications FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()) AND public.has_role((SELECT auth.uid()), 'admin'));
CREATE POLICY "Active admin marks own review alerts read" ON public.property_review_notifications FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid()) AND public.has_role((SELECT auth.uid()), 'admin')) WITH CHECK (user_id = (SELECT auth.uid()) AND public.has_role((SELECT auth.uid()), 'admin'));
CREATE FUNCTION public.notify_property_pending_review() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $function$
BEGIN
 IF NEW.status = 'pending' AND (OLD.status = 'approved' OR coalesce(OLD.is_published, false)) AND (NEW.status IS DISTINCT FROM OLD.status OR NEW.is_published IS DISTINCT FROM OLD.is_published) THEN
  INSERT INTO public.property_review_notifications(user_id, property_id)
  SELECT DISTINCT r.user_id, NEW.id FROM public.user_roles r JOIN public.profiles p ON p.id = r.user_id
  WHERE r.role IN ('admin','super_admin') AND p.is_active;
 END IF;
 RETURN NULL;
END
$function$;
REVOKE EXECUTE ON FUNCTION public.notify_property_pending_review() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER notify_property_pending_review AFTER UPDATE OF status, is_published ON public.properties FOR EACH ROW EXECUTE FUNCTION public.notify_property_pending_review();
CREATE FUNCTION public.my_dashboard_notifications() RETURNS TABLE(id uuid, read_at timestamptz, created_at timestamptz, booking_id uuid, guest_name text, check_in date, check_out date, status text, property_name text, type text, property_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $function$
 SELECT n.id,n.read_at,n.created_at,n.booking_id,n.guest_name,n.check_in,n.check_out,n.status,n.property_name,'booking_request'::text,NULL::uuid FROM public.my_notifications() n
 UNION ALL
 SELECT n.id,n.read_at,n.created_at,NULL::uuid,NULL::text,NULL::date,NULL::date,p.status,p.name,'property_pending_review'::text,p.id
 FROM public.property_review_notifications n JOIN public.properties p ON p.id = n.property_id
 WHERE n.user_id = auth.uid() AND public.has_role(auth.uid(), 'admin')
$function$;
REVOKE EXECUTE ON FUNCTION public.my_dashboard_notifications() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_dashboard_notifications() TO authenticated, service_role;