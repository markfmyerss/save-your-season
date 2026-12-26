import csv,json,unicodedata
from pathlib import Path
from collections import defaultdict
d=Path('p2-work');out=d/'p2d3';base=d/'p2d2';p=base/'remaining-covered'
def read(p):return json.loads(p.read_text())
def write(p,j):p.write_text(json.dumps(j,ensure_ascii=False,indent=2)+'\n')
def fold(x):return ''.join(c for c in unicodedata.normalize('NFD',str(x or '').casefold().translate(str.maketrans({'ø':'o','ł':'l','đ':'d','ı':'i'}))) if c.isascii() and c.isalnum())
cutoff='2026-12-26'
raw={r['key']:r for r in read(p/'external-audit-input.json')['rows']}
proof={r['key']:r for r in read(p/'external-archive-debut-audit.json')['confirmed']+read(p/'external-goal-proofs.json')}
proof['intermilan:leonardobovio']={'key':'intermilan:leonardobovio','source':'https://www.inter.it/en/news/debut-inter-leonardo-bovio-lecce-2026','competition':'Serie A','evidence':'Club confirms competitive debut as 85th-minute substitute against Lecce in December 2026 and earlier Serie C debut.'}
reviews=list(csv.DictReader((out/'registration-review.tsv').open(),delimiter='\t'))
assert len(reviews)==32 and {r['key'] for r in reviews}==set(proof)
c=read(base/'P2D2-opening-candidate.json');e=read(base/'P2D2-evidence.json')
league={r['club']:r['league'] for r in c['rows']};keys={r['key'] for r in c['rows']};identities={(fold(r['name']),r['birth']) for r in c['rows']};ids={i for r in e['rows'] for i in (r.get('tmId'),(r.get('history') or {}).get('tmId')) if i}
h=read(d/'evidence-cache/historical.json');byid={x['id']:x for x in h['profiles']};hist=defaultdict(list)
for x in h['profiles']:
 if x['birth']:hist[(fold(x['name']),x['birth'])].append(x)
# Only explicit verified current primary-league usage, not reserve/minor competition usage.
usage={
 'getafecf:joseluperez':('https://www.laliga.com/en-GB/player/joselu-7',6,0,1),
 'prestonnorthend:jordanthompson':('https://theanalyst.com/players/1201/jordan-thompson',1593,18,19)
}
prices={r['key']:r for r in csv.DictReader((out/'price-review.tsv').open(),delimiter='\t')}
verified_ids={'asmonaco:iliesbelmokhtar':'1205640','asmonaco:safouanebenzahra':'1186029'}
rows=[]
for x in reviews:
 k=x['key'];r=raw[k];old=proof[k]
 if x['status']!='add':
  x['rawIdentity']={'name':r['name'],'birth':r['birth'],'position':r['position'],'espnId':r['espnId']};x['priorProof']=old;x['allowIntake']=False;continue
 assert k not in keys and (fold(x['name']),x['birth']) not in identities
 assert r['birth'] in (None,x['birth'])
 names={fold(n) for n in [x['name'],r['name'],*r.get('aliases',[])]}
 tm=old.get('providerId'); candidates={q['id']:q for n in names for q in hist[(n,x['birth'])]}
 if tm:
  q=byid.get(tm);assert q is None or (q['birth']==x['birth'] and fold(q['name']) in names), (k,q)
  if q:candidates[tm]=q
  assert not candidates or set(candidates)=={tm},(k,candidates.keys())
 elif len(candidates)==1:tm=next(iter(candidates))
 else:tm=verified_ids.get(k)
 if k in verified_ids:assert tm==verified_ids[k]
 assert not tm or tm not in ids,(k,tm)
 if tm:ids.add(tm)
 q=candidates.get(tm);history={'tmId':tm,'match':'name-and-birth','window':h['window'],'priorValue':q['value'],'priorUsage':[{'competition':co,**v} for co,v in q['usage'].items()]} if q else None
 quote=prices.get(k)
 if quote:
  assert quote['tmId']==tm and quote['date']<=h['window']['end']
  if not history:history={'tmId':tm,'match':'name-and-birth','window':h['window'],'priorValue':None,'priorUsage':[]}
  prev=history['priorValue']
  if not prev or quote['date']>=prev['date']:
   history['priorValue']={'eur':int(quote['eur']),'date':quote['date'],'source':quote['source'],'kind':'dated individual market-value proxy'}
 # The recent goal/assist is debut evidence only, not domestic league usage.
 u=usage.get(k);current={'source':u[0],'match':'club-name-birth','windowEnd':'2026-12-12' if k=='prestonnorthend:jordanthompson' else '2026-12-19','asOf':cutoff,'minutes':u[1],'starts':u[2],'appearances':u[3],'coverage':'Current domestic league stats from reviewed source; Preston narrative through Dec 12; Getafe snapshot crawled last week.'} if u else None
 row={'key':k,'club':r['club'],'league':league[r['club']],'name':x['name'],'position':x['position'],'birth':x['birth'],'aliases':list(dict.fromkeys([r['name'],x['name']])),'tmId':tm,'espnId':None,'alternateEspnId':r['espnId'],'bundledValue':None,'modeledValue':False,'undatedValue':False,'sourceValue':None,'currentUsage':current,'history':history,'historicalMatch':history['match'] if history else 'unmatched','seasonRosterMatch':'reviewed-club-profile','birthEvidence':{'source':x['source'],'date':cutoff,'match':'reviewed current registration and DOB/independent identity'},'reserveAffiliation':x['reserveAffiliation'] or None,'registrationReview':x,'seniorProof':old}
 rows.append(row);keys.add(k);identities.add((fold(x['name']),x['birth']))
write(out/'registration-review.json',{'asOf':cutoff,'rows':reviews})
write(out/'additions-input.json',{'meta':{'asOf':cutoff,'archiveSHA256':h['sha256']},'rows':rows})
print('added',len(rows))
for r in rows: print(r['name'],r['tmId'],(r['history'] or {}).get('priorValue'))
