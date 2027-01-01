"""Phase C1 in real Chromium with real IndexedDB. Nothing is deployed.
   python verify-pinned-browser.py MAIN_BEFORE_C1 SITE [screenshot folder]"""
from playwright.sync_api import sync_playwright, Error
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
import json, os, shutil, sys

class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
temp=TemporaryDirectory();root=Path(temp.name)
(root/'main').symlink_to(Path(sys.argv[1]).resolve(),target_is_directory=True)
(root/'site').symlink_to(Path(sys.argv[2]).resolve(),target_is_directory=True)
shots=Path(sys.argv[3]) if len(sys.argv)>3 else None
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
READY="typeof p2OpeningVersion!=='undefined'&&typeof marketPlayers!=='undefined'&&typeof storeSeason==='function'"
WIDTHS=(1280,390,320)

with sync_playwright() as pw:
 system=os.environ.get('CHROME') or shutil.which('google-chrome')
 b=pw.chromium.launch(headless=True,args=['--no-sandbox'],**({'executable_path':system} if system else {}))
 p=b.new_context(viewport={'width':1280,'height':900}).new_page()
 errs=[];missing=[]
 p.on('pageerror',lambda e:errs.append(str(e)))
 p.on('response',lambda r:missing.append(r.url) if r.status>=400 and r.url.startswith(base) else None)
 def only_local(route):
  # Club badges come from ESPN and load only when the run keeps screenshots.
  try: route.continue_() if route.request.url.startswith(base) or shots and 'espncdn' in route.request.url else route.abort()
  except Error: pass
 p.route('**/*',only_local)
 def saved():
  for _ in range(150):
   r=p.evaluate("async()=>{try{return typeof careerId!=='undefined'?(await getCareerRecord(careerId)):null}catch{return null}}")
   if r: return r
   p.wait_for_timeout(100)
  raise AssertionError(f'not saved {errs} {missing}')
 def start(folder,league,club):
  p.goto(base+folder+'/index.html')
  p.locator(f'#competition-choice [data-league="{league}"]').click()
  p.locator('.club-choice').filter(has_text=club).click()
  p.locator('[name=speed]').select_option('fast');p.locator('[name=scope]').select_option('continuous');p.locator('[name=offerPause]').uncheck()
  p.locator('#setup-start').click();p.wait_for_function(READY);return p.url,saved()
 def fits(what):
  for width in WIDTHS:
   p.set_viewport_size({'width':width,'height':844});p.wait_for_timeout(350)
   over=p.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth");assert over<=1,(what,width,over)
   if shots: p.screenshot(path=str(shots/f'{what}-{width}.png'))
  p.set_viewport_size({'width':1280,'height':900})

 # 1. A ten-league career from published main opens byte-identical, without the new cups.
 url,old=start('main','premier','Bournemouth');assert json.loads(old['raw'])['version']==9
 p.goto(url.replace('/main/','/site/'));p.wait_for_function(READY);p.wait_for_timeout(1500)
 assert saved()['raw']==old['raw'],'existing save changed on load'
 assert p.evaluate("[careerWorld.version,worldCupKeys.includes('taca'),careerManagesPinned]")==[7,False,False]
 print('PASS existing ten-league career: byte-identical, no new cups',flush=True)

 # 2. Chooser.
 p.goto(base+'site/index.html');p.wait_for_selector('.club-choice')
 assert p.locator('#competition-choice button').count()==9
 for league,count,held in (('liga-portugal',18,['Moreirense','Rio Ave']),('eredivisie',18,[])):
  p.locator(f'#competition-choice [data-league="{league}"]').click()
  assert p.locator('.club-choice').count()==count
  off=[t.split('Not available')[0].strip() for t in p.locator('.club-choice:disabled > strong').all_text_contents()];assert off==held,off
  fits('choose-'+league)
 # A direct link to a held club must not start a career.
 p.goto(base+'site/career.html?save=11111111-1111-4111-8111-111111111111&club=Moreirense');p.wait_for_timeout(2500)
 assert not p.evaluate("async()=>typeof getCareerRecord==='function'?Boolean(await getCareerRecord('11111111-1111-4111-8111-111111111111')):false")
 errs.clear()
 print('PASS chooser: nine leagues, two clubs on hold',flush=True)

 # 3. Managed careers in both leagues: table, cups, budget, windows, phone widths.
 for league,club,cup,title,symbol in (('eredivisie','Telstar','knvb','KNVB Cup','€'),('liga-portugal','Benfica','taca','Taça de Portugal','€')):
  url,new=start('site',league,club);assert json.loads(new['raw'])['version']==10
  assert p.locator('#managed-club-name').text_content()==club
  fits('home-'+league)
  p.evaluate("location.hash='#table'");p.wait_for_timeout(400);assert p.locator('#standings tr').count()==18
  assert p.locator('#standings tr[data-zone=relegation]').count()==3 and 'stays up' in p.locator('.legend-relegation').text_content()
  assert 'every club stays up' in p.locator('#continental-rule-note').text_content()
  fits('table-'+league)
  p.evaluate("k=>location.hash='#cups/'+k",cup);p.wait_for_timeout(500)
  assert p.locator('#cups-title').text_content()==title and p.locator('#cup-rounds .knockout-tie').count()>=8
  fits('cup-'+league)
  p.evaluate("location.hash='#transfers'");p.wait_for_timeout(600);fits('transfers-'+league)
  assert symbol in p.locator('#united-january-budget').text_content()
  p.evaluate("location.hash='#team'");p.wait_for_timeout(300)
 assert not errs,errs
 print('PASS Telstar and Benfica: table, cup, transfers at 1280, 390 and 320 pixels',flush=True)

 # 4. Play on through a real cup date, save and reload.
 p.evaluate("location.hash='#calendar'");p.evaluate("simulationScope='continuous';matchSpeed.value='fast'")
 p.locator('#advance').click();p.wait_for_function("iso(simulationDate)>='2027-02-06'",timeout=400000)
 p.evaluate("pause()");p.wait_for_timeout(1500);p.evaluate("async()=>{while(careerWriteInFlight)await careerWriteInFlight;return storeSeason()}")
 state=p.evaluate("[seasonOpening.cups.taca.fixtures.filter(f=>f[5]==='quarterfinals').length,seasonOpening.cups.knvb.fixtures.filter(f=>f[5]==='quarterfinals').length,standings.get(managedClub).played]")
 assert state[0]==4 and state[1]==4 and state[2]>=19,state
 played=saved();p.reload();p.wait_for_function(READY);p.wait_for_timeout(1500)
 assert json.loads(saved()['raw'])['opening']==json.loads(played['raw'])['opening'] and p.evaluate('managedClub')=='Benfica'
 latest=saved();cid=p.evaluate('careerId');url=p.url;assert not errs,errs
 print('PASS Benfica played to',p.evaluate('iso(simulationDate)'),state,'and reloaded',flush=True)

 # 5. Published main refuses the save and leaves it alone.
 p.goto(url.replace('/site/','/main/'));p.wait_for_function("document.querySelector('#career-loading')?.textContent.includes('could not be opened safely')",timeout=30000)
 assert p.evaluate("async id=>(await getCareerRecord(id)).raw",cid)==latest['raw'];errs.clear()

 # 6. Backup import.
 p.goto(base+'site/index.html#my-saves');p.wait_for_function("typeof getCareerRecord==='function'")
 path=root/'backup.json';path.write_text(json.dumps({'format':'save-your-season-career','version':1,'save':json.loads(latest['raw']),'shortlist':[]}),encoding='utf-8')
 count=p.evaluate("async()=>(await listCareerRecords()).length");p.locator('#import-save-file').set_input_files(str(path))
 for _ in range(100):
  if p.evaluate("async()=>(await listCareerRecords()).length")==count+1: break
  p.wait_for_timeout(100)
 else: raise AssertionError('import did not create a career')
 assert not errs,errs
 assert not missing,missing
 print('PASS published main refuses the save safely; backup import works; no page errors or missing files',flush=True)
 b.close()
