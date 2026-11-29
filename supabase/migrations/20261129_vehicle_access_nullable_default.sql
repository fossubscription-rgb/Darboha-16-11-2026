-- Vehicle access must be chosen explicitly (UI “Select…”), not default 4WD.
ALTER TABLE public.places
  ALTER COLUMN vehicle_access DROP DEFAULT;

ALTER TABLE public.places
  ALTER COLUMN vehicle_access DROP NOT NULL;

ALTER TABLE public.places
  ALTER COLUMN vehicle_access SET DEFAULT NULL;

-- Clear silent four_wd defaults on unfinished places so analysts re-select.
UPDATE public.places
SET vehicle_access = NULL
WHERE status IN ('draft', 'awaiting_safety', 'needs_changes', 'rejected')
  AND vehicle_access = 'four_wd';
