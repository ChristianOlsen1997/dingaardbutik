require('./lib/load-ts.cjs');
const fs = require('node:fs');
const { parseEnv } = require('node:util');
const { repairContentEncoding } = require('../shared/repair-text-encoding.ts');
async function main() {
  const env = parseEnv(fs.readFileSync('.env.local', 'utf8'));
  const response = await fetch(env.SUPABASE_URL + '/rest/v1/farm_content?select=farm_id,intro,paragraphs,production,source_url&limit=1000', {headers:{apikey:env.SUPABASE_PUBLISHABLE_KEY}});
  if (!response.ok) throw new Error('Public content read failed: ' + response.status);
  const rows = await response.json();
  const changes = rows.map(old => ({old, fixed:repairContentEncoding(old)})).filter(row => JSON.stringify(row.old) !== JSON.stringify(row.fixed));
  if (!changes.length) {
    console.log(JSON.stringify({repairRows:0,verifiedRows:rows.length}));
    return;
  }
  // ASCII-only SQL survives either UTF-8 or legacy PowerShell clipboard decoding.
  const json = JSON.stringify(changes).replace(/[^\x00-\x7f]/g, char => '\\u' + char.charCodeAt(0).toString(16).padStart(4, '0'));
  const sql = `-- Repair only the exact corrupted values read when this file was generated.
-- No images, hours or unrelated edits are changed. Safe to run again.
begin;
with changes as (select value->'old' as old, value->'fixed' as fixed from jsonb_array_elements($encoding_repair$${json}$encoding_repair$::jsonb)),
repaired as (
update public.farm_content as f set
 intro=c.fixed->>'intro',
 paragraphs=array(select jsonb_array_elements_text(c.fixed->'paragraphs')),
 production=c.fixed->'production',
 source_url=c.fixed->>'source_url'
from changes c
where f.farm_id=c.old->>'farm_id'
 and f.intro=c.old->>'intro'
 and to_jsonb(f.paragraphs)=c.old->'paragraphs'
 and f.production=c.old->'production'
 and f.source_url is not distinct from (c.old->>'source_url')
returning f.farm_id)
select count(*) as repaired_rows from repaired;
commit;
`;
  const path = 'supabase/migrations/202611300002_repair_content_encoding.sql';
  fs.writeFileSync(path, sql, 'utf8');
  console.log(JSON.stringify({repairRows:changes.length,asciiOnly:! /[^\x00-\x7f]/.test(sql),path}));
}
main().catch(error => {console.error(error.message);process.exitCode=1;});
