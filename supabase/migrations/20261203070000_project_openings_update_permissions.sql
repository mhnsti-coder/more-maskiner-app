-- Align database UPDATE permissions for project openings with the workspace UI.
-- A member may update an opening only when they created it, created its project,
-- or manage the company. Membership is required in every case.
drop policy if exists "Company members can update project openings"
  on public.project_openings;

drop policy if exists "Opening creators, project creators or company admins can update project openings"
  on public.project_openings;

create policy "Opening creators, project creators or company admins can update project openings"
  on public.project_openings
  for update
  to authenticated
  using (
    (select private.is_company_member(project_openings.company_id))
    and (
      project_openings.created_by = (select auth.uid())
      or (select private.can_manage_company(project_openings.company_id))
      or exists (
        select 1
        from public.projects as p
        where p.id = project_openings.project_id
          and p.company_id = project_openings.company_id
          and p.created_by = (select auth.uid())
      )
    )
  )
  with check (
    (select private.is_company_member(project_openings.company_id))
    and (
      project_openings.created_by = (select auth.uid())
      or (select private.can_manage_company(project_openings.company_id))
      or exists (
        select 1
        from public.projects as p
        where p.id = project_openings.project_id
          and p.company_id = project_openings.company_id
          and p.created_by = (select auth.uid())
      )
    )
  );
