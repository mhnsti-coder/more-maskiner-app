-- Align read-receipt SELECT with the same per-post recipient rules used by
-- Interninfo posts, attachment metadata and receipt mutations.
-- Keep receipts private to the signed-in user and only visible for posts
-- that the user is authorized to read.
drop policy if exists "Users can read own Interninfo receipts" on public.interninfo_reads;
drop policy if exists "Users can read own addressed Interninfo receipts" on public.interninfo_reads;

create policy "Users can read own addressed Interninfo receipts"
on public.interninfo_reads
for select
to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.interninfo_posts p
    where p.id = interninfo_reads.post_id
      and private.is_company_member(p.company_id)
      and (
        p.author_id = (select auth.uid())
        or cardinality(p.recipient_user_ids) = 0
        or (select auth.uid()) = any(p.recipient_user_ids)
      )
  )
);
