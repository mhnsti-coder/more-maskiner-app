-- Global Interninfo routing for ByggKalk.
-- Existing company posts are preserved: empty recipient arrays become company-wide,
-- non-empty arrays remain addressed to the listed company members.
alter table public.interninfo_posts
  add column if not exists recipient_scope text not null default 'all';

update public.interninfo_posts
set recipient_scope = case
  when cardinality(recipient_user_ids) = 0 then 'all'
  else 'selected'
end
where recipient_scope is null or recipient_scope = 'all';

alter table public.interninfo_posts
  drop constraint if exists interninfo_posts_recipient_scope_check;
alter table public.interninfo_posts
  add constraint interninfo_posts_recipient_scope_check
  check (recipient_scope in ('all','selected','superuser'));

-- A global Superuser may read company-wide posts across companies, but never
-- private selected-recipient posts unless explicitly included as a recipient.
drop policy if exists "Interninfo members can read addressed company posts" on public.interninfo_posts;
drop policy if exists "Interninfo global recipients can read posts" on public.interninfo_posts;
create policy "Interninfo global recipients can read posts"
on public.interninfo_posts for select to authenticated
using (
  author_id = (select auth.uid())
  or (
    recipient_scope = 'all'
    and (private.is_company_member(company_id) or public.is_superuser())
  )
  or (
    recipient_scope = 'selected'
    and (select auth.uid()) = any(recipient_user_ids)
    and (private.is_company_member(company_id) or public.is_superuser())
  )
  or (
    recipient_scope = 'superuser'
    and public.is_superuser()
  )
);

-- Company managers can address their own company or send directly to Superuser.
-- Global Superuser can publish into any company scope; selected IDs must still
-- belong to that specific company. Global broadcasts are represented by one post
-- per company so existing company-scoped storage and history remain intact.
drop policy if exists "Interninfo managers can publish posts" on public.interninfo_posts;
drop policy if exists "Interninfo managers and superusers can publish posts" on public.interninfo_posts;
create policy "Interninfo managers and superusers can publish posts"
on public.interninfo_posts for insert to authenticated
with check (
  author_id = (select auth.uid())
  and (
    public.is_superuser()
    or private.can_manage_company(company_id)
  )
  and (
    recipient_scope <> 'selected'
    or not exists (
      select 1
      from unnest(recipient_user_ids) as recipient(user_id)
      where not exists (
        select 1 from public.company_members cm
        where cm.company_id = interninfo_posts.company_id
          and cm.user_id = recipient.user_id
      )
    )
  )
  and (
    recipient_scope = 'selected'
    or cardinality(recipient_user_ids) = 0
  )
);

-- Read receipts follow the exact same visibility rules as their parent post.
drop policy if exists "Users can read own addressed Interninfo receipts" on public.interninfo_reads;
drop policy if exists "Users can mark own addressed Interninfo reads" on public.interninfo_reads;
drop policy if exists "Users can update own addressed Interninfo receipts" on public.interninfo_reads;
drop policy if exists "Users can remove own addressed Interninfo receipts" on public.interninfo_reads;

