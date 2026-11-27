import fs from 'node:fs/promises';

const rows = [
  ['calendula-gaardbutik', 'Calendula Gårdbutik', 'syddanmark', 'Snødevej 142', '5953', 'Tranekær', '53628898', 'https://www.facebook.com/calendulapermakultur', 'Gårdbutik i Snøde på Langeland med egne sæsongrøntsager og udvalgte fødevarer fra Langeland og Sydfyn, blandt andet kød fra lokale producenter.', 'https://www.visitdenmark.dk/danmark/explore/calendula-gaardbutik-i-snoede-gdk1162293'],
  ['rixgaarden', 'Rixgården Gårdbutik', 'midtjylland', 'Gjandrup Byvej 9', '8920', 'Randers NV', '', '', 'Gårdbutik ved Gjandrup nær Randers med æg, frugt og grønt. Kontakt butikken for aktuelt udvalg og åbningstider.', 'https://akra.dk/producenter/rixgaarden/'],
  ['laden-langaa', 'Laden Langå Gårdbutik', 'midtjylland', 'Højvangsvej 2', '8870', 'Langå', '', 'https://www.facebook.com/p/Laden-Lang%C3%A5-G%C3%A5rdbutik-61589205001997/', 'Gårdbutik på Højvangsvej i Langå med surdejsbrød og kager samt lokale produkter og håndværk. Se butikkens Facebook-side for det aktuelle udvalg og åbningstider.', 'https://langaa.dk/langaas-nye-gaardbutik-er-et-tilloebsstykke/'],
  ['lov-gaardbutik', 'Lov Gårdbutik', 'sjaelland', 'Østre Kærvej 6', '4700', 'Næstved', '27246477', 'https://www.facebook.com/p/Lov-G%C3%A5rdbutik-61595226936745/', 'Gårdbutik i Lov ved Næstved. Følg butikken på Facebook for aktuelt udvalg og åbningstider.', 'https://www.krak.dk/lov%2Bg%C3%A5rdbutik%2Bn%C3%A6stved/305067162/firma'],
  ['langebjerggaard-eskebjerg', 'Langebjerggård', 'sjaelland', 'Alleshavevej 66', '4593', 'Eskebjerg', '22969684', 'https://langebjerggard.dk/', 'Gårdbutik ved Eskebjerg med æg, kylling, kaninkød, lammekød og røgvarer samt uld, strikkevarer, honning, øl og marmelade. Spørg gården om sæsonens udvalg.', 'https://aabentlandbrug.dk/besoeg-en-gaardbutik/kort/langebjerggaard/'],
  ['by-nygaard', 'by Nygaard', 'sjaelland', 'Basnæsvej 2', '4230', 'Skælskør', '24487893', 'https://bynygaard.dk/', 'Gårdbutik nær Skælskør med salg af æg, ifølge ejerens henvendelse. På stedet er der også garnbutik med garn og tilbehør til strik, hækling og broderi.', 'https://bynygaard.dk/'],
  ['vestermark-skovlandbrug', 'Vestermark Skovlandbrug', 'nordjylland', 'Hammervej 81', '9381', 'Sulsted', '60640626', 'https://skovlandbruget.dk/', 'Vestermark Skovlandbrug ved Sulsted er et mangfoldigt skovlandbrug med vejbod og planteskole. I vejboden finder du sæsonens frugt, grøntsager og andre produkter fra egen produktion – blandt andet kartofler, jordbær, ærter, æbler, græskar, squash, æg og æblemost. Der er også mulighed for pluk-selv-blomster i sæsonen. Produktionen bygger på økologiske dyrkningsprincipper, men ikke alle varer er økologisk certificerede. I planteskolen produceres frugttræer og bærbuske, og der sælges desuden podede valnødde- og ægte kastanjetræer med afhentning efter aftale.', 'https://skovlandbruget.dk/'],
];

