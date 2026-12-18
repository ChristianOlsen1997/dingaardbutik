begin;
-- Keep existing products and the legacy save RPC compatible with older clients.
alter table public.farm_products add column if not exists is_on_offer boolean not null default false;
alter table public.farm_products add column if not exists previous_price_ore integer;
alter table public.farm_products drop constraint if exists farm_products_offer_price_check;
alter table public.farm_products add constraint farm_products_offer_price_check check (
 previous_price_ore is null or (is_on_offer and previous_price_ore>price_ore and previous_price_ore<=100000000)
);

create or replace function public.save_farm_product_with_offer(p_farm_id text,p_id uuid,p_name text,p_price_ore integer,p_quantity numeric,p_unit text,p_image_path text,p_category_ids text[],p_available boolean,p_expected_updated_at timestamptz,p_is_on_offer boolean,p_previous_price_ore integer) returns void language plpgsql security definer set search_path='' as $$
declare old public.farm_products; v_exists boolean; v_limit integer;
begin
 perform 1 from public.farms where id=p_farm_id for update;
 if not public.can_manage_farm(p_farm_id) then raise exception 'Du har ikke adgang til denne gård.'; end if;
 if p_id is null or p_name is null or p_price_ore is null or p_quantity is null or p_unit is null or p_image_path is null or p_category_ids is null or p_available is null or p_is_on_offer is null then raise exception 'Udfyld alle produktfelter.'; end if;
 if p_is_on_offer and p_previous_price_ore is not null and (p_previous_price_ore<=p_price_ore or p_previous_price_ore>100000000) then raise exception 'Førprisen skal være højere end tilbudsprisen og højst 1.000.000 kr.'; end if;
 select * into old from public.farm_products where id=p_id;
 v_exists:=found;
 if v_exists and old.farm_id<>p_farm_id then raise exception 'Du har ikke adgang til dette produkt.'; end if;
 if (v_exists and old.updated_at is distinct from p_expected_updated_at) or (not v_exists and p_expected_updated_at is not null) then raise exception 'Produktet er ændret. Genindlæs siden før du gemmer.'; end if;
 v_limit:=public.farm_product_limit(p_farm_id);
 if not v_exists and (select count(*) from public.farm_products where farm_id=p_farm_id)>=v_limit then raise exception 'Du har nået grænsen på % produkter.',v_limit; end if;
 if cardinality(p_category_ids) not between 1 and 8 or array_position(p_category_ids,null) is not null or cardinality(p_category_ids)<>(select count(distinct x) from unnest(p_category_ids) x) or exists(select 1 from unnest(p_category_ids) x where not exists(select 1 from public.product_categories where id=x)) then raise exception 'Vælg 1–8 gyldige varekategorier.'; end if;
 if p_image_path not like p_farm_id||'/'||p_id::text||'/%' or not exists(select 1 from storage.objects where bucket_id='farm-product-images' and name=p_image_path) then raise exception 'Upload et billede til dette produkt.'; end if;
 insert into private.portal_audit(actor,farm_id,action,before_data) values(auth.uid(),p_farm_id,case when v_exists then 'edit_product' else 'add_product' end,to_jsonb(old));
 insert into public.farm_products(id,farm_id,name,price_ore,quantity,unit,image_path,category_ids,is_available,is_on_offer,previous_price_ore)
 values(p_id,p_farm_id,btrim(p_name),p_price_ore,p_quantity,p_unit,p_image_path,p_category_ids,p_available,p_is_on_offer,case when p_is_on_offer then p_previous_price_ore else null end)
 on conflict(id) do update set name=excluded.name,price_ore=excluded.price_ore,quantity=excluded.quantity,unit=excluded.unit,image_path=excluded.image_path,category_ids=excluded.category_ids,is_available=excluded.is_available,is_on_offer=excluded.is_on_offer,previous_price_ore=excluded.previous_price_ore,updated_at=clock_timestamp();
end $$;

revoke all on function public.save_farm_product_with_offer(text,uuid,text,integer,numeric,text,text,text[],boolean,timestamptz,boolean,integer) from public,anon;
grant execute on function public.save_farm_product_with_offer(text,uuid,text,integer,numeric,text,text,text[],boolean,timestamptz,boolean,integer) to authenticated;
notify pgrst,'reload schema';
commit;
