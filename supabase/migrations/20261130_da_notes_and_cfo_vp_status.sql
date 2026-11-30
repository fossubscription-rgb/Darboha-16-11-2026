-- CEO/CFO notes for DAs (admin-only table) + CFO/VP status actions on places.
-- Applied on Supabase project ousnkaapifihaphktbxu as v1_da_notes_and_cfo_vp_status.

-- ---------------------------------------------------------------------------
-- 1) Notes for DAs — separate table so public published SELECT cannot leak them
-- ---------------------------------------------------------------------------
create table if not exists public.place_da_notes (
  place_id uuid primary key references public.places (id) on delete cascade,
  notes_en text not null default '',
  notes_ar text not null default '',
  updated_by uuid references public.team_roles (id) on delete set null,
  updated_at timestamptz not null default now()
);

comment on table public.place_da_notes is
  'CEO/CFO bilingual notes visible to Data Analysts on a place. Not public.';

alter table public.place_da_notes enable row level security;

drop policy if exists place_da_notes_select_admin on public.place_da_notes;
create policy place_da_notes_select_admin
  on public.place_da_notes
  for select
  to anon, authenticated
  using (private.current_admin_id() is not null);

drop policy if exists place_da_notes_write_ceo_cfo on public.place_da_notes;
create policy place_da_notes_write_ceo_cfo
  on public.place_da_notes
  for all
  to anon, authenticated
  using (private.is_admin_role(array['ceo'::text, 'cfo'::text]))
  with check (private.is_admin_role(array['ceo'::text, 'cfo'::text]));

grant select, insert, update, delete on public.place_da_notes to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2) CFO / VP may UPDATE places, but only status (+ updated_at)
-- ---------------------------------------------------------------------------
drop policy if exists places_update_da_or_ceo_or_safety on public.places;
create policy places_update_da_or_ceo_or_safety
  on public.places
  for update
  using (
    private.current_admin_role_key() = 'ceo'
    or private.is_admin_role(array['da1'::text, 'da2'::text])
    or private.current_admin_role_key() = 'safety'
    or private.current_admin_role_key() = 'cfo'
  )
  with check (
    private.current_admin_role_key() = 'ceo'
    or private.is_admin_role(array['da1'::text, 'da2'::text])
    or private.current_admin_role_key() = 'safety'
    or private.current_admin_role_key() = 'cfo'
  );

create or replace function private.places_cfo_vp_status_only()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'private'
as $$
declare
  actor text := private.current_admin_role_key();
begin
  if actor is distinct from 'cfo' then
    return new;
  end if;

  -- VP status actions only from awaiting_safety / needs_changes.
  if new.status is distinct from old.status then
    if old.status not in ('awaiting_safety', 'needs_changes') then
      raise exception 'CFO/VP can only change status from awaiting_safety or needs_changes';
    end if;
    if new.status not in ('ready', 'needs_changes', 'rejected') then
      raise exception 'CFO/VP may only set Ready, Needs changes, or Rejected';
    end if;
  end if;

  -- Restore every content/meta column CFO must not mass-edit.
  new.created_by := old.created_by;
  new.slug := old.slug;
  new.name_en := old.name_en;
  new.name_ar := old.name_ar;
  new.summary_en := old.summary_en;
  new.summary_ar := old.summary_ar;
  new.region := old.region;
  new.difficulty := old.difficulty;
  new.season_from := old.season_from;
  new.season_to := old.season_to;
  new.distance_km := old.distance_km;
  new.duration_text := old.duration_text;
  new.fragile := old.fragile;
  new.vehicle_access := old.vehicle_access;
  new.access_notes_en := old.access_notes_en;
  new.access_notes_ar := old.access_notes_ar;
  new.trailhead_notes_en := old.trailhead_notes_en;
  new.trailhead_notes_ar := old.trailhead_notes_ar;
  new.photos := old.photos;
  new.start_place_en := old.start_place_en;
  new.start_place_ar := old.start_place_ar;
  new.end_place_en := old.end_place_en;
  new.end_place_ar := old.end_place_ar;
  new.nearby_amenities := old.nearby_amenities;
  new.amenities_notes_en := old.amenities_notes_en;
  new.amenities_notes_ar := old.amenities_notes_ar;
  new.start_place_place_id := old.start_place_place_id;
  new.start_place_lat := old.start_place_lat;
  new.start_place_lng := old.start_place_lng;
  new.start_place_maps_url := old.start_place_maps_url;
  new.end_place_place_id := old.end_place_place_id;
  new.end_place_lat := old.end_place_lat;
  new.end_place_lng := old.end_place_lng;
  new.end_place_maps_url := old.end_place_maps_url;
  new.created_at := old.created_at;

  return new;
end;
$$;

drop trigger if exists places_cfo_vp_status_only on public.places;
create trigger places_cfo_vp_status_only
  before update on public.places
  for each row
  execute function private.places_cfo_vp_status_only();
