DROP POLICY IF EXISTS "Authenticated users can upload property images" ON storage.objects;
CREATE POLICY "Users can upload property images to own folder" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'property-images' AND (auth.uid())::text = (storage.foldername(name))[1]);
DROP POLICY IF EXISTS "Users can update their own property images" ON storage.objects;
CREATE POLICY "Users can update their own property images" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'property-images' AND (auth.uid())::text = (storage.foldername(name))[1])
WITH CHECK (bucket_id = 'property-images' AND (auth.uid())::text = (storage.foldername(name))[1]);