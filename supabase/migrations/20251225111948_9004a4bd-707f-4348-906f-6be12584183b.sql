-- Add RLS policies to prevent privilege escalation on user_roles table

-- Policy: Users can self-assign non-admin roles (property_owner or guest only)
CREATE POLICY "Users can self-assign non-admin roles"
ON public.user_roles
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id 
  AND role IN ('property_owner', 'guest')
);

-- Policy: Prevent all role updates (roles are immutable once assigned)
CREATE POLICY "Prevent role updates"
ON public.user_roles
FOR UPDATE
TO authenticated
USING (false);

-- Policy: Prevent role deletion (roles cannot be removed by users)
CREATE POLICY "Prevent role deletion"
ON public.user_roles
FOR DELETE
TO authenticated
USING (false);

-- Create admin-only function for role management
CREATE OR REPLACE FUNCTION public.admin_assign_role(target_user_id UUID, target_role app_role)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only admins can assign roles via this function
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admin privileges required';
  END IF;
  
  INSERT INTO public.user_roles (user_id, role)
  VALUES (target_user_id, target_role)
  ON CONFLICT (user_id, role) DO NOTHING;
END;
$$;

-- Grant execute permission on the function
GRANT EXECUTE ON FUNCTION public.admin_assign_role(UUID, app_role) TO authenticated;