create table subjects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  is_published boolean not null default false
);
create table curricula (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null
);
create table school_levels (
  id uuid primary key default gen_random_uuid(),
  curriculum_id uuid references curricula on delete cascade,
  name text not null,
  sort_order int not null default 0
);
create table topics (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references subjects,
  slug text not null,
  name text not null,
  is_published boolean not null default false,
  unique (subject_id, slug)
);
create table learning_objectives (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references topics,
  code text unique not null,
  description text not null
);
create table topic_curriculum_mappings (
  topic_id uuid references topics on delete cascade,
  curriculum_id uuid references curricula on delete cascade,
  school_level_id uuid references school_levels,
  reviewed_at timestamptz,
  primary key (topic_id, curriculum_id)
);
create table lessons (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references topics,
  title text not null,
  body text not null default '',
  is_published boolean not null default false
);
create table activities (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references topics,
  title text not null,
  difficulty text not null check (difficulty in ('foundation','developing','intermediate','advanced')),
  is_published boolean not null default false
);
-- Never edit a used question: insert a new version and set the old one is_current = false.
create table questions (
  id uuid primary key default gen_random_uuid(),
  question_key uuid not null default gen_random_uuid(),
  version int not null default 1,
  is_current boolean not null default true,
  activity_id uuid not null references activities,
  objective_id uuid not null references learning_objectives,
  type text not null check (type in ('multiple_choice','true_false','number')),
  prompt text not null,
  numeric_answer numeric,
  explanation text not null,
  sort_order int not null default 0,
  unique (question_key, version),
  check ((type = 'number') = (numeric_answer is not null))
);
create table question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references questions on delete cascade,
  label text not null,
  is_correct boolean not null default false,
  sort_order int not null default 0
);
