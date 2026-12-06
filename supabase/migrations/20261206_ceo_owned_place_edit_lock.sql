-- CEO-owned places: full trail edit for CEO + CFO/VP only.
-- DAs cannot UPDATE CEO-owned places. Safety may change status only
-- (Safety tab content stays on place_safety). Non-CEO places keep the
-- existing CFO/VP status-only guard.

CREATE OR REPLACE FUNCTION private.places_role_edit_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'private'
AS $$
DECLARE
  actor text := private.current_admin_role_key();
  owner_role text;
BEGIN
  SELECT tr.role_key::text
    INTO owner_role
  FROM public.team_roles tr
  WHERE tr.id = OLD.created_by;

  -- ------------------------------------------------------------------
  -- CEO-owned place
  -- ------------------------------------------------------------------
  IF owner_role = 'ceo' THEN
    IF actor IN ('ceo', 'cfo') THEN
      -- CEO and VP/CFO: full content edit.
      RETURN NEW;
    END IF;

    IF actor = 'safety' THEN
      -- Status actions only (Ready / Needs changes / Rejected).
      IF NEW.status IS DISTINCT FROM OLD.status THEN
        IF OLD.status NOT IN ('awaiting_safety', 'needs_changes', 'ready') THEN
          RAISE EXCEPTION 'Safety can only change status on reviewable CEO-owned places';
        END IF;
        IF NEW.status NOT IN ('ready', 'needs_changes', 'rejected', 'awaiting_safety') THEN
          RAISE EXCEPTION 'Safety may only set Ready, Needs changes, Rejected, or Awaiting safety';
        END IF;
      ELSIF NEW IS NOT DISTINCT FROM OLD THEN
        RETURN NEW;
      ELSE
        -- Non-status field change attempted.
        NULL;
      END IF;

      NEW.created_by := OLD.created_by;
      NEW.slug := OLD.slug;
      NEW.name_en := OLD.name_en;
      NEW.name_ar := OLD.name_ar;
      NEW.summary_en := OLD.summary_en;
      NEW.summary_ar := OLD.summary_ar;
      NEW.region := OLD.region;
      NEW.difficulty := OLD.difficulty;
      NEW.season_from := OLD.season_from;
      NEW.season_to := OLD.season_to;
      NEW.distance_km := OLD.distance_km;
      NEW.duration_text := OLD.duration_text;
      NEW.fragile := OLD.fragile;
      NEW.vehicle_access := OLD.vehicle_access;
      NEW.access_notes_en := OLD.access_notes_en;
      NEW.access_notes_ar := OLD.access_notes_ar;
      NEW.trailhead_notes_en := OLD.trailhead_notes_en;
      NEW.trailhead_notes_ar := OLD.trailhead_notes_ar;
      NEW.photos := OLD.photos;
      NEW.start_place_en := OLD.start_place_en;
      NEW.start_place_ar := OLD.start_place_ar;
      NEW.end_place_en := OLD.end_place_en;
      NEW.end_place_ar := OLD.end_place_ar;
      NEW.nearby_amenities := OLD.nearby_amenities;
      NEW.amenities_notes_en := OLD.amenities_notes_en;
      NEW.amenities_notes_ar := OLD.amenities_notes_ar;
      NEW.start_place_place_id := OLD.start_place_place_id;
      NEW.start_place_lat := OLD.start_place_lat;
      NEW.start_place_lng := OLD.start_place_lng;
      NEW.start_place_maps_url := OLD.start_place_maps_url;
      NEW.end_place_place_id := OLD.end_place_place_id;
      NEW.end_place_lat := OLD.end_place_lat;
      NEW.end_place_lng := OLD.end_place_lng;
      NEW.end_place_maps_url := OLD.end_place_maps_url;
      NEW.created_at := OLD.created_at;
      RETURN NEW;
    END IF;

    RAISE EXCEPTION 'CEO-owned places are view-only for your role';
  END IF;

  -- ------------------------------------------------------------------
  -- Non-CEO places: CFO/VP status-only (unchanged behaviour)
  -- ------------------------------------------------------------------
  IF actor IS DISTINCT FROM 'cfo' THEN
    RETURN NEW;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF OLD.status NOT IN ('awaiting_safety', 'needs_changes') THEN
      RAISE EXCEPTION 'CFO/VP can only change status from awaiting_safety or needs_changes';
    END IF;
    IF NEW.status NOT IN ('ready', 'needs_changes', 'rejected') THEN
      RAISE EXCEPTION 'CFO/VP may only set Ready, Needs changes, or Rejected';
    END IF;
  END IF;

  NEW.created_by := OLD.created_by;
  NEW.slug := OLD.slug;
  NEW.name_en := OLD.name_en;
  NEW.name_ar := OLD.name_ar;
  NEW.summary_en := OLD.summary_en;
  NEW.summary_ar := OLD.summary_ar;
  NEW.region := OLD.region;
  NEW.difficulty := OLD.difficulty;
  NEW.season_from := OLD.season_from;
  NEW.season_to := OLD.season_to;
  NEW.distance_km := OLD.distance_km;
  NEW.duration_text := OLD.duration_text;
  NEW.fragile := OLD.fragile;
  NEW.vehicle_access := OLD.vehicle_access;
  NEW.access_notes_en := OLD.access_notes_en;
  NEW.access_notes_ar := OLD.access_notes_ar;
  NEW.trailhead_notes_en := OLD.trailhead_notes_en;
  NEW.trailhead_notes_ar := OLD.trailhead_notes_ar;
  NEW.photos := OLD.photos;
  NEW.start_place_en := OLD.start_place_en;
  NEW.start_place_ar := OLD.start_place_ar;
  NEW.end_place_en := OLD.end_place_en;
  NEW.end_place_ar := OLD.end_place_ar;
  NEW.nearby_amenities := OLD.nearby_amenities;
  NEW.amenities_notes_en := OLD.amenities_notes_en;
  NEW.amenities_notes_ar := OLD.amenities_notes_ar;
  NEW.start_place_place_id := OLD.start_place_place_id;
  NEW.start_place_lat := OLD.start_place_lat;
  NEW.start_place_lng := OLD.start_place_lng;
  NEW.start_place_maps_url := OLD.start_place_maps_url;
  NEW.end_place_place_id := OLD.end_place_place_id;
  NEW.end_place_lat := OLD.end_place_lat;
  NEW.end_place_lng := OLD.end_place_lng;
  NEW.end_place_maps_url := OLD.end_place_maps_url;
  NEW.created_at := OLD.created_at;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS places_cfo_vp_status_only ON public.places;
