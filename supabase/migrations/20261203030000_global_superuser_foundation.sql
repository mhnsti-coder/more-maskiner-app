-- Global ByggKalk superuser foundation.
-- The account is provisioned by immutable user UUID; company roles cannot grant this role.
create schema if not exists private;

create table if not exists private.superuser_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  active boolean not null default true,
  granted_at timestamptz not null default now(),
  granted_by uuid references auth.users(id) on delete set null,
  note text
);

create table if not exists private.superuser_audit_log (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_user_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table private.superuser_accounts enable row level security;
alter table private.superuser_audit_log enable row level security;
revoke all on private.superuser_accounts from anon, authenticated, public;
revoke all on private.superuser_audit_log from anon, authenticated, public;
grant all on private.superuser_accounts to service_role;
grant all on private.superuser_audit_log to service_role;
grant usage on schema private to service_role;

create or replace function public.is_superuser()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.superuser_accounts a
    where a.user_id = (select auth.uid()) and a.active = true
  );
$$;
revoke all on function public.is_superuser() from public, anon;
grant execute on function public.is_superuser() to authenticated;

create or replace function public.record_superuser_audit(
  p_action text, p_target_user_id uuid, p_details jsonb default '{}'::jsonb
)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.is_superuser() then
    raise exception 'Superuser access required' using errcode = '42501';
  end if;
  insert into private.superuser_audit_log(actor_user_id, action, target_user_id, details)
  values (auth.uid(), p_action, p_target_user_id, coalesce(p_details, '{}'::jsonb));
end;
$$;
revoke all on function public.record_superuser_audit(text, uuid, jsonb) from public, anon;
grant execute on function public.record_superuser_audit(text, uuid, jsonb) to authenticated;

-- Provision only the verified account supplied by the product owner.
insert into private.superuser_accounts (user_id, active, note)
values ('a591e061-8db4-475a-b2a4-b228ab0bb326', true, 'Initial ByggKalk global superuser')
on conflict (user_id) do update set active = true;

-- Remove the former company-owner/admin write policy; global release notes
-- must only be published by the separately provisioned global superuser.
drop policy if exists "Admins can add app release notes" on public.app_release_notes;
drop policy if exists "Superusers can publish release notes" on public.app_release_notes;
create policy "Superusers can publish release notes"
on public.app_release_notes for insert to authenticated
with check (public.is_superuser() and created_by = (select auth.uid()));

grant select, insert on public.app_release_notes to authenticated;
