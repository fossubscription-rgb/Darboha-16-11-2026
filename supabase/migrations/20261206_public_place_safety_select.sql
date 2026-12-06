-- Allow anon to read Safety highlights for published places only
-- (public /places detail page). Draft/ready/etc. stay admin-only.

DROP POLICY IF EXISTS place_safety_select_published_public ON public.place_safety;
CREATE POLICY place_safety_select_published_public
  ON public.place_safety
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.places p
      WHERE p.id = place_safety.place_id
        AND p.status = 'published'
    )
  );
