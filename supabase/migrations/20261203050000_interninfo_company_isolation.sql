-- Company-scoped Interninfo foundation.
create table if not exists public.interninfo_posts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete restrict,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  body text not null default '' check (char_length(body) <= 12000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists interninfo_posts_company_created_idx
  on public.interninfo_posts(company_id, created_at desc);

create table if not exists public.interninfo_reads (
  post_id uuid not null references public.interninfo_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key(post_id,user_id)
);
create index if not exists interninfo_reads_user_idx on public.interninfo_reads(user_id,post_id);

create table if not exists public.interninfo_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth_secret text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id,company_id,endpoint)
);
create index if not exists interninfo_push_company_user_idx
  on public.interninfo_push_subscriptions(company_id,user_id);

alter table public.interninfo_posts enable row level security;
alter table public.interninfo_reads enable row level security;
alter table public.interninfo_push_subscriptions enable row level security;

revoke all on public.interninfo_posts, public.interninfo_reads, public.interninfo_push_subscriptions from anon, public;
grant select,insert,update,delete on public.interninfo_posts to authenticated;
grant select,insert,update,delete on public.interninfo_reads to authenticated;
grant select,insert,update,delete on public.interninfo_push_subscriptions to authenticated;

drop policy if exists "Interninfo members can read company posts" on public.interninfo_posts;
create policy "Interninfo members can read company posts"
on public.interninfo_posts for select to authenticated
using (private.is_company_member(company_id));

drop policy if exists "Interninfo managers can publish posts" on public.interninfo_posts;
create policy "Interninfo managers can publish posts"
on public.interninfo_posts for insert to authenticated
with check (private.can_manage_company(company_id) and author_id = (select auth.uid()));

drop policy if exists "Interninfo managers can edit posts" on public.interninfo_posts;
create policy "Interninfo managers can edit posts"
on public.interninfo_posts for update to authenticated
using (private.can_manage_company(company_id))
with check (private.can_manage_company(company_id));

drop policy if exists "Interninfo managers can delete posts" on public.interninfo_posts;
create policy "Interninfo managers can delete posts"
on public.interninfo_posts for delete to authenticated
using (private.can_manage_company(company_id));

drop policy if exists "Users can read own Interninfo receipts" on public.interninfo_reads;
create policy "Users can read own Interninfo receipts"
on public.interninfo_reads for select to authenticated
using (user_id = (select auth.uid()) and exists (
  select 1 from public.interninfo_posts p
  where p.id = post_id and private.is_company_member(p.company_id)
));

drop policy if exists "Users can mark own Interninfo reads" on public.interninfo_reads;
create policy "Users can mark own Interninfo reads"
on public.interninfo_reads for insert to authenticated
with check (user_id = (select auth.uid()) and exists (
  select 1 from public.interninfo_posts p
  where p.id = post_id and private.is_company_member(p.company_id)
));

drop policy if exists "Users can update own Interninfo receipts" on public.interninfo_reads;
create policy "Users can update own Interninfo receipts"
on public.interninfo_reads for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Users can remove own Interninfo receipts" on public.interninfo_reads;
create policy "Users can remove own Interninfo receipts"
on public.interninfo_reads for delete to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can manage own company push subscriptions" on public.interninfo_push_subscriptions;
create policy "Users can manage own company push subscriptions"
on public.interninfo_push_subscriptions for all to authenticated
using (user_id = (select auth.uid()) and private.is_company_member(company_id))
with check (user_id = (select auth.uid()) and private.is_company_member(company_id));

-- Private attachment bucket: object path begins with company UUID.
drop policy if exists "Interninfo members can read attachments" on storage.objects;
create policy "Interninfo members can read attachments"
on storage.objects for select to authenticated
using (bucket_id = 'interninfo-attachments'
  and case when split_part(name,'/',1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12});

drop policy if exists "Interninfo managers can upload attachments" on storage.objects;
create policy "Interninfo managers can upload attachments"
on storage.objects for insert to authenticated
with check (bucket_id = 'interninfo-attachments'
  and case when split_part(name,'/',1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12});

