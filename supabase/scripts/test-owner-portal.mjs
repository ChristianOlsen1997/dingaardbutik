import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
const db=new PGlite();
await db.exec(`
create role anon;
create role authenticated;
create schema auth;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,encrypted_password text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid; $$;
grant usage on schema auth to anon,authenticated;
grant execute on function auth.uid() to anon,authenticated;
create schema storage;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text references storage.buckets(id),name text,unique(bucket_id,name));
alter table storage.objects enable row level security;
grant usage on schema storage to anon,authenticated;
grant all on storage.objects to authenticated;
create function storage.foldername(name text) returns text[] language sql immutable as $$select string_to_array(name,'/');$$;
`);
await db.exec(await readFile('supabase/migrations/202610270001_discovery.sql','utf8'));
await db.exec("insert into public.regions values('nordjylland','Nordjylland','Test');");
await db.exec(await readFile('supabase/migrations/202611010001_opening_hours_sources.sql','utf8'));
const content=(await readFile('supabase/migrations/202611300001_shared_farm_content.sql','utf8')).split('-- DO NOTHING')[0];
await db.exec(content+'commit;');
await db.exec(await readFile('supabase/migrations/202612160001_owner_portal.sql','utf8'));
await db.exec(await readFile('supabase/migrations/202612160003_owner_products.sql','utf8'));
await db.exec(await readFile('supabase/migrations/202612160004_owner_logos.sql','utf8'));
await db.exec(await readFile('supabase/migrations/202612160005_owner_profile_details.sql','utf8'));
await db.exec(await readFile('supabase/migrations/202612160007_new_farm_requests.sql','utf8'));
await db.exec(await readFile('supabase/migrations/202612160008_premium_limits.sql','utf8'));
for(const name of ['202612160010_product_offers.sql','202612160011_replace_profile_images.sql']) {
 const migration=await readFile('supabase/migrations/'+name,'utf8');
 await db.exec(migration);await db.exec(migration);
}

try {
 await db.exec("insert into public.regions values('hovedstaden','Hovedstaden','Old area including Bornholm') on conflict do nothing;");
 await db.exec(`insert into public.farms(id,kind,name,description,region_id,address,postal_code,city,latitude,longitude,published)
 values ('region-migration-bornholm','farm','Bornholm migration','Preserved text','hovedstaden','Testvej 1','3700','Rønne',55.1,14.7,true),
 ('region-migration-mainland','farm','Mainland migration','Preserved text','hovedstaden','Testvej 1','3400','Hillerød',55.9,12.3,true);`);
 const migration=await readFile('supabase/migrations/202612160009_bornholm_region.sql','utf8');
 const snapshots=async()=>JSON.stringify((await db.query("select to_jsonb(f)-'region_id'-'updated_at' record from public.farms f where id like 'region-migration-%' order by id")).rows);
 const snapshot=await snapshots();await db.exec(migration);
 if(await snapshots()!==snapshot)throw new Error('Region migration changed unrelated profile fields');
 await db.exec(migration);
 if(await snapshots()!==snapshot)throw new Error('Region migration replay changed unrelated profile fields');
 await db.exec(await readFile('supabase/migrations/20261222190000_owner_assortment.sql','utf8'));
 const bornholm=await db.exec(await readFile('supabase/tests/bornholm-region.sql','utf8'));
 for(const result of bornholm)for(const row of result.rows)if(row.test_result)console.log(row.test_result);
 await db.exec("delete from public.farms where id like 'region-migration-%';");
 await db.exec(await readFile('supabase/migrations/202612170002_plus_billing.sql','utf8'));
 await db.exec(await readFile('supabase/tests/plus-billing.sql','utf8'));
 console.log('PASS: payment isolation, unique subscription, paid period and expiry');
 const {default:testPlusAccess}=await import('../../scripts/test-plus-access.cjs');
 await testPlusAccess(db);
 const limits=await db.exec(await readFile('supabase/tests/premium-limits.sql','utf8'));
 for(const result of limits)for(const row of result.rows)if(row.test_result)console.log(row.test_result);
 const submissions=await db.exec(await readFile('supabase/tests/new-farm-requests.sql','utf8'));
 for(const result of submissions)for(const row of result.rows)if(row.test_result)console.log(row.test_result);
 const results=await db.exec(await readFile('supabase/tests/owner-portal.sql','utf8'));
 for(const result of results)for(const row of result.rows)if(row.test_result)console.log(row.test_result);
 const products=await db.exec(await readFile('supabase/tests/owner-products.sql','utf8'));
 for(const result of products)for(const row of result.rows)if(row.test_result)console.log(row.test_result);
 const replacements=await db.exec(await readFile('supabase/tests/replace-profile-images.sql','utf8'));
 for(const result of replacements)for(const row of result.rows)if(row.test_result)console.log(row.test_result);
 const rawMilkCategory = await readFile('supabase/migrations/202612160012_raw_milk_product_category.sql','utf8');
 await db.exec(rawMilkCategory);await db.exec(rawMilkCategory);
 const offers=await db.exec(await readFile('supabase/tests/product-offers.sql','utf8'));
 for(const result of offers)for(const row of result.rows)if(row.test_result)console.log(row.test_result);
 const logos=await db.exec(await readFile('supabase/tests/owner-logos.sql','utf8'));
 for(const result of logos)for(const row of result.rows)if(row.test_result)console.log(row.test_result);
 const details=await db.exec(await readFile('supabase/tests/owner-profile-details.sql','utf8'));
 for(const result of details)for(const row of result.rows)if(row.test_result)console.log(row.test_result);
 const {readDataset}=await import('./prepare-import.mjs');
 for(const region of readDataset('src/data/regions.ts','regions'))await db.query('insert into public.regions(id,name,introduction) values($1,$2,$3) on conflict do nothing',[region.id,region.name,region.introduction]);
 const seed=await readFile('supabase/migrations/202612160002_seed_owner_profiles.sql','utf8');
 await db.exec(seed);
 const count=async()=>JSON.stringify((await db.query('select (select count(*) from public.farms) farms,(select count(*) from public.farm_images) images')).rows);
 const before=await count();await db.exec(seed);if(before!==await count())throw new Error('Seed is not idempotent');
 console.log('PASS: existing public profiles and galleries seed without duplicates');
 const completion=await readFile('supabase/migrations/202612160006_complete_profile_content.sql','utf8');
 await db.exec(completion);
 const contentBefore=JSON.stringify((await db.query("select farm_id,intro,paragraphs,production from public.farm_content where farm_id in ('lykkegaardens-geder','projekt-livsalling') order by farm_id")).rows);
 await db.exec(completion);
 const contentAfter=JSON.stringify((await db.query("select farm_id,intro,paragraphs,production from public.farm_content where farm_id in ('lykkegaardens-geder','projekt-livsalling') order by farm_id")).rows);
 if(contentBefore!==contentAfter || JSON.parse(contentAfter).length!==2)throw new Error('Content completion must preserve existing edits and fill both missing profiles');
 console.log('PASS: missing shared content seeded idempotently from existing public descriptions');
}catch(error){console.error(error.message);if(error.where)console.error(error.where);process.exitCode=1;}finally{await db.close();}
