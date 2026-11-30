-- In-admin unread badges: persist per-teammate read state for role-relevant place items.
-- No email / Resend / public-site notify. Applied on ousnkaapifihaphktbxu.

create table if not exists public.admin_place_reads (
  role_id uuid not null references public.team_roles (id) on delete cascade,
  place_id uuid not null references public.places (id) on delete cascade,
  kind text not null,
  read_at timestamptz not null default now(),
  primary key (role_id, place_id, kind),
  constraint admin_place_reads_kind_check check (
    kind = any (
      array[
        'awaiting_safety'::text,
        'needs_changes'::text,
        'ready'::text,
        'da_notes'::text
      ]
    )
  )
);

comment on table public.admin_place_reads is
  'Per-admin read receipts for role-relevant place items (in-admin unread badges only).';

create index if not exists admin_place_reads_place_id_idx
  on public.admin_place_reads (place_id);

create index if not exists admin_place_reads_role_id_idx
  on public.admin_place_reads (role_id);

alter table public.admin_place_reads enable row level security;

-- Own rows only (session role_id from x-admin-session).
drop policy if exists admin_place_reads_select_own on public.admin_place_reads;
create policy admin_place_reads_select_own
  on public.admin_place_reads
  for select
  to anon, authenticated
  using (role_id = private.current_admin_id());

drop policy if exists admin_place_reads_insert_own on public.admin_place_reads;
create policy admin_place_reads_insert_own
  on public.admin_place_reads
  for insert
  to anon, authenticated
  with check (role_id = private.current_admin_id());

drop policy if exists admin_place_reads_update_own on public.admin_place_reads;
create policy admin_place_reads_update_own
  on public.admin_place_reads
  for update
  to anon, authenticated
  using (role_id = private.current_admin_id())
  with check (role_id = private.current_admin_id());

drop policy if exists admin_place_reads_delete_own on public.admin_place_reads;
create policy admin_place_reads_delete_own
  on public.admin_place_reads
  for delete
  to anon, authenticated
  using (role_id = private.current_admin_id());

grant select, insert, update, delete on public.admin_place_reads to anon, authenticated;

-- Upsert read receipts for the current admin session.
create or replace function public.admin_mark_place_read(
  p_place_id uuid,
  p_kinds text[]
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'private'
as $$
declare
  rid uuid := private.current_admin_id();
  k text;
  allowed text[] := array[
    'awaiting_safety',
    'needs_changes',
    'ready',
    'da_notes'
  ];
  marked int := 0;
begin
  if rid is null then
    raise exception 'not_authenticated';
  end if;

  if p_place_id is null then
    raise exception 'place_id_required';
  end if;

  if p_kinds is null or cardinality(p_kinds) = 0 then
    return jsonb_build_object('ok', true, 'marked', 0);
  end if;

  foreach k in array p_kinds
  loop
    if k is null or not (k = any (allowed)) then
      continue;
    end if;

    insert into public.admin_place_reads (role_id, place_id, kind, read_at)
    values (rid, p_place_id, k, now())
    on conflict (role_id, place_id, kind)
    do update set read_at = excluded.read_at;

    marked := marked + 1;
  end loop;

  return jsonb_build_object('ok', true, 'marked', marked);
end;
$$;

revoke all on function public.admin_mark_place_read(uuid, text[]) from public;
grant execute on function public.admin_mark_place_read(uuid, text[]) to anon, authenticated;
