-- Allow company administrators to inspect read receipts for posts they manage.
-- Regular members remain restricted to their own read receipts.
drop policy if exists "Interninfo managers can read company receipts" on public.interninfo_reads;
create policy "Interninfo managers can read company receipts"
on public.interninfo_reads
for select
to authenticated
using (
  exists (
    select 1
    from public.interninfo_posts p
    where p.id = interninfo_reads.post_id
      and private.can_manage_company(p.company_id)
  )
);
