alter table public.device_registrations
  add column if not exists entry_id uuid;

create index if not exists device_registrations_entry_id_idx
  on public.device_registrations (entry_id)
  where entry_id is not null;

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
