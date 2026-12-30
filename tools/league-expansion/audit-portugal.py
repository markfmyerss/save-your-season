#!/usr/bin/env python3
"""Compile a private A2A evidence draft, not a recruitable catalogue.
Inputs: saved ESPN por.1 2026 team/standing/roster JSON, official Liga squad HTML,
source manifests, and original Phase 2 historical archive files.
"""
import argparse, collections, csv, gzip, hashlib, json, re, unicodedata
from pathlib import Path
from datetime import date
from lxml import html

ROOT=Path(__file__).resolve().parents[2]
DATE='2026-12-30'
# Exact provider IDs are cross-checked against 2026-27 standings and official pages.
# Existing UEFA names are retained; remaining display names are fresh registry proposals.
CLUBS=[
 ('21607','60','Académico de Viseu','Académico'),('21613','135','Alverca','FC Alverca'),
 ('15784','619','Arouca','FC Arouca'),('1929','278','Benfica','SL Benfica'),
 ('2994','285','Braga','SC Braga'),('3472','88','CD Nacional','CD Nacional'),
 ('21581','56','Casa Pia','Casa Pia AC'),('12216','176','Estoril','Estoril Praia'),
 ('21610','112','Estrela Amadora','Estrela Amadora'),('12698','141','FC Famalicão','FC Famalicão'),
 ('437','157','FC Porto','FC Porto'),('3699','162','Gil Vicente','Gil Vicente FC'),
 ('552','125','Marítimo','Marítimo'),('3696','226','Moreirense','Moreirense FC'),
 ('3822','241','Rio Ave','Rio Ave FC'),('12215','98','Santa Clara','Santa Clara'),
 ('2250','303','Sporting CP','Sporting CP'),('5309','337','Vitória Guimarães','Vitória SC')]
POS={'G':'GK','D':'DEF','M':'MID','F':'FWD','Guarda-Redes':'GK','Defesa':'DEF','Médio':'MID','Avançado':'FWD',
 'Goalkeeper':'GK','Defender':'DEF','Midfield':'MID','Attack':'FWD'}
def fold(v):
 return ''.join(c for c in unicodedata.normalize('NFKD',str(v or '')).casefold() if c.isalnum() and not unicodedata.combining(c))
def dob(v):
 try:
  v=str(v or '')[:10];d=date.fromisoformat(v)
  return v if date(1970,1,1)<=d<=date(2012,12,30) else None
 except ValueError:return None
def data(p):return json.loads(p.read_text())
def js(p):
 s=p.read_text();return json.loads(s[s.index('={')+1:s.rindex(';')])
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def gzrows(p):
 with gzip.open(p,'rt',encoding='utf-8',newline='') as f:yield from csv.DictReader(f)
def names(row):return {fold(x) for x in row if fold(x)}
def official(p,club_id,expected_name):
 d=html.parse(str(p));title=d.xpath('//title/text()')[0]
 assert '2026-2027' in title and fold(expected_name) in fold(title),(p,title)
 raw=json.loads(d.xpath('//script[@id="__NUXT_DATA__"]/text()')[0])
 def get(x):
  return raw[x] if isinstance(x,int) and 0<=x<len(raw) and not isinstance(raw[x],(dict,list)) else None
 by_id={}
 for x in raw:
  if isinstance(x,dict) and {'shirtName','birthday','external_id','fullName','position'}<=x.keys():
   row={k:get(x.get(k)) for k in ('external_id','fullName','name','shirtName','birthday','countryIso','position','shirtNumber')}
   if row['external_id']:by_id[str(row['external_id'])]=row
 out=[]
 for a in d.xpath('//a[contains(@class,"team_player_item")]'):
  href=a.get('href');parts=href.strip('/').split('/')
  assert len(parts)==5 and parts[3]=='20262027' and parts[4]==club_id,(p,href)
  x=by_id[parts[1]]
  out.append({'ligaId':parts[1],'name':x['shirtName'],'fullName':x['fullName'] or x['name'],
    'birthDate':dob(x['birthday']),'nationalityCode':x['countryIso'],'position':POS.get(x['position']),
    'shirtNumber':str(x['shirtNumber']) if x['shirtNumber'] is not None else None,
    'url':'https://www.ligaportugal.pt'+href})
 assert len(out)>=18 and len({x['ligaId'] for x in out})==len(out),p
 return out
