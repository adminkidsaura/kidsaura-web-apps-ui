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
    'explanation', q.explanation,
    'was_correct', s.is_correct
  ) order by u.n), '[]'::jsonb)
  from public.quiz_attempts a
  cross join lateral unnest(a.question_ids) with ordinality u(qid, n)
  join public.questions q on q.id = u.qid
  join public.student_answers s on s.attempt_id = a.id and s.question_id = q.id
  where a.id = p_attempt and a.completed_at is not null
    and public.owns_child(a.child_id)
$$;

revoke execute on function public.get_attempt_review(uuid) from public, anon;
grant execute on function public.get_attempt_review(uuid) to authenticated;