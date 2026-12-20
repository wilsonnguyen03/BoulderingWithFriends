-- Tables only. Nobody using the app can reach any of them until the next migration
-- (privacy_rules) says who may do what.

-- Start closed: anything created from here on is invisible to the app until it is granted.
-- Older Supabase projects start the other way round.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke all on functions from anon, authenticated, service_role;
alter default privileges for role postgres revoke execute on functions from public;

-- Helpers live here because Supabase's API only serves `public`.
create schema private;

-- The same lists as app/src/theme.ts and app/src/components/hold-shape.ts.
create domain public.hold_color as text check (value in (
  'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'black', 'white', 'grey',
  'sandstone', 'granite', 'basalt', 'limestone'
));
create domain public.hold_family as text check (value in (
  'jug', 'ear', 'horn', 'wedge', 'sloper', 'pocket', 'pinch', 'edge', 'crimp'
));

create function private.valid_steps(steps jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  step jsonb;
begin
  if jsonb_typeof(steps) is distinct from 'array'
    or jsonb_array_length(steps) not between 2 and 14
    or length(steps::text) > 4000 then
    return false;
  end if;
  for step in select value from jsonb_array_elements(steps) loop
    if jsonb_typeof(step -> 'id') is distinct from 'string'
      or jsonb_typeof(step -> 'label') is distinct from 'string'
      or char_length(btrim(step ->> 'label')) not between 1 and 12 then
      return false;
    end if;
    if step ? 'colorId' and (step ->> 'colorId' is null or step ->> 'colorId' not in (
      'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'black', 'white', 'grey'
    )) then
      return false;
    end if;
  end loop;
  return true;
end $$;

-- The server's clock decides which copy is newest, because phone clocks can be wrong.
create function private.touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 20),
  -- Lowercase only, so @Mika and @mika can never be two people.
  handle text not null unique check (handle ~ '^[a-z0-9_]{3,20}$'),
  bio text not null default '' check (char_length(bio) <= 160),
  color public.hold_color not null default 'orange',
  family public.hold_family not null default 'jug',
  updated_at timestamptz not null default now()
);

-- Everyone keeps their own copy of a gym, as in the app, so nobody can rewrite your grades.
create table public.places (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (btrim(name) <> '' and char_length(name) <= 60),
  steps jsonb not null check (private.valid_steps(steps)),
  holds_match_grade boolean not null default false,
  rock text check (rock in ('sandstone', 'granite', 'basalt', 'limestone')),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);

create table public.climbs (
  -- Made on the phone, so uploading the same climb twice changes nothing.
  id uuid primary key,
  person_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  place_id uuid not null,
  climbed_at timestamptz not null,

  -- The grade as it was on the day, so editing a place never rewrites old climbs.
  grade_step_id text not null check (char_length(grade_step_id) between 1 and 64),
  grade_label text not null check (btrim(grade_label) <> '' and char_length(grade_label) <= 12),
  grade_color public.hold_color,
  difficulty double precision not null check (difficulty between 0 and 1),

  hold_color public.hold_color not null,
  shape_family public.hold_family not null,
  shape_seed bigint not null,

  result text not null check (result in ('flash', 'sent', 'project')),
  attempts integer not null check (attempts between 1 and 999),
  -- How it stood as a "Not yet", so finishing it can be undone.
  not_yet_at timestamptz,
  not_yet_attempts integer check (not_yet_attempts between 1 and 999),
  campus boolean not null default false,
  styles text[] not null default '{}' check (
    cardinality(styles) <= 10 and styles <@ array[
      'crimps', 'slopers', 'pinches', 'pockets', 'dyno',
      'slab', 'overhang', 'compression', 'balance', 'pumpy'
    ]
  ),
  feel text check (feel in ('easier', 'right', 'harder')),
  caption text check (char_length(caption) between 1 and 280),
  has_photo boolean not null default false,
  -- Private unless the app says otherwise.
  shared boolean not null default false,
  updated_at timestamptz not null default now(),

  -- You can only log at a place of your own.
  constraint climbs_own_place foreign key (place_id, person_id)
    references public.places (id, owner_id),
  constraint climbs_tries_match_result check (
    case result when 'flash' then attempts = 1 when 'sent' then attempts >= 2 else true end
  ),
  constraint climbs_not_yet_is_complete check (
    (not_yet_at is null) = (not_yet_attempts is null)
    and (not_yet_at is null or (result = 'sent' and attempts > not_yet_attempts))
  )
);

create table public.follows (
  follower_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  followee_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);

create table public.cheers (
  climb_id uuid not null references public.climbs (id) on delete cascade,
  person_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('allez', 'fist', 'chalk')),
  created_at timestamptz not null default now(),
  primary key (climb_id, person_id, kind)
);

create table public.blocks (
  blocker_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  -- Kept without a name on it if the person who reported deletes their account.
  reporter_id uuid default auth.uid() references public.profiles (id) on delete set null,
  person_id uuid not null references public.profiles (id) on delete cascade,
  -- Set when one climb is being reported. Not a reference, so the report outlives the climb.
  climb_id uuid,
  reason text not null check (reason in ('offensive', 'harassment', 'impersonation', 'spam', 'other')),
  note text check (char_length(note) between 1 and 500),
  -- What it said when it was reported, in case it is edited or deleted afterwards.
  seen jsonb not null default '{}',
  created_at timestamptz not null default now(),
  check (reporter_id <> person_id)
);
-- One report per person for each thing reported.
create unique index reports_once on public.reports (reporter_id, person_id, climb_id)
  nulls not distinct where reporter_id is not null;

-- For the lookups the privacy rules and the feed make. Primary keys already cover the rest.
create index climbs_by_person on public.climbs (person_id, climbed_at desc);
create index climbs_by_place on public.climbs (place_id, person_id);
create index places_by_owner on public.places (owner_id);
create index follows_by_followee on public.follows (followee_id);
create index cheers_by_person on public.cheers (person_id);
create index blocks_by_blocked on public.blocks (blocked_id);
create index reports_by_person on public.reports (person_id);

create trigger touch before insert or update on public.profiles
  for each row execute function private.touch();
create trigger touch before insert or update on public.places
  for each row execute function private.touch();
create trigger touch before insert or update on public.climbs
  for each row execute function private.touch();

-- Locked until the next migration opens the parts people need.
alter table public.profiles enable row level security;
alter table public.places enable row level security;
alter table public.climbs enable row level security;
alter table public.follows enable row level security;
alter table public.cheers enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
