alter table public.quiz_attempts
  drop constraint if exists quiz_attempts_question_category_check;
alter table public.quiz_attempts
  add constraint quiz_attempts_question_category_check
  check (question_category is null or question_category in ('counting', 'addition', 'subtraction', 'comparison', 'shapes'));

do $$
declare
  maths_subject uuid;
  concepts_topic uuid;
begin
  select id into maths_subject from public.subjects where slug = 'maths';
  if maths_subject is null then raise exception 'Maths subject is missing'; end if;

  insert into public.topics (subject_id, slug, name, is_published)
  values (maths_subject, 'infants-number-exploration', 'Number and Shape Explorer', true)
  on conflict (subject_id, slug) do update set name = excluded.name, is_published = true
  returning id into concepts_topic;

  insert into public.learning_objectives (topic_id, code, description)
  values
    (concepts_topic, 'INFANT-COMPARE-01', 'Compare and order numbers, find one or two more or less, and use comparison signs'),
    (concepts_topic, 'INFANT-SHAPES-01', 'Identify 2D shapes, count sides and corners, match shapes to objects, and recognise patterns')
  on conflict (code) do update set topic_id = excluded.topic_id, description = excluded.description;

  if not exists (
    select 1 from public.activities
    where topic_id = concepts_topic and title = 'Number and Shape Explorer: Junior and Senior Infants'
  ) then
    insert into public.activities (topic_id, title, difficulty, is_published)
    values (concepts_topic, 'Number and Shape Explorer: Junior and Senior Infants', 'foundation', true);
  end if;
end $$;

