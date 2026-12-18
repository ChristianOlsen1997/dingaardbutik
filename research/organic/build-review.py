raise SystemExit("Retired: use research/production-claims/build-review.py with reviewed primary sources. Description keywords must not set organic status.")
import json,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
farms=json.loads((ROOT/"supabase/generated/snapshot.json").read_text(encoding="utf-8-sig"))["farms"]
# Individually reviewed positive statements. The phrase selects the saved source evidence.
extra={
"baastrup-skovgaard":"statskontrolleret økologiske",
"den-lille-bondegaard":"Økologisk kylling",
"fjerland":"Økologisk fjerkræ af eget opdræt",
"steensgaard":"Siden 2013 har Steensgaard drevet",
"gram-slot":"økologisk landbrug med gastronomi",
"lammehave":"Lammehave Økologi",
"engmosegaard":"Engmosegaard Økologisk Landbrug",
"moen-is":"Økologisk rapsolie",
"fuglsanggaard":"Det hele er økologisk",
"skotsgaard":"Gothenborg Økologisk fjerkræ",
"torup-bakkegaard-orelund":"Vi sælger også økologisk svinekød",
"birkemosehus":"Økologiske krydderier",
"oestergaard-frugt-most":"Vores økologiske most",
"holistia":"Økologisk gartneri",
"drivhuset":"Økologiske grønsager",
"thy-lam":"diverse øko-ting",
"hopballe-moelle":"Økologiske Ænder",
"soenderho":"Økologisk mel fra Vild Hvede",
"birthesminde":"Økologiske slow grise",
"laboellegaard":"biodynamiske jordbrug",
"klintholm-gods":"økologisk kaffe",
"frydenlund-slots-frugtplantage-gaardbutikken":"økologisk most med og uden bobler",
"ausumgaard":"Din økologiske landmand",
"graasten-fjerkrae-gaardbutik":"forhandler både økologisk",
"gartneriet-lumbygaard":"Økologiske produkter til salg",
"byaasgaard-gaardbutik":"Primært økologisk",
"farmersmarket-i-helsinge":"vores egen besætning af økologiske høns",
"munkebjerggaard":"saft af økologiske bær",
"butik-pilti":"tilbyder vi økologiske grøntsager",
"thorshoejgaard":"gård er ægte selvforsynende og økologisk",
"hammersly":"Vi dyrker økologiske grøntsager",
"havredal-gaardbutik":"lokalproducerede og økologiske grøntsager",
"ravnsminde":"Abildskær Gård er et økologisk landbrug",
"gaardbutik-paa-ajstrupvej":"økologiske siden 1982",
}
special={
"oesterlund":{"url":"https://okodag.dk/host/naturmaelk/oesterlund-is/","evidence":"Gården omlagt til økologi i 2009; biodynamisk siden 2019. Adresse matcher Sortemosevej 7.","status":"source-confirmed"},
"roenhave-slagteren":{"url":"https://www.ronhaveslagteren.dk/collections/okologi","evidence":"Økologisk kyllingebryst og halv kylling i eget sortiment.","status":"source-confirmed"},
"omfaun":{"url":"https://omfaun.dk/pages/okologi","evidence":"Producenten oplyser, at egne æg og kyllinger ikke har økologisk certifikat, selv om foderet er økologisk.","status":"not-organic"},
}
notes={"rydskovgaard":"Oksekødet slagtes økologisk. Svinekødet må ifølge producenten ikke markedsføres økologisk, fordi slagteren ikke er økocertificeret.","den-groenne-vogn":"Økologi på oversigtssiden vedrører andre producenter; ikke grundlag for mærke.","rosagergaard-gaardbutik":"Økologisk foder er ikke dokumentation for økologiske færdigvarer.","sidinge":"Økologiske sæbeprodukter alene giver ikke mærke for økologiske fødevarer.","gaardstoften":"Økologiske æbletræer alene dokumenterer ikke økologiske fødevarer.","elmegaarden":"Økologisk mælk som råvare alene dokumenterer ikke færdigvarernes økologiske status.","madsens":"Slagteriets certificering alene dokumenterer ikke butikkens aktuelle økologiske sortiment."}
rows=[]
for farm in farms:
 path=ROOT/"research/opening-hours/pages"/(farm["id"]+".json")
 pages=json.loads(path.read_text(encoding="utf-8")).get("pages",[]) if path.exists() else []
 row={"id":farm["id"],"name":farm["name"],"checked_at":"2026-11-01","status":"unknown","source_urls":[p["url"] for p in pages],"evidence":None}
 if re.search(r"(?<!\w)(?:økologisk(?:e|t)?|øko)(?!\w)",farm["description"],re.I):
  row.update(status="listed-organic",evidence=farm["description"],url=farm.get("source_url") or farm.get("website_url") or farm.get("facebook_url"))
 if farm["id"] in extra:
  phrase=extra[farm["id"]]
  match=next(((p,line.strip()) for p in pages for line in p.get("text","").splitlines() if phrase.lower() in line.lower()),None)
  assert match, (farm["id"],phrase)
  row.update(status="source-confirmed",url=match[0]["url"],evidence=match[1][:900])
 if farm["id"] in special:row.update(special[farm["id"]])
 if farm["id"] in notes:row["note"]=notes[farm["id"]]
 rows.append(row)
assert len(rows)==246
(ROOT/"research/organic/review.json").write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding="utf-8")
# Explicit reviewed IDs instead of runtime keyword guessing. Unknown is not a negative claim.
registry={r["id"]: {"status":r["status"],"source_url":r.get("url"),"note":r.get("note")} for r in rows}
(ROOT/"mobile/src/content/organic-status.json").write_text(json.dumps(registry,ensure_ascii=False,indent=2),encoding="utf-8")
from collections import Counter
print(dict(Counter(r["status"] for r in rows)))