// Inverse UTM zone 32N (ETRS89 / EPSG:25832), used by DAR.
function fromUTM(easting, northing) {
  const a=6378137, e=0.0818191910428, e1=(1-Math.sqrt(1-e*e))/(1+Math.sqrt(1-e*e)), k=.9996;
  const mu=northing/k/(a*(1-e*e/4-3*e**4/64-5*e**6/256));
  const p=mu+(3*e1/2-27*e1**3/32)*Math.sin(2*mu)+(21*e1**2/16-55*e1**4/32)*Math.sin(4*mu)+151*e1**3/96*Math.sin(6*mu)+1097*e1**4/512*Math.sin(8*mu);
  const ep=e*e/(1-e*e), n=a/Math.sqrt(1-e*e*Math.sin(p)**2), t=Math.tan(p)**2, c=ep*Math.cos(p)**2, r=a*(1-e*e)/(1-e*e*Math.sin(p)**2)**1.5, d=(easting-500000)/(n*k);
  const lat=p-n*Math.tan(p)/r*(d*d/2-(5+3*t+10*c-4*c*c-9*ep)*d**4/24+(61+90*t+298*c+45*t*t-252*ep-3*c*c)*d**6/720);
  const lon=(d-(1+2*t+c)*d**3/6+(5-2*c+28*t-3*c*c+8*ep+24*t*t)*d**5/120)/Math.cos(p);
  return {latitude:lat*180/Math.PI,longitude:9+lon*180/Math.PI};
}
const merc = lat => Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));
function project({latitude:lat,longitude:lon}) {
  return {x:+(90.9+(545.5-90.9)/(11.975559929457779-8.44687340696684)*(lon-8.44687340696684)).toFixed(1),y:+(738.1+(449.5-738.1)/(merc(56.000749030975314)-merc(54.727718541943865))*(merc(lat)-merc(54.727718541943865))).toFixed(1)};
}
async function get(url) { const r=await fetch(url,{signal:AbortSignal.timeout(45000)}); if(!r.ok)throw Error(`${r.status} ${url}`); return r.json(); }
const entries=[], addresses=[];
for(const [id,name,region,address,postalCode,city,phone,website,description,source] of rows) {
  const cache=`research/additions-2026-11-26/${id}-address.json`;
  let house;
  try { house=JSON.parse(await fs.readFile(cache,'utf8')); }
  catch {
    const hits=await get(`https://adressevaelger.dk/husnumre/soeg?tekst=${encodeURIComponent(address+', '+postalCode)}&token=adressevaelger123`);
    const hit=hits.fund.find(h=>h.type==='husnummer' && h.vejnavn+' '+h.husnummer===address);
    if(!hit)throw Error(`No exact DAR match: ${id}`);
    house=(await get(`https://adressevaelger.dk/husnumre/${hit.id}?token=adressevaelger123`)).husnummer;
    await fs.writeFile(cache,JSON.stringify(house,null,2)+'\n');
  }
  if(house.postnummer.postnr!==postalCode)throw Error(`Postcode mismatch: ${id}`);
  const coordinates=fromUTM(...house.adgangspunkt.geometri.coordinates);
  const entry={id,name,region,address,postalCode,city,coordinates,mapPosition:project(coordinates),description,source};
  if(phone)entry.phone=phone;
  if(website)entry.website=website;
  if(id==='vestermark-skovlandbrug')entry.openingHoursNote='Træer og planter afhentes efter aftale. Udvalget i vejboden varierer med sæsonen.';
  entries.push(entry);
  addresses.push({id,coordinates});
  console.log(id,coordinates);
}
await fs.writeFile('research/additions-2026-11-26/entries.json',JSON.stringify(entries,null,2)+'\n');
const file='src/data/locations.ts';
const old=await fs.readFile(file,'utf8');
const existing=JSON.parse(old.slice(old.indexOf('= [')+2).trim().replace(/;$/,''));
for(const entry of entries) {const i=existing.findIndex(e=>e.id===entry.id); if(i<0)existing.push(entry);else existing[i]=entry;}
await fs.writeFile(file,'import type { Location } from "@/types/locations";\n\n// Reviewed sources and limitations: research/gaardbutikker-kilder.md and research/additions-2026-11-26/README.md\nexport const locations: Location[] = '+JSON.stringify(existing,null,2)+';\n');
