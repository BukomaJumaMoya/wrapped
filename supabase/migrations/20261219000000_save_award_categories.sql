-- Admin-only complete replacement for editable award categories.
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
