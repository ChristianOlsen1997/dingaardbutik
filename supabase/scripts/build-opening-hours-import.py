"""Build a guarded, one-time SQL import from manually reviewed source evidence."""
import json,re,sys
from pathlib import Path
from collections import Counter
sys.stdout.reconfigure(encoding='utf-8')
ROOT=Path(__file__).resolve().parents[2];out=ROOT/'research/opening-hours'
rows=json.loads((out/'reviewed.json').read_text(encoding='utf-8'))
farms={f['id']:f for f in json.loads((ROOT/'supabase/generated/snapshot.json').read_text(encoding='utf-8-sig'))['farms']}
q=lambda v:'NULL' if v is None else "'"+str(v).replace("'","''")+"'"
ids=[r['farm_id'] for r in rows];assert len(set(ids))==len(ids)
statements=['-- One-time import of reviewed own-site evidence, checked 2026-11-01.','begin;']
ids_sql=','.join(map(q,ids))
statements.append(f"""do $guard$ begin
 if (select count(*) from public.farms where id in ({ids_sql})) <> {len(ids)} then raise exception 'A reviewed farm is missing'; end if;
 if exists(select 1 from public.farm_opening_hours where farm_id in ({ids_sql}))
 or exists(select 1 from public.farms where id in ({ids_sql}) and (opening_hours_note is not null or opening_hours_source_name is not null or opening_hours_source_url is not null or opening_hours_checked_at is not null))
 then raise exception 'Existing hours or source data found; review before overwriting'; end if;
end $guard$;""")
hour_count=0
for r in rows:
 assert r['farm_id'] in farms
 assert r['source_url'].startswith(('http://','https://'))
 evidence=json.loads((out/'pages'/f"{r['farm_id']}.json").read_text(encoding='utf-8'))
 assert any(p['url']==r['source_url'] and p['status']=='read' for p in evidence['pages'])
 assert r['hours'] or r['note']
 assert len({h['weekday'] for h in r['hours']})==len(r['hours'])
 for h in r['hours']:
  assert 1<=h['weekday']<=7 and h['status'] in ['open','closed','appointment','all_day']
  assert bool(h['periods'])==(h['status']=='open')
  for period in h['periods']:
   assert all(re.fullmatch(r'(?:[01][0-9]|2[0-3]):[0-5][0-9]',t) for t in period.values())
   assert period['opens']<period['closes']
  statements.append(f"insert into public.farm_opening_hours(farm_id,weekday,status,periods) values ({q(r['farm_id'])},{h['weekday']},{q(h['status'])},{q(json.dumps(h['periods']))}::jsonb);")
  hour_count+=1
 statements.append(f"update public.farms set opening_hours_note={q(r['note'])}, opening_hours_source_name={q(r['source_name'])}, opening_hours_source_url={q(r['source_url'])}, opening_hours_checked_at={q(r['checked_at'])}::date where id={q(r['farm_id'])};")
statements += ['commit;',f"select count(distinct farm_id) as farms_with_weekly_hours,count(*) as weekday_rows from public.farm_opening_hours where farm_id in ({ids_sql});"]
(out/'import-reviewed.sql').write_text('\n'.join(statements)+'\n',encoding='utf-8')
reviewed={r['farm_id']:r for r in rows}
reasons={
 'lophave':'Tider på forsiden kan vedrøre mad ud af huset/foodtruck; gårdbutikkens tider er ikke entydige.',
 'hovedvejens-gaardbutik-nr-aaby':'Modstridende åbningstider på forskellige sider.',
 'graasten-fjerkrae-gaardbutik':'Kun kontakt-/henvendelsestider fundet; butikstid ikke bekræftet.',
 'gram-slot':'Fundne tider gælder restaurant, ikke entydigt gårdbutikken.',
 'grantoftegaard':'Fundne tider gælder stald, hestevogn og café, ikke entydigt gårdsalget.',
 'moellebakkegaard-gaardbutik':'Døgnåbent æggesalg gælder en anden adresse i Mern, ikke gårdbutikken på Tolstrupvej.',
 'toftegaarden':'Fundne tider gælder besøgsgården; butikkens tider skal bekræftes.',
 'thorslundgaard-gaardbutik':'Fundne sæsontider vedrører besøg med entré; gårdbutikkens tider skal bekræftes.',
 'tvis-gaardbutik':'Kun denne uges tider og ferieopslag; ikke en varig ugeplan.',
 'den-groenne-vogn':'Registreret link er en regional oversigt, ikke butikkens egen hjemmeside.',
 'groentsagshytten':'Registreret link er en tredjepartsoversigt, ikke butikkens egen hjemmeside.',
 'lille-jord':'Webshop; ingen fysisk butiksugeplan importeret.',
 'velfaerdskoed-v-karen-torben':'Egen hjemmeside henviser til Google for aktuelle tider; Google-opslag var blokeret.',
 'moen-is':'Åbningstider kunne ikke aflæses i den hentede sidetekst.',
 'rydskovgaard':'Åbningstidssiden indeholder ikke aflæselige tider i den hentede tekst.',
}
audit=[]
for id,f in sorted(farms.items()):
 ev=json.loads((out/'pages'/f'{id}.json').read_text(encoding='utf-8'))
 row=dict(farm_id=id,name=f['name'],address=f.get('address'),checked_at='2026-11-01',source_urls=list(dict.fromkeys(p['url'] for p in ev['pages'])))
 if id in reviewed:
  r=reviewed[id]; row.update(status='reviewed-weekly-hours' if r['hours'] else 'reviewed-note-only',source_url=r['source_url'],note=r['note'])
 else:
  status=ev['status']; urls=row['source_urls']
  reason=reasons.get(id)
  if not reason:
   if not urls:reason='Ingen egen hjemmeside registreret; ingen åbningstider importeret.'
   elif all('facebook.com' in u or 'instagram.com' in u for u in urls):reason='Social profil uden aflæselige åbningstider i opslaget.'
   elif status=='unavailable':reason='Egen hjemmeside kunne ikke hentes; se fejl i kildefilen.'
   else:reason='Ingen entydige aktuelle gårdbutikstider fundet i de hentede sider.'
  row.update(status='needs-confirmation',reason=reason)
 audit.append(row)
(out/'audit.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2),encoding='utf-8')
summary=dict(checked=len(audit),weekly_schedules=sum(bool(r['hours']) for r in rows),notes_only=sum(not r['hours'] for r in rows),needs_confirmation=len(audit)-len(rows),weekday_rows=hour_count,imported=False)
(out/'summary.json').write_text(json.dumps(summary,indent=2),encoding='utf-8');print(json.dumps(summary))
