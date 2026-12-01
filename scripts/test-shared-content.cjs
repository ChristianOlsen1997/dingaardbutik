require('./lib/load-ts.cjs');
const assert = require('node:assert/strict');
const { parseFarmContent } = require('../shared/content-types.ts');
const { loadFarmContent } = require('../shared/load-farm-content.ts');
const { profileContent } = require('../shared/profile-content.ts');
const { matchesProductionFilters, productionDetails, descriptionFor } = require('../shared/production.ts');

async function main() {
  const { repairTextEncoding } = require('../shared/repair-text-encoding.ts');
  const original = 'Gårdbutik med kød, æg. Skørping – råvarer. 🌱';
  const broken = new TextDecoder('windows-1252').decode(Buffer.from(original));
  assert.equal(repairTextEncoding(broken), original);
  assert.equal(repairTextEncoding(original), original);
  assert.equal(repairTextEncoding('Claus sælger mælk til 50 kr.'), 'Claus sælger mælk til 50 kr.');
  const blank={organic:null,spray_free:null,grass_fed:null};
  const farm={id:'abildskaer',description:'Bundled introduction',editorial:parseFarmContent({farm_id:'abildskaer',intro:'Ny tekst fra databasen',paragraphs:[],production:blank,source_url:null})};
  assert.equal(descriptionFor(farm),'Ny tekst fra databasen');
  assert.deepEqual(profileContent(farm).paragraphs,[],'Deleting online paragraphs must not revive old local stories');
  assert.deepEqual(productionDetails(farm),[],'Removing online claims must not revive old local claims');
  assert.equal(matchesProductionFilters(farm,{organic:true,sprayFree:false,grassFed:false}),false);
  const claim={status:'source-confirmed',note:'Delvis græsfodring',source_url:null};
  farm.editorial.production={organic:claim,spray_free:null,grass_fed:claim};
  assert.equal(matchesProductionFilters(farm,{organic:true,sprayFree:false,grassFed:true}),true);
  assert.equal(matchesProductionFilters(farm,{organic:true,sprayFree:true,grassFed:true}),false);
  assert.throws(()=>parseFarmContent({...farm.editorial,production:{organic:null}}));
  assert.throws(()=>parseFarmContent({...farm.editorial,paragraphs:[{bad:true}]}));
  const calls=[];
  const makeRow=i=>({...farm.editorial,farm_id:'farm-'+i});
  const fetcher=async (url,options)=>{calls.push({url,options});return new Response(JSON.stringify(calls.length===1?Array.from({length:500},(_,i)=>makeRow(i)):[makeRow(500)]));};
  const records=await loadFarmContent('https://example.supabase.co','public-test-key',undefined,fetcher);
  assert.equal(Object.keys(records).length,501);
  assert.match(calls[1].url,/offset=500/);
  assert.equal(calls[0].options.cache,'no-store');
  assert.equal(calls[0].options.headers.apikey,'public-test-key');
  await assert.rejects(loadFarmContent('https://example.supabase.co','test',undefined,async()=>new Response('{}',{status:503})),/HTTP 503/);
  console.log('Passed: online edits/removals, shared profile/filter rules, validation, pagination and failed reads.');
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
