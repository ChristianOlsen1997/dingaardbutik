import json, math, sys, urllib.request, urllib.parse, os
from pathlib import Path
sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0,os.path.join(os.environ['TEMP'],'dingaardbutik-geocode-november'))
from pyproj import Transformer
R=Path(__file__).resolve().parents[1]; OUT=R/'research/additions-2026-11-02'
# Manually reviewed producer/tourism sources, not automatic classification.
rows=[
('gaardbutikken-marielyst','Gårdbutikken Marielyst','sjaelland','Bøtø Ringvej 4','4873','Væggerløse','60146900',None,'https://www.visitlolland-falster.dk/turist/planlaeg-din-ferie/gaardbutikken-marielyst-gdk1103128','Grøntsager og bær fra egne marker, bl.a. kartofler, jordbær, asparges og rabarber. Desuden most, honning og andre lokale specialiteter.',False,None),
('uldum-moelle','Uldum Mølle','midtjylland','Skolegade 25','7171','Uldum','75679484','https://uldummolle.dk/','https://uldummolle.dk/','Økologisk mel, gryn og hele kerner fra den historiske mølle. Møllebutikken er en del af møllemuseet.',True,'Frem til 1. december 2026: tirsdag kl. 10–16 og torsdag kl. 10–17. Se hjemmesiden for åbningstider derefter.'),
('strandgaardens-frugtplantage','Strandgårdens Frugtplantage','midtjylland','Vorsøvej 24','8700','Horsens',None,'https://www.facebook.com/p/Strandg%C3%A5rdens-Frugtplantage-100075798380485/',None,'Frugtplantage i Søvind med æbler, æg fra høns i plantagen og sæsonens grøntsager. Producenten oplyser, at egne kartofler dyrkes økologisk.',True,None),
('skovloekke-munkebo','Skovløkke Gårdbutik – Munkebo','syddanmark','Møllevejen 30','5330','Munkebo','30304208','https://skovloekke.dk/','https://goforlocal.dk/find-lokale-foedevarer/gaardbutikken-skovloekke-frilandsgroent','Gårdbutik i Dræby med kartofler, jordbær, ærter og sæsonens grøntsager fra Skovløkkes egne marker. Afgrøderne dyrkes uden sprøjtemidler under væksten. Dette er salgsstedet i Munkebo; Skovløkke har også butik i Marslev.',False,'Selvbetjening i sæsonen. Se producentens aktuelle oplysninger før besøget.'),
('den-lille-mark','Den Lille Mark','syddanmark','Marken ved Hvilehøjvej 29','5220','Odense SØ',None,'https://www.denlillemark.dk/',None,'Økologisk bylandbrug med grøntsager og pluk-selv-blomster. Marken ligger ved siden af Hvilehøjvej 29; der må ikke parkeres på den private ejendom. Brug kortets placering og producentens besøgsvejledning.',True,'Sæsonåbent fredag–søndag kl. 10–20. Se hjemmesiden for sæson og aktuelt salg.'),
('lysemosegaard','Lysemosegaard Gårdbutik','syddanmark','Assensvej 25','5250','Odense SV','22182879','https://www.facebook.com/people/Lysemosegaard-G%C3%A5rdbutik/100057260718188/',None,'Gårdbutik med sæsonens grøntsager, kartofler, jordbær og æg. Følg butikkens opslag for dagens udvalg.',False,'Butikkens opslag fra 21. juli oplyser alle dage kl. 9–20. Bekræft aktuelle åbningstider før besøget.'),
('oekomoelleriet-kragegaarden','Økomølleriet / Kragegaarden','syddanmark','Kirkeløkken 8','5750','Ringe','20812071','https://kragegaarden.dk/','https://kragegaarden.dk/KONTAKT/','Økologisk gårdbutik og mølleri ved Havndrup. Her sælges bl.a. eget stenmalet mel, gryn, hele kerner, kartofler og grøntsager.',True,'Døgnåben selvbetjening. Bemandet mandag–torsdag kl. 7–15.'),
('stokmosegaard','Stokmosegård','syddanmark','Skalkendrupvej 60','5800','Nyborg','31518030','https://www.facebook.com/stokmosegaard/',None,'Lille regenerativt og økologisk landbrug med æglæggende høns, hyldeblomster, grøntsager og geder. Se producentens opslag for aktuelt gårdsalg.',True,'Facebook-profilen angiver altid åbent. Kontakt gården om aktuelt gårdsalg før besøget.'),
('svanholm','Svanholm','hovedstaden','Svanholm Gods 4A','4050','Skibby','42140880','https://svanholm.dk/','https://svanholm.dk/besoeg-os/','Økologisk landbrug med grøntsager, kød og mælk fra egen produktion samt lokale specialiteter. Café og grøntsagssalg er vinterlukket indtil foråret 2027; se hjemmesiden for øvrige besøg og salg.',True,'Café og grøntsagssalg er vinterlukket frem til foråret 2027. Se hjemmesiden for aktuelle besøgs- og salgsmuligheder.'),
('knoldbjerggaard','Knoldbjerggaard','sjaelland','Løserupvej 40','4300','Holbæk','61755001','https://www.knoldbjerggaard.dk/','https://www.knoldbjerggaard.dk/pages/om-os','Regenerativt dyrkede grøntsager fra Tuse Næs. Der tilbydes grøntsagskasser med levering i sæsonen og afhentning efter bestilling. Dyrkning uden sprøjtemidler er ikke det samme som økologisk certificering.',False,'Bestilling og afhentning efter producentens aktuelle anvisninger. Kontakt gården før besøget.'),
('kaeragergaard-grisen','Kæragergård Grisen – gårdbutik','syddanmark','Søndergade 108C','7080','Børkop',None,'https://www.facebook.com/p/K%C3%A6ragerg%C3%A5rd-Grisen-100083066150967/','https://www.facebook.com/photo/?fbid=1134044079374453&set=a.134023119376559','Butik med svinekød, medister, pølser og andre kødvarer. Salgsstedet er i Søndergade i Børkop; gårdens adresse på Mørkholtvej er ikke butikkens besøgsadresse.',False,'Aktuelt opslag for uge 45: torsdag og fredag kl. 10–17. Se Facebook for aktuelle åbningstider.')
]
transform=Transformer.from_crs(25832,4326,always_xy=True)
def get(url):
 with urllib.request.urlopen(url,timeout=35) as res:return json.load(res)
