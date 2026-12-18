"""Manual allowlists from the 2026-11-02 source review. Never infer from app descriptions.
Unknown is not a claim of non-organic farming. Recheck sources before adding IDs.
"""
import json,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'research/production-claims'
farms=json.loads((OUT/'farms.json').read_text(encoding='utf-8'))
# Each pattern selects evidence already read by the reviewer, not a classifier.
organic={
'aarstiderne':'I vores økologiske gårdbutik','abildskaer':'Økologisk gårdbutik','ausumgaard':'Din økologiske landmand','baastrup-skovgaard':'statskontrolleret','baksminde':'gården certificeret økologisk','bigaard-oekologisk-gartneri':'Bigaard Økologisk Gartneri','birkemosegaard':'Økologiske og biodynamiske specialiteter','birkemosehus':'Økologisk Høstmarked','birthesminde':'Økologiske slow grise','bodebjergvej-42':'Økologisk bondegård','buresoedal':'vores lille økologiske landbrug','butik-pilti':'økologisk kød fra egen køer','det-lille-oekori':'Gode lokale og økologiske råvarer','dreyers':'økologisk kød i høj kvalitet direkte fra gårdens egen','drivhuset':'Økologiske grønsager','farm-living-ged-og-groent':'Landbruget drives økologisk','farmersmarket-i-helsinge':'egen besætning af økologiske høns','fjerland':'Økologisk fjerkræ af eget opdræt','fridalund':'Økologisk frilandsgris','frydenlund-slots-frugtplantage-gaardbutikken':'Vi dyrker 100% økologisk','gaardbutik-paa-ajstrupvej':'sprøjtefri og økologiske siden 1982','gartneriet-lumbygaard':'Landbrugsdelen handler om økologisk kød','gartneriet-roedmose':'Økologiske grøntsager','gothenborg':'økologisk fjerkræproduktion','gram-slot':'levende, økologisk landbrug','grantoftegaard':'Økologisk landbrug','grennessminde':'økologiske bageri i Taastrup producerer','haekbaek-oekologiske-frugtplantage':'dyrke Hækbæks arealer økologisk','hammersly':'Vi dyrker økologiske grøntsager','havredal-gaardbutik':'økologisk okse- og svinekød fra Havredals eget','hedeagergaard':'fremstille økologiske og biodynamiske fødevarer','hegnsholt':'har vi økologisk','hegnstrup-oekologisk-jordbrug':'Økologisk dyrkning','holistia':'Økologisk gartneri','jordkaergaard':'Økologisk FrilandsGrønt fra egen jord','kaloe-oekologisk-gaardbutik':'Kalø Økologisk Gårdbutik','kokaergaard':'økologiske græs-ÆG','laboellegaard':'vores økologiske / biodynamiske jordbrug','lille-jord':'Økologiske fødevarer','lindbjerggaard':'Økologisk kød','maansson':'Certifikater – økologiske æg','mejnerts-gaardbutik':'Vi dyrker og høster selv alt vores korn på vores egne økologiske','moellebakkegaard-gaardbutik':'Økologisk gård og gårdbutik','noerbys-groentsager':'Økologisk gårdbutik','noergaards-geder':'Økologisk gedegouda','nystedgaard':'Økologisk landbrug','oekobo-bjoernoe':'Vores økologiske landmænd','oekogaardene':'Økologisk kød fra egne dyr','oekoladen':'et økologisk landbrug med gartneri','oellingegaard':'Erklæring om økologikontrol','palleshavegaard':'er et økologisk og regenererende landbrug','peters-gartneri':'økologisk gårdbutik','pluk-selv-aarhus':'økologisk pluk selv mark','roenhoejgaard':'Økologiske frilandsænder','rosilde-hoejgaard':'Økologisk Landbrug & gårdbutik','rydskovgaard':'Økologisk landbrug','soetofte-gaardmejeri':'Økologisk Mejeri','solhoejgaard-oekologi':'Gårdbutik med økologisk svinekød','solskin':'Vi er et økologisk og biodynamisk landbrug','steensgaard':'Siden 2013 har Steensgaard drevet et økologisk landbrug','stengaarden':'Stengården er et økologisk familielandbrug','stensboelgaard':'Økologisk landbrug og gårdbutik','thorshoejgaard':'havde vi Ø mærket igen','thy-oekobaer':'Økologisk bær','tinnetgaard':'Økologisk Hereford kvæg','toftegaard-oekologi':'Et familiedrevet økologisk landbrug','toftegaarden':'økologisk kød fra vores egne dyr','troldgaarden':'Økologisk landbrug','varde-aadal':'Familiedrevet økologisk landbrug','vester-krogsgaard':'Økologiske kyllinger, oksekød','vild-hvede':'Vores korn er dyrket økologisk','vores-lille-gaard':'Vi sælger økologisk kød','yduns-have':'Økologisk gård','oesterlund':'I 2009 blev gården økologisk','saxenhoej':'Besøgsgården er et økologisk landbrug'
}
grass={
'baastrup-skovgaard':'100% græsfodret','buresoedal':'udelukkende fodret med græs','hedeagergaard':'Vores kvæg er kun fodret med græs','jysk-naturkoed':'100 % græs','koed-og-ko':'udelukkende af grovfoder','lille-jord':'100% græsfodret','lindbjerggaard':'Vores kvæg er græsfodrede','norlin-wagyu':'udelukkende har levet af græs','oekogaardene':'hvor de lever 100% af græs','soeagergaard':'grass-fed beef','soetofte-gaardmejeri':'Økologisk kød fra græsfodrede køer','solkaergaard':'græsfodret','stengaarden':'Oksekød fra græsfodret kvæg','troldgaarden':'græsfodrede','lamdrup-naturkoed':'Dyrene lever af græs','brodamgaard':'Græsfodret kvæg'
}
notes={
'birkemosegaard':'Gårdens hovedsortiment er økologisk/biodynamisk. Enkelte varer, bl.a. honning og forårsruller, er ikke økologiske.',
'farmersmarket-i-helsinge':'Økologien er bekræftet for gårdens egne æg; det gælder ikke nødvendigvis hele sortimentet.',
'grennessminde':'Økologien er bekræftet for stedets eget bageri.',
'rydskovgaard':'Økologien gælder bl.a. oksekødet. Gårdens svinekød må ifølge producenten ikke sælges som økologisk.',
}
manual={
('naturmaelk-butikken','organic'):('https://www.naturmaelk.dk/faq/','Ja. Mejeriet er 100% økologisk.','Mejeriets egne produkter er økologiske.'),
('verningelund','organic'):('https://verningelund.dk/om-verningelund/','Verningelund er en økologisk gård','Bekræftet i søgemaskinens uddrag fra producentens egen side; direkte hentning fejlede.'),
('toftegaards-oerbaek','grass'):('https://toftegaards-gaardbutik.dk/oekologisk-koed-fyn/','oksekødsudskæringer fra full-grass-fed naturplejekvæg','Oksekød fra græsfodret naturplejekvæg. Bekræftet i uddrag fra producentens egen side.')
}
exclusions={
'munkebjerggaard':('not-confirmed','Ejeren af oversigten har afklaret: dyrker efter økologiske principper, ikke økologisk. Ingen ØKO-markering.'),
'noerregaarden':('pending','Egen side siger, at certificering til økologi er i gang. Ikke markeret som færdigt certificeret.'),
'brodamgaard':('uncertain','Egen side bruger både økologisk orienteret og økologisk gårdbutik. Afventer entydig bekræftelse.'),
'rokkedysse':('not-confirmed','Egen side oplyser, at produktionen ikke er økologisk certificeret.'),
'omfaun':('not-confirmed','Egen side oplyser manglende økologisk certificering.'),
'byaasgaard':('not-confirmed','Økologiske principper er ikke dokumentation for økologisk produktion.'),
}
grass_exclusions={
'aakandegaard':('planned','Græsfodret oksekød annonceres først fra 2029.'),
'holmelund':('mixed-feed','Egen side oplyser tilskud af valset havre til slagtedyr. Ikke optaget i det konservative filter.'),
'rydskovgaard':('mixed-feed','Kreaturer får også korn på marken. Afventer tydelig afgrænsning af græsfodret sortiment.'),
'omfaun':('unavailable-product','Græsfodret lammekød er beskrevet, men de fundne varer er udsolgt. Afventer aktuelt sortiment.')
}
def evidence(pages,pattern):
 for p in pages:
  text=re.sub(r'\s+',' ',p.get('text',''))
  m=re.search(re.escape(pattern),text,re.I)
  if m:return p['url'],' '.join(text[m.start():].split()[:24])
 raise ValueError('Missing evidence: '+pattern)
