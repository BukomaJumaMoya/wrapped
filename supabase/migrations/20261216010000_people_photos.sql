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
  insert into storage.buckets (id, name, public) values ('photos', 'photos', true), ('cards', 'cards', true)
  on conflict (id) do update set public = true;
exception when undefined_table or invalid_schema_name then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.people;
exception when duplicate_object then null;
end $$;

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
