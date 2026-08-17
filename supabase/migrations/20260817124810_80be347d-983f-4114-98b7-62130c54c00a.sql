ALTER TABLE public.service_bookings REPLICA IDENTITY FULL;
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.service_bookings;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;