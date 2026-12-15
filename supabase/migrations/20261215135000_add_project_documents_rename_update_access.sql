-- Allow authorized users to rename project documents without granting
-- broader write access to document metadata or other company documents.
grant update (file_name) on table public.project_documents to authenticated;

drop policy if exists "Authorized project members can rename project documents"
  on public.project_documents;

create policy "Authorized project members can rename project documents"
  on public.project_documents
  for update
  to authenticated
  using (
    (select private.is_company_member(project_documents.company_id))
    and (
      project_documents.uploaded_by = (select auth.uid())
      or (select private.can_manage_company(project_documents.company_id))
      or exists (
        select 1
        from public.projects as p
        where p.id = project_documents.project_id
          and p.company_id = project_documents.company_id
          and p.created_by = (select auth.uid())
      )
    )
  )
  with check (
    (select private.is_company_member(project_documents.company_id))
    and (
      project_documents.uploaded_by = (select auth.uid())
      or (select private.can_manage_company(project_documents.company_id))
      or exists (
        select 1
        from public.projects as p
        where p.id = project_documents.project_id
          and p.company_id = project_documents.company_id
          and p.created_by = (select auth.uid())
      )
    )
  );