DROP TRIGGER IF EXISTS places_role_edit_guard ON public.places;

CREATE TRIGGER places_role_edit_guard
  BEFORE UPDATE ON public.places
  FOR EACH ROW
  EXECUTE FUNCTION private.places_role_edit_guard();

-- Drop legacy status-only function symbol (trigger now uses places_role_edit_guard).
DROP FUNCTION IF EXISTS private.places_cfo_vp_status_only();

-- VP/CFO may write Safety rows when the place is CEO-owned (full edit).
DROP POLICY IF EXISTS place_safety_write_safety_ceo ON public.place_safety;
CREATE POLICY place_safety_write_safety_ceo
  ON public.place_safety
  FOR ALL
  TO anon, authenticated
  USING (
    private.is_admin_role(ARRAY['ceo'::text, 'safety'::text])
    OR (
      private.current_admin_role_key() = 'cfo'
      AND EXISTS (
        SELECT 1
        FROM public.places p
        JOIN public.team_roles tr ON tr.id = p.created_by
        WHERE p.id = place_safety.place_id
          AND tr.role_key = 'ceo'
      )
    )
  )
  WITH CHECK (
    private.is_admin_role(ARRAY['ceo'::text, 'safety'::text])
    OR (
      private.current_admin_role_key() = 'cfo'
      AND EXISTS (
        SELECT 1
        FROM public.places p
        JOIN public.team_roles tr ON tr.id = p.created_by
        WHERE p.id = place_safety.place_id
          AND tr.role_key = 'ceo'
      )
    )
  );
