alter table public.quiz_attempts
  drop constraint if exists quiz_attempts_question_category_check;

alter table public.quiz_attempts
  add constraint quiz_attempts_question_category_check
  check (question_category is null or question_category in (
    'counting', 'addition', 'subtraction', 'comparison', 'shapes',
    'multiplication', 'division', 'rounding', 'place-value', 'squares', 'area-perimeter'
  ));

do $$
declare
  function_definition text;
  old_answer_type text := '  answer_number int;';
  new_answer_type text := '  answer_number numeric;';
  old_category_check text := 'if p_category not in (''addition'', ''subtraction'', ''multiplication'', ''division'', ''rounding'', ''place-value'', ''squares'')';
  new_category_check text := 'if p_category not in (''addition'', ''subtraction'', ''multiplication'', ''division'', ''rounding'', ''place-value'', ''squares'', ''area-perimeter'')';
  old_grade_check text := 'or (p_category in (''division'', ''rounding'', ''place-value'') and grade_number < 4)';
  new_grade_check text := 'or (p_category in (''division'', ''rounding'', ''place-value'', ''area-perimeter'') and grade_number < 4)';
  old_geometry_branch text := $old$      else
        first_number := 1 + floor(random() * 9)::int;
        digit_position := floor(random() * 4)::int;$old$;
  new_geometry_branch text := $new$      elsif p_category = 'area-perimeter' then
        digit_position := 1 + floor(random() * 4)::int;
        digit_value := 1 + floor(random() * 2)::int;
        if digit_position = 1 then
          if digit_value = 1 then
            first_number := (1 + floor(random() * 10)::int) * 2;
            second_number := 2 + floor(random() * 19)::int;
            answer_number := (first_number * second_number / 2)::numeric;
            prompt_text := format('Area of a triangle: base %s cm, height %s cm = ?', first_number, second_number);
            explanation_text := format('Triangle area is base times height divided by 2: %s × %s ÷ 2 = %s cm².', first_number, second_number, answer_number);
          else
            first_number := 2 + floor(random() * 19)::int;
            answer_number := first_number * 3;
            prompt_text := format('Perimeter of an equilateral triangle with side %s cm = ?', first_number);
            explanation_text := format('An equilateral triangle has 3 equal sides: 3 × %s = %s cm.', first_number, answer_number);
          end if;
        elsif digit_position = 2 then
          first_number := 2 + floor(random() * 19)::int;
          if digit_value = 1 then
            answer_number := first_number * first_number;
            prompt_text := format('Area of a square with side %s cm = ?', first_number);
            explanation_text := format('Square area is side times side: %s × %s = %s cm².', first_number, first_number, answer_number);
          else
            answer_number := first_number * 4;
            prompt_text := format('Perimeter of a square with side %s cm = ?', first_number);
            explanation_text := format('A square has 4 equal sides: 4 × %s = %s cm.', first_number, answer_number);
          end if;
        elsif digit_position = 3 then
          first_number := 3 + floor(random() * 18)::int;
          second_number := 2 + floor(random() * (first_number - 2))::int;
          if digit_value = 1 then
            answer_number := first_number * second_number;
            prompt_text := format('Area of a rectangle: length %s cm, width %s cm = ?', first_number, second_number);
            explanation_text := format('Rectangle area is length times width: %s × %s = %s cm².', first_number, second_number, answer_number);
          else
            answer_number := 2 * (first_number + second_number);
            prompt_text := format('Perimeter of a rectangle: length %s cm, width %s cm = ?', first_number, second_number);
            explanation_text := format('Rectangle perimeter is 2 × (length + width): 2 × (%s + %s) = %s cm.', first_number, second_number, answer_number);
          end if;
        else
          first_number := 2 + floor(random() * 9)::int;
          if digit_value = 1 then
            answer_number := round(3.14::numeric * first_number * first_number, 2);
            prompt_text := format('Use π = 3.14. Area of a circle with radius %s cm = ?', first_number);
            explanation_text := format('Circle area is π × radius × radius: 3.14 × %s × %s = %s cm².', first_number, first_number, to_char(answer_number, 'FM999999990.00'));
          else
            answer_number := round(2 * 3.14::numeric * first_number, 2);
            prompt_text := format('Use π = 3.14. Circumference of a circle with radius %s cm = ?', first_number);
            explanation_text := format('A circle perimeter is its circumference: 2 × 3.14 × %s = %s cm.', first_number, to_char(answer_number, 'FM999999990.00'));
          end if;
        end if;
      else
        first_number := 1 + floor(random() * 9)::int;
        digit_position := floor(random() * 4)::int;$new$;
  old_option_start text := '      if p_category = ''place-value'' then';
  new_option_start text := $new$      if p_category = 'area-perimeter' and digit_position = 4 then
        correct_text := to_char(answer_number, 'FM999999990.00');
        wrong_text_a := to_char(answer_number - 6.28, 'FM999999990.00');
        wrong_text_b := to_char(answer_number + 6.28, 'FM999999990.00');
      elsif p_category = 'place-value' then$new$;
  old_allowed_categories text := '''counting'', ''addition'', ''subtraction'', ''comparison'', ''shapes'', ''multiplication'', ''division'', ''rounding'', ''place-value'', ''squares'')';
  new_allowed_categories text := '''counting'', ''addition'', ''subtraction'', ''comparison'', ''shapes'', ''multiplication'', ''division'', ''rounding'', ''place-value'', ''squares'', ''area-perimeter'')';
  old_advanced_categories text := '''multiplication'', ''division'', ''rounding'', ''place-value'', ''squares'')';
  new_advanced_categories text := '''multiplication'', ''division'', ''rounding'', ''place-value'', ''squares'', ''area-perimeter'')';
begin
  select pg_get_functiondef('public.start_class_maths_attempt(uuid,uuid,text)'::regprocedure)
    into function_definition;
  if position('area-perimeter' in function_definition) = 0 then
    if position(old_answer_type in function_definition) = 0
      or position(old_category_check in function_definition) = 0
      or position(old_grade_check in function_definition) = 0
      or position(old_geometry_branch in function_definition) = 0
      or position(old_option_start in function_definition) = 0 then
      raise exception 'Could not locate the class maths question generator sections';
    end if;
    function_definition := replace(function_definition, old_answer_type, new_answer_type);
    function_definition := replace(function_definition, old_category_check, new_category_check);
    function_definition := replace(function_definition, old_grade_check, new_grade_check);
    function_definition := replace(function_definition, old_geometry_branch, new_geometry_branch);
    function_definition := replace(function_definition, old_option_start, new_option_start);
    execute function_definition;
  end if;

  select pg_get_functiondef('public.start_attempt(uuid,uuid,text)'::regprocedure)
    into function_definition;
  if position('area-perimeter' in function_definition) = 0 then
    if position(old_allowed_categories in function_definition) = 0
      or position(old_advanced_categories in function_definition) = 0 then
      raise exception 'Could not locate maths category access checks';
    end if;
    function_definition := replace(function_definition, old_allowed_categories, new_allowed_categories);
    function_definition := replace(function_definition, old_advanced_categories, new_advanced_categories);
    execute function_definition;
  end if;
end $$;
