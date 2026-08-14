ALTER TABLE public.model_catalog ADD COLUMN IF NOT EXISTS photos text[] NOT NULL DEFAULT '{}'::text[];

UPDATE public.model_catalog
SET photos = ARRAY[photo_url]
WHERE photo_url IS NOT NULL AND photo_url <> '' AND cardinality(photos) = 0;