-- Notes for Safety (admin-only) — parallel to place_da_notes.
-- CEO/Safety write; any signed-in admin can read. Not public.
-- Applied on Supabase project ousnkaapifihaphktbxu as v1_place_safety_notes.

create table if not exists public.place_safety_notes (
  place_id uuid primary key references public.places (id) on delete cascade,
  notes_en text not null default '',
  notes_ar text not null default '',
  updated_by uuid references public.team_roles (id) on delete set null,
  updated_at timestamptz not null default now()
);

comment on table public.place_safety_notes is
  'CEO/Safety bilingual notes for the Safety role on a place. Not public. Separate from place_safety.notes_* (public extra notes).';

alter table public.place_safety_notes enable row level security;

drop policy if exists place_safety_notes_select_admin on public.place_safety_notes;
create policy place_safety_notes_select_admin
  on public.place_safety_notes
  for select
  to anon, authenticated
  using (private.current_admin_id() is not null);

drop policy if exists place_safety_notes_write_ceo_safety on public.place_safety_notes;
create policy place_safety_notes_write_ceo_safety
  on public.place_safety_notes
  for all
  to anon, authenticated
  using (private.is_admin_role(array['ceo'::text, 'safety'::text]))
  with check (private.is_admin_role(array['ceo'::text, 'safety'::text]));

grant select, insert, update, delete on public.place_safety_notes to anon, authenticated;
