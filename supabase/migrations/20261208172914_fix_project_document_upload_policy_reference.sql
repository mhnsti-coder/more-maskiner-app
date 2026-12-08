-- Correct the project path reference in the existing document upload policy.
-- Keep the same bucket, membership check, and company/project ownership checks.
drop policy if exists "Company members can upload project documents" on storage.objects;

create policy "Company members can upload project documents"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'project-documents'
  and (select private.is_company_member(((storage.foldername(objects.name))[1])::uuid))
  and exists (
    select 1 from public.projects p
    where p.id = ((storage.foldername(objects.name))[2])::uuid
      and p.company_id = ((storage.foldername(objects.name))[1])::uuid
  )
);
