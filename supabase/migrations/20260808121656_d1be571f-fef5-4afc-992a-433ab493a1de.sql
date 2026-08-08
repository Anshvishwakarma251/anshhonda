
-- 1. photo on bike stock
ALTER TABLE public.bike_stock ADD COLUMN IF NOT EXISTS photo_url text;

-- 2. staff helper
CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('owner','staff'));
$$;
REVOKE ALL ON FUNCTION public.is_staff(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated, service_role;

-- 3. new signups become customers (first user stays owner)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE user_count int;
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email), NEW.email)
  ON CONFLICT (id) DO NOTHING;

  SELECT count(*) INTO user_count FROM public.user_roles;
  IF user_count = 0 THEN
    INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, 'owner') ON CONFLICT DO NOTHING;
  ELSE
    INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, 'customer') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END; $$;

-- 4. lock staff-only tables to owner/staff
DO $$
DECLARE t text; p text;
BEGIN
  FOREACH t IN ARRAY ARRAY['bike_sales','bike_stock','customers','services','spare_sales','spares_stock'] LOOP
    FOR p IN SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename=t LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', p, t);
    END LOOP;
    EXECUTE format('CREATE POLICY "staff read %1$s" ON public.%1$I FOR SELECT TO authenticated USING (public.is_staff(auth.uid()))', t);
    EXECUTE format('CREATE POLICY "staff insert %1$s" ON public.%1$I FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()))', t);
    EXECUTE format('CREATE POLICY "staff update %1$s" ON public.%1$I FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()))', t);
    EXECUTE format('CREATE POLICY "staff delete %1$s" ON public.%1$I FOR DELETE TO authenticated USING (public.is_staff(auth.uid()))', t);
  END LOOP;
END $$;

-- 5. customer-safe bike catalog (no cost price)
CREATE OR REPLACE FUNCTION public.bike_catalog()
RETURNS TABLE (id uuid, model text, variant text, color text, price numeric, status text, photo_url text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT b.id, b.model, b.variant, b.color, b.price, b.status, b.photo_url
  FROM public.bike_stock b
  WHERE b.status = 'available'
  ORDER BY b.model;
$$;
REVOKE ALL ON FUNCTION public.bike_catalog() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bike_catalog() TO authenticated, service_role;

-- 6. service bookings
CREATE TABLE IF NOT EXISTS public.service_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  customer_name text NOT NULL,
  phone text NOT NULL,
  bike_model text NOT NULL,
  registration_no text,
  preferred_date date NOT NULL,
  complaints text,
  status text NOT NULL DEFAULT 'pending',
  staff_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_bookings TO authenticated;
GRANT ALL ON public.service_bookings TO service_role;

ALTER TABLE public.service_bookings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own bookings read" ON public.service_bookings FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_staff(auth.uid()));
CREATE POLICY "own bookings insert" ON public.service_bookings FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "bookings update" ON public.service_bookings FOR UPDATE TO authenticated
  USING (public.is_staff(auth.uid()) OR (auth.uid() = user_id AND status = 'pending'))
  WITH CHECK (public.is_staff(auth.uid()) OR auth.uid() = user_id);
CREATE POLICY "bookings delete" ON public.service_bookings FOR DELETE TO authenticated
  USING (public.is_staff(auth.uid()) OR (auth.uid() = user_id AND status = 'pending'));

CREATE TRIGGER service_bookings_touch BEFORE UPDATE ON public.service_bookings
  FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();
