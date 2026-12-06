alter table public.quiz_attempts
  drop constraint if exists quiz_attempts_question_category_check;

alter table public.quiz_attempts
  add constraint quiz_attempts_question_category_check
  check (question_category is null or question_category in (
    'counting', 'addition', 'subtraction', 'comparison', 'shapes',
    'multiplication', 'division', 'rounding', 'place-value', 'squares',
    'area-perimeter', 'mixed-test'
  ));

create function public.start_class_mixed_maths_test(p_child uuid, p_activity uuid)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  child_grade text;
  category_names text[];
  category_name text;
  temporary_attempt uuid;
  generated_ids uuid[];
  candidate_ids uuid[] := array[]::uuid[];
  selected_ids uuid[];
  final_attempt uuid;
begin
  if not public.owns_child(p_child) then raise exception 'not allowed'; end if;
  select grade into child_grade from public.child_profiles where id = p_child;
  if child_grade not in ('4th Class', '5th Class', '6th Class') then
    raise exception 'Take Test is only available to 4th, 5th, and 6th Class';
  end if;
  if not exists (
    select 1 from public.activities a join public.topics t on t.id = a.topic_id
    where a.id = p_activity and a.is_published and t.slug = 'class-maths-practice'
  ) then raise exception 'activity unavailable'; end if;

  category_names := case when child_grade = '6th Class' then
    array['addition', 'subtraction', 'multiplication', 'division', 'rounding', 'place-value', 'area-perimeter', 'squares']
    else array['addition', 'subtraction', 'multiplication', 'division', 'rounding', 'place-value', 'area-perimeter']
  end;

  foreach category_name in array category_names loop
    temporary_attempt := public.start_class_maths_attempt_typed(p_child, p_activity, category_name);
    select question_ids into generated_ids from public.quiz_attempts where id = temporary_attempt;
    candidate_ids := candidate_ids || generated_ids;
    delete from public.quiz_attempts where id = temporary_attempt;
  end loop;

  select array_agg(question_id order by random_order) into selected_ids
  from (
    select question_id, random() as random_order
    from unnest(candidate_ids) as candidates(question_id)
    order by random_order
    limit 30
  ) shuffled;

  if cardinality(selected_ids) <> 30 then raise exception 'Could not build a 30-question test'; end if;
  delete from public.questions
    where id = any(candidate_ids) and not (id = any(selected_ids));

  insert into public.quiz_attempts (child_id, activity_id, question_ids, question_category)
  values (p_child, p_activity, selected_ids, 'mixed-test')
  returning id into final_attempt;
  return final_attempt;
end $$;

revoke execute on function public.start_class_mixed_maths_test(uuid, uuid) from public, anon, authenticated;

do $$
declare
  function_definition text;
  old_allowed_categories text := $old$'counting', 'addition', 'subtraction', 'comparison', 'shapes', 'multiplication', 'division', 'rounding', 'place-value', 'squares', 'area-perimeter'$old$;
  new_allowed_categories text := $new$'counting', 'addition', 'subtraction', 'comparison', 'shapes', 'multiplication', 'division', 'rounding', 'place-value', 'squares', 'area-perimeter', 'mixed-test'$new$;
  old_class_categories text := $old$'multiplication', 'division', 'rounding', 'place-value', 'squares', 'area-perimeter'$old$;
  new_class_categories text := $new$'multiplication', 'division', 'rounding', 'place-value', 'squares', 'area-perimeter', 'mixed-test'$new$;
  old_class_branch text := $old$  if activity_slug = 'class-maths-practice' then
    return public.start_class_maths_attempt_typed(p_child, p_activity, p_category);
  end if;$old$;
  new_class_branch text := $new$  if activity_slug = 'class-maths-practice' then
    if p_category = 'mixed-test' then
      return public.start_class_mixed_maths_test(p_child, p_activity);
    end if;
    return public.start_class_maths_attempt_typed(p_child, p_activity, p_category);
  end if;$new$;
begin
  select pg_get_functiondef('public.start_attempt(uuid,uuid,text)'::regprocedure)
    into function_definition;
  if position('mixed-test' in function_definition) = 0 then
    if position(old_allowed_categories in function_definition) = 0
      or position(old_class_categories in function_definition) = 0
      or position(old_class_branch in function_definition) = 0 then
      raise exception 'Could not locate maths attempt category routing';
    end if;
    function_definition := replace(function_definition, old_allowed_categories, new_allowed_categories);
    function_definition := replace(function_definition, old_class_categories, new_class_categories);
    function_definition := replace(function_definition, old_class_branch, new_class_branch);
    execute function_definition;
  end if;
end $$;

grant execute on function public.start_attempt(uuid, uuid, text) to authenticated;
