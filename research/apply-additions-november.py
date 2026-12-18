import json
from pathlib import Path
R=Path(__file__).resolve().parents[1]; O=R/'research/additions-2026-11-02'
entries=json.loads((O/'entries.json').read_text(encoding='utf-8'))
p=R/'src/data/locations.ts';s=p.read_text(encoding='utf-8');start=s.index('= [')+2;end=s.rindex(']')+1;data=json.loads(s[start:end]);ids={f['id'] for f in data}
for e in entries:
 if e['farm']['id'] not in ids: data.append(e['farm'])
assert len(data)==len({f['id'] for f in data})==256
p.write_text(s[:start]+json.dumps(data,ensure_ascii=False,indent=2)+s[end:],encoding='utf-8')
p=R/'src/types/locations.ts';s=p.read_text(encoding='utf-8').replace('  source?: string;','  source?: string;\n  openingHoursNote?: string;');p.write_text(s,encoding='utf-8')
p=R/'src/components/ProductionFilters.tsx';s=p.read_text(encoding='utf-8').replace('createContext({ organic: false, grass: false, setOrganic: (_value: boolean) => {}, setGrass: (_value: boolean) => {} })','createContext<{ organic: boolean; grass: boolean; setOrganic: (value: boolean) => void; setGrass: (value: boolean) => void } | null>(null)').replace('  const state = useContext(Context);','  const state = useContext(Context);\n  if (!state) throw new Error("ProductionFilterProvider is required");');p.write_text(s,encoding='utf-8')
p=R/'src/components/DenmarkMap.tsx';s=p.read_text(encoding='utf-8').replace('openGroup.region === selectedRegion && <div','openGroup.region === selectedRegion && openGroup.locations.some(accepts) && <div');p.write_text(s,encoding='utf-8')
for f in ['src/components/LocationItem.tsx','src/components/RegionFilteredList.tsx']:
 p=R/f;s=p.read_text(encoding='utf-8');s=s.replace('encodeURIComponent(`${location.address}, ${location.postalCode} ${location.city}`)','encodeURIComponent(location.id === "den-lille-mark" ? `${location.coordinates.latitude},${location.coordinates.longitude}` : `${location.address}, ${location.postalCode} ${location.city}`)')
 needle='<div className="location-actions">';s=s.replace(needle,'{location.openingHoursNote && <p className="travel-note">{location.openingHoursNote} {location.source && <a href={location.source} target="_blank" rel="noreferrer">Se kilden ↗</a>}</p>}\n          '+needle)
 p.write_text(s,encoding='utf-8')
p=R/'mobile/src/app/farm/[id].tsx';s=p.read_text(encoding='utf-8').replace('  const images =','  const destination = farm.id === "den-lille-mark" ? `${farm.latitude},${farm.longitude}` : address;\n  const images =').replace('encodeURIComponent(address)','encodeURIComponent(destination)');p.write_text(s,encoding='utf-8')
p=R/'research/production-claims/build-review.py';s=p.read_text(encoding='utf-8');needle="(OUT/'review.json').write_text";idx=s.index(needle)
addon="""# Explicit, manually reviewed additions/updates; keep these on regeneration.
for extra_file in sorted((ROOT/'research').glob('additions-*/production-review.json')):
 for extra in json.loads(extra_file.read_text(encoding='utf-8')):
  review=[r for r in review if r['id']!=extra['id']]
  review.append(extra)
  for kind in ('organic','grass'):
   registries[kind][extra['id']]={k:v for k,v in extra[kind].items() if k in ('status','source_url','note','checked_at')}
"""
s=s[:idx]+addon+s[idx:];s=s.replace('Alle 246 publicerede steder indgår.','De oprindelige 246 steder samt efterfølgende dokumenterede tilføjelser indgår.');p.write_text(s,encoding='utf-8')
# Keep review-neutralized description in sync with newly verified Knudsen evidence.
p=R/'shared/production/reviewed-descriptions.json';d=json.loads(p.read_text(encoding='utf-8'));d['knudsens-oeko-graesaeg']='Økologiske græsæg i en lille selvbetjent bod på Baungårdsvej. Friske æg kan hentes alle ugens dage; se Facebook for aktuelle oplysninger.';p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Added 11 shops; 256 physical entries. Shared filter sources and route corrections updated.')
