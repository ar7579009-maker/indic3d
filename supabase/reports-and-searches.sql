-- Run after roles-and-visibility.sql. Safe to run again.
begin;
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  asset_id bigint not null references public.assets(id) on delete cascade,
  email text not null check (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  reason text not null check (reason in ('I made this','Wrong licence or credit','Other')),
  details text not null check (char_length(btrim(details)) between 5 and 2000),
  created_at timestamptz not null default now());
create table if not exists public.missed_searches (
  term text primary key, hits int not null default 1, last_at timestamptz not null default now());
alter table public.reports enable row level security;
alter table public.missed_searches enable row level security;
revoke all on public.reports, public.missed_searches from anon, authenticated;
grant insert (asset_id, email, reason, details) on public.reports to anon, authenticated;
grant select, delete on public.reports, public.missed_searches to authenticated;
drop policy if exists "anyone reports" on public.reports;
drop policy if exists "staff read reports" on public.reports;
drop policy if exists "owners close reports" on public.reports;
drop policy if exists "staff read searches" on public.missed_searches;
create policy "anyone reports" on public.reports for insert to anon, authenticated with check (true);
create policy "staff read reports" on public.reports for select to authenticated using (public.is_admin());
create policy "owners close reports" on public.reports for delete to authenticated using (public.is_owner());
create policy "staff read searches" on public.missed_searches for select to authenticated using (public.is_admin());
create or replace function public.limit_reports() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.created_at := now();
  if (select count(*) from public.reports where created_at > now() - interval '1 hour') >= 30
  then raise exception 'too_many_requests'; end if;
  return new;
end $$;
drop trigger if exists limit_reports on public.reports;
create trigger limit_reports before insert on public.reports for each row execute function public.limit_reports();
-- Skips anything that looks like an email or phone number; keeps at most 500 terms.
create or replace function public.log_missed_search(q text) returns void
language plpgsql security definer set search_path = '' as $$
declare t text := lower(btrim(q));
begin
  if t is null or char_length(t) not between 2 and 80 or t ~ '@|[0-9]{6}' then return; end if;
  if (select count(*) from public.missed_searches) >= 500
     and not exists (select 1 from public.missed_searches where term = t) then return; end if;
  insert into public.missed_searches as m (term) values (t)
    on conflict (term) do update set hits = m.hits + 1, last_at = now();
end $$;
grant execute on function public.log_missed_search(text) to anon, authenticated;
commit;
