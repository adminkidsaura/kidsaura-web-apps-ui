alter table public.car_game_wallets
  add column selected_customizations jsonb not null default '{"wheels":"classic","windows":"sky","sticker":"none","accessory":"none"}'::jsonb;

create table public.car_game_unlocked_options (
  child_id uuid not null references public.child_profiles(id) on delete cascade,
  category text not null check (category in ('wheels', 'windows', 'sticker', 'accessory')),
  option_id text not null,
  unlocked_at timestamptz not null default now(),
  primary key (child_id, category, option_id)
);

alter table public.car_game_unlocked_options enable row level security;
revoke all on public.car_game_unlocked_options from anon, authenticated;
grant all on public.car_game_unlocked_options to service_role;

insert into public.car_game_unlocked_options (child_id, category, option_id)
select c.id, defaults.category, defaults.option_id
from public.child_profiles c
cross join (values
  ('wheels', 'classic'),
  ('windows', 'sky'),
  ('sticker', 'none'),
  ('accessory', 'none')
) as defaults(category, option_id)
on conflict do nothing;

create or replace function public.get_car_game_data(p_child uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
  if not public.owns_child(p_child) then raise exception 'not allowed'; end if;
  insert into public.car_game_wallets (child_id) values (p_child) on conflict do nothing;
  insert into public.car_game_unlocked_cars (child_id, car_id) values (p_child, 'starter') on conflict do nothing;
  insert into public.car_game_unlocked_options (child_id, category, option_id) values
    (p_child, 'wheels', 'classic'),
    (p_child, 'windows', 'sky'),
    (p_child, 'sticker', 'none'),
    (p_child, 'accessory', 'none')
  on conflict do nothing;

  select jsonb_build_object(
    'balance', w.balance,
    'selected_car', w.selected_car,
    'unlocked_cars', coalesce((
      select jsonb_agg(u.car_id order by u.unlocked_at)
      from public.car_game_unlocked_cars u where u.child_id = p_child
    ), '[]'::jsonb),
    'selected_customizations', w.selected_customizations,
    'unlocked_options', coalesce((
      select jsonb_agg(jsonb_build_object('category', o.category, 'option_id', o.option_id))
      from public.car_game_unlocked_options o where o.child_id = p_child
    ), '[]'::jsonb)
  ) into result
  from public.car_game_wallets w where w.child_id = p_child;
  return result;
end $$;

create or replace function public.save_car_game_customization(
  p_child uuid,
  p_category text,
  p_option text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  option_cost int;
  is_unlocked boolean;
  new_balance int;
  selected jsonb;
  unlocked jsonb;
begin
  if not public.owns_child(p_child) then raise exception 'not allowed'; end if;

  option_cost := case p_category
    when 'wheels' then case p_option when 'classic' then 0 when 'sparkle' then 15 when 'flower' then 20 when 'rainbow' then 30 else null end
    when 'windows' then case p_option when 'sky' then 0 when 'mint' then 10 when 'violet' then 20 when 'sunset' then 25 else null end
    when 'sticker' then case p_option when 'none' then 0 when 'star' then 10 when 'flower' then 15 when 'rainbow' then 20 else null end
    when 'accessory' then case p_option when 'none' then 0 when 'bow' then 20 when 'flag' then 25 when 'antenna' then 30 else null end
    else null
  end;
  if option_cost is null then raise exception 'unknown customization option'; end if;

  insert into public.car_game_wallets (child_id) values (p_child) on conflict do nothing;
  select balance into new_balance from public.car_game_wallets where child_id = p_child for update;
  select exists (
    select 1 from public.car_game_unlocked_options
    where child_id = p_child and category = p_category and option_id = p_option
  ) into is_unlocked;

  if not is_unlocked and new_balance < option_cost then
    return jsonb_build_object('ok', false, 'balance', new_balance, 'error', 'Collect more coins to unlock this item.');
  end if;

  if not is_unlocked then
    update public.car_game_wallets set balance = balance - option_cost, updated_at = now()
      where child_id = p_child returning balance into new_balance;
    insert into public.car_game_unlocked_options (child_id, category, option_id)
      values (p_child, p_category, p_option);
  end if;

  update public.car_game_wallets
    set selected_customizations = selected_customizations || jsonb_build_object(p_category, p_option), updated_at = now()
    where child_id = p_child
    returning balance, selected_customizations into new_balance, selected;

  select coalesce(jsonb_agg(jsonb_build_object('category', category, 'option_id', option_id)), '[]'::jsonb)
    into unlocked from public.car_game_unlocked_options where child_id = p_child;

  return jsonb_build_object(
    'ok', true,
    'balance', new_balance,
    'selected_customizations', selected,
    'unlocked_options', unlocked
  );
end $$;

revoke execute on function public.get_car_game_data(uuid), public.save_car_game_customization(uuid, text, text) from public, anon;
grant execute on function public.get_car_game_data(uuid), public.save_car_game_customization(uuid, text, text) to authenticated;
