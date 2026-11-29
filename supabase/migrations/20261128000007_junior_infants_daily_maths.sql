alter table public.questions
  add column daily_set smallint check (daily_set between 1 and 3);

with question_rows(daily_set, sort_order, prompt, answer, wrong_a, wrong_b, explanation) as (
  values
    (1, 1, 'Two red apples and one green apple are in the basket. How many apples?', 3, 2, 4, 'Count them together: 1, 2, 3. There are 3 apples!'),
    (1, 2, 'A little duck sees 1 fish, then 2 more. How many fish?', 3, 2, 4, 'Start at 1 and count two more: 2, 3. That makes 3 fish.'),
    (1, 3, 'How many stars are here? ⭐ ⭐ ⭐ ⭐', 4, 3, 5, 'Point to each star as you count: 1, 2, 3, 4. There are 4 stars.'),
    (1, 4, 'There are 2 frogs on a log. 2 more hop on. How many frogs now?', 4, 3, 5, 'Two and two make four. Count all the frogs: 1, 2, 3, 4.'),
    (1, 5, 'A bee visits 3 flowers and then 1 more. How many flowers?', 4, 3, 5, 'Start with 3 flowers and count one more: 4 flowers.'),
    (1, 6, 'How many little moons? 🌙 🌙 🌙 🌙 🌙', 5, 4, 6, 'Let’s count each moon: 1, 2, 3, 4, 5. There are 5.'),
    (1, 7, 'Sam has 3 toy cars. A friend gives Sam 2 more. How many cars?', 5, 4, 6, 'Count on from 3: 4, 5. Sam has 5 cars.'),
    (1, 8, 'There are 4 ladybirds. 1 flies away. How many stay?', 3, 2, 4, 'Start with 4 and take 1 away. Three ladybirds stay.'),
    (1, 9, 'How many shells? 🐚 🐚 🐚 🐚 🐚 🐚', 6, 5, 7, 'Count the shells slowly: 1, 2, 3, 4, 5, 6.'),
    (1, 10, 'A puppy has 4 biscuits and eats 2. How many are left?', 2, 1, 3, 'Take away two from four: 4, then 3, then 2. Two biscuits are left.'),
    (2, 11, 'Three little birds sit on a fence. 1 more joins them. How many birds?', 4, 3, 5, 'Three birds and one more makes 4. Count them: 1, 2, 3, 4.'),
    (2, 12, 'How many balloons? 🎈 🎈 🎈 🎈 🎈', 5, 4, 6, 'Count each balloon once: 1, 2, 3, 4, 5.'),
    (2, 13, 'Mia has 2 crayons and finds 3 more. How many crayons?', 5, 4, 6, 'Count on from 2: 3, 4, 5. Mia has 5 crayons.'),
    (2, 14, 'There are 5 carrots. A bunny eats 1. How many carrots remain?', 4, 3, 5, 'One fewer than 5 is 4. Four carrots remain.'),
    (2, 15, 'How many tiny hearts? ❤️ ❤️ ❤️ ❤️ ❤️ ❤️ ❤️', 7, 6, 8, 'Touch each heart as you count: 1, 2, 3, 4, 5, 6, 7.'),
    (2, 16, 'Two butterflies meet 2 more butterflies. How many together?', 4, 3, 5, 'Two and two make 4 butterflies.'),
    (2, 17, 'A snail moves 1 step, then 3 more steps. How many steps?', 4, 3, 5, 'Count on from 1: 2, 3, 4. The snail takes 4 steps.'),
    (2, 18, 'There are 6 bubbles. 2 bubbles pop. How many are left?', 4, 3, 5, 'Take away two: 6, 5, 4. Four bubbles are left.'),
    (2, 19, 'How many bright suns? ☀️ ☀️ ☀️', 3, 2, 4, 'Count the suns: 1, 2, 3. There are 3.'),
    (2, 20, 'Leo spots 3 ducks and then 3 more. How many ducks?', 6, 5, 7, 'Three and three make 6. Count on: 4, 5, 6.'),
    (3, 21, 'Four shells are on the sand. Find 1 more. How many now?', 5, 4, 6, 'Start at 4 and count one more: 5 shells.'),
    (3, 22, 'How many little flowers? 🌼 🌼 🌼 🌼 🌼 🌼', 6, 5, 7, 'Count every flower: 1, 2, 3, 4, 5, 6.'),
    (3, 23, 'A caterpillar has 2 spots, then grows 4 more. How many spots?', 6, 5, 7, 'Count on four from 2: 3, 4, 5, 6. That makes 6 spots.'),
    (3, 24, 'There are 5 kites in the sky. 2 fly away. How many remain?', 3, 2, 4, 'Take away two from five: 5, 4, 3. Three kites remain.'),
    (3, 25, 'How many friendly fish? 🐠 🐠 🐠 🐠 🐠 🐠 🐠 🐠', 8, 7, 9, 'Count the fish one by one: 1, 2, 3, 4, 5, 6, 7, 8.'),
    (3, 26, 'Four teddy bears have a picnic. 2 more come. How many bears?', 6, 5, 7, 'Count on from 4: 5, 6. There are 6 teddy bears.'),
    (3, 27, 'A little owl sees 3 stars and then 2 more. How many stars?', 5, 4, 6, 'Count on from 3: 4, 5. There are 5 stars.'),
    (3, 28, 'There are 7 leaves. 1 blows away. How many leaves stay?', 6, 5, 7, 'One less than 7 is 6. Six leaves stay.'),
    (3, 29, 'How many little boats? ⛵ ⛵ ⛵ ⛵', 4, 3, 5, 'Count the boats: 1, 2, 3, 4.'),
    (3, 30, 'Three bunnies find 2 carrots each. How many carrots altogether?', 6, 5, 7, 'Count two carrots for each bunny: 2, 4, 6. There are 6 carrots.')
), selected_subject as (
  insert into public.subjects (slug, name, is_published)
  values ('maths', 'Maths World', true)
  on conflict (slug) do update set name = excluded.name, is_published = true
  returning id
), selected_topic as (
  insert into public.topics (subject_id, slug, name, is_published)
  select id, 'junior-infants-number-garden', 'Number Garden', true from selected_subject
  on conflict (subject_id, slug) do update set name = excluded.name, is_published = true
  returning id
), selected_objective as (
  insert into public.learning_objectives (topic_id, code, description)
  select id, 'JI-NUMBER-SENSE-01', 'Count, add, and take away within 10' from selected_topic
  on conflict (code) do update set description = excluded.description
  returning id
), selected_activity as (
  insert into public.activities (topic_id, title, difficulty, is_published)
  select id, 'Number Garden: Junior Infants', 'foundation', true from selected_topic
  returning id
), inserted_questions as (
  insert into public.questions (activity_id, objective_id, type, prompt, numeric_answer, explanation, sort_order, daily_set)
  select selected_activity.id, selected_objective.id, 'multiple_choice', question_rows.prompt, null, question_rows.explanation, question_rows.sort_order, question_rows.daily_set
  from question_rows, selected_activity, selected_objective
  returning id, sort_order, daily_set
)
insert into public.question_options (question_id, label, is_correct, sort_order)
select inserted_questions.id, answer.label, answer.is_correct,
  case answer.slot
    when 1 then 1 + (inserted_questions.sort_order % 3)
    when 2 then 1 + ((inserted_questions.sort_order + 1) % 3)
    else 1 + ((inserted_questions.sort_order + 2) % 3)
  end
