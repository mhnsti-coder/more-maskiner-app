create table if not exists public.project_status_history (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  status text not null check (status in ('active','completed')),
  note text not null default '',
  changed_by uuid not null,
  created_at timestamptz not null default now()
);
create index if not exists project_status_history_project_created_idx
  on public.project_status_history(project_id,created_at desc);
alter table public.project_status_history enable row level security;
grant select on public.project_status_history to authenticated;
drop policy if exists "Company members can view project status history" on public.project_status_history;
create policy "Company members can view project status history" on public.project_status_history
for select to authenticated using (private.is_company_member(company_id));

create or replace function public.change_project_status(
  p_project_id uuid,
  p_company_id uuid,
  p_status text,
  p_note text default ''
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then raise exception 'Du måste vara inloggad.'; end if;
  if p_status not in ('active','completed') then raise exception 'Ogiltig projektstatus.'; end if;
  if not exists (
    select 1 from public.project_members pm
    where pm.project_id=p_project_id and pm.company_id=p_company_id and pm.user_id=v_user_id
  ) then raise exception 'Du är inte medlem i projektet.'; end if;
  update public.projects
  set status=p_status,updated_at=now()
  where id=p_project_id and company_id=p_company_id;
  if not found then raise exception 'Projektet kunde inte hittas.'; end if;
  insert into public.project_status_history(project_id,company_id,status,note,changed_by)
  values(p_project_id,p_company_id,p_status,left(coalesce(p_note,''),2000),v_user_id);
end;
$$;
revoke all on function public.change_project_status(uuid,uuid,text,text) from public;
grant execute on function public.change_project_status(uuid,uuid,text,text) to authenticated;