create policy "Users can read own visible Interninfo receipts"
on public.interninfo_reads for select to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.interninfo_posts p
    where p.id = interninfo_reads.post_id
      and (
        p.author_id = (select auth.uid())
        or (p.recipient_scope = 'all' and (private.is_company_member(p.company_id) or public.is_superuser()))
        or (p.recipient_scope = 'selected' and (select auth.uid()) = any(p.recipient_user_ids)
            and (private.is_company_member(p.company_id) or public.is_superuser()))
        or (p.recipient_scope = 'superuser' and public.is_superuser())
      )
  )
);
create policy "Users can mark own visible Interninfo reads"
on public.interninfo_reads for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.interninfo_posts p
    where p.id = interninfo_reads.post_id
      and (
        p.author_id = (select auth.uid())
        or (p.recipient_scope = 'all' and (private.is_company_member(p.company_id) or public.is_superuser()))
        or (p.recipient_scope = 'selected' and (select auth.uid()) = any(p.recipient_user_ids)
            and (private.is_company_member(p.company_id) or public.is_superuser()))
        or (p.recipient_scope = 'superuser' and public.is_superuser())
      )
  )
);
create policy "Users can update own visible Interninfo reads"
on public.interninfo_reads for update to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.interninfo_posts p
    where p.id = interninfo_reads.post_id
      and (
        p.author_id = (select auth.uid())
        or (p.recipient_scope = 'all' and (private.is_company_member(p.company_id) or public.is_superuser()))
        or (p.recipient_scope = 'selected' and (select auth.uid()) = any(p.recipient_user_ids)
            and (private.is_company_member(p.company_id) or public.is_superuser()))
        or (p.recipient_scope = 'superuser' and public.is_superuser())
      )
  )
)
with check (user_id = (select auth.uid()));
create policy "Users can remove own visible Interninfo reads"
on public.interninfo_reads for delete to authenticated
using (user_id = (select auth.uid()));

-- Attachments inherit visibility from their parent post. The author and all
-- authorized recipients can read metadata and files; other company members cannot.
drop policy if exists "Interninfo recipients can read attachment metadata" on public.interninfo_attachments;
drop policy if exists "Interninfo global recipients can read attachment metadata" on public.interninfo_attachments;
create policy "Interninfo global recipients can read attachment metadata"
on public.interninfo_attachments for select to authenticated
using (
  exists (
    select 1 from public.interninfo_posts p
    where p.id = interninfo_attachments.post_id
      and p.company_id = interninfo_attachments.company_id
      and (
        p.author_id = (select auth.uid())
        or (p.recipient_scope = 'all' and (private.is_company_member(p.company_id) or public.is_superuser()))
        or (p.recipient_scope = 'selected' and (select auth.uid()) = any(p.recipient_user_ids)
            and (private.is_company_member(p.company_id) or public.is_superuser()))
        or (p.recipient_scope = 'superuser' and public.is_superuser())
      )
  )
);

