-- LearnMate PH database setup
-- Paste this whole file into Supabase: SQL Editor -> New query -> Run

create table if not exists students (
  id uuid primary key default gen_random_uuid(),
  username text unique not null,
  full_name text not null,
  grade int not null check (grade in (2, 5)),
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists attempts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  date timestamptz not null default now(),
  grade int not null,
  subject text not null,
  difficulty text not null,
  score int not null,
  total int not null,
  percent int not null
);
create index if not exists attempts_student_idx on attempts(student_id, date desc);

create table if not exists questions (
  id text primary key,
  grade int not null,
  subject text not null,
  quarter int not null,
  topic text not null,
  difficulty text not null,
  question text not null,
  choices jsonb not null,
  answer text not null,
  explanation text not null default '',
  created_at timestamptz not null default now()
);

-- Lock the tables: only the server (service-role key) can read or write them.
-- The browser can never touch the data directly.
alter table students  enable row level security;
alter table attempts  enable row level security;
alter table questions enable row level security;

-- Give ONLY the server key (service_role) access to these tables.
-- (Needed because "Grant API access to new tables automatically" is off.)
grant usage on schema public to service_role;
grant all on table students, attempts, questions to service_role;