create function public.start_infants_concept_attempt(p_child uuid, p_activity uuid, p_category text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  ids uuid[] := array[]::uuid[];
  new_id uuid;
  objective_id uuid;
  question_id uuid;
  question_number int;
  concept_kind int;
  max_number int;
  first_number int;
  second_number int;
  third_number int;
  answer_text text;
  correct_slot int;
  option_position int;
  option_label text;
  prompt_text text;
  explanation_text text;
  choices text[];
  shape_names text[] := array['circle', 'square', 'triangle', 'rectangle'];
  shape_icons text[] := array['🔵', '🟦', '🔺', '▭'];
  object_names text[] := array['clock face', 'book cover', 'sandwich slice', 'floor tile'];
  object_shapes int[] := array[1, 4, 3, 2];
  shape_index int;
  object_index int;
  next_shape int;
  other_shape int;
  ordered_numbers int[];
begin
  if not public.owns_child(p_child) then raise exception 'not allowed'; end if;
  if p_category not in ('comparison', 'shapes') then raise exception 'invalid infants maths category'; end if;
  if not exists (
    select 1 from public.child_profiles
    where id = p_child and grade in ('Junior Infants', 'Senior Infants')
  ) then raise exception 'activity is only available to Junior and Senior Infants'; end if;
  if not exists (
    select 1 from public.activities a join public.topics t on t.id = a.topic_id
    where a.id = p_activity and a.is_published and t.slug = 'infants-number-exploration'
  ) then raise exception 'activity unavailable'; end if;

  select id into objective_id
    from public.learning_objectives
    where code = case p_category when 'comparison' then 'INFANT-COMPARE-01' else 'INFANT-SHAPES-01' end;
  if objective_id is null then raise exception 'activity unavailable'; end if;

  select case when grade = 'Junior Infants' then 20 else 100 end into max_number
    from public.child_profiles where id = p_child;

  for question_number in 1..10 loop
    concept_kind := question_number;
    if p_category = 'comparison' then
      case concept_kind
        when 1 then
          first_number := floor(random() * (max_number + 1))::int;
          loop
            second_number := floor(random() * (max_number + 1))::int;
            exit when second_number <> first_number;
          end loop;
          answer_text := greatest(first_number, second_number)::text;
          prompt_text := format('Which number is bigger: %s or %s?', first_number, second_number);
          choices := array[answer_text, least(first_number, second_number)::text, 'They are equal'];
          explanation_text := format('%s is bigger than %s.', answer_text, least(first_number, second_number));
        when 2 then
          first_number := floor(random() * (max_number + 1))::int;
          loop
            second_number := floor(random() * (max_number + 1))::int;
            exit when second_number <> first_number;
          end loop;
          answer_text := least(first_number, second_number)::text;
          prompt_text := format('Which number is smaller: %s or %s?', first_number, second_number);
          choices := array[answer_text, greatest(first_number, second_number)::text, 'They are equal'];
          explanation_text := format('%s is smaller than %s.', answer_text, greatest(first_number, second_number));
        when 3 then
          first_number := floor(random() * max_number)::int;
          answer_text := (first_number + 1)::text;
          prompt_text := format('What is one more than %s?', first_number);
          choices := array[answer_text, first_number::text, (first_number + 2)::text];
          explanation_text := format('One more than %s is %s.', first_number, answer_text);
        when 4 then
          first_number := 1 + floor(random() * max_number)::int;
          answer_text := (first_number - 1)::text;
          prompt_text := format('What is one less than %s?', first_number);
          choices := array[answer_text, first_number::text, (first_number + 1)::text];
          explanation_text := format('One less than %s is %s.', first_number, answer_text);
        when 5 then
          first_number := floor(random() * (max_number - 1))::int;
          answer_text := (first_number + 2)::text;
          prompt_text := format('What is two more than %s?', first_number);
          choices := array[answer_text, (first_number + 1)::text, first_number::text];
          explanation_text := format('Two more than %s is %s.', first_number, answer_text);
        when 6 then
          first_number := 2 + floor(random() * (max_number - 1))::int;
          answer_text := (first_number - 2)::text;
          prompt_text := format('What is two less than %s?', first_number);
          choices := array[answer_text, (first_number - 1)::text, first_number::text];
          explanation_text := format('Two less than %s is %s.', first_number, answer_text);
        when 7 then
          first_number := 1 + floor(random() * max_number)::int;
          second_number := floor(random() * first_number)::int;
          prompt_text := format('Choose the sign: %s __ %s', first_number, second_number);
          answer_text := '>';
          choices := array['>', '<', '='];
          explanation_text := format('%s is greater than %s, so use >.', first_number, second_number);
        when 8 then
          first_number := floor(random() * max_number)::int;
          second_number := first_number + 1 + floor(random() * (max_number - first_number))::int;
          prompt_text := format('Choose the sign: %s __ %s', first_number, second_number);
          answer_text := '<';
          choices := array['<', '>', '='];
          explanation_text := format('%s is less than %s, so use <.', first_number, second_number);
        when 9 then
          first_number := floor(random() * (max_number + 1))::int;
          prompt_text := format('Choose the sign: %s __ %s', first_number, first_number);
          answer_text := '=';
          choices := array['=', '>', '<'];
          explanation_text := format('Both numbers are %s, so use =.', first_number);
        else
          first_number := floor(random() * (max_number + 1))::int;
          loop
            second_number := floor(random() * (max_number + 1))::int;
            exit when second_number <> first_number;
          end loop;
          loop
            third_number := floor(random() * (max_number + 1))::int;
            exit when third_number <> first_number and third_number <> second_number;
          end loop;
          select array_agg(n order by n) into ordered_numbers
            from unnest(array[first_number, second_number, third_number]) as numbers(n);
          answer_text := format('%s, %s, %s', ordered_numbers[1], ordered_numbers[2], ordered_numbers[3]);
          prompt_text := format('Order these numbers from smallest to biggest: %s, %s, %s', first_number, second_number, third_number);
          choices := array[
            answer_text,
            format('%s, %s, %s', ordered_numbers[3], ordered_numbers[2], ordered_numbers[1]),
            format('%s, %s, %s', ordered_numbers[2], ordered_numbers[1], ordered_numbers[3])
          ];
          explanation_text := format('From smallest to biggest: %s.', answer_text);
      end case;
    else
      case concept_kind
        when 1, 7 then
          shape_index := 1 + floor(random() * 4)::int;
          answer_text := shape_names[shape_index];
          prompt_text := format('What 2D shape is this? %s', shape_icons[shape_index]);
          choices := array[answer_text, shape_names[(shape_index % 4) + 1], shape_names[((shape_index + 1) % 4) + 1]];
          explanation_text := format('This is a %s.', answer_text);
        when 2, 9 then
          shape_index := 1 + floor(random() * 4)::int;
          answer_text := case shape_index when 1 then '0' when 3 then '3' else '4' end;
          prompt_text := format('How many straight sides does a %s have?', shape_names[shape_index]);
          choices := case answer_text when '0' then array['0', '3', '4'] when '3' then array['3', '0', '4'] else array['4', '0', '3'] end;
          explanation_text := format('A %s has %s straight sides.', shape_names[shape_index], answer_text);
        when 3, 10 then
          shape_index := 1 + floor(random() * 4)::int;
          answer_text := case shape_index when 1 then '0' when 3 then '3' else '4' end;
          prompt_text := format('How many corners does a %s have?', shape_names[shape_index]);
          choices := case answer_text when '0' then array['0', '3', '4'] when '3' then array['3', '0', '4'] else array['4', '0', '3'] end;
          explanation_text := format('A %s has %s corners.', shape_names[shape_index], answer_text);
        when 4, 8 then
          object_index := 1 + floor(random() * 4)::int;
          shape_index := object_shapes[object_index];
          answer_text := shape_names[shape_index];
          prompt_text := format('A %s is most like which 2D shape?', object_names[object_index]);
          choices := array[answer_text, shape_names[(shape_index % 4) + 1], shape_names[((shape_index + 1) % 4) + 1]];
          explanation_text := format('A %s is most like a %s.', object_names[object_index], answer_text);
        else
          shape_index := 1 + floor(random() * 4)::int;
          next_shape := (shape_index % 4) + 1;
          other_shape := (next_shape % 4) + 1;
          answer_text := shape_names[next_shape];
          prompt_text := format('What shape comes next? %s %s %s %s %s ?', shape_icons[shape_index], shape_icons[next_shape], shape_icons[shape_index], shape_icons[next_shape], shape_icons[shape_index]);
          choices := array[answer_text, shape_names[other_shape], shape_names[shape_index]];
          explanation_text := format('The pattern alternates, so the next shape is a %s.', answer_text);
      end case;
    end if;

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
        when option_position = correct_slot then choices[1]
        when option_position = (correct_slot % 3) + 1 then choices[2]
        else choices[3]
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

create or replace function public.start_attempt(p_child uuid, p_activity uuid, p_category text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  child_grade text;
  activity_slug text;
begin
  if not public.owns_child(p_child) then raise exception 'not allowed'; end if;
  if p_category not in ('counting', 'addition', 'subtraction', 'comparison', 'shapes') then
    raise exception 'invalid maths category';
  end if;

  select grade into child_grade from public.child_profiles where id = p_child;
  select t.slug into activity_slug
    from public.activities a join public.topics t on t.id = a.topic_id
    where a.id = p_activity and a.is_published;
  if activity_slug is null then raise exception 'activity unavailable'; end if;

  if p_category in ('comparison', 'shapes') then
    if child_grade not in ('Junior Infants', 'Senior Infants')
      or activity_slug <> 'infants-number-exploration' then
      raise exception 'activity is only available to Junior and Senior Infants';
    end if;
    return public.start_infants_concept_attempt(p_child, p_activity, p_category);
  end if;

  if child_grade = 'Senior Infants' and p_category = 'counting' then
    raise exception 'counting is not available for Senior Infants';
  end if;
  if activity_slug = 'senior-infants-number-practice' then
    return public.start_senior_infants_attempt(p_child, p_activity, p_category);
  end if;
  return public.start_attempt_legacy(p_child, p_activity, p_category);
end $$;

revoke execute on function public.start_infants_concept_attempt(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.start_attempt(uuid, uuid, text) to authenticated;
