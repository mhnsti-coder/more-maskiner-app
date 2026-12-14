-- Add the shared project identity fields required by the approved
-- Calendar & Planning specification.
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS project_number text,
  ADD COLUMN IF NOT EXISTS start_date date;

-- Existing open projects receive a technical transition date.
-- Completed projects are deliberately left unchanged.
UPDATE public.projects
SET start_date = DATE '2026-12-01'
WHERE status <> 'completed'
  AND start_date IS NULL;

-- Project numbers are unique within a company when supplied.
CREATE UNIQUE INDEX IF NOT EXISTS projects_company_project_number_unique
  ON public.projects (company_id, lower(btrim(project_number)))
  WHERE project_number IS NOT NULL AND btrim(project_number) <> '';

-- Keep legacy archived rows valid while introducing the planned state.
ALTER TABLE public.projects
  DROP CONSTRAINT IF EXISTS projects_status_check;

ALTER TABLE public.projects
  ADD CONSTRAINT projects_status_check
  CHECK (status = ANY (ARRAY['planned'::text, 'active'::text, 'completed'::text, 'archived'::text]));
