-- New farms remain private applications until an administrator approves them.
begin;
create table public.farm_submissions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 name text not null check(length(btrim(name)) between 2 and 160),
 address text not null check(length(btrim(address)) between 3 and 200),
 postal_code text not null check(postal_code ~ '^[0-9]{4}$'),
 city text not null check(length(btrim(city)) between 2 and 100),
 region_id text not null references public.regions(id),
 intro text not null check(length(btrim(intro)) between 20 and 600),
 website_url text check(length(website_url)<=500 and website_url ~ '^https?://[[:alnum:]]([[:alnum:].-]*[[:alnum:]])?([:][0-9]{1,5})?([/?#][^[:space:]]*)?$'),
 contact_name text not null check(length(btrim(contact_name)) between 2 and 120),
 contact_email text not null,
 phone text not null check(length(btrim(phone)) between 6 and 40),
 evidence text not null check(length(btrim(evidence)) between 20 and 3000),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 farm_id text references public.farms(id), review_note text check(length(review_note)<=2000),
 created_at timestamptz not null default now(), reviewed_at timestamptz,
 reviewed_by uuid references auth.users(id) on delete set null
);
create unique index farm_submissions_pending_idx on public.farm_submissions(user_id,lower(address),postal_code) where status='pending';
alter table public.farm_submissions enable row level security;
revoke all on public.farm_submissions from public,anon,authenticated;
grant select on public.farm_submissions to authenticated;
create policy submissions_own_or_admin on public.farm_submissions for select to authenticated using(user_id=auth.uid() or public.is_portal_admin());

create function public.request_new_farm(p_details jsonb,p_name text,p_phone text,p_evidence text) returns uuid language plpgsql security definer set search_path='' as $$
declare v_email text; v_id uuid;
begin
 select email into v_email from auth.users where id=auth.uid() and email_confirmed_at is not null;
 if v_email is null then raise exception 'Bekræft din e-mail først.'; end if;
 perform 1 from auth.users where id=auth.uid() for update;
 if (select count(*) from public.farm_claims where user_id=auth.uid() and status='pending')+(select count(*) from public.farm_submissions where user_id=auth.uid() and status='pending')>=3 then raise exception 'Du kan højst have tre ansøgninger under behandling.'; end if;
 if exists(select 1 from public.farms where kind='farm' and lower(btrim(address))=lower(btrim(p_details->>'address')) and postal_code=p_details->>'postal_code') then raise exception 'Der findes allerede en gårdbutik på adressen. Find den eksisterende profil, eller kontakt os.'; end if;
 insert into public.farm_submissions(user_id,name,address,postal_code,city,region_id,intro,website_url,contact_name,contact_email,phone,evidence)
 values(auth.uid(),btrim(p_details->>'name'),regexp_replace(btrim(p_details->>'address'),'[[:space:]]+',' ','g'),p_details->>'postal_code',btrim(p_details->>'city'),p_details->>'region_id',btrim(p_details->>'intro'),nullif(btrim(p_details->>'website_url'),''),btrim(p_name),v_email,btrim(p_phone),btrim(p_evidence)) returning id into v_id;
 return v_id;
end $$;

