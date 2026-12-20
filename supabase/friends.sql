-- QuestFit friends: public hero cards, friend codes and friend links.
-- Only adds new things: it does not touch the saves table or any other table.
-- Saves stay private. Friends can only see the "card" (name, level, rank, streak, this week's quests, look and gear).

-- A random friend code like QF-7K2M9P (no 0/O or 1/I, so it is easy to read out loud).
create or replace function public.qf_new_code() returns text
language sql volatile set search_path = '' as $$
  select 'QF-' || string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
  from generate_series(1, 6)
$$;

-- One hero card per player.
create table public.qf_profiles (
  user_id uuid primary key references auth.users on delete cascade,
  friend_code text not null unique default public.qf_new_code(),
  card jsonb not null default '{}'::jsonb check (pg_column_size(card) < 16000),
  updated_at timestamptz not null default now()
);

-- Friend links, stored in both directions (A -> B and B -> A).
create table public.qf_friends (
  user_id uuid not null references auth.users on delete cascade,
  friend_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

alter table public.qf_profiles enable row level security;
alter table public.qf_friends enable row level security;

-- You see your own card and your friends' cards. Nobody else's.
create policy "see own and friends' cards" on public.qf_profiles for select to authenticated
  using (user_id = (select auth.uid()) or exists (
    select 1 from public.qf_friends f where f.user_id = (select auth.uid()) and f.friend_id = qf_profiles.user_id));
create policy "create own card" on public.qf_profiles for insert to authenticated with check (user_id = (select auth.uid()));
create policy "update own card" on public.qf_profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- You see your own friend list. Links are only made or removed by the two functions below.
create policy "see own friend links" on public.qf_friends for select to authenticated using (user_id = (select auth.uid()));

revoke all on public.qf_profiles, public.qf_friends from anon, authenticated;
grant select on public.qf_profiles, public.qf_friends to authenticated;
-- The friend code is made by the database and cannot be changed by the app.
grant insert (user_id, card, updated_at), update (user_id, card, updated_at) on public.qf_profiles to authenticated;

-- Add a friend by code: links both players. At most 50 friends.
create or replace function public.qf_add_friend(code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); them uuid;
begin
  if me is null then raise exception 'Log in to cloud sync first'; end if;
  select p.user_id into them from public.qf_profiles p where p.friend_code = upper(trim(code));
  if them is null then raise exception 'No hero has that code'; end if;
  if them = me then raise exception 'That is your own code'; end if;
  if (select count(*) from public.qf_friends where user_id = me) >= 50 then raise exception 'Your friend list is full (50)'; end if;
  insert into public.qf_friends (user_id, friend_id) values (me, them), (them, me) on conflict do nothing;
  return them;
end $$;

-- Remove a friend: removes the link both ways.
create or replace function public.qf_remove_friend(friend uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Log in to cloud sync first'; end if;
  delete from public.qf_friends where (user_id = auth.uid() and friend_id = friend) or (user_id = friend and friend_id = auth.uid());
end $$;

revoke all on function public.qf_add_friend(text), public.qf_remove_friend(uuid), public.qf_new_code() from public, anon;
-- qf_new_code runs as the default for friend_code, so players need to be allowed to run it.
grant execute on function public.qf_add_friend(text), public.qf_remove_friend(uuid), public.qf_new_code() to authenticated;
