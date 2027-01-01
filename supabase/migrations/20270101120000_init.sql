-- The app reaches these tables only from its server, with the secret key (service_role).
-- RLS is on with no policies, and the browser-facing roles get no grants at all.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('parent','student')),
  name text not null check (length(name) between 1 and 40),
  username text unique check (username ~ '^[a-z0-9._-]{3,30}$'),
  parent_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((role = 'student') = (parent_id is not null and username is not null))
);
create index profiles_parent on public.profiles(parent_id);

-- Where a student is with each quote. quote_id refers to src/content/quotes.ts.
create table public.quote_progress (
  student_id uuid not null references public.profiles(id) on delete cascade,
  quote_id text not null,
  level int not null default 1 check (level between 1 and 4),
  mastery_days int not null default 0 check (mastery_days between 0 and 3),
  last_mastery_date date,
  mastered boolean not null default false,
  mastered_on date,
  next_review date,
  gap_days int,
  went_down boolean not null default false,
  primary key (student_id, quote_id)
);

create table public.quiz_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  day date not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  asked int not null default 0,
  correct int not null default 0,
  mastered_count int not null default 0
);
create index quiz_sessions_student on public.quiz_sessions(student_id, started_at desc);
create unique index quiz_sessions_one_open on public.quiz_sessions(student_id) where finished_at is null;

create table public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.quiz_sessions(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  seq int not null,
  quote_id text not null,
  level int not null,
  layers text[] not null,
  payload jsonb not null default '{}',       -- multiple-choice options and the right index
  state jsonb not null default '{}',         -- answers and verdict per layer
  rev int not null default 0,                -- bumped on every write, so double submits are dropped
  hint_used boolean not null default false,
  tries int not null default 0,
  done boolean not null default false,
  correct boolean,
  level_before int,
  level_after int,
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  unique (session_id, seq)
);
create index quiz_questions_student on public.quiz_questions(student_id, created_at desc);

-- Failed sign-ins, for throttling password guesses.
create table public.auth_failures (
  id bigint generated always as identity primary key,
  key text not null,
  at timestamptz not null default now()
);
create index auth_failures_key on public.auth_failures(key, at desc);

alter table public.profiles enable row level security;
alter table public.quote_progress enable row level security;
alter table public.quiz_sessions enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.auth_failures enable row level security;

revoke all on public.profiles, public.quote_progress, public.quiz_sessions, public.quiz_questions, public.auth_failures from anon, authenticated;
grant select, insert, update, delete on public.profiles, public.quote_progress, public.quiz_sessions, public.quiz_questions, public.auth_failures to service_role;
