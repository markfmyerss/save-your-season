#!/usr/bin/env python3
"""A2C: inactive MLS roster evidence; 2026 senior proof, transition snapshot."""
import argparse, importlib.util, re, collections
from datetime import datetime
from pathlib import Path
from lxml import html

spec=importlib.util.spec_from_file_location('audit_core',Path(__file__).with_name('audit-portugal.py'))
core=importlib.util.module_from_spec(spec);spec.loader.exec_module(core)
CLUBS=[
 ('18418','atlanta-united','Atlanta United FC','Atlanta United'),
 ('20906','austin-fc','Austin FC','Austin FC'),
 ('9720','cf-montreal','CF Montréal','CF Montréal'),
 ('21300','charlotte-fc','Charlotte FC','Charlotte FC'),
 ('182','chicago-fire-fc','Chicago Fire FC','Chicago Fire FC'),
 ('184','colorado-rapids','Colorado Rapids','Colorado Rapids'),
 ('183','columbus-crew','Columbus Crew','Columbus Crew'),
 ('193','d-c-united','D.C. United','D.C. United'),
 ('18267','fc-cincinnati','FC Cincinnati','FC Cincinnati'),
 ('185','fc-dallas','FC Dallas','FC Dallas'),
 ('6077','houston-dynamo-fc','Houston Dynamo FC','Houston Dynamo FC'),
 ('20232','inter-miami-cf','Inter Miami CF','Inter Miami CF'),
 ('187','la-galaxy','LA Galaxy','LA Galaxy'),
 ('18966','los-angeles-football-club','LAFC','Los Angeles Football Club'),
 ('17362','minnesota-united-fc','Minnesota United FC','Minnesota United FC'),
 ('18986','nashville-sc','Nashville SC','Nashville SC'),
 ('189','new-england-revolution','New England Revolution','New England Revolution'),
 ('17606','new-york-city-football-club','New York City FC','New York City Football Club'),
 ('12011','orlando-city','Orlando City SC','Orlando City'),
 ('10739','philadelphia-union','Philadelphia Union','Philadelphia Union'),
 ('9723','portland-timbers','Portland Timbers','Portland Timbers'),
 ('4771','real-salt-lake','Real Salt Lake','Real Salt Lake'),
 ('190','red-bull-new-york','Red Bull New York','Red Bull New York'),
 ('22529','san-diego-fc','San Diego FC','San Diego FC'),
 ('191','san-jose-earthquakes','San Jose Earthquakes','San Jose Earthquakes'),
 ('9726','seattle-sounders-fc','Seattle Sounders FC','Seattle Sounders FC'),
 ('186','sporting-kansas-city','Sporting Kansas City','Sporting Kansas City'),
 ('21812','st-louis-city-sc','St. Louis CITY SC','St. Louis CITY SC'),
 ('7318','toronto-fc','Toronto FC','Toronto FC'),
 ('9727','vancouver-whitecaps-fc','Vancouver Whitecaps','Vancouver Whitecaps FC')]
POS={'goalkeeper':'GK','defense':'DEF','midfield':'MID','offense':'FWD','Goalkeeper':'GK','Defender':'DEF','Midfielder':'MID','Forward':'FWD'}
BASE='https://www.mlssoccer.com'
def clean(x):return ' '.join(x.text_content().split())
def parse_options(d,react):
 return [core.json.loads(x) for x in d.xpath(f'//*[@data-react="{react}"]/@data-options')]
def roster_data(p,label):
 d=html.parse(str(p));title=d.xpath('//title/text()')
 # Orlando's HTTP-200 page is mislabeled in its metadata but contains
 # the full club-specific composition payload and canonical roster URL.
 if title!=[label+' | MLSSoccer.com']:
  assert label=='Orlando City' and d.xpath('//meta[@property="og:title"]/@content')==['Page Not Found | MLSsoccer.com'] and BASE+'/clubs/orlando-city/roster/' in d.xpath('//link[@rel="canonical"]/@href'),(p,title)
 comps=parse_options(d,'mls-players-roster-composition');assert comps,p
 c=comps[0];rr=c['playersData']
 assert all(x['playersData']==rr and x['clubSportecId']==c['clubSportecId'] for x in comps),p
 active=parse_options(d,'mls-active-roster')[0]
 assert active['clubSportecId']==c['clubSportecId'] and active['clubSlug']==p.stem.removeprefix('official-'),p
 assert active['seasonSportecId']=='MLS-SEA-0001KA',p
 assert len(rr)>=18 and len({r['optaId'] for r in rr})==len(rr),p
 return rr,active
