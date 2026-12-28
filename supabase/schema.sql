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
  display_name text not null check (char_length(display_name) between 2 and 100),
  roblox_username text not null check (char_length(roblox_username) between 3 and 20),
  youtube_channel_id text,
  youtube_display_name text,
  youtube_avatar_url text,
  created_at timestamptz not null default now()
);
create unique index if not exists entries_roblox_username_lower on public.entries (lower(roblox_username));
create unique index if not exists entries_youtube_channel_unique on public.entries (youtube_channel_id) where youtube_channel_id is not null;

create table if not exists public.draws (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  roblox_username text not null,
  youtube_channel_id text,
  youtube_display_name text,
  youtube_avatar_url text,
  created_at timestamptz not null default now()
);
create unique index if not exists draws_youtube_channel_unique on public.draws (youtube_channel_id) where youtube_channel_id is not null;

create table if not exists public.device_registrations (
  device_id uuid not null,
  round_token uuid not null,
  entry_id uuid,
  primary key (round_token, device_id),
  created_at timestamptz not null default now()
);
alter table public.device_registrations add column if not exists entry_id uuid;
create index if not exists device_registrations_entry_id_idx on public.device_registrations (entry_id) where entry_id is not null;

alter table public.giveaway_settings enable row level security;
alter table public.entries enable row level security;
alter table public.draws enable row level security;
alter table public.device_registrations enable row level security;
revoke all on public.giveaway_settings, public.entries, public.draws, public.device_registrations from anon, authenticated;
grant all privileges on public.device_registrations to service_role;

create or replace function public.delete_entry_and_unlock(p_entry_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  deleted_count integer;
begin
  delete from public.entries where id = p_entry_id;
  get diagnostics deleted_count = row_count;
  if deleted_count = 0 then return false; end if;
  delete from public.device_registrations where entry_id = p_entry_id;
  return true;
end;
$$;
revoke all on function public.delete_entry_and_unlock(uuid) from public, anon, authenticated;
grant execute on function public.delete_entry_and_unlock(uuid) to service_role;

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
  insert into public.draws (display_name, roblox_username, youtube_channel_id, youtube_display_name, youtube_avatar_url)
  values (picked.display_name, picked.roblox_username, picked.youtube_channel_id, picked.youtube_display_name, picked.youtube_avatar_url)
  returning * into result;
  return jsonb_build_object(
    'display_name', result.display_name,
    'roblox_username', result.roblox_username,
    'youtube_channel_id', result.youtube_channel_id,
    'youtube_display_name', result.youtube_display_name,
    'youtube_avatar_url', result.youtube_avatar_url,
    'created_at', result.created_at
  );
end;
$$;
revoke all on function public.draw_winner() from public, anon, authenticated;
grant execute on function public.draw_winner() to service_role;

