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
    cardinality(recipient_user_ids) = 0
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
