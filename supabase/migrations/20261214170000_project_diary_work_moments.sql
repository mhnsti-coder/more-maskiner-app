-- Link diary time entries to a work moment saved in the selected project.
alter table public.project_diary_entries
  add column if not exists work_moment_id text,
  add column if not exists work_moment_name text not null default '';

create index if not exists project_diary_entries_project_moment_idx
  on public.project_diary_entries(company_id, project_id, work_moment_id);

-- Return project-scoped aggregates across the company's employees without exposing
-- diary rows from other projects or changing the personal diary row policy.
create or replace function public.get_project_diary_summary(
  p_project_id uuid,
  p_company_id uuid
)
returns table (
  user_id uuid,
  full_name text,
  work_moment_id text,
  work_moment_name text,
  total_hours numeric,
  entry_count bigint
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if not exists (
    select 1
    from public.company_members cm
    where cm.company_id = p_company_id
      and cm.user_id = auth.uid()
  ) then
    raise exception 'Company membership required';
  end if;

  if not exists (
    select 1
    from public.projects p
    where p.id = p_project_id
      and p.company_id = p_company_id
  ) then
    raise exception 'Project not found';
  end if;

  return query
  select
    e.user_id,
    coalesce(nullif(btrim(cm.full_name), ''), 'Medarbetare'),
    e.work_moment_id,
    coalesce(nullif(btrim(e.work_moment_name), ''), 'Ej valt arbetsmoment'),
    sum(e.hours)::numeric,
    count(*)::bigint
  from public.project_diary_entries e
  left join public.company_members cm
    on cm.company_id = e.company_id
   and cm.user_id = e.user_id
  where e.company_id = p_company_id
    and e.project_id = p_project_id
  group by e.user_id, cm.full_name, e.work_moment_id, e.work_moment_name
  order by 2, 4;
end;
$$;

revoke all on function public.get_project_diary_summary(uuid, uuid) from public;
revoke all on function public.get_project_diary_summary(uuid, uuid) from anon;
grant execute on function public.get_project_diary_summary(uuid, uuid) to authenticated;
