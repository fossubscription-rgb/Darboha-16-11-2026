-- Allow CEO and Data Analysts to transfer place ownership (created_by).
-- New owner must be an active admin who can own places (ceo / da1 / da2).
-- Safety / CFO / Social still cannot reassign ownership.
-- Applied on Supabase project ousnkaapifihaphktbxu as place_ownership_transfer.

CREATE OR REPLACE FUNCTION private.places_lock_created_by()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'private'
AS $$
DECLARE
  actor_role text := private.current_admin_role_key();
  new_owner_role text;
  new_owner_active boolean;
BEGIN
  IF TG_OP <> 'UPDATE' OR NEW.created_by IS NOT DISTINCT FROM OLD.created_by THEN
    RETURN NEW;
  END IF;

  -- Only CEO and DAs may reassign ownership.
  IF actor_role IS DISTINCT FROM 'ceo'
     AND actor_role IS DISTINCT FROM 'da1'
     AND actor_role IS DISTINCT FROM 'da2' THEN
    RAISE EXCEPTION 'cannot reassign place ownership';
  END IF;

  SELECT role_key, is_active
    INTO new_owner_role, new_owner_active
  FROM public.team_roles
  WHERE id = NEW.created_by;

  IF new_owner_role IS NULL THEN
    RAISE EXCEPTION 'new place owner not found';
  END IF;

  IF COALESCE(new_owner_active, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'new place owner is inactive';
  END IF;

  IF new_owner_role NOT IN ('ceo', 'da1', 'da2') THEN
    RAISE EXCEPTION 'new place owner must be CEO or Data Analyst';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS places_lock_created_by ON public.places;

CREATE TRIGGER places_lock_created_by
  BEFORE UPDATE ON public.places
  FOR EACH ROW
  EXECUTE FUNCTION private.places_lock_created_by();
