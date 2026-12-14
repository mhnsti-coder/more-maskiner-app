-- Ensure project work-time summaries use the same real profile-name sources as the company directory.
-- Backfill only rows that already have a saved project-archive work-moment ID.
update public.project_diary_entries e
set work_moment_name = b.title
from public.build_saved_calculations b
where b.id::text = e.work_moment_id
  and b.project_id = e.project_id
  and b.company_id = e.company_id
  and e.work_moment_id is not null
  and nullif(btrim(e.work_moment_name), '') is null
  and nullif(btrim(b.title), '') is not null;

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

  if not coalesce(private.is_company_member(p_company_id), false) then
    raise exception 'Active company membership required';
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
    coalesce(
      nullif(btrim(cm.full_name), ''),
      nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''),
      nullif(btrim(concat_ws(' ',
        nullif(btrim(u.raw_user_meta_data ->> 'first_name'), ''),
        nullif(btrim(u.raw_user_meta_data ->> 'last_name'), '')
      )), ''),
      nullif(btrim(u.raw_user_meta_data ->> 'given_name'), ''),
      nullif(btrim(u.raw_user_meta_data ->> 'firstName'), ''),
      nullif(btrim(u.email), ''),
      'Användare'
    ),
    e.work_moment_id,
    coalesce(nullif(btrim(e.work_moment_name), ''), 'Ej valt arbetsmoment'),
    sum(e.hours)::numeric,
    count(*)::bigint
  from public.project_diary_entries e
  left join public.company_members cm
    on cm.company_id = e.company_id
   and cm.user_id = e.user_id
  left join auth.users u
    on u.id = e.user_id
  where e.company_id = p_company_id
    and e.project_id = p_project_id
  group by e.user_id, cm.full_name, u.raw_user_meta_data, u.email, e.work_moment_id, e.work_moment_name
  order by 2, 4;
end;
$$;

revoke all on function public.get_project_diary_summary(uuid, uuid) from public;
revoke all on function public.get_project_diary_summary(uuid, uuid) from anon;
grant execute on function public.get_project_diary_summary(uuid, uuid) to authenticated;
