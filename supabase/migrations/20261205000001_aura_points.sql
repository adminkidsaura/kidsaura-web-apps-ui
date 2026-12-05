alter table public.star_transactions add column reason text;

create function public.award_aura_points(p_child uuid, p_amount int, p_reason text)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  clean_reason text := btrim(p_reason);
begin
  if p_amount is null or p_reason is null or not public.owns_child(p_child)
    or p_amount < 1 or p_amount > 100
    or char_length(clean_reason) < 3 or char_length(clean_reason) > 120 then
    return false;
  end if;

  insert into public.star_transactions (child_id, amount, source_key, reason)
  values (p_child, p_amount, 'parent-award:' || gen_random_uuid()::text, clean_reason);
  return true;
end $$;

revoke execute on function public.award_aura_points(uuid, int, text) from public, anon;
grant execute on function public.award_aura_points(uuid, int, text) to authenticated;

create function public.redeem_aura_points(p_child uuid, p_amount int, p_reward text)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  clean_reward text := btrim(p_reward);
  current_balance int;
begin
  if p_amount is null or p_reward is null or p_amount < 1 or p_amount > 10000
    or char_length(clean_reward) < 2 or char_length(clean_reward) > 120 then
    return false;
  end if;

  perform 1 from public.child_profiles
    where id = p_child and parent_id = auth.uid()
    for update;
  if not found then return false; end if;

  select coalesce(sum(amount), 0)::int into current_balance
    from public.star_transactions where child_id = p_child;
  if current_balance < p_amount then return false; end if;

  insert into public.star_transactions (child_id, amount, source_key, reason)
  values (p_child, -p_amount, 'parent-reward:' || gen_random_uuid()::text, 'Reward: ' || clean_reward);
  return true;
end $$;

revoke execute on function public.redeem_aura_points(uuid, int, text) from public, anon;
grant execute on function public.redeem_aura_points(uuid, int, text) to authenticated;
