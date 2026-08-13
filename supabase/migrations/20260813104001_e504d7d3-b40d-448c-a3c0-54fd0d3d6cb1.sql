CREATE TABLE public.model_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  model text NOT NULL,
  variant text,
  colors text[] NOT NULL DEFAULT '{}',
  price numeric,
  available boolean NOT NULL DEFAULT true,
  photo_url text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.model_catalog TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.model_catalog TO authenticated;
GRANT ALL ON public.model_catalog TO service_role;

ALTER TABLE public.model_catalog ENABLE ROW LEVEL SECURITY;

CREATE POLICY "auth read model_catalog" ON public.model_catalog
  FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "owner insert model_catalog" ON public.model_catalog
  FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'owner'::app_role));
CREATE POLICY "owner update model_catalog" ON public.model_catalog
  FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'owner'::app_role)) WITH CHECK (has_role(auth.uid(), 'owner'::app_role));
CREATE POLICY "owner delete model_catalog" ON public.model_catalog
  FOR DELETE TO authenticated USING (has_role(auth.uid(), 'owner'::app_role));

CREATE TRIGGER model_catalog_touch BEFORE UPDATE ON public.model_catalog
  FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

INSERT INTO public.model_catalog (model, variant, colors, available, sort_order) VALUES
  ('Honda SP 125', '125cc Bike', ARRAY['Black','Red','Grey','Blue'], true, 1),
  ('Honda Shine 100', '100cc Bike', ARRAY['Black','Red','Blue','Grey'], true, 2),
  ('Honda Shine 125', '125cc Bike', ARRAY['Black','Red','Grey','Blue'], true, 3),
  ('Honda Unicorn', '160cc Bike', ARRAY['Black','Grey','Red'], true, 4),
  ('Honda SP 160', '160cc Bike', ARRAY['Black','Red','Grey'], true, 5),
  ('Honda Hornet 2.0', '184cc Bike', ARRAY['Black','Red','Yellow'], true, 6),
  ('Honda Activa H-Smart', '110cc Scooter', ARRAY['Black','Grey','White','Blue'], true, 7),
  ('Honda Activa 125', '125cc Scooter', ARRAY['Black','Grey','Blue','Red'], true, 8),
  ('Honda Dio 125', '125cc Scooter', ARRAY['Black','Red','Yellow','Blue'], true, 9);