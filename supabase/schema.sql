-- 2027 planner: run this in Supabase → SQL Editor → New query → Run.
-- Safe to run again at any time; it only adds what's missing.
-- One row per person per section of the app (tasks, habits, goals, ...).

create table if not exists public.user_data (
  user_id    uuid   not null references auth.users (id) on delete cascade,
  key        text   not null,
  value      jsonb,
  updated_at bigint not null default 0,   -- milliseconds; newest edit wins
  primary key (user_id, key)
);

-- Let signed-in users reach the table (row-level security below still limits them to their own rows).
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.user_data to authenticated;

-- Each signed-in person can only see and change their own rows.
alter table public.user_data enable row level security;

drop policy if exists "Read own data"   on public.user_data;
drop policy if exists "Insert own data" on public.user_data;
drop policy if exists "Update own data" on public.user_data;
drop policy if exists "Delete own data" on public.user_data;

create policy "Read own data"   on public.user_data for select using (auth.uid() = user_id);
create policy "Insert own data" on public.user_data for insert with check (auth.uid() = user_id);
create policy "Update own data" on public.user_data for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Delete own data" on public.user_data for delete using (auth.uid() = user_id);

-- If an older edit arrives late (e.g. a phone that was offline), keep the newer one.
create or replace function public.user_data_keep_newest()
returns trigger language plpgsql as $$
begin
  if new.updated_at < old.updated_at then
    return old;
  end if;
  return new;
end $$;

drop trigger if exists user_data_keep_newest on public.user_data;
create trigger user_data_keep_newest
  before update on public.user_data
  for each row execute function public.user_data_keep_newest();

-- Live updates: a change on your iPad appears on your iPhone without refreshing.
alter table public.user_data replica identity full;
do $$
begin
  alter publication supabase_realtime add table public.user_data;
exception when duplicate_object then null;
end $$;
