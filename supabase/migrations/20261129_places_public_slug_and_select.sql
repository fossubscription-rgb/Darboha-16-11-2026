-- Public place URLs: readable slug + ID fallback; anon can read published rows.

ALTER TABLE public.places
  ADD COLUMN IF NOT EXISTS slug text;

CREATE UNIQUE INDEX IF NOT EXISTS places_slug_unique
  ON public.places (slug)
  WHERE slug IS NOT NULL AND btrim(slug) <> '';

CREATE OR REPLACE FUNCTION private.slugify_place_name(name text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT NULLIF(
    trim(both '-' from lower(
      regexp_replace(
        regexp_replace(coalesce(name, ''), '[^a-zA-Z0-9]+', '-', 'g'),
        '-+', '-', 'g'
      )
    )),
    ''
  );
$$;

DO $$
DECLARE
  r record;
  base text;
  candidate text;
  n int;
BEGIN
  FOR r IN
    SELECT id, name_en
    FROM public.places
    WHERE slug IS NULL OR btrim(slug) = ''
  LOOP
    base := private.slugify_place_name(r.name_en);
    IF base IS NULL THEN
      CONTINUE;
    END IF;
    candidate := base;
    n := 2;
    WHILE EXISTS (
      SELECT 1 FROM public.places p WHERE p.slug = candidate AND p.id <> r.id
    ) LOOP
      candidate := base || '-' || n::text;
      n := n + 1;
    END LOOP;
    UPDATE public.places SET slug = candidate WHERE id = r.id;
  END LOOP;
END $$;

DROP POLICY IF EXISTS places_select_published_public ON public.places;
CREATE POLICY places_select_published_public
  ON public.places
  FOR SELECT
  USING (status = 'published');
