begin;
create function pg_temp.assert_true(ok boolean,label text) returns void language plpgsql as $$begin if ok is distinct from true then raise exception 'FAIL: %',label;end if;end$$;
create function pg_temp.expect_error(stmt text,pattern text) returns void language plpgsql as $$declare message text;begin begin execute stmt;exception when others then get stacked diagnostics message=MESSAGE_TEXT;end;if message is null or message !~ pattern then raise exception 'Unexpected result (%): %',stmt,message;end if;end$$;
insert into auth.users(id,email,email_confirmed_at) values
 ('70000000-0000-4000-8000-000000000001','new-owner@portal-test.invalid',now()),
 ('70000000-0000-4000-8000-000000000002','other-owner@portal-test.invalid',now()),
 ('70000000-0000-4000-8000-000000000003','admin@portal-test.invalid',now()),
 ('70000000-0000-4000-8000-000000000004','unconfirmed@portal-test.invalid',null);
insert into private.portal_admins values('70000000-0000-4000-8000-000000000003');
insert into public.farms(id,kind,name,description,region_id,address,postal_code,city,latitude,longitude,published)
 values('existing-test-farm','farm','Existing','Test farm','nordjylland','Eksisterendevej 1','9000','Aalborg',57,10,true);
select pg_temp.assert_true(not has_function_privilege('anon','public.request_new_farm(jsonb,text,text,text)','execute'),'anonymous cannot apply');
select pg_temp.assert_true(not has_table_privilege('anon','public.farm_submissions','select'),'anonymous cannot see applications');
select set_config('request.jwt.claim.sub','70000000-0000-4000-8000-000000000004',true);
set local role authenticated;
select pg_temp.expect_error($q$select public.request_new_farm('{}','Owner','12345678','I own this farm and request access')$q$,'Bekræft din e-mail');
select set_config('request.jwt.claim.sub','70000000-0000-4000-8000-000000000001',true);
select pg_temp.expect_error($q$select public.request_new_farm('{}','Owner','12345678','I own this farm and request access')$q$,'null value');
select public.request_new_farm('{"name":"New farm","address":"Testvej 7","postal_code":"9000","city":"Aalborg","region_id":"nordjylland","intro":"A new farm selling local seasonal vegetables.","website_url":"https://example.com"}','Owner','12345678','I own this farm and request access.');
select pg_temp.assert_true((select count(*)=0 from public.farms where name='New farm'),'pending farm stays out of directory');
select pg_temp.assert_true((select count(*)=0 from public.farm_memberships),'pending farm grants no access');
select pg_temp.expect_error($q$update public.farm_submissions set status='approved'$q$,'permission denied');
select pg_temp.expect_error($q$select public.review_new_farm((select id from public.farm_submissions limit 1),true,'',null)$q$,'Ingen administratoradgang');
select pg_temp.expect_error($q$select public.request_new_farm('{"name":"Duplicate","address":"Testvej 7","postal_code":"9000","city":"Aalborg","region_id":"nordjylland","intro":"A duplicate farm submission with the same address."}','Owner','12345678','I own this farm and request access.')$q$,'duplicate key');
select set_config('request.jwt.claim.sub','70000000-0000-4000-8000-000000000002',true);
select pg_temp.assert_true((select count(*)=0 from public.farm_submissions),'applications private to each owner');
select public.request_new_farm('{"name":"Competing farm","address":"Testvej 7","postal_code":"9000","city":"Aalborg","region_id":"nordjylland","intro":"Another owner claims the same new farm address."}','Other owner','12345678','I also claim this farm and request access.');
select set_config('request.jwt.claim.sub','70000000-0000-4000-8000-000000000003',true);
select pg_temp.assert_true((select count(*)=2 from public.farm_submissions),'administrator sees pending applications');
select pg_temp.expect_error($q$select public.review_new_farm((select id from public.farm_submissions where name='New farm'),true,'',null)$q$,'adresse skal bekræftes');
select pg_temp.assert_true((select count(*)=0 from public.farms where name='New farm'),'failed approval is atomic');
select public.review_new_farm((select id from public.farm_submissions where name='New farm'),true,'Verified owner','{"address":"Testvej 7","postal_code":"9000","city":"Aalborg","region_id":"nordjylland","latitude":57,"longitude":10,"legacy_map_position":{"x":400,"y":200}}');
select pg_temp.assert_true((select published and owner_profile_updated_at is not null from public.farms where name='New farm'),'approved farm published');
select pg_temp.assert_true((select count(*)=1 from public.farm_content where farm_id=(select id from public.farms where name='New farm')),'shared app and website content created');
select pg_temp.expect_error($q$select public.review_new_farm((select id from public.farm_submissions where name='New farm'),true,'',null)$q$,'allerede behandlet');
select pg_temp.expect_error($q$select public.review_new_farm((select id from public.farm_submissions where name='Competing farm'),true,'',null)$q$,'allerede en gårdbutik');
select public.review_new_farm((select id from public.farm_submissions where name='Competing farm'),false,'Use the existing profile.');
select pg_temp.assert_true((select count(*)=0 from public.farms where name='Competing farm'),'rejection creates no public farm');
select set_config('request.jwt.claim.sub','70000000-0000-4000-8000-000000000001',true);
select pg_temp.assert_true(public.can_manage_farm((select id from public.farms where name='New farm')),'approved applicant receives owner access');
select pg_temp.assert_true(not public.can_manage_farm('existing-test-farm'),'new owner cannot edit other farms');
select pg_temp.expect_error($q$select public.request_new_farm('{"name":"Duplicate","address":"Eksisterendevej 1","postal_code":"9000","city":"Aalborg","region_id":"nordjylland","intro":"A farm that already exists in the directory."}','Owner','12345678','I own this farm and request access.')$q$,'allerede en gårdbutik');
select public.request_farm_claim('existing-test-farm','Owner','12345678','I own this farm and request access.');
select public.request_new_farm('{"name":"Second farm","address":"Testvej 8","postal_code":"9000","city":"Aalborg","region_id":"nordjylland","intro":"A second farm with locally grown vegetables."}','Owner','12345678','I own this farm and request access.');
select public.request_new_farm('{"name":"Third farm","address":"Testvej 9","postal_code":"9000","city":"Aalborg","region_id":"nordjylland","intro":"A third farm with locally grown vegetables."}','Owner','12345678','I own this farm and request access.');
select pg_temp.expect_error($q$select public.request_new_farm('{}','Owner','12345678','I own this farm and request access.')$q$,'højst have tre');
select pg_temp.expect_error($q$select public.request_farm_claim('existing-test-farm','Owner','12345678','I own this farm and request access.')$q$,'højst have tre');
reset role;
set local role anon;
select pg_temp.assert_true((select count(*)=1 from public.farms where name='New farm'),'approved farm available to public website and app');
select pg_temp.assert_true((select count(*)=1 from public.farm_content where farm_id=(select id from public.farms where name='New farm')),'approved public description readable');
reset role;
select pg_temp.assert_true((select count(*)=2 from private.portal_audit where action in ('approve_new_farm','reject_new_farm')),'review decisions audited');
select 'PASS: new farm requests, privacy, verified applicants, admin approval, atomic publication, ownership, rejection, duplicates and shared limits' as test_result;
rollback;
