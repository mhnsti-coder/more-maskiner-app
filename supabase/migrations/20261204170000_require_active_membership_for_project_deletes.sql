
drop policy if exists "Project creators or company admins can delete project openings" on public.project_openings;
create policy "Active company members can delete project openings"
on public.project_openings for delete to authenticated
using (
  (select private.is_company_member(company_id))
  and (
    created_by = (select auth.uid())
    or (select private.can_manage_company(company_id))
    or exists (
      select 1 from public.projects p
      where p.id = project_openings.project_id
        and p.company_id = project_openings.company_id
        and p.created_by = (select auth.uid())
    )
  )
);

drop policy if exists "Project creators or company admins can delete project photos" on public.project_photos;
create policy "Active company members can delete project photos"
on public.project_photos for delete to authenticated
using (
  (select private.is_company_member(company_id))
  and (
    created_by = (select auth.uid())
    or (select private.can_manage_company(company_id))
    or exists (
      select 1 from public.projects p
      where p.id = project_photos.project_id
        and p.company_id = project_photos.company_id
        and p.created_by = (select auth.uid())
    )
  )
);

drop policy if exists "Project creators or company admins can delete projects" on public.projects;
create policy "Active company members can delete projects"
on public.projects for delete to authenticated
using (
  (select private.is_company_member(company_id))
  and (
    created_by = (select auth.uid())
    or (select private.can_manage_company(company_id))
  )
);

drop policy if exists "Project owners and company admins can delete project photo objects" on storage.objects;
drop policy if exists "Project creators and company admins can delete project photo objects" on storage.objects;
create policy "Active company members can delete project photo objects"
on storage.objects for delete to authenticated
using (
  bucket_id = 'project-photos'
  and (select private.is_company_member(((storage.foldername(name))[1])::uuid))
  and exists (
    select 1
    from public.project_photos pp
    join public.projects p
      on p.id = pp.project_id and p.company_id = pp.company_id
    where pp.storage_path = objects.name
      and (
        pp.created_by = (select auth.uid())
        or p.created_by = (select auth.uid())
        or (select private.can_manage_company(pp.company_id))
      )
  )
);