registries={'organic':{},'grass':{}}
review=[]
for farm in farms:
 id=farm['id'];p=json.loads((OUT/'pages'/(id+'.json')).read_text(encoding='utf-8'))
 record={'id':id,'name':farm['name'],'checked_at':'2026-11-02','sources':[{'url':x['url'],'status':x['status']} for x in p['pages']]}
 for kind,allow in [('organic',organic),('grass',grass)]:
  status={'status':'unconfirmed','source_url':None,'note':None,'reason':'Ingen tilstrækkelig dokumentation i de gennemgåede offentlige kilder. Ikke en konklusion om, at stedet ikke er '+('økologisk.' if kind=='organic' else 'græsfodret.')}
  if id in allow:
   url,excerpt=evidence(p['pages'],allow[id]);status={'status':'source-confirmed','source_url':url,'evidence_excerpt':excerpt,'note':notes.get(id) if kind=='organic' else 'Producenten oplyser græsfodret oksekød. Det gælder ikke automatisk alle varer eller 100 % græsfodring.'}
  if (id,kind) in manual:
   url,excerpt,note=manual[(id,kind)];status={'status':'source-confirmed','source_url':url,'evidence_excerpt':excerpt,'note':note if kind=='grass' else None,'review_note':note}
  excluded=(exclusions if kind=='organic' else grass_exclusions).get(id)
  if excluded:status={'status':excluded[0],'source_url':farm.get('website_url'),'note':None,'reason':excluded[1]}
  if kind=='grass' and id=='norlin-wagyu':status['note']='Græsfodringen gælder det almindelige oksekød. Wagyu-kvæget får en anden, sammensat diæt.'
  status['checked_at']='2026-11-02';record[kind]=status
  registries[kind][id]={k:v for k,v in status.items() if k in ('status','source_url','note','checked_at')}
 review.append(record)
