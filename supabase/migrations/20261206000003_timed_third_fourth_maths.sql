-- Timed sets: 3rd and 4th Class get 20 questions; 6th Class keeps 30.
do $$
declare
  function_definition text;
  old_loop text := 'for qnum in 1..(case when grade_number = 6 then 30 else 10 end) loop';
  new_loop text := 'for qnum in 1..(case when grade_number = 6 then 30 when grade_number in (3, 4) then 20 else 10 end) loop';
begin
  select pg_get_functiondef('public.start_class_maths_attempt(uuid,uuid,text)'::regprocedure)
    into function_definition;
  if position(new_loop in function_definition) = 0 then
    if position(old_loop in function_definition) = 0 then
      raise exception 'Could not locate the class maths question loop';
    end if;
    execute replace(function_definition, old_loop, new_loop);
  end if;
end $$;

create or replace function public.start_class_maths_attempt_typed(p_child uuid, p_activity uuid, p_category text)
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

  if child_grade in ('3rd Class', '4th Class', '6th Class') then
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

create function public.begin_timed_class_maths_attempt(p_attempt uuid)
returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  attempt_row public.quiz_attempts;
  child_grade text;
  expected_count int;
  started timestamptz;
begin
  select * into attempt_row from public.quiz_attempts where id = p_attempt for update;
  if attempt_row.id is null or not public.owns_child(attempt_row.child_id) then
    raise exception 'not allowed';
  end if;
  select grade into child_grade from public.child_profiles where id = attempt_row.child_id;
  expected_count := case child_grade when '3rd Class' then 20 when '4th Class' then 20 when '6th Class' then 30 else 0 end;
  if expected_count = 0 or cardinality(attempt_row.question_ids) <> expected_count
    or not exists (
      select 1 from public.activities a join public.topics t on t.id = a.topic_id
      where a.id = attempt_row.activity_id and t.slug = 'class-maths-practice'
    )
    or exists (
      select 1 from unnest(attempt_row.question_ids) as question_ids(question_id)
      join public.questions q on q.id = question_ids.question_id where q.type <> 'number'
    ) then
    raise exception 'This is not a timed class maths attempt';
  end if;
  if attempt_row.completed_at is not null or attempt_row.score is not null
    or exists (select 1 from public.student_answers where attempt_id = p_attempt) then
    raise exception 'attempt already started or completed';
  end if;

  update public.quiz_attempts set started_at = clock_timestamp()
    where id = p_attempt returning started_at into started;
  return started;
end $$;

create function public.finish_timed_class_maths_attempt(p_attempt uuid, p_answers jsonb)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  attempt_row public.quiz_attempts;
  child_grade text;
  expected_count int;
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
  expected_count := case child_grade when '3rd Class' then 20 when '4th Class' then 20 when '6th Class' then 30 else 0 end;
  if expected_count = 0 or cardinality(attempt_row.question_ids) <> expected_count then
    raise exception 'This is not a timed class maths attempt';
  end if;
  if attempt_row.completed_at is not null or attempt_row.score is not null then
    raise exception 'attempt finished';
  end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'array' then
    raise exception 'all answers are required';
  end if;
  select count(*), count(distinct value->>'question_id')
    into submitted_count, distinct_count
    from jsonb_array_elements(p_answers) as submitted(value);
  if submitted_count <> expected_count or distinct_count <> expected_count then
    raise exception 'all answers are required';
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

revoke execute on function public.begin_timed_class_maths_attempt(uuid) from public, anon, authenticated;
revoke execute on function public.finish_timed_class_maths_attempt(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.begin_timed_class_maths_attempt(uuid) to authenticated;
grant execute on function public.finish_timed_class_maths_attempt(uuid, jsonb) to authenticated;
