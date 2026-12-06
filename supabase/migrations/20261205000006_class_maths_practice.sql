alter table public.quiz_attempts
  drop constraint if exists quiz_attempts_question_category_check;

alter table public.quiz_attempts
  add constraint quiz_attempts_question_category_check
  check (question_category is null or question_category in (
    'counting', 'addition', 'subtraction', 'comparison', 'shapes',
    'multiplication', 'division', 'rounding', 'place-value', 'squares'
  ));

do $$
declare
  maths_subject uuid;
  practice_topic uuid;
  practice_objective uuid;
begin
  select id into maths_subject from public.subjects where slug = 'maths';
  if maths_subject is null then raise exception 'Maths subject is missing'; end if;

  insert into public.topics (subject_id, slug, name, is_published)
  values (maths_subject, 'class-maths-practice', 'Class Maths Practice', true)
  on conflict (subject_id, slug) do update set name = excluded.name, is_published = true
  returning id into practice_topic;

  insert into public.learning_objectives (topic_id, code, description)
  values (practice_topic, 'CLASS-MATHS-PRACTICE-01', 'Practise arithmetic and number concepts at the child''s class level')
  on conflict (code) do update set topic_id = excluded.topic_id, description = excluded.description
  returning id into practice_objective;

  if not exists (select 1 from public.activities where topic_id = practice_topic and title = 'Class Maths Practice') then
    insert into public.activities (topic_id, title, difficulty, is_published)
    values (practice_topic, 'Class Maths Practice', 'developing', true);
  end if;
end $$;

