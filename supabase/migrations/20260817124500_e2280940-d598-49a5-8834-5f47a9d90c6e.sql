ALTER TABLE public.shop_settings ADD COLUMN IF NOT EXISTS daily_booking_limit integer NOT NULL DEFAULT 10;

CREATE OR REPLACE FUNCTION public.booking_day_status(_date date)
RETURNS TABLE(day date, booked integer, capacity integer, is_full boolean)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT _date,
         (SELECT count(*)::int FROM public.service_bookings b
           WHERE b.preferred_date = _date AND b.status <> 'cancelled'),
         COALESCE((SELECT s.daily_booking_limit FROM public.shop_settings s WHERE s.id = 1), 10),
         (SELECT count(*) FROM public.service_bookings b
           WHERE b.preferred_date = _date AND b.status <> 'cancelled')
           >= COALESCE((SELECT s.daily_booking_limit FROM public.shop_settings s WHERE s.id = 1), 10);
$$;

REVOKE ALL ON FUNCTION public.booking_day_status(date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.booking_day_status(date) TO authenticated;