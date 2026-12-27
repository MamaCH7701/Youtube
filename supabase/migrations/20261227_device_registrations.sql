create table if not exists public.device_registrations (
  device_id uuid not null,
  round_token uuid not null,
  primary key (round_token, device_id),
  created_at timestamptz not null default now()
);

alter table public.giveaway_settings
  add column if not exists round_token uuid not null default gen_random_uuid();

alter table public.device_registrations
  add column if not exists round_token uuid;

update public.device_registrations
set round_token = (select round_token from public.giveaway_settings where id = 1)
where round_token is null;

alter table public.device_registrations
  alter column round_token set not null;

alter table public.device_registrations
  drop constraint if exists device_registrations_pkey;

alter table public.device_registrations
  add constraint device_registrations_pkey primary key (round_token, device_id);

alter table public.device_registrations enable row level security;
revoke all on public.device_registrations from anon, authenticated;
grant all privileges on public.device_registrations to service_role;
