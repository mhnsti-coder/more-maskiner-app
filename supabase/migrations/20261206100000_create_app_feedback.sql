-- Simple company-scoped feedback from any signed-in ByggKalk user.
create table if not exists public.app_feedback (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  message text not null check (char_length(btrim(message)) between 1 and 4000),
  created_at timestamptz not null default now()
);

create index if not exists app_feedback_created_at_idx
  on public.app_feedback (created_at desc);
create index if not exists app_feedback_company_id_idx
  on public.app_feedback (company_id);

alter table public.app_feedback enable row level security;
revoke all on public.app_feedback from anon, public;
grant insert, select on public.app_feedback to authenticated;

drop policy if exists "Company members can submit feedback" on public.app_feedback;
create policy "Company members can submit feedback"
on public.app_feedback
for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and (
    (select private.is_company_member(company_id))
    or (select public.is_superuser())
  )
);

drop policy if exists "Only global superusers can read feedback" on public.app_feedback;
create policy "Only global superusers can read feedback"
on public.app_feedback
for select
to authenticated
using ((select public.is_superuser()));

-- No UPDATE or DELETE grants/policies: feedback remains an immutable record.
