-- Re-run on an existing Indic3D project to enable private file storage and refresh its policies.
do $$ begin if to_regprocedure('public.is_owner()') is not null then
  raise exception 'Already upgraded: do not run this file again.'; end if; end $$;
create table if not exists public.asset_files (
  id           bigint generated always as identity primary key,
  asset_id     bigint not null references public.assets (id) on delete cascade,
  object_key   text not null unique,
  file_name    text not null check (char_length(file_name) between 1 and 200),
  content_type text not null check (char_length(content_type) between 1 and 200),
  size_bytes   bigint not null check (size_bytes > 0 and size_bytes <= 52428800),
  created_at   timestamptz not null default now()
);

alter table public.asset_files drop constraint if exists asset_files_size_bytes_check;
alter table public.asset_files
  add constraint asset_files_size_bytes_check
  check (size_bytes > 0 and size_bytes <= 52428800);

revoke all on public.asset_files from anon, authenticated;
grant select on public.asset_files to anon;
grant select, insert, delete on public.asset_files to authenticated;
grant usage, select on sequence public.asset_files_id_seq to authenticated;

alter table public.asset_files enable row level security;
drop policy if exists "admins read asset files" on public.asset_files;
drop policy if exists "admins add asset files" on public.asset_files;
drop policy if exists "admins delete asset files" on public.asset_files;
create policy "admins read asset files" on public.asset_files
  for select to authenticated using ((select public.is_admin()));
drop policy if exists "public reads free published asset files" on public.asset_files;
create policy "public reads free published asset files" on public.asset_files
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.assets a
      where a.id = asset_files.asset_id and a.published and a.is_free
    )
  );
create policy "admins add asset files" on public.asset_files
  for insert to authenticated with check ((select public.is_admin()));
create policy "admins delete asset files" on public.asset_files
  for delete to authenticated using ((select public.is_admin()));

insert into storage.buckets (id, name, public, file_size_limit)
values ('indic3d-private-files', 'indic3d-private-files', false, 52428800)
on conflict (id) do update
set public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists "Indic3D admins read private files" on storage.objects;
drop policy if exists "Indic3D admins upload private files" on storage.objects;
drop policy if exists "Indic3D admins delete private files" on storage.objects;
create policy "Indic3D admins read private files" on storage.objects
  for select to authenticated
  using (bucket_id = 'indic3d-private-files' and (select public.is_admin()));
drop policy if exists "Public downloads of free published files" on storage.objects;
create policy "Public downloads of free published files" on storage.objects
  for select to anon, authenticated
  using (
    bucket_id = 'indic3d-private-files'
    and exists (
      select 1
      from public.asset_files af
      join public.assets a on a.id = af.asset_id
      where af.object_key = name and a.published and a.is_free
    )
  );
create policy "Indic3D admins upload private files" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'indic3d-private-files' and (select public.is_admin()));
create policy "Indic3D admins delete private files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'indic3d-private-files' and (select public.is_admin()));
