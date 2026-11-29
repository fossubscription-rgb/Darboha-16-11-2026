-- Public bucket so marketing place pages and admin previews can render without signed URLs.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'place-photos',
  'place-photos',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS place_photos_select_public ON storage.objects;
DROP POLICY IF EXISTS place_photos_insert_admin ON storage.objects;
DROP POLICY IF EXISTS place_photos_update_admin ON storage.objects;
DROP POLICY IF EXISTS place_photos_delete_admin ON storage.objects;

CREATE POLICY place_photos_select_public
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'place-photos');

CREATE POLICY place_photos_insert_admin
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    bucket_id = 'place-photos'
    AND private.current_admin_id() IS NOT NULL
    AND private.is_admin_role(ARRAY['ceo', 'da1', 'da2'])
  );

CREATE POLICY place_photos_update_admin
  ON storage.objects
  FOR UPDATE
  TO anon, authenticated
  USING (
    bucket_id = 'place-photos'
    AND private.current_admin_id() IS NOT NULL
    AND private.is_admin_role(ARRAY['ceo', 'da1', 'da2'])
  )
  WITH CHECK (
    bucket_id = 'place-photos'
    AND private.current_admin_id() IS NOT NULL
    AND private.is_admin_role(ARRAY['ceo', 'da1', 'da2'])
  );

CREATE POLICY place_photos_delete_admin
  ON storage.objects
  FOR DELETE
  TO anon, authenticated
  USING (
    bucket_id = 'place-photos'
    AND private.current_admin_id() IS NOT NULL
    AND (
      private.current_admin_role_key() = 'ceo'
      OR private.is_admin_role(ARRAY['da1', 'da2'])
    )
  );

-- Clear unusable browser-local blob: URLs so admin shows a re-upload state.
UPDATE public.places
SET photos = (
  SELECT coalesce(
    jsonb_agg(
      CASE
        WHEN coalesce(elem->>'url', '') LIKE 'blob:%'
          THEN jsonb_set(elem, '{url}', '""'::jsonb, true)
        ELSE elem
      END
    ),
    '[]'::jsonb
  )
  FROM jsonb_array_elements(coalesce(photos, '[]'::jsonb)) AS elem
)
WHERE photos::text LIKE '%blob:%';
