"""Phase B4 (MLS) in real Chromium with real IndexedDB. Nothing is deployed.
   python verify-mls-browser.py PUBLISHED_MAIN SITE [screenshot folder]"""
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
RECORD="async id=>{const r=await getCareerRecord(id);return r?{raw:r.raw,revision:r.revision}:null}"

with sync_playwright() as pw:
 system=os.environ.get('CHROME') or shutil.which('google-chrome')
 b=pw.chromium.launch(headless=True,args=['--no-sandbox'],**({'executable_path':system} if system else {}))
 p=b.new_context(viewport={'width':1280,'height':900}).new_page()
 errs=[];missing=[]
 p.on('pageerror',lambda e:errs.append(str(e)))
 p.on('response',lambda r:missing.append(r.url) if r.status>=400 and r.url.startswith(base) else None)
 def only_local(route):
  try: route.continue_() if route.request.url.startswith(base) else route.abort()
  except Error: pass
 p.route('**/*',only_local)
 def saved():
  for _ in range(150):
   r=p.evaluate("async()=>{try{return typeof careerId!=='undefined'?(await getCareerRecord(careerId)):null}catch{return null}}")
   if r: return r
   p.wait_for_timeout(100)
  raise AssertionError(f'not saved {errs} {missing}')
 def start(folder,club):
  p.goto(base+folder+'/index.html')
  p.locator('.club-choice').filter(has_text=club).click()
  p.locator('[name=speed]').select_option('fast');p.locator('[name=scope]').select_option('continuous');p.locator('[name=offerPause]').uncheck()
  p.locator('#setup-start').click();p.wait_for_function(READY);return p.url,saved()

 # 1. A nine-league career from published main opens unchanged, without MLS.
 url,old=start('main','Bournemouth');assert json.loads(old['raw'])['version']==8
 p.goto(url.replace('/main/','/site/'));p.wait_for_function(READY);p.wait_for_timeout(1500)
 assert saved()['raw']==old['raw'],'existing save changed on load'
 p.evaluate("location.hash='#table/background'");p.wait_for_selector('#world-league-links a')
 names=p.locator('#world-league-links a').all_text_contents();assert len(names)==9 and 'MLS' not in names,names
 p.evaluate("location.hash='#table/background/mls/2026'");p.wait_for_timeout(400);assert p.locator('#world-mls').is_hidden() and 'MLS' not in p.locator('#background-league-title').inner_text()
 print('PASS existing nine-league career: byte-identical, no MLS',flush=True)

 # 2. A new career shows the Sprint Season, at desktop and phone widths.
 def fits(name):
  for width in (1280,390,320):
   p.set_viewport_size({'width':width,'height':844});p.wait_for_timeout(200)
   dims=p.evaluate("""()=>{const w=document.querySelector('#background-standings').closest('table').parentElement;
     return [document.documentElement.scrollWidth-document.documentElement.clientWidth,w.scrollWidth-w.clientWidth]}""")
   assert dims[0]<=1 and dims[1]<=1,(name,width,dims)
   if shots: p.screenshot(path=str(shots/f'mls-{name}-{width}.png'),full_page=True)
  p.set_viewport_size({'width':1280,'height':900})
 p.goto(base+'site/index.html');p.wait_for_selector('.club-choice');assert 'Inter Miami' not in ' '.join(p.locator('.club-choice').all_text_contents())
 url,new=start('site','Arsenal');save=json.loads(new['raw']);assert save['version']==10 and save['world']['leagues'][-1]=='mls'
 show=lambda year:(p.evaluate("h=>location.hash=h",f'#table/background/mls/{year}'),p.wait_for_timeout(400))
 show(2026);assert p.locator('#background-league-title').inner_text()=='MLS · 2027 Sprint' and 'Starts 19 February' in p.locator('#world-summary').inner_text()
 assert p.locator('#world-mls-view option').all_text_contents()==['Eastern Conference','Western Conference','All clubs (Supporters’ Shield)']
 assert p.locator('#background-standings tr').count()==15 and '210 matches' in p.locator('#world-fixture-count').inner_text()
 p.locator('#world-mls-view').select_option('all');assert p.locator('#background-standings tr').count()==30
 fits('start')
 print('PASS new career: real Sprint fixtures and conference tables at 1280, 390 and 320 pixels',flush=True)

 # 3. Play the Sprint and its playoffs, then the first divisional season's opening.
 p.evaluate("expiringManagedPlayers=()=>[];simulationScope='continuous';matchSpeed.value='fast';transferMarketState.pause=false")
 def until(date,limit=420000):
  p.evaluate("location.hash='#calendar'");p.evaluate("""d=>{globalThis.stopAt=d;globalThis.drive=setInterval(()=>{if(iso(simulationDate)>=stopAt||atEnd){clearInterval(drive);return;}
    simulationRunPurpose='continuous';const end=performance.now()+400;while(performance.now()<end&&iso(simulationDate)<stopAt&&!atEnd)advanceSeason();},0)}""",date)
  p.wait_for_function("d=>iso(simulationDate)>=d",arg=date,timeout=limit)
  p.evaluate("clearInterval(drive);pause()");p.evaluate("async()=>{while(careerWriteInFlight)await careerWriteInFlight;if(!await storeSeason())throw Error('not stored')}")
  before=json.loads(saved()['raw'])['world']['mls'];p.reload();p.wait_for_function(READY);p.wait_for_timeout(1200);assert json.loads(saved()['raw'])['world']['mls']==before,'MLS changed on reload'
  p.evaluate("expiringManagedPlayers=()=>[];simulationScope='continuous';matchSpeed.value='fast';transferMarketState.pause=false")
 until('2027-04-01');show(2026);assert 'Regular season' in p.locator('#world-summary').inner_text() and p.locator('#background-standings tr[data-zone=auto]').count()==8;fits('sprint')
 until('2027-05-31');show(2026);summary=p.locator('#world-summary').inner_text();assert 'Complete' in summary and '225 / 225' in summary,summary
 assert p.locator('#world-mls-rounds h5').all_text_contents()==['MLS Cup','Conference finals','Conference semi-finals','Conference quarter-finals'] and p.locator('#world-mls-rounds li').count()==15;fits('playoffs')
 champion=p.evaluate("mlsBracket(careerWorld.mls.current).champion");titles=p.evaluate("p4NewsFrame(2026).map(s=>s.title)")
 assert champion+' win MLS Cup' in titles and any('win the Supporters’ Shield' in t for t in titles),titles[:5]
 p.evaluate("h=>location.hash=h",'#squad/clubs//'+'%23table%2Fbackground%2Fmls%2F2026');p.wait_for_timeout(300)
 p.locator('#other-squad-club').select_option(label=champion);p.wait_for_timeout(500);assert '2027 Sprint · MLS' in p.locator('#other-squad-history').inner_text()
 print('PASS Sprint Season, playoffs and MLS Cup:',champion,flush=True)
 assert not errs,errs
 assert not missing,missing
 b.close()
print('PASS MLS browser: no page errors or missing files')
server.shutdown();temp.cleanup()
