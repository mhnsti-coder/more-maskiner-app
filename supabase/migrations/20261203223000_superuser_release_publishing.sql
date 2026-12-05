-- Allow the authenticated, superuser-checked Edge Function to publish release notes.
grant select, insert on table public.app_release_notes to service_role;