create function public.review_new_farm(p_submission_id uuid,p_approve boolean,p_note text default '',p_location jsonb default null) returns text language plpgsql security definer set search_path='' as $$
declare c public.farm_submissions; v_farm text; v_slug text; v_lat double precision; v_lon double precision;
begin
 if not public.is_portal_admin() then raise exception 'Ingen administratoradgang.'; end if;
 if p_approve is null or p_note is null or length(p_note)>2000 then raise exception 'Kontrollér beslutningen og beskeden.'; end if;
 select * into c from public.farm_submissions where id=p_submission_id for update;
 if not found or c.status<>'pending' then raise exception 'Ansøgningen er allerede behandlet eller findes ikke.'; end if;
 if p_approve then
  -- Serialize approvals for the same address, including requests from different users.
  perform pg_advisory_xact_lock(hashtextextended(lower(c.address)||c.postal_code,0));
  if exists(select 1 from public.farms where kind='farm' and lower(btrim(address))=lower(c.address) and postal_code=c.postal_code) then raise exception 'Der findes allerede en gårdbutik på adressen. Afvis dubletten og brug den eksisterende profil.'; end if;
  v_lat:=(p_location->>'latitude')::double precision; v_lon:=(p_location->>'longitude')::double precision;
  if p_location is null or v_lat is null or v_lon is null or v_lat not between 54.4 and 57.9 or v_lon not between 7.8 and 15.3
    or lower(p_location->>'address') is distinct from lower(c.address) or (p_location->>'postal_code') is distinct from c.postal_code
    or (p_location->>'region_id') is distinct from c.region_id or (p_location->>'city') is distinct from c.city
    or jsonb_typeof(p_location->'legacy_map_position'->'x') is distinct from 'number' or jsonb_typeof(p_location->'legacy_map_position'->'y') is distinct from 'number' then raise exception 'Gårdbutikkens adresse skal bekræftes, før den kan godkendes.'; end if;
  v_slug:=btrim(regexp_replace(replace(replace(replace(lower(c.name),'æ','ae'),'ø','oe'),'å','aa'),'[^a-z0-9]+','-','g'),'-');
  v_farm:=coalesce(nullif(left(v_slug,150),''),'gaard')||'-'||c.id::text;
  insert into public.farms(id,kind,name,description,region_id,address,postal_code,city,latitude,longitude,legacy_map_position,phone,website_url,published,owner_profile_updated_at,gallery_managed)
  values(v_farm,'farm',c.name,c.intro,c.region_id,p_location->>'address',c.postal_code,c.city,v_lat,v_lon,p_location->'legacy_map_position',c.phone,c.website_url,true,now(),true);
  insert into public.farm_content(farm_id,intro,paragraphs) values(v_farm,c.intro,'{}');
  insert into public.farm_memberships(farm_id,user_id) values(v_farm,c.user_id);
 end if;
 update public.farm_submissions set status=case when p_approve then 'approved' else 'rejected' end,farm_id=v_farm,review_note=p_note,reviewed_at=now(),reviewed_by=auth.uid() where id=c.id;
 insert into private.portal_audit(actor,farm_id,action,before_data) values(auth.uid(),v_farm,case when p_approve then 'approve_new_farm' else 'reject_new_farm' end,to_jsonb(c));
 return v_farm;
end $$;

-- Keep the existing claim flow, with one shared limit across both request types.
create or replace function public.request_farm_claim(p_farm_id text,p_name text,p_phone text,p_evidence text) returns uuid language plpgsql security definer set search_path='' as $$
declare v_email text; v_id uuid;
begin
 select email into v_email from auth.users where id=auth.uid() and email_confirmed_at is not null;
 if v_email is null then raise exception 'Bekræft din e-mail først.'; end if;
 perform 1 from auth.users where id=auth.uid() for update;
 if (select count(*) from public.farm_claims where user_id=auth.uid() and status='pending')+(select count(*) from public.farm_submissions where user_id=auth.uid() and status='pending')>=3 then raise exception 'Du kan højst have tre ansøgninger under behandling.'; end if;
 if not exists(select 1 from public.farms where id=p_farm_id and published) then raise exception 'Gårdbutikken findes ikke.'; end if;
 if exists(select 1 from public.farm_memberships where farm_id=p_farm_id) then raise exception 'Gårdbutikken har allerede en ejer. Kontakt info@dingaardbutik.dk.'; end if;
 insert into public.farm_claims(farm_id,user_id,contact_name,contact_email,phone,evidence) values(p_farm_id,auth.uid(),btrim(p_name),v_email,btrim(p_phone),btrim(p_evidence)) returning id into v_id;
 return v_id;
end $$;
revoke all on function public.request_new_farm(jsonb,text,text,text),public.review_new_farm(uuid,boolean,text,jsonb) from public,anon;
grant execute on function public.request_new_farm(jsonb,text,text,text),public.review_new_farm(uuid,boolean,text,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
