-- Keep diary history when a project is deleted.
-- project_id remains as a historical identifier and project_name is the display snapshot.
-- New diary entries are still validated against an existing project by the RLS WITH CHECK policy.
alter table public.project_diary_entries
  drop constraint if exists project_diary_project_company_fk;
