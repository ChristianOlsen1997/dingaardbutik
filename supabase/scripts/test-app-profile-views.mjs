import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const admin = "cf446226-6cc3-4110-9e97-7e118608ab36";
const sql = await readFile(new URL("../migrations/20261218183547_app_profile_views.sql", import.meta.url), "utf8");
try {
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid;
    $$;
    grant usage on schema auth to anon, authenticated;
    create function public.is_portal_admin() returns boolean language sql stable as $$
      select exists(select 1 where auth.uid()='${admin}'::uuid);
    $$;
    create table public.farms(id text primary key, published boolean not null);
    insert into public.farms values ('goats',true),('milk',true),('private',false);
    alter table public.farms enable row level security;
    grant select on public.farms to anon, authenticated;
    create policy published_farms on public.farms for select using (published);
  `);
  await db.exec(sql);
  const rows = async query => (await db.query(query)).rows;
  const stats = "select * from public.admin_app_profile_views()";
  await db.exec(`
    set role anon;
    select public.record_app_profile_view('goats',false);
    select public.record_app_profile_view('goats',false);
    select public.record_app_profile_view('milk',true);
    select public.record_app_profile_view('private',false);
    select public.record_app_profile_view('unrecognized',false);
  `);
  await assert.rejects(rows(stats), /permission denied/);
  await assert.rejects(rows("select * from profile_metrics.daily_views"), /permission denied/);
  await assert.rejects(rows("update profile_metrics.daily_views set views=90"), /permission denied/);
  assert.equal((await rows("select id from public.farms")).length,2);
  await db.exec("reset role");
  assert.equal((await rows("select * from profile_metrics.daily_views")).length,2);
  await db.exec(`
    insert into profile_metrics.daily_views
    select 'goats', (now() at time zone 'Europe/Copenhagen')::date - n, false, 1
    from unnest(array[6,7,29,30,89,90]) n;
    set role authenticated;
  `);
  assert.deepEqual(await rows(stats), []);
  assert.equal((await rows("select id from public.farms")).length,2);
  await assert.rejects(rows("select public.record_app_profile_view('goats',false)"), /permission denied/);
  await db.exec(`set request.jwt.claim.sub = '${admin}'`);
  assert.equal((await rows("select id from public.farms")).length,3);
  assert.deepEqual(await rows(stats), [{farm_id:"goats",views_7:3,views_30:5,views_90:7}]);
  assert.deepEqual(await rows("select * from public.admin_app_profile_views(true)"),
    [{farm_id:"milk",views_7:1,views_30:1,views_90:1}]);
  console.log("PASS: view totals, 7/30/90 days, roles, preview and hidden farms");
} finally {
  await db.close();
}
