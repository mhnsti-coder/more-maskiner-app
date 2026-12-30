-- Delete project-linked calculations when their project is deleted.
-- Diary entries intentionally keep their historical project_id and project_name snapshot.
alter table public.build_saved_calculations
  drop constraint if exists build_saved_calculations_project_company_fk;

alter table public.build_saved_calculations
  add constraint build_saved_calculations_project_company_fk
  foreign key (project_id, company_id)
  references public.projects(id, company_id)
  on delete cascade;
