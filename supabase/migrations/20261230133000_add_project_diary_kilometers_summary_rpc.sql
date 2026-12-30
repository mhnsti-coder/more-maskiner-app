create or replace function public.get_project_diary_kilometers(
  p_company_id uuid,
  p_project_id uuid default null
)
returns table(project_id uuid, work_date date, total_kilometers numeric)
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if not coalesce(private.is_company_member(p_company_id), false) then
    raise exception 'Active company membership required';
  end if;
  if p_project_id is not null and not exists (
    select 1 from public.projects p
    where p.id = p_project_id and p.company_id = p_company_id
  ) then
    raise exception 'Project not found';
  end if;
  return query
  select e.project_id, e.work_date, sum(e.kilometers)::numeric
  from public.project_diary_entries e
  where e.company_id = p_company_id
    and (p_project_id is null or e.project_id = p_project_id)
    and e.kilometers > 0
  group by e.project_id, e.work_date
  order by e.project_id, e.work_date;
end;
$function$;

revoke all on function public.get_project_diary_kilometers(uuid, uuid) from public;
grant execute on function public.get_project_diary_kilometers(uuid, uuid) to authenticated;