def espn(x):
 stat={s['name']:s.get('value') for c in x.get('statistics',{}).get('splits',{}).get('categories',[]) for s in c.get('stats',[])}
 team=re.search(r'/teams/(\d+)',x.get('defaultTeam',{}).get('$ref',''))
 return {'espnId':str(x['id']),'name':x.get('displayName'),'fullName':x.get('fullName'),'shortName':x.get('shortName'),
  'birthDate':dob(x.get('dateOfBirth')),'nationality':x.get('citizenship'),'position':POS.get(x.get('position',{}).get('abbreviation')),
  'shirtNumber':str(x['jersey']) if x.get('jersey') is not None else None,'defaultTeamId':team.group(1) if team else None,
  'active':x.get('status',{}).get('type')=='active','appearances':stat.get('appearances'),'subIns':stat.get('subIns'),
  'goals':stat.get('totalGoals'),'assists':stat.get('goalAssists')}
def aliases(x):return names([x.get('name'),x.get('fullName')])
def match(o,e):
 exact=bool(aliases(o)&aliases(e))
 if o['birthDate'] and e['birthDate']:
  if o['birthDate']!=e['birthDate']:return None
  if exact:return 'name-dob'
  # Legal names, shirt names and ESPN display names frequently differ.
  # An exact birth date, same club and same shirt number independently
  # corroborate an identity; both directions must be unique.
  if o['shirtNumber'] and o['shirtNumber']==e['shirtNumber']:return 'dob-shirt-club'
  return None
 if exact and o['birthDate'] and o['shirtNumber'] and o['shirtNumber']==e['shirtNumber'] and o['position']==e['position']:
  return 'name-shirt-position-missing-espn-dob'
 return None
