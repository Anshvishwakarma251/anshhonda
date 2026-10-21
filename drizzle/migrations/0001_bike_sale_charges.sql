ALTER TABLE public.bike_sales
  ADD COLUMN ews numeric NOT NULL DEFAULT 0,
  ADD COLUMN insurance numeric NOT NULL DEFAULT 0,
  ADD COLUMN rto numeric NOT NULL DEFAULT 0;