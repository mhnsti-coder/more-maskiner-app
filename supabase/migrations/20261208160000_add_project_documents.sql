-- Project documents are stored separately from facade photos in a private bucket.
create table if not exists public.project_documents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  file_name text not null,
  storage_path text not null unique,
  mime_type text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 52428800),
  uploaded_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint project_documents_project_company_fk
    foreign key (project_id, company_id)
    references public.projects(id, company_id) on delete cascade
);

create index if not exists project_documents_project_created_idx
  on public.project_documents(company_id, project_id, created_at desc);

alter table public.project_documents enable row level security;

create policy "Company members can view project documents"
on public.project_documents for select to authenticated
using (
  (select private.is_company_member(company_id))
  and exists (
    select 1 from public.projects p
    where p.id = project_documents.project_id
      and p.company_id = project_documents.company_id
  )
);

create policy "Company members can add project documents"
on public.project_documents for insert to authenticated
with check (
  (select private.is_company_member(company_id))
  and uploaded_by = (select auth.uid())
  and exists (
    select 1 from public.projects p
    where p.id = project_documents.project_id
      and p.company_id = project_documents.company_id
  )
);

create policy "Authorized project members can delete project documents"
on public.project_documents for delete to authenticated
using (
  (select private.is_company_member(company_id))
  and (
    uploaded_by = (select auth.uid())
    or (select private.can_manage_company(company_id))
    or exists (
      select 1 from public.projects p
      where p.id = project_documents.project_id
        and p.company_id = project_documents.company_id
        and p.created_by = (select auth.uid())
    )
  )
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-documents',
  'project-documents',
  false,
  52428800,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain',
    'text/csv',
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif',
    'application/acad',
    'application/dxf',
    'application/octet-stream'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Company members can upload project documents"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'project-documents'
  and (select private.is_company_member(((storage.foldername(name))[1])::uuid))
  and exists (
    select 1 from public.projects p
    where p.id = ((storage.foldername(name))[2])::uuid
      and p.company_id = ((storage.foldername(name))[1])::uuid
  )
);

create policy "Company members can read project documents"
on storage.objects for select to authenticated
using (
  bucket_id = 'project-documents'
  and (select private.is_company_member(((storage.foldername(name))[1])::uuid))
  and exists (
    select 1 from public.project_documents d
    where d.storage_path = objects.name
      and d.company_id = ((storage.foldername(name))[1])::uuid
      and d.project_id = ((storage.foldername(name))[2])::uuid
  )
);

create policy "Authorized members can delete project document objects"
on storage.objects for delete to authenticated
using (
  bucket_id = 'project-documents'
  and exists (
    select 1 from public.project_documents d
    where d.storage_path = objects.name
      and (select private.is_company_member(d.company_id))
      and (
        d.uploaded_by = (select auth.uid())
        or (select private.can_manage_company(d.company_id))
        or exists (
          select 1 from public.projects p
          where p.id = d.project_id
            and p.company_id = d.company_id
            and p.created_by = (select auth.uid())
        )
      )
  )
);

grant select, insert, delete on public.project_documents to authenticated;
