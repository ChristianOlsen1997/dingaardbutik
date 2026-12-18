/* eslint-disable @typescript-eslint/no-require-imports */
require('./lib/load-ts.cjs');
const assert = require('node:assert/strict');
const {resolveProfileAddress,mapPosition} = require('../src/lib/portal/address.ts');
const {productionForEditor,matchesProductionFilters,productionDetails} = require('../shared/production.ts');
const {applyPublicProfile} = require('../src/lib/public-profiles.ts');
async function main() {
 const blank={organic:null,grass_fed:null,spray_free:null};
 assert.equal(productionForEditor('copenhagen-goat-milk').grass_fed.status,'source-confirmed');
 assert.deepEqual(productionForEditor('copenhagen-goat-milk',{production:blank}),blank,'explicit online removals must not revive scraped data');
 const farm={id:'copenhagen-goat-milk',editorial:{production:{...blank,organic:{status:'source-confirmed',source_kind:'owner-provided',note:'Vores økologiske æg.'},grass_fed:{status:'unconfirmed',note:'Previously grass-fed.'}}}};
 assert.equal(matchesProductionFilters(farm,{organic:true,sprayFree:false,grassFed:false}),true);
 assert.equal(matchesProductionFilters(farm,{organic:true,sprayFree:true,grassFed:false}),false);
 assert.equal(matchesProductionFilters(farm,{organic:false,sprayFree:false,grassFed:true}),false);
 assert.deepEqual(productionDetails(farm).map(r=>r.id),['organic']);
 const input={address:'Roskildevej 603',postal:'4174',city:'Jystrup',region:'sjaelland'};
 const house={status:'3',vejnavn:'Roskildevej',husnummertekst:'603',postnummer:{postnr:'4174'},adgangspunkt:{geometri:{crs:{properties:{name:'EPSG:25832'}},coordinates:[682893.7,6156018.95]}}};
 const hit={type:'husnummer',id:'0a3f5084-10bc-32b8-e044-0003ba298018',vejnavn:'Roskildevej',husnummer:'603'};
 const fake=async url=>new Response(JSON.stringify(url.includes('/soeg?')?{fund:[hit]}:{husnummer:house}));
 const resolved=await resolveProfileAddress(input,fake);
 assert.ok(resolved.latitude>55.5 && resolved.latitude<55.6 && resolved.longitude>11.8 && resolved.longitude<12.0,'official UTM point converts to Jystrup');
 assert.deepEqual(mapPosition(8.44687340696684,54.727718541943865),{x:90.9,y:738.1});
 await assert.rejects(resolveProfileAddress({...input,postal:'9000'},fake),/entydigt/);
 await assert.rejects(resolveProfileAddress(input,async()=>new Response('{}',{status:503})),/utilgængeligt/);
 await assert.rejects(resolveProfileAddress({...input,address:'Wrong address 1'},fake),/entydigt/);
 house.status='4';await assert.rejects(resolveProfileAddress(input,fake),/entydigt/);house.status='3';
 const location={address:resolved.address,postalCode:resolved.postal_code,city:resolved.city,region:resolved.region_id,coordinates:{latitude:resolved.latitude,longitude:resolved.longitude},mapPosition:resolved.legacy_map_position};
 const updated=applyPublicProfile({id:'copenhagen-goat-milk',address:'Old',region:'nordjylland'},{ownerUpdated:true,location,products:[],phone:null,website:null,hours:null});
 assert.deepEqual(updated.coordinates,location.coordinates);assert.equal(updated.region,'sjaelland');assert.equal(updated.postalCode,'4174');
 console.log('PASS: shared owner filter behavior, scraped prefill/removals, official coordinate conversion, invalid address handling and web map/address updates');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
