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
do $$declare n integer; photo_path text;begin
 for n in 1..4 loop
  photo_path:='photo-free/'||gen_random_uuid()||'.webp';
  insert into storage.objects(bucket_id,name) values('owner-farm-images',photo_path);
  perform public.add_farm_image('photo-free',photo_path,'Original caption','https://twwybampjkjbqvdmyhgf.supabase.co/storage/v1/object/public/owner-farm-images/'||photo_path,1600,900);
 end loop;
end $$;
do $$declare old public.farm_images; draft text; fresh_url text; returned text; other_draft text;begin
 select * into old from public.farm_images where farm_id='photo-free' order by sort_order limit 1;
 draft:='photo-free/replace/'||old.id||'/'||gen_random_uuid()||'.webp';
 fresh_url:='https://twwybampjkjbqvdmyhgf.supabase.co/storage/v1/object/public/owner-farm-images/'||draft;
 perform pg_temp.assert_true(not public.can_upload_farm_image('photo-free/'||gen_random_uuid()||'.webp'),'regular upload stays blocked at limit');
 perform pg_temp.assert_true(public.can_upload_farm_image_replacement(draft),'replacement slot allowed at full limit');
 insert into storage.objects(bucket_id,name) values('owner-farm-images',draft);
 other_draft:='photo-free/replace/'||old.id||'/'||gen_random_uuid()||'.webp';
 perform pg_temp.assert_true(not public.can_upload_farm_image_replacement(other_draft),'only one extra stored file allowed at capacity');
 perform pg_temp.expect_error(format('insert into storage.objects(bucket_id,name) values(%L,%L)','owner-farm-images',other_draft),'row-level security');
 perform pg_temp.expect_error(format('select public.add_farm_image(%L,%L,%L,%L,1200,800)','photo-free',draft,'Caption',fresh_url),'højst 4');
 perform pg_temp.expect_error(format('select public.replace_farm_image(%L,%L,%L,%L,%L,1200,800,%L,%L)','photo-free',old.id,draft,'New caption',fresh_url,'stale',old.alt_text),'Billedet er ændret');
 perform pg_temp.expect_error(format('select public.replace_farm_image(%L,%L,%L,%L,%L,1200,800,%L,%L)','photo-free',old.id,draft,'New caption',fresh_url,old.url,'stale caption'),'Billedet er ændret');
 perform pg_temp.expect_error(format('select public.replace_farm_image(%L,%L,%L,%L,%L,1200,800,%L,%L)','photo-free',old.id,draft,'New caption','https://example.com/forged',old.url,old.alt_text),'Ugyldigt billede');
 perform pg_temp.assert_true((select url=old.url and sort_order=old.sort_order from public.farm_images where id=old.id),'failed swap preserves original');
 returned:=public.replace_farm_image('photo-free',old.id,draft,'New caption',fresh_url,1200,800,old.url,old.alt_text);
 perform pg_temp.assert_true(returned=old.url,'returns old URL only after successful replacement');
 perform pg_temp.assert_true((select url=fresh_url and sort_order=old.sort_order and caption='New caption' and width=1200 and height=800 from public.farm_images where id=old.id),'replacement keeps identity and order and updates metadata');
 perform pg_temp.assert_true((select count(*)=4 from public.farm_images where farm_id='photo-free'),'replacement does not add a fifth photo');
 delete from storage.objects where bucket_id='owner-farm-images' and name=replace(old.url,'https://twwybampjkjbqvdmyhgf.supabase.co/storage/v1/object/public/owner-farm-images/','');
 perform pg_temp.assert_true(public.can_upload_farm_image_replacement(other_draft),'cleanup restores replacement capacity');
end $$;
do $$declare old public.farm_images; draft text; fresh_url text;begin
 select * into old from public.farm_images where farm_id='photo-legacy' order by sort_order limit 1;
 draft:='photo-legacy/replace/'||old.id||'/'||gen_random_uuid()||'.webp';
 fresh_url:='https://twwybampjkjbqvdmyhgf.supabase.co/storage/v1/object/public/owner-farm-images/'||draft;
 insert into storage.objects(bucket_id,name) values('owner-farm-images',draft);
 perform public.replace_farm_image('photo-legacy',old.id,draft,'Updated legacy',fresh_url,1200,800,old.url,old.alt_text);
 perform pg_temp.assert_true((select count(*)=6 from public.farm_images where farm_id='photo-legacy'),'legacy gallery above limit can replace without losing pictures');
end $$;
select pg_temp.assert_true(not public.can_upload_farm_image_replacement('photo-free/replace/00000000-0000-4000-8000-000000000000/00000000-0000-4000-8000-000000000000.webp'),'replacement must target an existing image');
select set_config('request.jwt.claim.sub','80000000-0000-4000-8000-000000000099',true);
select pg_temp.expect_error($q$select public.replace_farm_image('photo-free',gen_random_uuid(),'bad','Caption','bad',1200,800,'old','old')$q$,'Du har ikke adgang');
set local role anon;
select pg_temp.assert_true(not has_function_privilege('anon','public.replace_farm_image(text,uuid,text,text,text,integer,integer,text,text)','execute'),'anonymous replacement denied');
select pg_temp.assert_true((select count(*)=4 from public.farm_images where farm_id='photo-free'),'public gallery keeps same count');
reset role;
rollback;
select 'PASS: full and legacy galleries can replace images; stale writes, metadata, ordering, storage bounds and ownership verified' as test_result;
