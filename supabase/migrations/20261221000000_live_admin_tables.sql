-- Consolidated live-schema repair for category and winner management.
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
  insert into storage.buckets (id, name, public) values ('branding', 'branding', true)
  on conflict (id) do update set public = true;
exception when undefined_table or invalid_schema_name then null; end $$;

do $$ begin
  drop policy if exists "branding public read" on storage.objects;
  create policy "branding public read" on storage.objects for select using (bucket_id = 'branding');
  drop policy if exists "admins upload branding" on storage.objects;
  create policy "admins upload branding" on storage.objects for insert to authenticated with check (bucket_id = 'branding' and public.is_admin());
  drop policy if exists "admins replace branding" on storage.objects;
  create policy "admins replace branding" on storage.objects for update to authenticated using (bucket_id = 'branding' and public.is_admin()) with check (bucket_id = 'branding' and public.is_admin());
exception when undefined_table or invalid_schema_name then null; end $$;
