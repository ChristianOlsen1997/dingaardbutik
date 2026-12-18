-- Owner product catalogue and password setup; existing public profiles are preserved.
begin;
create table public.product_categories(id text primary key, label text not null, group_name text not null);
alter table public.product_categories enable row level security;
revoke all on public.product_categories from public,anon,authenticated;
grant select on public.product_categories to anon,authenticated;
create policy product_categories_read on public.product_categories for select to anon,authenticated using(true);
insert into public.product_categories(id,label,group_name) values
('gulerodder','Gulerødder','Grøntsager'),
('kartofler','Kartofler','Grøntsager'),
('kaal','Kål','Grøntsager'),
('loeg','Løg','Grøntsager'),
('tomater','Tomater','Grøntsager'),
('agurker','Agurker','Grøntsager'),
('salat','Salat','Grøntsager'),
('rodfrugter','Rodfrugter','Grøntsager'),
('graeskar','Græskar','Grøntsager'),
('andre-grontsager','Andre grøntsager','Grøntsager'),
('aebler','Æbler','Frugt og bær'),
('paerer','Pærer','Frugt og bær'),
('jordbaer','Jordbær','Frugt og bær'),
('baer','Andre bær','Frugt og bær'),
('anden-frugt','Anden frugt','Frugt og bær'),
('oksekoed','Oksekød','Kød og æg'),
('svinekoed','Svinekød','Kød og æg'),
('lam','Lam','Kød og æg'),
('gedekoed','Gedekød','Kød og æg'),
('kylling','Kylling','Kød og æg'),
('andet-fjerkrae','Andet fjerkræ','Kød og æg'),
('vildt','Vildt','Kød og æg'),
('aeg','Æg','Kød og æg'),
('paalaeg','Pålæg','Kød og æg'),
('komaelk','Komælk','Mælk og ost'),
('gedemaelk','Gedemælk','Mælk og ost'),
('faaremaelk','Fåremælk','Mælk og ost'),
('ost','Ost','Mælk og ost'),
('yoghurt','Yoghurt','Mælk og ost'),
('smoer','Smør','Mælk og ost'),
('is','Is','Mælk og ost'),
('honning','Honning','Spisekammer'),
('mel','Mel','Spisekammer'),
('broed','Brød','Spisekammer'),
('marmelade','Marmelade','Spisekammer'),
('saft','Saft og most','Spisekammer'),
('olie','Olie','Spisekammer'),
('krydderurter','Krydderurter','Spisekammer'),
('andre-varer','Andre varer','Spisekammer');

create table private.farm_product_plans(farm_id text primary key references public.farms(id) on delete cascade, product_limit integer not null check(product_limit in (3,25)));
revoke all on private.farm_product_plans from public,anon,authenticated;
create function public.farm_product_limit(p_farm_id text) returns integer language plpgsql stable security definer set search_path='' as $$
begin
 if not public.can_manage_farm(p_farm_id) then raise exception 'Du har ikke adgang til denne gård.'; end if;
 return coalesce((select product_limit from private.farm_product_plans where farm_id=p_farm_id),3);
end $$;

create table public.farm_products(
 id uuid primary key default gen_random_uuid(), farm_id text not null references public.farms(id) on delete cascade,
 name text not null check(length(btrim(name)) between 2 and 120),
 price_ore integer not null check(price_ore between 0 and 100000000),
 quantity numeric(10,3) not null check(quantity>0 and quantity<=1000000),
 unit text not null check(unit in ('g','kg','ml','l','stk')),
 image_path text not null,
 category_ids text[] not null check(cardinality(category_ids) between 1 and 8),
 is_available boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default clock_timestamp()
);
create index farm_products_farm_idx on public.farm_products(farm_id);
create index farm_products_categories_idx on public.farm_products using gin(category_ids) where is_available;
alter table public.farm_products enable row level security;
revoke all on public.farm_products from public,anon,authenticated;
grant select on public.farm_products to anon,authenticated;
create policy products_public on public.farm_products for select to anon,authenticated using(is_available and exists(select 1 from public.farms f where f.id=farm_id and f.published));
create policy products_owner on public.farm_products for select to authenticated using(public.can_manage_farm(farm_id));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('farm-product-images','farm-product-images',true,2097152,array['image/webp']);

create function public.can_upload_product_image(p_path text) returns boolean language plpgsql security definer set search_path='' as $$
declare v_farm text:=split_part(p_path,'/',1); v_product uuid; v_limit integer;
begin
 if p_path !~ '^[a-z0-9-]+/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/[a-f0-9-]+[.]webp$' then return false; end if;
 perform 1 from public.farms where id=v_farm for update;
 if not public.can_manage_farm(v_farm) then return false; end if;
 v_product:=split_part(p_path,'/',2)::uuid;
 v_limit:=public.farm_product_limit(v_farm);
 if exists(select 1 from public.farm_products where id=v_product and farm_id<>v_farm) then return false; end if;
 return (exists(select 1 from public.farm_products where id=v_product and farm_id=v_farm) or (select count(*)<v_limit from public.farm_products where farm_id=v_farm))
 and (select count(*)<v_limit*2 from storage.objects where bucket_id='farm-product-images' and split_part(name,'/',1)=v_farm);
end $$;
create policy product_image_insert on storage.objects for insert to authenticated with check(bucket_id='farm-product-images' and public.can_upload_product_image(name));
create policy product_image_select on storage.objects for select to authenticated using(bucket_id='farm-product-images' and public.can_manage_farm(split_part(name,'/',1)));
-- A referenced product image cannot be deleted independently of its product.
create policy product_image_delete on storage.objects for delete to authenticated using(bucket_id='farm-product-images' and public.can_manage_farm(split_part(name,'/',1)) and not exists(select 1 from public.farm_products where image_path=storage.objects.name));

