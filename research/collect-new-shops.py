"""Read public shop pages and collect opening-hours evidence; never imports guesses."""
import json,re,time,ssl,sys
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.parse import urljoin,urlparse
from concurrent.futures import ThreadPoolExecutor,as_completed
from html.parser import HTMLParser
sys.stdout.reconfigure(encoding="utf-8")
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"research/additions-2026-11-02"
OUT.mkdir(exist_ok=True)
class Page(HTMLParser):
 def __init__(self):
  super().__init__();self.text=[];self.links=[];self.ignore=0;self.href=None;self.label=[];self.ld=[];self.ldbuf=None
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=="script" and "ld+json" in a.get("type",""):self.ldbuf=[]
  if tag in ("script","style","noscript","svg"):self.ignore+=1
  if tag in ("p","div","br","li","h1","h2","h3","tr","td","section","footer"):self.text.append("\n")
  if tag=="a":self.href=a.get("href");self.label=[]
 def handle_endtag(self,tag):
  if tag=="script" and self.ldbuf is not None:
   try:self.ld.append(json.loads("".join(self.ldbuf)))
   except:pass
   self.ldbuf=None
  if tag in ("script","style","noscript","svg"):self.ignore=max(0,self.ignore-1)
  if tag=="a" and self.href:self.links.append((self.href," ".join(self.label)));self.href=None
  if tag in ("p","div","li","tr","section"):self.text.append("\n")
 def handle_data(self,data):
  if self.ldbuf is not None:self.ldbuf.append(data)
  if self.ignore:return
  self.text.append(data)
  if self.href:self.label.append(data)
def fetch(url):
 try:
  with urlopen(Request(url,headers={"User-Agent":"Mozilla/5.0 (compatible; DinGaardbutik directory verification)","Accept":"text/html"}),timeout=12) as r:
   if "html" not in r.headers.get("Content-Type",""):return {"url":url,"status":"not-html"}
   body=r.read(2000000);charset=r.headers.get_content_charset() or "utf-8";html=body.decode(charset,errors="replace");final=r.url
  p=Page();p.feed(html)
  text=re.sub(r"[ \t]+"," ","".join(p.text));text=re.sub(r"\n\s*\n+","\n",text).strip()
  needles=r"åbning|aabning|åben|åbent|åbne|opening|mandag|tirsdag|onsdag|torsdag|fredag|lørdag|søndag|døgn|selvbetjen|efter aftale"
  spans=[]
  for m in re.finditer(needles,text,re.I):
   lo=max(0,m.start()-150);hi=min(len(text),m.end()+500)
   if spans and lo<=spans[-1][1]:spans[-1][1]=max(spans[-1][1],hi)
   else:spans.append([lo,hi])
  snippets=[text[a:b] for a,b in spans]
  return {"url":final,"status":"read","text":text,"snippets":snippets,"links":p.links,"structured":p.ld}
 except Exception as e:return {"url":url,"status":"unavailable","error":str(e)[:180]}


urls={
'stokmosegaard':'https://www.facebook.com/stokmosegaard/',
'kaeragergaard':'https://www.facebook.com/p/K%C3%A6ragerg%C3%A5rd-Grisen-100083066150967/?locale=da_DK',
'lysemosegaard':'https://www.facebook.com/people/Lysemosegaard-G%C3%A5rdbutik/100057260718188/',
'strandgaarden':'https://direktefragaarden.dk/producent/strandgaardens-frugtplantage',
'marielyst':'https://www.visitlolland-falster.dk/turist/planlaeg-din-ferie/gaardbutikken-marielyst-gdk1103128',
'knoldbjerggaard':'https://www.knoldbjerggaard.dk/',
'den-lille-mark':'https://www.denlillemark.dk/',
'svanholm':'https://svanholm.dk/besoeg-os/',
'uldum-moelle':'https://uldummolle.dk/',
'kragegaarden':'https://kragegaarden.dk/KONTAKT/',
'skovloekke':'https://www.facebook.com/GaardbutikkenSkovloekke',
}
def save(item):
 id,url=item;page=fetch(url);(OUT/(id+'.json')).write_text(json.dumps(page,ensure_ascii=False,indent=2),encoding='utf-8');print(id,page['status'],page.get('text','')[:120],flush=True)
with ThreadPoolExecutor(max_workers=6) as pool:list(pool.map(save,urls.items()))

