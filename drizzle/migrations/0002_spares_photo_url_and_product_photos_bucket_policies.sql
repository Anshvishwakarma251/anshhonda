ALTER TABLE public.spares_stock ADD COLUMN IF NOT EXISTS photo_url text;

CREATE POLICY "staff can upload product photos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'product-photos' AND public.is_staff(auth.uid()));

CREATE POLICY "staff can update product photos"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'product-photos' AND public.is_staff(auth.uid()))
WITH CHECK (bucket_id = 'product-photos' AND public.is_staff(auth.uid()));

CREATE POLICY "staff can delete product photos"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'product-photos' AND public.is_staff(auth.uid()));

CREATE POLICY "anyone can view product photos"
ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'product-photos');