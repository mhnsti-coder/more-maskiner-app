create extension if not exists pgcrypto;
create schema if not exists private;

create table if not exists public.companies (
 id uuid primary key default gen_random_uuid(),
 name text not null check (char_length(trim(name)) between 2 and 120),
 created_by uuid not null references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table if not exists public.company_members (
 company_id uuid not null references public.companies(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'member' check (role in ('owner','admin','member')),
 invited_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 primary key(company_id,user_id)
);
create index if not exists company_members_user_idx on public.company_members(user_id);

create or replace function public.is_company_member(p_company_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$
 select exists(select 1 from public.company_members m where m.company_id=p_company_id and m.user_id=(select auth.uid()));
$$;

create or replace function public.has_company_role(p_company_id uuid,p_roles text[])
returns boolean language sql stable security definer set search_path=''
as $$
 select exists(select 1 from public.company_members m where m.company_id=p_company_id and m.user_id=(select auth.uid()) and m.role=any(p_roles));
$$;

create or replace function private.create_company_impl(p_name text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_id uuid;
begin
 if (select auth.uid()) is null then raise exception 'Not authenticated'; end if;
 if length(trim(coalesce(p_name,'')))<2 or length(trim(p_name))>120 then raise exception 'Företagsnamnet måste vara 2–120 tecken.'; end if;
 insert into public.companies(name,created_by) values(trim(p_name),(select auth.uid())) returning id into v_id;
 insert into public.company_members(company_id,user_id,role,invited_by) values(v_id,(select auth.uid()),'owner',(select auth.uid()));
 return v_id;
end;
$$;
create or replace function public.create_company(p_name text)
returns uuid language sql security definer set search_path=''
as $$ select private.create_company_impl(p_name); $$;
revoke all on function private.create_company_impl(text) from public;
grant execute on function public.create_company(text) to authenticated;
grant execute on function public.is_company_member(uuid) to authenticated;
grant execute on function public.has_company_role(uuid,text[]) to authenticated;

create table if not exists public.projects (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references public.companies(id) on delete cascade,
 created_by uuid not null references auth.users(id) on delete restrict,
 name text not null check(length(trim(name)) between 1 and 160),
 customer text not null default '',
 address text not null default '',
 notes text not null default '',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists projects_company_updated_idx on public.projects(company_id,updated_at desc);

create table if not exists public.project_photos (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references public.companies(id) on delete cascade,
 project_id uuid not null references public.projects(id) on delete cascade,
 name text not null default 'Fasad',
 storage_path text not null unique,
 mime_type text not null default 'image/jpeg',
 file_size bigint not null default 0,
 created_by uuid not null references auth.users(id) on delete restrict,
 created_at timestamptz not null default now()
);
create index if not exists project_photos_project_idx on public.project_photos(project_id);

create table if not exists public.project_openings (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references public.companies(id) on delete cascade,
 project_id uuid not null references public.projects(id) on delete cascade,
 photo_id uuid not null references public.project_photos(id) on delete cascade,
 marker_number integer not null check(marker_number>0),
 opening_type text not null check(opening_type in ('window','door')),
 module_width_mm integer not null check(module_width_mm>0),
 module_height_mm integer not null check(module_height_mm>0),
 x_percent numeric(6,3) not null check(x_percent between 0 and 100),
 y_percent numeric(6,3) not null check(y_percent between 0 and 100),
 notes text not null default '',
 created_by uuid not null references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists project_openings_project_idx on public.project_openings(project_id);

create table if not exists public.build_saved_calculations (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references public.companies(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete restrict,
 title text not null,
 calculation_type text not null,
 input_values jsonb not null,
 result_values jsonb not null,
 notes text not null default '',
 created_at timestamptz not null default now()
);
create index if not exists build_saved_calculations_company_idx on public.build_saved_calculations(company_id,created_at desc);

alter table public.companies enable row level security;
alter table public.company_members enable row level security;
alter table public.projects enable row level security;
alter table public.project_photos enable row level security;
alter table public.project_openings enable row level security;
alter table public.build_saved_calculations enable row level security;

drop policy if exists "members read companies" on public.companies;
create policy "members read companies" on public.companies for select to authenticated using(public.is_company_member(id));
drop policy if exists "owners update companies" on public.companies;
create policy "owners update companies" on public.companies for update to authenticated using(public.has_company_role(id,array['owner','admin'])) with check(public.has_company_role(id,array['owner','admin']));
drop policy if exists "members read membership" on public.company_members;
create policy "members read membership" on public.company_members for select to authenticated using(public.is_company_member(company_id));
drop policy if exists "owners update membership" on public.company_members;
create policy "owners update membership" on public.company_members for update to authenticated using(public.has_company_role(company_id,array['owner'])) with check(public.has_company_role(company_id,array['owner']));
drop policy if exists "members read projects" on public.projects;
create policy "members read projects" on public.projects for select to authenticated using(public.is_company_member(company_id));
drop policy if exists "members create projects" on public.projects;
create policy "members create projects" on public.projects for insert to authenticated with check(public.is_company_member(company_id) and created_by=(select auth.uid()));
drop policy if exists "members update projects" on public.projects;
create policy "members update projects" on public.projects for update to authenticated using(public.is_company_member(company_id)) with check(public.is_company_member(company_id));
drop policy if exists "admins delete projects" on public.projects;
create policy "admins delete projects" on public.projects for delete to authenticated using(public.has_company_role(company_id,array['owner','admin']) or created_by=(select auth.uid()));

drop policy if exists "members manage photos" on public.project_photos;
create policy "members manage photos" on public.project_photos for all to authenticated using(public.is_company_member(company_id)) with check(public.is_company_member(company_id) and created_by=(select auth.uid()));
drop policy if exists "members manage openings" on public.project_openings;
create policy "members manage openings" on public.project_openings for all to authenticated using(public.is_company_member(company_id)) with check(public.is_company_member(company_id) and created_by=(select auth.uid()));
drop policy if exists "members read calculations" on public.build_saved_calculations;
create policy "members read calculations" on public.build_saved_calculations for select to authenticated using(public.is_company_member(company_id));
drop policy if exists "members save calculations" on public.build_saved_calculations;
create policy "members save calculations" on public.build_saved_calculations for insert to authenticated with check(public.is_company_member(company_id) and user_id=(select auth.uid()));
drop policy if exists "owners delete calculations" on public.build_saved_calculations;
create policy "owners delete calculations" on public.build_saved_calculations for delete to authenticated using(public.has_company_role(company_id,array['owner','admin']) or user_id=(select auth.uid()));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('project-photos','project-photos',false,15728640,array['image/jpeg','image/png','image/webp','image/heic'])
on conflict(id) do update set public=false,file_size_limit=15728640,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "company members read project photos" on storage.objects;
create policy "company members read project photos" on storage.objects for select to authenticated using(bucket_id='project-photos' and public.is_company_member(((storage.foldername(name))[1])::uuid));
drop policy if exists "company members upload project photos" on storage.objects;
create policy "company members upload project photos" on storage.objects for insert to authenticated with check(bucket_id='project-photos' and public.is_company_member(((storage.foldername(name))[1])::uuid));
drop policy if exists "company members delete project photos" on storage.objects;
create policy "company members delete project photos" on storage.objects for delete to authenticated using(bucket_id='project-photos' and public.is_company_member(((storage.foldername(name))[1])::uuid));

-- Ensure the authenticated role can reach the Data API; RLS above controls rows.
grant select, update on public.companies to authenticated;
grant select, update on public.company_members to authenticated;
grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.project_photos to authenticated;
grant select, insert, update, delete on public.project_openings to authenticated;
grant select, insert, delete on public.build_saved_calculations to authenticated;
