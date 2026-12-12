-- Detailed Leaflet follow polyline for published places (trail-app).
-- Applied remotely via Supabase MCP as migration `places_follow_path`.
-- Anon/public already SELECT published places via places_select_published_public;
-- these columns are path geometry / attribution only (no safety/admin fields).

ALTER TABLE public.places
  ADD COLUMN IF NOT EXISTS follow_path jsonb,
  ADD COLUMN IF NOT EXISTS follow_path_meta jsonb;

COMMENT ON COLUMN public.places.follow_path IS
  'Optional dense follow polyline for trail-app: JSON array of {lat,lng} points. Prefer over start→amenities→end stub when present.';

COMMENT ON COLUMN public.places.follow_path_meta IS
  'Optional metadata for follow_path: sources, segments, disclaimer, pointCount, lengthKmApprox. Safe for published public read.';

-- Seed for Experience Oman IRONMAN Oman — Muscat is applied separately
-- (large JSON). See src/data/paths/experience-oman-ironman-oman-muscat.json
-- and follow_path_meta.sources for attribution.
