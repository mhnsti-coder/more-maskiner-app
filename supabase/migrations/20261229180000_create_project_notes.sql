-- Dedicated project notes, separate from projects.notes and diary entries.
create table if not exists public.project_notes (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references public.companies(id) on delete cascade,
 project_id uuid not null references public.projects(id) on delete cascade,
 author_id uuid not null references auth.users(id) on delete restrict,
 body text not null check (char_length(btrim(body)) between 1 and 10000),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists project_notes_project_created_idx on public.project_notes(company_id, project_id, created_at desc);
alter table public.project_notes enable row level security;
create policy "Company members can view project notes" on public.project_notes for select to authenticated using (private.is_company_member(company_id) and exists(select 1 from public.projects p where p.id=project_notes.project_id and p.company_id=project_notes.company_id));
create policy "Company members can add project notes" on public.project_notes for insert to authenticated with check (private.is_company_member(company_id) and author_id=auth.uid() and exists(select 1 from public.projects p where p.id=project_notes.project_id and p.company_id=project_notes.company_id));
create policy "Authors and company admins can update project notes" on public.project_notes for update to authenticated using (private.is_company_member(company_id) and (author_id=auth.uid() or private.can_manage_company(company_id))) with check (private.is_company_member(company_id) and (author_id=auth.uid() or private.can_manage_company(company_id)));
create policy "Authors and company admins can delete project notes" on public.project_notes for delete to authenticated using (private.is_company_member(company_id) and (author_id=auth.uid() or private.can_manage_company(company_id)));
grant select, insert, update, delete on public.project_notes to authenticated;
