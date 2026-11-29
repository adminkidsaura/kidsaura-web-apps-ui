alter table public.quiz_attempts
  add column question_category text
  check (question_category in ('counting', 'addition', 'subtraction'));

create or replace function public.start_attempt(
  p_child uuid,
  p_activity uuid,
  p_category text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  ids uuid[] := array[]::uuid[];
  new_id uuid;
  question_id uuid;
  child_grade text;
  activity_slug text;
  objective_id uuid;
  question_number int;
  prop_index int;
  operation_kind int;
  first_number int;
  second_number int;
  answer_number int;
  wrong_a int;
  wrong_b int;
  correct_slot int;
  option_position int;
  option_label text;
  prop_names text[] := array['balloons','birds','crayons','ducks','planets','apples','frogs','stars','shells','boats'];
  prop_icons text[] := array['🎈','🐦','🖍️','🦆','🪐','🍎','🐸','⭐','🐚','⛵'];
  prompt_text text;
  explanation_text text;
  previous_prompts text[] := array[]::text[];
  generated_prompts text[] := array[]::text[];
begin
  if not public.owns_child(p_child) then raise exception 'not allowed'; end if;
  if p_category not in ('counting', 'addition', 'subtraction') then
    raise exception 'invalid maths category';
  end if;

  select grade into child_grade from public.child_profiles where id = p_child;
  select t.slug into activity_slug
    from public.activities a join public.topics t on t.id = a.topic_id
    where a.id = p_activity and a.is_published;
  if activity_slug is null then raise exception 'activity unavailable'; end if;
  if activity_slug = 'junior-infants-number-garden' and child_grade <> 'Junior Infants' then
    raise exception 'activity is only available to Junior Infants';
  end if;

  if activity_slug = 'junior-infants-number-garden' then
    select id into objective_id
      from public.learning_objectives where code = 'JI-NUMBER-SENSE-01';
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
        prop_index := 1 + floor(random() * array_length(prop_names, 1))::int;
        operation_kind := case p_category
          when 'counting' then 1
          when 'addition' then 2
          else 3
        end;

        if operation_kind = 1 then
          answer_number := 1 + floor(random() * 10)::int;
          prompt_text := format('How many %s can you see? %s', prop_names[prop_index], repeat(prop_icons[prop_index] || ' ', answer_number));
          explanation_text := format('Count each one, touching each as you say the number. You counted %s %s!', answer_number, prop_names[prop_index]);
        elsif operation_kind = 2 then
          first_number := 1 + floor(random() * 5)::int;
          second_number := 1 + floor(random() * (10 - first_number))::int;
          answer_number := first_number + second_number;
          prompt_text := format('There are %s %s. Then %s more join them. How many %s are there altogether?', first_number, prop_names[prop_index], second_number, prop_names[prop_index]);
          explanation_text := format('Start at %s and count on %s more. You land on %s!', first_number, second_number, answer_number);
        else
          first_number := 2 + floor(random() * 9)::int;
          second_number := 1 + floor(random() * (first_number - 1))::int;
          answer_number := first_number - second_number;
          prompt_text := format('There are %s %s. %s go away. How many are left?', first_number, prop_names[prop_index], second_number);
          explanation_text := format('Start with %s and take away %s. Count what is left: %s %s!', first_number, second_number, answer_number, prop_names[prop_index]);
        end if;

        exit when not (prompt_text = any(previous_prompts))
          and not (prompt_text = any(generated_prompts));
      end loop;
      generated_prompts := array_append(generated_prompts, prompt_text);

      wrong_a := case when answer_number = 1 then 2 else answer_number - 1 end;
      wrong_b := case when answer_number <= 8 then answer_number + 2 else answer_number - 2 end;

      insert into public.questions (activity_id, objective_id, type, prompt, numeric_answer, explanation, sort_order, daily_set)
      values (p_activity, objective_id, 'multiple_choice', prompt_text, null, explanation_text, question_number, ((current_date - date '2026-01-01') % 3 + 1))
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
  else
    select array_agg(q.id order by q.sort_order, q.id) into ids
      from public.questions q
      where q.activity_id = p_activity and q.is_current;
  end if;

  if ids is null or cardinality(ids) = 0 then raise exception 'activity unavailable'; end if;
  insert into public.quiz_attempts (child_id, activity_id, question_ids, question_category)
    values (p_child, p_activity, ids, p_category) returning id into new_id;
  return new_id;
end $$;

revoke execute on function public.start_attempt(uuid, uuid, text) from public, anon;
grant execute on function public.start_attempt(uuid, uuid, text) to authenticated;
