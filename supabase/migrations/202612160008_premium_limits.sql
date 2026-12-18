-- One trusted plan source for products, profile photos and product-search priority.
-- Existing galleries are preserved when an account is above its new limit.
begin;
create function public.premium_status(f public.farms) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.farms p join private.farm_product_plans plan on plan.farm_id=p.id where p.id=f.id and p.published and plan.product_limit=25);
$$;
revoke all on function public.premium_status(public.farms) from public;
grant execute on function public.premium_status(public.farms) to anon,authenticated;
create function public.farm_image_limit(p_farm_id text) returns integer language plpgsql stable security definer set search_path='' as $$
begin
 if not public.can_manage_farm(p_farm_id) then raise exception 'Du har ikke adgang til denne gård.'; end if;
 return case when exists(select 1 from private.farm_product_plans where farm_id=p_farm_id and product_limit=25) then 10 else 4 end;
end $$;
revoke all on function public.farm_image_limit(text) from public,anon;
grant execute on function public.farm_image_limit(text) to authenticated;
create or replace function public.can_upload_farm_image(p_path text) returns boolean language plpgsql security definer set search_path='' as $$
declare v_farm text:=split_part(p_path,'/',1); v_limit integer;
begin
 if not public.can_manage_farm(v_farm) then return false;end if;
 perform 1 from public.farms where id=v_farm for update;
 v_limit:=public.farm_image_limit(v_farm);
 return (select count(*)<v_limit from public.farm_images where farm_id=v_farm) and (select count(*)<v_limit from storage.objects where bucket_id='owner-farm-images' and split_part(name,'/',1)=v_farm);
end $$;
create or replace function public.add_farm_image(p_farm_id text,p_path text,p_alt text,p_url text,p_width integer,p_height integer) returns void language plpgsql security definer set search_path='' as $$
declare v_limit integer;
begin
 perform 1 from public.farms where id=p_farm_id for update;
 if not public.can_manage_farm(p_farm_id) then raise exception 'Du har ikke adgang til denne gård.'; end if;
 v_limit:=public.farm_image_limit(p_farm_id);
 if (select count(*) from public.farm_images where farm_id=p_farm_id)>=v_limit then raise exception 'Der er plads til højst % billeder på dit abonnement.',v_limit; end if;
 if p_path not like p_farm_id||'/%' or not exists(select 1 from storage.objects where bucket_id='owner-farm-images' and name=p_path) or p_url <> 'https://twwybampjkjbqvdmyhgf.supabase.co/storage/v1/object/public/owner-farm-images/'||p_path or length(p_alt) not between 2 and 200 or p_width is null or p_height is null or p_width not between 1 and 1600 or p_height not between 1 and 1600 then raise exception 'Ugyldigt billede.'; end if;
 insert into public.farm_images(farm_id,url,alt_text,sort_order,width,height) select p_farm_id,p_url,p_alt,coalesce(max(sort_order)+1,0),p_width,p_height from public.farm_images where farm_id=p_farm_id;
 update public.farms set gallery_managed=true where id=p_farm_id;
 insert into private.portal_audit(actor,farm_id,action) values(auth.uid(),p_farm_id,'add_image');
end $$;
notify pgrst,'reload schema';
commit;
