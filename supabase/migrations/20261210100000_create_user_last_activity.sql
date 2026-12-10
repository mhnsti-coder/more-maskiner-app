-- Persist the latest real interaction separately from the short-lived session heartbeat.
-- Only the trusted user-presence Edge Function (service_role) may read or write this table.
create table public.user_last_activity (
  user_id uuid primary key references auth.users(id) on delete cascade,
  last_activity_at timestamptz not null default now()
);

alter table public.user_last_activity enable row level security;

revoke all on table public.user_last_activity from public, anon, authenticated;
grant all on table public.user_last_activity to service_role;

comment on table public.user_last_activity is
  'Latest actual app interaction per user; access is restricted to the user-presence and superuser Edge Functions.';
