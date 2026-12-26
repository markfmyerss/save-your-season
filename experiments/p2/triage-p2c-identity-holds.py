"""Private source triage, not automatic roster correction. Use the original verified cache.
Usage: python triage-p2c-identity-holds.py evidence.json candidate.json cache_root team_manifest.json roster_cache out.csv
"""
import csv,json,sys,unicodedata,pathlib
from datetime import date
evidence,candidate,cache,manifest,rosters,out=sys.argv[1:]
cache=pathlib.Path(cache);rosters=pathlib.Path(rosters)
d=json.load(open(evidence));c=json.load(open(candidate));source={x['key']:x for x in d['rows']}
profiles={str(x['id']):x for x in json.load(open(cache/'historical.json'))['profiles']}
pl=list(csv.DictReader(open(cache/'pl-players.csv')))
teams={(x['league'],x['club']):x for x in json.load(open(manifest))}
def fold(v):
 v=str(v or '').casefold().translate(str.maketrans({'ø':'o','ł':'l','đ':'d','ı':'i'}))
 return ''.join(x for x in unicodedata.normalize('NFD',v) if x.isascii() and x.isalnum())
aliases={'bournemouth':'afcbournemouth','brighton':'brightonhovealbion','manutd':'manchesterunited','mancity':'manchestercity','nottmforest':'nottinghamforest','newcastle':'newcastleunited','spurs':'tottenhamhotspur','coventry':'coventrycity','ipswich':'ipswichtown','leeds':'leedsunited','hull':'hullcity','tot':'tottenhamhotspur'}
def clubkey(v):return aliases.get(fold(v),fold(v))
def tid(v):
 try:return str(int(float(v))) if v else ''
 except ValueError:return ''
def diff(a,b):
 try:return abs((date.fromisoformat(a)-date.fromisoformat(b)).days)
 except (ValueError,TypeError):return None
items=[]
for q in c['rows']:
 if not q['releaseHold']:continue
 r=source[q['key']];names={fold(r['name']),*(fold(n) for n in r.get('aliases',[]) if n)}
 tmid=str(r.get('tmId')or'');pl_birth=tm_birth=pl_pos=pl_name=pl_id=''
 if r['league']=='premier-league':
  candidates=[p for p in pl if clubkey(p['team'])==clubkey(r['club']) and
    names.intersection(fold(p.get(k)) for k in ['full_name','web_name','known_name','tm_name'])]
  exact=[p for p in candidates if p.get('date_of_birth')==r['birth']]
  chosen=exact[0] if len(exact)==1 else candidates[0] if len(candidates)==1 else None
  if chosen:
   pl_birth=chosen['date_of_birth'];tm_birth=chosen['dob_tm'];pl_pos=chosen['position'];pl_name=chosen['tm_name'];pl_id=chosen['player_id'];tmid=tid(chosen['tm_id'])
 arch=profiles.get(tmid,{})
 espn_id=espn_names=espn_births=espn_pos=''
 team=teams.get((r['league'],r['club']))
 if team:
  raw=json.load(open(rosters/f"{team['code']}-{team['id']}.json"))
  candidates=[a for a in raw['athletes'] if (str(a['id'])==str(r.get('espnId'))) or (not r.get('espnId') and names.intersection(fold(a.get(k)) for k in ['displayName','fullName']))]
  espn_id='; '.join(str(a['id']) for a in candidates);espn_names='; '.join(a.get('displayName','') for a in candidates)
  espn_births='; '.join((a.get('dateOfBirth')or'')[:10] for a in candidates)
  espn_pos='; '.join(str(a.get('position',{}).get('abbreviation','')) for a in candidates)
 diffs=[v for b in [tm_birth,arch.get('birth'),*(espn_births.split('; ') if espn_births else [])] if (v:=diff(r['birth'],b)) is not None]
 maxdiff=max(diffs) if diffs else None
 severity='year-or-more' if maxdiff is not None and maxdiff>=365 else 'within-year' if maxdiff is not None else 'unresolved-source'
 items.append([r['key'],r['league'],r['club'],r['name'],r['position'],r['birth'],q['old'],q['overall'],r.get('historicalMatch'),r.get('seasonRosterMatch'),tmid,pl_id,pl_name,pl_birth,tm_birth,pl_pos,arch.get('name'),arch.get('birth'),espn_id,espn_names,espn_births,espn_pos,maxdiff,severity,'hold until source identity/position independently reconciled'])
items.sort(key=lambda a:-(a[-3] if a[-3] is not None else -1))
with open(out,'w',encoding='utf-8',newline='') as f:
 w=csv.writer(f);w.writerow(['key','league','club','name','catalogue_position','catalogue_birth','old','candidate','historical_match','roster_match','tm_id','pl_id','pl_tm_name','pl_birth','pl_tm_birth','pl_position','archive_name','archive_birth','espn_id','espn_name','espn_birth','espn_position','max_date_difference_days','severity','decision']);w.writerows(items)
from collections import Counter
print('identity holds',len(items),Counter(a[-2] for a in items))
for a in items[:8]:print(a[3],a[2],a[5],a[14],a[17],a[20],a[-3],a[-2])
