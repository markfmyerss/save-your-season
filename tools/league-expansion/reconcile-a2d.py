#!/usr/bin/env python3
"""A2D: immutable source cohorts -> global person/registration/rights ledger.
No runtime asset activation. Evidence terms are not inferred expiration dates.
"""
import argparse, collections, hashlib, json, re, unicodedata
from datetime import date,datetime
from pathlib import Path
from lxml import html

ROOT=Path(__file__).resolve().parents[2]
ASOF='2026-12-30'
FILES=['liga-portugal-a2a.json','eredivisie-a2b.json','mls-a2c.json']
DIR=ROOT/'data/league-expansion'
def fold(s):return ''.join(c for c in unicodedata.normalize('NFKD',str(s or '').casefold()) if c.isalnum() and not unicodedata.combining(c))
def names(xs):return {fold(x) for x in xs if fold(x)}
def read(p):return json.loads(p.read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def js(p):
 s=p.read_text();return json.loads(s[s.index('=')+1:s.rindex(';')].strip())
def clean(e):return ' '.join(e.text_content().split())
def dt(s):return datetime.strptime(s,'%m/%d/%y').date().isoformat()
def age(b):
 if not b:return None
 x=date.fromisoformat(b);a=date.fromisoformat(ASOF);return a.year-x.year-((a.month,a.day)<(x.month,x.day))

# Explicit club aliases are comparison-only; existing runtime names do not change.
CLUB_ALIASES={
 'AFC Ajax':'Ajax Amsterdam','Ajax':'Ajax Amsterdam','PSV':'PSV Eindhoven','AZ':'AZ Alkmaar','FC Twente':'FC Twente',
 'Feyenoord':'Feyenoord Rotterdam','N.E.C. Nijmegen':'NEC Nijmegen','Excelsior Rotterdam':'Excelsior','sc Heerenveen':'Heerenveen','SC Telstar':'Telstar',
 'Académico de Viseu Futebol Clube':'Académico de Viseu','Académico':'Académico de Viseu','Futebol Clube de Alverca':'Alverca',
 'Casa Pia Atlético Clube':'Casa Pia','Club Football Estrela da Amadora':'Estrela Amadora','Estoril Praia Futebol':'Estoril','Famalicão':'FC Famalicão',
 'Futebol Clube do Porto':'FC Porto','SC Braga':'Braga','Sport Lisboa e Benfica':'Benfica','SL Benfica':'Benfica','S.L. Benfica':'Benfica',
 'Sporting Clube de Portugal':'Sporting CP','Vitória de Guimarães':'Vitória Guimarães','FC Arouca':'Arouca',
 'Atlanta United':'Atlanta United FC','Charlotte Football Club':'Charlotte FC','Los Angeles Football Club':'LAFC','New York Red Bulls':'Red Bull New York',
 'New York Red Bull':'Red Bull New York','San Diego Football Club':'San Diego FC','Vancouver Whitecaps FC':'Vancouver Whitecaps','Orlando City':'Orlando City SC',
 'Union Berlin':'1.FC Union Berlin','1. FC Union Berlin':'1.FC Union Berlin','ES Troyes AC':'ESTAC Troyes','Troyes':'ESTAC Troyes','Lyon':'Olympique Lyon',
 'Barcelona':'FC Barcelona','Chelsea FC':'Chelsea','Stade Rennais':'Stade Rennais FC','Olympique Lyonnais':'Olympique Lyon',
}
LEAGUES={'Primeira Liga':'liga-portugal','Eredivisie':'eredivisie','Major League Soccer':'mls'}
def aliases(r):
 o=r.get('official') or {};e=r.get('espn') or {}
 return names([r['name'],o.get('name'),o.get('fullName'),o.get('profileName'),e.get('name'),e.get('fullName')])
def article(p):
 d=html.parse(str(p));j=next((json.loads(s.text) for s in d.xpath('//script[@type="application/ld+json"]') if s.text and '"datePublished"' in s.text),{})
 return j.get('datePublished','')[:10] or None,clean(d.getroot())
def source_manifest(inp):
 m={**read(inp/'sources.json'),**read(inp/'tracker-sources.json')}
 for f,v in m.items():
  if 'sha256' in v:assert sha(inp/f)==v['sha256'],f
 return m
def contract_rows(inp,manifest,canon):
 result=[]
 for year in range(2026,2032):
  fn=f'contracts{year}.html'
  if fn not in manifest or 'sha256' not in manifest[fn]:continue
  d=html.parse(str(inp/fn))
  for tr in d.xpath('//tr'):
   t=tr.xpath('./td')
   if len(t)!=8:continue
   link=lambda e:' '.join(e.xpath('.//a//text()')).strip()
   n,c,l=link(t[0]),link(t[4]),link(t[5]);m=re.fullmatch(r'([A-Z]{3}) (\d{4})',clean(t[3]));a=clean(t[6])
   if l not in LEAGUES or not n or not c or not m or not a.isdigit():continue
   month=datetime.strptime(m.group(1),'%b').month
   if int(m.group(2))!=year:continue
   result.append({'name':n,'club':canon(c),'reportedClub':c,'league':LEAGUES[l],'age':int(a),'expiryMonth':f'{year}-{month:02d}','url':manifest[fn]['url']})
 return result
def transaction_rows(inp,manifest,canon):
 d=html.parse(str(inp/'mls-all-transfers.html'));assert 'UPDATED THROUGH: November 25, 2026' in clean(d.getroot())
 rows=[];clubs=set();unparsed=[]
 for hd in d.xpath('//div[contains(concat(" ",normalize-space(@class)," ")," mls-c-ranking-header ")]'):
  club=canon(clean(hd));body=hd.getparent().getparent().getnext()
  if body is None:continue
  if not body.xpath('.//li'):continue
  assert club not in clubs,club;clubs.add(club)
  for el in body.xpath('.//div[contains(@class,"oc-c-body-part--text")]'):
   ps=el.xpath('./p/strong');n=el.getnext()
   if not ps or n is None:continue
   direction=clean(ps[0])
   if direction not in ('Players In','Players Out'):continue
   for x in n.xpath('./ul/li'):
    t=clean(x);m=re.fullmatch(r'(GK|D/M|D|M/F|M|F/M|F)\s*[-–]\s*(.*?)\s*\((\d{1,2}/\d{1,2}/\d{2})\s*[-–]\s*(.*?)\)',t)
    if not m:unparsed.append({'club':club,'raw':t});continue
    event=dt(m.group(3));detail=m.group(4);assert event<=ASOF,(club,t)
    loan=re.fullmatch(r'loan (from|to) (.+)',detail,re.I)
    move=re.fullmatch(r'(transfer|trade) (from|to) (.+)',detail,re.I)
    row={'club':club,'name':m.group(2),'direction':direction,'date':event,'detail':detail,'url':manifest['mls-all-transfers.html']['url'],'sourceThrough':'2026-11-25'}
    if loan:row.update({'type':'loan','otherClub':canon(loan.group(2)),'relation':loan.group(1)})
    elif move:row.update({'type':move.group(1).lower(),'otherClub':canon(move.group(3)),'relation':move.group(2)})
    else:row['type']='other'
    rows.append(row)
 assert len(clubs)==30 and len(rows)>700,(len(clubs),len(rows),unparsed)
 return rows,unparsed

# Exact inspected announcements. Match only names AND one observed club (or TM).
# Every phrase is checked against the archived body, with publication date
# extracted when available; these are football registration/rights assertions,
# not proof of the employment contract of an MLS player.
DIRECT=[
 # stable TM, name, previous/owner, current/borrower, kind, source, phrase, term, exact end
 ('392964','Emmanuel Latte Lath','Atlanta United FC','1.FC Union Berlin','loan','lot-lath.html','loaned forward Latte Lath to Union Berlin for the 2026-27 season','2026/27; purchase option',None),
 ('944181','Hugo Picard','Columbus Crew','ESTAC Troyes','loan','picard.html','through the 2027 MLS Sprint Season','through 2027 MLS Sprint Season; purchase option',None),
 ('1073378','Anisse Saidi','San Diego FC','Benfica','loan','saidi.html','until June 2027 with an option to purchase','until June 2027; purchase option',None),
 ('74857','Marc-André ter Stegen','FC Barcelona','Ajax Amsterdam','loan','ajax.html','voor één seizoen wordt gehuurd van FC Barcelona','2026/27 season-long',None),
 ('187492','Julian Brandt',None,'Ajax Amsterdam','contract','ajax.html','30 juni 2029','through 30 June 2029','2029-06-30'),
 ('886747','Matthew Corcoran','Nashville SC','Charlotte FC','permanent','corcoran.html','acquired United States Men’s National Team midfielder Matthew Corcoran from Nashville SC','Cash for Player trade',None),
 ('1356045','Alex Harris','Colorado Rapids','Nashville SC','permanent','harris.html','acquired forward Alex Harris from the Colorado Rapids','trade',None),
 ('1214906','Malachi Jones','New York City FC','Nashville SC','permanent','jones.html','acquired attacking midfielder Malachi Jones from New York City FC','trade',None),
 ('215094','Nick Olij',None,'PSV Eindhoven','registration','olij.html','Nick Olij will be in goal','first-team cup selection',None),
 ('937571','Per Kloosterboer',None,'FC Utrecht','registration','utrecht-kloosterboer.html','debuteert Per in de 72','first-team debut 22 August 2026',None),
 ('1041648','Ferdinand Pohl',None,'FC Utrecht','contract','utrecht-pohl.html','contract getekend tot de zomer van 2029','through summer 2029',None),
 ('425306','Matt Turner','Olympique Lyon','New England Revolution','loan','tracker/new-england-revolution-roster-update-matt-turner-loan-extended.html','loan now lasts through Dec. 31, 2027','through Dec 31 2027; conditional purchase obligation','2027-12-31'),
 ('654766','Santiago Moreno','Fluminense FC','FC Dallas','loan',None,None,'through December 2027; option through June 2028',None),
 ('819603','Noah Allen','Inter Miami CF','Chicago Fire FC','permanent','tracker/chicago-fire-fully-acquire-noah-allen-from-inter-miami.html','exercised their permanent transfer option on defender Noah Allen','permanent option exercised',None),
 ('429217','James Pantemis',None,'Portland Timbers','contract','tracker/portland-timbers-re-sign-goalkeeper-james-pantemis.html','re-signed goalkeeper James Pantemis through the 2029-30 MLS season','through 2029/30 season',None),
 ('245315','Eric Miller',None,'Portland Timbers','contract','tracker/portland-timbers-re-sign-defender-eric-miller-x4275.html','through the 2027 MLS Sprint Season with an option for 2027-28','through 2027 Sprint Season; option 2027/28',None),
 ('161671','Aníbal Godoy',None,'San Diego FC','contract','tracker/san-diego-fc-re-sign-midfielder-anibal-godoy.html','re-signed veteran midfielder Aníbal Godoy through the 2027-28 season','through 2027/28 season',None),
 ('745451','Brandan Craig',None,'CF Montréal','contract','tracker/cf-montreal-sign-brandan-craig-to-contract-extension.html','new deal lasts through the 2029-30 season','through 2029/30; option 2030/31',None),
 ('490362','Jack Elliott','Chicago Fire FC','Austin FC','permanent','tracker/austin-fc-acquire-jack-elliott-from-chicago-fire.html','acquired defender Jack Elliott from Chicago Fire FC','trade',None),
 ('1160854','Elías Báez','Atlanta United FC','Inter Miami CF','permanent','tracker/inter-miami-acquire-elias-baez-from-atlanta-united.html','acquired defender Elías Báez from Atlanta United','trade',None),
 ('405189','Jack Maher','Nashville SC','San Jose Earthquakes','permanent','tracker/san-jose-earthquakes-add-defender-jack-maher.html','claimed defender Jack Maher off waivers','through December 2027',None),
 ('721602','Hoyeon Jung','Minnesota United FC','Suwon Samsung Bluewings','permanent','tracker/minnesota-united-transfer-hoyeon-jung-to-south-korean-club.html','transferred midfielder Hoyeon Jung to K League 1 side Suwon Samsung Bluewings','permanent transfer',None),
 ('625617','Rafael Santos','St. Louis CITY SC','Vila Nova FC','permanent','tracker/st-louis-city-transfer-rafael-santos-to-brazilian-club.html','transferred defender Rafael Santos to Brazilian Série A side Vila Nova FC','permanent transfer',None),
 ('577405','Mathías Laborda','Vancouver Whitecaps',None,'rights-review','tracker/vancouver-whitecaps-roster-update-mathias-laborda-out-of-contract.html','out of contract and moving on','departure; destination not confirmed',None),
 ('866086','Joshua Wynder','Benfica','New England Revolution','loan','wynder.html','on a year-long loan from Portuguese club SL Benfica through the end of the 2027 MLS Sprint Season','through 2027 Sprint Season',None),
 ('513963','Taylor Booth','FC Twente','Real Salt Lake','loan','taylor-booth.html','from Dutch Eredivisie side FC Twente','extends through 2027 Sprint Season; purchase option',None),
 ('746838','Zach Booth','Excelsior','Real Salt Lake','loan-review','zach-booth.html','for the 2026 Major League Soccer season from Dutch Eredivisie side Excelsior Rotterdam','2026 season; purchase option; year-end return unresolved',None),
 ('543501','Ibrahim Sadiq','AZ Alkmaar','Colorado Rapids','permanent','sadiq.html','contract through the 2027-28 MLS season','through 2027/28 season; option 2028/29',None),
 ('396077','Maarten Paes','FC Dallas','Ajax Amsterdam','permanent','paes.html','transferred goalkeeper Maarten Paes to Dutch side AFC Ajax','permanent transfer',None),
 ('535282','Sam Vines','Houston Dynamo FC',None,'rights-review','tracker/houston-dynamo-waive-defender-sam-vines.html','waived defender Sam Vines','waived; current rights unconfirmed',None),
]
def direct_events(inp,manifest,cohorts,canon):
 result=[]
 for tm,name,owner,current,kind,fn,phrase,term,end in DIRECT:
  if fn:
   published,body=article(inp/fn)
   assert fold(phrase) in fold(body),(fn,phrase)
   assert not published or published<=ASOF,(fn,published)
   url=manifest[fn]['url']
  else:
   found=[x for d in cohorts for x in d.get('offseasonDecisions',[]) if x.get('name')==name and x.get('loanFrom')==owner]
   assert len(found)==1,(name,found)
   url=found[0]['url'];published=None
  result.append({'tmId':tm,'name':name,'fromClub':canon(owner) if owner else None,'currentClub':canon(current) if current else None,'kind':kind,'published':published,'term':term,'endExact':end,'url':url})
 # Retain newer official tracker intake not yet matched to a cohort as evidence,
 # without inventing IDs/ages/positions or granting senior appearance proof.
 tracker_names={
  'austin-fc-sign-midfielder-matthew-van-horn':('Matthew Van Horn','Austin FC'),
  'dc-united-acquire-colombian-midfielder-yilmar-velasquez':('Yilmar Velásquez','D.C. United'),
  'dc-united-sign-homegrown-forward-isaiah-chisolm':('Isaiah Chisolm','D.C. United'),
  'houston-dynamo-sign-homegrown-midfielder-diego-rosas':('Diego Rosas','Houston Dynamo FC'),
  'philadelphia-union-sign-homegrown-midfielder-kellan-leblanc':('Kellan LeBlanc','Philadelphia Union'),
  'san-diego-fc-sign-defender-remi-okunlola':('Remi Okunlola','San Diego FC'),
  'san-jose-earthquakes-acquire-cameroonian-midfielder-brice-ambina':('Brice Ambina','San Jose Earthquakes'),
  'san-jose-earthquakes-sign-forward-samson-kpardeh':('Samson Kpardeh','San Jose Earthquakes'),
  'san-jose-earthquakes-sign-forward-zach-bohane':('Zach Bohane','San Jose Earthquakes'),
  'san-jose-earthquakes-sign-homegrown-defender-alejandro-cano':('Alejandro Cano','San Jose Earthquakes'),
  'seattle-sounders-select-nikola-petkovic-in-re-entry-draft':('Nikola Petković','Seattle Sounders FC'),
  'st-louis-city-sign-defender-zack-lillington':('Zack Lillington','St. Louis CITY SC'),
  'st-louis-city-sign-goalkeeper-andrew-samuels':('Andrew Samuels','St. Louis CITY SC'),
  'charlotte-fc-acquire-matthew-corcoran-from-nashville-sc':('Matthew Corcoran','Charlotte FC'),
  'nashville-sc-acquire-alex-harris-from-colorado-rapids':('Alex Harris','Nashville SC'),
  'nashville-sc-acquire-malachi-jones-from-new-york-city-fc':('Malachi Jones','Nashville SC'),
  'nashville-sc-waive-defender-jack-maher':('Jack Maher','Nashville SC')}
 tracker=[]
 for fn,src in sorted(manifest.items()):
  if not fn.startswith('tracker/') or 'sha256' not in src:continue
  published,body=article(inp/fn);assert published and published<=ASOF,(fn,published)
  doc=html.parse(str(inp/fn));headline=doc.xpath('//title/text()')[0].split(' | ')[0]
  explicit=next((x for x in result if x['url']==src['url']),None)
  player,club=tracker_names.get(Path(fn).stem,(explicit['name'],explicit['currentClub'] or explicit['fromClub']) if explicit else (None,None))
  assert player and fold(player) in fold(body),(fn,player)
  linked=bool(explicit or any(fold(x['name'])==fold(player) for x in result))
  tracker.append({'headline':headline,'playerName':player,'club':club,'published':published,'url':src['url'],'linked':linked,'matchedPersonKeys':[]})
 return result,tracker

class Union:
 def __init__(self,n):self.p=list(range(n))
 def root(self,a):
  while self.p[a]!=a:self.p[a]=self.p[self.p[a]];a=self.p[a]
  return a
 def join(self,a,b):self.p[self.root(b)]=self.root(a)

def run(inp,out):
 cohorts=[read(DIR/f) for f in FILES];primary=js(ROOT/'p2-opening-data.js');external=js(ROOT/'p2-external-data.js')
 manifest=source_manifest(inp)
 # The two erroneous ESPN associations are different players, not loans:
 # official league legal names and DOBs and older active club evidence agree.
 for fn,full,birth in [('gil-bamba.html','Mohamed Aboubakar Ben Mondesir Bamba','2004-10-08'),('gil-kaba.html','Mohamed Sanoussi Kaba','2002-09-07')]:
  ts=(inp/fn).read_text();assert full in ts and birth in ts,(fn,full)
 assert '10 décembre 2001' in clean(html.parse(str(inp/'lorient-bamba.html')).getroot())
 assert 'Mohamed Kaba (2001)' in clean(html.parse(str(inp/'lecce-kaba-2001.html')).getroot())

 canonical={}
 for d in cohorts:
  for club,row in d['clubs'].items():
   for n in [club,row['officialName'],row['espnName'],*row['aliases']]:canonical[fold(n)]=club
 for club in list(primary['clubs'])+list(external['clubs']):canonical[fold(club)]=club
 for a,b in CLUB_ALIASES.items():canonical[fold(a)]=b
 def canon(s):return canonical.get(fold(s),s)
 records=[]
 for d in cohorts:
  for r in d['players']:
   records.append({'type':'candidate','league':d['leagueId'],'row':r,'id':r['candidateId'],'name':r['name'],'club':r['club'],'tm':r['tmId'],'birth':r['birthDate'],'aliases':aliases(r)})
 def existing(club,key,name,birth,tm,als,kind):
  records.append({'type':'existing','kind':kind,'id':key,'name':name,'club':club,'tm':str(tm) if tm else None,'birth':birth,'aliases':names([name,*(als or [])])})
 for club,rs in primary['clubs'].items():
  for r in rs:existing(club,r[0],r[1],r[3],r[4],r[5],'primary')
 for club,*r in primary['denied']:existing(club,r[0],r[1],r[3],r[4],r[5],'denied')
 for club,rs in external['clubs'].items():
  for r in rs:existing(club,r['key'],r['name'],r['birth'],r['tm'],r['aliases'],'external')
 assert len({r['id'] for r in records})==len(records)
 idx=collections.defaultdict(list);u=Union(len(records))
 for i,r in enumerate(records):
  if r['tm']:idx[('tm',r['tm'])].append(i)
  if r['birth']:
   for n in r['aliases']:idx[('dob-name',r['birth'],n)].append(i)
  if r['type']=='candidate':
   p=r['row'];e=p.get('espn');o=p.get('official')
   if e:idx[('espn',e['espnId'])].append(i)
   if o:idx[('official',r['league'],p['candidateId'])].append(i)
 for ids in idx.values():
  for i in ids[1:]:u.join(ids[0],i)
 groups=collections.defaultdict(list)
 for i,r in enumerate(records):groups[u.root(i)].append(r)
 transactions,unparsed=transaction_rows(inp,manifest,canon)
 contracts=contract_rows(inp,manifest,canon)
 direct,tracker=direct_events(inp,manifest,cohorts,canon)
 event_by_tm={e['tmId']:e for e in direct};assert len(event_by_tm)==len(direct)
 trans_index=collections.defaultdict(list);contract_index=collections.defaultdict(list)
 for t in transactions:trans_index[(t['club'],fold(t['name']))].append(t)
 for c in contracts:contract_index[(c['league'],c['club'],fold(c['name']),c['age'])].append(c)
 # Prevent same exact name with missing DOB from slipping past the strong-key
 # graph; it is review-only (no fuzzy matching, no forced merge).
 missing_name=collections.defaultdict(set);all_name=collections.defaultdict(set)
 for r in records:
  for n in r['aliases']:
   if len(n)>=9:
    all_name[n].add(r['id'])
    if not r['birth']:missing_name[n].add(r['id'])
 # Reserve affiliation IDs are verified ESPN identifiers; this removes a false
 # cross-club ownership block, not the senior/debut or position gate.
 reserve={'9983':('PSV Eindhoven','Jong PSV','espn-9983.json'),
          '18278':('FC Utrecht','Jong FC Utrecht','espn-18278.json'),
          '132615':('Braga','SPORTING BRAGA II','espn-braga-b-por1.json')}
 for eid,(club,label,fn) in reserve.items():
  team=read(inp/fn)['team'];assert str(team['id'])==eid and fold(team['displayName'])==fold(label),(eid,team.get('displayName'))
 # Existing loan registry remains frozen; expansion relationships are carried as
 # explicit references even where the borrowing player is not in the new cohort.
 baseline_loans=[]
 expanded={c for d in cohorts for c in d['clubs']}
 for q in primary['reviewedLoans']:
  if canon(q['owner']) in expanded or canon(q['currentClub']) in expanded:
   baseline_loans.append({'name':q['name'],'tmId':q['tmId'],'owner':canon(q['owner']),'borrower':canon(q['currentClub']),'endExact':q['end'],'source':'p2-opening-data.js','activeLoan':q['activeLoan'],'rosterKey':q['rosterKey']})
 for q in js(ROOT/'live-squad-base-loans.js'):
  if canon(q['parent']) in expanded or canon(q['borrower']) in expanded:
   baseline_loans.append({'name':q['name'],'tmId':q['transfermarktId'],'owner':canon(q['parent']),'borrower':canon(q['borrower']),'endExact':None if q.get('estimatedExpiry') else q['expiry'],'source':'live-squad-base-loans.js','activeLoan':True,'rosterKey':None})
 for pid,owner in json.loads(re.sub(r',\s*}', '}', (ROOT/'la-liga-loan-parents.js').read_text().split('=',1)[1].split(';',1)[0].strip())).items():
  if canon(owner) in expanded:
   tm=pid.removeprefix('tm-');matched=[r for r in records if r['type']=='existing' and r['tm']==tm]
   if len(matched)==1:baseline_loans.append({'name':matched[0]['name'],'tmId':tm,'owner':canon(owner),'borrower':matched[0]['club'],'endExact':None,'source':'la-liga-loan-parents.js','activeLoan':True,'rosterKey':matched[0]['id']})
 people=[];observations=[];matched_direct=set()
 for group in groups.values():
  cand=[r for r in group if r['type']=='candidate'];old=[r for r in group if r['type']=='existing']
  if not cand:continue
  tmids=sorted({r['tm'] for r in group if r['tm']});births=sorted({r['birth'] for r in group if r['birth']})
  conflict=len(tmids)>1 or len(births)>1 or len(old)>1
  tm=tmids[0] if len(tmids)==1 else None;birth=births[0] if len(births)==1 else None
  e=event_by_tm.get(tm);ids={r['id'] for r in group}
  if e:
   assert fold(e['name']) in set().union(*(r['aliases'] for r in group)),(e,[r['name'] for r in group])
   assert {e['fromClub'],e['currentClub']}&{r['club'] for r in group} or e['kind']=='rights-review',e
   matched_direct.add(tm)
  # Canonical person identity: existing published key (even if a different
  # registered club), exact TM, otherwise stable ESPN ID, else official staging.
  espns=sorted({r['row']['espn']['espnId'] for r in cand if r['row']['espn']})
  origin=sorted(cand,key=lambda r:(not bool(r['row']['official']),r['id']))[0]
  key=old[0]['id'] if len(old)==1 else ('exp:tm:'+tm if tm else 'exp:espn:'+espns[0] if len(espns)==1 else 'exp:'+origin['id'])
  if conflict:key='conflict:'+origin['id']
  # Store transaction history only after same-club exact-name match, no inference
  # from unlinked names or absence on a loan list.
  tx={ (t['club'],t['name'],t['date'],t['detail']):t for r in cand for n in r['aliases'] for t in trans_index[(r['club'],n)]}
  tx=sorted(tx.values(),key=lambda t:(t['date'],t['club'],t['detail']))
  published_contracts={ (x['club'],x['name'],x['expiryMonth']):x for r in cand for n in r['aliases'] for x in contract_index[(r['league'],r['club'],n,age(birth))]}
  published_contracts=sorted(published_contracts.values(),key=lambda c:(c['club'],c['expiryMonth'],c['name']))
  # Baseline old roster only wins when no documented transaction contradicts it.
  official=[r for r in cand if r['row']['official']];current=None;owner=None;state='registration-unresolved';loan=None
  if e:
   current=e['currentClub']
   if e['kind'] in ('loan','loan-review'):
    owner=e['fromClub'] if e['kind']=='loan' else None;state='documented-loan' if e['kind']=='loan' else 'loan-term-review';loan={'owner':e['fromClub'],'borrower':current,'endExact':e['endExact'],'term':e['term'],'source':e['url'],'status':'documented' if e['kind']=='loan' else 'term-review','ordinaryTransferBlocked':True}
   elif e['kind'] in ('permanent','contract'):
    owner=current;state='documented-club-rights'
   elif e['kind']=='registration':state='registration-corroborated-rights-unverified'
   else:state='rights-review'
  elif old and any(r['club']!=old[0]['club'] for r in cand):
   current=old[0]['club'];state='existing-catalogue-retained-conflict'
  elif len({r['club'] for r in official})==1:
   current=official[0]['club'];state='registration-corroborated-rights-unverified' if any(r['row']['espn'] for r in official) else 'official-registration-only'
  elif len({r['club'] for r in cand})==1:
   current=cand[0]['club'];state='espn-registration-only'
  # For MLS register, latest event for exact current club; only use explicit
  # loans that are still consistent with current roster evidence. Other events
  # remain dated hints (year-end/right decisions can supersede).
  if not e and current:
   relevant=[t for t in tx if t['club']==current]
   latest=[t for t in relevant if t['date']==relevant[-1]['date']] if relevant else []
   if len(latest)==1 and latest[0]['type']=='loan':
    t=latest[0];loan={'owner':current if t['relation']=='to' else t['otherClub'],'borrower':t['otherClub'] if t['relation']=='to' else current,'endExact':None,'term':None,'source':t['url'],'status':'reported-through-2026-11-25','ordinaryTransferBlocked':True}
    if t['relation']=='to' and any('mls-official-loan-review' in r['row']['flags'] for r in cand):
     owner=loan['owner'];current=loan['borrower'];state='reported-loan-out'
    elif t['relation']=='from' and any(r['row']['official'] and r['row']['espn'] and r['club']==current for r in cand):
     owner=loan['owner'];state='reported-loan-in'
    else:loan=None
   if not loan and len(latest)==1 and latest[0]['type'] in ('transfer','trade') and latest[0]['relation']=='from' and any(r['club']==current and r['row']['official'] and r['row']['espn'] and not any(f in r['row']['flags'] for f in ('mls-year-end-decision-review','mls-offseason-rights-review','mls-official-loan-review','mls-unclassified-roster-slot','mls-profile-club-conflict','mls-roster-club-id-conflict')) for r in cand):
    owner=current;state='reported-club-rights'
   if not loan and any('mls-official-loan-review' in r['row']['flags'] for r in cand):state='loan-rights-review'
  # Preserve explicit year-end loan/option notes, including expired loan
  # terms and negotiations; do not treat them as current ownership.
  if not e and current:
   notes=[n for r in cand if r['club']==current for n in r['row'].get('offseasonEvidence',[]) if n.get('loanFrom')]
   if len(notes)==1:
    n=notes[0]
    loan={'owner':canon(n['loanFrom']) if n['loanFrom']!='unverified' else None,'borrower':current,'endExact':None,'term':n['announcedTerm'],'source':n['url'],'status':'term-review','ordinaryTransferBlocked':True}
    owner=None;state='loan-term-review'
  # Existing reviewed loan from frozen P2 takes precedence over an inferred
  # source match but is not modified. Retain owner relationship separately.
  linked_baseline=[q for q in baseline_loans if tm and str(q['tmId'])==tm]
  if linked_baseline and not e and len(linked_baseline)==1 and linked_baseline[0]['activeLoan']:
   q=linked_baseline[0];current=q['borrower'];owner=q['owner'];state='existing-reviewed-loan';loan={'owner':owner,'borrower':current,'endExact':q['endExact'],'term':None,'source':q['source'],'status':'existing-reviewed','ordinaryTransferBlocked':True}
  if conflict:state='identity-conflict';current=None;owner=None;loan=None
  current_rows=[r for r in cand if current and r['club']==current]
  preferred=sorted(current_rows,key=lambda r:(not bool(r['row']['official']),not bool(r['row']['espn']),r['id']))[0] if current_rows else None
  # Same-name potential with missing DOB never merges. Only block where a
  # missing-birth observation could duplicate an otherwise verified identity.
  ambiguous_ids=sorted(set().union(*(missing_name.get(n,set()) for r in group for n in r['aliases']))-ids)
  if not birth:ambiguous_ids=sorted(set(ambiguous_ids)| (set().union(*(all_name.get(n,set()) for r in group for n in r['aliases']))-ids))
  tracker_hits=[]
  for t in tracker:
   if fold(t['playerName']) in set().union(*(r['aliases'] for r in group)) and (t['club'] in ({r['club'] for r in group}|{current}) or e and t['linked'] and fold(t['playerName'])==fold(e['name'])):
    t['matchedPersonKeys'].append(key);tracker_hits.append(t)
  person_flags=[]
  if any(not t['linked'] for t in tracker_hits):person_flags.append('new-tracker-intake-review')
  if conflict:person_flags.append('identity-component-conflict')
  if ambiguous_ids:person_flags.append('possible-name-only-identity-review')
  if old and old[0].get('kind')=='denied':person_flags.append('existing-denied-identity')
  if not current:person_flags.append('current-registration-unresolved')
  if not preferred:person_flags.append('no-current-cohort-observation')
  if old and old[0]['kind']=='primary':person_flags.append('existing-primary-rating-retained')
  if not e and len({r['club'] for r in cand})>1:person_flags.append('cross-club-identity-review')
  if state=='existing-catalogue-retained-conflict':person_flags.append('existing-catalogue-conflict')
  # One active candidate at most, with old evidence and explicit decisions
  # kept separate; rating permission is not recruitment permission.
  ready=False;obsids=[]
  for r in cand:
   p=r['row'];flags=set(p['flags']);resolved=[];evidence=[]
   if p['official'] and p['espn'] and p['espn']['defaultTeamId'] in reserve:
    owner_club,label,fn=reserve[p['espn']['defaultTeamId']]
    if owner_club==r['club'] and 'espn-default-team-conflict-possible-loan' in flags:
     flags.remove('espn-default-team-conflict-possible-loan');resolved.append('same-club-reserve-affiliation');evidence.append({'type':'reserve-affiliation','source':manifest[fn]['url'],'reserve':label})
   # Superseding explicit loan/contract/trade can replace the prior
   # declared offseason status; never clear unrelated appearance/position holds.
   if e and preferred is r and e['kind'] in ('permanent','contract','loan'):
    for f in ('mls-year-end-decision-review','mls-offseason-rights-review','documented-current-loan-review'):
     if f in flags:flags.remove(f);resolved.append(f)
    evidence.append({'type':'official-transaction','source':e['url']})
   if e and preferred is r and e['kind']=='permanent' and len(cand)>1 and p['official'] and birth and tm:
    former=[q['row'] for q in cand if q['club']==e['fromClub'] and q['row']['espn'] and q['birth']==birth and q['tm']==tm]
    if len(former)==1:
     q=former[0];prior_pos=q['espn']['position']
     if prior_pos==p['position'] or (tm=='1214906' and p['position']=='MID' and prior_pos=='FWD'):
      # The new club explicitly describes Jones as an attacking midfielder;
      # preserve the former forward label so A3 can assess versatility.
      flags.discard('official-only-no-current-espn-corroboration');flags.discard('duplicate-staging-identity')
      if q['espn']['appearances'] and q['espn']['appearances']>0 or q['historicalSeniorEvidence']:
       flags.discard('no-confirmed-senior-appearance')
       resolved.append('official-transfer-plus-prior-club-senior-proof')
       evidence.append({'type':'prior-competitive-appearance','candidateId':q['candidateId'],'appearances':q['espn']['appearances'],'formerPosition':prior_pos,'source':e['url']})
   if tm=='1073378' and preferred is r and r['club']=='Benfica' and e and e['kind']=='loan':
    # Parent official announcement records four senior appearances including
    # MLS debut; no inference from the Benfica youth registration alone.
    _,body=article(inp/'saidi.html');assert 'four appearances across all competitions' in body and 'MLS debut' in body
    flags.discard('official-only-no-current-espn-corroboration');flags.discard('no-confirmed-senior-appearance')
    resolved.append('explicit-loan-and-parent-senior-debut');evidence.append({'type':'parent-club-senior-appearance','source':e['url'],'appearances':4})
   if preferred is not r:flags.add('not-current-canonical-observation')
   if e and e['kind'] in ('rights-review','loan-review'):flags.add('rights-unresolved')
   if state in ('reported-loan-out','existing-catalogue-retained-conflict','identity-conflict'):flags.add(state)
   flags.update(person_flags)
   # Explicit separation of two Gil Vicente ESPN false associations:
   # exact official registration DOB and role contradict ESPN, while the
   # original players' active-club evidence supports retaining those keys.
   if p['candidateId'] in ('espn:345529','espn:223292'):
    flags.add('rejected-wrong-person-club-association')
    evidence.append({'type':'distinct-person','source':manifest['gil-bamba.html' if p['candidateId']=='espn:345529' else 'gil-kaba.html']['url'],
                     'distinctOfficialCandidateId':'liga-pt:83784' if p['candidateId']=='espn:345529' else 'liga-pt:86031',
                     'existingClubSource':manifest['lorient-bamba.html' if p['candidateId']=='espn:345529' else 'lecce-kaba.html']['url']})
   # Date-scoped MLS rights reports may change who can be approached; held
   # means not recruitable even if a first-team rating can be reviewed.
   is_ready=not flags and preferred is r
   if is_ready:assert not ready;ready=True
   obsids.append(r['id'])
   observations.append({'candidateId':r['id'],'personKey':key,'leagueId':r['league'],'observedClub':r['club'],'name':r['name'],'position':p['position'],
     'priorStatus':p['status'],'priorFlags':p['flags'],'ratingStatus':'ready-for-rating-review' if is_ready else 'held',
     'ratingFlags':sorted(flags),'resolved':resolved,'evidence':evidence,'canonicalCurrent':preferred is r,'recruit':False})
  # A published month is evidence only; it is never upgraded to an exact
  # day, nor applied to an old club after a move or on top of a loan term.
  month_values=sorted({x['expiryMonth'] for x in published_contracts if x['club']==current})
  contract_state='unverified';month=None;exact=None;term=None
  if e and e['kind'] in ('contract','permanent'):
   term=e['term'];exact=e['endExact'];contract_state='official-announced-term' if e['kind']=='contract' or 'through ' in term else 'official-move-term-unverified'
  elif loan:contract_state='loan-term-separate-owner-contract-unverified'
  elif len(month_values)==1 and preferred and preferred['row']['official'] and preferred['row']['espn'] and not conflict and not any(f in preferred['row']['flags'] for f in ('mls-offseason-rights-review','cross-catalogue-club-conflict','mls-year-end-decision-review','mls-official-loan-review')):
   month=month_values[0];contract_state='published-month-proxy'
  elif len(month_values)>1:contract_state='conflicting-published-months'
  elif published_contracts:contract_state='published-month-held-for-ownership-review'
  market_holds=['not-activated','A3-ratings-and-values','A4-transfer-and-contract-policy','A5-live-source-verification']
  if state not in ('documented-club-rights','reported-club-rights'):market_holds.append('ownership-or-registration-review')
  if loan:market_holds.append('loan-no-ordinary-sale')
  if not ready:market_holds.append('rating-intake-held')
  if contract_state not in ('official-announced-term','published-month-proxy'):market_holds.append('contract-not-established')
  people.append({'personKey':key,'name':preferred['name'] if preferred else origin['name'],'birthDate':birth,'tmId':tm,'espnIds':espns,
    'candidateIds':sorted(obsids),'existingKeys':[{'key':r['id'],'club':r['club'],'kind':r['kind']} for r in old],
    'identityState':'conflict' if conflict else 'exact-source-identity' if birth else 'birth-unverified','possibleNameOnlyKeys':ambiguous_ids,
    'registeredClub':current,'rightsClub':owner,'ownershipState':state,'canonicalCandidateId':preferred['id'] if preferred else None,
    'loan':loan,'documentedEvent':e,'latestTrackerEvidence':[t['url'] for t in tracker_hits],'transactionEvidence':tx,'contractEvidence':published_contracts,
    'contract':{'status':contract_state,'expiryExact':exact,'expiryMonth':month,'announcedTerm':term},
    'ratingStatus':'ready-for-rating-review' if ready else 'held','recruit':False,'marketDisposition':'loan-restricted' if loan else 'rights-review' if state in ('rights-review','loan-term-review','loan-rights-review') else 'pending-owner-verification' if state not in ('documented-club-rights','reported-club-rights') else 'pending-downstream-gates','marketHoldReasons':market_holds})
 assert set(event_by_tm)==matched_direct,(set(event_by_tm)-matched_direct)
 people.sort(key=lambda r:r['personKey']);observations.sort(key=lambda r:r['candidateId'])
 assert len({p['personKey'] for p in people})==len(people)
 assert len(observations)==sum(len(d['players']) for d in cohorts)
 byclub={c:{'leagueId':d['leagueId'],'ready':0,'readyGK':0,'held':0} for d in cohorts for c in d['clubs']}
 for o in observations:
  c=byclub[o['observedClub']]
  if o['ratingStatus']=='ready-for-rating-review':c['ready']+=1;c['readyGK']+=o['position']=='GK'
  else:c['held']+=1
 summary={'observations':len(observations),'identityGroups':len(people),'multiObservationGroups':sum(len(p['candidateIds'])>1 for p in people),
  'existingKeysReused':sum(len(p['existingKeys'])==1 for p in people),'priorReady':sum(o['priorStatus']=='ready-for-rating-review' for o in observations),
  'ready':sum(p['ratingStatus']=='ready-for-rating-review' for p in people),'promoted':sum(o['priorStatus']=='held' and o['ratingStatus']=='ready-for-rating-review' for o in observations),
  'reheld':sum(o['priorStatus']=='ready-for-rating-review' and o['ratingStatus']=='held' for o in observations),
  'ownershipStates':dict(collections.Counter(p['ownershipState'] for p in people)),'contractStates':dict(collections.Counter(p['contract']['status'] for p in people)),
  'flags':dict(collections.Counter(f for o in observations for f in o['ratingFlags'])),'transactionRows':len(transactions),'transactionUnparsed':len(unparsed),
  'trackerUnmatched':sum(not t['matchedPersonKeys'] for t in tracker),'contractSourceRows':len(contracts),'contractPeopleMatched':sum(bool(p['contractEvidence']) for p in people),'clubs':byclub}
 result={'schema':1,'phase':'A2D','asOf':ASOF,'active':False,'sourceDrafts':{f:sha(DIR/f) for f in FILES},
  'existingCatalogueHashes':{f:sha(ROOT/f) for f in ('p2-opening-data.js','p2-external-data.js','live-squad-base-loans.js','la-liga-loan-parents.js')},
  'sources':manifest,'sourceQualityWarnings':['Capology league tables returned HTTP 403; no Capology records used.','Transfermarkt current league table requests returned HTTP 202 with empty bodies; no current Transfermarkt ownership data used.','PSV reserve site returned empty direct body; verified ESPN reserve identity and official PSV first-team press conference instead.','SC Braga raw club news returned challenge content; verified ESPN Sporting Braga II affiliation instead.','Salary Sport reports month only, not legally verified expiration dates or loan ownership.','MLS annual transfer register dated November 25; December tracker is a partial latest-news snapshot, not exhaustive.'],'clubAliases':CLUB_ALIASES,'reserveAffiliations':{k:{'club':v[0],'reserve':v[1],'source':manifest[v[2]]['url']} for k,v in reserve.items()},
  'baselineLoans':baseline_loans,'transactionRegister':transactions,'transactionUnparsed':unparsed,'latestTracker':tracker,
  'people':people,'observations':observations,'summary':summary}
 out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');print(json.dumps(summary,ensure_ascii=False))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('inputs',type=Path);p.add_argument('output',type=Path);a=p.parse_args();run(a.inputs,a.output)