drop policy if exists "Interninfo recipients can read attachments" on storage.objects;
drop policy if exists "Interninfo global recipients can read attachments" on storage.objects;
create policy "Interninfo global recipients can read attachments"
on storage.objects for select to authenticated
using (
  bucket_id = 'interninfo-attachments'
  and case
    when split_part(name,'/',1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
     and split_part(name,'/',2) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{12}$'
    then exists (
      select 1 from public.interninfo_posts p
      where p.id = split_part(name,'/',2)::uuid
        and p.company_id = split_part(name,'/',1)::uuid
        and (
          p.author_id = (select auth.uid())
          or (p.recipient_scope = 'all' and (private.is_company_member(p.company_id) or public.is_superuser()))
          or (p.recipient_scope = 'selected' and (select auth.uid()) = any(p.recipient_user_ids)
              and (private.is_company_member(p.company_id) or public.is_superuser()))
          or (p.recipient_scope = 'superuser' and public.is_superuser())
        )
    )
    else false
  end
);

-- Superuser push subscriptions may be registered for every company so that
-- company-wide and superuser-only messages can notify the global recipient.
drop policy if exists "Users can manage own company push subscriptions" on public.interninfo_push_subscriptions;
create policy "Users can manage own company and superuser push subscriptions"
on public.interninfo_push_subscriptions for all to authenticated
using (
  user_id = (select auth.uid())
  and (private.is_company_member(company_id) or public.is_superuser())
)
with check (
  user_id = (select auth.uid())
  and (private.is_company_member(company_id) or public.is_superuser())
);


-- Superuser may upload attachment metadata and objects for global posts in any
-- company. The parent post must exist and be authored by the caller.
drop policy if exists "Interninfo managers can add attachment metadata" on public.interninfo_attachments;
create policy "Interninfo managers and superusers can add attachment metadata"
on public.interninfo_attachments for insert to authenticated
with check (
  (private.can_manage_company(company_id) or public.is_superuser())
  and object_path like company_id::text || '/' || post_id::text || '/%'
  and exists (
    select 1 from public.interninfo_posts p
    where p.id = interninfo_attachments.post_id
      and p.company_id = interninfo_attachments.company_id
      and p.author_id = (select auth.uid())
  )
);

drop policy if exists "Interninfo managers can upload attachments" on storage.objects;
create policy "Interninfo managers and superusers can upload attachments"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'interninfo-attachments'
  and case
    when split_part(name,'/',1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
     and split_part(name,'/',2) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then (
      private.can_manage_company(split_part(name,'/',1)::uuid)
      or (
        public.is_superuser()
        and exists (
          select 1 from public.interninfo_posts p
          where p.id = split_part(name,'/',2)::uuid
            and p.company_id = split_part(name,'/',1)::uuid
            and p.author_id = (select auth.uid())
        )
      )
    )
    else false
  end
);


-- Fail closed for older cached clients that omit recipient_scope while sending
-- a non-empty selected-recipient array. Such a post must never become "all".
alter table public.interninfo_posts
  drop constraint if exists interninfo_posts_recipient_scope_payload_check;
alter table public.interninfo_posts
  add constraint interninfo_posts_recipient_scope_payload_check
  check (
    (recipient_scope = 'selected' and cardinality(recipient_user_ids) > 0)
    or (recipient_scope in ('all','superuser') and cardinality(recipient_user_ids) = 0)
  );

-- Keep read-receipt UPDATE/DELETE constrained to posts the caller can actually see.
drop policy if exists "Users can update own visible Interninfo reads" on public.interninfo_reads;
create policy "Users can update own visible Interninfo reads"
on public.interninfo_reads for update to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.interninfo_posts p
    where p.id = interninfo_reads.post_id
      and (
        p.author_id = (select auth.uid())
        or (p.recipient_scope = 'all' and (private.is_company_member(p.company_id) or public.is_superuser()))
        or (p.recipient_scope = 'selected' and (select auth.uid()) = any(p.recipient_user_ids)
            and (private.is_company_member(p.company_id) or public.is_superuser()))
        or (p.recipient_scope = 'superuser' and public.is_superuser())
      )
  )
)
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.interninfo_posts p
    where p.id = interninfo_reads.post_id
      and (
        p.author_id = (select auth.uid())
        or (p.recipient_scope = 'all' and (private.is_company_member(p.company_id) or public.is_superuser()))
        or (p.recipient_scope = 'selected' and (select auth.uid()) = any(p.recipient_user_ids)
            and (private.is_company_member(p.company_id) or public.is_superuser()))
        or (p.recipient_scope = 'superuser' and public.is_superuser())
      )
  )
);
drop policy if exists "Users can remove own visible Interninfo reads" on public.interninfo_reads;
create policy "Users can remove own visible Interninfo reads"
on public.interninfo_reads for delete to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.interninfo_posts p
    where p.id = interninfo_reads.post_id
      and (
        p.author_id = (select auth.uid())
        or (p.recipient_scope = 'all' and (private.is_company_member(p.company_id) or public.is_superuser()))
        or (p.recipient_scope = 'selected' and (select auth.uid()) = any(p.recipient_user_ids)
            and (private.is_company_member(p.company_id) or public.is_superuser()))
        or (p.recipient_scope = 'superuser' and public.is_superuser())
      )
  )
);


-- Service-role-only recipient lookup used by the push function. The account
-- registry remains private; no authenticated client can enumerate Superusers.
create or replace function public.list_active_superuser_ids()
returns table(user_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select a.user_id
  from private.superuser_accounts a
  where a.active = true;
$$;
revoke all on function public.list_active_superuser_ids() from public, anon, authenticated;
grant execute on function public.list_active_superuser_ids() to service_role;
