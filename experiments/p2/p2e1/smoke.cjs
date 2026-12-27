const {chromium}=require('playwright'), {randomUUID}=require('crypto'),assert=require('assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 const context=await browser.newContext();await context.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:8765')?route.continue():route.abort());
 const page=await context.newPage();page.on('pageerror',e=>console.log('ERROR',e.message));page.on('console',m=>{if(m.type()==='error'&&m.text().includes('Career startup failed'))console.log('BOOT',m.text())});
 const id=randomUUID(),url='http://127.0.0.1:8765/career.html?save='+id+'&club='+encodeURIComponent('Manchester United')+'&opening=p2e1#calendar';
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof careerBootPromise!=='undefined');const boot=await page.evaluate(()=>careerBootPromise);console.log('BOOT',boot);
 if(!boot){console.log(await page.locator('#career-loading').textContent());throw Error('boot failed');}
 const result=await page.evaluate(async()=>{await loadScoutingData();const managed=managedPlayers().map(p=>[p.name,p.position,developmentDisplay(playerImpact(p,managedClub),p.position)]);return {mode:p2OpeningEnabled,version:seasonOpening.p2OpeningCatalogue,managed,clubs:p2ClubIndex.size,market:marketPlayers.filter(p=>p.p2OpeningKey).length,unverifiedManU:marketPlayers.filter(p=>p.club===managedClub&&!p.p2OpeningKey).map(p=>p.name),loans:startingLoanRegistry().filter(r=>r.p2ReviewedPersonId).map(r=>[r.name,r.parent,r.borrower,r.expiry]),saka:marketPlayers.find(p=>p.name==='Bukayo Saka')?.p2OpeningOverall,save:await storeSeason()};});console.log(JSON.stringify(result));await browser.close();assert(result.save&&boot);
})().catch(e=>{console.error(e);process.exit(1)});
