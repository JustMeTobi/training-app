-- QuestFit guild raids: a guild of up to 5 players fights one shared boss each week.
-- Only adds new things: it does not touch saves, accounts, friends or any other table.
-- Players have no direct access to these tables at all. Everything goes through the functions below,
-- which only ever show or change the caller's own guild.

create table public.qf_guilds (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null check (char_length(name) between 1 and 24),
  created_at timestamptz not null default now()
);

-- One guild per player. The card is the same safe "hero card" friends see (never an email or a save).
create table public.qf_guild_members (
  user_id uuid primary key references auth.users on delete cascade,
  guild_id uuid not null references public.qf_guilds on delete cascade,
  card jsonb not null default '{}'::jsonb check (pg_column_size(card) < 16000),
  joined_at timestamptz not null default now()
);
create index qf_guild_members_guild on public.qf_guild_members (guild_id);

-- How much of their own weekly goal each player has done, 0 to 150 percent.
create table public.qf_raid_reports (
  guild_id uuid not null references public.qf_guilds on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  week date not null,
  share int not null check (share between 0 and 150),
  updated_at timestamptz not null default now(),
  primary key (guild_id, week, user_id)
);

alter table public.qf_guilds enable row level security;
alter table public.qf_guild_members enable row level security;
alter table public.qf_raid_reports enable row level security;
-- No policies and no grants: nobody can read or write the tables directly, logged in or not.
revoke all on public.qf_guilds, public.qf_guild_members, public.qf_raid_reports from anon, authenticated;

-- Start a guild and join it.
create or replace function public.qf_raid_create(guild_name text, my_card jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); g uuid; clean text := left(trim(coalesce(guild_name, '')), 24);
begin
  if me is null then raise exception 'Log in to cloud sync first'; end if;
  if clean = '' then raise exception 'Give your guild a name'; end if;
  if exists (select 1 from public.qf_guild_members where user_id = me) then raise exception 'You are already in a guild'; end if;
  insert into public.qf_guilds (name, code) values (clean,
    'GD-' || (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '') from generate_series(1, 6)))
    returning id into g;
  insert into public.qf_guild_members (user_id, guild_id, card) values (me, g, coalesce(my_card, '{}'::jsonb));
end $$;

-- Join with a code. At most 5 players.
create or replace function public.qf_raid_join(guild_code text, my_card jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); g uuid;
begin
  if me is null then raise exception 'Log in to cloud sync first'; end if;
  if exists (select 1 from public.qf_guild_members where user_id = me) then raise exception 'You are already in a guild'; end if;
  -- "for update" makes two people joining at once take turns, so the limit holds.
  select id into g from public.qf_guilds where code = upper(trim(guild_code)) for update;
  if g is null then raise exception 'No guild has that code'; end if;
  if (select count(*) from public.qf_guild_members where guild_id = g) >= 5 then raise exception 'That guild is full (5)'; end if;
  insert into public.qf_guild_members (user_id, guild_id, card) values (me, g, coalesce(my_card, '{}'::jsonb));
end $$;

create or replace function public.qf_raid_leave() returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); g uuid;
begin
  if me is null then raise exception 'Log in to cloud sync first'; end if;
  delete from public.qf_guild_members where user_id = me returning guild_id into g;
  if g is null then return; end if;
  delete from public.qf_raid_reports where user_id = me and guild_id = g;
  delete from public.qf_guilds where id = g and not exists (select 1 from public.qf_guild_members where guild_id = g);
end $$;

-- Report your own progress for the current week (Monday). The number is capped at 150.
create or replace function public.qf_raid_report(raid_week date, my_share int, my_card jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); g uuid;
begin
  if me is null then raise exception 'Log in to cloud sync first'; end if;
  -- "this week" somewhere on Earth: allows every time zone around Monday midnight.
  if raid_week is null or raid_week not in (
    date_trunc('week', (now() - interval '14 hours') at time zone 'utc')::date,
    date_trunc('week', (now() + interval '14 hours') at time zone 'utc')::date
  ) then raise exception 'Only this week can be reported'; end if;
  update public.qf_guild_members set card = coalesce(my_card, card) where user_id = me returning guild_id into g;
  if g is null then raise exception 'You are not in a guild'; end if;
  insert into public.qf_raid_reports (guild_id, user_id, week, share)
    values (g, me, raid_week, greatest(0, least(150, coalesce(my_share, 0))))
    on conflict (guild_id, week, user_id) do update set share = excluded.share, updated_at = now();
end $$;

-- Your own guild: members, their cards, and their share this week and last week. Null if you have no guild.
create or replace function public.qf_raid_state(raid_week date) returns jsonb
language plpgsql security definer set search_path = '' stable as $$
declare me uuid := auth.uid(); g uuid;
begin
  if me is null then raise exception 'Log in to cloud sync first'; end if;
  select guild_id into g from public.qf_guild_members where user_id = me;
  if g is null then return null; end if;
  return (select jsonb_build_object(
    'name', q.name, 'code', q.code,
    'members', (select jsonb_agg(jsonb_build_object(
        'me', m.user_id = me, 'card', m.card, 'joined', (m.joined_at at time zone 'utc')::date,
        'share', coalesce((select r.share from public.qf_raid_reports r where r.guild_id = g and r.user_id = m.user_id and r.week = raid_week), 0),
        'last', coalesce((select r.share from public.qf_raid_reports r where r.guild_id = g and r.user_id = m.user_id and r.week = raid_week - 7), 0)
      ) order by m.joined_at) from public.qf_guild_members m where m.guild_id = g)
  ) from public.qf_guilds q where q.id = g);
end $$;

revoke all on function public.qf_raid_create(text, jsonb), public.qf_raid_join(text, jsonb), public.qf_raid_leave(),
  public.qf_raid_report(date, int, jsonb), public.qf_raid_state(date) from public, anon;
grant execute on function public.qf_raid_create(text, jsonb), public.qf_raid_join(text, jsonb), public.qf_raid_leave(),
  public.qf_raid_report(date, int, jsonb), public.qf_raid_state(date) to authenticated;
