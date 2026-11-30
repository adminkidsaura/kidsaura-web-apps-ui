create table public.car_game_wallets (
  child_id uuid primary key references public.child_profiles(id) on delete cascade,
  balance int not null default 0 check (balance >= 0),
  selected_car text not null default 'starter'
    check (selected_car in ('starter', 'bluebird', 'sunshine', 'plum')),
  updated_at timestamptz not null default now()
);

create table public.car_game_unlocked_cars (
  child_id uuid not null references public.child_profiles(id) on delete cascade,
  car_id text not null check (car_id in ('starter', 'bluebird', 'sunshine', 'plum')),
  unlocked_at timestamptz not null default now(),
  primary key (child_id, car_id)
);

create table public.car_game_rounds (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.child_profiles(id) on delete cascade,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  collected int,
  earned int not null default 0 check (earned >= 0)
);

alter table public.car_game_wallets enable row level security;
alter table public.car_game_unlocked_cars enable row level security;
alter table public.car_game_rounds enable row level security;
revoke all on public.car_game_wallets, public.car_game_unlocked_cars, public.car_game_rounds from anon, authenticated;
grant all on public.car_game_wallets, public.car_game_unlocked_cars, public.car_game_rounds to service_role;

create or replace function public.get_car_game_data(p_child uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
  if not public.owns_child(p_child) then raise exception 'not allowed'; end if;
  insert into public.car_game_wallets (child_id) values (p_child) on conflict do nothing;
  insert into public.car_game_unlocked_cars (child_id, car_id) values (p_child, 'starter') on conflict do nothing;
  select jsonb_build_object(
    'balance', w.balance,
    'selected_car', w.selected_car,
    'unlocked_cars', coalesce((
      select jsonb_agg(u.car_id order by u.unlocked_at)
      from public.car_game_unlocked_cars u where u.child_id = p_child
    ), '[]'::jsonb)
  ) into result
  from public.car_game_wallets w where w.child_id = p_child;
  return result;
end $$;

create or replace function public.start_car_game_round(p_child uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare round_id uuid;
begin
  if not public.owns_child(p_child) then raise exception 'not allowed'; end if;
  insert into public.car_game_wallets (child_id) values (p_child) on conflict do nothing;
  insert into public.car_game_unlocked_cars (child_id, car_id) values (p_child, 'starter') on conflict do nothing;
  insert into public.car_game_rounds (child_id) values (p_child) returning id into round_id;
  return round_id;
end $$;

create or replace function public.finish_car_game_round(p_round uuid, p_collected int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  game_round public.car_game_rounds;
  safe_earned int;
  wallet_balance int;
begin
  select * into game_round from public.car_game_rounds where id = p_round for update;
  if game_round.id is null or not public.owns_child(game_round.child_id) then raise exception 'not allowed'; end if;
  insert into public.car_game_wallets (child_id) values (game_round.child_id) on conflict do nothing;

  if game_round.finished_at is not null then
    select balance into wallet_balance from public.car_game_wallets where child_id = game_round.child_id;
    return jsonb_build_object('earned', game_round.earned, 'balance', wallet_balance);
  end if;

  safe_earned := least(
    greatest(coalesce(p_collected, 0), 0),
    least(250, floor(greatest(extract(epoch from (now() - game_round.started_at)), 0))::int)
  );
  update public.car_game_wallets
    set balance = balance + safe_earned, updated_at = now()
    where child_id = game_round.child_id returning balance into wallet_balance;
  update public.car_game_rounds
    set finished_at = now(), collected = greatest(coalesce(p_collected, 0), 0), earned = safe_earned
    where id = p_round;
  return jsonb_build_object('earned', safe_earned, 'balance', wallet_balance);
end $$;

create or replace function public.purchase_car_game_car(p_child uuid, p_car text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  car_cost int;
  wallet_balance int;
  currently_unlocked boolean;
begin
  if not public.owns_child(p_child) then raise exception 'not allowed'; end if;
  car_cost := case p_car
    when 'starter' then 0
    when 'bluebird' then 25
    when 'sunshine' then 60
    when 'plum' then 120
    else null
  end;
  if car_cost is null then raise exception 'unknown car'; end if;

  insert into public.car_game_wallets (child_id) values (p_child) on conflict do nothing;
  insert into public.car_game_unlocked_cars (child_id, car_id) values (p_child, 'starter') on conflict do nothing;
  select balance into wallet_balance from public.car_game_wallets where child_id = p_child for update;
  select exists (
    select 1 from public.car_game_unlocked_cars where child_id = p_child and car_id = p_car
  ) into currently_unlocked;

  if not currently_unlocked and wallet_balance < car_cost then
    return jsonb_build_object('ok', false, 'balance', wallet_balance, 'error', 'Collect more coins to unlock this car.');
  end if;

  if not currently_unlocked then
    update public.car_game_wallets
      set balance = balance - car_cost, selected_car = p_car, updated_at = now()
      where child_id = p_child returning balance into wallet_balance;
    insert into public.car_game_unlocked_cars (child_id, car_id) values (p_child, p_car);
  else
    update public.car_game_wallets set selected_car = p_car, updated_at = now()
      where child_id = p_child returning balance into wallet_balance;
  end if;

  return jsonb_build_object('ok', true, 'balance', wallet_balance, 'selected_car', p_car, 'unlocked', true);
end $$;

revoke execute on function public.get_car_game_data(uuid), public.start_car_game_round(uuid), public.finish_car_game_round(uuid, int), public.purchase_car_game_car(uuid, text) from public, anon;
grant execute on function public.get_car_game_data(uuid), public.start_car_game_round(uuid), public.finish_car_game_round(uuid, int), public.purchase_car_game_car(uuid, text) to authenticated;
