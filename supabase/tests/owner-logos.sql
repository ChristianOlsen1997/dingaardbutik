begin;
create or replace function pg_temp.assert_true(ok boolean,label text) returns void language plpgsql as $$begin if ok is distinct from true then raise exception 'FAIL: %',label;end if;end$$;
create or replace function pg_temp.expect_error(stmt text,pattern text) returns void language plpgsql as $$
declare message text;
begin
 begin execute stmt;exception when others then get stacked diagnostics message=MESSAGE_TEXT;end;
 if message is null or message !~ pattern then raise exception 'Unexpected result (%): %',stmt,message;end if;
end$$;
insert into auth.users(id,email,email_confirmed_at) values
('40000000-0000-4000-8000-000000000001','logo-owner@portal-test.invalid',now()),
('40000000-0000-4000-8000-000000000002','logo-other@portal-test.invalid',now()),
('40000000-0000-4000-8000-000000000003','logo-admin@portal-test.invalid',now());
insert into private.portal_admins values('40000000-0000-4000-8000-000000000003');
insert into public.farms(id,kind,name,description,region_id,address,postal_code,city,latitude,longitude,published) values
('logo-test-a','farm','Logo A','Test farm','nordjylland','Testvej 1','9000','Testby',57,10,true),
('logo-test-b','farm','Logo B','Test farm','nordjylland','Testvej 2','9000','Testby',57,10,true);
insert into public.farm_memberships(farm_id,user_id) values('logo-test-a','40000000-0000-4000-8000-000000000001');
select set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select pg_temp.expect_error($q$insert into storage.objects(bucket_id,name) values('farm-logos','logo-test-b/11111111.webp')$q$,'row-level security');
select pg_temp.expect_error($q$insert into storage.objects(bucket_id,name) values('farm-logos','logo-test-a/unsafe.svg')$q$,'row-level security');
insert into storage.objects(bucket_id,name) values('farm-logos','logo-test-a/11111111.webp');
select public.save_farm_logo('logo-test-a','logo-test-a/11111111.webp',null);
select pg_temp.assert_true((select logo_path='logo-test-a/11111111.webp' from public.farms where id='logo-test-a'),'owner logo saved');
delete from storage.objects where bucket_id='farm-logos' and name='logo-test-a/11111111.webp';
select pg_temp.assert_true((select count(*)=1 from storage.objects where bucket_id='farm-logos'),'in-use logo cannot be deleted');
select pg_temp.expect_error($q$update public.farms set logo_path=null where id='logo-test-a'$q$,'permission denied');
select pg_temp.expect_error($q$select public.save_farm_logo('logo-test-a','logo-test-a/22222222.webp','logo-test-a/11111111.webp')$q$,'Ugyldigt logo');
insert into storage.objects(bucket_id,name) values('farm-logos','logo-test-a/22222222.webp');
select pg_temp.expect_error($q$insert into storage.objects(bucket_id,name) values('farm-logos','logo-test-a/33333333.webp')$q$,'row-level security');
select pg_temp.expect_error($q$select public.save_farm_logo('logo-test-a','logo-test-a/22222222.webp',null)$q$,'Logoet er ændret');
select pg_temp.expect_error($q$select public.save_farm_logo('logo-test-b','logo-test-a/22222222.webp',null)$q$,'Du har ikke adgang');
select public.save_farm_logo('logo-test-a','logo-test-a/22222222.webp','logo-test-a/11111111.webp');
delete from storage.objects where bucket_id='farm-logos' and name='logo-test-a/11111111.webp';
select pg_temp.assert_true((select count(*)=1 from storage.objects where bucket_id='farm-logos'),'old logo cleaned after replacement');
select set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000002',true);
select pg_temp.assert_true(not public.can_upload_farm_logo('logo-test-a/33333333.webp'),'unrelated owner upload denied');
select pg_temp.expect_error($q$select public.save_farm_logo('logo-test-a','logo-test-a/22222222.webp','logo-test-a/22222222.webp')$q$,'Du har ikke adgang');
reset role;
set local role anon;
select pg_temp.assert_true((select logo_path='logo-test-a/22222222.webp' from public.farms where id='logo-test-a'),'public visitors read logo');
select pg_temp.assert_true(not has_function_privilege('anon','public.save_farm_logo(text,text,text)','execute'),'anonymous logo changes denied');
reset role;
select set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000003',true);
set local role authenticated;
insert into storage.objects(bucket_id,name) values('farm-logos','logo-test-b/11111111.webp');
select public.save_farm_logo('logo-test-b','logo-test-b/11111111.webp',null);
reset role;
select pg_temp.assert_true((select count(*)=3 from private.portal_audit where action='save_logo'),'logo mutations audited');
select 'PASS: owner logos, public reads, ownership isolation, admin access, storage cap, safe cleanup and stale changes' as test_result;
rollback;
