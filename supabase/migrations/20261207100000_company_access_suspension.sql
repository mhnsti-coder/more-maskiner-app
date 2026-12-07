-- Company-level access suspension, staged for a separately approved database rollout.
-- Existing companies remain active by default. No company or user data is deleted.
alter table public.companies
  add column if not exists is_blocked boolean not null default false,
  add column if not exists blocked_at timestamptz,
  add column if not exists blocked_reason text,
  add column if not exists blocked_by uuid references auth.users(id) on delete set null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'companies_blocked_reason_length'
      and conrelid = 'public.companies'::regclass
  ) then
    alter table public.companies
      add constraint companies_blocked_reason_length
      check (blocked_reason is null or char_length(blocked_reason) <= 500);
  end if;
end
$$;

create or replace function private.is_company_member(p_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.company_members cm
    join public.companies c on c.id = cm.company_id
    where cm.company_id = p_company_id
      and cm.user_id = (select auth.uid())
      and c.is_blocked = false
  );
$function$;

create or replace function private.can_manage_company(p_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.company_members cm
    join public.companies c on c.id = cm.company_id
    where cm.company_id = p_company_id
      and cm.user_id = (select auth.uid())
      and cm.role in ('owner','admin')
      and c.is_blocked = false
  );
$function$;

-- Members may read only their company's identity and suspension notice while blocked.
-- Company resource policies continue to use is_company_member/can_manage_company.
drop policy if exists "Company members can view their companies" on public.companies;
create policy "Company members can view their companies"
on public.companies for select to authenticated
using (exists (
  select 1
  from public.company_members cm
  where cm.company_id = companies.id
    and cm.user_id = (select auth.uid())
));

comment on column public.companies.is_blocked is
  'Global Superuser access suspension. Company data access is denied while true.';
comment on column public.companies.blocked_reason is
  'Reason shown to company members while the company is suspended.';
