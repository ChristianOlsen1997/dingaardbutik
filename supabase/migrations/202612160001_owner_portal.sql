-- Additive owner portal. Existing public profiles remain readable.
begin;
create table private.portal_admins (user_id uuid primary key references auth.users(id) on delete cascade);
create table private.portal_audit (id bigint generated always as identity primary key, actor uuid, farm_id text, action text not null, before_data jsonb, created_at timestamptz not null default now());
revoke all on private.portal_admins, private.portal_audit from public, anon, authenticated;

create table private.portal_admin_invites (email text primary key check(email=lower(email)));
revoke all on private.portal_admin_invites from public,anon,authenticated;
create function private.bootstrap_portal_admin() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.email_confirmed_at is not null and exists(select 1 from private.portal_admin_invites where email=lower(new.email)) then
  insert into private.portal_admins(user_id) values(new.id) on conflict do nothing;
  delete from private.portal_admin_invites where email=lower(new.email);
 end if;
 return new;
end $$;
revoke all on function private.bootstrap_portal_admin() from public,anon,authenticated;
create trigger bootstrap_portal_admin after insert or update of email,email_confirmed_at on auth.users for each row execute function private.bootstrap_portal_admin();

create table public.farm_memberships (farm_id text primary key references public.farms(id), user_id uuid not null references auth.users(id) on delete cascade, created_at timestamptz not null default now());
create index farm_memberships_user_idx on public.farm_memberships(user_id);
create table public.farm_claims (
 id uuid primary key default gen_random_uuid(), farm_id text not null references public.farms(id), user_id uuid not null references auth.users(id) on delete cascade,
 contact_name text not null check(length(contact_name) between 2 and 120), contact_email text not null, phone text not null check(length(phone) between 6 and 40),
 evidence text not null check(length(evidence) between 20 and 3000), status text not null default 'pending' check(status in ('pending','approved','rejected')),
 review_note text, created_at timestamptz not null default now(), reviewed_at timestamptz, reviewed_by uuid references auth.users(id) on delete set null
);
create unique index farm_claims_pending_idx on public.farm_claims(farm_id,user_id) where status='pending';
alter table public.farm_claims enable row level security;
alter table public.farm_memberships enable row level security;
revoke all on public.farm_claims,public.farm_memberships from anon,authenticated;
grant select on public.farm_claims,public.farm_memberships to authenticated;
create function public.is_portal_admin() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from private.portal_admins where user_id=auth.uid()); $$;
create function public.can_manage_farm(p_farm_id text) returns boolean language sql stable security definer set search_path='' as $$ select auth.uid() is not null and (public.is_portal_admin() or exists(select 1 from public.farm_memberships where farm_id=p_farm_id and user_id=auth.uid())); $$;
revoke all on function public.is_portal_admin(),public.can_manage_farm(text) from public,anon;
grant execute on function public.is_portal_admin(),public.can_manage_farm(text) to authenticated;
create policy claims_own_or_admin on public.farm_claims for select to authenticated using(user_id=auth.uid() or public.is_portal_admin());
create policy memberships_own_or_admin on public.farm_memberships for select to authenticated using(user_id=auth.uid() or public.is_portal_admin());
alter table public.farms add column owner_profile_updated_at timestamptz, add column gallery_managed boolean not null default false;

create function public.request_farm_claim(p_farm_id text,p_name text,p_phone text,p_evidence text) returns uuid language plpgsql security definer set search_path='' as $$
declare v_email text; v_id uuid;
begin
 select email into v_email from auth.users where id=auth.uid() and email_confirmed_at is not null;
 if v_email is null then raise exception 'Bekræft din e-mail først.'; end if;
 -- Serialize requests per applicant to enforce the outstanding-claim limit.
 perform 1 from auth.users where id=auth.uid() for update;
 if (select count(*) from public.farm_claims where user_id=auth.uid() and status='pending')>=3 then raise exception 'Du kan højst have tre ansøgninger under behandling.'; end if;
 if not exists(select 1 from public.farms where id=p_farm_id and published) then raise exception 'Gårdbutikken findes ikke.'; end if;
 if exists(select 1 from public.farm_memberships where farm_id=p_farm_id) then raise exception 'Gårdbutikken har allerede en ejer. Kontakt info@dingaardbutik.dk.'; end if;
 insert into public.farm_claims(farm_id,user_id,contact_name,contact_email,phone,evidence) values(p_farm_id,auth.uid(),btrim(p_name),v_email,btrim(p_phone),btrim(p_evidence)) returning id into v_id;
 return v_id;
