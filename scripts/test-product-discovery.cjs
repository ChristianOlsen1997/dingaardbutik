/* eslint-disable @typescript-eslint/no-require-imports */
require('./lib/load-ts.cjs');
const assert = require('node:assert/strict');
const {matchesFarmQuery,matchesProductQuery,productSuggestions}=require('../shared/product-search.ts');
const {farmAssortment,productCategoryIds}=require('../shared/assortment.ts');
const {findFarms,resolveArea}=require('../shared/discovery.ts');
const {searchLocations}=require('../src/lib/location-search.ts');
const categories=require('../shared/product-categories.json');
const reviewed=require('../shared/farm-assortments.json');
const raw=require('../shared/raw-milk-records.json');
const postal=require('../src/data/postal-codes.json');
const product=(id,offer,available=true)=>({id,name:categories.find(c=>c.id===id).label,category_ids:[id],is_available:available,is_on_offer:offer});
const fixture=(id,products,premium=false,latitude=57.05)=>({id,name:id,description:'Oksekød og kartofler',kind:'farm',city:'Aalborg',postal_code:'9000',address:'Testvej 1',latitude,longitude:9.92,premium_status:premium,farm_products:products});
const farms=[fixture('Forkert tilbud',[product('oksekoed',false),product('kartofler',true)]),fixture('Tilbud uden førpris',[product('oksekoed',true)]),fixture('Skjult tilbud',[product('oksekoed',true,false)]),fixture('Plus tilbud',[product('oksekoed',true)],true,57.1),fixture('Plus udenfor',[product('oksekoed',true)],true,56)];
assert(!matchesFarmQuery(farms[0],'oksekød',true),'an unrelated offer must never qualify');
assert(!matchesFarmQuery(farms[0],'',true,'oksekoed'),'category picker must match the offered product');
assert(matchesFarmQuery(farms[0],'',true,'kartofler'),'category picker matches actual offers');
assert(!matchesFarmQuery(farms[0],'kartofler',true,'oksekoed'),'query and picker cannot combine different products');
assert(matchesFarmQuery({id:'copenhagen-goat-milk',name:'Copenhagen Goat Milk',description:''},'',false,'raa-maelk'),'picker includes the reviewed range');
assert(!matchesFarmQuery({id:'copenhagen-goat-milk',name:'Copenhagen Goat Milk',description:''},'',false,'gulerodder'),'picker excludes unrelated farms');

assert(matchesFarmQuery(farms[1],'oksekød',true),'before price is not required');
assert(!matchesFarmQuery(farms[2],'oksekød',true),'hidden offers are excluded');
assert(matchesFarmQuery(farms[0],'kartoffel',true),'singular category synonym');
assert(!matchesFarmQuery(farms[0],'oksekød kartofler',true),'categories cannot be combined from different products');
assert(!matchesProductQuery(product('svinekoed',true),'is'),'ice cream must not match grisekød');
assert(!matchesProductQuery(product('saft',true),'ost'),'cheese must not match most');
const web=farms.map(f=>({...f,products:f.farm_products,premium:f.premium_status,coordinates:{latitude:f.latitude,longitude:f.longitude},region:'nordjylland',postalCode:f.postal_code,mapPosition:{x:1,y:1}}));
const appIds=findFarms(farms,'oksekød',postal['9000'],50,true).map(x=>x.farm.id);
assert.deepEqual(appIds,['Plus tilbud','Tilbud uden førpris']);
assert.deepEqual(searchLocations(web,'oksekød Aalborg',undefined,undefined,true).matches.map(x=>x.location.id),appIds,'web and app same nearby offers');
assert.deepEqual(searchLocations(web,'9000 oksekød','nordjylland',undefined,true).matches.map(x=>x.location.id),appIds);
for(const id of Object.keys(raw)){const farm={id,name:id,description:''};assert(farmAssortment(farm).some(c=>c.id==='raa-maelk'));assert(matchesFarmQuery(farm,'råmælk'));assert(matchesFarmQuery(farm,'rå mælk'));}
assert(!productCategoryIds({...product('gedemaelk',false),name:'Pasteuriseret gedemælk'}).includes('raa-maelk'));
assert(productCategoryIds({...product('gedemaelk',false),name:'Rå Mælk'}).includes('raa-maelk'),'legacy explicit raw product');
assert(!matchesFarmQuery({id:'new-farm',name:'Ny gård',description:'Pasteuriseret gedemælk',products:[product('gedemaelk',false)]},'rå mælk'));
assert(farmAssortment({id:'new-farm',products:[product('gulerodder',false)]}).some(c=>c.id==='gulerodder'),'new owner products join assortment');
assert.equal(farmAssortment({id:'new-farm',products:[product('gulerodder',false,false)]}).length,0);
assert(matchesFarmQuery({id:'copenhagen-goat-milk',name:'Copenhagen Goat Milk',description:''},'cph'));
assert.equal(productSuggestions('rå')[0].id,'raa-maelk');
assert.equal(Object.keys(reviewed).length,267);
for(const ids of Object.values(reviewed)){assert.equal(new Set(ids).size,ids.length);assert(ids.every(id=>categories.some(c=>c.id===id)));}
assert(!farmAssortment({id:'farm-living-ged-og-groent'}).some(c=>c.id==='gedekoed'),'farm name is not product evidence');
assert(!farmAssortment({id:'gaardbutikken-planter-og-pesto'}).some(c=>c.id==='andre-grontsager'),'ingredients do not imply fresh produce sales');
assert.equal(resolveArea('9000 oksekød',postal).text,'oksekød');
console.log('PASS: shared offer search, same-product matching, hidden products, optional before price, distance/Plus ranking, aliases, raw-milk categories and 267 reviewed assortments.');

