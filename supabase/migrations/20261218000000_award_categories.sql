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
