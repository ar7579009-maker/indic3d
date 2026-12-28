-- Indic3D step 1: catalogue, request form, admin.
-- Run once in the Supabase SQL editor, before seed.sql.

create table public.assets (
  id          bigint generated always as identity primary key,
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title       text not null check (char_length(title) between 1 and 200),
  type        text not null check (type in ('3D model','Scan','Material','VFX footage','HDRI')),
  category    text not null check (category in ('Architecture','Environments','Objects & props',
                'People & wearables','Animals & plants','Vehicles & machines','Surfaces & effects')),
  source      text not null check (char_length(source) between 1 and 80),
  source_url  text not null default '' check (source_url = '' or source_url ~* '^https?://'),
  creator     text not null default '',
  description text not null default '' check (char_length(description) <= 4000),
  keywords    text not null default '',
  note        text not null default '',
  is_free     boolean not null default false,
  licence     text not null default 'See source',
  formats     text not null default 'See source',
  images      text[] not null default '{}',
  published   boolean not null default true,
  position    integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.asset_requests (
  id         bigint generated always as identity primary key,
  asset      text not null check (char_length(btrim(asset)) between 2 and 500),
  email      text not null check (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  created_at timestamptz not null default now()
);

create table public.asset_files (
  id           bigint generated always as identity primary key,
  asset_id     bigint not null references public.assets (id) on delete cascade,
  object_key   text not null unique,
  file_name    text not null check (char_length(file_name) between 1 and 200),
  content_type text not null check (char_length(content_type) between 1 and 200),
  size_bytes   bigint not null check (size_bytes > 0 and size_bytes <= 52428800),
  created_at   timestamptz not null default now()
);

-- People allowed into /admin. Signing up does not add anyone here.
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;

-- The request form is public, so limit how fast rows can arrive.
create function public.limit_requests() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.created_at := now();
  if (select count(*) from public.asset_requests
        where lower(email) = lower(new.email) and created_at > now() - interval '1 hour') >= 5
     or (select count(*) from public.asset_requests where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'too_many_requests';
  end if;
  return new;
end $$;
create trigger limit_requests before insert on public.asset_requests
  for each row execute function public.limit_requests();

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = ''
as $$ begin new.updated_at := now(); return new; end $$;
create trigger touch_assets before update on public.assets
  for each row execute function public.touch_updated_at();

-- Permissions: table grants first, then row-level security.
revoke all on public.assets, public.asset_requests, public.asset_files, public.admins from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.assets to anon, authenticated;
grant insert, update, delete on public.assets to authenticated;
grant insert (asset, email) on public.asset_requests to anon, authenticated;
grant select, delete on public.asset_requests to authenticated;
grant select on public.asset_files to anon;
grant select, insert, delete on public.asset_files to authenticated;
grant usage, select on sequence public.asset_files_id_seq to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.assets enable row level security;
alter table public.asset_requests enable row level security;
alter table public.asset_files enable row level security;
alter table public.admins enable row level security;  -- no policies: not readable through the API

create policy "anyone reads published assets" on public.assets
  for select to anon, authenticated using (published);
create policy "admins read all assets" on public.assets
  for select to authenticated using ((select public.is_admin()));
create policy "admins add assets" on public.assets
  for insert to authenticated with check ((select public.is_admin()));
create policy "admins edit assets" on public.assets
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete assets" on public.assets
  for delete to authenticated using ((select public.is_admin()));

create policy "anyone can send a request" on public.asset_requests
  for insert to anon, authenticated with check (true);
create policy "admins read requests" on public.asset_requests
  for select to authenticated using ((select public.is_admin()));
create policy "admins delete requests" on public.asset_requests
  for delete to authenticated using ((select public.is_admin()));
create policy "admins read asset files" on public.asset_files
  for select to authenticated using ((select public.is_admin()));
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
values ('indic3d-private-files', 'indic3d-private-files', false, 52428800);
create policy "Indic3D admins read private files" on storage.objects
  for select to authenticated
  using (bucket_id = 'indic3d-private-files' and (select public.is_admin()));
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
