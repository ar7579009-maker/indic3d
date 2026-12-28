-- Run after schema.sql. Safe to run again.
begin;
alter table public.admins add column if not exists role text;
update public.admins set role = 'owner' where role is null;
alter table public.admins alter column role set default 'editor', alter column role set not null;
alter table public.admins drop constraint if exists admins_role_check;
alter table public.admins add constraint admins_role_check check (role in ('owner','editor'));

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = (select auth.uid()) and role = 'owner') $$;
grant execute on function public.is_owner() to anon, authenticated;

-- Per-file visibility. Files that visitors can download today stay public.
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public'
      and table_name = 'asset_files' and column_name = 'is_public') then
    alter table public.asset_files add column is_public boolean not null default false;
    update public.asset_files f set is_public = true from public.assets a
      where a.id = f.asset_id and a.published and a.is_free;
  end if;
end $$;
grant update (is_public) on public.asset_files to authenticated;

alter table public.assets alter column published set default false;
alter table public.assets drop constraint if exists assets_source_url_check;
alter table public.assets alter column source_url set default '';
alter table public.assets add constraint assets_source_url_check
  check (source_url = '' or source_url ~* '^https?://');

drop policy if exists "admins add assets" on public.assets;
drop policy if exists "admins edit assets" on public.assets;
drop policy if exists "admins delete assets" on public.assets;
drop policy if exists "staff add assets" on public.assets;
drop policy if exists "staff edit assets" on public.assets;
drop policy if exists "owners delete assets" on public.assets;
create policy "staff add assets" on public.assets for insert to authenticated
  with check (public.is_owner() or (public.is_admin() and not published));
create policy "staff edit assets" on public.assets for update to authenticated
  using (public.is_owner() or (public.is_admin() and not published))
  with check (public.is_owner() or (public.is_admin() and not published));
create policy "owners delete assets" on public.assets for delete to authenticated using (public.is_owner());

drop policy if exists "admins delete requests" on public.asset_requests;
drop policy if exists "owners delete requests" on public.asset_requests;
create policy "owners delete requests" on public.asset_requests for delete to authenticated using (public.is_owner());

drop policy if exists "public reads free published asset files" on public.asset_files;
drop policy if exists "admins add asset files" on public.asset_files;
drop policy if exists "admins delete asset files" on public.asset_files;
drop policy if exists "staff add asset files" on public.asset_files;
drop policy if exists "owners edit asset files" on public.asset_files;
drop policy if exists "staff delete asset files" on public.asset_files;
create policy "public reads free published asset files" on public.asset_files for select to anon, authenticated
  using (is_public and exists (select 1 from public.assets a
    where a.id = asset_files.asset_id and a.published and a.is_free));
create policy "staff add asset files" on public.asset_files for insert to authenticated
  with check (public.is_owner() or (public.is_admin() and not is_public and exists
    (select 1 from public.assets a where a.id = asset_files.asset_id and not a.published)));
create policy "owners edit asset files" on public.asset_files for update to authenticated
  using (public.is_owner()) with check (public.is_owner());
create policy "staff delete asset files" on public.asset_files for delete to authenticated
  using (public.is_owner() or (public.is_admin() and exists
    (select 1 from public.assets a where a.id = asset_files.asset_id and not a.published)));

drop policy if exists "Public downloads of free published files" on storage.objects;
drop policy if exists "Indic3D admins upload private files" on storage.objects;
drop policy if exists "Indic3D admins delete private files" on storage.objects;
drop policy if exists "Indic3D staff upload private files" on storage.objects;
drop policy if exists "Indic3D staff delete private files" on storage.objects;
drop policy if exists "Indic3D staff upload previews" on storage.objects;
create policy "Public downloads of free published files" on storage.objects for select to anon, authenticated
  using (bucket_id = 'indic3d-private-files' and exists (
    select 1 from public.asset_files af join public.assets a on a.id = af.asset_id
    where af.object_key = objects.name and af.is_public and a.published and a.is_free));
create policy "Indic3D staff upload private files" on storage.objects for insert to authenticated
  with check (bucket_id = 'indic3d-private-files' and (public.is_owner() or (public.is_admin() and exists
    (select 1 from public.assets a where a.id::text = split_part(objects.name, '/', 2) and not a.published))));
create policy "Indic3D staff delete private files" on storage.objects for delete to authenticated
  using (bucket_id = 'indic3d-private-files' and (public.is_owner() or (public.is_admin() and exists
    (select 1 from public.assets a where a.id::text = split_part(objects.name, '/', 2) and not a.published))));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('indic3d-previews', 'indic3d-previews', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
create policy "Indic3D staff upload previews" on storage.objects for insert to authenticated
  with check (bucket_id = 'indic3d-previews' and public.is_admin());

create or replace function public.list_team() returns table (user_id uuid, email text, role text)
language sql stable security definer set search_path = ''
as $$ select a.user_id, u.email::text, a.role from public.admins a
  join auth.users u on u.id = a.user_id where public.is_owner() order by u.email $$;

-- Owners can't change their own access, so at least one owner always remains.
create or replace function public.set_team_member(member_email text, member_role text) returns void
language plpgsql security definer set search_path = ''
as $$
declare uid uuid;
begin
  if not public.is_owner() then raise exception 'Owners only.'; end if;
  select u.id into uid from auth.users u where lower(u.email) = lower(btrim(member_email));
  if uid is null then raise exception 'No such user. Add them in Supabase Authentication first.'; end if;
  if uid = auth.uid() then raise exception 'You can''t change your own access.'; end if;
  if member_role = 'none' then delete from public.admins where user_id = uid;
  else insert into public.admins (user_id, role) values (uid, member_role)
    on conflict (user_id) do update set role = excluded.role;
  end if;
end $$;
revoke execute on function public.list_team(), public.set_team_member(text, text) from public, anon;
grant execute on function public.list_team(), public.set_team_member(text, text) to authenticated;
commit;
