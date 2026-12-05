do $$
declare
  old_question public.questions;
  new_question_id uuid;
begin
  select * into old_question
  from public.questions
  where prompt = 'How many little moons? 🌙 🌙 🌙 🌙 🌙'
    and is_current
  limit 1;

  if old_question.id is not null then
    update public.questions set is_current = false where id = old_question.id;

    insert into public.questions (
      question_key,
      version,
      is_current,
      activity_id,
      objective_id,
      type,
      prompt,
      numeric_answer,
      explanation,
      sort_order,
      daily_set
    ) values (
      old_question.question_key,
      old_question.version + 1,
      true,
      old_question.activity_id,
      old_question.objective_id,
      old_question.type,
      'How many little coins? 🪙 🪙 🪙 🪙 🪙',
      old_question.numeric_answer,
      'Let’s count each coin: 1, 2, 3, 4, 5. There are 5 coins.',
      old_question.sort_order,
      old_question.daily_set
    ) returning id into new_question_id;

    insert into public.question_options (question_id, label, is_correct, sort_order)
    select new_question_id, label, is_correct, sort_order
    from public.question_options
    where question_id = old_question.id;
  end if;
end $$;