from inserted_questions
join question_rows on question_rows.sort_order = inserted_questions.sort_order
cross join lateral (values
  (question_rows.answer::text, true, 1),
  (question_rows.wrong_a::text, false, 2),
  (question_rows.wrong_b::text, false, 3)
) as answer(label, is_correct, slot);

create or replace function public.start_attempt(p_child uuid, p_activity uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  ids uuid[];
  new_id uuid;
  child_grade text;
  activity_slug text;
begin
  if not public.owns_child(p_child) then raise exception 'not allowed'; end if;

  select grade into child_grade from public.child_profiles where id = p_child;
  select t.slug into activity_slug
    from public.activities a join public.topics t on t.id = a.topic_id
    where a.id = p_activity and a.is_published;
  if activity_slug is null then raise exception 'activity unavailable'; end if;
  if activity_slug = 'junior-infants-number-garden' and child_grade <> 'Junior Infants' then
    raise exception 'activity is only available to Junior Infants';
  end if;

  if activity_slug = 'junior-infants-number-garden' then
    select array_agg(q.id order by q.sort_order, q.id) into ids
      from public.questions q
      where q.activity_id = p_activity and q.is_current
        and q.daily_set = ((current_date - date '2026-01-01') % 3 + 1);
  else
    select array_agg(q.id order by q.sort_order, q.id) into ids
      from public.questions q
      where q.activity_id = p_activity and q.is_current;
  end if;

  if ids is null then raise exception 'activity unavailable'; end if;
  insert into public.quiz_attempts (child_id, activity_id, question_ids)
    values (p_child, p_activity, ids) returning id into new_id;
  return new_id;
end $$;

create or replace function public.get_attempt_review(p_attempt uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', q.id,
    'type', q.type,
    'prompt', q.prompt,
    'options', coalesce((
      select jsonb_agg(jsonb_build_object('id', o.id, 'label', o.label) order by o.sort_order)
      from public.question_options o where o.question_id = q.id
    ), '[]'::jsonb),
    'correct_answer', case when q.type = 'number' then q.numeric_answer::text
      else (select o.label from public.question_options o where o.question_id = q.id and o.is_correct limit 1) end,
    'explanation', q.explanation
  ) order by u.n), '[]'::jsonb)
  from public.quiz_attempts a
  cross join lateral unnest(a.question_ids) with ordinality u(qid, n)
  join public.questions q on q.id = u.qid
  join public.student_answers s on s.attempt_id = a.id and s.question_id = q.id
  where a.id = p_attempt and a.completed_at is not null
    and not s.is_correct and public.owns_child(a.child_id)
$$;

revoke execute on function public.get_attempt_review(uuid) from public, anon;
grant execute on function public.get_attempt_review(uuid) to authenticated;
