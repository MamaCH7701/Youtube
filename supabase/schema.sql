create extension if not exists pgcrypto;

create table if not exists public.giveaway_settings (
  id integer primary key default 1 check (id = 1),
  title text not null default 'กิจกรรมแจกของในไลฟ์',
  is_open boolean not null default true,
  round_token uuid not null default gen_random_uuid(),
  updated_at timestamptz not null default now()
);
insert into public.giveaway_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  display_name text not null check (char_length(display_name) between 2 and 40),
  roblox_username text not null check (char_length(roblox_username) between 3 and 20),
  created_at timestamptz not null default now()
);
create unique index if not exists entries_roblox_username_lower on public.entries (lower(roblox_username));

create table if not exists public.draws (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  roblox_username text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.device_registrations (
  device_id uuid not null,
  round_token uuid not null,
  primary key (round_token, device_id),
  created_at timestamptz not null default now()
);

alter table public.giveaway_settings enable row level security;
alter table public.entries enable row level security;
alter table public.draws enable row level security;
alter table public.device_registrations enable row level security;
revoke all on public.giveaway_settings, public.entries, public.draws, public.device_registrations from anon, authenticated;
grant all privileges on public.device_registrations to service_role;

create or replace function public.draw_winner()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  picked public.entries%rowtype;
  result public.draws%rowtype;
begin
  select * into picked from public.entries order by random() limit 1 for update skip locked;
  if not found then return null; end if;
  delete from public.entries where id = picked.id;
  insert into public.draws (display_name, roblox_username)
  values (picked.display_name, picked.roblox_username)
  returning * into result;
  return jsonb_build_object('display_name', result.display_name, 'roblox_username', result.roblox_username, 'created_at', result.created_at);
end;
$$;
revoke all on function public.draw_winner() from public, anon, authenticated;
grant execute on function public.draw_winner() to service_role;