create function public.save_farm_product(p_farm_id text,p_id uuid,p_name text,p_price_ore integer,p_quantity numeric,p_unit text,p_image_path text,p_category_ids text[],p_available boolean,p_expected_updated_at timestamptz) returns void language plpgsql security definer set search_path='' as $$
declare old public.farm_products; v_exists boolean; v_limit integer;
begin
 perform 1 from public.farms where id=p_farm_id for update;
 if not public.can_manage_farm(p_farm_id) then raise exception 'Du har ikke adgang til denne gård.'; end if;
 if p_id is null or p_name is null or p_price_ore is null or p_quantity is null or p_unit is null or p_image_path is null or p_category_ids is null or p_available is null then raise exception 'Udfyld alle produktfelter.'; end if;
 select * into old from public.farm_products where id=p_id;
 v_exists:=found;
 if v_exists and old.farm_id<>p_farm_id then raise exception 'Du har ikke adgang til dette produkt.'; end if;
 if (v_exists and old.updated_at is distinct from p_expected_updated_at) or (not v_exists and p_expected_updated_at is not null) then raise exception 'Produktet er ændret. Genindlæs siden før du gemmer.'; end if;
 v_limit:=public.farm_product_limit(p_farm_id);
 if not v_exists and (select count(*) from public.farm_products where farm_id=p_farm_id)>=v_limit then raise exception 'Du har nået grænsen på % produkter.',v_limit; end if;
 if cardinality(p_category_ids) not between 1 and 8 or array_position(p_category_ids,null) is not null or cardinality(p_category_ids)<>(select count(distinct x) from unnest(p_category_ids) x) or exists(select 1 from unnest(p_category_ids) x where not exists(select 1 from public.product_categories where id=x)) then raise exception 'Vælg 1–8 gyldige varekategorier.'; end if;
 if p_image_path not like p_farm_id||'/'||p_id::text||'/%' or not exists(select 1 from storage.objects where bucket_id='farm-product-images' and name=p_image_path) then raise exception 'Upload et billede til dette produkt.'; end if;
 insert into private.portal_audit(actor,farm_id,action,before_data) values(auth.uid(),p_farm_id,case when v_exists then 'edit_product' else 'add_product' end,to_jsonb(old));
 insert into public.farm_products(id,farm_id,name,price_ore,quantity,unit,image_path,category_ids,is_available)
 values(p_id,p_farm_id,btrim(p_name),p_price_ore,p_quantity,p_unit,p_image_path,p_category_ids,p_available)
 on conflict(id) do update set name=excluded.name,price_ore=excluded.price_ore,quantity=excluded.quantity,unit=excluded.unit,image_path=excluded.image_path,category_ids=excluded.category_ids,is_available=excluded.is_available,updated_at=clock_timestamp();
end $$;
create function public.remove_farm_product(p_farm_id text,p_id uuid,p_expected_updated_at timestamptz) returns text language plpgsql security definer set search_path='' as $$
declare old public.farm_products;
begin
 perform 1 from public.farms where id=p_farm_id for update;
 if not public.can_manage_farm(p_farm_id) then raise exception 'Du har ikke adgang til denne gård.'; end if;
 select * into old from public.farm_products where id=p_id and farm_id=p_farm_id;
 if not found or old.updated_at is distinct from p_expected_updated_at then raise exception 'Produktet er ændret. Genindlæs siden før du sletter.'; end if;
 insert into private.portal_audit(actor,farm_id,action,before_data) values(auth.uid(),p_farm_id,'remove_product',to_jsonb(old));
 delete from public.farm_products where id=p_id and farm_id=p_farm_id;
 return old.image_path;
end $$;
create function public.update_farm_image_caption(p_farm_id text,p_image_id uuid,p_caption text) returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.farms where id=p_farm_id for update;
 if not public.can_manage_farm(p_farm_id) then raise exception 'Du har ikke adgang til denne gård.'; end if;
 if p_caption is null or length(btrim(p_caption)) not between 2 and 200 then raise exception 'Billedteksten skal være 2–200 tegn.'; end if;
 insert into private.portal_audit(actor,farm_id,action,before_data) select auth.uid(),p_farm_id,'edit_caption',to_jsonb(i) from public.farm_images i where id=p_image_id and farm_id=p_farm_id;
 update public.farm_images set caption=btrim(p_caption),alt_text=btrim(p_caption) where id=p_image_id and farm_id=p_farm_id;
 if not found then raise exception 'Billedet findes ikke på denne gård.'; end if;
 update public.farms set gallery_managed=true where id=p_farm_id;
end $$;
create function public.has_portal_password() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.users where id=auth.uid() and length(encrypted_password)>0);
$$;
revoke all on function public.farm_product_limit(text),public.can_upload_product_image(text),public.save_farm_product(text,uuid,text,integer,numeric,text,text,text[],boolean,timestamptz),public.remove_farm_product(text,uuid,timestamptz),public.update_farm_image_caption(text,uuid,text),public.has_portal_password() from public,anon;
grant execute on function public.farm_product_limit(text),public.can_upload_product_image(text),public.save_farm_product(text,uuid,text,integer,numeric,text,text,text[],boolean,timestamptz),public.remove_farm_product(text,uuid,timestamptz),public.update_farm_image_caption(text,uuid,text),public.has_portal_password() to authenticated;
notify pgrst,'reload schema';
commit;
