-- Sixth Class gets a longer 30-question set. Keep other class levels at 10.
do $$
declare
  function_definition text;
  old_loop text := 'for qnum in 1..10 loop';
  new_loop text := 'for qnum in 1..(case when grade_number = 6 then 30 else 10 end) loop';
begin
  select pg_get_functiondef('public.start_class_maths_attempt(uuid,uuid,text)'::regprocedure)
    into function_definition;
  if position(old_loop in function_definition) = 0 then
    raise exception 'Could not locate the class maths question loop';
  end if;
  execute replace(function_definition, old_loop, new_loop);
end $$;

create function public.begin_timed_sixth_class_attempt(p_attempt uuid)
returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  attempt_row public.quiz_attempts;
  child_grade text;
  started timestamptz;
begin
  select * into attempt_row from public.quiz_attempts where id = p_attempt for update;
  if attempt_row.id is null or not public.owns_child(attempt_row.child_id) then
    raise exception 'not allowed';
  end if;
  select grade into child_grade from public.child_profiles where id = attempt_row.child_id;
  if child_grade <> '6th Class'
    or cardinality(attempt_row.question_ids) <> 30
    or not exists (
      select 1 from public.activities a join public.topics t on t.id = a.topic_id
      where a.id = attempt_row.activity_id and t.slug = 'class-maths-practice'
    ) then
    raise exception 'This is not a Sixth Class timed maths attempt';
  end if;
  if attempt_row.completed_at is not null or attempt_row.score is not null
    or exists (select 1 from public.student_answers where attempt_id = p_attempt) then
    raise exception 'attempt already started or completed';
  end if;

  update public.quiz_attempts set started_at = clock_timestamp()
    where id = p_attempt returning started_at into started;
  return started;
end $$;

create function public.finish_timed_sixth_class_attempt(p_attempt uuid, p_answers jsonb)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  attempt_row public.quiz_attempts;
  child_grade text;
  submitted_count int;
  distinct_count int;
  question_to_answer uuid;
  selected_option uuid;
  answer_json jsonb;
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
    selected_option := (answer_json->>'option_id')::uuid;
    if selected_option is null or not exists (
      select 1 from public.question_options
      where id = selected_option and question_id = question_to_answer
    ) then
      raise exception 'an answer is invalid';
    end if;
    perform public.submit_answer(p_attempt, question_to_answer, selected_option, null);
  end loop;

  select jsonb_build_object('score', score, 'total', cardinality(question_ids), 'completed_at', completed_at)
    into answer_json from public.quiz_attempts where id = p_attempt;
  return answer_json;
end $$;

revoke execute on function public.begin_timed_sixth_class_attempt(uuid) from public, anon, authenticated;
revoke execute on function public.finish_timed_sixth_class_attempt(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.begin_timed_sixth_class_attempt(uuid) to authenticated;
grant execute on function public.finish_timed_sixth_class_attempt(uuid, jsonb) to authenticated;
