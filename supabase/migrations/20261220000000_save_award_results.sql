-- Admin-only complete replacement for winners and nominees.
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
