from playwright.sync_api import sync_playwright, Error, expect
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
 def start(folder,club,currency=None,custom_budget=None):
  p.goto(base+folder+'/index.html')
  p.locator('.club-choice').filter(has_text=club).click()
  if currency:
   p.locator('[name=currency]').select_option(currency)
   if custom_budget is not None:
    p.locator('[name=budget]').select_option('custom')
    symbol={'GBP':'£','USD':'$','EUR':'€'}[currency]
    assert p.locator('[data-setup-currency]').all_text_contents()==[symbol,symbol]
    p.locator('[name=january]').fill(str(custom_budget))
    p.locator('[name=summer]').fill(str(custom_budget*2))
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
 newurl=start('save-your-season','Arsenal','GBP')
 fresh=snapshot()
 print('expanded new career:',{k:v for k,v in fresh.items() if k!='raw'},flush=True)
 assert fresh['version']=='p2-market-expansion-v2-positions' and fresh['market']==66 and fresh['world']==7 and fresh['expanded']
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
 # retains it. Both Portuguese and MLS modelled values use the chosen GBP.
 for player_name in ['Cihan Kahraman','Aaron Long']:
  p.locator('#market-query').fill(player_name)
  card=p.locator('#market-results .target-card').filter(has_text=player_name)
  card.wait_for()
  value=card.locator('.market-card-value').inner_text()
  assert value.startswith('£') and '(estimate)' not in value, value
  card.locator('.market-player-link').click()
  detail=p.locator('#profile-market-value')
  detail.wait_for()
  assert detail.inner_text()==value+' (estimate)', (player_name,value,detail.inner_text())
  p.locator('#player-back').click()
  p.wait_for_function("location.hash==='#transfers'")
 p.locator('#market-query').fill('Cavan Sullivan')
 card=p.locator('#market-results .target-card').filter(has_text='Cavan Sullivan')
 card.locator('.market-player-link').click()
 expect(p.locator('#player-profile-description')).to_contain_text('Right midfielder / Right winger',timeout=15000)
 expect(p.locator('#profile-secondary-position')).to_contain_text('Left midfielder / Left winger',timeout=15000)
 p.locator('#player-back').click()
 p.wait_for_function("location.hash==='#transfers'")
 print('PASS Sullivan primary and secondary positions in browser profile',flush=True)
 p.locator('#market-query').fill('')
 print('PASS GBP estimates absent from search cards, retained on player profiles',flush=True)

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
 # Start careers on the two other currency choices, including custom budget
 # input conversion, mixed-club market displays, profile and reload.
 p.set_viewport_size({'width':1280,'height':900})
 for currency,symbol,rate in [('USD','$',0.7663851661465026),('EUR','€',0.83490)]:
  start('save-your-season','Arsenal',currency,50)
  state=p.evaluate("""async()=>{const r=await getCareerRecord(careerId);
    const saved=parseSeasonSave(r.raw);
    return {currency:careerCurrency,saved:saved.displayCurrency,plan:saved.transfers.plan,
    fee:feeLabel(1e6),wage:weeklyWageText(10000)} }""")
  assert state['currency']==state['saved']==currency,state
  assert abs(state['plan']['january']-50*rate)<1e-8,state
  assert abs(state['plan']['summer']-100*rate)<1e-8,state
  assert state['fee'].startswith(symbol) and state['wage'].startswith(symbol),state
  p.evaluate("location.hash='#transfers'")
  p.locator('#market-query').wait_for()
  for player_name in ['Cihan Kahraman','Aaron Long']:
   p.locator('#market-query').fill(player_name)
   card=p.locator('#market-results .target-card').filter(has_text=player_name)
   value=card.locator('.market-card-value').inner_text()
   assert value.startswith(symbol) and '(estimate)' not in value,value
   card.locator('.market-player-link').click()
   detail=p.locator('#profile-market-value')
   detail.wait_for()
   assert detail.inner_text()==value+' (estimate)',detail.inner_text()
   assert p.locator('#profile-weekly-wage').inner_text().startswith(symbol)
   p.locator('#player-back').click()
   p.wait_for_function("location.hash==='#transfers'")
  p.reload()
  p.wait_for_function("typeof careerCurrency!=='undefined' && typeof marketPlayers!=='undefined'")
  wait_saved()
  assert p.evaluate("careerCurrency")==currency
  print('PASS '+currency+' setup, mixed-club market, profile wage, custom budget and reload',flush=True)

 assert not errs,errs
 assert not missing,missing
 print('PASS browser smoke: no page errors or local HTTP failures',flush=True)
 b.close()
server.shutdown()
temp.cleanup()
