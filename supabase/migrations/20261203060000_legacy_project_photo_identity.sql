-- Prevent the same legacy facade from being imported twice into one project.
-- Existing duplicates were checked before adding this index; none were found.
create unique index if not exists project_photos_legacy_import_identity_unique
  on public.project_photos (project_id, company_id, name)
  where name like '[BK-LEGACY:%';