# Explicit, manually reviewed additions/updates; keep these on regeneration.
for extra_file in sorted((ROOT/'research').glob('additions-*/production-review.json')):
 for extra in json.loads(extra_file.read_text(encoding='utf-8')):
  review=[r for r in review if r['id']!=extra['id']]
  review.append(extra)
  for kind in ('organic','grass'):
   registries[kind][extra['id']]={k:v for k,v in extra[kind].items() if k in ('status','source_url','note','checked_at')}
(OUT/'review.json').write_text(json.dumps(review,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
for kind,filename in [('organic','organic-status.json'),('grass','grass-fed-status.json')]:
 (ROOT/'shared/production'/filename).write_text(json.dumps(registries[kind],ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 print(kind,sum(x['status']=='source-confirmed' for x in registries[kind].values()))
lines=['# Kontrol af økologi og græsfodring','', 'Gennemgået 2. november 2026. De oprindelige 246 steder samt efterfølgende dokumenterede tilføjelser indgår. Der er forsøgt adgang til egne hjemmesider, relevante undersider og offentlige profiler. Loginmure, fejl og manglende udsagn er IKKE bekræftelse.','', 'ØKO kræver et tydeligt udsagn om producentens økologiske fødevarer/drift eller en klart økologisk butik. Principper, sprøjtefri dyrkning, økologisk foder og enkelte videresolgte varer er ikke tilstrækkeligt. Markeringen er kildebaseret, ikke vores egen certificering.','', 'Græsfodret kræver et tydeligt udsagn om et aktuelt græsfodret sortiment eller en beskrivelse af udelukkende græs/hø/wrap. Afgræsning alene er ikke nok. Filteret lover ikke 100 % eller alle dyrearter; se noter på profilen.','', 'Ved uklarhed vises intet mærke. Ubekræftet betyder ikke konventionel. Se review.json for begrundelser og alle afprøvede kilder.','', '| Sted | Økologisk | Græsfodret |','|---|---|---|']
for r in review:
 def cell(k):
  d=r[k];return ('[Bekræftet]('+d['source_url']+')') if d['status']=='source-confirmed' else d['status']
 lines.append('| '+r['name']+' | '+cell('organic')+' | '+cell('grass')+' |')
(OUT/'README.md').write_text('\n'.join(lines)+'\n',encoding='utf-8')
