#!/usr/bin/env python3
"""Offline positive-only senior-appearance audit. Lack of coverage is NOT proof of no debut.
Usage: python audit-senior-debuts.py EVIDENCE ARCHIVE_CACHE LOWER_TIER_CACHE OUTPUT
"""
import csv,gzip,hashlib,json,sqlite3,sys,unicodedata
from collections import defaultdict,Counter
from pathlib import Path
evidence,archive,lower,output=map(Path,sys.argv[1:])
data=json.loads(evidence.read_text());cutoff=data['meta']['asOf'];rows=data['rows']
def fold(x):
 return ''.join(c for c in unicodedata.normalize('NFD',str(x or '').casefold().translate(str.maketrans({'ø':'o','ł':'l','đ':'d','ı':'i'}))) if c.isascii() and c.isalnum())
def gz(name):
 with gzip.open(archive/(name+'.csv.gz'),'rt',encoding='utf-8',newline='') as f:yield from csv.DictReader(f)
def positive(n):
 try:return float(n)>0
 except (ValueError,TypeError):return False
def record(row,kind,**kw):
 return {'key':row['key'],'source':kind,**kw}
def dob(x):return str(x or '')[:10]
def digest(p):
 h=hashlib.sha256()
 with p.open('rb') as f:
  for b in iter(lambda:f.read(1<<20),b''):h.update(b)
 return h.hexdigest()
confirmed={}
for r in rows:
 e=r['evidence']
 for label,kind in [('current','verified current senior league'),('historical','verified prior senior league')]:
  x=e.get(label) or {}
  if x.get('status')=='positive' and (positive(x.get('minutes')) or positive(x.get('starts')) or positive(x.get('appearances'))) and x.get('date') and x['date']<=cutoff:
   confirmed[r['key']]=record(r,kind,date=x['date'],competition=x.get('competition') or r['league'],minutes=x.get('minutes'),appearances=x.get('appearances'),method=x.get('source') or 'P2B2 verified archive')
   break
# Full archival identity index. Provider IDs and exact name+DOB only; no fuzzy
# name-only match (different career paths can have the same name).
profiles={};people=defaultdict(set)
for p in gz('players'):
 pid=p['player_id'];profiles[pid]=p
 if dob(p['date_of_birth']):people[(fold(p['name']),dob(p['date_of_birth']))].add(pid)
# Premier League catalogue sheet may have an upstream ID for rows not otherwise matched.
pl=defaultdict(list)
aliases={'bournemouth':'afcbournemouth','brighton':'brightonhovealbion','manutd':'manchesterunited','mancity':'manchestercity','nottmforest':'nottinghamforest','newcastle':'newcastleunited','spurs':'tottenhamhotspur','coventry':'coventrycity','ipswich':'ipswichtown','leeds':'leedsunited','hull':'hullcity','tot':'tottenhamhotspur'}
def clubkey(x):return aliases.get(fold(x),fold(x))
for p in csv.DictReader(open(archive/'pl-players.csv')):
 for n in {fold(p.get(x)) for x in ['full_name','web_name','known_name','tm_name']}-{''}:pl[(clubkey(p['team']),n)].append(p)
lookup=defaultdict(list)
for r in rows:
 if r['key'] in confirmed:continue
 birth=dob(r.get('birth'));names={fold(r['name']),*(fold(n) for n in r.get('aliases',[]))}-{''};hits=set()
 for v in [r.get('tmId'),(r.get('history') or {}).get('tmId')]:
  p=profiles.get(str(v or ''))
  if p and birth and dob(p['date_of_birth'])==birth:hits.add(str(v))
 if birth:
  for n in names:hits|=people[(n,birth)]
 if r['league']=='premier-league':
  candidates={p['player_id']:p for n in names for p in pl[(clubkey(r['club']),n)]}
  # Only accept exact club+name with explicit compatible DOB and provider id.
  for p in candidates.values():
   try:pid=str(int(float(p['tm_id'])))
   except (ValueError,TypeError):continue
   q=profiles.get(pid)
   if q and birth and dob(q['date_of_birth'])==birth and (birth in [dob(p['date_of_birth']),dob(p['dob_tm'])]):hits.add(pid)
   if birth and birth==dob(p['date_of_birth']) and positive(p.get('prior_minutes')):
    confirmed[r['key']]=record(r,'Premier League catalogue prior seasons',date=cutoff,competition='GB1',minutes=float(p['prior_minutes']),method='exact club/name/DOB')
 if r['key'] not in confirmed and len(hits)==1:lookup[next(iter(hits))].append(r)