def official(p,slug,label):
 rr,club=roster_data(p,label);out=[]
 for x in rr:
  player_slug=x['playerSlug'];url=BASE+'/players/'+player_slug+'/'
  profile=p.parent/'profiles'/f'{player_slug}.html'
  birth=None;profile_name=None;profile_pos=None;profile_club=None
  if profile.exists():
   d=html.parse(str(profile))
   if url in d.xpath('//link[@rel="canonical"]/@href'):
    fields={clean(el.xpath('./h3')[0]):clean(el.xpath('./span')[0]) for el in d.xpath('//*[contains(@class,"player-status-details__info")]') if el.xpath('./h3') and el.xpath('./span')}
    profile_name=fields.get('Name');profile_pos=POS.get(fields.get('Position'))
    try:birth=core.dob(datetime.strptime(fields.get('Date of Birth','').split(' ')[0],'%m.%d.%Y').date().isoformat())
    except ValueError:pass
    hubs=parse_options(d,'mls-players-hub-roster')
    if hubs:profile_club=(hubs[0].get('playerClub') or {}).get('sportecId')
  # official roster name and known/display name; DOB + shirt also allows
  # a legal name/display alias when both directions are unique.
  name=x.get('knownName') or profile_name or x['fullName']
  out.append({'mlsId':str(x['optaId']),'name':name,'fullName':x['fullName'],'birthDate':birth,
    'position':POS.get(x['position']),'shirtNumber':x.get('jerseyNumber') or None,
    'url':url,'profileName':profile_name,'profilePosition':profile_pos,
    'profileClubSportecId':profile_club,'clubSportecId':club['clubSportecId'],
    'clubOptaId':str(club['clubOptaId']),'listedClubOptaId':str(x.get('clubOptaId') or ''),
    'rosterCategory':x['rosterCategory'],'playerCategories':x.get('playerCategories') or [],
    'playerStatuses':x.get('playerStatusList') or [],'onLoan':x.get('onLoan') is True})
 return out

