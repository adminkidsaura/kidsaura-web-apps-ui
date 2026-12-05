-- A learning day follows Ireland local time so midnight and daylight saving
-- changes match the family's calendar day.
create table public.child_learning_streaks (
  child_id uuid primary key references public.child_profiles(id) on delete cascade,
  current_streak int not null default 0 check (current_streak >= 0),
  last_activity_date date not null
);

alter table public.child_learning_streaks enable row level security;
revoke all on public.child_learning_streaks from anon, authenticated;
grant all on public.child_learning_streaks to service_role;

create function public.award_daily_learning_attempt()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  learning_day date := (new.started_at at time zone 'Europe/Dublin')::date;
  transaction_id uuid;
  streak_length int;
begin
  insert into public.star_transactions (child_id, amount, source_key, reason)
  values (new.child_id, 1, 'learning-day:' || learning_day::text, 'Attempted a learning activity')
  on conflict (child_id, source_key) do nothing
  returning id into transaction_id;

  if transaction_id is null then return new; end if;

  insert into public.child_learning_streaks (child_id, current_streak, last_activity_date)
  values (new.child_id, 1, learning_day)
  on conflict (child_id) do update set
    current_streak = case
      when public.child_learning_streaks.last_activity_date = learning_day - 1
        then public.child_learning_streaks.current_streak + 1
      when public.child_learning_streaks.last_activity_date < learning_day - 1
        then 1
      else public.child_learning_streaks.current_streak
    end,
    last_activity_date = greatest(public.child_learning_streaks.last_activity_date, learning_day)
  returning current_streak into streak_length;

  if streak_length = 3 then
    insert into public.star_transactions (child_id, amount, source_key, reason)
    values (new.child_id, 2, 'learning-streak-3:' || learning_day::text, '3-day learning streak')
    on conflict (child_id, source_key) do nothing;
  elsif streak_length = 7 then
    insert into public.star_transactions (child_id, amount, source_key, reason)
    values (new.child_id, 5, 'learning-streak-7:' || learning_day::text, '7-day learning streak')
    on conflict (child_id, source_key) do nothing;
  end if;

  return new;
end $$;

create trigger award_daily_learning_attempt
after insert on public.quiz_attempts
for each row execute function public.award_daily_learning_attempt();

create function public.award_daily_perfect_learning_activity()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  learning_day date := (new.started_at at time zone 'Europe/Dublin')::date;
begin
  if old.completed_at is null and new.completed_at is not null
    and new.score = cardinality(new.question_ids) then
    insert into public.star_transactions (child_id, amount, source_key, reason)
    values (new.child_id, 1, 'learning-perfect:' || learning_day::text, 'All answers correct in a learning activity')
    on conflict (child_id, source_key) do nothing;
  end if;
  return new;
end $$;

create trigger award_daily_perfect_learning_activity
after update of completed_at on public.quiz_attempts
for each row execute function public.award_daily_perfect_learning_activity();

-- The previous quiz function adds a point for every correct question. Suppress
-- those future inserts; learning points are now awarded once per day instead.
create function public.suppress_per_question_stars()
returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.source_key like 'question:%' then return null; end if;
  return new;
end $$;

create trigger suppress_per_question_stars
before insert on public.star_transactions
for each row execute function public.suppress_per_question_stars();
