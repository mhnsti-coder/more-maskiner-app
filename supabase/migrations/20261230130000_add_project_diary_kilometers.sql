alter table public.project_diary_entries
  add column if not exists kilometers numeric(10,2) not null default 0;

alter table public.project_diary_entries
  add constraint project_diary_entries_kilometers_nonnegative
  check (kilometers >= 0);

create index if not exists project_diary_entries_company_project_kilometers_idx
  on public.project_diary_entries (company_id, project_id)
  where kilometers > 0;
