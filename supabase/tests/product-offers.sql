
begin;
create or replace function pg_temp.assert_true(ok boolean,label text) returns void language plpgsql as $$begin if ok is distinct from true then raise exception 'FAIL: %',label;end if;end$$;
create or replace function pg_temp.expect_error(stmt text,pattern text) returns void language plpgsql as $$
declare message text;
begin
 begin execute stmt;exception when others then get stacked diagnostics message=MESSAGE_TEXT;end;
 if message is null or message !~ pattern then raise exception 'Unexpected result (%): %',stmt,message;end if;
end$$;
insert into auth.users(id,email,email_confirmed_at,encrypted_password) values
('20000000-0000-4000-8000-000000000001','products-owner@portal-test.invalid',now(),'hash'),
('20000000-0000-4000-8000-000000000002','products-other@portal-test.invalid',now(),null),
('20000000-0000-4000-8000-000000000003','products-admin@portal-test.invalid',now(),null);
insert into private.portal_admins values('20000000-0000-4000-8000-000000000003');
insert into public.farms(id,kind,name,description,region_id,address,postal_code,city,latitude,longitude,published) values
('products-test-a','farm','Products A','Test farm','nordjylland','Testvej 1','9000','Testby',57,10,true),
('products-test-b','farm','Products B','Test farm','nordjylland','Testvej 2','9000','Testby',57,10,true);
insert into public.farm_memberships(farm_id,user_id) values('products-test-a','20000000-0000-4000-8000-000000000001');

insert into storage.objects(bucket_id,name) values('farm-product-images','products-test-a/30000000-0000-4000-8000-000000000001/test.webp');
create function pg_temp.save_offer(offer boolean,previous integer,price integer default 2000) returns void language plpgsql as $$
declare stamp timestamptz;
begin
 select updated_at into stamp from public.farm_products where id='30000000-0000-4000-8000-000000000001';
 perform public.save_farm_product_with_offer('products-test-a','30000000-0000-4000-8000-000000000001','Gulerødder',price,500,'g','products-test-a/30000000-0000-4000-8000-000000000001/test.webp',array['gulerodder'],true,stamp,offer,previous);
end $$;
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select pg_temp.save_offer(true,null);
select pg_temp.assert_true((select is_on_offer and previous_price_ore is null from public.farm_products),'offer without a before price');
select pg_temp.save_offer(true,3500);
select pg_temp.assert_true((select is_on_offer and previous_price_ore=3500 and price_ore=2000 from public.farm_products),'before price persisted in ore');
select pg_temp.expect_error($q$select pg_temp.save_offer(true,2000)$q$,'Førprisen');
select pg_temp.expect_error($q$select pg_temp.save_offer(true,1999)$q$,'Førprisen');
select pg_temp.expect_error($q$select pg_temp.save_offer(true,100000001)$q$,'Førprisen');
select pg_temp.expect_error($q$select pg_temp.save_offer(null,3500)$q$,'Udfyld');
select pg_temp.assert_true((select previous_price_ore=3500 and price_ore=2000 from public.farm_products),'invalid save is atomic');
select public.save_farm_product('products-test-a',id,'Gulerødder',1800,500,'g',image_path,category_ids,true,updated_at) from public.farm_products;
select pg_temp.assert_true((select is_on_offer and previous_price_ore=3500 from public.farm_products),'legacy save preserves offer fields');
select pg_temp.save_offer(false,3500,4000);
select pg_temp.assert_true((select not is_on_offer and previous_price_ore is null and price_ore=4000 from public.farm_products),'disabling offer clears price even when current price rises');
select pg_temp.save_offer(true,3500);
select pg_temp.expect_error($q$select public.save_farm_product_with_offer('products-test-a','30000000-0000-4000-8000-000000000001','Stale',2000,500,'g','products-test-a/30000000-0000-4000-8000-000000000001/test.webp',array['gulerodder'],true,null,false,null)$q$,'Produktet er ændret');
select public.save_farm_product_with_offer('products-test-a',id,'Rå mælk',2000,1,'l',image_path,array['raa-maelk','gedemaelk'],true,updated_at,true,null) from public.farm_products;
select pg_temp.assert_true((select category_ids @> array['raa-maelk'] and is_on_offer from public.farm_products),'raw milk can be saved as a product category with an offer');
select pg_temp.save_offer(true,3500);
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000002',true);
select pg_temp.expect_error($q$select pg_temp.save_offer(false,null)$q$,'Du har ikke adgang');
set local role anon;
select pg_temp.assert_true((select is_on_offer and previous_price_ore=3500 from public.farm_products),'website and app can read offer fields');
select pg_temp.assert_true(not has_function_privilege('anon','public.save_farm_product_with_offer(text,uuid,text,integer,numeric,text,text,text[],boolean,timestamptz,boolean,integer)','execute'),'anonymous offer writes denied');
reset role;
rollback;
select 'PASS: optional before price, validation, clearing offers, legacy compatibility, stale writes and public/owner permissions' as test_result;