# Only completed, verified senior club fixtures. Never count youth, national-team,
# friendly, bench-only or future rows as a first-team club debut.
comps={p['competition_id'] for p in gz('competitions') if p['type'] in ('domestic_league','domestic_cup','international_cup') or p['sub_type'] in ('domestic_super_cup','play_off','uefa_europa_league','uefa_europa_league_qualifying','uefa_conference_league','uefa_conference_league_qualifying')}
games={}
for g in gz('games'):
 if g['competition_id'] in comps and g['date']<=cutoff and g['home_club_goals']!='' and g['away_club_goals']!='':
  games[g['game_id']]=(g['competition_id'],g['date'],g['home_club_id'],g['away_club_id'])
byid={}
for a in gz('appearances'):
 pid=a['player_id']
 if pid not in lookup or not positive(a['minutes_played']):continue
 g=games.get(a['game_id'])
 if not g or a['competition_id']!=g[0] or a['date']!=g[1] or a['player_club_id'] not in g[2:]:continue
 if pid not in byid or a['date']<byid[pid]['date']:
  byid[pid]={'date':a['date'],'competition':g[0],'gameId':a['game_id'],'providerId':pid,'minutes':int(a['minutes_played']),'method':'matched verified senior fixture'}
for pid,ev in byid.items():
 if len(lookup[pid])==1:
  r=lookup[pid][0];confirmed[r['key']]=record(r,'full-career Transfermarkt archive',**ev)
# Additional independently cached Championship/Segunda league fixtures (2025 onwards).
# Exact name+DOB on the joined 11footy player registry; positive minutes or
# recorded started/entered pitch; team must be one of participants.
pc=sqlite3.connect(lower/'players.db');ids=defaultdict(set)
for pid,name,short,birth in pc.execute('select player_id,name,short_name,birth_date from players'):
 if birth:
  for n in {fold(name),fold(short)}-{''}:ids[(n,dob(birth))].add(pid)
matches=defaultdict(list)
for r in rows:
 if r['key'] in confirmed or not r.get('birth'):continue
 candidates=set()
 for n in [r['name'],*r.get('aliases',[])]:candidates|=ids[(fold(n),dob(r['birth']))]
 if len(candidates)==1:matches[next(iter(candidates))].append(r)
for db in ['england.championship.db','spain.segunda.db']:
 c=sqlite3.connect(lower/db)
 for pid,date,comp,game,minutes in c.execute("""SELECT p.player_id,m.local_date,m.competition_code,m.match_id,p.minutes_played FROM match_players p JOIN matches m ON p.match_id=m.match_id WHERE m.local_date<=? AND m.home_goals IS NOT NULL AND m.away_goals IS NOT NULL AND p.team_id IN (m.home_team_id,m.away_team_id) AND (p.minutes_played>0 OR p.started=1) ORDER BY m.local_date""",(cutoff,)):
  if len(matches[pid])!=1:continue
  r=matches[pid][0]
  if r['key'] not in confirmed:confirmed[r['key']]=record(r,'11footy senior league match archive',date=date,competition=comp,gameId=game,providerId=pid,minutes=minutes,method='exact name and DOB; on field')
pending=[{'key':r['key'],'name':r['name'],'club':r['club'],'league':r['league'],'position':r['position'],'birth':r.get('birth'),'currentStatus':r['evidence']['current']['status'],'historicalStatus':r['evidence']['historical']['status'],'historicProviderId':r.get('tmId') or (r.get('history') or {}).get('tmId'),'status':'unverified-senior-appearance'} for r in rows if r['key'] not in confirmed]
meta={'asOf':cutoff,'sourceRows':len(rows),'sourceSHA256':digest(evidence),'archiveSHA256':{n:digest(archive/n) for n in ['players.csv.gz','appearances.csv.gz','games.csv.gz','competitions.csv.gz','pl-players.csv']},'lowerTierSHA256':{n:digest(lower/n) for n in ['players.db','england.championship.db','spain.segunda.db']},'policy':'Positive competitive senior club appearance only; incomplete coverage is not a negative conclusion.'}
output.write_text(json.dumps({'meta':meta,'confirmed':sorted(confirmed.values(),key=lambda x:x['key']),'pending':pending},ensure_ascii=False,indent=2)+'\n')
print('confirmed',len(confirmed),'pending',len(pending),'sources',Counter(x['source'] for x in confirmed.values()))
print('pending by league',Counter(x['league'] for x in pending))
