select
  p.id,
  p.full_name,
  u.email,
  p.created_at
from public.profiles p
join auth.users u on u.id = p.id
where p.role = 'parent'
order by p.created_at desc;