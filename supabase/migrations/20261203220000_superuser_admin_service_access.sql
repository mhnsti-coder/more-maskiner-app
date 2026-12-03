-- Least-privilege Data API access required by the global Superadmin Edge Function.
-- The service role is used only server-side after JWT and is_superuser checks.
grant select on table public.companies to service_role;
grant select, insert, update, delete on table public.company_members to service_role;

-- Expose active superuser IDs through a narrowly scoped RPC instead of asking
-- PostgREST to access the private schema directly.
create or replace function public.list_active_superuser_ids()
returns table(user_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select a.user_id
  from private.superuser_accounts a
  where a.active = true;
$$;

revoke all on function public.list_active_superuser_ids() from public, anon, authenticated;
grant execute on function public.list_active_superuser_ids() to service_role;
