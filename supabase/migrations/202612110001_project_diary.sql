-- Personal project diary. Entries and reusable comments belong to one user only.
create table if not exists public.project_diary_entries (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null,
  project_name text not null,
  work_date date not null,
  entry_type text not null check (entry_type in ('hours','time_range')),
  hours numeric(7,2) not null check (hours > 0 and hours <= 24),
  start_time time,
  end_time time,
  break_minutes integer not null default 0 check (break_minutes in (0,30,45,60,75,90)),
  comment text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_diary_project_company_fk foreign key (project_id, company_id)
    references public.projects(id, company_id) on delete restrict,
  constraint project_diary_entry_fields_check check (
    (entry_type = 'hours' and start_time is null and end_time is null and break_minutes = 0)
    or
    (entry_type = 'time_range' and start_time is not null and end_time is not null)
  )
);
create index if not exists project_diary_entries_user_date_idx
  on public.project_diary_entries(user_id, work_date desc);
create index if not exists project_diary_entries_user_project_date_idx
  on public.project_diary_entries(user_id, project_id, work_date desc);
alter table public.project_diary_entries enable row level security;
create policy "Users manage own project diary entries"
on public.project_diary_entries
for all
to authenticated
using (
  user_id = auth.uid()
  and exists (select 1 from public.company_members cm where cm.company_id = project_diary_entries.company_id and cm.user_id = auth.uid())
)
with check (
  user_id = auth.uid()
  and exists (select 1 from public.company_members cm where cm.company_id = project_diary_entries.company_id and cm.user_id = auth.uid())
  and exists (select 1 from public.projects p where p.id = project_diary_entries.project_id and p.company_id = project_diary_entries.company_id)
);

create table if not exists public.project_diary_comments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  comment text not null check (char_length(btrim(comment)) between 1 and 500),
  created_at timestamptz not null default now(),
  unique (company_id, user_id, comment)
);
create index if not exists project_diary_comments_user_idx
  on public.project_diary_comments(user_id, company_id, comment);
alter table public.project_diary_comments enable row level security;
create policy "Users manage own project diary comments"
on public.project_diary_comments
for all
to authenticated
using (
  user_id = auth.uid()
  and exists (select 1 from public.company_members cm where cm.company_id = project_diary_comments.company_id and cm.user_id = auth.uid())
)
with check (
  user_id = auth.uid()
  and exists (select 1 from public.company_members cm where cm.company_id = project_diary_comments.company_id and cm.user_id = auth.uid())
);
