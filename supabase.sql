-- Run this in Supabase: SQL Editor -> New query -> Run.
create table if not exists outages (
  id bigint generated always as identity primary key,
  district text not null,
  type text not null check (type in ('Electricity', 'Water', 'Heating')),
  hours numeric not null check (hours >= 0),
  fixed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table outages enable row level security;

create policy "anyone can read outages" on outages
  for select to anon using (true);

create policy "anyone can add outages" on outages
  for insert to anon with check (hours >= 0);

create policy "anyone can mark fixed" on outages
  for update to anon using (true) with check (true);

grant select, insert, update on outages to anon;
