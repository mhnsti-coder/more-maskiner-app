create or replace function public.list_my_project_ids(p_company_id uuid)
returns table(project_id uuid)
language plpgsql
stable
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
  return query
    select pm.project_id
    from public.project_members pm
    where pm.company_id = p_company_id
      and pm.user_id = auth.uid();
end;
$function$;

revoke all on function public.list_my_project_ids(uuid) from public;
grant execute on function public.list_my_project_ids(uuid) to authenticated;
