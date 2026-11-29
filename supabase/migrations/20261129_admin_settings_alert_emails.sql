-- Recipient emails for place status alerts (CEO-editable).
create table if not exists public.admin_settings (
  id text primary key default 'default',
  hse_email text not null default '',
  ceo_email text not null default '',
  cfo_email text not null default '',
  updated_at timestamptz not null default now(),
  updated_by uuid references public.team_roles (id) on delete set null,
  constraint admin_settings_singleton check (id = 'default')
);

comment on table public.admin_settings is 'Singleton admin config; alert recipient emails editable by CEO.';
comment on column public.admin_settings.hse_email is 'Health & Safety inbox for Awaiting safety alerts.';
comment on column public.admin_settings.ceo_email is 'CEO inbox for Ready alerts.';
comment on column public.admin_settings.cfo_email is 'CFO inbox for Ready alerts.';

alter table public.admin_settings enable row level security;

drop policy if exists admin_settings_select_admin on public.admin_settings;
create policy admin_settings_select_admin
  on public.admin_settings
  for select
  to anon, authenticated
  using (private.current_admin_id() is not null);

drop policy if exists admin_settings_update_ceo on public.admin_settings;
create policy admin_settings_update_ceo
  on public.admin_settings
  for update
  to anon, authenticated
  using (private.current_admin_role_key() = 'ceo')
  with check (private.current_admin_role_key() = 'ceo');

drop policy if exists admin_settings_insert_ceo on public.admin_settings;
create policy admin_settings_insert_ceo
  on public.admin_settings
  for insert
  to anon, authenticated
  with check (private.current_admin_role_key() = 'ceo');

insert into public.admin_settings (id, hse_email, ceo_email, cfo_email)
values (
  'default',
  'hse@example.com',
  'ceo@example.com',
  'cfo@example.com'
)
on conflict (id) do nothing;
