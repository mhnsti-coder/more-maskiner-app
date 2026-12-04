-- Forward-fix the live Interninfo read-receipt policies.
-- The original recipient migration is already registered remotely, but the
-- live INSERT/UPDATE/DELETE policies still use the older company-only rule.
-- Recreate all four operations so receipt access matches post recipients.
drop policy if exists "Users can read own Interninfo receipts" on public.interninfo_reads;
drop policy if exists "Users can read own addressed Interninfo receipts" on public.interninfo_reads;
drop policy if exists "Users can mark own Interninfo reads" on public.interninfo_reads;
drop policy if exists "Users can mark own addressed Interninfo reads" on public.interninfo_reads;
drop policy if exists "Users can update own Interninfo receipts" on public.interninfo_reads;
drop policy if exists "Users can update own addressed Interninfo receipts" on public.interninfo_reads;
drop policy if exists "Users can remove own Interninfo receipts" on public.interninfo_reads;
drop policy if exists "Users can remove own addressed Interninfo receipts" on public.interninfo_reads;

create policy "Users can read own addressed Interninfo receipts"
on public.interninfo_reads for select to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.interninfo_posts p
    where p.id = interninfo_reads.post_id
      and private.is_company_member(p.company_id)
      and (p.author_id = (select auth.uid())
        or cardinality(p.recipient_user_ids) = 0
        or (select auth.uid()) = any(p.recipient_user_ids))
  )
);

create policy "Users can mark own addressed Interninfo reads"
on public.interninfo_reads for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.interninfo_posts p
    where p.id = interninfo_reads.post_id
      and private.is_company_member(p.company_id)
      and (p.author_id = (select auth.uid())
        or cardinality(p.recipient_user_ids) = 0
        or (select auth.uid()) = any(p.recipient_user_ids))
  )
);

create policy "Users can update own addressed Interninfo receipts"
on public.interninfo_reads for update to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.interninfo_posts p
    where p.id = interninfo_reads.post_id
      and private.is_company_member(p.company_id)
      and (p.author_id = (select auth.uid())
        or cardinality(p.recipient_user_ids) = 0
        or (select auth.uid()) = any(p.recipient_user_ids))
  )
)
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.interninfo_posts p
    where p.id = interninfo_reads.post_id
      and private.is_company_member(p.company_id)
      and (p.author_id = (select auth.uid())
        or cardinality(p.recipient_user_ids) = 0
        or (select auth.uid()) = any(p.recipient_user_ids))
  )
);

create policy "Users can remove own addressed Interninfo receipts"
on public.interninfo_reads for delete to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.interninfo_posts p
    where p.id = interninfo_reads.post_id
      and private.is_company_member(p.company_id)
      and (p.author_id = (select auth.uid())
        or cardinality(p.recipient_user_ids) = 0
        or (select auth.uid()) = any(p.recipient_user_ids))
  )
);
