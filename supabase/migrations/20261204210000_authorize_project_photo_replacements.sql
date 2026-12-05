create policy "Authorized project members can update project photos"
on public.project_photos
for update
to authenticated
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
)
with check (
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

create policy "Authorized project members can replace project photo objects"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'project-photos'
  and (select private.is_company_member(((storage.foldername(name))[1])::uuid))
  and exists (
    select 1
    from public.project_photos pp
    join public.projects p on p.id = pp.project_id and p.company_id = pp.company_id
    where pp.storage_path = objects.name
      and (
        pp.created_by = (select auth.uid())
        or p.created_by = (select auth.uid())
        or (select private.can_manage_company(pp.company_id))
      )
  )
)
with check (
  bucket_id = 'project-photos'
  and (select private.is_company_member(((storage.foldername(name))[1])::uuid))
  and exists (
    select 1
    from public.project_photos pp
    join public.projects p on p.id = pp.project_id and p.company_id = pp.company_id
    where pp.storage_path = objects.name
      and (
        pp.created_by = (select auth.uid())
        or p.created_by = (select auth.uid())
        or (select private.can_manage_company(pp.company_id))
      )
  )
);