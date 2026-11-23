GRANT SELECT ON public.room_pricing TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.room_pricing TO authenticated;
GRANT ALL ON public.room_pricing TO service_role;