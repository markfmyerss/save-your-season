from playwright.sync_api import sync_playwright, Error
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
import sys

# Serve baseline and the actual built candidate on one origin to exercise real
# IndexedDB compatibility; the branch workflow never deploys the artifact.
temp=TemporaryDirectory()
root=Path(temp.name)
(root/'main-baseline').symlink_to(Path(sys.argv[1]).resolve(),target_is_directory=True)
(root/'save-your-season').symlink_to(Path(sys.argv[2]).resolve(),target_is_directory=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'

with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,args=['--no-sandbox'])
 c=b.new_context(viewport={'width':1280,'height':900})
 p=c.new_page()
 errs=[]; missing=[]
 p.on('pageerror',lambda e:errs.append(str(e)))
 p.on('response',lambda r:missing.append(r.url) if r.status>=400 and r.url.startswith(base) else None)
 def route_request(route):
  try:
   if route.request.url.startswith(base): route.continue_()
   else: route.abort()
  except Error:
   # Navigation can cancel an intercepted request before abort/continue.
   pass
 p.route('**/*',route_request)
 def start(folder,club):
  p.goto(base+folder+'/index.html')
  p.locator('.club-choice').filter(has_text=club).click()
  p.locator('[name=speed]').select_option('fast')
  p.locator('[name=scope]').select_option('continuous')
  p.locator('[name=offerPause]').uncheck()
  p.locator('#setup-start').click()
  p.wait_for_function("typeof p2OpeningVersion !== 'undefined' && typeof marketPlayers !== 'undefined' && typeof storeSeason === 'function'")
  wait_saved()
  return p.url
 def wait_saved():
  # Explicitly await each IndexedDB read; a Promise returned from a JS polling
  # predicate can otherwise be treated as truthy before its value is resolved.
  for _ in range(100):
   if p.evaluate("async()=>{try{return typeof careerId!=='undefined' && !!(await getCareerRecord(careerId))}catch{return false}}"):
    return
   p.wait_for_timeout(100)
  raise AssertionError(f'Career did not commit; page errors: {errs}; local HTTP errors: {missing}')
 def snapshot():
  wait_saved()
  return p.evaluate("""async()=>{const rec=await getCareerRecord(careerId);return {raw:rec.raw,version:p2OpeningVersion,league:careerLeagueId,market:typeof careerMarketLeagueCatalog==="undefined"?0:careerMarketLeagueCatalog.clubs().length,rows:marketPlayers.length,expanded:marketPlayers.some(p=>["Liga Portugal","Eredivisie","MLS"].includes(p.league)),managed:managedClub,world:worldActiveLeagues.length}}""")
 oldurl=start('main-baseline','Bournemouth')
 old=snapshot()
 print('main existing:', {k:v for k,v in old.items() if k!='raw'},flush=True)
 p.goto(oldurl.replace('/main-baseline/','/save-your-season/'))
 p.wait_for_function("typeof p2OpeningVersion !== 'undefined' && typeof marketPlayers !== 'undefined'")
 p.wait_for_timeout(1400)
 oldloaded=snapshot()
 assert old['raw']==oldloaded['raw'], 'existing save changed on load'
 assert old['version']==oldloaded['version'] and oldloaded['market']==0 and not old['expanded'] and not oldloaded['expanded']
 print('main save loaded byte-identically',flush=True)
 newurl=start('save-your-season','Arsenal')
 fresh=snapshot()
 print('expanded new career:',{k:v for k,v in fresh.items() if k!='raw'},flush=True)
 assert fresh['version']=='p2-market-expansion-v1' and fresh['market']==66 and fresh['world']==7 and fresh['expanded']
 # market filter is real rendered DOM; observe all three recruitment leagues.
 p.evaluate("location.hash='#transfers'")
 p.wait_for_function("document.querySelectorAll('#market-league option').length>7")
 print('market options',p.locator('#market-league').locator('option').all_text_contents(),flush=True)
 for league in ['Liga Portugal','Eredivisie','MLS']:
  assert league in p.locator('#market-league').locator('option').all_text_contents()
 # Exercise the actual card renderer for every expansion club in Chromium.
 # The fixture blocks external images, so also verify the fallback tile and URL.
 checks=p.evaluate("""()=>{
   const host=document.createElement('div');host.className='market-results';
   document.body.append(host);
   const failures=[];
   for(const club of Object.values(expansionRelease.additionalMarketClubs).flat()){
     const player=marketPlayers.find(p=>currentMarketClub(p)===club);
     if(!player){failures.push(club+' missing player');continue;}
     const card=marketCard(player);host.replaceChildren(card);
     const kit=homeKitThemes[club],style=getComputedStyle(card),pattern=getComputedStyle(card,'::before');
     const deal=transferDealClub(club,'home');
     if(!kit||style.getPropertyValue('--card-club-bg').trim()!==kit.base||
       pattern.backgroundImage==='none'||!card.querySelector('.club-tile')?.textContent||
       card.querySelector('img')?.getAttribute('src')!==clubCrestUrls[club]||
       deal.style.getPropertyValue('--result-kit-pattern')!==kit.motif)
       failures.push(club+' missing branding');
   }
   host.remove();return failures;
 }""")
 assert not checks,checks
 print('PASS all 66 club card patterns and crest fallbacks in Chromium',flush=True)
 # Compact search cards omit the estimate suffix; the clicked player profile
 # retains it. Check both ordinary GBP and MLS USD modelled valuations.
 for player_name in ['Cihan Kahraman','Aaron Long']:
  p.locator('#market-query').fill(player_name)
  card=p.locator('#market-results .target-card').filter(has_text=player_name)
  card.wait_for()
  value=card.locator('.market-card-value').inner_text()
  assert '(estimate)' not in value, value
  card.locator('.market-player-link').click()
  detail=p.locator('#profile-market-value')
  detail.wait_for()
  assert detail.inner_text()==value+' (estimate)', (player_name,value,detail.inner_text())
  p.locator('#player-back').click()
  p.wait_for_function("location.hash==='#transfers'")
 p.locator('#market-query').fill('')
 print('PASS GBP and USD estimates absent from search cards, retained on player profiles',flush=True)

 p.set_viewport_size({'width':390,'height':844})
 for hash in ['calendar','table','table/background','transfers']:
  p.evaluate('(h)=>location.hash=h',hash)
  p.wait_for_timeout(500)
  dims=p.evaluate('({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})')
  print('390px',hash,dims,flush=True)
  assert dims['scroll']<=dims['w']+1
 p.reload();p.wait_for_function("typeof p2OpeningVersion !== 'undefined' && typeof marketPlayers !== 'undefined'")
 p.wait_for_timeout(1000)
 reopened=snapshot()
 assert reopened['raw']==fresh['raw'] and reopened['version']==fresh['version']
 print('release save reload byte-identical',flush=True)
 assert not errs,errs
 assert not missing,missing
 print('PASS browser smoke: no page errors or local HTTP failures',flush=True)
 b.close()
server.shutdown()
temp.cleanup()
