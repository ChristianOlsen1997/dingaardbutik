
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
-- Pre-stage 4 uploads to exercise the product limit independently from storage's policy.
insert into storage.objects(bucket_id,name)
select 'farm-product-images','products-test-a/30000000-0000-4000-8000-'||lpad(i::text,12,'0')||'/10000000-0000-4000-8000-000000000001.webp' from generate_series(1,4) i;
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select pg_temp.assert_true(public.has_portal_password(),'password exists for current user only');
select pg_temp.assert_true(public.farm_product_limit('products-test-a')=3,'default product limit');
select pg_temp.expect_error($q$insert into private.farm_product_plans values('products-test-a',25)$q$,'permission denied');
select pg_temp.expect_error($q$insert into public.farm_products(id) values(gen_random_uuid())$q$,'permission denied');
select pg_temp.expect_error($q$select public.save_farm_product('products-test-b',gen_random_uuid(),'No access',100,1,'g','bad',array['gulerodder'],true,null)$q$,'Du har ikke adgang');
select pg_temp.expect_error($q$select public.save_farm_product('products-test-a','30000000-0000-4000-8000-000000000001','Gulerødder',2500,500,'g','bad',array['made-up'],true,null)$q$,'varekategorier');
select pg_temp.expect_error($q$select public.save_farm_product('products-test-a','30000000-0000-4000-8000-000000000001','Gulerødder',2500,500,'g','products-test-b/30000000-0000-4000-8000-000000000001/a.webp',array['gulerodder'],true,null)$q$,'Upload et billede');
select pg_temp.expect_error($q$select public.save_farm_product('products-test-a','30000000-0000-4000-8000-000000000001','Gulerødder',-1,500,'g','products-test-a/30000000-0000-4000-8000-000000000001/10000000-0000-4000-8000-000000000001.webp',array['gulerodder'],true,null)$q$,'check constraint');
select public.save_farm_product('products-test-a',('30000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,'Gulerødder '||i,2500,500,'g','products-test-a/30000000-0000-4000-8000-'||lpad(i::text,12,'0')||'/10000000-0000-4000-8000-000000000001.webp',array['gulerodder'],i<3,null) from generate_series(1,3) i;
select pg_temp.assert_true((select count(*)=3 from public.farm_products),'owner sees all three including hidden');
select pg_temp.expect_error($q$select public.save_farm_product('products-test-a','30000000-0000-4000-8000-000000000004','Fourth',2500,500,'g','products-test-a/30000000-0000-4000-8000-000000000004/10000000-0000-4000-8000-000000000001.webp',array['gulerodder'],true,null)$q$,'grænsen på 3');
select pg_temp.assert_true(not public.can_upload_product_image('products-test-a/30000000-0000-4000-8000-000000000005/a.webp'),'upload blocked above product limit');
select pg_temp.expect_error($q$select public.save_farm_product('products-test-a','30000000-0000-4000-8000-000000000001','Stale',2500,500,'g','products-test-a/30000000-0000-4000-8000-000000000001/10000000-0000-4000-8000-000000000001.webp',array['gulerodder'],true,null)$q$,'Produktet er ændret');
-- Referenced image cannot be deleted while product uses it.
delete from storage.objects where bucket_id='farm-product-images' and name like '%000000000001/10000000%';
select pg_temp.assert_true(exists(select 1 from storage.objects where name='products-test-a/30000000-0000-4000-8000-000000000001/10000000-0000-4000-8000-000000000001.webp'),'referenced image retained');
insert into storage.objects(bucket_id,name) values('farm-product-images','products-test-a/30000000-0000-4000-8000-000000000001/b.webp');
select public.save_farm_product('products-test-a',id,'Gulerødder opdateret',3000,1,'kg','products-test-a/30000000-0000-4000-8000-000000000001/b.webp',array['gulerodder'],true,updated_at) from public.farm_products where id='30000000-0000-4000-8000-000000000001';
delete from storage.objects where name='products-test-a/30000000-0000-4000-8000-000000000001/10000000-0000-4000-8000-000000000001.webp';
select pg_temp.assert_true(not exists(select 1 from storage.objects where name='products-test-a/30000000-0000-4000-8000-000000000001/10000000-0000-4000-8000-000000000001.webp'),'replaced image can be cleaned');
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000002',true);
select pg_temp.assert_true(not public.has_portal_password(),'password status scoped to requester');
select pg_temp.assert_true((select count(*)=2 from public.farm_products),'other users only see available products');
select pg_temp.expect_error($q$select public.remove_farm_product('products-test-a','30000000-0000-4000-8000-000000000001',null)$q$,'Du har ikke adgang');
select pg_temp.expect_error($q$insert into storage.objects(bucket_id,name) values('farm-product-images','products-test-a/30000000-0000-4000-8000-000000000001/c.webp')$q$,'row-level security');
set local role anon;
select pg_temp.assert_true((select count(*)=2 from public.farm_products),'anonymous visitors see available products');
select pg_temp.assert_true(not has_function_privilege('anon','public.has_portal_password()','execute'),'anonymous password status denied');
select pg_temp.assert_true(not has_function_privilege('anon','public.save_farm_product(text,uuid,text,integer,numeric,text,text,text[],boolean,timestamptz)','execute'),'anonymous mutation denied');
reset role;
update public.farms set published=false where id='products-test-a';
set local role anon;
select pg_temp.assert_true((select count(*)=0 from public.farm_products),'unpublished farm products hidden');
reset role;
update public.farms set published=true where id='products-test-a';
insert into private.farm_product_plans values('products-test-a',25);
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select pg_temp.assert_true(public.farm_product_limit('products-test-a')=25,'pro limit enforced by private plan');
select public.save_farm_product('products-test-a','30000000-0000-4000-8000-000000000004','Fourth',2500,500,'g','products-test-a/30000000-0000-4000-8000-000000000004/10000000-0000-4000-8000-000000000001.webp',array['gulerodder'],true,null);
select pg_temp.expect_error($q$select public.remove_farm_product('products-test-a','30000000-0000-4000-8000-000000000004',null)$q$,'Produktet er ændret');
select public.remove_farm_product('products-test-a',id,updated_at) from public.farm_products where id='30000000-0000-4000-8000-000000000004';
select pg_temp.assert_true((select count(*)=3 from public.farm_products),'product delete successful');
reset role;
insert into public.farm_images(id,farm_id,url,alt_text,sort_order) values('40000000-0000-4000-8000-000000000001','products-test-a','https://example.com/image.jpg','Before',0);
set local role authenticated;
select public.update_farm_image_caption('products-test-a','40000000-0000-4000-8000-000000000001','Ny billedtekst');
select pg_temp.assert_true((select caption='Ny billedtekst' and alt_text='Ny billedtekst' from public.farm_images where id='40000000-0000-4000-8000-000000000001'),'caption shared with public clients');
select pg_temp.expect_error($q$select public.update_farm_image_caption('products-test-b','40000000-0000-4000-8000-000000000001','Unauthorized')$q$,'Du har ikke adgang');
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000003',true);
select public.update_farm_image_caption('products-test-a','40000000-0000-4000-8000-000000000001','Admin caption');
select pg_temp.assert_true((select count(*)=3 from public.farm_products),'admin sees products including hidden');
reset role;
rollback;
select 'PASS: product limits, ownership, public visibility, image replacement/deletion, categories, stale writes and captions' as test_result;
