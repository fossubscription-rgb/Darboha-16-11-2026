-- No RLS policy change required for CEO place UPDATE.
-- places_update_da_or_ceo_or_safety already allows CEO.
--
-- Root cause of "Save failed" from CEO view: the admin client used
-- PostgREST upsert (INSERT ... ON CONFLICT DO UPDATE). Postgres still
-- evaluates INSERT WITH CHECK (created_by = current_admin_id()), which
-- fails when CEO edits a DA-owned place. Client now PATCHes existing
-- rows and INSERTs only for new drafts.
--
-- Verified 2026-11-28 against project ousnkaapifihaphktbxu:
--   CEO upsert of DA-owned place → 42501 RLS violation
--   CEO PATCH of same place → 200
--   CEO place_safety upsert → 200
--
-- Applied as documentation-only marker migration (no DDL).

SELECT 1;
