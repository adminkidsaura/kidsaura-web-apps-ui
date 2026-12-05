do $$
declare
  maths_subject uuid;
  practice_topic uuid;
  practice_objective uuid;
begin
  select id into maths_subject from public.subjects where slug = 'maths';
  if maths_subject is null then raise exception 'Maths subject is missing'; end if;

  insert into public.topics (subject_id, slug, name, is_published)
  values (maths_subject, 'senior-infants-number-practice', 'Senior Infants Number Practice', true)
  on conflict (subject_id, slug) do update set name = excluded.name, is_published = true
  returning id into practice_topic;

  insert into public.learning_objectives (topic_id, code, description)
  values (practice_topic, 'SI-NUMBER-PRACTICE-01', 'Add and subtract numbers using two-digit numbers and single-digit numbers')
  on conflict (code) do update set topic_id = excluded.topic_id, description = excluded.description
  returning id into practice_objective;

  if not exists (
    select 1 from public.activities
    where topic_id = practice_topic and title = 'Number Practice: Senior Infants'
  ) then
    insert into public.activities (topic_id, title, difficulty, is_published)
    values (practice_topic, 'Number Practice: Senior Infants', 'developing', true);
  end if;
end $$;

create function public.start_senior_infants_attempt(p_child uuid, p_activity uuid, p_category text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  ids uuid[] := array[]::uuid[];
  new_id uuid;
  objective_id uuid;
  question_id uuid;
  question_number int;
  first_number int;
  second_number int;
  answer_number int;
  wrong_a int;
  wrong_b int;
  correct_slot int;
  option_position int;
  option_label text;
  prompt_text text;
  explanation_text text;
  previous_prompts text[] := array[]::text[];
  generated_prompts text[] := array[]::text[];
begin
  if not public.owns_child(p_child) then raise exception 'not allowed'; end if;
  if p_category not in ('addition', 'subtraction') then raise exception 'invalid Senior Infants category'; end if;
  if not exists (
    select 1 from public.child_profiles where id = p_child and grade = 'Senior Infants'
  ) then raise exception 'activity is only available to Senior Infants'; end if;
  if not exists (
    select 1 from public.activities a join public.topics t on t.id = a.topic_id
    where a.id = p_activity and a.is_published and t.slug = 'senior-infants-number-practice'
  ) then raise exception 'activity unavailable'; end if;

  select id into objective_id from public.learning_objectives where code = 'SI-NUMBER-PRACTICE-01';
  if objective_id is null then raise exception 'activity unavailable'; end if;

  select coalesce(array_agg(q.prompt order by u.n), array[]::text[])
    into previous_prompts
    from (
      select a.question_ids
      from public.quiz_attempts a
      where a.child_id = p_child
        and a.activity_id = p_activity
        and a.question_category = p_category
      order by a.started_at desc
      limit 1
    ) previous_attempt
    cross join lateral unnest(previous_attempt.question_ids) with ordinality u(qid, n)
    join public.questions q on q.id = u.qid;

  for question_number in 1..10 loop
    loop
      first_number := 11 + floor(random() * 89)::int;
      second_number := 1 + floor(random() * 9)::int;
      if p_category = 'addition' then
        answer_number := first_number + second_number;
        prompt_text := format('%s + %s = ?', first_number, second_number);
        explanation_text := format('%s plus %s equals %s.', first_number, second_number, answer_number);
      else
        answer_number := first_number - second_number;
        prompt_text := format('%s - %s = ?', first_number, second_number);
        explanation_text := format('%s take away %s equals %s.', first_number, second_number, answer_number);
      end if;
      exit when not (prompt_text = any(previous_prompts))
        and not (prompt_text = any(generated_prompts));
    end loop;
    generated_prompts := array_append(generated_prompts, prompt_text);

    wrong_a := case when random() < 0.5 then answer_number - 1 else answer_number + 1 end;
    wrong_b := case when random() < 0.5 then answer_number - 2 else answer_number + 2 end;

    insert into public.questions (activity_id, objective_id, type, prompt, numeric_answer, explanation, sort_order, daily_set)
    values (
      p_activity, objective_id, 'multiple_choice', prompt_text, null, explanation_text,
      question_number, ((current_date - date '2026-01-01') % 3 + 1)
    )
    returning id into question_id;
    ids := array_append(ids, question_id);

    correct_slot := 1 + floor(random() * 3)::int;
    for option_position in 1..3 loop
      option_label := case
        when option_position = correct_slot then answer_number::text
        when option_position = (correct_slot % 3) + 1 then wrong_a::text
        else wrong_b::text
      end;
      insert into public.question_options (question_id, label, is_correct, sort_order)
      values (question_id, option_label, option_position = correct_slot, option_position);
    end loop;
  end loop;

  insert into public.quiz_attempts (child_id, activity_id, question_ids, question_category)
  values (p_child, p_activity, ids, p_category)
  returning id into new_id;
  return new_id;
end $$;

alter function public.start_attempt(uuid, uuid, text) rename to start_attempt_legacy;

create function public.start_attempt(p_child uuid, p_activity uuid, p_category text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  child_grade text;
  activity_slug text;
begin
  if not public.owns_child(p_child) then raise exception 'not allowed'; end if;
  if p_category not in ('counting', 'addition', 'subtraction') then raise exception 'invalid maths category'; end if;

  select grade into child_grade from public.child_profiles where id = p_child;
  select t.slug into activity_slug
    from public.activities a join public.topics t on t.id = a.topic_id
    where a.id = p_activity and a.is_published;
  if activity_slug is null then raise exception 'activity unavailable'; end if;

  if child_grade = 'Senior Infants' and p_category = 'counting' then
    raise exception 'counting is not available for Senior Infants';
  end if;
  if activity_slug = 'senior-infants-number-practice' then
    return public.start_senior_infants_attempt(p_child, p_activity, p_category);
  end if;
  return public.start_attempt_legacy(p_child, p_activity, p_category);
end $$;

revoke execute on function public.start_senior_infants_attempt(uuid, uuid, text) from public, anon, authenticated;
revoke execute on function public.start_attempt_legacy(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.start_attempt(uuid, uuid, text) to authenticated;
