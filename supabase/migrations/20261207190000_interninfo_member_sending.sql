-- Allow every active company member to send Interninfo while preserving recipient privacy.
-- Existing global recipient visibility policies remain authoritative for reads.

drop policy if exists "Interninfo managers and superusers can publish posts" on public.interninfo_posts;
drop policy if exists "Interninfo managers can publish posts" on public.interninfo_posts;
create policy "Company members can publish addressed Interninfo"
on public.interninfo_posts for insert to authenticated
with check (
  author_id = (select auth.uid())
  and private.is_company_member(company_id)
  and (
    (recipient_scope = 'selected'
      and cardinality(recipient_user_ids) > 0
      and not exists (
        select 1 from unnest(recipient_user_ids) as recipient(user_id)
        where not exists (
          select 1 from public.company_members cm
          where cm.company_id = interninfo_posts.company_id
            and cm.user_id = recipient.user_id
        )
      ))
    or (recipient_scope in ('all','superuser') and cardinality(recipient_user_ids) = 0)
  )
);

-- Authors may remove their own posts; company managers retain moderation rights.
drop policy if exists "Interninfo authors and managers can delete own posts" on public.interninfo_posts;
create policy "Interninfo authors and managers can delete posts"
on public.interninfo_posts for delete to authenticated
using (
  author_id = (select auth.uid())
  or private.can_manage_company(company_id)
);

-- Any member may add attachment metadata only to a post they authored.
drop policy if exists "Interninfo managers and superusers can add attachment metadata" on public.interninfo_attachments;
create policy "Interninfo authors can add attachment metadata"
on public.interninfo_attachments for insert to authenticated
with check (
  private.is_company_member(company_id)
  and object_path like company_id::text || '/' || post_id::text || '/%'
  and exists (
    select 1 from public.interninfo_posts p
    where p.id = interninfo_attachments.post_id
      and p.company_id = interninfo_attachments.company_id
      and p.author_id = (select auth.uid())
  )
);

drop policy if exists "Interninfo managers and superusers can upload attachments" on storage.objects;
create policy "Interninfo authors can upload attachments"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'interninfo-attachments'
  and case
    when split_part(name,'/',1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
     and split_part(name,'/',2) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then private.is_company_member(split_part(name,'/',1)::uuid)
      and exists (
        select 1 from public.interninfo_posts p
        where p.id = split_part(name,'/',2)::uuid
          and p.company_id = split_part(name,'/',1)::uuid
          and p.author_id = (select auth.uid())
      )
    else false
  end
);

-- Authors may clean up their own attachment records and stored files.
drop policy if exists "Interninfo authors can delete attachment metadata" on public.interninfo_attachments;
create policy "Interninfo authors can delete attachment metadata"
on public.interninfo_attachments for delete to authenticated
using (
  exists (
    select 1 from public.interninfo_posts p
    where p.id = interninfo_attachments.post_id
      and p.company_id = interninfo_attachments.company_id
      and (p.author_id = (select auth.uid()) or private.can_manage_company(p.company_id))
  )
);

drop policy if exists "Interninfo authors can delete attachments" on storage.objects;
create policy "Interninfo authors can delete attachments"
on storage.objects for delete to authenticated
using (
  bucket_id = 'interninfo-attachments'
  and case
    when split_part(name,'/',1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
     and split_part(name,'/',2) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{12}$'
    then exists (
      select 1 from public.interninfo_posts p
      where p.id = split_part(name,'/',2)::uuid
        and p.company_id = split_part(name,'/',1)::uuid
        and (p.author_id = (select auth.uid()) or private.can_manage_company(p.company_id))
    )
    else false
  end
);
