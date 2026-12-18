begin;
-- A bounded upload slot lets owners replace a photo even at/above the plan limit.
create or replace function public.can_upload_farm_image_replacement(p_path text) returns boolean language plpgsql security definer set search_path='' as $$
declare v_farm text:=split_part(p_path,'/',1); v_capacity integer;
begin
 if p_path is null or p_path !~ '^[a-z0-9-]+/replace/[a-f0-9-]{36}/[a-f0-9-]{36}\.webp$' then return false; end if;
 if not public.can_manage_farm(v_farm) then return false; end if;
 perform 1 from public.farms where id=v_farm for update;
 if not exists(select 1 from public.farm_images where farm_id=v_farm and id::text=split_part(p_path,'/',3)) then return false; end if;
 v_capacity:=greatest(public.farm_image_limit(v_farm),(select count(*)::integer from public.farm_images where farm_id=v_farm))+1;
 return (select count(*)<v_capacity from storage.objects where bucket_id='owner-farm-images' and split_part(name,'/',1)=v_farm);
end $$;
revoke all on function public.can_upload_farm_image_replacement(text) from public,anon;
grant execute on function public.can_upload_farm_image_replacement(text) to authenticated;
drop policy if exists owner_image_replacement_insert on storage.objects;
create policy owner_image_replacement_insert on storage.objects for insert to authenticated with check(bucket_id='owner-farm-images' and public.can_upload_farm_image_replacement(name));

create or replace function public.replace_farm_image(p_farm_id text,p_image_id uuid,p_path text,p_alt text,p_url text,p_width integer,p_height integer,p_expected_url text,p_expected_caption text) returns text language plpgsql security definer set search_path='' as $$
declare old public.farm_images;
begin
 perform 1 from public.farms where id=p_farm_id for update;
 if not public.can_manage_farm(p_farm_id) then raise exception 'Du har ikke adgang til denne gård.'; end if;
 select * into old from public.farm_images where id=p_image_id and farm_id=p_farm_id for update;
 if not found then raise exception 'Billedet findes ikke på denne gård.'; end if;
 if old.url is distinct from p_expected_url or coalesce(old.caption,old.alt_text) is distinct from p_expected_caption then raise exception 'Billedet er ændret. Genindlæs siden før du gemmer.'; end if;
 if p_path is null or p_path not like p_farm_id||'/replace/'||p_image_id::text||'/%'
  or not exists(select 1 from storage.objects where bucket_id='owner-farm-images' and name=p_path)
  or p_url is null or p_url <> 'https://twwybampjkjbqvdmyhgf.supabase.co/storage/v1/object/public/owner-farm-images/'||p_path
  or p_alt is null or length(btrim(p_alt)) not between 2 and 200
  or p_width is null or p_height is null or p_width not between 1 and 1600 or p_height not between 1 and 1600 then raise exception 'Ugyldigt billede.'; end if;
 insert into private.portal_audit(actor,farm_id,action,before_data) values(auth.uid(),p_farm_id,'replace_image',to_jsonb(old));
 update public.farm_images set url=p_url,alt_text=btrim(p_alt),caption=btrim(p_alt),width=p_width,height=p_height where id=p_image_id and farm_id=p_farm_id;
 update public.farms set gallery_managed=true where id=p_farm_id;
 return old.url;
end $$;
revoke all on function public.replace_farm_image(text,uuid,text,text,text,integer,integer,text,text) from public,anon;
grant execute on function public.replace_farm_image(text,uuid,text,text,text,integer,integer,text,text) to authenticated;
notify pgrst,'reload schema';
commit;
