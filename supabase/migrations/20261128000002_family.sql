create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  role text not null default 'parent' check (role in ('parent','admin')),
  created_at timestamptz not null default now()
);
create table child_profiles (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null default auth.uid() references profiles on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 30),
  age_band text not null check (age_band in ('5-6','7-8','9-10','11-12')),
  school_level_id uuid references school_levels,
  curriculum_id uuid references curricula,
  country text,
  language text not null default 'en',
  avatar text not null default 'owl',
  preferences jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create table quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references child_profiles on delete cascade,
  activity_id uuid not null references activities,
  question_ids uuid[] not null,
  score int,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);
create table student_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references quiz_attempts on delete cascade,
  question_id uuid not null references questions,
  option_id uuid references question_options,
  number_answer numeric,
  is_correct boolean not null,
  answered_at timestamptz not null default now(),
  unique (attempt_id, question_id)
);
create table learning_progress (
  child_id uuid references child_profiles on delete cascade,
  objective_id uuid references learning_objectives,
  answered int not null default 0,
  correct int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (child_id, objective_id)
);
create table rewards (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  kind text not null check (kind in ('badge','topic','daily')),
  min_stars int
);
create table child_rewards (
  child_id uuid references child_profiles on delete cascade,
  reward_id uuid references rewards,
  awarded_at timestamptz not null default now(),
  primary key (child_id, reward_id)
);
create table star_transactions (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references child_profiles on delete cascade,
  amount int not null,
  source_key text not null,
  created_at timestamptz not null default now(),
  unique (child_id, source_key)
);
create table learning_goals (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references child_profiles on delete cascade,
  topic_id uuid references topics,
  quizzes_per_week int not null check (quizzes_per_week between 1 and 50),
  created_at timestamptz not null default now()
);
create table consent_records (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null default auth.uid() references profiles on delete cascade,
  policy_version text not null,
  granted boolean not null,
  created_at timestamptz not null default now()
);
create table audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id uuid,
  created_at timestamptz not null default now()
);

create function handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
