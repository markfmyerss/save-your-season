#!/usr/bin/env python3
"""Resolve alternative CPU snapshot entries against the same underlying roster feed.
Emit positive-only audit candidates; do not mutate any runtime player."""
import csv,json,unicodedata,sys
from pathlib import Path
from collections import defaultdict
def fold(x):return ''.join(c for c in unicodedata.normalize('NFD',str(x or '').casefold().translate(str.maketrans({'ø':'o','ł':'l','đ':'d','ı':'i'}))) if c.isascii() and c.isalnum())
clubmap={'bournemouth':'afcbournemouth','brighton':'brightonhovealbion','manutd':'manchesterunited','mancity':'manchestercity','nottmforest':'nottinghamforest','newcastle':'newcastleunited','spurs':'tottenhamhotspur','coventry':'coventrycity','ipswich':'ipswichtown','leeds':'leedsunited','hull':'hullcity'}
def clubkey(x):return clubmap.get(fold(x),fold(x))
def pos(x):
 try:return float(x)>0
 except (TypeError,ValueError):return False
def read(p):return json.loads(Path(p).read_text())
def write(p,v):Path(p).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
d=Path(sys.argv[1] if len(sys.argv)>1 else 'p2-work')
out=d/'p2d'
evidence=read(d/'p2c4/P2C4-evidence.json');candidate=read(d/'p2c4/P2C4-opening-candidate.json')
rows=read(out/'alternate-covered-club-by-source.json')['cpu-snapshot']
pl=list(csv.DictReader((d/'evidence-cache/pl-players.csv').open()))
feed_date=evidence['meta']['pl']['date']; cutoff=evidence['meta']['asOf']
index=defaultdict(dict)
for r in pl:
 names={fold(r.get(k)) for k in ['full_name','known_name','tm_name','web_name']}|{fold(r['first_name']+' '+r['second_name'])}
 for n in names-{''}:index[(clubkey(r['team']),n)][r['player_id']]=r
src=defaultdict(list)
for r in evidence['rows']:
 for n in {fold(r['name']),*(fold(v) for v in r.get('aliases',[]))}:src[n].append(r)
user=read(d/'debut-review/further/user-confirmed-pre-debut.json')
userholds={p['key'] for p in user['players']}
# Explicit alias reviewed from the unique CPU roster-feed row and user's confirmation.
manual_alias={'manchesterunited:danielarmer':'manchesterunited:danarmer'}
result=[]; audit=[]
for r in rows:
 k=r['key'];hits=list(index[(clubkey(r['club']),fold(r['name']))].values())
 if len(hits)!=1:
  result.append({**r,'status':'ambiguous-feed-identity' if hits else 'unmatched-feed-identity'});continue
 p=hits[0];birth=p['date_of_birth'] or None
 names={fold(p.get(n)) for n in ['full_name','known_name','tm_name','web_name']}|{fold(p['first_name']+' '+p['second_name'])}
 aliases={q['key']:q for n in names-{''} for q in src[n] if q.get('birth')==birth and birth}
 same=[q for q in aliases.values() if q['club']==r['club']]
 canonical=manual_alias.get(k) or (same[0]['key'] if len(same)==1 else None)
 rec={**r,'birth':birth,'plPlayerId':p['player_id'],'plFeedDate':feed_date,'seasonMinutes':p['season_minutes'],'priorMinutes':p['prior_minutes'],'tmName':p['tm_name'],'tmDOB':p['dob_tm'],'existingCandidateKey':canonical,'otherClubMatches':[q['key'] for q in aliases.values() if q['club']!=r['club']]}
 if canonical in userholds:
  rec['status']='confirmed-pre-debut-alias';result.append(rec);continue
 if canonical:
  rec['status']='existing-candidate-alias';result.append(rec);continue
 if rec['otherClubMatches']:
  rec['status']='existing-other-club-reconcile-registration';result.append(rec);continue
 rec['status']='pending-senior-appearance-audit'
 result.append(rec)
 ev={'current':{'status':'unknown'},'historical':{'status':'unknown'}}
 if pos(p['season_minutes']):ev['current']={'status':'positive','date':feed_date,'minutes':float(p['season_minutes']),'source':'unique PL catalogue club/name; current senior league minutes','competition':'GB1'}
 if pos(p['prior_minutes']):ev['historical']={'status':'positive','date':feed_date,'minutes':float(p['prior_minutes']),'source':'unique PL catalogue club/name; prior senior league minutes','competition':'GB1'}
 # Prior proof confirms the feed identity, not independently confirmed date of birth.
 audit.append({**r,'birth':birth,'league':'premier-league','evidence':ev,'aliases':[],'tmId':None})
write(out/'cpu-alternate-resolution.json',result)
write(out/'cpu-alternate-audit-input.json',{'meta':{'asOf':cutoff,'scope':'CPU snapshot alternatives independently resolved against catalogue feed'},'rows':audit})
from collections import Counter
print(Counter(r['status'] for r in result));print('audit input',len(audit))
for r in result:
 if r['status']!='pending-senior-appearance-audit':print(r['name'],r['status'],r.get('existingCandidateKey'),r.get('otherClubMatches'))
