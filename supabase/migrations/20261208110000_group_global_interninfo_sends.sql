alter table public.interninfo_posts
  add column if not exists send_group_id uuid;

create index if not exists interninfo_posts_send_group_id_idx
  on public.interninfo_posts (send_group_id)
  where send_group_id is not null;
