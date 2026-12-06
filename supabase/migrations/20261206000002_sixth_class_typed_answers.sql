create function public.start_class_maths_attempt_typed(p_child uuid, p_activity uuid, p_category text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  child_grade text;
  attempt_id uuid;
  question_ids uuid[];
begin
  if not public.owns_child(p_child) then raise exception 'not allowed'; end if;
  select grade into child_grade from public.child_profiles where id = p_child;
  attempt_id := public.start_class_maths_attempt(p_child, p_activity, p_category);

  if child_grade = '6th Class' then
    select a.question_ids into question_ids from public.quiz_attempts a where a.id = attempt_id;
    update public.questions q
      set type = 'number', numeric_answer = (
        select o.label::numeric from public.question_options o
        where o.question_id = q.id and o.is_correct
      )
      where q.id = any(question_ids);
    delete from public.question_options where question_id = any(question_ids);
  end if;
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
    return public.start_class_maths_attempt_typed(p_child, p_activity, p_category);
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

create or replace function public.finish_timed_sixth_class_attempt(p_attempt uuid, p_answers jsonb)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  attempt_row public.quiz_attempts;
  child_grade text;
  submitted_count int;
  distinct_count int;
  question_to_answer uuid;
  numeric_value numeric;
  answer_json jsonb;
  answer_text text;
begin
  select * into attempt_row from public.quiz_attempts where id = p_attempt for update;
  if attempt_row.id is null or not public.owns_child(attempt_row.child_id) then
    raise exception 'not allowed';
  end if;
  select grade into child_grade from public.child_profiles where id = attempt_row.child_id;
  if child_grade <> '6th Class' or cardinality(attempt_row.question_ids) <> 30 then
    raise exception 'This is not a Sixth Class timed maths attempt';
  end if;
  if attempt_row.completed_at is not null or attempt_row.score is not null then
    raise exception 'attempt finished';
  end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'array' then
    raise exception 'all 30 answers are required';
  end if;
  select count(*), count(distinct value->>'question_id')
    into submitted_count, distinct_count
    from jsonb_array_elements(p_answers) as submitted(value);
  if submitted_count <> 30 or distinct_count <> 30 then
    raise exception 'all 30 answers are required';
  end if;

  for question_to_answer in select unnest(attempt_row.question_ids) loop
    select submitted.value into answer_json
      from jsonb_array_elements(p_answers) as submitted(value)
      where submitted.value->>'question_id' = question_to_answer::text;
    if answer_json is null then raise exception 'a question is unanswered'; end if;
    answer_text := replace(trim(answer_json->>'answer'), ',', '');
    if answer_text is null or answer_text !~ '^-?[0-9]+(\.[0-9]+)?$' then
      raise exception 'answers must be numbers';
    end if;
    numeric_value := answer_text::numeric;
    if not exists (select 1 from public.questions where id = question_to_answer and type = 'number') then
      raise exception 'unexpected question type';
    end if;
    perform public.submit_answer(p_attempt, question_to_answer, null, numeric_value);
  end loop;

  select jsonb_build_object('score', score, 'total', cardinality(question_ids), 'completed_at', completed_at)
    into answer_json from public.quiz_attempts where id = p_attempt;
  return answer_json;
end $$;

revoke execute on function public.start_class_maths_attempt_typed(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.start_attempt(uuid, uuid, text) to authenticated;