drop policy if exists "Interninfo managers can update attachments" on storage.objects;
create policy "Interninfo managers can update attachments"
on storage.objects for update to authenticated
using (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid))
with check (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

drop policy if exists "Interninfo managers can delete attachments" on storage.objects;
create policy "Interninfo managers can delete attachments"
on storage.objects for delete to authenticated
using (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

create table if not exists public.interninfo_attachments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.interninfo_posts(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  object_path text not null unique,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 15728640),
  created_at timestamptz not null default now()
);
create index if not exists interninfo_attachments_post_idx on public.interninfo_attachments(post_id);
alter table public.interninfo_attachments enable row level security;
revoke all on public.interninfo_attachments from anon, public;
grant select,insert,delete on public.interninfo_attachments to authenticated;

drop policy if exists "Interninfo members can read attachment metadata" on public.interninfo_attachments;
create policy "Interninfo members can read attachment metadata"
on public.interninfo_attachments for select to authenticated
using (private.is_company_member(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can add attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can add attachment metadata"
on public.interninfo_attachments for insert to authenticated
with check (private.can_manage_company(company_id) and object_path like company_id::text || '/%' and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can delete attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can delete attachment metadata"
on public.interninfo_attachments for delete to authenticated
using (private.can_manage_company(company_id));
 then private.is_company_member(split_part(name,'/',1)::uuid) else false end);

drop policy if exists "Interninfo managers can upload attachments" on storage.objects;
create policy "Interninfo managers can upload attachments"
on storage.objects for insert to authenticated
with check (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

drop policy if exists "Interninfo managers can update attachments" on storage.objects;
create policy "Interninfo managers can update attachments"
on storage.objects for update to authenticated
using (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid))
with check (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

drop policy if exists "Interninfo managers can delete attachments" on storage.objects;
create policy "Interninfo managers can delete attachments"
on storage.objects for delete to authenticated
using (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

create table if not exists public.interninfo_attachments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.interninfo_posts(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  object_path text not null unique,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 15728640),
  created_at timestamptz not null default now()
);
create index if not exists interninfo_attachments_post_idx on public.interninfo_attachments(post_id);
alter table public.interninfo_attachments enable row level security;
revoke all on public.interninfo_attachments from anon, public;
grant select,insert,delete on public.interninfo_attachments to authenticated;

drop policy if exists "Interninfo members can read attachment metadata" on public.interninfo_attachments;
create policy "Interninfo members can read attachment metadata"
on public.interninfo_attachments for select to authenticated
using (private.is_company_member(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can add attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can add attachment metadata"
on public.interninfo_attachments for insert to authenticated
with check (private.can_manage_company(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can delete attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can delete attachment metadata"
on public.interninfo_attachments for delete to authenticated
using (private.can_manage_company(company_id));
 then private.can_manage_company(split_part(name,'/',1)::uuid) else false end);

drop policy if exists "Interninfo managers can update attachments" on storage.objects;
create policy "Interninfo managers can update attachments"
on storage.objects for update to authenticated
using (bucket_id = 'interninfo-attachments'
  and case when split_part(name,'/',1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})
with check (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

drop policy if exists "Interninfo managers can delete attachments" on storage.objects;
create policy "Interninfo managers can delete attachments"
on storage.objects for delete to authenticated
using (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

create table if not exists public.interninfo_attachments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.interninfo_posts(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  object_path text not null unique,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 15728640),
  created_at timestamptz not null default now()
);
create index if not exists interninfo_attachments_post_idx on public.interninfo_attachments(post_id);
alter table public.interninfo_attachments enable row level security;
revoke all on public.interninfo_attachments from anon, public;
grant select,insert,delete on public.interninfo_attachments to authenticated;

drop policy if exists "Interninfo members can read attachment metadata" on public.interninfo_attachments;
create policy "Interninfo members can read attachment metadata"
on public.interninfo_attachments for select to authenticated
using (private.is_company_member(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can add attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can add attachment metadata"
on public.interninfo_attachments for insert to authenticated
with check (private.can_manage_company(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can delete attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can delete attachment metadata"
on public.interninfo_attachments for delete to authenticated
using (private.can_manage_company(company_id));
 then private.is_company_member(split_part(name,'/',1)::uuid) else false end);

drop policy if exists "Interninfo managers can upload attachments" on storage.objects;
create policy "Interninfo managers can upload attachments"
on storage.objects for insert to authenticated
with check (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

drop policy if exists "Interninfo managers can update attachments" on storage.objects;
create policy "Interninfo managers can update attachments"
on storage.objects for update to authenticated
using (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid))
with check (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

drop policy if exists "Interninfo managers can delete attachments" on storage.objects;
create policy "Interninfo managers can delete attachments"
on storage.objects for delete to authenticated
using (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

create table if not exists public.interninfo_attachments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.interninfo_posts(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  object_path text not null unique,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 15728640),
  created_at timestamptz not null default now()
);
create index if not exists interninfo_attachments_post_idx on public.interninfo_attachments(post_id);
alter table public.interninfo_attachments enable row level security;
revoke all on public.interninfo_attachments from anon, public;
grant select,insert,delete on public.interninfo_attachments to authenticated;

drop policy if exists "Interninfo members can read attachment metadata" on public.interninfo_attachments;
create policy "Interninfo members can read attachment metadata"
on public.interninfo_attachments for select to authenticated
using (private.is_company_member(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can add attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can add attachment metadata"
on public.interninfo_attachments for insert to authenticated
with check (private.can_manage_company(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can delete attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can delete attachment metadata"
on public.interninfo_attachments for delete to authenticated
using (private.can_manage_company(company_id));
 then private.can_manage_company(split_part(name,'/',1)::uuid) else false end)
with check (bucket_id = 'interninfo-attachments'
  and case when split_part(name,'/',1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12});

drop policy if exists "Interninfo managers can delete attachments" on storage.objects;
create policy "Interninfo managers can delete attachments"
on storage.objects for delete to authenticated
using (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

create table if not exists public.interninfo_attachments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.interninfo_posts(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  object_path text not null unique,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 15728640),
  created_at timestamptz not null default now()
);
create index if not exists interninfo_attachments_post_idx on public.interninfo_attachments(post_id);
alter table public.interninfo_attachments enable row level security;
revoke all on public.interninfo_attachments from anon, public;
grant select,insert,delete on public.interninfo_attachments to authenticated;

drop policy if exists "Interninfo members can read attachment metadata" on public.interninfo_attachments;
create policy "Interninfo members can read attachment metadata"
on public.interninfo_attachments for select to authenticated
using (private.is_company_member(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can add attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can add attachment metadata"
on public.interninfo_attachments for insert to authenticated
with check (private.can_manage_company(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can delete attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can delete attachment metadata"
on public.interninfo_attachments for delete to authenticated
using (private.can_manage_company(company_id));
 then private.is_company_member(split_part(name,'/',1)::uuid) else false end);

drop policy if exists "Interninfo managers can upload attachments" on storage.objects;
create policy "Interninfo managers can upload attachments"
on storage.objects for insert to authenticated
with check (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

drop policy if exists "Interninfo managers can update attachments" on storage.objects;
create policy "Interninfo managers can update attachments"
on storage.objects for update to authenticated
using (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid))
with check (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

drop policy if exists "Interninfo managers can delete attachments" on storage.objects;
create policy "Interninfo managers can delete attachments"
on storage.objects for delete to authenticated
using (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

create table if not exists public.interninfo_attachments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.interninfo_posts(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  object_path text not null unique,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 15728640),
  created_at timestamptz not null default now()
);
create index if not exists interninfo_attachments_post_idx on public.interninfo_attachments(post_id);
alter table public.interninfo_attachments enable row level security;
revoke all on public.interninfo_attachments from anon, public;
grant select,insert,delete on public.interninfo_attachments to authenticated;

drop policy if exists "Interninfo members can read attachment metadata" on public.interninfo_attachments;
create policy "Interninfo members can read attachment metadata"
on public.interninfo_attachments for select to authenticated
using (private.is_company_member(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can add attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can add attachment metadata"
on public.interninfo_attachments for insert to authenticated
with check (private.can_manage_company(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can delete attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can delete attachment metadata"
on public.interninfo_attachments for delete to authenticated
using (private.can_manage_company(company_id));
 then private.can_manage_company(split_part(name,'/',1)::uuid) else false end);

drop policy if exists "Interninfo managers can delete attachments" on storage.objects;
create policy "Interninfo managers can delete attachments"
on storage.objects for delete to authenticated
using (bucket_id = 'interninfo-attachments'
  and case when split_part(name,'/',1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12});

create table if not exists public.interninfo_attachments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.interninfo_posts(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  object_path text not null unique,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 15728640),
  created_at timestamptz not null default now()
);
create index if not exists interninfo_attachments_post_idx on public.interninfo_attachments(post_id);
alter table public.interninfo_attachments enable row level security;
revoke all on public.interninfo_attachments from anon, public;
grant select,insert,delete on public.interninfo_attachments to authenticated;

drop policy if exists "Interninfo members can read attachment metadata" on public.interninfo_attachments;
create policy "Interninfo members can read attachment metadata"
on public.interninfo_attachments for select to authenticated
using (private.is_company_member(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can add attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can add attachment metadata"
on public.interninfo_attachments for insert to authenticated
with check (private.can_manage_company(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can delete attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can delete attachment metadata"
on public.interninfo_attachments for delete to authenticated
using (private.can_manage_company(company_id));
 then private.is_company_member(split_part(name,'/',1)::uuid) else false end);

drop policy if exists "Interninfo managers can upload attachments" on storage.objects;
create policy "Interninfo managers can upload attachments"
on storage.objects for insert to authenticated
with check (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

drop policy if exists "Interninfo managers can update attachments" on storage.objects;
create policy "Interninfo managers can update attachments"
on storage.objects for update to authenticated
using (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid))
with check (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

drop policy if exists "Interninfo managers can delete attachments" on storage.objects;
create policy "Interninfo managers can delete attachments"
on storage.objects for delete to authenticated
using (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

create table if not exists public.interninfo_attachments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.interninfo_posts(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  object_path text not null unique,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 15728640),
  created_at timestamptz not null default now()
);
create index if not exists interninfo_attachments_post_idx on public.interninfo_attachments(post_id);
alter table public.interninfo_attachments enable row level security;
revoke all on public.interninfo_attachments from anon, public;
grant select,insert,delete on public.interninfo_attachments to authenticated;

drop policy if exists "Interninfo members can read attachment metadata" on public.interninfo_attachments;
create policy "Interninfo members can read attachment metadata"
on public.interninfo_attachments for select to authenticated
using (private.is_company_member(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can add attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can add attachment metadata"
on public.interninfo_attachments for insert to authenticated
with check (private.can_manage_company(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can delete attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can delete attachment metadata"
on public.interninfo_attachments for delete to authenticated
using (private.can_manage_company(company_id));
 then private.can_manage_company(split_part(name,'/',1)::uuid) else false end);

create table if not exists public.interninfo_attachments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.interninfo_posts(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  object_path text not null unique,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 15728640),
  created_at timestamptz not null default now()
);
create index if not exists interninfo_attachments_post_idx on public.interninfo_attachments(post_id);
alter table public.interninfo_attachments enable row level security;
revoke all on public.interninfo_attachments from anon, public;
grant select,insert,delete on public.interninfo_attachments to authenticated;

drop policy if exists "Interninfo members can read attachment metadata" on public.interninfo_attachments;
create policy "Interninfo members can read attachment metadata"
on public.interninfo_attachments for select to authenticated
using (private.is_company_member(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can add attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can add attachment metadata"
on public.interninfo_attachments for insert to authenticated
with check (private.can_manage_company(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can delete attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can delete attachment metadata"
on public.interninfo_attachments for delete to authenticated
using (private.can_manage_company(company_id));
 then private.is_company_member(split_part(name,'/',1)::uuid) else false end);

drop policy if exists "Interninfo managers can upload attachments" on storage.objects;
create policy "Interninfo managers can upload attachments"
on storage.objects for insert to authenticated
with check (bucket_id = 'interninfo-attachments'
  and case when split_part(name,'/',1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12});

drop policy if exists "Interninfo managers can update attachments" on storage.objects;
create policy "Interninfo managers can update attachments"
on storage.objects for update to authenticated
using (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid))
with check (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

drop policy if exists "Interninfo managers can delete attachments" on storage.objects;
create policy "Interninfo managers can delete attachments"
on storage.objects for delete to authenticated
using (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

create table if not exists public.interninfo_attachments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.interninfo_posts(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  object_path text not null unique,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 15728640),
  created_at timestamptz not null default now()
);
create index if not exists interninfo_attachments_post_idx on public.interninfo_attachments(post_id);
alter table public.interninfo_attachments enable row level security;
revoke all on public.interninfo_attachments from anon, public;
grant select,insert,delete on public.interninfo_attachments to authenticated;

drop policy if exists "Interninfo members can read attachment metadata" on public.interninfo_attachments;
create policy "Interninfo members can read attachment metadata"
on public.interninfo_attachments for select to authenticated
using (private.is_company_member(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can add attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can add attachment metadata"
on public.interninfo_attachments for insert to authenticated
with check (private.can_manage_company(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can delete attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can delete attachment metadata"
on public.interninfo_attachments for delete to authenticated
using (private.can_manage_company(company_id));
 then private.can_manage_company(split_part(name,'/',1)::uuid) else false end);

drop policy if exists "Interninfo managers can update attachments" on storage.objects;
create policy "Interninfo managers can update attachments"
on storage.objects for update to authenticated
using (bucket_id = 'interninfo-attachments'
  and case when split_part(name,'/',1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})
with check (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

drop policy if exists "Interninfo managers can delete attachments" on storage.objects;
create policy "Interninfo managers can delete attachments"
on storage.objects for delete to authenticated
using (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

create table if not exists public.interninfo_attachments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.interninfo_posts(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  object_path text not null unique,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 15728640),
  created_at timestamptz not null default now()
);
create index if not exists interninfo_attachments_post_idx on public.interninfo_attachments(post_id);
alter table public.interninfo_attachments enable row level security;
revoke all on public.interninfo_attachments from anon, public;
grant select,insert,delete on public.interninfo_attachments to authenticated;

drop policy if exists "Interninfo members can read attachment metadata" on public.interninfo_attachments;
create policy "Interninfo members can read attachment metadata"
on public.interninfo_attachments for select to authenticated
using (private.is_company_member(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can add attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can add attachment metadata"
on public.interninfo_attachments for insert to authenticated
with check (private.can_manage_company(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can delete attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can delete attachment metadata"
on public.interninfo_attachments for delete to authenticated
using (private.can_manage_company(company_id));
 then private.can_manage_company(split_part(name,'/',1)::uuid) else false end)
with check (bucket_id = 'interninfo-attachments'
  and case when split_part(name,'/',1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12});

drop policy if exists "Interninfo managers can delete attachments" on storage.objects;
create policy "Interninfo managers can delete attachments"
on storage.objects for delete to authenticated
using (bucket_id = 'interninfo-attachments'
  and private.can_manage_company(split_part(name,'/',1)::uuid));

create table if not exists public.interninfo_attachments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.interninfo_posts(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  object_path text not null unique,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 15728640),
  created_at timestamptz not null default now()
);
create index if not exists interninfo_attachments_post_idx on public.interninfo_attachments(post_id);
alter table public.interninfo_attachments enable row level security;
revoke all on public.interninfo_attachments from anon, public;
grant select,insert,delete on public.interninfo_attachments to authenticated;

drop policy if exists "Interninfo members can read attachment metadata" on public.interninfo_attachments;
create policy "Interninfo members can read attachment metadata"
on public.interninfo_attachments for select to authenticated
using (private.is_company_member(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can add attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can add attachment metadata"
on public.interninfo_attachments for insert to authenticated
with check (private.can_manage_company(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can delete attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can delete attachment metadata"
on public.interninfo_attachments for delete to authenticated
using (private.can_manage_company(company_id));
 then private.can_manage_company(split_part(name,'/',1)::uuid) else false end);

drop policy if exists "Interninfo managers can delete attachments" on storage.objects;
create policy "Interninfo managers can delete attachments"
on storage.objects for delete to authenticated
using (bucket_id = 'interninfo-attachments'
  and case when split_part(name,'/',1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12});

create table if not exists public.interninfo_attachments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.interninfo_posts(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  object_path text not null unique,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 15728640),
  created_at timestamptz not null default now()
);
create index if not exists interninfo_attachments_post_idx on public.interninfo_attachments(post_id);
alter table public.interninfo_attachments enable row level security;
revoke all on public.interninfo_attachments from anon, public;
grant select,insert,delete on public.interninfo_attachments to authenticated;

drop policy if exists "Interninfo members can read attachment metadata" on public.interninfo_attachments;
create policy "Interninfo members can read attachment metadata"
on public.interninfo_attachments for select to authenticated
using (private.is_company_member(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can add attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can add attachment metadata"
on public.interninfo_attachments for insert to authenticated
with check (private.can_manage_company(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can delete attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can delete attachment metadata"
on public.interninfo_attachments for delete to authenticated
using (private.can_manage_company(company_id));
 then private.can_manage_company(split_part(name,'/',1)::uuid) else false end);

create table if not exists public.interninfo_attachments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.interninfo_posts(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  object_path text not null unique,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 15728640),
  created_at timestamptz not null default now()
);
create index if not exists interninfo_attachments_post_idx on public.interninfo_attachments(post_id);
alter table public.interninfo_attachments enable row level security;
revoke all on public.interninfo_attachments from anon, public;
grant select,insert,delete on public.interninfo_attachments to authenticated;

drop policy if exists "Interninfo members can read attachment metadata" on public.interninfo_attachments;
create policy "Interninfo members can read attachment metadata"
on public.interninfo_attachments for select to authenticated
using (private.is_company_member(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can add attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can add attachment metadata"
on public.interninfo_attachments for insert to authenticated
with check (private.can_manage_company(company_id) and exists (
  select 1 from public.interninfo_posts p where p.id = post_id and p.company_id = company_id
));
drop policy if exists "Interninfo managers can delete attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers can delete attachment metadata"
on public.interninfo_attachments for delete to authenticated
using (private.can_manage_company(company_id));
