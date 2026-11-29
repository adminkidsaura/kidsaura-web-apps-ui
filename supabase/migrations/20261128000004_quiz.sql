create function start_attempt(p_child uuid, p_activity uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare ids uuid[]; new_id uuid;
begin
  if not public.owns_child(p_child) then raise exception 'not allowed'; end if;
  select array_agg(q.id order by q.sort_order, q.id) into ids
    from public.questions q join public.activities a on a.id = q.activity_id
    where a.id = p_activity and a.is_published and q.is_current;
  if ids is null then raise exception 'activity unavailable'; end if;
  insert into public.quiz_attempts (child_id, activity_id, question_ids)
    values (p_child, p_activity, ids) returning id into new_id;
  return new_id;
end $$;

-- Questions for one attempt, without the answers.
create function get_attempt_questions(p_attempt uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_agg(jsonb_build_object(
      'id', q.id, 'type', q.type, 'prompt', q.prompt,
      'options', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'label', o.label) order by o.sort_order)
                   from public.question_options o where o.question_id = q.id), '[]'::jsonb),
      'answered', exists (select 1 from public.student_answers s
                   where s.attempt_id = a.id and s.question_id = q.id)
    ) order by u.n)
  from public.quiz_attempts a
  cross join lateral unnest(a.question_ids) with ordinality u(qid, n)
  join public.questions q on q.id = u.qid
  where a.id = p_attempt and public.owns_child(a.child_id)
$$;

create function submit_answer(p_attempt uuid, p_question uuid,
  p_option uuid default null, p_number numeric default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  a public.quiz_attempts; q public.questions;
  ok boolean; done int; right_count int; total int;
begin
  -- Lock the attempt so two clicks cannot score twice.
  select * into a from public.quiz_attempts where id = p_attempt for update;
  if a.id is null or not public.owns_child(a.child_id) then raise exception 'not allowed'; end if;
  if a.completed_at is not null then raise exception 'attempt finished'; end if;
  if not p_question = any(a.question_ids) then raise exception 'wrong question'; end if;
  select * into q from public.questions where id = p_question;

  if q.type = 'number' then
    if p_number is null then raise exception 'answer required'; end if;
    ok := p_number = q.numeric_answer;
  else
    select is_correct into ok from public.question_options
      where id = p_option and question_id = q.id;
    if ok is null then raise exception 'answer required'; end if;
  end if;

  -- A second answer to the same question fails on the unique constraint.
  insert into public.student_answers (attempt_id, question_id, option_id, number_answer, is_correct)
  values (a.id, q.id,
    case when q.type <> 'number' then p_option end,
    case when q.type = 'number' then p_number end, ok);

  insert into public.learning_progress (child_id, objective_id, answered, correct)
  values (a.child_id, q.objective_id, 1, ok::int)
  on conflict (child_id, objective_id) do update set
    answered = learning_progress.answered + 1,
    correct = learning_progress.correct + excluded.correct,
    updated_at = now();

  -- One star per question, only the first time it is answered correctly.
  if ok then
    insert into public.star_transactions (child_id, amount, source_key)
    values (a.child_id, 1, 'question:' || q.question_key)
    on conflict do nothing;
  end if;

  total := cardinality(a.question_ids);
  select count(*), count(*) filter (where is_correct) into done, right_count
    from public.student_answers where attempt_id = a.id;

  if done = total then
    update public.quiz_attempts set score = right_count, completed_at = now() where id = a.id;
    insert into public.child_rewards (child_id, reward_id)
    select a.child_id, r.id from public.rewards r
    where r.kind = 'badge' and r.min_stars <=
      (select coalesce(sum(amount), 0) from public.star_transactions where child_id = a.child_id)
    on conflict do nothing;
  end if;

  return jsonb_build_object(
    'correct', ok, 'explanation', q.explanation, 'finished', done = total,
    'correct_answer', case when q.type = 'number' then q.numeric_answer::text
      else (select label from public.question_options where question_id = q.id and is_correct limit 1) end);
end $$;

revoke execute on function start_attempt(uuid, uuid), get_attempt_questions(uuid),
  submit_answer(uuid, uuid, uuid, numeric), is_admin(), owns_child(uuid) from public, anon;
grant execute on function start_attempt(uuid, uuid), get_attempt_questions(uuid),
  submit_answer(uuid, uuid, uuid, numeric), is_admin(), owns_child(uuid) to authenticated;
