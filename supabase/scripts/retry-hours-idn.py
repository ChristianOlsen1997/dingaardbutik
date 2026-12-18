from pathlib import Path
code=Path('supabase/scripts/collect-opening-hours.py').read_text(encoding='utf-8-sig')
exec(code.split('farms=json.loads')[0])
from urllib.parse import urlsplit,urlunsplit,quote
ids=['den-glade-gris','lamdrup-naturkoed','velfaerdskoed-v-karen-torben','yduns-have']
def work(id):
 path=Path('research/opening-hours/pages')/f'{id}.json';r=json.loads(path.read_text(encoding='utf-8'))
 u=urlsplit(r['pages'][0]['url']);url=urlunsplit((u.scheme,u.netloc.encode('idna').decode(),quote(u.path),u.query,''))
 f={'id':id,'name':r['name'],'address':r['address'],'postal_code':r['postal_code'],'website_url':url}
 n=crawl(f);path.write_text(json.dumps(n,ensure_ascii=False,indent=2),encoding='utf-8')
 print(id,n['status'],flush=True)
 for p in n['pages']:
  t=p.get('text','')
  for m in re.finditer(r'åbningstider|åbent|efter aftale',t,re.I):print(p['url'],t[max(0,m.start()-60):m.start()+600])
with ThreadPoolExecutor(max_workers=4) as pool:list(pool.map(work,ids))
