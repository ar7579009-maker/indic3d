-- Run once in the Supabase SQL Editor, after roles-and-visibility.sql. Safe to run again.
begin;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('indic3d-spins', 'indic3d-spins', false, 52428800, array['application/octet-stream'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Owners manage every asset's view; editors only those of assets that are not live.
drop policy if exists "Indic3D staff manage spins" on storage.objects;
create policy "Indic3D staff manage spins" on storage.objects for all to authenticated
  using (bucket_id = 'indic3d-spins' and (public.is_owner() or (public.is_admin() and exists
    (select 1 from public.assets a where a.id::text = (storage.foldername(objects.name))[1] and not a.published))))
  with check (bucket_id = 'indic3d-spins' and (public.is_owner() or (public.is_admin() and exists
    (select 1 from public.assets a where a.id::text = (storage.foldername(objects.name))[1] and not a.published))));

drop policy if exists "public finds live spins" on storage.objects;
create policy "public finds live spins" on storage.objects for select to anon, authenticated
  using (bucket_id = 'indic3d-spins' and exists
    (select 1 from public.assets a where a.id::text = (storage.foldername(objects.name))[1] and a.published));
commit;
