#!/usr/bin/env python3
"""A2B: compile inactive Dutch registration/senior-appearance evidence."""
import argparse, importlib.util, re
from datetime import datetime
from pathlib import Path
from lxml import html

spec=importlib.util.spec_from_file_location('audit_core',Path(__file__).with_name('audit-portugal.py'))
core=importlib.util.module_from_spec(spec);spec.loader.exec_module(core)
CLUBS=[
 ('2726','ado-den-haag','ADO Den Haag','ADO Den Haag'),
 ('139','ajax','Ajax Amsterdam','Ajax'),
 ('140','az','AZ Alkmaar','AZ'),
 ('3736','cambuur','SC Cambuur','SC Cambuur'),
 ('2566','excelsior','Excelsior','Excelsior Rotterdam'),
 ('145','fc-groningen','FC Groningen','FC Groningen'),
 ('142','feyenoord','Feyenoord Rotterdam','Feyenoord'),
 ('143','fortuna-sittard','Fortuna Sittard','Fortuna Sittard'),
 ('3706','go-ahead-eagles','Go Ahead Eagles','Go Ahead Eagles'),
 ('146','heerenveen','Heerenveen','sc Heerenveen'),
 ('147','nec','NEC Nijmegen','N.E.C. Nijmegen'),
 ('2565','pec-zwolle','PEC Zwolle','PEC Zwolle'),
 ('148','psv','PSV Eindhoven','PSV'),
 ('151','sparta-rotterdam','Sparta Rotterdam','Sparta Rotterdam'),
 ('3735','telstar','Telstar','Telstar'),
 ('152','twente','FC Twente','FC Twente'),
 ('153','utrecht','FC Utrecht','FC Utrecht'),
 ('156','willem-ii','Willem II','Willem II')]
POS={'Goalkeeper':'GK','Defender':'DEF','Midfielder':'MID','Attacker':'FWD'}
def clean(x):return ' '.join(x.text_content().split())
def official(p,slug,label):
 d=html.parse(str(p))
 assert d.xpath('//title/text()')==['Eredivisie | '+label],p
 out=[]
 for a in d.xpath('//a[contains(concat(" ",normalize-space(@class)," ")," card-player ")]'):
  url=a.get('href');profile_club=url.split('/clubs/')[1].split('/')[0];assert profile_club in {slug,'fc-'+slug,'sc-'+slug},url;prefix='https://eredivisie.com/clubs/'+profile_club+'/players/'
  assert url.startswith(prefix),url
  player_slug=url[len(prefix):].strip('/');assert '/' not in player_slug
  profile=p.parent/'profiles'/f'{profile_club}--{player_slug}.html'
  name=clean(a.xpath('.//*[contains(@class,"card-player__name")]')[0])
  info=[clean(x) for x in a.xpath('.//*[contains(concat(" ",normalize-space(@class)," ")," card-player__info__item ")]')]
  number=next((m.group(1) for x in info if (m:=re.match(r'#(\d+)',x))),None)
  position=POS.get(info[-1]);birth=None;full=None;nationality=None
  if profile.exists():
   doc=html.parse(str(profile)); title=doc.xpath('//title/text()')[0]
   fields={clean(x):clean(x.getparent())[len(clean(x)):].strip() for x in doc.xpath('//*[contains(@class,"page-header__stats__label")]')}
   if title.startswith('Eredivisie | ') and core.fold(fields.get('Club'))==core.fold(label):
    full=title.removeprefix('Eredivisie | ');nationality=fields.get('Nationality')
    try:birth=core.dob(datetime.strptime(fields.get('Date of birth',''),'%d %B %Y').date().isoformat())
    except ValueError:pass
    if fields.get('Position') and POS.get(fields['Position'])!=position:position=None
  out.append({'eredivisieId':slug+'/'+player_slug,'name':name,'fullName':full,'birthDate':birth,
   'nationalityCode':nationality,'position':position,'shirtNumber':number,'url':url})
 assert len(out)>=18 and len({x['eredivisieId'] for x in out})==len(out),p
 return out

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('inputs',type=Path);p.add_argument('historical',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
 directory=html.parse(str(a.inputs/'official-clubs.html'))
 directory_prefix='https://eredivisie.com/competition/clubs/'
 official_slugs={x[len(directory_prefix):].strip('/') for x in directory.xpath('//a/@href') if x.startswith(directory_prefix) and x!=directory_prefix}
 assert official_slugs=={x[1] for x in CLUBS},official_slugs
 profiles=core.data(a.inputs/'profile-sources.json')
 expected={}
 for _,slug,_,_ in CLUBS:
  for url in html.parse(str(a.inputs/f'official-{slug}.html')).xpath('//a[contains(concat(" ",normalize-space(@class)," ")," card-player ")]/@href'):
   fn='profiles/'+url.split('/clubs/')[1].strip('/').replace('/players/','--')+'.html'
   expected[fn]=url
 assert set(profiles)==set(expected) and all(profiles[fn]['url']==url for fn,url in expected.items())
 # Failed profile downloads are not evidence; missing DOB stays held.
 for fn,src in profiles.items():
  if 'error' in src:assert not (a.inputs/fn).exists(),fn
 article=a.inputs/'official-ajax-transfer-news.html'
 article_text=clean(html.parse(str(article)).getroot())
 assert 'voor één seizoen wordt gehuurd van FC Barcelona' in article_text and '30 juni 2029' in article_text,article
 source=core.data(a.inputs/'official-sources.json')[article.name]['url']
 current_evidence={'74857':{'club':'Ajax Amsterdam','source':source,'announcementDate':'2026-08-04','loanFrom':'FC Barcelona','announcedTerm':'one season'}}
 core.run(a.inputs,a.historical,a.output,club_rows=CLUBS,official_parser=official,league_id='eredivisie',
  phase='A2B',espn_code='ned.1',source_id='eredivisieId',key_prefix='eredivisie:',
  extra_sources={fn:src for fn,src in profiles.items() if 'sha256' in src},
  prior_cohort=core.data(core.ROOT/'data/league-expansion/liga-portugal-a2a.json'),current_evidence=current_evidence)
