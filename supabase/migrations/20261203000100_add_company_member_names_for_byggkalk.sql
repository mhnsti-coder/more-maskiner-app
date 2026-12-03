alter table public.company_members
  add column if not exists full_name text;

alter table public.company_members
  drop constraint if exists company_members_full_name_length_check;

alter table public.company_members
  add constraint company_members_full_name_length_check
  check (full_name is null or char_length(full_name) <= 120);

create or replace function private.create_company_impl(company_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_company_id uuid;
  member_name text;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select nullif(trim(u.raw_user_meta_data ->> 'full_name'), '')
    into member_name
    from auth.users u
   where u.id = auth.uid();

  insert into public.companies (name, created_by)
  values (trim(company_name), auth.uid())
  returning id into new_company_id;

  insert into public.company_members (company_id, user_id, role, full_name)
  values (new_company_id, auth.uid(), 'owner', member_name);

  return new_company_id;
end;
$$;
