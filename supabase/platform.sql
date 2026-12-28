-- Reports, alerts, site settings and contributor uploads.
-- Run after roles-and-visibility.sql. Safe to run again.
-- If you ever re-run roles-and-visibility.sql, run this file again straight after:
-- it tightens two rules that the older file would put back.
begin;
do $$ begin
  if to_regprocedure('public.is_owner()') is null then
    raise exception 'Run supabase/roles-and-visibility.sql first.';
  end if;
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_net;
  end if;
end $$;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

---------------------------------------------------------------- site settings
create table if not exists public.site_settings (
  id              boolean primary key default true check (id),
  contact_name    text not null default '' check (char_length(contact_name) <= 100),
  contact_email   text not null default '' check (contact_email = '' or contact_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  analytics_token text not null default '' check (analytics_token ~ '^[A-Za-z0-9]{0,64}$'),
  uploads_open    boolean not null default false,
  -- Uploads can't open until there is a named person to complain to.
  check (not uploads_open or (btrim(contact_name) <> '' and contact_email <> ''))
);
insert into public.site_settings (id) values (true) on conflict do nothing;
alter table public.site_settings enable row level security;
revoke all on public.site_settings from anon, authenticated;
grant select on public.site_settings to anon, authenticated;
grant update (contact_name, contact_email, analytics_token, uploads_open) on public.site_settings to authenticated;
drop policy if exists "anyone reads settings" on public.site_settings;
drop policy if exists "owners edit settings" on public.site_settings;
create policy "anyone reads settings" on public.site_settings for select to anon, authenticated using (true);
create policy "owners edit settings" on public.site_settings for update to authenticated
  using (public.is_owner()) with check (public.is_owner());

---------------------------------------------------------------- reports and removal requests
create table if not exists public.reports (
  id              bigint generated always as identity primary key,
  asset_id        bigint references public.assets (id) on delete set null,
  asset_title     text not null default '',
  reason          text not null check (reason in ('copyright','creator_removal','wrong_info','unlawful','intimate','privacy','other')),
  details         text not null check (char_length(btrim(details)) between 5 and 2000),
  email           text not null check (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  created_at      timestamptz not null default now(),
  acknowledged_at timestamptz,
  resolved_at     timestamptz
);
alter table public.reports enable row level security;
revoke all on public.reports from anon, authenticated;
grant insert (asset_id, reason, details, email) on public.reports to anon, authenticated;
grant select, delete on public.reports to authenticated;
grant update (acknowledged_at, resolved_at) on public.reports to authenticated;
drop policy if exists "anyone can report" on public.reports;
drop policy if exists "staff read reports" on public.reports;
drop policy if exists "owners update reports" on public.reports;
drop policy if exists "owners delete reports" on public.reports;
create policy "anyone can report" on public.reports for insert to anon, authenticated with check (true);
create policy "staff read reports" on public.reports for select to authenticated using (public.is_admin());
create policy "owners update reports" on public.reports for update to authenticated
  using (public.is_owner()) with check (public.is_owner());
create policy "owners delete reports" on public.reports for delete to authenticated using (public.is_owner());

create or replace function public.prepare_report() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.created_at := now();
  new.acknowledged_at := null;
  new.resolved_at := null;
  new.asset_title := coalesce((select a.title from public.assets a where a.id = new.asset_id and a.published), '');
  if new.asset_title = '' then new.asset_id := null; end if;
  if (select count(*) from public.reports r where lower(r.email) = lower(new.email) and r.created_at > now() - interval '1 hour') >= 5
     or (select count(*) from public.reports r where r.created_at > now() - interval '1 hour') >= 60 then
    raise exception 'too_many_requests';
  end if;
  delete from public.reports r where r.resolved_at < now() - interval '12 months';
  return new;
end $$;
drop trigger if exists prepare_report on public.reports;
create trigger prepare_report before insert on public.reports for each row execute function public.prepare_report();

-- Asset requests are now deleted after 12 months.
create or replace function public.limit_requests() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.created_at := now();
  if (select count(*) from public.asset_requests
        where lower(email) = lower(new.email) and created_at > now() - interval '1 hour') >= 5
     or (select count(*) from public.asset_requests where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'too_many_requests';
  end if;
  delete from public.asset_requests where created_at < now() - interval '12 months';
  return new;
end $$;

---------------------------------------------------------------- searches that found nothing
create table if not exists public.search_misses (
  id         bigint generated always as identity primary key,
  query      text not null,
  created_at timestamptz not null default now()
);
alter table public.search_misses enable row level security;
revoke all on public.search_misses from anon, authenticated;

create or replace function public.log_search_miss(q text) returns void
language plpgsql security definer set search_path = ''
as $$
declare v text := lower(btrim(regexp_replace(coalesce(q, ''), '\s+', ' ', 'g')));
begin
  -- Skip anything that looks like an email address or phone number.
  if char_length(v) < 3 or char_length(v) > 80 or position('@' in v) > 0
     or char_length(regexp_replace(v, '[^0-9]', '', 'g')) >= 8 then return; end if;
  if (select count(*) from public.search_misses where created_at > now() - interval '1 hour') >= 200 then return; end if;
  delete from public.search_misses where created_at < now() - interval '6 months';
  insert into public.search_misses (query) values (v);
end $$;
revoke execute on function public.log_search_miss(text) from public;
grant execute on function public.log_search_miss(text) to anon, authenticated;

create or replace function public.search_miss_summary() returns table (query text, times bigint, last_seen timestamptz)
language sql stable security definer set search_path = ''
as $$ select m.query, count(*), max(m.created_at) from public.search_misses m
  where public.is_admin() group by m.query order by count(*) desc, max(m.created_at) desc limit 100 $$;
revoke execute on function public.search_miss_summary() from public, anon;
grant execute on function public.search_miss_summary() to authenticated;

create or replace function public.backup_search_misses() returns table (id bigint, query text, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$ select m.id, m.query, m.created_at from public.search_misses m
  where public.is_owner() order by m.id $$;
revoke execute on function public.backup_search_misses() from public, anon;
grant execute on function public.backup_search_misses() to authenticated;

---------------------------------------------------------------- Telegram alerts
create table if not exists private.alert_config (
  id        boolean primary key default true check (id),
  bot_token text not null,
  chat_id   text not null
);
revoke all on private.alert_config from public, anon, authenticated;

create or replace function private.send_alert(message text) returns void
language plpgsql security definer set search_path = ''
as $$
declare c private.alert_config;
begin
  select * into c from private.alert_config;
  if c.bot_token is null then return; end if;
  perform net.http_post(
    url  := 'https://api.telegram.org/bot' || c.bot_token || '/sendMessage',
    body := jsonb_build_object('chat_id', c.chat_id, 'text', message));
exception when others then
  raise warning 'Alert not sent: %', sqlerrm;  -- an alert must never block the form
end $$;
revoke execute on function private.send_alert(text) from public, anon, authenticated;

-- The token is write-only: nothing in the API can read it back.
create or replace function public.set_alert_config(new_token text, new_chat text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_owner() then raise exception 'Owners only.'; end if;
  if coalesce(new_token, '') = '' and coalesce(new_chat, '') = '' then
    delete from private.alert_config where id; return;
  end if;
  if coalesce(new_token, '') !~ '^[0-9]+:[A-Za-z0-9_-]{20,}$' then raise exception 'That bot token doesn''t look right.'; end if;
  if coalesce(new_chat, '') !~ '^-?[0-9]+$' then raise exception 'The chat ID is a number, sometimes starting with -.'; end if;
  insert into private.alert_config (bot_token, chat_id) values (new_token, new_chat)
    on conflict (id) do update set bot_token = excluded.bot_token, chat_id = excluded.chat_id;
end $$;

create or replace function public.alerts_connected() returns boolean
language sql stable security definer set search_path = ''
as $$ select public.is_owner() and exists (select 1 from private.alert_config) $$;

create or replace function public.send_test_alert() returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_owner() then raise exception 'Owners only.'; end if;
  perform private.send_alert('Indic3D alerts are working.');
end $$;
revoke execute on function public.set_alert_config(text, text), public.alerts_connected(), public.send_test_alert() from public, anon;
grant execute on function public.set_alert_config(text, text), public.alerts_connected(), public.send_test_alert() to authenticated;

-- Alerts carry no email addresses; open the admin to see who wrote.
create or replace function public.alert_new_request() returns trigger
language plpgsql security definer set search_path = ''
as $$ begin perform private.send_alert('New asset request: ' || left(new.asset, 300)); return new; end $$;
drop trigger if exists alert_new_request on public.asset_requests;
create trigger alert_new_request after insert on public.asset_requests for each row execute function public.alert_new_request();

create or replace function public.alert_new_report() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.send_alert('New report (' || new.reason || ')'
    || case when new.asset_title <> '' then ' on "' || new.asset_title || '"' else '' end
    || '. Check Admin > Reports. Acknowledge within 24 hours.');
  return new;
end $$;
drop trigger if exists alert_new_report on public.reports;
create trigger alert_new_report after insert on public.reports for each row execute function public.alert_new_report();

---------------------------------------------------------------- team
-- Sign-ups are now open to the public, so admin access only goes to a confirmed email address.
create or replace function public.set_team_member(member_email text, member_role text) returns void
language plpgsql security definer set search_path = ''
as $$
declare uid uuid; confirmed timestamptz;
begin
  if not public.is_owner() then raise exception 'Owners only.'; end if;
  select u.id, u.email_confirmed_at into uid, confirmed from auth.users u where lower(u.email) = lower(btrim(member_email));
  if uid is null then raise exception 'No such user. Add them in Supabase Authentication first.'; end if;
  if uid = auth.uid() then raise exception 'You can''t change your own access.'; end if;
  if member_role = 'none' then delete from public.admins where user_id = uid; return; end if;
  if confirmed is null then raise exception 'That email address isn''t confirmed yet.'; end if;
  insert into public.admins (user_id, role) values (uid, member_role)
    on conflict (user_id) do update set role = excluded.role;
end $$;

-- Editors can only attach files kept in the draft's own folder, so they can't
-- point a draft at someone else's stored file and have it deleted.
drop policy if exists "staff add asset files" on public.asset_files;
create policy "staff add asset files" on public.asset_files for insert to authenticated
  with check (public.is_owner() or (public.is_admin() and not is_public
    and object_key ~ ('^asset-files/' || asset_id || '/[A-Za-z0-9._-]+$')
    and exists (select 1 from public.assets a where a.id = asset_files.asset_id and not a.published)));

---------------------------------------------------------------- contributors
alter table public.asset_files add column if not exists storage text not null default 'supabase';
alter table public.asset_files drop constraint if exists asset_files_storage_check;
alter table public.asset_files add constraint asset_files_storage_check check (storage in ('supabase','r2'));

create table if not exists public.profiles (
  user_id         uuid primary key references auth.users (id) on delete cascade,
  display_name    text not null check (char_length(btrim(display_name)) between 2 and 60),
  terms_version   text not null check (char_length(terms_version) between 1 and 20),
  accepted_at     timestamptz not null default now(),
  adult_confirmed boolean not null check (adult_confirmed),
  blocked         boolean not null default false,
  quota_bytes     bigint not null default 209715200  -- 200 MB
);
create table if not exists public.submissions (
  id            bigint generated always as identity primary key,
  user_id       uuid not null references public.profiles (user_id) on delete cascade,
  title         text not null check (char_length(btrim(title)) between 1 and 200),
  description   text not null default '' check (char_length(description) <= 4000),
  category      text not null check (category in ('Architecture','Environments','Objects & props',
                  'People & wearables','Animals & plants','Vehicles & machines','Surfaces & effects')),
  type          text not null check (type in ('3D model','Scan','Material','HDRI')),
  keywords      text not null default '' check (char_length(keywords) <= 300),
  licence       text not null check (licence in ('CC0 1.0','CC BY 4.0','CC BY-NC 4.0')),
  status        text not null default 'draft' check (status in ('draft','submitted','live','rejected')),
  reject_reason text not null default '',
  asset_id      bigint references public.assets (id) on delete set null,
  rights_confirmed_at timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create table if not exists public.submission_files (
  id            bigint generated always as identity primary key,
  submission_id bigint not null references public.submissions (id) on delete cascade,
  kind          text not null check (kind in ('model','preview')),
  storage       text not null default 'supabase' check (storage in ('supabase','r2')),
  object_key    text not null unique,
  file_name     text not null check (char_length(file_name) between 1 and 200),
  size_bytes    bigint not null check (size_bytes > 0 and size_bytes <= 52428800),
  confirmed     boolean not null default false,
  created_at    timestamptz not null default now()
);
-- Never editable by users, so deleting files can't reset the daily limit.
create table if not exists private.upload_log (user_id uuid not null, created_at timestamptz not null default now());

alter table public.profiles enable row level security;
alter table public.submissions enable row level security;
alter table public.submission_files enable row level security;
-- Signed-in users can only read their own rows. Every change goes through a function below.
revoke all on public.profiles, public.submissions, public.submission_files from anon, authenticated;
grant select on public.profiles, public.submissions, public.submission_files to authenticated;
grant select, insert, update, delete on public.profiles, public.submissions, public.submission_files to service_role;
drop policy if exists "own or owner reads profile" on public.profiles;
drop policy if exists "own or owner reads submissions" on public.submissions;
drop policy if exists "own or owner reads submission files" on public.submission_files;
create policy "own or owner reads profile" on public.profiles for select to authenticated
  using (user_id = (select auth.uid()) or public.is_owner());
create policy "own or owner reads submissions" on public.submissions for select to authenticated
  using (user_id = (select auth.uid()) or public.is_owner());
create policy "own or owner reads submission files" on public.submission_files for select to authenticated
  using (exists (select 1 from public.submissions s where s.id = submission_files.submission_id
    and (s.user_id = (select auth.uid()) or public.is_owner())));

create or replace function private.require_contributor(uid uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  if not exists (select 1 from public.site_settings where uploads_open) then raise exception 'Uploads are closed right now.'; end if;
  if not exists (select 1 from public.profiles where user_id = uid) then raise exception 'Accept the terms first.'; end if;
  if exists (select 1 from public.profiles where user_id = uid and blocked) then raise exception 'This account can''t upload.'; end if;
end $$;

create or replace function private.require_editable(uid uuid, sub bigint) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform 1 from public.submissions where id = sub and user_id = uid and status in ('draft','rejected') for update;
  if not found then raise exception 'This upload can''t be changed now.'; end if;
end $$;
-- What a contributor's files really take up. A Supabase upload link doesn't limit
-- the size, so count the stored object when it is bigger than what was declared.
create or replace function private.used_bytes(uid uuid, skip bigint) returns bigint
language sql stable security definer set search_path = ''
as $$
  select coalesce(sum(greatest(f.size_bytes, coalesce((
      select (o.metadata->>'size')::bigint from storage.objects o
      where f.storage = 'supabase' and o.bucket_id = 'indic3d-private-files' and o.name = f.object_key), 0))), 0)::bigint
  from public.submission_files f join public.submissions s on s.id = f.submission_id
  where s.user_id = uid and f.id is distinct from skip
$$;
revoke execute on function private.require_contributor(uuid), private.require_editable(uuid, bigint),
  private.used_bytes(uuid, bigint) from public, anon, authenticated;

create or replace function public.accept_terms(new_name text, is_adult boolean, version text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  if is_adult is not true then raise exception 'Accounts are for people aged 18 or over.'; end if;
  if not exists (select 1 from public.site_settings where uploads_open) then raise exception 'Uploads are closed right now.'; end if;
  if char_length(btrim(coalesce(new_name, ''))) not between 2 and 60 then raise exception 'Use a display name of 2 to 60 characters.'; end if;
  insert into public.profiles (user_id, display_name, terms_version, adult_confirmed)
    values (auth.uid(), btrim(new_name), version, true)
    on conflict (user_id) do update set display_name = excluded.display_name,
      terms_version = excluded.terms_version, accepted_at = now();
end $$;

create or replace function public.save_submission(sub bigint, new_title text, new_description text,
  new_category text, new_type text, new_keywords text, new_licence text) returns bigint
language plpgsql security definer set search_path = ''
as $$
declare uid uuid := auth.uid(); result bigint;
begin
  perform private.require_contributor(uid);
  if sub is null then
    if (select count(*) from public.submissions where user_id = uid) >= 30 then raise exception 'You''ve reached 30 uploads.'; end if;
    insert into public.submissions (user_id, title, description, category, type, keywords, licence)
      values (uid, btrim(new_title), coalesce(new_description, ''), new_category, new_type, coalesce(new_keywords, ''), new_licence)
      returning id into result;
  else
    perform private.require_editable(uid, sub);
    update public.submissions set title = btrim(new_title), description = coalesce(new_description, ''),
      category = new_category, type = new_type, keywords = coalesce(new_keywords, ''), licence = new_licence, updated_at = now()
      where id = sub returning id into result;
  end if;
  return result;
end $$;

create or replace function public.submit_submission(sub bigint, rights boolean) returns void
language plpgsql security definer set search_path = ''
as $$
declare uid uuid := auth.uid(); title_text text;
begin
  perform private.require_contributor(uid);
  if rights is not true then raise exception 'Confirm that you have the right to share this.'; end if;
  perform private.require_editable(uid, sub);
  if exists (select 1 from public.submission_files where submission_id = sub and not confirmed) then
    raise exception 'Remove the unfinished file first.';
  end if;
  if not exists (select 1 from public.submission_files where submission_id = sub and kind = 'model') then raise exception 'Add at least one asset file.'; end if;
  if not exists (select 1 from public.submission_files where submission_id = sub and kind = 'preview') then raise exception 'Add at least one preview image.'; end if;
  if (select count(*) from public.submissions where user_id = uid and status = 'submitted') >= 10 then
    raise exception 'You have 10 uploads waiting. Wait for a review before sending more.';
  end if;
  update public.submissions set status = 'submitted', reject_reason = '', rights_confirmed_at = now(), updated_at = now()
    where id = sub returning title into title_text;
  perform private.send_alert('New upload to review: "' || title_text || '". Check Admin > Uploads.');
end $$;
revoke execute on function public.accept_terms(text, boolean, text),
  public.save_submission(bigint, text, text, text, text, text, text), public.submit_submission(bigint, boolean) from public, anon;
grant execute on function public.accept_terms(text, boolean, text),
  public.save_submission(bigint, text, text, text, text, text, text), public.submit_submission(bigint, boolean) to authenticated;

-- File steps are called only by the website's server (secret key), never by a browser.
create or replace function public.reserve_upload(uid uuid, sub bigint, file_kind text, name text, size bigint, store text)
  returns table (file_id bigint, key text)
language plpgsql security definer set search_path = ''
as $$
declare ext text := lower(coalesce(substring(name from '\.([A-Za-z0-9]+)$'), '')); safe text; new_key text; new_id bigint;
begin
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));
  perform private.require_contributor(uid);
  perform private.require_editable(uid, sub);
  if file_kind = 'preview' then
    if ext not in ('jpg','jpeg','png','webp') then raise exception 'Preview images must be JPG, PNG or WebP.'; end if;
    if size < 1 or size > 5242880 then raise exception 'Preview images can be up to 5 MB.'; end if;
    if (select count(*) from public.submission_files where submission_id = sub and kind = 'preview') >= 4 then raise exception 'Up to 4 preview images.'; end if;
  elsif file_kind = 'model' then
    if ext not in ('glb','gltf','fbx','obj','blend','stl','ply','usdz','zip','hdr','exr') then
      raise exception 'Allowed files: glb, gltf, fbx, obj, blend, stl, ply, usdz, hdr, exr or zip.';
    end if;
    if size < 1 or size > 52428800 then raise exception 'Files can be up to 50 MB.'; end if;
    if (select count(*) from public.submission_files where submission_id = sub and kind = 'model') >= 5 then raise exception 'Up to 5 asset files.'; end if;
  else raise exception 'Unknown file kind.';
  end if;
  if (select count(*) from public.submission_files f join public.submissions s on s.id = f.submission_id
        where s.user_id = uid and not f.confirmed) >= 3 then
    raise exception 'Remove your unfinished files first.';
  end if;
  if private.used_bytes(uid, null) + size > (select quota_bytes from public.profiles where user_id = uid) then
    raise exception 'That would go over your storage limit.';
  end if;
  if (select count(*) from private.upload_log l where l.user_id = uid and l.created_at > now() - interval '1 day') >= 30 then
    raise exception 'Daily upload limit reached. Try again tomorrow.';
  end if;
  delete from private.upload_log l where l.created_at < now() - interval '2 days';
  insert into private.upload_log (user_id) values (uid);
  safe := right(regexp_replace(name, '[^A-Za-z0-9._-]+', '-', 'g'), 100);
  new_key := 'submissions/' || uid || '/' || sub || '/' || gen_random_uuid() || '-' || safe;
  insert into public.submission_files (submission_id, kind, storage, object_key, file_name, size_bytes)
    values (sub, file_kind, store, new_key, right(name, 200), size) returning id into new_id;
  return query select new_id, new_key;
end $$;

create or replace function public.confirm_upload(uid uuid, file bigint, actual bigint) returns void
language plpgsql security definer set search_path = ''
as $$
declare f public.submission_files;
begin
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));
  select sf.* into f from public.submission_files sf join public.submissions s on s.id = sf.submission_id
    where sf.id = file and s.user_id = uid;
  if f.id is null then raise exception 'File not found.'; end if;
  perform private.require_editable(uid, f.submission_id);
  if actual < 1 or actual > (case when f.kind = 'preview' then 5242880 else 52428800 end) then raise exception 'That file is too large.'; end if;
  if private.used_bytes(uid, file) + actual > (select quota_bytes from public.profiles where user_id = uid) then
    raise exception 'That would go over your storage limit.';
  end if;
  update public.submission_files set size_bytes = actual, confirmed = true where id = file;
end $$;
-- Both return the stored files the server should then blank (see lib/files.ts).
create or replace function public.remove_upload(uid uuid, file bigint) returns table (object_key text, storage text)
language plpgsql security definer set search_path = ''
as $$
declare sub bigint;
begin
  select sf.submission_id into sub from public.submission_files sf
    join public.submissions s on s.id = sf.submission_id where sf.id = file and s.user_id = uid;
  if sub is null then raise exception 'File not found.'; end if;
  perform private.require_editable(uid, sub);
  return query delete from public.submission_files f where f.id = file returning f.object_key, f.storage;
end $$;

create or replace function public.discard_submission(uid uuid, sub bigint) returns table (object_key text, storage text)
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_editable(uid, sub);
  return query select f.object_key, f.storage from public.submission_files f where f.submission_id = sub;
  delete from public.submissions s where s.id = sub;
end $$;
revoke execute on function public.reserve_upload(uuid, bigint, text, text, bigint, text),
  public.confirm_upload(uuid, bigint, bigint), public.remove_upload(uuid, bigint),
  public.discard_submission(uuid, bigint) from public, anon, authenticated;
grant execute on function public.reserve_upload(uuid, bigint, text, text, bigint, text),
  public.confirm_upload(uuid, bigint, bigint), public.remove_upload(uuid, bigint),
  public.discard_submission(uuid, bigint) to service_role;

---------------------------------------------------------------- review (owners)
create or replace function public.review_queue() returns table (id bigint, title text, description text, category text,
  type text, keywords text, licence text, user_id uuid, display_name text, email text, blocked boolean, updated_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select s.id, s.title, s.description, s.category, s.type, s.keywords, s.licence, s.user_id,
         p.display_name, u.email::text, p.blocked, s.updated_at
  from public.submissions s
  join public.profiles p on p.user_id = s.user_id
  join auth.users u on u.id = s.user_id
  where s.status = 'submitted' and public.is_owner()
  order by s.updated_at
$$;

create or replace function public.review_submission(sub bigint, approve boolean, reason text, image_urls text[])
  returns text
language plpgsql security definer set search_path = ''
as $$
declare s public.submissions; base text; new_slug text; new_asset bigint; n int := 1; format_list text; maker text;
begin
  if not public.is_owner() then raise exception 'Owners only.'; end if;
  select * into s from public.submissions where id = sub for update;
  if s.id is null or s.status <> 'submitted' then raise exception 'That upload isn''t waiting for review.'; end if;
  if not approve then
    if char_length(btrim(coalesce(reason, ''))) < 3 then raise exception 'Give a short reason.'; end if;
    update public.submissions set status = 'rejected', reject_reason = btrim(reason), updated_at = now() where id = sub;
    return '';
  end if;
  select string_agg(distinct upper(substring(file_name from '\.([A-Za-z0-9]+)$')), ', ') into format_list
    from public.submission_files where submission_id = sub and kind = 'model' and confirmed;
  if format_list is null then raise exception 'This upload has no asset file.'; end if;
  select display_name into maker from public.profiles where user_id = s.user_id;
  base := coalesce(nullif(trim(both '-' from left(trim(both '-' from regexp_replace(lower(s.title), '[^a-z0-9]+', '-', 'g')), 80)), ''), 'asset');
  new_slug := base;
  while exists (select 1 from public.assets where slug = new_slug) loop n := n + 1; new_slug := base || '-' || n; end loop;
  insert into public.assets (slug, title, type, category, source, source_url, creator, description, keywords,
      is_free, licence, formats, images, published, position)
    values (new_slug, s.title, s.type, s.category, 'Indic3D community', '', maker, s.description, s.keywords,
      true, s.licence, format_list, coalesce(image_urls, '{}'), true, 2000)
    returning id into new_asset;
  insert into public.asset_files (asset_id, object_key, file_name, content_type, size_bytes, is_public, storage)
    select new_asset, f.object_key, f.file_name, 'application/octet-stream', f.size_bytes, true, f.storage
    from public.submission_files f where f.submission_id = sub and f.kind = 'model' and f.confirmed;
  update public.submissions set status = 'live', asset_id = new_asset, updated_at = now() where id = sub;
  return new_slug;
end $$;

create or replace function public.set_contributor_blocked(target uuid, value boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_owner() then raise exception 'Owners only.'; end if;
  update public.profiles set blocked = value where user_id = target;
end $$;

-- Objects left behind by abandoned uploads (Supabase Storage only).
create or replace function public.leftover_uploads() returns table (name text)
language sql stable security definer set search_path = ''
as $$
  select o.name from storage.objects o
  where public.is_owner() and o.bucket_id = 'indic3d-private-files' and o.name like 'submissions/%'
    and o.created_at < now() - interval '3 hours'
    and not exists (select 1 from public.submission_files f where f.object_key = o.name)
    and not exists (select 1 from public.asset_files a where a.object_key = o.name)
  limit 200
$$;
revoke execute on function public.review_queue(), public.review_submission(bigint, boolean, text, text[]),
  public.set_contributor_blocked(uuid, boolean), public.leftover_uploads() from public, anon;
grant execute on function public.review_queue(), public.review_submission(bigint, boolean, text, text[]),
  public.set_contributor_blocked(uuid, boolean), public.leftover_uploads() to authenticated;

-- Deleting a community asset also closes the upload it came from.
create or replace function public.close_submission() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.submission_files where submission_id in (select id from public.submissions where asset_id = old.id);
  update public.submissions set status = 'rejected', reject_reason = 'Removed from Indic3D.', updated_at = now()
    where asset_id = old.id;
  return old;
end $$;
drop trigger if exists close_submission on public.assets;
create trigger close_submission before delete on public.assets for each row execute function public.close_submission();

-- Owners can remove preview images, so a takedown removes the pictures too.
drop policy if exists "Indic3D owners read previews" on storage.objects;
drop policy if exists "Indic3D owners delete previews" on storage.objects;
create policy "Indic3D owners read previews" on storage.objects for select to authenticated
  using (bucket_id = 'indic3d-previews' and public.is_owner());
create policy "Indic3D owners delete previews" on storage.objects for delete to authenticated
  using (bucket_id = 'indic3d-previews' and public.is_owner());

create or replace function public.backup_users() returns table (user_id uuid, email text)
language sql stable security definer set search_path = ''
as $$ select u.id, u.email::text from auth.users u
  where public.is_owner() and (
    exists (select 1 from public.admins a where a.user_id = u.id)
    or exists (select 1 from public.profiles p where p.user_id = u.id))
  order by u.email $$;

create or replace function public.backup_upload_log() returns table (email text, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$ select u.email::text, l.created_at from private.upload_log l
  join auth.users u on u.id = l.user_id where public.is_owner() order by l.created_at $$;

revoke execute on function public.backup_users(), public.backup_upload_log() from public, anon;
grant execute on function public.backup_users(), public.backup_upload_log() to authenticated;
commit;
