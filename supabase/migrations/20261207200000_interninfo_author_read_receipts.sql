-- Allow authors to inspect read receipts for their own Interninfo posts.
-- Recipients can still read only their own receipt; company admins retain their existing access.
drop policy if exists "Authors can read receipts for own Interninfo posts" on public.interninfo_reads;
create policy "Authors can read receipts for own Interninfo posts"
on public.interninfo_reads
for select
to authenticated
using (
  exists (
    select 1
    from public.interninfo_posts p
    where p.id = interninfo_reads.post_id
      and p.author_id = (select auth.uid())
      and private.is_company_member(p.company_id)
  )
);