create or replace function public.start_class_maths_attempt(p_child uuid, p_activity uuid, p_category text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  grade_number int;
  ids uuid[] := array[]::uuid[];
  attempt_id uuid;
  objective_id uuid;
  question_id uuid;
  qnum int;
  first_number int;
  second_number int;
  answer_number int;
  wrong_a int;
  wrong_b int;
  digit_position int;
  digit_value int;
  rounding_unit int;
  correct_text text;
  option_text text;
  wrong_text_a text;
  wrong_text_b text;
  prompt_text text;
  explanation_text text;
  correct_slot int;
  option_position int;
  previous_prompts text[] := array[]::text[];
  generated_prompts text[] := array[]::text[];
begin
  if not public.owns_child(p_child) then raise exception 'not allowed'; end if;
  select case grade
    when '1st Class' then 1 when '2nd Class' then 2 when '3rd Class' then 3
    when '4th Class' then 4 when '5th Class' then 5 when '6th Class' then 6
  end into grade_number from public.child_profiles where id = p_child;
  if grade_number is null then raise exception 'activity is only available to 1st to 6th Class'; end if;
  if not exists (
    select 1 from public.activities a join public.topics t on t.id = a.topic_id
    where a.id = p_activity and a.is_published and t.slug = 'class-maths-practice'
  ) then raise exception 'activity unavailable'; end if;

  if p_category not in ('addition', 'subtraction', 'multiplication', 'division', 'rounding', 'place-value', 'squares')
    or (p_category = 'multiplication' and grade_number < 3)
    or (p_category in ('division', 'rounding', 'place-value') and grade_number < 4)
    or (p_category = 'squares' and grade_number <> 6) then
    raise exception 'category is not available for this class';
  end if;

  select id into objective_id from public.learning_objectives where code = 'CLASS-MATHS-PRACTICE-01';
  if objective_id is null then raise exception 'activity unavailable'; end if;

  select coalesce(array_agg(q.prompt order by u.n), array[]::text[])
    into previous_prompts
    from (
      select a.question_ids from public.quiz_attempts a
      where a.child_id = p_child and a.activity_id = p_activity and a.question_category = p_category
      order by a.started_at desc limit 1
    ) previous_attempt
    cross join lateral unnest(previous_attempt.question_ids) with ordinality u(qid, n)
    join public.questions q on q.id = u.qid;

  for qnum in 1..10 loop
    loop
      if p_category = 'addition' then
        if grade_number <= 1 then
          first_number := 10 + floor(random() * 90)::int;
          second_number := 1 + floor(random() * 99)::int;
        elsif grade_number <= 3 then
          first_number := 100 + floor(random() * 900)::int;
          second_number := 10 + floor(random() * 990)::int;
        else
          first_number := 1001 + floor(random() * 8999)::int;
          second_number := 1001 + floor(random() * 8999)::int;
        end if;
        answer_number := first_number + second_number;
        prompt_text := format('%s + %s = ?', to_char(first_number, 'FM999,999'), to_char(second_number, 'FM999,999'));
        explanation_text := format('%s plus %s equals %s.', to_char(first_number, 'FM999,999'), to_char(second_number, 'FM999,999'), to_char(answer_number, 'FM999,999'));
      elsif p_category = 'subtraction' then
        if grade_number <= 1 then
          first_number := 10 + floor(random() * 90)::int;
          second_number := floor(random() * first_number)::int;
        elsif grade_number <= 3 then
          first_number := 100 + floor(random() * 900)::int;
          second_number := floor(random() * first_number)::int;
        else
          first_number := 1001 + floor(random() * 8999)::int;
          second_number := 1001 + floor(random() * (first_number - 1000))::int;
        end if;
        answer_number := first_number - second_number;
        prompt_text := format('%s − %s = ?', to_char(first_number, 'FM999,999'), to_char(second_number, 'FM999,999'));
        explanation_text := format('%s take away %s equals %s.', to_char(first_number, 'FM999,999'), to_char(second_number, 'FM999,999'), to_char(answer_number, 'FM999,999'));
      elsif p_category = 'multiplication' then
        if grade_number = 3 then
          first_number := 1 + floor(random() * 5)::int;
          second_number := 1 + floor(random() * 5)::int;
        else
          first_number := 2 + floor(random() * 19)::int;
          second_number := 2 + floor(random() * 19)::int;
        end if;
        answer_number := first_number * second_number;
        prompt_text := format('%s × %s = ?', first_number, second_number);
        explanation_text := format('%s times %s equals %s.', first_number, second_number, answer_number);
      elsif p_category = 'division' then
        second_number := 2 + floor(random() * 19)::int;
        answer_number := 2 + floor(random() * 19)::int;
        first_number := second_number * answer_number;
        prompt_text := format('%s ÷ %s = ?', first_number, second_number);
        explanation_text := format('%s divided by %s equals %s.', first_number, second_number, answer_number);
      elsif p_category = 'squares' then
        first_number := 11 + floor(random() * 89)::int;
        answer_number := first_number * first_number;
        prompt_text := format('What is %s squared?', first_number);
        explanation_text := format('%s squared means %s times %s, which equals %s.', first_number, first_number, first_number, answer_number);
      elsif p_category = 'rounding' then
        first_number := 100 + floor(random() * 9900)::int;
        rounding_unit := case when random() < 0.5 then 10 else 100 end;
        answer_number := (floor((first_number::numeric / rounding_unit) + 0.5) * rounding_unit)::int;
        prompt_text := format('Round %s to the nearest %s.', to_char(first_number, 'FM999,999'), case when rounding_unit = 10 then 'ten' else 'hundred' end);
        explanation_text := format('%s rounded to the nearest %s is %s.', to_char(first_number, 'FM999,999'), case when rounding_unit = 10 then 'ten' else 'hundred' end, to_char(answer_number, 'FM999,999'));
      else
        first_number := 1 + floor(random() * 9)::int;
        digit_position := floor(random() * 4)::int;
        first_number := first_number * 1000 + floor(random() * 10)::int * 100 + floor(random() * 10)::int * 10 + floor(random() * 10)::int;
        digit_value := case digit_position when 0 then first_number % 10 when 1 then (first_number / 10) % 10 when 2 then (first_number / 100) % 10 else first_number / 1000 end;
        rounding_unit := case digit_position when 0 then 1 when 1 then 10 when 2 then 100 else 1000 end;
        answer_number := digit_value * rounding_unit;
        prompt_text := format('What is the value of the digit in the %s place in %s?', case digit_position when 0 then 'ones' when 1 then 'tens' when 2 then 'hundreds' else 'thousands' end, to_char(first_number, 'FM9,999'));
        explanation_text := format('The digit in the %s place is worth %s.', case digit_position when 0 then 'ones' when 1 then 'tens' when 2 then 'hundreds' else 'thousands' end, answer_number);
      end if;

      if p_category = 'place-value' then
        correct_text := answer_number::text;
        wrong_text_a := case when answer_number + rounding_unit <= 9000 then (answer_number + rounding_unit)::text else (answer_number - rounding_unit)::text end;
        wrong_text_b := case when answer_number + (rounding_unit * 2) <= 9000 then (answer_number + (rounding_unit * 2))::text else (answer_number - rounding_unit * 2)::text end;
      else
        wrong_a := case when answer_number > 0 then answer_number - 1 else answer_number + 1 end;
        wrong_b := answer_number + 2;
        if wrong_b = wrong_a or wrong_b = answer_number then wrong_b := answer_number + 3; end if;
        correct_text := answer_number::text;
        wrong_text_a := wrong_a::text;
        wrong_text_b := wrong_b::text;
      end if;
      exit when not (prompt_text = any(previous_prompts)) and not (prompt_text = any(generated_prompts));
    end loop;
    generated_prompts := array_append(generated_prompts, prompt_text);

    insert into public.questions (activity_id, objective_id, type, prompt, numeric_answer, explanation, sort_order, daily_set)
    values (p_activity, objective_id, 'multiple_choice', prompt_text, null, explanation_text, qnum, ((current_date - date '2026-01-01') % 3 + 1))
    returning id into question_id;
    ids := array_append(ids, question_id);

    correct_slot := 1 + floor(random() * 3)::int;
    for option_position in 1..3 loop
      option_text := case
        when option_position = correct_slot then correct_text
        when option_position = (correct_slot % 3) + 1 then wrong_text_a
        else wrong_text_b
      end;
      insert into public.question_options (question_id, label, is_correct, sort_order)
      values (question_id, option_text, option_position = correct_slot, option_position);
    end loop;
  end loop;

  insert into public.quiz_attempts (child_id, activity_id, question_ids, question_category)
  values (p_child, p_activity, ids, p_category)
  returning id into attempt_id;
  return attempt_id;
end $$;

create or replace function public.start_attempt(p_child uuid, p_activity uuid, p_category text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  child_grade text;
  activity_slug text;
begin
  if not public.owns_child(p_child) then raise exception 'not allowed'; end if;
  if p_category not in ('counting', 'addition', 'subtraction', 'comparison', 'shapes', 'multiplication', 'division', 'rounding', 'place-value', 'squares') then
    raise exception 'invalid maths category';
  end if;
  select grade into child_grade from public.child_profiles where id = p_child;
  select t.slug into activity_slug from public.activities a join public.topics t on t.id = a.topic_id
    where a.id = p_activity and a.is_published;
  if activity_slug is null then raise exception 'activity unavailable'; end if;

  if activity_slug = 'class-maths-practice' then
    return public.start_class_maths_attempt(p_child, p_activity, p_category);
  end if;
  if p_category in ('multiplication', 'division', 'rounding', 'place-value', 'squares') then
    raise exception 'activity unavailable';
  end if;
  if p_category in ('comparison', 'shapes') then
    if child_grade not in ('Junior Infants', 'Senior Infants') or activity_slug <> 'infants-number-exploration' then
      raise exception 'activity is only available to Junior and Senior Infants';
    end if;
    return public.start_infants_concept_attempt(p_child, p_activity, p_category);
  end if;
  if child_grade = 'Senior Infants' and p_category = 'counting' then raise exception 'counting is not available to Senior Infants'; end if;
  if activity_slug = 'senior-infants-number-practice' then
    return public.start_senior_infants_attempt(p_child, p_activity, p_category);
  end if;
  return public.start_attempt_legacy(p_child, p_activity, p_category);
end $$;

revoke execute on function public.start_class_maths_attempt(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.start_attempt(uuid, uuid, text) to authenticated;
