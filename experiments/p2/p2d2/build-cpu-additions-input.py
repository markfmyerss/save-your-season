"""Reproducible positive additions from reviewed club records, PL source and dated archive."""
import json,csv,unicodedata
from pathlib import Path
from collections import defaultdict
d=Path('p2-work');out=d/'p2d2'
def read(p):return json.loads(p.read_text())
def fold(x):return ''.join(c for c in unicodedata.normalize('NFD',str(x or '').casefold().translate(str.maketrans({'ø':'o','ł':'l','đ':'d','ı':'i'}))) if c.isascii() and c.isalnum())
def number(x):
 try:return float(x)
 except (TypeError,ValueError):return None
reg=read(out/'cpu-registration-review.json');source={r['key']:r for r in read(d/'p2d/cpu-alternate-resolution.json')};proof={r['key']:r for r in read(d/'p2d/cpu-alternate-summary.json')['confirmed']}
pl={r['player_id']:r for r in csv.DictReader((d/'evidence-cache/pl-players.csv').open())}
historical=read(d/'evidence-cache/historical.json');profiles=defaultdict(list)
for p in historical['profiles']:
 if p['birth']:profiles[(fold(p['name']),p['birth'])].append(p)
raw=read(out/'all-intake-source-rows.json')['rows'];by_key=defaultdict(list)
for r in raw:by_key[r['key']].append(r)
rows=[]
for x in reg['additions']:
 k=x['key'];r=source[k];p=pl[r['plPlayerId']];assert k in proof and r['birth']==p['date_of_birth']
 names={fold(n) for n in [r['name'],x['name'],*x.get('aliases',[]),p['tm_name']]}-{''}
 h={q['id']:q for n in names for q in profiles[(n,r['birth'])]}
 hist=None
 if len(h)==1:
  q=next(iter(h.values()));hist={'tmId':q['id'],'match':'name-and-birth','window':historical['window'],'priorValue':q['value'],'priorUsage':[{'competition':c,**v} for c,v in q['usage'].items()]}
 value=number(p['market_value_eur'])
 # Use eligible current price only with corroborated name, DOB and unique provider ID.
 price_verified=value is not None and value>0 and p['dob_tm']==r['birth'] and fold(p['tm_name']) in names and number(p['tm_id']) and len(h)<=1 and (not h or str(int(float(p['tm_id']))) in h)
 tm_id=str(int(float(p['tm_id']))) if price_verified else hist['tmId'] if hist else None
 espn={z['espnId'] for z in by_key[k] if z['espnId'] and z['birth']==r['birth']}
 # Do not implicitly join other source IDs; preserve only a unique same-name/club/birth provider value.
 row={'key':k,'club':r['club'],'league':'premier-league','name':x['name'],'position':x['position'],'birth':r['birth'],'aliases':list(dict.fromkeys([r['name'],*x.get('aliases',[])])),'tmId':tm_id,'espnId':next(iter(espn)) if len(espn)==1 else None,'bundledValue':value if price_verified else None,'modeledValue':False,'undatedValue':False,'sourceValue':{'eur':value,'date':r['plFeedDate'],'captured':r['plFeedDate'],'source':'pl-catalogue reviewed snapshot','kind':'observed-snapshot'} if price_verified else None,'currentUsage':{'source':'pl-catalogue','match':'club-name-birth','windowStart':'2026-08-21','windowEnd':r['plFeedDate'],'asOf':reg['asOf'],'minutes':number(p['season_minutes']),'starts':number(p['season_starts']),'coverage':'Season totals; may include prior club; not an availability rate.'},'history':hist,'historicalMatch':hist['match'] if hist else 'unmatched','seasonRosterMatch':'reviewed-club-profile','birthEvidence':{'source':x.get('identitySource',x['source']),'date':reg['asOf'],'match':'reviewed-club-profile and unique PL feed name/DOB'},'registrationReview':x,'seniorProof':proof[k],'plPlayerId':r['plPlayerId']}
 rows.append(row)
assert len(rows)==16
(out/'cpu-additions-input.json').write_text(json.dumps({'meta':{'asOf':reg['asOf'],'archiveSHA256':historical['sha256']},'rows':rows},indent=2,ensure_ascii=False)+'\n')
for r in rows:print(r['name'],r['birth'],r['position'],r['bundledValue'],r['tmId'],r['espnId'])
