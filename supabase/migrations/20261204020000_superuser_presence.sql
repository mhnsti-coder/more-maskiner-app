-- Server-controlled presence for the global ByggKalk superuser.
create table if not exists public.user_presence_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_key uuid not null,
  company_id uuid references public.companies(id) on delete set null,
  last_activity_at timestamptz not null default now(),
  signed_out_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, session_key)
);
create index if not exists user_presence_sessions_activity_idx
  on public.user_presence_sessions (last_activity_at desc);
alter table public.user_presence_sessions enable row level security;
revoke all on public.user_presence_sessions from anon, authenticated, public;
grant all on public.user_presence_sessions to service_role;
