
-- Run in a transaction; all fixtures and changes are rolled back.
begin;
create function pg_temp.assert_true(ok boolean, label text) returns void language plpgsql as $$begin if ok is distinct from true then raise exception 'FAIL: %',label;end if;end$$;
create function pg_temp.expect_error(stmt text, pattern text) returns void language plpgsql as $$
declare message text;
begin
 begin execute stmt;exception when others then get stacked diagnostics message=MESSAGE_TEXT;end;
 if message is null or message !~ pattern then raise exception 'Unexpected result (%): %',stmt,message;end if;
end$$;
select pg_temp.assert_true(not has_function_privilege('anon','public.request_farm_claim(text,text,text,text)','execute'),'anonymous RPC denied');
insert into auth.users(id,email,email_confirmed_at) values
 ('10000000-0000-4000-8000-000000000001','owner-a@portal-test.invalid',now()),
 ('10000000-0000-4000-8000-000000000002','owner-b@portal-test.invalid',now()),
 ('10000000-0000-4000-8000-000000000003','admin@portal-test.invalid',now()),
 ('10000000-0000-4000-8000-000000000004','unconfirmed@portal-test.invalid',null);
insert into private.portal_admins values('10000000-0000-4000-8000-000000000003');
insert into public.farms(id,kind,name,description,region_id,address,postal_code,city,latitude,longitude,published) values
 ('portal-test-a','farm','Test A','Test farm','nordjylland','Testvej 1','9000','Testby',57,10,true),
 ('portal-test-b','farm','Test B','Test farm','nordjylland','Testvej 2','9000','Testby',57,10,true);
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select pg_temp.assert_true(not public.is_portal_admin(),'owner cannot self-promote');
select public.request_farm_claim('portal-test-a','Owner A','12345678','I own this farm and request access.');
select pg_temp.assert_true(not public.can_manage_farm('portal-test-a'),'pending claim has no edit rights');
select pg_temp.expect_error($q$select public.save_farm_profile('portal-test-a','Changed profile','{}','','','',null)$q$,'Du har ikke adgang');
select pg_temp.expect_error($q$insert into public.farm_memberships(farm_id,user_id) values('portal-test-a',auth.uid())$q$,'permission denied');
select pg_temp.expect_error($q$insert into private.portal_admins values(auth.uid())$q$,'permission denied');
select pg_temp.expect_error($q$update public.farms set name='Hacked' where id='portal-test-a'$q$,'permission denied');
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
select pg_temp.assert_true((select count(*)=0 from public.farm_claims),'other applicants hidden');
select public.request_farm_claim('portal-test-a','Owner B','87654321','I also request access to the same farm.');
select pg_temp.expect_error($q$select public.review_farm_claim((select id from public.farm_claims limit 1),true,'')$q$,'Ingen administratoradgang');
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000004',true);
select pg_temp.expect_error($q$select public.request_farm_claim('portal-test-b','No email','87654321','Trying without a verified email address')$q$,'Bekræft din e-mail');
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
select public.review_farm_claim((select id from public.farm_claims where farm_id='portal-test-a' and user_id='10000000-0000-4000-8000-000000000001'),true,'Verified');
select pg_temp.assert_true((select count(*)=1 from public.farm_memberships where farm_id='portal-test-a'),'one approved owner');
select pg_temp.assert_true((select status='rejected' from public.farm_claims where farm_id='portal-test-a' and user_id='10000000-0000-4000-8000-000000000002'),'competing claim rejected');
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
select pg_temp.assert_true(public.can_manage_farm('portal-test-a') and not public.can_manage_farm('portal-test-b'),'owner limited to own farm');
select public.save_farm_profile('portal-test-a','A new description',array['First paragraph','Second paragraph'],'12345678','https://example.com','Mon 10-16',null);
select pg_temp.assert_true((select intro='A new description' and cardinality(paragraphs)=2 from public.farm_content where farm_id='portal-test-a'),'profile saved for public read');
select pg_temp.expect_error($q$select public.save_farm_profile('portal-test-a','Stale description','{}','','','',null)$q$,'Profilen er ændret');
select pg_temp.expect_error($q$select public.save_farm_profile('portal-test-b','Other description','{}','','','',null)$q$,'Du har ikke adgang');
do $$
declare path text;
begin
 for i in 1..4 loop
  path:='portal-test-a/'||gen_random_uuid()||'.webp';
  insert into storage.objects(bucket_id,name) values('owner-farm-images',path);
  perform public.add_farm_image('portal-test-a',path,'Test image','https://twwybampjkjbqvdmyhgf.supabase.co/storage/v1/object/public/owner-farm-images/'||path,1600,900);
 end loop;
end$$;
select pg_temp.assert_true((select count(*)=4 from public.farm_images where farm_id='portal-test-a'),'four free photos accepted');
select pg_temp.expect_error($q$select public.add_farm_image('portal-test-a','bad/path','Test image','https://example.com/x',1600,900)$q$,'højst 4');
select pg_temp.expect_error($q$insert into storage.objects(bucket_id,name) values('owner-farm-images','portal-test-b/10000000-0000-4000-8000-000000000001.webp')$q$,'row-level security');
select pg_temp.expect_error($q$select public.reorder_farm_images('portal-test-a',array['10000000-0000-4000-8000-000000000009'::uuid])$q$,'Billederne har ændret');
select public.reorder_farm_images('portal-test-a',(select array_agg(id order by sort_order desc) from public.farm_images where farm_id='portal-test-a'));
select public.remove_farm_image('portal-test-a',id) from public.farm_images where farm_id='portal-test-a';
select pg_temp.assert_true((select gallery_managed from public.farms where id='portal-test-a') and (select count(*)=0 from public.farm_images where farm_id='portal-test-a'),'explicit empty gallery retained');
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
select public.revoke_farm_access('portal-test-a');
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
select pg_temp.assert_true(not public.can_manage_farm('portal-test-a'),'revocation immediately enforced');
reset role;
insert into private.portal_admin_invites(email) values('invited@portal-test.invalid');
insert into auth.users(id,email) values('10000000-0000-4000-8000-000000000005','invited@portal-test.invalid');
select pg_temp.assert_true(not exists(select 1 from private.portal_admins where user_id='10000000-0000-4000-8000-000000000005'),'unconfirmed admin invite denied');
update auth.users set email_confirmed_at=now() where id='10000000-0000-4000-8000-000000000005';
select pg_temp.assert_true(exists(select 1 from private.portal_admins where user_id='10000000-0000-4000-8000-000000000005') and not exists(select 1 from private.portal_admin_invites where email='invited@portal-test.invalid'),'verified one-use admin invite granted');
select 'PASS: owner portal authorization, claims, editing, photo limits, revocation and admin bootstrap' as test_result;
rollback;
