-- Bornholm is a separate discovery area, independent of administrative regions.
begin;
insert into public.regions(id,name,introduction)
values ('bornholm','Bornholm','Find gårdbutikker og lokale specialiteter på Bornholm.')
on conflict (id) do update set name=excluded.name,introduction=excluded.introduction;
update public.regions set introduction='Find gårdbutikker i hovedstadsområdet og Nordsjælland.' where id='hovedstaden';

-- Preserve descriptions, images, ownership and coordinates. Normalize old clients
-- and reimports too, so a Bornholm address cannot silently return to Hovedstaden.
create or replace function public.normalize_bornholm_region()
returns trigger language plpgsql set search_path='' as $$
begin
 if new.postal_code ~ '^37[0-9]{2}$' then new.region_id:='bornholm'; end if;
 return new;
end $$;
revoke all on function public.normalize_bornholm_region() from public,anon,authenticated;
drop trigger if exists farm_bornholm_region on public.farms;
create trigger farm_bornholm_region before insert or update of postal_code,region_id on public.farms
for each row execute function public.normalize_bornholm_region();
drop trigger if exists submission_bornholm_region on public.farm_submissions;
create trigger submission_bornholm_region before insert or update of postal_code,region_id on public.farm_submissions
for each row execute function public.normalize_bornholm_region();
update public.farms set region_id='bornholm' where postal_code ~ '^37[0-9]{2}$' and region_id is distinct from 'bornholm';
update public.farm_submissions set region_id='bornholm' where postal_code ~ '^37[0-9]{2}$' and region_id is distinct from 'bornholm';

create or replace function public.save_farm_profile_details(
 p_farm_id text,p_intro text,p_paragraphs text[],p_phone text,p_website text,p_hours text,
 p_expected_updated_at timestamptz,p_production jsonb,p_location jsonb
) returns void language plpgsql security definer set search_path='' as $$
declare v_old jsonb; v_next jsonb; v_key text; v_claim jsonb; v_input jsonb; v_enabled boolean; v_note text; v_farm public.farms;
begin
 if not public.can_manage_farm(p_farm_id) then raise exception 'Du har ikke adgang til denne gård.'; end if;
 select * into v_farm from public.farms where id=p_farm_id for update;
 if not found then raise exception 'Gårdbutikken findes ikke.'; end if;
 if jsonb_typeof(p_production) is distinct from 'object' or not (p_production ?& array['organic','grass_fed','spray_free']) or p_production - array['organic','grass_fed','spray_free'] <> '{}'::jsonb then
  raise exception 'Kontrollér de tre produktionsfiltre.';
 end if;
 select production into v_old from public.farm_content where farm_id=p_farm_id;
 v_next:=coalesce(v_old,'{"organic":null,"grass_fed":null,"spray_free":null}'::jsonb);
 foreach v_key in array array['organic','grass_fed','spray_free'] loop
  v_input:=p_production->v_key;
  if jsonb_typeof(v_input) is distinct from 'object' or jsonb_typeof(v_input->'enabled') is distinct from 'boolean' or jsonb_typeof(v_input->'note') is distinct from 'string' or v_input - array['enabled','note'] <> '{}'::jsonb then
   raise exception 'Ugyldige filteroplysninger.';
  end if;
  v_enabled:=(v_input->>'enabled')::boolean; v_note:=btrim(v_input->>'note'); v_claim:=v_old->v_key;
  if length(v_note)>1500 or (v_enabled and length(v_note)<20) then raise exception 'Uddyb hvert valgt filter med 20–1500 tegn.'; end if;
  -- Unchanged scraped evidence keeps its provenance. Explicit removals never fall back to bundled claims.
  if v_enabled is distinct from coalesce(v_claim->>'status'='source-confirmed',false) or v_note is distinct from coalesce(v_claim->>'note','') then
   v_next:=jsonb_set(v_next,array[v_key],jsonb_build_object(
    'status',case when v_enabled then 'source-confirmed' else 'unconfirmed' end,
    'note',nullif(v_note,''),'source_kind','owner-provided','source_url',null,
    'source_note','Oplyst af gårdbutikkens profiladministrator.','checked_at',current_date));
  end if;
 end loop;
 if p_location is not null then
  if v_farm.kind <> 'farm' or jsonb_typeof(p_location) is distinct from 'object' then raise exception 'Ugyldig besøgsadresse.'; end if;
  if jsonb_typeof(p_location->'address') is distinct from 'string' or length(btrim(p_location->>'address')) not between 3 and 200
   or jsonb_typeof(p_location->'postal_code') is distinct from 'string' or (p_location->>'postal_code') !~ '^[0-9]{4}$'
   or jsonb_typeof(p_location->'city') is distinct from 'string' or length(btrim(p_location->>'city')) not between 2 and 100
   or not exists (select 1 from public.regions r where r.id=p_location->>'region_id')
   or jsonb_typeof(p_location->'latitude') is distinct from 'number' or jsonb_typeof(p_location->'longitude') is distinct from 'number'
   or jsonb_typeof(p_location->'legacy_map_position'->'x') is distinct from 'number' or jsonb_typeof(p_location->'legacy_map_position'->'y') is distinct from 'number' then raise exception 'Kontrollér adresse, postnummer, by og region.'; end if;
  if (p_location->>'latitude')::double precision not between 54.4 and 57.9 or (p_location->>'longitude')::double precision not between 7.8 and 15.3
   or (p_location->'legacy_map_position'->>'x')::double precision not between -100 and 1200 or (p_location->'legacy_map_position'->>'y')::double precision not between -100 and 1200 then raise exception 'Adressen skal ligge i Danmark.'; end if;
 end if;
 -- Existing authorization, optimistic locking, validation, audit and hours behavior, in the same transaction.
 perform public.save_farm_profile(p_farm_id,p_intro,p_paragraphs,p_phone,p_website,p_hours,p_expected_updated_at);
 update public.farm_content set production=v_next where farm_id=p_farm_id;
 if p_location is not null then
  update public.farms set address=btrim(p_location->>'address'),postal_code=p_location->>'postal_code',city=btrim(p_location->>'city'),region_id=p_location->>'region_id',
   latitude=(p_location->>'latitude')::double precision,longitude=(p_location->>'longitude')::double precision,legacy_map_position=p_location->'legacy_map_position' where id=p_farm_id;
 end if;
end $$;
revoke all on function public.save_farm_profile_details(text,text,text[],text,text,text,timestamptz,jsonb,jsonb) from public,anon;
grant execute on function public.save_farm_profile_details(text,text,text[],text,text,text,timestamptz,jsonb,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
