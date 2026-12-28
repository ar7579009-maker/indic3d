-- Licence records, file details and collections.
-- Run after roles-and-visibility.sql. Safe to run again.
begin;

alter table public.assets
  add column if not exists licence_url        text not null default '',
  add column if not exists reuse              text not null default 'unknown',
  add column if not exists attribution        text not null default '',
  add column if not exists licence_checked_on date,
  add column if not exists file_size          text not null default '',
  add column if not exists texture_res        text not null default '',
  add column if not exists units              text not null default '',
  add column if not exists rigged             boolean,  -- null means not stated
  add column if not exists animated           boolean,  -- null means not stated
  add column if not exists image_alts         text[] not null default '{}';

alter table public.assets drop constraint if exists assets_licence_url_check;
alter table public.assets add constraint assets_licence_url_check
  check (licence_url = '' or licence_url ~* '^https?://');
alter table public.assets drop constraint if exists assets_reuse_check;
alter table public.assets add constraint assets_reuse_check
  check (reuse in ('commercial','noncommercial','none','unknown'));

create table if not exists public.collections (
  id          bigint generated always as identity primary key,
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title       text not null check (char_length(title) between 1 and 200),
  description text not null default '' check (char_length(description) <= 1000),
  published   boolean not null default false,
  position    integer not null default 0,
  created_at  timestamptz not null default now()
);
create table if not exists public.collection_items (
  collection_id bigint not null references public.collections (id) on delete cascade,
  asset_id      bigint not null references public.assets (id) on delete cascade,
  position      integer not null default 0,
  primary key (collection_id, asset_id)
);

revoke all on public.collections, public.collection_items from anon, authenticated;
grant select on public.collections, public.collection_items to anon, authenticated;
grant insert, update, delete on public.collections, public.collection_items to authenticated;

alter table public.collections enable row level security;
alter table public.collection_items enable row level security;

drop policy if exists "anyone reads live collections" on public.collections;
drop policy if exists "staff read collections" on public.collections;
drop policy if exists "staff add collections" on public.collections;
drop policy if exists "staff edit collections" on public.collections;
drop policy if exists "owners delete collections" on public.collections;
create policy "anyone reads live collections" on public.collections
  for select to anon, authenticated using (published);
create policy "staff read collections" on public.collections
  for select to authenticated using ((select public.is_admin()));
create policy "staff add collections" on public.collections for insert to authenticated
  with check (public.is_owner() or (public.is_admin() and not published));
create policy "staff edit collections" on public.collections for update to authenticated
  using (public.is_owner() or (public.is_admin() and not published))
  with check (public.is_owner() or (public.is_admin() and not published));
create policy "owners delete collections" on public.collections for delete to authenticated
  using (public.is_owner());

-- Visitors only ever see items that are live, have a reuse licence and have been checked.
drop policy if exists "anyone reads licensed items" on public.collection_items;
drop policy if exists "staff read items" on public.collection_items;
drop policy if exists "staff add items" on public.collection_items;
drop policy if exists "staff edit items" on public.collection_items;
drop policy if exists "staff remove items" on public.collection_items;
create policy "anyone reads licensed items" on public.collection_items
  for select to anon, authenticated using (
    exists (select 1 from public.collections c where c.id = collection_id and c.published)
    and exists (select 1 from public.assets a where a.id = asset_id and a.published
      and a.reuse in ('commercial','noncommercial') and a.licence_checked_on is not null));
create policy "staff read items" on public.collection_items
  for select to authenticated using ((select public.is_admin()));
create policy "staff add items" on public.collection_items for insert to authenticated
  with check (public.is_owner() or (public.is_admin() and exists
    (select 1 from public.collections c where c.id = collection_id and not c.published)));
create policy "staff edit items" on public.collection_items for update to authenticated
  using (public.is_owner() or (public.is_admin() and exists
    (select 1 from public.collections c where c.id = collection_id and not c.published)))
  with check (public.is_owner() or (public.is_admin() and exists
    (select 1 from public.collections c where c.id = collection_id and not c.published)));
create policy "staff remove items" on public.collection_items for delete to authenticated
  using (public.is_owner() or (public.is_admin() and exists
    (select 1 from public.collections c where c.id = collection_id and not c.published)));

-- Replaces a collection's items in one step, so a failed save keeps the old list.
create or replace function public.set_collection_items(cid bigint, asset_ids bigint[]) returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  if not (public.is_owner() or (public.is_admin() and exists
      (select 1 from public.collections c where c.id = cid and not c.published))) then
    raise exception 'Only an owner can change a live collection.';
  end if;
  delete from public.collection_items where collection_id = cid;
  insert into public.collection_items (collection_id, asset_id, position)
    select cid, u.id, u.n::int from unnest(asset_ids) with ordinality as u(id, n);
end $$;
revoke execute on function public.set_collection_items(bigint, bigint[]) from public, anon;
grant execute on function public.set_collection_items(bigint, bigint[]) to authenticated;

commit;
