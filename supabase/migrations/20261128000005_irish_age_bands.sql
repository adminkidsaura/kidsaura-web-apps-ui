alter table public.child_profiles
  drop constraint child_profiles_age_band_check;

update public.child_profiles
set age_band = case age_band
  when '5-6' then 'Senior Infants'
  when '7-8' then '2nd Class'
  when '9-10' then '4th Class'
  when '11-12' then '6th Class'
  else age_band
end;

alter table public.child_profiles
  add constraint child_profiles_age_band_check
  check (age_band in (
    'Junior Infants',
    'Senior Infants',
    '1st Class',
    '2nd Class',
    '3rd Class',
    '4th Class',
    '5th Class',
    '6th Class'
  ));