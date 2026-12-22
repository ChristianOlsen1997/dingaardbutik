-- NULL keeps the editorial fallback. Two empty arrays explicitly remove it.
alter table public.farms add column owner_assortment jsonb;

create function public.save_profile_with_assortment(
  p_farm_id text, p_intro text, p_paragraphs text[], p_phone text, p_website text,
  p_hours text, p_expected_updated_at timestamptz, p_production jsonb, p_location jsonb,
  p_categories text[], p_specialties text[]
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_manage_farm(p_farm_id) then
    raise exception 'Du har ikke adgang til denne gård.';
  end if;
  if p_categories is null or coalesce(array_ndims(p_categories), 1) <> 1
    or cardinality(p_categories) > 100 or cardinality(p_categories) <>
      (select count(*) from public.product_categories where id = any(p_categories))
  then raise exception 'Kontrollér de valgte varekategorier.'; end if;
  if p_specialties is null or coalesce(array_ndims(p_specialties), 1) <> 1
    or cardinality(p_specialties) > 40 or exists (
      select 1 from unnest(p_specialties) as t(label)
      where label is null or length(btrim(label)) not between 1 and 60
        or label ~ '[[:cntrl:]]'
    ) or cardinality(p_specialties) <> (select count(distinct lower(btrim(label))) from unnest(p_specialties) as t(label))
  then raise exception 'Kontrollér de indtastede varer.'; end if;

  -- Keep the existing permissions, row lock and stale-edit checks in this transaction.
  perform public.save_farm_profile_details(p_farm_id,p_intro,p_paragraphs,p_phone,p_website,
    p_hours,p_expected_updated_at,p_production,p_location);
  update public.farms set owner_assortment =
    jsonb_build_object('categories', p_categories, 'specialties', p_specialties)
    where id = p_farm_id;
end $$;
revoke all on function public.save_profile_with_assortment(text,text,text[],text,text,text,timestamptz,jsonb,jsonb,text[],text[]) from public,anon;
grant execute on function public.save_profile_with_assortment(text,text,text[],text,text,text,timestamptz,jsonb,jsonb,text[],text[]) to authenticated;
notify pgrst,'reload schema';
