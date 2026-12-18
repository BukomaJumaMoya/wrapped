-- 2026 Wrapped: The Kitante Edition — complete database setup.
-- Paste this whole file into Supabase → SQL Editor → Run. Safe to run again.
-- Generated from supabase/migrations/ (keep them in sync: cat supabase/migrations/*.sql).

-- ===== 20261216000000_init.sql
-- 2026 Wrapped: The Kitante Edition — live voting schema.
-- Phones sign in anonymously (Auth > Sign In / Providers > Anonymous sign-ins must be ON).
-- The presenter signs in with an email listed in public.admins.


-- ---------------------------------------------------------------- tables
create table if not exists public.admins (
  email text primary key
);

create table if not exists public.polls (
  id text primary key,
  kind text not null check (kind in ('choice', 'words', 'wishes')),
  question text not null default '',
  options jsonb not null default '[]'::jsonb,
  award_id text,
  status text not null default 'closed' check (status in ('open', 'closed')),
  opened_at timestamptz,
  closed_at timestamptz
);

create table if not exists public.votes (
  poll_id text not null references public.polls (id) on delete cascade,
  voter uuid not null,
  choice text not null,
  updated_at timestamptz not null default now(),
  primary key (poll_id, voter)
);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  poll_id text not null references public.polls (id) on delete cascade,
  voter uuid not null,
  body text not null check (char_length(body) between 1 and 90),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists submissions_poll_idx on public.submissions (poll_id, created_at);

-- One row: what the presenter is showing right now. Phones subscribe to it.
create table if not exists public.live_state (
  id int primary key default 1 check (id = 1),
  poll jsonb,
  scene text,
  scene_label text,
  updated_at timestamptz not null default now()
);
insert into public.live_state (id) values (1) on conflict do nothing;

-- ---------------------------------------------------------------- helpers
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
     and exists (select 1 from public.admins a where lower(a.email) = lower(auth.jwt() ->> 'email'));
$$;

create or replace function public.clean_text(t text, max_len int) returns text
language sql immutable as $$
  select nullif(left(btrim(regexp_replace(coalesce(t, ''), '[\s<>]+', ' ', 'g')), max_len), '');
$$;

-- ---------------------------------------------------------------- presenter RPCs
-- Open a poll (or close everything when p_poll is null) and tell every phone.
create or replace function public.set_live(p_poll jsonb, p_scene text, p_scene_label text)
returns void language plpgsql security definer set search_path = public as $$
declare v_id text;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.polls set status = 'closed', closed_at = now() where status = 'open';
  if p_poll is not null then
    v_id := left(p_poll ->> 'id', 60);
    insert into public.polls (id, kind, question, options, award_id, status, opened_at)
    values (v_id, p_poll ->> 'kind', coalesce(p_poll ->> 'question', ''), coalesce(p_poll -> 'options', '[]'::jsonb), p_poll ->> 'awardId', 'open', now())
    on conflict (id) do update set kind = excluded.kind, question = excluded.question, options = excluded.options,
      award_id = excluded.award_id, status = 'open', opened_at = now(), closed_at = null;
  end if;
  update public.live_state set poll = p_poll, scene = p_scene, scene_label = p_scene_label, updated_at = now() where id = 1;
end $$;

create or replace function public.hide_submission(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.submissions set hidden = true where id = p_id;
end $$;

create or replace function public.reset_all() returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  delete from public.submissions where true;
  delete from public.votes where true;
  delete from public.polls where true;
  update public.live_state set poll = null, scene = null, scene_label = null, updated_at = now() where id = 1;
end $$;

-- ---------------------------------------------------------------- phone RPCs
create or replace function public.cast_vote(p_poll text, p_choice text) returns void
language plpgsql security definer set search_path = public as $$
declare v_poll public.polls;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  select * into v_poll from public.polls where id = p_poll;
  if v_poll.id is null or v_poll.status <> 'open' or v_poll.kind <> 'choice' then raise exception 'voting is closed'; end if;
  if not (v_poll.options ? p_choice) then raise exception 'unknown option'; end if;
  insert into public.votes (poll_id, voter, choice) values (p_poll, auth.uid(), p_choice)
  on conflict (poll_id, voter) do update set choice = excluded.choice, updated_at = now();
end $$;

-- Words: up to 3 per person. Wishes: one per person, sending again replaces it.
create or replace function public.submit_text(p_poll text, p_body text) returns text
language plpgsql security definer set search_path = public as $$
declare v_poll public.polls; v_body text; v_count int;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  select * into v_poll from public.polls where id = p_poll;
  if v_poll.id is null or v_poll.status <> 'open' or v_poll.kind not in ('words', 'wishes') then return 'closed'; end if;
  v_body := public.clean_text(p_body, case when v_poll.kind = 'words' then 24 else 90 end);
  if v_body is null then return 'empty'; end if;
  if v_poll.kind = 'wishes' then
    delete from public.submissions where poll_id = p_poll and voter = auth.uid();
  else
    select count(*) into v_count from public.submissions where poll_id = p_poll and voter = auth.uid();
    if v_count >= 3 then return 'limit'; end if;
  end if;
  insert into public.submissions (poll_id, voter, body) values (p_poll, auth.uid(), v_body);
  return 'ok';
end $$;

create or replace function public.my_answers(p_poll text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'choice', (select choice from public.votes where poll_id = p_poll and voter = auth.uid()),
    'bodies', coalesce((select jsonb_agg(body order by created_at) from public.submissions where poll_id = p_poll and voter = auth.uid()), '[]'::jsonb)
  );
$$;

-- Tallies for the big screen. Readable by anyone: they are shown on the projector anyway.
create or replace function public.poll_results(p_poll text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'pollId', p_poll,
    'counts', coalesce((select jsonb_object_agg(choice, n) from (select choice, count(*) n from public.votes where poll_id = p_poll group by choice) c), '{}'::jsonb),
    'total', (select count(*) from public.votes where poll_id = p_poll),
    'words', coalesce((select jsonb_agg(jsonb_build_object('w', w, 'n', n) order by n desc, w) from (
        select min(body) w, count(*) n from public.submissions where poll_id = p_poll and not hidden group by lower(body) order by count(*) desc limit 60) x), '[]'::jsonb),
    'wishes', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'body', body) order by created_at) from (
        select id, body, created_at from public.submissions where poll_id = p_poll and not hidden order by created_at desc limit 40) y), '[]'::jsonb),
    'submissions', (select count(*) from public.submissions where poll_id = p_poll and not hidden)
  );
$$;

-- ---------------------------------------------------------------- row level security
alter table public.admins enable row level security;
alter table public.polls enable row level security;
alter table public.votes enable row level security;
alter table public.submissions enable row level security;
alter table public.live_state enable row level security;

drop policy if exists "live state is public" on public.live_state;
create policy "live state is public" on public.live_state for select using (true);
drop policy if exists "polls are public" on public.polls;
create policy "polls are public" on public.polls for select using (true);
-- Raw votes and submissions: only the presenter reads them (realtime change feed). Writes go through the RPCs above.
drop policy if exists "admins read votes" on public.votes;
create policy "admins read votes" on public.votes for select using (public.is_admin());
drop policy if exists "admins read submissions" on public.submissions;
create policy "admins read submissions" on public.submissions for select using (public.is_admin());
drop policy if exists "admins read admins" on public.admins;
create policy "admins read admins" on public.admins for select using (public.is_admin());

grant execute on function public.cast_vote(text, text), public.submit_text(text, text), public.my_answers(text), public.poll_results(text), public.is_admin() to anon, authenticated;
grant execute on function public.set_live(jsonb, text, text), public.hide_submission(uuid), public.reset_all() to authenticated;

-- ---------------------------------------------------------------- realtime
do $$ begin
  alter publication supabase_realtime add table public.live_state, public.votes, public.submissions;
exception when duplicate_object then null; when undefined_object then null; end $$;

-- ===== 20261216010000_people_photos.sql
-- People and their photos, for award cards and the presenter.
-- Photos live in the public Storage bucket "photos"; only presenter admins can upload.

create table if not exists public.people (
  slug text primary key,
  name text not null,
  photo_url text,
  updated_at timestamptz not null default now()
);

alter table public.people enable row level security;
drop policy if exists "people are public" on public.people;
create policy "people are public" on public.people for select using (true);
drop policy if exists "admins add people" on public.people;
create policy "admins add people" on public.people for insert to authenticated with check (public.is_admin());
drop policy if exists "admins edit people" on public.people;
create policy "admins edit people" on public.people for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins remove people" on public.people;
create policy "admins remove people" on public.people for delete to authenticated using (public.is_admin());

-- Every poll ever opened, for the results page.
create or replace function public.list_polls() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'question', question, 'options', options, 'awardId', award_id, 'status', status) order by opened_at), '[]'::jsonb)
  from public.polls;
$$;
grant execute on function public.list_polls() to anon, authenticated;

-- Storage buckets (public read). The card renderer uploads with the service role key.
do $$ begin
  insert into storage.buckets (id, name, public) values ('photos', 'photos', true), ('cards', 'cards', true), ('branding', 'branding', true)
  on conflict (id) do update set public = true;
exception when undefined_table or invalid_schema_name then null; end $$;

do $$ begin
  drop policy if exists "admins read photos" on storage.objects;
  create policy "admins read photos" on storage.objects for select to authenticated using (bucket_id = 'photos' and public.is_admin());
  drop policy if exists "admins upload photos" on storage.objects;
  create policy "admins upload photos" on storage.objects for insert to authenticated with check (bucket_id = 'photos' and public.is_admin());
  drop policy if exists "admins replace photos" on storage.objects;
  create policy "admins replace photos" on storage.objects for update to authenticated using (bucket_id = 'photos' and public.is_admin());
  drop policy if exists "admins delete photos" on storage.objects;
  create policy "admins delete photos" on storage.objects for delete to authenticated using (bucket_id = 'photos' and public.is_admin());
exception when undefined_table or invalid_schema_name then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.people;
exception when duplicate_object then null;
end $$;

-- ===== 20261217000000_award_results.sql
-- Winners and nominees entered in /admin. They override src/content/results.json.
create table if not exists public.award_results (
  award_id text primary key,
  winner text not null,
  nominees jsonb not null default '[]'::jsonb,
  tie boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.award_results enable row level security;
drop policy if exists "results are public" on public.award_results;
create policy "results are public" on public.award_results for select using (true);
drop policy if exists "admins add results" on public.award_results;
create policy "admins add results" on public.award_results for insert to authenticated with check (public.is_admin());
drop policy if exists "admins edit results" on public.award_results;
create policy "admins edit results" on public.award_results for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins clear results" on public.award_results;
create policy "admins clear results" on public.award_results for delete to authenticated using (public.is_admin());

create or replace function public.save_award_results(p_results jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  award_key text;
  award_value jsonb;
  winner_name text;
  nominee_list jsonb;
  tie_value boolean;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if p_results is null or jsonb_typeof(p_results) <> 'object' then
    raise exception 'results must be a JSON object';
  end if;

  delete from public.award_results;

  for award_key, award_value in
    select key, value from jsonb_each(p_results)
  loop
    winner_name := btrim(award_value ->> 'winner');
    if winner_name is null or winner_name = '' then
      continue;
    end if;

    nominee_list := award_value -> 'nominees';
    if nominee_list is null or jsonb_typeof(nominee_list) <> 'array' then
      nominee_list := '[]'::jsonb;
    end if;

    tie_value := coalesce((award_value ->> 'tie')::boolean, false);

    insert into public.award_results (award_id, winner, nominees, tie, updated_at)
    values (award_key, winner_name, nominee_list, tie_value, now());
  end loop;
end $$;

grant execute on function public.save_award_results(jsonb) to authenticated;

create table if not exists public.presentation_config (
  id text primary key default 'main',
  config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.presentation_config enable row level security;
drop policy if exists "presentation config is public" on public.presentation_config;
create policy "presentation config is public" on public.presentation_config for select using (true);
drop policy if exists "admins add presentation config" on public.presentation_config;
create policy "admins add presentation config" on public.presentation_config for insert to authenticated with check (public.is_admin());
drop policy if exists "admins edit presentation config" on public.presentation_config;
create policy "admins edit presentation config" on public.presentation_config for update to authenticated using (public.is_admin()) with check (public.is_admin());

do $$ begin
  drop policy if exists "branding public read" on storage.objects;
  create policy "branding public read" on storage.objects for select using (bucket_id = 'branding');
  drop policy if exists "admins upload branding" on storage.objects;
  create policy "admins upload branding" on storage.objects for insert to authenticated with check (bucket_id = 'branding' and public.is_admin());
  drop policy if exists "admins replace branding" on storage.objects;
  create policy "admins replace branding" on storage.objects for update to authenticated using (bucket_id = 'branding' and public.is_admin()) with check (bucket_id = 'branding' and public.is_admin());
exception when undefined_table or invalid_schema_name then null; end $$;

-- ===== 20261218000000_award_categories.sql
-- Editable award categories. One row stores the complete ordered category list.
create table if not exists public.award_category_config (
  id text primary key default 'main',
  categories jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.award_category_config enable row level security;
drop policy if exists "category config is public" on public.award_category_config;
create policy "category config is public" on public.award_category_config for select using (true);
drop policy if exists "admins add category config" on public.award_category_config;
create policy "admins add category config" on public.award_category_config for insert to authenticated with check (public.is_admin());
drop policy if exists "admins edit category config" on public.award_category_config;
create policy "admins edit category config" on public.award_category_config for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins clear category config" on public.award_category_config;
create policy "admins clear category config" on public.award_category_config for delete to authenticated using (public.is_admin());

create or replace function public.save_award_categories(p_categories jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if p_categories is null or jsonb_typeof(p_categories) <> 'array' then
    raise exception 'categories must be a JSON array';
  end if;
  insert into public.award_category_config (id, categories, updated_at)
  values ('main', p_categories, now())
  on conflict (id) do update
    set categories = excluded.categories,
        updated_at = excluded.updated_at;
end $$;

grant execute on function public.save_award_categories(jsonb) to authenticated;

-- ===== presenter emails: replace with yours, then run
insert into public.admins (email) values ('you@example.com') on conflict do nothing;
