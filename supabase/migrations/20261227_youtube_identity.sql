alter table public.entries
  drop constraint if exists entries_display_name_check;

alter table public.entries
  add constraint entries_display_name_check check (char_length(display_name) between 2 and 100);

alter table public.entries
  add column if not exists youtube_channel_id text,
  add column if not exists youtube_display_name text,
  add column if not exists youtube_avatar_url text;

alter table public.draws
  add column if not exists youtube_channel_id text,
  add column if not exists youtube_display_name text,
  add column if not exists youtube_avatar_url text;

create unique index if not exists entries_youtube_channel_unique
  on public.entries (youtube_channel_id) where youtube_channel_id is not null;

create unique index if not exists draws_youtube_channel_unique
  on public.draws (youtube_channel_id) where youtube_channel_id is not null;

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