for (const [input,id] of [['is','is'],['æg','aeg'],['ost','ost'],['kart','kartofler'],['gris','svinekoed']]) {
  assert.deepEqual(productSuggestions(input).map(c=>c.id),[id]);
}
for (const [city,code] of [['Århus','8000'],['Odense','5000'],['København','1050']]) {
  for (const input of [city+' kart','kart '+city]) {
    const area=resolveArea(input,postal);
    assert.equal(area.center,postal[code]);
    assert.equal(area.text,'kart');
  }
}

const {productResults}=require('../src/lib/product-results.ts');
const mixed = {...web[0],products:[product('kartofler',true),product('oksekoed',false),product('aeg',true,false)]};
const items = searchLocations([mixed],'9000').matches;
assert.deepEqual(productResults(items,'','',false).map(row=>row.product.id),['kartofler','oksekoed']);
assert.deepEqual(productResults(items,'','',true).map(row=>row.product.id),['kartofler']);
assert.equal(productResults(items,'kartoffel','oksekoed',false).length,0);
assert.equal(productResults(items,'oksekød','',true).length,0);
assert.equal(productResults(items,'oksekød','',false).length,1);
assert.equal(productResults([{location:{...mixed,products:[]}}],'','',false).length,0);

const entries = [...require('../src/data/locations.ts').locations, ...require('../src/data/online-shops.ts').onlineShops];
const details = require('../shared/farm-specialties.json');
const matchedIds = (text, category, region) =>
  searchLocations(entries, text, region, category).matches.map(m => m.location.id).sort();

assert.deepEqual(entries.map(f => f.id).sort(), Object.keys(reviewed).sort());
for (const category of categories) {
  const expected = entries.filter(f => reviewed[f.id].includes(category.id)).map(f => f.id).sort();
  assert.deepEqual(matchedIds('', category.id), expected, category.label);
  assert.deepEqual(matchedIds(category.label), expected, category.label);
}
for (const id of Object.keys(require('../shared/farm-closures.json'))) {
  assert(!matchedIds('').includes(id), id + ' is closed');
}
for (const [id, names] of Object.entries(details)) {
  for (const name of names) assert(matchedIds(name).includes(id), id + ' / ' + name);
}
assert(matchedIds('', 'oksekoed').includes('rosenbeck'));
assert(matchedIds('Rosenbeck oksekød', 'oksekoed', 'nordjylland').includes('rosenbeck'));
assert(!matchedIds('', 'oksekoed', 'midtjylland').includes('rosenbeck'));
console.log('PASS: directory filters, free text, specialties and regional beef search.');

// The same persisted owner selection is consumed by the web and native records.
const {assortmentLabels,assortmentForEditor,parseSpecialties}=require('../shared/assortment.ts');
const {applyPublicProfile}=require('../src/lib/public-profiles.ts');
const editorialFarm=fixture('birkemosehus',[]);
assert(assortmentForEditor(editorialFarm).specialties.includes('Uld'));
const selection={categories:['aeg'],specialties:parseSpecialties('Havtornsirup, Havtornsirup\nVagtelæg')};
const appFarm={...editorialFarm,owner_assortment:selection};
const webFarm=applyPublicProfile(editorialFarm,{ownerUpdated:true,products:[],owner_assortment:selection});
for(const record of [appFarm,webFarm]){
  assert.deepEqual(assortmentLabels(record),['Æg','Havtornsirup','Vagtelæg']);
  assert(matchesFarmQuery(record,'',false,'aeg'));
  assert(matchesFarmQuery(record,'havtornsirup'));
  assert(!matchesFarmQuery(record,'oksekød'));
  assert(!matchesFarmQuery(record,'uld'));
  assert(!matchesFarmQuery(record,'æg',true));
  assert.deepEqual(assortmentLabels({...record,owner_assortment:{categories:[],specialties:[]}}),[]);
}
assert.equal(findFarms([appFarm],'havtornsirup').length,1);
assert.equal(searchLocations([webFarm],'havtornsirup').matches.length,1);
assert(farmAssortment({...appFarm,farm_products:[product('ost',false)]}).some(item=>item.id==='ost'));
console.log('PASS: owner assortment overrides, removals, free text, live products and web/app discovery');
