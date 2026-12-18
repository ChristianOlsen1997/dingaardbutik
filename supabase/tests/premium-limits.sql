begin;
create or replace function pg_temp.assert_true(ok boolean,label text) returns void language plpgsql as $$begin if ok is distinct from true then raise exception 'FAIL: %',label;end if;end$$;
create or replace function pg_temp.expect_error(stmt text,pattern text) returns void language plpgsql as $$declare message text;begin begin execute stmt;exception when others then get stacked diagnostics message=MESSAGE_TEXT;end;if message is null or message !~ pattern then raise exception 'Unexpected result (%): %',stmt,message;end if;end$$;
insert into auth.users(id,email,email_confirmed_at) values('80000000-0000-4000-8000-000000000001','photos@portal-test.invalid',now());
insert into public.farms(id,kind,name,description,region_id,address,postal_code,city,latitude,longitude,published) values
 ('photo-free','farm','Free','Free farm','nordjylland','Testvej 1','9000','Aalborg',57,10,true),
 ('photo-premium','farm','Premium','Premium farm','nordjylland','Testvej 2','9000','Aalborg',57,10,true),
 ('photo-legacy','farm','Legacy','Legacy farm','nordjylland','Testvej 3','9000','Aalborg',57,10,true);
insert into public.farm_memberships(farm_id,user_id) select id,'80000000-0000-4000-8000-000000000001' from public.farms where id like 'photo-%';
insert into private.farm_product_plans(farm_id,product_limit) values('photo-premium',25);
insert into public.farm_images(farm_id,url,alt_text,sort_order) select 'photo-legacy','https://example.com/legacy-'||n||'.webp','Legacy picture',n from generate_series(1,6) n;
select set_config('request.jwt.claim.sub','80000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select pg_temp.assert_true(public.farm_image_limit('photo-free')=4 and public.farm_image_limit('photo-premium')=10,'plan image limits 4/10');
select pg_temp.assert_true(public.farm_product_limit('photo-free')=3 and public.farm_product_limit('photo-premium')=25,'one plan controls both limits');
select pg_temp.expect_error($q$insert into private.farm_product_plans values('photo-free',25)$q$,'permission denied');
select pg_temp.assert_true(not (select public.premium_status(f) from public.farms f where id='photo-free') and (select public.premium_status(f) from public.farms f where id='photo-premium'),'trusted premium status');
do $$declare farm text; n integer; photo_path text; v_limit integer;begin
 foreach farm in array array['photo-free','photo-premium'] loop
  v_limit:=public.farm_image_limit(farm);
  for n in 1..v_limit loop
   photo_path:=farm||'/'||gen_random_uuid()||'.webp';
   insert into storage.objects(bucket_id,name) values('owner-farm-images',photo_path);
   perform public.add_farm_image(farm,photo_path,'A farm photo','https://twwybampjkjbqvdmyhgf.supabase.co/storage/v1/object/public/owner-farm-images/'||photo_path,1600,900);
  end loop;
 end loop;
end$$;
select pg_temp.assert_true((select count(*)=4 from public.farm_images where farm_id='photo-free') and (select count(*)=10 from public.farm_images where farm_id='photo-premium'),'exact image limits accepted');
select pg_temp.assert_true(not public.can_upload_farm_image('photo-free/next.webp') and not public.can_upload_farm_image('photo-premium/next.webp'),'storage upload blocked at both limits');
select pg_temp.expect_error($q$select public.add_farm_image('photo-free','bad','Farm photo','https://example.com/test',1600,900)$q$,'højst 4');
select pg_temp.expect_error($q$select public.add_farm_image('photo-premium','bad','Farm photo','https://example.com/test',1600,900)$q$,'højst 10');
select pg_temp.assert_true((select count(*)=6 from public.farm_images where farm_id='photo-legacy') and not public.can_upload_farm_image('photo-legacy/next.webp'),'existing images preserved above free limit');
select public.reorder_farm_images('photo-legacy',(select array_agg(id order by sort_order desc) from public.farm_images where farm_id='photo-legacy'));
select public.reorder_farm_images('photo-premium',(select array_agg(id order by sort_order desc) from public.farm_images where farm_id='photo-premium'));
reset role;
-- Downgrading must remove promotion and new-upload capacity without deleting content.
delete from private.farm_product_plans where farm_id='photo-premium';
set local role authenticated;
select pg_temp.assert_true(public.farm_image_limit('photo-premium')=4 and not public.can_upload_farm_image('photo-premium/next.webp'),'downgrade changes limit immediately');
select pg_temp.assert_true((select count(*)=10 from public.farm_images where farm_id='photo-premium'),'downgrade preserves gallery');
reset role;
set local role anon;
select pg_temp.assert_true(not (select public.premium_status(f) from public.farms f where id='photo-premium'),'public promotion removed on downgrade');
select pg_temp.expect_error($q$select * from private.farm_product_plans$q$,'permission denied');
reset role;
select 'PASS: trusted Premium status, free 4 / Premium 10 image limits, storage enforcement, upgrades/downgrades and preserved galleries' as test_result;
rollback;
