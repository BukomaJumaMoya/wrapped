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
