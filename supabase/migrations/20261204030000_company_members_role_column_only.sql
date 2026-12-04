-- Restrict company membership edits to the role column only.
-- The application only exposes role changes; user_id and company_id must remain immutable.
revoke update on table public.company_members from authenticated;
grant update (role) on table public.company_members to authenticated;