end $$;
create function public.review_farm_claim(p_claim_id uuid,p_approve boolean,p_note text default '') returns void language plpgsql security definer set search_path='' as $$
declare c public.farm_claims;
begin
 if not public.is_portal_admin() then raise exception 'Ingen administratoradgang.'; end if;
 if length(p_note)>2000 then raise exception 'Beskeden er for lang.'; end if;
 -- Lock farm before claim so two concurrent approvals cannot transfer ownership.
 perform 1 from public.farms where id=(select farm_id from public.farm_claims where id=p_claim_id) for update;
 select * into c from public.farm_claims where id=p_claim_id for update;
 if not found or c.status<>'pending' then raise exception 'Ansøgningen er allerede behandlet eller findes ikke.'; end if;
 if p_approve then
  if exists(select 1 from public.farm_memberships where farm_id=c.farm_id) then raise exception 'Gården har allerede en ejer.'; end if;
  insert into public.farm_memberships(farm_id,user_id) values(c.farm_id,c.user_id);
  update public.farm_claims set status='rejected',review_note='En anden ansøgning er godkendt. Kontakt os, hvis det er forkert.',reviewed_at=now(),reviewed_by=auth.uid() where farm_id=c.farm_id and status='pending' and id<>c.id;
 end if;
 update public.farm_claims set status=case when p_approve then 'approved' else 'rejected' end,review_note=p_note,reviewed_at=now(),reviewed_by=auth.uid() where id=c.id;
 insert into private.portal_audit(actor,farm_id,action,before_data) values(auth.uid(),c.farm_id,case when p_approve then 'approve_claim' else 'reject_claim' end,to_jsonb(c));
