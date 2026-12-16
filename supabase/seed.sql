-- Who may run the presenter. Replace with your own email(s), then run in the Supabase SQL editor.
insert into public.admins (email) values ('you@example.com') on conflict do nothing;
