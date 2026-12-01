require('./lib/load-ts.cjs');
const fs = require('node:fs');
const { parseEnv } = require('node:util');
const { loadFarmContent } = require('../shared/load-farm-content.ts');
async function main() {
  const mobile=fs.existsSync('mobile/.env.local')?parseEnv(fs.readFileSync('mobile/.env.local','utf8')):{};
  const web=fs.existsSync('.env.local')?parseEnv(fs.readFileSync('.env.local','utf8')):{};
  const url=process.env.SUPABASE_URL||web.SUPABASE_URL||mobile.EXPO_PUBLIC_SUPABASE_URL;
  const key=process.env.SUPABASE_PUBLISHABLE_KEY||web.SUPABASE_PUBLISHABLE_KEY||mobile.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url||!key) throw new Error('Konfigurér den offentlige Supabase-forbindelse først.');
  if (mobile.EXPO_PUBLIC_SUPABASE_URL && mobile.EXPO_PUBLIC_SUPABASE_URL.replace(/\/$/,'')!==url.replace(/\/$/,'')) throw new Error('App og hjemmeside peger på forskellige databaser.');
  const records=await loadFarmContent(url,key);
  const rows=Object.values(records);
  const count=kind=>rows.filter(row=>row.production[kind]?.status==='source-confirmed').length;
  console.log(JSON.stringify({records:rows.length,organic:count('organic'),sprayFree:count('spray_free'),grassFed:count('grass_fed'),copenhagenText:records['copenhagen-goat-milk']?.paragraphs.some(p=>p.includes('50 kr.')),publicRead:true},null,2));
  if(rows.length<266)throw new Error('Flytningen er ikke fuldstændig: forventer mindst 266 indholdsposter før første udgivelse.');
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
