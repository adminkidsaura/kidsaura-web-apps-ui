alter table public.child_profiles
  rename column age_band to grade;

alter table public.child_profiles
  rename constraint child_profiles_age_band_check to child_profiles_grade_check;