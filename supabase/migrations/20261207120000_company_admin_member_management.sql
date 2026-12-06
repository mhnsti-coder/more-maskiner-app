-- Let company admins manage ordinary members, but never other admins or the owner.
-- Owners retain control over admin/member roles. Only role and full_name are client-updatable.

revoke update on table public.company_members from authenticated;
grant update (role, full_name) on table public.company_members to authenticated;

drop policy if exists "Company admins can update memberships" on public.company_members;
create policy "Company admins can update memberships"
on public.company_members
for update
to authenticated
using (
  (select private.can_manage_company(company_members.company_id))
  and company_members.role <> 'owner'
  and (
    (select private.is_company_owner(company_members.company_id))
    or company_members.role = 'member'
  )
)
with check (
  (select private.can_manage_company(company_members.company_id))
  and company_members.role <> 'owner'
  and company_members.role in ('member', 'admin')
);

drop policy if exists "Company admins can remove memberships" on public.company_members;
create policy "Company admins can remove memberships"
on public.company_members
for delete
to authenticated
using (
  (select private.can_manage_company(company_members.company_id))
  and company_members.role <> 'owner'
  and (
    (select private.is_company_owner(company_members.company_id))
    or company_members.role = 'member'
  )
);
