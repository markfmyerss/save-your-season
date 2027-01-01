"""Phase B2 in real Chromium with real IndexedDB. Nothing is deployed.
   python verify-background-leagues-browser.py PUBLISHED_MAIN SITE [screenshot folder]"""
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

 # 1. An existing career from published main opens unchanged, with seven leagues.
 url,old=start('main','Bournemouth')
 assert json.loads(old['raw'])['version']==7
 p.goto(url.replace('/main/','/site/'));p.wait_for_function(READY);p.wait_for_timeout(1500)
 assert saved()['raw']==old['raw'],'existing save changed on load'
 assert p.evaluate('[careerWorldLeagues.length,careerWorld.current.length,careerWorld.version]')==[7,6,5]
 p.evaluate("location.hash='#table/background'");p.wait_for_selector('#world-league-links a')
 names=p.locator('#world-league-links a').all_text_contents()
 assert len(names)==7 and 'Eredivisie' not in names,names
 p.evaluate("location.hash='#champions'");p.wait_for_selector('#eps-table tr',state='attached')
 assert p.locator('#eps-table tr').count()==5 and 'five playable' in p.locator('#eps-scope').text_content()
 print('PASS existing career from main: byte-identical, seven leagues in World, five-country ranking',flush=True)

 # 2. Portuguese and Dutch clubs sit behind their own league buttons (Phase C1).
 p.goto(base+'site/index.html');p.wait_for_selector('.club-choice')
 cards=' '.join(p.locator('.club-choice').all_text_contents())
 assert 'Ajax' not in cards and 'Benfica' not in cards
 url,new=start('site','Arsenal')
 save=json.loads(new['raw']);assert save['version']==10 and save['world']['version']==8 and len(save['world']['leagues'])==10
 for league,leader in (('liga-portugal','FC Porto'),('eredivisie','PSV Eindhoven')):
  for width in (1280,390,320):
   p.set_viewport_size({'width':width,'height':844})
   p.evaluate("h=>location.hash=h",f'#table/background/{league}/2026');p.wait_for_timeout(300)
   rows=p.locator('#background-standings tr');assert rows.count()==18
   assert leader in rows.nth(0).inner_text().replace('\n',' ') or width<1280,rows.nth(0).inner_text()
   dims=p.evaluate("""()=>{const t=document.querySelector('#background-standings').closest('table'),w=t.parentElement;
     return [document.documentElement.scrollWidth-document.documentElement.clientWidth,w.scrollWidth-w.clientWidth]}""")
   assert dims[0]<=1 and dims[1]<=1,(league,width,dims)
   if shots: p.screenshot(path=str(shots/f'{league}-{width}.png'))
  assert p.locator('#world-fixture-list li').count()==24
 p.evaluate("location.hash='#table/background/eredivisie/2026'");p.wait_for_timeout(300)
 note=p.locator('#world-zones').inner_text();assert '1 in the Champions League, 2 in the Europa League including the cup winner, and 1 in the Conference League' in note,note
 p.evaluate("location.hash='#champions'");p.wait_for_timeout(500)
 eps=p.locator('#eps-table').text_content();assert p.locator('#eps-table tr').count()==7 and 'Portugal' in eps and 'Netherlands' in eps,eps
 assert 'records unavailable' not in p.locator('#champions-content').evaluate("e=>document.body.innerText")
 if shots: p.screenshot(path=str(shots/'eps-320.png'),full_page=True)
 assert p.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")<=1
 print('PASS seven-country ranking and place notes in the browser',flush=True)
 print('PASS new career: 18-club tables and fixtures at 1280, 390 and 320 pixels without sideways scrolling',flush=True)

 # 3. Play on. Both leagues advance, save and reload to the same bytes.
 p.set_viewport_size({'width':1280,'height':900})
 before=p.evaluate("careerWorld.current.map(r=>[r.ledger.leagueId,r.ledger.scores.filter(Boolean).length])")
 p.evaluate("location.hash='#calendar'");p.evaluate("simulationScope='continuous';matchSpeed.value='fast'")
 p.locator('#advance').click()
 p.wait_for_function("iso(simulationDate)>='2027-01-20'",timeout=240000)
 p.evaluate("pause()");p.wait_for_timeout(1500);p.evaluate("async()=>{while(careerWriteInFlight)await careerWriteInFlight;return storeSeason()}")
 after=p.evaluate("careerWorld.current.map(r=>[r.ledger.leagueId,r.ledger.scores.filter(Boolean).length])")
 grew={x[0]:y[1]-x[1] for x,y in zip(before,after)};assert grew['liga-portugal']>=18 and grew['eredivisie']>=9,grew
 played=saved();url=p.url
 p.reload();p.wait_for_function(READY);p.wait_for_timeout(1500)
 assert p.evaluate("careerWorldLeagues.length")==9
 assert json.loads(saved()['raw'])['world']==json.loads(played['raw'])['world'],'world changed on reload'
 print('PASS played to',p.evaluate('iso(simulationDate)'),grew,'and reloaded',flush=True)

 # 4. Published main cannot open a version 10 career, and leaves it untouched.
 latest=saved();cid=p.evaluate('careerId');assert not errs,errs
 p.goto(url.replace('/site/','/main/'));p.wait_for_function("document.querySelector('#career-loading')?.textContent.includes('could not be opened safely')",timeout=30000)
 kept=p.evaluate(RECORD,cid);assert kept['raw']==latest['raw'] and kept['revision']==latest['revision']
 errs.clear()
 p.goto(url);p.wait_for_function(READY);p.wait_for_timeout(800);assert p.evaluate("careerWorldLeagues.length")==9
 print('PASS published main refuses the new career safely; the save is intact',flush=True)

 # Two tabs: the older tab may not overwrite a newer save.
 second=p.context.new_page();second.route('**/*',only_local);second.goto(url);second.wait_for_function(READY);second.wait_for_timeout(800)
 assert p.evaluate('async()=>storeSeason()') is True
 newest=p.evaluate(RECORD,cid);assert second.evaluate('async()=>storeSeason()') is False
 assert p.evaluate(RECORD,cid)==newest,'stale tab changed the career'
 second.close()
 # Storage failure: the last good save stays and progress stops.
 failed=p.evaluate("""async()=>{const put=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(){throw new DOMException('full','QuotaExceededError')};
   try{return [await storeSeason(),careerSaveFailed,Boolean(careerRecoveryRaw)]}finally{IDBObjectStore.prototype.put=put}}""")
 assert failed==[False,True,True],failed
 assert p.evaluate(RECORD,cid)==newest,'failed write changed the career'
 assert p.evaluate('async()=>{await retryCareerSave();return careerSaveFailed}') is False
 print('PASS second tab refused, storage failure recovered, last save intact',flush=True)

 # 5. Backup export and import keep the league list as a separate career.
 p.goto(base+'site/index.html#my-saves');p.wait_for_function("typeof getCareerRecord==='function'")
 raw=p.evaluate(RECORD,cid)['raw']
 path=root/'backup.json';path.write_text(json.dumps({'format':'save-your-season-career','version':1,'save':json.loads(raw),'shortlist':[]}),encoding='utf-8')
 count=p.evaluate("async()=>(await listCareerRecords()).length")
 p.locator('#import-save-file').set_input_files(str(path))
 for _ in range(100):
  if p.evaluate("async()=>(await listCareerRecords()).length")==count+1: break
  p.wait_for_timeout(100)
 else: raise AssertionError('import did not create a career: '+p.locator('body').inner_text()[:600])
 versions=p.evaluate("async()=>Promise.all((await listCareerRecords()).map(async r=>{const s=parseSeasonSave((await getCareerRecord(r.id)).raw);return [s.version,s.world.leagues?.length??7]}))")
 assert sorted(versions)==[[7,7],[10,10],[10,10]],versions
 print('PASS backup import keeps ten leagues; the older career stays on seven',flush=True)
 assert not errs,errs
 assert not missing,missing
 b.close()
print('PASS browser: no page errors or missing files')
server.shutdown();temp.cleanup()
