create function is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;
create function owns_child(c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.child_profiles where id = c and parent_id = auth.uid())
$$;

-- Turn on Row Level Security everywhere and start from no access.
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

-- Content: admins manage it.
do $$
declare t text;
begin
  foreach t in array array['subjects','curricula','school_levels','topics','learning_objectives',
    'topic_curriculum_mappings','lessons','activities','questions','question_options','rewards'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy admin_all on public.%I for all to authenticated
      using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Signed-in families read published content. No policy exposes questions or answers.
create policy read_published on subjects for select to authenticated using (is_published);
create policy read_published on topics for select to authenticated using (is_published);
create policy read_published on lessons for select to authenticated using (is_published);
create policy read_published on activities for select to authenticated using (is_published);
create policy read_all on curricula for select to authenticated using (true);
create policy read_all on school_levels for select to authenticated using (true);
create policy read_all on learning_objectives for select to authenticated using (true);
create policy read_all on topic_curriculum_mappings for select to authenticated using (true);
create policy read_all on rewards for select to authenticated using (true);

-- Parents see their own profile and may change only their name.
grant select on profiles to authenticated;
grant update (full_name) on profiles to authenticated;
create policy own_read on profiles for select to authenticated using (id = auth.uid() or is_admin());
create policy own_update on profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

grant select, insert, update, delete on child_profiles to authenticated;
create policy own_children on child_profiles for all to authenticated
  using (parent_id = auth.uid()) with check (parent_id = auth.uid());
create policy admin_read on child_profiles for select to authenticated using (is_admin());

grant select, insert, update, delete on learning_goals to authenticated;
create policy own_goals on learning_goals for all to authenticated
  using (owns_child(child_id)) with check (owns_child(child_id));

grant select, insert on consent_records to authenticated;
create policy own_read on consent_records for select to authenticated using (parent_id = auth.uid());
create policy own_add on consent_records for insert to authenticated with check (parent_id = auth.uid());

-- Results and rewards: read only. Only the database functions write them.
do $$
declare t text;
begin
  foreach t in array array['quiz_attempts','learning_progress','child_rewards','star_transactions'] loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy own_read on public.%I for select to authenticated
      using (public.owns_child(child_id))', t);
  end loop;
end $$;
grant select on student_answers to authenticated;
create policy own_read on student_answers for select to authenticated
  using (exists (select 1 from quiz_attempts a where a.id = attempt_id and owns_child(a.child_id)));

grant select on audit_logs to authenticated;
create policy admin_read on audit_logs for select to authenticated using (is_admin());
