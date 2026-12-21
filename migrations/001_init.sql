create table if not exists students (
  id text primary key,
  data text not null
);

create table if not exists attendance (
  day text not null,
  id text not null,
  status text not null,
  primary key (day, id)
);

create table if not exists templates (
  id text primary key,
  data text not null
);

create table if not exists jobs (
  id text primary key,
  data text not null,
  state text not null,
  due text not null,
  dedupe text unique,
  detail text not null default ''
);

create table if not exists settings (
  k text primary key,
  v text not null
);

insert into templates (id, data) values
  ('Absence', '{"name":"Absence","body":"Dear Parent,\n\nThis is to inform you that your child, {Student Name}, from {Grade}/{Section}, has been marked absent today, {Date}.\n\nIf your child is absent due to a valid reason, kindly inform the school.\n\nThank you for your cooperation.\n\nFinland Oman School (FOS)","meta":"","language":"en","fields":[],"approvedBody":""}'),
  ('Late arrival', '{"name":"Late arrival","body":"Dear {Parent Name}, {Student Name} arrived late on {Date}.","meta":"","language":"en","fields":[],"approvedBody":""}'),
  ('Early departure', '{"name":"Early departure","body":"Dear {Parent Name}, {Student Name} left early on {Date}.","meta":"","language":"en","fields":[],"approvedBody":""}'),
  ('Announcement', '{"name":"Announcement","body":"Dear {Parent Name}, please note the school announcement for {Student Name}.","meta":"","language":"en","fields":[],"approvedBody":""}')
on conflict (id) do nothing;

insert into settings (k, v) values
  ('school', '"Finland Oman School"'),
  ('apiVersion', '"v23.0"'),
  ('transport', '"api"'),
  ('autoBackup', 'true'),
  ('testPhone', '""')
on conflict (k) do nothing;
