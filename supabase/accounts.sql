-- Run after reports-and-searches.sql. Safe to run again.
-- Once this runs, anyone who can sign in can submit uploads.
begin;
alter table public.assets
  add column if not exists submitted_by uuid references auth.users(id) on delete set null,
  add column if not exists review_status text not null default 'draft'
    check (review_status in ('draft','submitted','rejected','approved')),
  add column if not exists review_note text not null default '',
  add column if not exists confirmed_at timestamptz;
update public.assets set review_status = 'approved' where published;

create or replace function public.guard_asset() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.published then new.review_status := 'approved'; end if;
  if tg_op = 'INSERT' and auth.uid() is not null and not public.is_admin() and
     (select count(*) from public.assets where submitted_by = auth.uid() and not published) >= 3
  then raise exception 'You already have 3 uploads waiting.'; end if;
  return new;
end $$;
drop trigger if exists guard_asset on public.assets;
create trigger guard_asset before insert or update on public.assets for each row execute function public.guard_asset();

create or replace function public.owns_draft(asset text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.assets where id::text = asset and submitted_by = auth.uid()
    and not published and review_status in ('draft','rejected')) $$;
-- 3 files per asset, 20 preview images per user.
create or replace function public.room_for(path text) returns boolean
language sql security definer set search_path = '' as $$
  select (select count(*) from storage.objects o
    where o.bucket_id = case when path like 'asset-files/%' then 'indic3d-private-files' else 'indic3d-previews' end
      and o.name like regexp_replace(path, '[^/]+$', '') || '%')
    < case when path like 'asset-files/%' then 3 else 20 end $$;

drop policy if exists "contributors read own" on public.assets;
drop policy if exists "contributors add drafts" on public.assets;
drop policy if exists "contributors edit drafts" on public.assets;
drop policy if exists "contributors delete drafts" on public.assets;
create policy "contributors read own" on public.assets for select to authenticated using (submitted_by = auth.uid());
create policy "contributors add drafts" on public.assets for insert to authenticated
  with check (submitted_by = auth.uid() and not published and review_status = 'draft' and confirmed_at is not null);
create policy "contributors edit drafts" on public.assets for update to authenticated
  using (submitted_by = auth.uid() and not published and review_status in ('draft','rejected'))
  with check (submitted_by = auth.uid() and not published and review_status in ('draft','submitted'));
create policy "contributors delete drafts" on public.assets for delete to authenticated
  using (public.owns_draft(id::text));

drop policy if exists "contributors read own files" on public.asset_files;
drop policy if exists "contributors add files" on public.asset_files;
drop policy if exists "contributors delete files" on public.asset_files;
create policy "contributors read own files" on public.asset_files for select to authenticated
  using (exists (select 1 from public.assets a where a.id = asset_files.asset_id and a.submitted_by = auth.uid()));
create policy "contributors add files" on public.asset_files for insert to authenticated
  with check (not is_public and public.owns_draft(asset_id::text)
    and object_key like 'asset-files/' || asset_id || '/%'
    and file_name ~* '\.(glb|fbx|obj|blend|zip|exr|hdr|mp4|png|jpe?g)$');
create policy "contributors delete files" on public.asset_files for delete to authenticated
  using (public.owns_draft(asset_id::text));

drop policy if exists "Indic3D contributors upload files" on storage.objects;
drop policy if exists "Indic3D contributors read files" on storage.objects;
drop policy if exists "Indic3D contributors delete files" on storage.objects;
drop policy if exists "Indic3D contributors upload previews" on storage.objects;
create policy "Indic3D contributors upload files" on storage.objects for insert to authenticated
  with check (bucket_id = 'indic3d-private-files' and split_part(objects.name,'/',1) = 'asset-files'
    and objects.name ~* '\.(glb|fbx|obj|blend|zip|exr|hdr|mp4|png|jpe?g)$'
    and public.owns_draft(split_part(objects.name,'/',2)) and public.room_for(objects.name));
create policy "Indic3D contributors read files" on storage.objects for select to authenticated
  using (bucket_id = 'indic3d-private-files' and exists (select 1 from public.assets a
    where a.id::text = split_part(objects.name,'/',2) and a.submitted_by = auth.uid()));
create policy "Indic3D contributors delete files" on storage.objects for delete to authenticated
  using (bucket_id = 'indic3d-private-files' and public.owns_draft(split_part(objects.name,'/',2)));
create policy "Indic3D contributors upload previews" on storage.objects for insert to authenticated
  with check (bucket_id = 'indic3d-previews' and split_part(objects.name,'/',1) = auth.uid()::text
    and public.room_for(objects.name));
commit;
