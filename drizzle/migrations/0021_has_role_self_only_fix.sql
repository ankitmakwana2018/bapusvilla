CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  )
  -- A deactivated account loses its role powers at once, even with a session still open.
  AND NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = _user_id AND is_active = false)
  -- A signed-in caller may only check their own role; server code (no signed-in user) may check anyone's.
  AND (auth.uid() IS NULL OR _user_id = auth.uid())
$function$;