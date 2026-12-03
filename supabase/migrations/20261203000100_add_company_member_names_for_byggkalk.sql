alter table public.company_members
  add column if not exists full_name text;

alter table public.company_members
  drop constraint if exists company_members_full_name_length_check;

alter table public.company_members
  add constraint company_members_full_name_length_check
  check (full_name is null or char_length(trim(full_name)) between 1 and 120);

create or replace function private.create_company_impl(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_company_id uuid;
  v_full_name text;
begin
  if (select auth.uid()) is null then
    raise exception 'Du måste vara inloggad för att skapa ett företag.';
  end if;
  if length(trim(coalesce(p_name, ''))) < 2 or length(trim(p_name)) > 120 then
    raise exception 'Företagsnamnet måste vara mellan 2 och 120 tecken.';
  end if;

  select nullif(trim(u.raw_user_meta_data ->> 'full_name'), '')
    into v_full_name
  from auth.users u
  where u.id = (select auth.uid());

  insert into public.companies (name, created_by)
  values (trim(p_name), (select auth.uid()))
  returning id into v_company_id;

  insert into public.company_members (company_id, user_id, role, invited_by, full_name)
  values (v_company_id, (select auth.uid()), 'owner', (select auth.uid()), v_full_name);

  return v_company_id;
end;
$function$;
