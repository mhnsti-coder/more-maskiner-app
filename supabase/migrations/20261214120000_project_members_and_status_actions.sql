create table if not exists public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null,
  added_by uuid not null,
  created_at timestamptz not null default now(),
  primary key (project_id,user_id),
  foreign key (company_id,user_id) references public.company_members(company_id,user_id) on delete cascade
);
create index if not exists project_members_company_user_idx on public.project_members(company_id,user_id);
insert into public.project_members(project_id,company_id,user_id,added_by)
select p.id,p.company_id,p.created_by,p.created_by
from public.projects p
join public.company_members cm on cm.company_id=p.company_id and cm.user_id=p.created_by
on conflict(project_id,user_id) do nothing;
alter table public.project_members enable row level security;
drop policy if exists "Company members can view project members" on public.project_members;
create policy "Company members can view project members" on public.project_members
for select to authenticated using (private.is_company_member(company_id));
drop policy if exists "Company members can add project members" on public.project_members;
create policy "Company members can add project members" on public.project_members
for insert to authenticated with check (
  private.is_company_member(company_id)
  and exists(select 1 from public.projects p where p.id=project_id and p.company_id=company_id)
  and exists(select 1 from public.company_members cm where cm.company_id=company_id and cm.user_id=user_id)
  and added_by=(select auth.uid())
);
drop policy if exists "Company members can remove project members" on public.project_members;
create policy "Company members can remove project members" on public.project_members
for delete to authenticated using (private.is_company_member(company_id));
