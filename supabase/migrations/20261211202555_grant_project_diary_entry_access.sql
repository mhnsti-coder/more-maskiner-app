-- Allow authenticated company members to use the project diary table.
-- Row access remains restricted by the existing project_diary_entries RLS policy.
grant select, insert, update, delete
on table public.project_diary_entries
to authenticated;