def run(inp,hist,out, *, club_rows=CLUBS, official_parser=official, league_id='liga-portugal', phase='A2A', espn_code='por.1', source_id='ligaId', key_prefix='liga-pt:', extra_sources=None, prior_cohort=None, current_evidence=None, prior_cohorts=None, season_label="2026/27", additional_review=None):
 sources={**data(inp/'sources.json'),**data(inp/'official-sources.json'),**(extra_sources or {})}
 sources.pop('transfermarkt.csv',None) # November file has no Portugal coverage.
 # All parsed inputs with per-file source hashes; avoid using unrelated datasets.
 for fn,src in sources.items():
  assert digest(inp/fn)==src['sha256'],fn
 teamlist=data(inp/f'{espn_code}-teams.json')['sports'][0]['leagues'][0]['teams']
 teams={str(x['team']['id']):x['team'] for x in teamlist}
 standings=data(inp/'standings.json')
 standing_ids={str(x['team']['id']) for g in standings['children'] for x in g['standings']['entries']}
 assert set(teams)==standing_ids=={x[0] for x in club_rows} and standings['children'][0]['standings']['season']==2026
 primary=js(ROOT/'p2-opening-data.js');external=js(ROOT/'p2-external-data.js')
 existing=[]
 for club,rows in primary['clubs'].items():
  for r in rows:existing.append({'club':club,'key':r[0],'name':r[1],'birth':r[3],'tm':r[4],'aliases':r[5],'kind':'primary'})
 for club,*r in primary['denied']:
  existing.append({'club':club,'key':r[0],'name':r[1],'birth':r[3],'tm':r[4],'aliases':r[5],'kind':'denied'})
 for club,rows in external['clubs'].items():
  for r in rows:existing.append({'club':club,'key':r['key'],'name':r['name'],'birth':r['birth'],'tm':r['tm'],'aliases':r['aliases'],'kind':'external','recruit':r['recruit']})
 loans=primary['reviewedLoans']
 people=collections.defaultdict(list)
 for r in gzrows(hist/'players.csv.gz'):
  birth=dob(r.get('date_of_birth'))
  if birth:
   for n in names([r['name'],(r['first_name']+' '+r['last_name']).strip()]):people[(birth,n)].append(r)
 rows=[];clubs={}
 for eid,lid,club,label in club_rows:
  roster=data(inp/f'roster-{eid}.json'); assert roster['season']['year']==2026 and str(roster['team']['id'])==eid
  oo=official_parser(inp/f'official-{lid}.html',lid,label);ee=[espn(x) for x in roster['athletes']]
  used=set()
  for o in oo:
   m=[e for e in ee if match(o,e)]
   e=m[0] if len(m)==1 else None
   if e and (e['espnId'] in used or sum(bool(match(q,e)) for q in oo)!=1):e=None
   if e:used.add(e['espnId'])
   rows.append({'club':club,'official':o,'espn':e,'matchMethod':match(o,e) if e else None})
  for e in ee:
   if e['espnId'] not in used:rows.append({'club':club,'official':None,'espn':e,'matchMethod':None})
  t=teams[eid];clubs[club]={'espnId':eid,source_id:lid,'officialName':label,'espnName':t['displayName'],
     'aliases':sorted({label,t['displayName']}-{club}), 'abbreviation':t.get('abbreviation'),
     'color':t.get('color'),'alternateColor':t.get('alternateColor'),'crest':roster['team'].get('logo'),
     'officialSource':sources[f'official-{lid}.html']['url'],'espnSource':sources[f'roster-{eid}.json']['url'],
     'officialCount':len(oo),'espnCount':len(ee)}
 # Match historical and existing identities across the whole catalogue.
 for r in rows:
  o,e=r['official'],r['espn'];a=o or e;birth=a['birthDate'];ns=aliases(a)|(aliases(e) if e else set())
  hs={h['player_id']:h for n in ns for h in people.get((birth,n),[])}
  h=next(iter(hs.values())) if len(hs)==1 else None
  r['historic']=({'tmId':h['player_id'],'name':h['name'],'club':h['current_club_name'],
      'position':h['sub_position'],'group':POS.get(h['position']),'contractExpiry':(h['contract_expiration_date'][:10] or None),
      'valueEur':int(h['market_value_in_eur']) if h['market_value_in_eur'].isdigit() else None,'lastSeason':h['last_season']}
      if h else None)
  tm=h['player_id'] if h else None
  matched=[x for x in existing if (tm and str(x['tm'])==tm) or (birth and x['birth']==birth and ns&names([x['name'],*(x['aliases'] or [])]))]
  r['existing']=matched
  r['loanRegistry']=[x for x in loans if (tm and str(x['tmId'])==tm) or (birth and x['birth']==birth and ns&names([x['name'],*(x['aliases'] or [])]))]
  # No new market key is committed at A2A. Liga IDs are the preferred staging
  # identities; ESPN-only IDs preserve uncertain observations separately.
  r['candidateId']=key_prefix+o[source_id] if o else 'espn:'+e['espnId']
  r['name']=(e or o)['name'];r['birthDate']=birth;r['position']=a['position']
  if tm is None:
   tm_set={str(x['tm']) for x in matched if x['tm']}
   if len(tm_set)==1:tm=next(iter(tm_set))
  r['tmId']=tm
  r['identityHints']=sorted(hs) if len(hs)>1 else []
 # Compare new cohorts without mutating the previously reviewed evidence.
 if prior_cohort is not None or prior_cohorts is not None:
  prior_tm=collections.defaultdict(list);prior_name=collections.defaultdict(list)
  for cohort in ([prior_cohort] if prior_cohort is not None else [])+(prior_cohorts or []):
   for q in cohort['players']:
    entry=(cohort['leagueId'],q['candidateId'],q)
    if q['tmId']:prior_tm[q['tmId']].append(entry)
    if q['birthDate']:
     for n in aliases(q['official'] or q['espn'])|(aliases(q['espn']) if q['espn'] else set()):prior_name[(q['birthDate'],n)].append(entry)
  for r in rows:
   ns=aliases(r['official'] or r['espn'])|(aliases(r['espn']) if r['espn'] else set())
   hits={(league,cid):(league,q) for league,cid,q in prior_tm.get(r['tmId'],[])}
   for n in ns:
    for league,cid,q in prior_name.get((r['birthDate'],n),[]):hits[(league,cid)]=(league,q)
   r['priorCohortConflicts']=[{'candidateId':q['candidateId'],'club':q['club'],'leagueId':league,'status':q['status']} for league,q in hits.values()]
 # Historical first-tier/senior cup appearances, not age or unused bench.
 competitions={x['competition_id'] for x in gzrows(hist/'competitions.csv.gz') if x['type'] in {'domestic_league','domestic_cup','international_cup'}}
 target={r['tmId'] for r in rows if r['tmId']}
 evidence={};latest={}
 for x in gzrows(hist/'appearances.csv.gz'):
  if x['player_id'] not in target or x['competition_id'] not in competitions or not x['minutes_played'].isdigit() or int(x['minutes_played'])<=0:continue
  # Career senior-debut proof may predate recent performance; the exact match
  # date is retained and must not be mistaken for current form.
  if not '2000-01-01'<=x['date']<=DATE:continue
  p=x['player_id'];old=evidence.get(p)
  if not old or x['date']>old['date']:evidence[p]={k:x[k] for k in ('game_id','date','competition_id','player_club_id','minutes_played')}
 for x in gzrows(hist/'player_valuations.csv.gz'):
  p=x['player_id']
  if p in target and x['date']<=DATE and (p not in latest or x['date']>latest[p]['date']):
   latest[p]={k:x[k] for k in ('date','market_value_in_eur')}
 idcounts=collections.Counter(r['candidateId'] for r in rows);tmcounts=collections.Counter(r['tmId'] for r in rows if r['tmId'])
 unmerged_births=collections.Counter((r['club'],r['birthDate']) for r in rows if r['birthDate'] and (not r['official'] or not r['espn']))
 for r in rows:
  o,e=r['official'],r['espn'];tm=r['tmId'];historical=evidence.get(tm)
  r['historicalSeniorEvidence']=historical;r['datedValuation']=latest.get(tm)
  flags=[]
  if not o:flags.append('espn-only-registration')
  if not e:flags.append('official-only-no-current-espn-corroboration')
  if not r['birthDate']:flags.append('missing-birth-date')
  if not r['position']:flags.append('missing-position')
  if o and e and o['position']!=e['position']:flags.append('position-disagreement')
  if e and e['defaultTeamId'] and e['defaultTeamId']!=clubs[r['club']]['espnId']:flags.append('espn-default-team-conflict-possible-loan')
  if e and not e['active']:flags.append('inactive-espn')
  if not ((e and (e['appearances'] or 0)>0) or historical):flags.append('no-confirmed-senior-appearance')
  if idcounts[r['candidateId']]>1 or tm and tmcounts[tm]>1:flags.append('duplicate-staging-identity')
  if r['identityHints']:flags.append('ambiguous-historical-identity')
  if (not o or not e) and r['birthDate'] and unmerged_births[(r['club'],r['birthDate'])]>1:flags.append('unmerged-same-club-birth-date-review')
  if any(x['kind']=='denied' for x in r['existing']):flags.append('existing-denial-review')
  if any(x['club']!=r['club'] for x in r['existing']):flags.append('cross-catalogue-club-conflict')
  if len(r['existing'])>1:flags.append('multiple-existing-identity-keys')
  if r['loanRegistry']:flags.append('existing-loan-review')
  if r.get('priorCohortConflicts'):flags.append('cross-expansion-identity-review')
  if current_evidence and r['tmId'] in current_evidence:
   evidence_row=current_evidence[r['tmId']]
   if r['club']==evidence_row['club']:
    r['currentEvidence']=evidence_row
    if evidence_row.get('loanFrom'):flags.append('documented-current-loan-review')
  if additional_review:flags.extend(additional_review(r))
  r['flags']=flags;r['status']='ready-for-rating-review' if not flags else 'held'
  r['recruit']=False
  r['contractStatus']='historical-only-unverified' if r['historic'] and r['historic']['contractExpiry'] else 'unknown'
  r['ownershipStatus']='unverified'
  r['valuationStatus']='historical-dated-proxy' if r['datedValuation'] else 'missing-dated-value'
  r['preserveExistingKey']=r['existing'][0]['key'] if len(r['existing'])==1 and r['existing'][0]['club']==r['club'] else None
 # No wholesale activation; official-only registrations & season-feed
 # disagreements remain explicitly held, never silently removed.
 report={c:{**v,'ready':sum(r['status']=='ready-for-rating-review' for r in rows if r['club']==c),
   'held':sum(r['status']=='held' for r in rows if r['club']==c),
   'readyGK':sum(r['status']=='ready-for-rating-review' and r['position']=='GK' for r in rows if r['club']==c)} for c,v in clubs.items()}
 result={'schema':1,'phase':phase,'leagueId':league_id,'season':season_label,'asOf':DATE,'active':False,'clubs':clubs,'players':rows,
 'sources':{k:v for k,v in sources.items() if k!='transfermarkt.csv'},
 'historicalSources':{f:{'sha256':digest(hist/f),'source':'https://pub-e682421888d945d684bcae8890b0ec20.r2.dev/data/'+f,'retrieved':'2026-12-26 (existing Phase 2 cache)'} for f in ('players.csv.gz','appearances.csv.gz','competitions.csv.gz','player_valuations.csv.gz')},
 'summary':{'clubs':report,'status':dict(collections.Counter(r['status'] for r in rows)),
 'flags':dict(collections.Counter(f for r in rows for f in r['flags']))}}
 out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps(result['summary'],ensure_ascii=False))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('inputs',type=Path);p.add_argument('historical',type=Path);p.add_argument('output',type=Path);a=p.parse_args();run(a.inputs,a.historical,a.output)
