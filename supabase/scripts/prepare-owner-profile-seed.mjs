import ts from 'typescript';
import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {readDataset,convertFarm} from './prepare-import.mjs';
const path=new URL('../../shared/location-media.ts',import.meta.url);
const js=ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText;
const exports={};new Function('require','exports',js)(createRequire(path),exports);
const farms=[...readDataset('src/data/locations.ts','locations'),...readDataset('src/data/online-shops.ts','onlineShops')].map(convertFarm);
const images=Object.entries(exports.locationMedia).flatMap(([farm_id,media])=>(media.images||[]).map((photo,sort_order)=>({farm_id,url:new URL(photo.src,'https://www.dingaardbutik.dk').href,alt_text:photo.alt,sort_order,width:photo.width,height:photo.height})));
if(Object.values(exports.locationMedia).some(m=>(m.images?.length||0)>8))throw new Error('Review gallery with more than 8 photos');
const json=v=>"'"+JSON.stringify(v).replaceAll("'","''")+"'::jsonb";
const columns=Object.keys(farms[0]).join(',');
writeFileSync('supabase/migrations/202612160002_seed_owner_profiles.sql',`-- Fill missing public profiles and galleries from the existing website snapshot.
-- Never overwrite existing database edits, galleries, or deliberately emptied galleries.
begin;
insert into public.farms(${columns}) select ${columns} from jsonb_populate_recordset(null::public.farms,${json(farms)}) on conflict(id) do nothing;
with empty_farms as (select f.id from public.farms f where not f.gallery_managed and not exists(select 1 from public.farm_images i where i.farm_id=f.id))
insert into public.farm_images(farm_id,url,alt_text,sort_order,width,height)
select p.farm_id,p.url,p.alt_text,p.sort_order,p.width,p.height
from jsonb_to_recordset(${json(images)}) p(farm_id text,url text,alt_text text,sort_order integer,width integer,height integer)
join empty_farms f on f.id=p.farm_id;
commit;
`);
console.log(JSON.stringify({profileCandidates:farms.length,photoCandidates:images.length,existingRecords:'preserved'}));