def decision_evidence(inp,manifest):
 # Official year-end announcement index maps club to precisely one article.
 d=html.parse(str(inp/'official-offseason.html'))
 by_alias={core.fold(v):club for _,_,club,label in CLUBS for v in (club,label)}
 by_alias[core.fold('Atlanta United')]='Atlanta United FC';by_alias[core.fold('Orlando City')]='Orlando City SC'
 by_alias[core.fold('Vancouver Whitecaps FC')]='Vancouver Whitecaps'
 by_url={}
 for a in d.xpath('//a[contains(@href,"roster-update")]'):
  name=clean(a);url=a.get('href').replace('http://mlssoccer.com','https://www.mlssoccer.com')
  if core.fold(name) in by_alias:by_url[url]=by_alias[core.fold(name)]
 assert len(by_url)==30 and set(by_url)=={v['url'] for v in manifest.values()},by_url
 positive={'contract options exercised','contract option exercised','options exercised','contract extension','contract extensions','new deal','new contracts','purchase options exercised'}
 rows=[]
 for fn,src in manifest.items():
  if 'error' in src:continue
  doc=html.parse(str(inp/fn));club=by_url[src['url']]
  for el in doc.xpath('//div[contains(@class,"oc-c-body-part--text")]'):
   ps=el.xpath('./p/strong');n=el.getnext()
   if not ps or n is None or not n.xpath('./ul/li'):continue
   title=clean(ps[0]);m=re.fullmatch(r'(.*?)\s*\((\d+)\)',title)
   if not m:continue
   items=n.xpath('./ul/li')
   for x in items:
    name=re.sub(r'\s*\((GK|D|M|F)\)\s*$', '',clean(x))
    rows.append({'club':club,'name':name,'decision':m.group(1),'declaredCount':int(m.group(2)),'listedCount':len(items),'hold':m.group(1).lower() not in positive,'url':src['url']})
 # Explicit prose evidence that is not always represented by a decision
 # table. Each entry is checked against the original league announcement.
 loan_notes=[
  ('new-england-revolution','Matt Turner','loan from Ligue 1 side Lyon has been automatically extended','Lyon','through 2027-12-31; conditional purchase option'),
  ('fc-dallas','Santiago Moreno','extended his loan through December 2027','Fluminense FC','through December 2027; further option'),
  ('colorado-rapids','Miguel Navarro','purchase option to permanently acquire fullback Miguel Navarro','Talleres','2026 loan; purchase decision open'),
  ('chicago-fire','Noah Allen','arrived on loan from Inter Miami CF','Inter Miami CF','permanent trade option pending'),
  ('real-salt-lake','Luc de Fougerolles','loan from English Premier League side Fulham','Fulham','mutual option'),
  ('real-salt-lake','Zach Booth','on-loan midfielders Zach Booth (Excelsior)','Excelsior','return in discussion'),
  ('real-salt-lake','Colin Guske','Colin Guske (Orlando City)','Orlando City SC','return in discussion'),
  ('portland-timbers','Alexander Aravena',"declined forward Alexander Aravena's purchase option",'Grêmio','purchase option declined'),
  ('new-york-city','Luighi','while on loan from Brazilian Série A side Palmeiras','Palmeiras','return in discussion'),
  ('inter-miami','Micael','season-long loan from Brazilian side Palmeiras is set to expire','Palmeiras','loan expiration pending'),
  ('inter-miami','Matías Galarza','half-season loan from Argentine side River Plate','River Plate','return in discussion'),
  ('houston-dynamo','Nick Markanich','Nick Markanich returns to his parent club','unverified','loan expired'),
  ('red-bull-new-york','Cade Cowell',"loan from LIGA MX side Chivas de Guadalajara expires",'Chivas de Guadalajara','loan expiration pending'),
  ('lafc','Leo Walta','Walta joined LAFC on loan from EFL Championship side Swansea City','Swansea City','purchase option pending')]
 for prefix,name,phrase,owner,term in loan_notes:
  matches=[(fn,src) for fn,src in manifest.items() if fn.split('/')[-1].startswith(prefix+'-') or prefix=='new-york-city' and 'new-york-city-fc-roster-update' in fn]
  assert len(matches)==1,(prefix,matches)
  fn,src=matches[0];doc=html.parse(str(inp/fn))
  assert phrase in clean(doc.getroot()),(prefix,phrase)
  rows.append({'club':by_url[src['url']],'name':name,'decision':'Documented loan/option review','hold':True,'loanFrom':owner,'announcedTerm':term,'url':src['url']})
 return rows

def mechanisms(inp,source):
 d=html.parse(str(inp/'official-mechanisms.html'));rows=[]
 for el in d.xpath('//div[contains(@class,"oc-c-body-part--text")]'):
  ps=el.xpath('./p/strong');n=el.getnext()
  if not ps or n is None or not n.xpath('./ul/li'):continue
  title=clean(ps[0])
  if title not in {'Free Agency Eligible Player List:','End-of-Year Waivers List:','Re-Entry Draft Eligible Player List:'}:continue
  for x in n.xpath('./ul/li'):
   t=clean(x);parts=t.split(' - ',1)
   if len(parts)!=2 or ', ' not in parts[0]:continue
   last,first=parts[0].split(', ',1)
   rows.append({'name':first+' '+last,'mechanism':title.rstrip(':'),'listedDetail':parts[1],'url':source})
 return rows
