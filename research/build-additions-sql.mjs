import fs from 'node:fs';
import { convertFarm } from '../supabase/scripts/prepare-import.mjs';
const entries=JSON.parse(fs.readFileSync('research/additions-2026-11-02/entries.json','utf8'));
const farms=entries.map(e=>({...convertFarm(e.farm),facebook_url:e.facebook_url??convertFarm(e.farm).facebook_url,opening_hours_note:e.farm.openingHoursNote??null,opening_hours_source_name:e.farm.openingHoursNote?(e.farm.website?.includes('facebook.com')?'butikkens egen Facebook-side':e.farm.id==='skovloekke-munkebo'?'GoForLocal og producentens oplysninger':'butikkens egen hjemmeside'):null,opening_hours_source_url:e.farm.openingHoursNote?e.farm.source:null,opening_hours_checked_at:e.farm.openingHoursNote?'2026-11-02':null}));
const payload={farms,sources:entries.map(e=>({farm_id:e.farm.id,original:e.farm,geocoding:e.geocoding}))};
const json=v=>"'"+JSON.stringify(v).replaceAll("'","''")+"'::jsonb";
const columns=Object.keys(farms[0]);
const sql=`begin;
create temporary table additions(data jsonb) on commit drop;
insert into additions values (${json(payload)});
insert into public.farms(${columns.join(',')}) select ${columns.map(k=>'f.'+k).join(',')} from additions,jsonb_populate_recordset(null::public.farms,data->'farms') f on conflict (id) do nothing;
insert into private.farm_import_sources(farm_id,original,geocoding) select s.farm_id,s.original,s.geocoding from additions,jsonb_populate_recordset(null::private.farm_import_sources,data->'sources') s on conflict(farm_id) do nothing;
insert into public.farm_opening_hours(farm_id,weekday,status,periods) select 'oekomoelleriet-kragegaarden',d,'all_day','[]'::jsonb from generate_series(1,7) d on conflict(farm_id,weekday) do nothing;
do $verify$
declare expected jsonb; actual jsonb;
begin
 for expected in select value from additions,jsonb_array_elements(data->'farms') loop
  select to_jsonb(f) into actual from public.farms f where id=expected->>'id';
  if actual is null or not actual @> expected then raise exception 'New farm mismatch: %',expected->>'id'; end if;
 end loop;
end $verify$;
select count(*) as total,count(*) filter(where kind='farm') as physical from public.farms;
commit;`;
fs.writeFileSync('research/additions-2026-11-02/import.sql',sql);
console.log('Prepared additive import for',farms.length,'farms; existing rows are never overwritten.');
