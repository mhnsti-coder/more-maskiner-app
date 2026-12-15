-- Add the optional planned end date used by the Project Overview.
-- Existing projects remain unchanged and receive NULL.
alter table public.projects
  add column if not exists planned_end_date date;

alter table public.projects
  drop constraint if exists projects_planned_end_date_after_start_check;

alter table public.projects
  add constraint projects_planned_end_date_after_start_check
  check (planned_end_date is null or start_date is null or planned_end_date >= start_date);