end $$;
create function public.revoke_farm_access(p_farm_id text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_portal_admin() then raise exception 'Ingen administratoradgang.'; end if;
 perform 1 from public.farms where id=p_farm_id for update;
 insert into private.portal_audit(actor,farm_id,action,before_data) select auth.uid(),p_farm_id,'revoke_access',to_jsonb(m) from public.farm_memberships m where farm_id=p_farm_id;
 delete from public.farm_memberships where farm_id=p_farm_id;
end $$;
create function public.save_farm_profile(p_farm_id text,p_intro text,p_paragraphs text[],p_phone text,p_website text,p_hours text,p_expected_updated_at timestamptz) returns void language plpgsql security definer set search_path='' as $$
declare v_time timestamptz; v_content jsonb;
begin
 perform 1 from public.farms where id=p_farm_id for update;
 if not public.can_manage_farm(p_farm_id) then raise exception 'Du har ikke adgang til denne gård.'; end if;
 if length(btrim(p_intro)) not between 10 and 600 or coalesce(array_length(p_paragraphs,1),0)>20 or length(array_to_string(p_paragraphs,E'\n'))>12000 or length(p_phone)>40 or length(p_hours)>2000 or length(p_website)>500 or (p_website<>'' and p_website !~ '^https?://[[:alnum:]]([[:alnum:].-]*[[:alnum:]])?([:][0-9]{1,5})?([/?#][^[:space:]]*)?$') then raise exception 'Kontrollér felternes længde og hjemmesidens adresse.'; end if;
 select updated_at,to_jsonb(fc) into v_time,v_content from public.farm_content fc where farm_id=p_farm_id;
 if v_time is distinct from p_expected_updated_at then raise exception 'Profilen er ændret siden du åbnede den. Genindlæs siden før du gemmer.'; end if;
 insert into private.portal_audit(actor,farm_id,action,before_data) select auth.uid(),p_farm_id,'save_profile',jsonb_build_object('farm',to_jsonb(f),'content',v_content) from public.farms f where id=p_farm_id;
 if (select opening_hours_note from public.farms where id=p_farm_id) is distinct from nullif(p_hours,'') then
  insert into private.portal_audit(actor,farm_id,action,before_data) select auth.uid(),p_farm_id,'replace_opening_hours',coalesce(jsonb_agg(to_jsonb(h)),'[]'::jsonb) from public.farm_opening_hours h where farm_id=p_farm_id;
  delete from public.farm_opening_hours where farm_id=p_farm_id;
  update public.farms set opening_hours_source_name='Gårdbutikkens profiladministrator',opening_hours_source_url=null,opening_hours_checked_at=current_date where id=p_farm_id;
 end if;
 update public.farms set description=p_intro,phone=nullif(p_phone,''),website_url=nullif(p_website,''),opening_hours_note=nullif(p_hours,''),owner_profile_updated_at=now() where id=p_farm_id;
 insert into public.farm_content(farm_id,intro,paragraphs) values(p_farm_id,p_intro,p_paragraphs) on conflict(farm_id) do update set intro=excluded.intro,paragraphs=excluded.paragraphs;
end $$;

alter table public.farm_images add column width integer check(width between 1 and 20000), add column height integer check(height between 1 and 20000);

-- Owner photos use a dedicated bucket; existing editorial storage is untouched.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('owner-farm-images','owner-farm-images',true,2097152,array['image/webp']) on conflict(id) do nothing;
create function public.can_upload_farm_image(p_path text) returns boolean language plpgsql security definer set search_path='' as $$
declare v_farm text:=split_part(p_path,'/',1);
begin
 if not public.can_manage_farm(v_farm) then return false;end if;
 perform 1 from public.farms where id=v_farm for update;
 return (select count(*)<8 from public.farm_images where farm_id=v_farm) and (select count(*)<8 from storage.objects where bucket_id='owner-farm-images' and split_part(name,'/',1)=v_farm);
end $$;
revoke all on function public.can_upload_farm_image(text) from public,anon;
grant execute on function public.can_upload_farm_image(text) to authenticated;
create policy owner_image_insert on storage.objects for insert to authenticated with check(bucket_id='owner-farm-images' and public.can_upload_farm_image(name) and name ~ '^[a-z0-9-]+/[a-f0-9-]+\.webp$');
create policy owner_image_delete on storage.objects for delete to authenticated using(bucket_id='owner-farm-images' and public.can_manage_farm((storage.foldername(name))[1]));
create policy owner_image_select on storage.objects for select to authenticated using(bucket_id='owner-farm-images' and public.can_manage_farm((storage.foldername(name))[1]));
create function public.add_farm_image(p_farm_id text,p_path text,p_alt text,p_url text,p_width integer,p_height integer) returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.farms where id=p_farm_id for update;
 if not public.can_manage_farm(p_farm_id) then raise exception 'Du har ikke adgang til denne gård.'; end if;
 if (select count(*) from public.farm_images where farm_id=p_farm_id)>=8 then raise exception 'Der er plads til højst 8 billeder.'; end if;
 if p_path not like p_farm_id||'/%' or not exists(select 1 from storage.objects where bucket_id='owner-farm-images' and name=p_path) or p_url <> 'https://twwybampjkjbqvdmyhgf.supabase.co/storage/v1/object/public/owner-farm-images/'||p_path or length(p_alt) not between 2 and 200 or p_width is null or p_height is null or p_width not between 1 and 1600 or p_height not between 1 and 1600 then raise exception 'Ugyldigt billede.'; end if;
 insert into public.farm_images(farm_id,url,alt_text,sort_order,width,height) select p_farm_id,p_url,p_alt,coalesce(max(sort_order)+1,0),p_width,p_height from public.farm_images where farm_id=p_farm_id;
 update public.farms set gallery_managed=true where id=p_farm_id;
 insert into private.portal_audit(actor,farm_id,action) values(auth.uid(),p_farm_id,'add_image');
end $$;
create function public.remove_farm_image(p_farm_id text,p_image_id uuid) returns text language plpgsql security definer set search_path='' as $$
declare v_url text;
begin
 perform 1 from public.farms where id=p_farm_id for update;
 if not public.can_manage_farm(p_farm_id) then raise exception 'Du har ikke adgang til denne gård.'; end if;
 insert into private.portal_audit(actor,farm_id,action,before_data) select auth.uid(),p_farm_id,'remove_image',to_jsonb(i) from public.farm_images i where id=p_image_id and farm_id=p_farm_id;
 delete from public.farm_images where id=p_image_id and farm_id=p_farm_id returning url into v_url;
 update public.farms set gallery_managed=true where id=p_farm_id;
 return v_url;
end $$;
create function public.reorder_farm_images(p_farm_id text,p_ids uuid[]) returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.farms where id=p_farm_id for update;
 if not public.can_manage_farm(p_farm_id) then raise exception 'Du har ikke adgang til denne gård.'; end if;
 if cardinality(p_ids)<>(select count(*) from public.farm_images where farm_id=p_farm_id) or cardinality(p_ids)<>(select count(distinct x) from unnest(p_ids) x) or exists(select 1 from unnest(p_ids) x where not exists(select 1 from public.farm_images where id=x and farm_id=p_farm_id)) then raise exception 'Billederne har ændret sig. Genindlæs siden.'; end if;
 update public.farm_images i set sort_order=x.n-1 from unnest(p_ids) with ordinality x(id,n) where i.id=x.id and i.farm_id=p_farm_id;
 update public.farms set gallery_managed=true where id=p_farm_id;
end $$;
revoke all on function public.request_farm_claim(text,text,text,text),public.review_farm_claim(uuid,boolean,text),public.revoke_farm_access(text),public.save_farm_profile(text,text,text[],text,text,text,timestamptz),public.add_farm_image(text,text,text,text,integer,integer),public.remove_farm_image(text,uuid),public.reorder_farm_images(text,uuid[]) from public,anon;
grant execute on function public.request_farm_claim(text,text,text,text),public.review_farm_claim(uuid,boolean,text),public.revoke_farm_access(text),public.save_farm_profile(text,text,text[],text,text,text,timestamptz),public.add_farm_image(text,text,text,text,integer,integer),public.remove_farm_image(text,uuid),public.reorder_farm_images(text,uuid[]) to authenticated;
notify pgrst,'reload schema';
commit;
