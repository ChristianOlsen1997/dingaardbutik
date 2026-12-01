require('./lib/load-ts.cjs');
const fs = require('node:fs');
const { locations } = require('../src/data/locations.ts');
const { onlineShops } = require('../src/data/online-shops.ts');
const { profileContent } = require('../shared/profile-content.ts');
const { parseFarmContent } = require('../shared/content-types.ts');
const organic = require('../shared/production/organic-status.json');
const spray = require('../shared/production/spray-free-status.json');
const grass = require('../shared/production/grass-fed-status.json');
const rows = [...locations,...onlineShops].map(farm => {
  const content = profileContent(farm);
  return parseFarmContent({ farm_id: farm.id, intro: content.intro, paragraphs: content.paragraphs, source_url: content.source ?? farm.source ?? null,
    production: { organic: organic[farm.id] ?? null, spray_free: spray[farm.id] ?? null, grass_fed: grass[farm.id] ?? null } });
});
const header = `-- Initial migration only. Public editorial content; no credentials or personal subscriber data.
-- Existing farms, images, opening hours and storage objects are not changed.
begin;
create table if not exists public.farm_content (
  farm_id text primary key check (farm_id ~ '^[a-z0-9][a-z0-9-]*$'),
  intro text not null,
  paragraphs text[] not null default '{}',
  production jsonb not null default '{"organic":null,"spray_free":null,"grass_fed":null}'::jsonb,
  source_url text,
  published boolean not null default true,
  updated_at timestamptz not null default now(),
  constraint farm_content_production_shape check (
    jsonb_typeof(production) = 'object' and production ?& array['organic','spray_free','grass_fed']
  )
);
alter table public.farm_content enable row level security;
revoke all on public.farm_content from anon, authenticated;
grant select on public.farm_content to anon, authenticated;
-- This table contains public directory copy only, deliberately separate from private tables.
drop policy if exists "Published farm content is readable" on public.farm_content;
create policy "Published farm content is readable" on public.farm_content for select to anon, authenticated using (published = true);
create or replace function public.farm_content_set_updated_at() returns trigger
language plpgsql set search_path = pg_catalog as $function$
begin new.updated_at = now(); return new; end;
$function$;
drop trigger if exists farm_content_updated_at on public.farm_content;
create trigger farm_content_updated_at before update on public.farm_content
for each row execute function public.farm_content_set_updated_at();
-- DO NOTHING preserves later edits if this initial migration is accidentally run twice.
insert into public.farm_content (farm_id,intro,paragraphs,production,source_url)
select x.farm_id,x.intro,x.paragraphs,x.production,x.source_url
from jsonb_to_recordset($content_seed$`;
const footer = `$content_seed$::jsonb) as x(farm_id text,intro text,paragraphs text[],production jsonb,source_url text)
on conflict (farm_id) do nothing;
notify pgrst, 'reload schema';
commit;
select count(*) as public_content_rows from public.farm_content where published = true;
`;
fs.mkdirSync('supabase/migrations',{recursive:true});
// ASCII JSON escapes avoid mojibake when pasted using legacy Windows PowerShell.
const seed = JSON.stringify(rows,null,2).replace(/[^\x00-\x7f]/g, char => '\\u' + char.charCodeAt(0).toString(16).padStart(4, '0'));
fs.writeFileSync('supabase/migrations/202611300001_shared_farm_content.sql',header+seed+footer);
console.log('Prepared public content records:',rows.length);
