-- Optional per-user recipients for company Interninfo posts.
alter table public.interninfo_posts
  add column if not exists recipient_user_ids uuid[] not null default '{}'::uuid[];

-- Empty recipient list means company-wide. Otherwise only listed members can read.
drop policy if exists "Interninfo members can read company posts" on public.interninfo_posts;
create policy "Interninfo members can read addressed company posts" on public.interninfo_posts
for select to authenticated
using (
  private.is_company_member(company_id)
  and (
    author_id = (select auth.uid())
    or cardinality(recipient_user_ids) = 0
    or (select auth.uid()) = any(recipient_user_ids)
  )
);

-- Managers may publish only to users who are members of the same company.
drop policy if exists "Interninfo managers can publish posts" on public.interninfo_posts;
create policy "Interninfo managers can publish posts" on public.interninfo_posts
for insert to authenticated
with check (
  private.can_manage_company(company_id)
  and author_id = (select auth.uid())
  and not exists (
    select 1
    from unnest(recipient_user_ids) as recipient(user_id)
    where not exists (
      select 1 from public.company_members cm
      where cm.company_id = interninfo_posts.company_id
        and cm.user_id = recipient.user_id
    )
  )
);

-- Read receipts must not reveal or mutate receipt state for posts the caller
-- is not allowed to read. Apply the same rule to INSERT, UPDATE and DELETE.
drop policy if exists "Users can mark own Interninfo reads" on public.interninfo_reads;
create policy "Users can mark own addressed Interninfo reads" on public.interninfo_reads
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.interninfo_posts p
    where p.id = post_id
      and private.is_company_member(p.company_id)
      and (
        p.author_id = (select auth.uid())
        or cardinality(p.recipient_user_ids) = 0
        or (select auth.uid()) = any(p.recipient_user_ids)
      )
  )
);

drop policy if exists "Users can update own Interninfo receipts" on public.interninfo_reads;
create policy "Users can update own addressed Interninfo receipts" on public.interninfo_reads
for update to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.interninfo_posts p
    where p.id = post_id
      and private.is_company_member(p.company_id)
      and (
        p.author_id = (select auth.uid())
        or cardinality(p.recipient_user_ids) = 0
        or (select auth.uid()) = any(p.recipient_user_ids)
      )
  )
)
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.interninfo_posts p
    where p.id = post_id
      and private.is_company_member(p.company_id)
      and (
        p.author_id = (select auth.uid())
        or cardinality(p.recipient_user_ids) = 0
        or (select auth.uid()) = any(p.recipient_user_ids)
      )
  )
);

drop policy if exists "Users can remove own Interninfo receipts" on public.interninfo_reads;
create policy "Users can remove own addressed Interninfo receipts" on public.interninfo_reads
for delete to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.interninfo_posts p
    where p.id = post_id
      and private.is_company_member(p.company_id)
      and (
        p.author_id = (select auth.uid())
        or cardinality(p.recipient_user_ids) = 0
        or (select auth.uid()) = any(p.recipient_user_ids)
      )
  )
);

-- Attachment metadata must follow the same recipient restriction as its post.
drop policy if exists "Interninfo members can read attachment metadata" on public.interninfo_attachments;
create policy "Interninfo recipients can read attachment metadata" on public.interninfo_attachments
for select to authenticated
using (
  private.is_company_member(company_id)
  and exists (
    select 1 from public.interninfo_posts p
    where p.id = interninfo_attachments.post_id
      and p.company_id = interninfo_attachments.company_id
      and (p.author_id = (select auth.uid()) or cardinality(p.recipient_user_ids) = 0 or (select auth.uid()) = any(p.recipient_user_ids))
  )
);

-- Remove the legacy broad bucket policy: permissive Storage policies are OR-combined.
drop policy if exists "Staff can view Interninfo attachment files" on storage.objects;

-- Private Storage objects are readable only by members addressed by the parent post.
drop policy if exists "Interninfo members can read attachments" on storage.objects;
create policy "Interninfo recipients can read attachments" on storage.objects
for select to authenticated
using (
  bucket_id = 'interninfo-attachments'
  and case
    when split_part(name,'/',1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
     and split_part(name,'/',2) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then exists (
      select 1 from public.interninfo_posts p
      where p.id = split_part(name,'/',2)::uuid
        and p.company_id = split_part(name,'/',1)::uuid
        and private.is_company_member(p.company_id)
        and (p.author_id = (select auth.uid()) or cardinality(p.recipient_user_ids) = 0 or (select auth.uid()) = any(p.recipient_user_ids))
    )
    else false
  end
);
