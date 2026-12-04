-- Minimum Data API privileges for company membership management.
-- RLS remains the authorization boundary; grants only make the operations callable.
-- Existing SELECT and DELETE grants are preserved.

-- Membership creation is performed by the company-invite-member Edge Function.
-- The client only needs to change the role column; membership identity is immutable.
revoke update on table public.company_members from authenticated;
grant update (role) on table public.company_members to authenticated;

-- Protect owner rows from direct role changes. Ownership transfers must be
-- performed as an explicit, reviewed operation rather than a normal role edit.
drop policy if exists "Company admins can update memberships" on public.company_members;

create policy "Company admins can update memberships"
on public.company_members
for update
to authenticated
using (
  (select private.can_manage_company(company_members.company_id))
  and company_members.role <> 'owner'
  and (
    company_members.role <> 'admin'
    or (select private.is_company_owner(company_members.company_id))
  )
)
with check (
  (select private.can_manage_company(company_members.company_id))
  and company_members.role <> 'owner'
  and (
    company_members.role = 'member'
    or (
      company_members.role = 'admin'
      and (select private.is_company_owner(company_members.company_id))
    )
  )
);