def geo(id,address,post):
 cache=OUT/(id+'-address.json')
 if cache.exists(): return json.loads(cache.read_text(encoding='utf-8'))
 if id=='den-lille-mark':
  result={'latitude':55.357307,'longitude':10.454914,'source':'https://maps.app.goo.gl/o6RxqPt5WWncca1s9','note':'Producer-linked Google Maps place coordinates; not private house 29.'}
 else:
  query=urllib.parse.urlencode({'tekst':address+', '+post,'token':'adressevaelger123'})
  hits=get('https://adressevaelger.dk/husnumre/soeg?'+query)['fund']; matches=[]
  for hit in hits:
   if hit['type']!='husnummer':continue
   url='https://adressevaelger.dk/husnumre/'+hit['id']+'?token=adressevaelger123'
   house=get(url)['husnummer']
   actual=house['vejnavn']+' '+house['husnummertekst']
   if actual.lower()==address.lower() and house['postnummer']['postnr']==post:matches.append((url,house))
  if not matches: raise ValueError((id,address,[(h.get('tekst'),h.get('id')) for h in hits]))
  url,house=matches[0];lon,lat=transform.transform(*house['adgangspunkt']['geometri']['coordinates'])
  result={'latitude':round(lat,8),'longitude':round(lon,8),'source':url,'address':house['adgangsadressebetegnelse']}
 cache.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8'); return result
entries=[];reviews=[]
for id,name,region,address,post,city,phone,website,source,desc,organic,hours in rows:
 point=geo(id,address,post); lat=point['latitude'];lon=point['longitude'];merc=lambda lat:math.log(math.tan(math.pi/4+math.radians(lat)/2))
 pos={'x':round(90.9+(545.5-90.9)/(11.975559929457779-8.44687340696684)*(lon-8.44687340696684),1),'y':round(738.1+(449.5-738.1)/(merc(56.000749030975314)-merc(54.727718541943865))*(merc(lat)-merc(54.727718541943865)),1)}
 farm={'id':id,'name':name,'region':'bornholm' if str(post).startswith('37') else region,'address':address,'postalCode':post,'city':city,'mapPosition':pos,'coordinates':{'latitude':lat,'longitude':lon},'description':desc,'source':source or website}
 if phone:farm['phone']=phone
 if website:farm['website']=website
 if hours:farm['openingHoursNote']=hours
 entry={'farm':farm,'checked_at':'2026-11-02','geocoding':point}
 if id=='den-lille-mark':entry['facebook_url']='https://www.facebook.com/profile.php?id=61555054516876'
 if id=='skovloekke-munkebo':entry['facebook_url']='https://www.facebook.com/GaardbutikkenSkovloekke'
 entries.append(entry)
 evidence={'uldum-moelle':'Økologisk mel og gryn fra møllen.','strandgaardens-frugtplantage':'Eget opslag 26. juni: egne nyopgravede kartofler er økologiske.','den-lille-mark':'Økologisk bylandbrug. Øko-autorisation 1108753.','oekomoelleriet-kragegaarden':'Økologisk drift siden 1986; øko-autorisation 20054.','stokmosegaard':'Profil: Lille regenerativt, økologisk landbrug.','svanholm':'Økologisk landbrug med egne produkter.'}
 state=lambda yes,url,note=None:{'status':'source-confirmed' if yes else 'unconfirmed','source_url':url,'note':note,'checked_at':'2026-11-02'}
 status=state(organic,website or source,'Økologien er bekræftet for producentens egne kartofler; ikke nødvendigvis hele sortimentet.' if id=='strandgaardens-frugtplantage' else None)
 reviews.append({'id':id,'name':name,'checked_at':'2026-11-02','organic':status,'grass':state(False,website or source),'evidence':evidence.get(id,'Ingen entydig bekræftelse af økologisk produktion; intet mærke.'),'grass_reason':'Ingen tydelig dokumentation for et aktuelt græsfodret kødsortiment.'})
 print(id,point)
reviews.append({'id':'knudsens-oeko-graesaeg','name':'Knudsens Øko Græsæg','checked_at':'2026-11-02','organic':state(True,'https://www.facebook.com/profile.php?id=100089791791313'),'grass':state(False,'https://www.facebook.com/profile.php?id=100089791791313'),'evidence':'Profilens introduktion: Her sælges Økologiske GræsÆg. Baungårdsvej 65. Græsæg er ikke græsfodret kød.'})
(OUT/'entries.json').write_text(json.dumps(entries,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
(OUT/'production-review.json').write_text(json.dumps(reviews,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')


