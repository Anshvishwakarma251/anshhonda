CREATE OR REPLACE FUNCTION public.sync_service_booking_customer()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  normalized_phone text;
  existing_customer_id uuid;
  service_note text;
BEGIN
  normalized_phone := right(regexp_replace(coalesce(NEW.phone, ''), '[^0-9]', '', 'g'), 10);
  service_note := 'Service booking: ' || NEW.bike_model ||
    CASE WHEN nullif(btrim(coalesce(NEW.registration_no, '')), '') IS NOT NULL
      THEN ' | Registration: ' || btrim(NEW.registration_no) ELSE '' END ||
    ' | Preferred date: ' || to_char(NEW.preferred_date, 'DD Mon YYYY') ||
    CASE WHEN nullif(btrim(coalesce(NEW.complaints, '')), '') IS NOT NULL
      THEN ' | Complaint: ' || btrim(NEW.complaints) ELSE '' END;

  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(normalized_phone, 0));

  SELECT c.id
    INTO existing_customer_id
    FROM public.customers AS c
   WHERE normalized_phone <> ''
     AND right(regexp_replace(coalesce(c.phone, ''), '[^0-9]', '', 'g'), 10) = normalized_phone
   ORDER BY c.created_at ASC
   LIMIT 1
   FOR UPDATE;

  IF existing_customer_id IS NULL THEN
    INSERT INTO public.customers (name, phone, notes, created_by)
    VALUES (NEW.customer_name, NEW.phone, service_note, NEW.user_id);
  ELSE
    UPDATE public.customers
       SET notes = concat_ws(E'\n\n', nullif(btrim(notes), ''), service_note)
     WHERE id = existing_customer_id;
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.sync_service_booking_customer() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS service_bookings_sync_customer ON public.service_bookings;
CREATE TRIGGER service_bookings_sync_customer
AFTER INSERT ON public.service_bookings
FOR EACH ROW
EXECUTE FUNCTION public.sync_service_booking_customer();