def review_factory(decisions,mechanism_rows):
 by_club=collections.defaultdict(list);by_name=collections.defaultdict(list)
 for row in decisions:by_club[row['club']].append(row)
 for row in mechanism_rows:by_name[core.fold(row['name'])].append(row)
 def review(r):
  o,e=r['official'],r['espn'];ns=core.aliases(o or e)|(core.aliases(e) if e else set())
  if o and o.get('profileName'):ns|=core.names([o['profileName']])
  ds=[d for d in by_club[r['club']] if core.fold(d['name']) in ns]
  ms=[d for n in sorted(ns) for d in by_name[n]]
  r['offseasonEvidence']=ds;r['offseasonMechanismEvidence']=ms
  flags=[]
  if any(x['hold'] for x in ds):flags.append('mls-year-end-decision-review')
  if ms:flags.append('mls-offseason-rights-review')
  if o:
   if o['onLoan'] or 'Loaned Out' in o['playerStatuses']:flags.append('mls-official-loan-review')
   if not o['rosterCategory']:flags.append('mls-unclassified-roster-slot')
   if o['listedClubOptaId'] and o['listedClubOptaId']!=o['clubOptaId']:flags.append('mls-roster-club-id-conflict')
   if o['profileClubSportecId'] and o['profileClubSportecId']!=o['clubSportecId']:flags.append('mls-profile-club-conflict')
   if o['profilePosition'] and o['profilePosition']!=o['position']:flags.append('mls-profile-position-conflict')
  return flags
 return review

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('inputs',type=Path);p.add_argument('historical',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
 directory=html.parse(str(a.inputs/'official-clubs.html'))
 slugs={x.strip('/').split('/')[-1] for x in directory.xpath('//a[normalize-space(text())="Details" and starts-with(@href,"/clubs/")]/@href')}
 assert slugs=={x[1] for x in CLUBS},slugs
 profiles=core.data(a.inputs/'profile-sources.json');decisions=core.data(a.inputs/'decision-sources.json')
 expected={}
 for _,slug,_,label in CLUBS:
  rows,active=roster_data(a.inputs/f'official-{slug}.html',label)
  for row in rows:expected['profiles/'+row['playerSlug']+'.html']=BASE+'/players/'+row['playerSlug']+'/'
 assert set(profiles)==set(expected) and all(profiles[fn]['url']==url for fn,url in expected.items())
 for fn,src in {**profiles,**decisions}.items():
  if 'error' in src:assert not (a.inputs/fn).exists(),fn
 ds=decision_evidence(a.inputs,decisions)
 ms=mechanisms(a.inputs,core.data(a.inputs/'official-sources.json')['official-mechanisms.html']['url'])
 assert len(ds)>200 and len(ms)>100,(len(ds),len(ms))
 source_extra={fn:src for fn,src in {**profiles,**decisions}.items() if 'sha256' in src}
 core.run(a.inputs,a.historical,a.output,club_rows=CLUBS,official_parser=official,league_id='mls',
  phase='A2C',espn_code='usa.1',source_id='mlsId',key_prefix='mls-opta:',season_label='2026',
  extra_sources=source_extra,prior_cohorts=[core.data(core.ROOT/'data/league-expansion'/fn) for fn in ('liga-portugal-a2a.json','eredivisie-a2b.json')],additional_review=review_factory(ds,ms))
 # Add 2026 conference membership and Sportec club identity without changing
 # the active world or prematurely assigning the Sprint format adapter.
 result=core.data(a.output);standings=core.data(a.inputs/'standings.json')
 conf={str(x['team']['id']):g['name'] for g in standings['children'] for x in g['standings']['entries']}
 for eid,slug,club,label in CLUBS:
  _,active=roster_data(a.inputs/f'official-{slug}.html',label)
  result['clubs'][club].update({'conference2026':conf[eid],'sportecClubId':active['clubSportecId'],'optaClubId':str(active['clubOptaId']),'sportecSeasonId':active['seasonSportecId'],'sourceMetadataWarning':'page title mislabeled; structured club-specific payload verified' if slug=='orlando-city' else None})
 result['offseasonDecisions']=ds;result['offseasonMechanisms']=ms
 sprint=clean(html.parse(str(a.inputs/'official-sprint.html')).getroot());assert '14 conference opponents' in sprint
 result['calendar']={'seniorEvidenceSeason':'2026','registrationSnapshotAsOf':core.DATE,'nextCompetition':'2027 MLS Sprint Season','regularSeasonMatchesPerClub':14,'conferenceOnly':True,'nextFullSeason':'2027/28','formatActive':False,'source':result['sources']['official-sprint.html']['url']}
 a.output.write_text(core.json.dumps(result,ensure_ascii=False,indent=2)+'\n')
