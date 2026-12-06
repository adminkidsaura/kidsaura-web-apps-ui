-- Fourth and Fifth Class use 30-question timed sets; Third Class stays at 20.
do $$
declare
  function_definition text;
  old_loop text := 'for qnum in 1..(case when grade_number = 6 then 30 when grade_number in (3, 4) then 20 else 10 end) loop';
  new_loop text := 'for qnum in 1..(case when grade_number in (4, 5, 6) then 30 when grade_number = 3 then 20 else 10 end) loop';
  old_conversion text := 'if child_grade in (''1st Class'', ''2nd Class'', ''3rd Class'', ''4th Class'', ''6th Class'') then';
  new_conversion text := 'if child_grade in (''1st Class'', ''2nd Class'', ''3rd Class'', ''4th Class'', ''5th Class'', ''6th Class'') then';
  old_count text := 'expected_count := case child_grade when ''1st Class'' then 10 when ''2nd Class'' then 10 when ''3rd Class'' then 20 when ''4th Class'' then 20 when ''6th Class'' then 30 else 0 end;';
  new_count text := 'expected_count := case child_grade when ''1st Class'' then 10 when ''2nd Class'' then 10 when ''3rd Class'' then 20 when ''4th Class'' then 30 when ''5th Class'' then 30 when ''6th Class'' then 30 else 0 end;';
begin
  select pg_get_functiondef('public.start_class_maths_attempt(uuid,uuid,text)'::regprocedure)
    into function_definition;
  if position(new_loop in function_definition) = 0 then
    if position(old_loop in function_definition) = 0 then
      raise exception 'Could not locate the class maths question loop';
    end if;
    execute replace(function_definition, old_loop, new_loop);
  end if;

  select pg_get_functiondef('public.start_class_maths_attempt_typed(uuid,uuid,text)'::regprocedure)
    into function_definition;
  if position(new_conversion in function_definition) = 0 then
    if position(old_conversion in function_definition) = 0 then
      raise exception 'Could not locate typed-answer class selection';
    end if;
    execute replace(function_definition, old_conversion, new_conversion);
  end if;

  select pg_get_functiondef('public.begin_timed_class_maths_attempt(uuid)'::regprocedure)
    into function_definition;
  if position(new_count in function_definition) = 0 then
    if position(old_count in function_definition) = 0 then
      raise exception 'Could not locate timed quiz length check';
    end if;
    execute replace(function_definition, old_count, new_count);
  end if;

  select pg_get_functiondef('public.finish_timed_class_maths_attempt(uuid,jsonb)'::regprocedure)
    into function_definition;
  if position(new_count in function_definition) = 0 then
    if position(old_count in function_definition) = 0 then
      raise exception 'Could not locate timed quiz submission length check';
    end if;
    execute replace(function_definition, old_count, new_count);
  end if;
end $$;
