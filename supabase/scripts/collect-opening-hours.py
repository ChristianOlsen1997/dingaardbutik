"""Read public shop pages and collect opening-hours evidence; never imports guesses."""
import json,re,time,ssl,sys
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.parse import urljoin,urlparse
from concurrent.futures import ThreadPoolExecutor,as_completed
from html.parser import HTMLParser
sys.stdout.reconfigure(encoding="utf-8")
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/"research/opening-hours"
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
  with urlopen(Request(url,headers={"User-Agent":"Mozilla/5.0 (compatible; DinGaardbutik directory verification)","Accept":"text/html"}),timeout=16) as r:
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
def crawl(f):
 url=f.get("website_url") or f.get("facebook_url")
 result={"farm_id":f["id"],"name":f["name"],"address":f.get("address"),"postal_code":f.get("postal_code"),"checked_at":"2026-11-01","pages":[]}
 if not url:result["status"]="no-official-url";return result
 home=fetch(url);result["pages"].append(home)
 if home["status"]=="read":
  host=urlparse(home["url"]).hostname
  candidates=[]
  for href,label in home.get("links",[]):
   target=urljoin(home["url"],href).split("#")[0]
   if urlparse(target).hostname!=host or target.rstrip("/")==home["url"].rstrip("/"):continue
   key=(label+" "+target).lower()
   score=8 if re.search(r"åbning|aabning|opening",key) else 5 if "kontakt" in key or "contact" in key else 3 if re.search(r"gårdbutik|gaardbutik|farm.?shop|besøg|besog",key) else 0
   if score and target not in [x[1] for x in candidates]:candidates.append((score,target))
  for _,target in sorted(candidates,reverse=True)[:3]:result["pages"].append(fetch(target))
 result["status"]="evidence-found" if any(p.get("snippets") for p in result["pages"]) else "no-hours-found" if any(p["status"]=="read" for p in result["pages"]) else "unavailable"
 for p in result["pages"]:p.pop("links",None)
 return result
farms=json.loads((ROOT/"supabase/generated/snapshot.json").read_text(encoding="utf-8-sig"))["farms"]
results=[]
with ThreadPoolExecutor(max_workers=8) as pool:
 futures={pool.submit(crawl,f):f for f in farms}
 for i,future in enumerate(as_completed(futures),1):
  result=future.result();results.append(result)
  (OUT/"pages").mkdir(exist_ok=True)
  (OUT/"pages"/(result["farm_id"]+".json")).write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
  if i%20==0:print(f"Checked {i}/{len(farms)}",flush=True)
results.sort(key=lambda r:r["farm_id"])
summary=[{k:v for k,v in r.items() if k!="pages"}|{"source_urls":[p["url"] for p in r["pages"]]} for r in results]
(OUT/"audit.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding="utf-8")
from collections import Counter
print(json.dumps(dict(Counter(r["status"] for r in results))),flush=True)

