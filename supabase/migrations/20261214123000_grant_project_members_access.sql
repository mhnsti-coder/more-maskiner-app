grant select, insert, update, delete on table public.project_members to authenticated;

drop policy if exists "Company members can add project members" on public.project_members;
create policy "Company members can add project members" on public.project_members
for insert to authenticated
with check (
  private.is_company_member(project_members.company_id)
  and exists (
    select 1 from public.projects p
    where p.id = project_members.project_id
      and p.company_id = project_members.company_id
  )
  and exists (
    select 1 from public.company_members cm
    where cm.company_id = project_members.company_id
      and cm.user_id = project_members.user_id
  )
  and project_members.added_by = (select auth.uid())
);

drop policy if exists "Company members can view project members" on public.project_members;
create policy "Company members can view project members" on public.project_members
for select to authenticated
using (private.is_company_member(project_members.company_id));

drop policy if exists "Company members can remove project members" on public.project_members;
create policy "Company members can remove project members" on public.project_members
for delete to authenticated
using (private.is_company_member(project_members.company_id));
