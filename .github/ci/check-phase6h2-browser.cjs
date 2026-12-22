// Chromium acceptance on a fresh ephemeral profile and loopback origin.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),withPreview=require("./with-phase6h2-preview.cjs");
const preload=`{const f=globalThis.fetch;globalThis.fetch=function(url,options){return f.call(this,String(url)==='https://raw.githubusercontent.com/oladeeayo/pl-catalogue/main/data/2026-27/players.csv'?'/public-market-fixture.csv':url,options);};}`;
const ready=`typeof careerBootPromise!=="undefined"&&await careerBootPromise&&typeof storeSeason==="function"`;
const id="ca7d420c-fde5-4f82-be32-0000000062a0",candidate="/candidate/career.html?save="+id,baseline="/baseline/career.html?save="+id+"&club=Arsenal";
withPreview(async({root,origin,navigate,evaluate,until,command,delay})=>{
 const out=path.join(root,"browser-results");fs.mkdirSync(out,{recursive:true});const results={cases:[]};const write=()=>fs.writeFileSync(path.join(out,"browser-check.json"),JSON.stringify(results,null,2));const pass=(label,data={})=>{results.cases.push({label,...data});write();console.log(label);};
 const shot=async name=>{const s=await command("Page.captureScreenshot",{format:"png",fromSurface:true,captureBeyondViewport:false});fs.writeFileSync(path.join(out,name+".png"),Buffer.from(s.data,"base64"))};
 const display=async(w,h,mobile)=>command("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile});
 const boot=`(async()=>${ready})()`;
 await navigate(baseline,"typeof storeSeason==='function'&&document.getElementById('managed-club-name')?.innerText==='Arsenal'");
 const state=await evaluate(`(()=>{reconcileSavedLineupForRosterChange();while(!active&&!atEnd)advanceSeason();while(active.minute<20)advanceSeason();if(!storeSeason())throw Error("legacy save failed");const raw=localStorage.getItem(seasonSaveKey);localStorage.setItem("phase6h2-trial:season:"+careerId,raw);localStorage.setItem("phase6h2-trial:shortlist:v1:save:"+careerId,'["browser-target"]');return {minute:active.minute,score:matchScore(active),budget,players:JSON.stringify(snapshot.players.map(p=>[p.id,p.currentClubId])),raw};})()`);
 await navigate(candidate,boot);await evaluate("loadScoutingData()");await until("!careerWriteInFlight");
 const current=await evaluate(`({minute:active.minute,score:matchScore(active),budget,players:JSON.stringify(snapshot.players.map(p=>[p.id,p.currentClubId])),shortlist:shortlist.has("browser-target"),source:localStorage.getItem(seasonSaveKey),production:localStorage.getItem("pl-transfer-simulator:season:"+careerId),raw:(await getCareerRecord(careerId)).raw})`.replace(/^\(/,"(async()=>(").replace(/\)$/,"))()"));
 assert.equal(current.minute,state.minute);assert.equal(current.score,state.score);assert.equal(current.budget,state.budget);assert.equal(current.players,state.players);assert(current.shortlist);assert.equal(current.source,null);assert.equal(current.production,state.raw);
 pass("Live baseline active match migration, exact roster, score, funds and shortlist; production key untouched");
 assert(await evaluate("storeSeason()"));await shot("desktop-calendar");
 const summary=await evaluate(`(async()=>{const x=await getCareerRecord(careerId);return {revision:x.revision,raw:x.raw,shortlist:x.shortlist}})()`);
 // An independent browser tab shares this origin and IndexedDB but has its own runtime and revision.
 const {targetId}=await command("Target.createTarget",{url:"about:blank"});
 const {sessionId:second}=await command("Target.attachToTarget",{targetId,flatten:true});
 const ev2=async expression=>{const r=await command("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true},second);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value;};
 await command("Page.enable",{},second);await command("Page.addScriptToEvaluateOnNewDocument",{source:preload},second);
 await command("Page.navigate",{url:origin+candidate},second);
 for(let i=0;i<600;i++){try{if(await ev2(boot))break;}catch{}if(i===599)throw Error("Second tab boot timed out");await delay(100);}
 const previous=await ev2("lastStoredRevision");assert.equal(previous,summary.revision);
 assert(await evaluate("storeSeason()"));assert.equal(await ev2("storeSeason()"),false);assert(await ev2("blockedSeasonSave"));pass("Native independent-tab revision conflict rejected");
 await command("Target.closeTarget",{targetId});
 // Native transaction failure after a payload write, before index update.
 const abort=await evaluate(`(async()=>{const before=await getCareerRecord(careerId),put=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(value){if(this.name==="careers")throw new DOMException("Injected quota failure","QuotaExceededError");return put.call(this,value);};let saved;try{saved=await storeSeason();}finally{IDBObjectStore.prototype.put=put;}const after=await getCareerRecord(careerId);return {saved,old:before.revision===after.revision&&before.raw===after.raw,alert:!document.getElementById("career-save-alert").hidden,retry:!document.getElementById("career-retry-save").hidden,recovery:!document.getElementById("career-recovery-export").hidden};})()`);
 assert.deepEqual(abort,{saved:false,old:true,alert:true,retry:true,recovery:true});await shot("desktop-save-error");assert(await evaluate("storeSeason()"));pass("Actual IndexedDB transaction abort rolls back payload and index; retry recovers");
 const delayed=await evaluate(`(async()=>{const original=commitCareerRecord;let finish;commitCareerRecord=async(...a)=>{await new Promise(r=>finish=r);return original(...a)};const before=lastStoredRevision,promise=storeSeason(),during=Boolean(careerWriteInFlight),status=seasonSaveStatus.textContent;const duplicate=await storeSeason();finish();const saved=await promise;commitCareerRecord=original;return {during,status,duplicate,saved,advanced:before!==lastStoredRevision};})()`);
 assert.equal(delayed.during,true);assert.equal(delayed.duplicate,false);assert.equal(delayed.saved,true);assert(delayed.advanced);assert(delayed.status.includes("Saving"));pass("Delayed write blocks double save until committed",delayed);
 await evaluate('location.hash="#table/background/segunda-division/2026"');
 await until('worldBrowseState.league==="segunda-division"');
 assert(await evaluate('worldBrowseState.record===null&&document.querySelector("#background-league-data").hidden&&document.querySelector("#world-coverage").textContent==="Not tracked"'));
 pass("Legacy world coverage explicitly marked untracked");
 await display(390,844,true);await shot("mobile-world");
 const width=await evaluate("({viewport:innerWidth,scroll:document.documentElement.scrollWidth})");assert(width.scroll<=width.viewport+1,JSON.stringify(width));pass("Mobile world route geometry",width);
 await evaluate('location.hash="#club-hub"');await until('!document.getElementById("view-club-hub").hidden');await shot("mobile-hub");assert(await evaluate("document.documentElement.scrollWidth<=innerWidth+1"));
 await display(1280,940,false);
 const big=await evaluate(`(async()=>{const base=JSON.parse((await getCareerRecord(careerId)).raw);const padding="x".repeat(12*1024*1024);const raw=JSON.stringify({...base,auditPadding:padding}),meta=careerMetadata(parseSeasonSave(raw));const cases=[];for(let i=1;i<=3;i++){const key=crypto.randomUUID(),t=performance.now(),record=await commitCareerRecord(key,null,raw,[],meta);const done=performance.now();const read=await getCareerRecord(key);if(read.raw!==raw)throw Error("large raw mismatch");cases.push({chars:raw.length,commitMs:done-t,readMs:performance.now()-done,revision:record.revision});}return cases;})()`);
 assert.equal(big.length,3);pass("Three 12 MiB size-probe records on native IndexedDB (synthetic padding, not 14 seasons)",{records:big});
 // My Saves import to a fresh UUID, export action and deletion invalidation.
 await navigate("/candidate/index.html#my-saves","typeof readCareers==='function'&&document.getElementById('saves-dialog').open");
 const imported=await evaluate(`(async()=>{const before=await listCareerRecords(),source=await getCareerRecord(${JSON.stringify(id)});const file=new File([JSON.stringify({format:"save-your-season-career",version:1,save:JSON.parse(source.raw),shortlist:source.shortlist})],"test.json",{type:"application/json"});await importCareerFile(file);const after=await listCareerRecords(),added=after.find(r=>!before.some(x=>x.id===r.id));const restored=await getCareerRecord(added.id);return {id:added.id,revision:added.revision,same:JSON.stringify(JSON.parse(restored.raw))===JSON.stringify(JSON.parse(source.raw)),list:JSON.stringify(restored.shortlist)===JSON.stringify(source.shortlist)};})()`);
 assert(imported.same&&imported.list);await shot("desktop-my-saves");
 const removed=await evaluate(`(async()=>{const rec=await getCareerRecord(${JSON.stringify(imported.id)});await removeCareerRecord(rec.id,rec.revision);let blocked=false;try{await commitCareerRecord(rec.id,rec.revision,rec.raw,rec.shortlist,rec)}catch(e){blocked=e.name==="CareerConflictError"}return blocked&&await getCareerRecord(rec.id)===null})()`);assert(removed);pass("Portable import fresh identity and stale deleted write rejected");
 const freshId="ca7d420c-fde5-4f82-be32-0000000062a1";
 await navigate("/candidate/career.html?save="+freshId+"&club=Arsenal",boot);
 await evaluate("loadScoutingData()");await until("!careerWriteInFlight");
 const expected={"premier-league":380,"la-liga":380,"bundesliga":306,"serie-a":380,"ligue-1":306,"championship":552,"segunda-division":462};
 const actual={};
 for(const [league,count] of Object.entries(expected)){
  await evaluate("location.hash="+JSON.stringify("#table/background/"+league+"/2026"));
  await until(`!document.querySelector("#view-table").hidden&&worldBrowseState.league===${JSON.stringify(league)}&&worldBrowseState.record!==null&&!document.querySelector("#background-league-data").hidden`);
  const data=await evaluate('({fixtures:worldBrowseState.record.fixtures.length,clubs:worldBrowseState.record.table.length,rows:document.querySelector("#background-standings").children.length,played:worldBrowseState.record.fixtures.filter(f=>f.score).length})');
  assert.equal(data.fixtures,count,league);assert.equal(data.rows,data.clubs,league);assert(data.played>0,league);
  await evaluate('document.querySelector("#world-fixture-status").value="all";document.querySelector("#world-fixture-status").dispatchEvent(new Event("change"))');
  assert.equal(await evaluate('document.querySelector("#world-fixture-count").textContent'),count+" matches",league);
  actual[league]=data;
 }
 pass("Fresh career: seven populated league routes and all 2,766 fixture rows accessible",actual);
 await display(390,844,true);await shot("mobile-world-populated");
 assert(await evaluate("document.documentElement.scrollWidth<=innerWidth+1"));
 pass("Populated mobile league width check");
 const locked=await evaluate(`(async()=>{const before=lastStoredRevision;preparingSeasonRollover=true;try{return {rejected:!await storeSeason(),same:before===lastStoredRevision}}finally{preparingSeasonRollover=false}})()`);
 assert(locked.rejected&&locked.same);pass("Background save cannot enter the transition writer boundary");
 // Real native runtime through the end of a fresh career. Use manual
 // transfer mode to isolate sporting/calendar flow; the local full-season
 // audits exercise the realistic shared CPU market.
 await display(1280,940,false);
 await evaluate('location.hash="#calendar"');await until('!document.querySelector("#view-calendar").hidden');
 const terminal=await evaluate(`(()=>{let seed=43115;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   transferMarketState.mode="manual";transferMarketState.pause=false;reconcileSavedLineupForRosterChange();
   renderCalendar=()=>{};renderStandings=(sorted=rankedStandings())=>sorted.findIndex(c=>c.club===managedClub)+1;renderFitnessCalendar=()=>{};renderSimulationControls=()=>{};showFixture=()=>{};updateLiveFixture=()=>{};selectFixture=f=>{selectedFixture=f};addReportToView=()=>{};renderManagedDealSummaries=()=>{previousSummaryWindow=displayedDealWindow()};
   simulationRunPurpose="continuous";let steps=0;
   while(!atEnd){if(active){const row=isCupCompetition(active.fixture.competition)?allCupState(seasonOpening,active.fixture.competition).fixtures.find(r=>r[4]===active.fixture.id):null;while(active.minute+1<matchLength(active))advanceFixtureMatch(active,row);}
     advanceSeason();if(++steps>60000)throw Error("Native season did not finish");
   }
   return {date:iso(simulationDate),primary:careerLeagueId,destination:completedMovementPlan().primary,total:[...standings.values()].reduce((n,x)=>n+x.played,0)/2+careerWorld.current.reduce((n,r)=>n+r.ledger.scores.filter(Boolean).length,0),cups:Object.values(seasonOpening.cups).every(c=>c.winner&&Object.keys(c.matches).length===c.fixtures.length)};
 })()`);
 assert.equal(terminal.total,2766);assert(terminal.cups);pass("Native accelerated full sporting season settled before auto rollover",terminal);
 await until('(async()=>typeof careerBootPromise!=="undefined"&&await careerBootPromise&&seasonYear===2027&&!careerWriteInFlight)()');
 const july=await evaluate('({year:seasonYear,date:iso(simulationDate),start:seasonOpening.startDate,league:careerLeagueId,first:seasonFixtures[0][0],window:marketWindowKey(),history:careerWorld.history.length,archive:previousSeasonArchive.year,calendar:scheduleView,clubs:careerWorldMembership.size,fixtures:seasonFixtures.length+careerWorld.current.reduce((n,r)=>n+r.ledger.days.length,0),button:!document.querySelector("#calendar-summer-advance").hidden})');
 assert.equal(july.league,terminal.destination);assert.equal(july.start,"2027-07-01");assert(july.date>=july.start&&july.date>=terminal.date&&july.first>="2027-08-01");assert.equal(july.window,"2026:summer");assert.equal(july.archive,2026);assert.equal(july.history,6);assert.equal(july.clubs,142);assert.equal(july.fixtures,2766);assert.equal(july.calendar,"grid");assert(july.button);await shot("desktop-july-opening");pass("Native atomic auto-July transition and reload",july);
 const before=await evaluate("iso(simulationDate)"),target=await evaluate("marketDatePlus(iso(simulationDate),3)");
 await evaluate('document.querySelector("#calendar-summer-advance").click()');
 await until(`iso(simulationDate)===${JSON.stringify(target)}&&!summerAdvancing&&!careerWriteInFlight`);
 const savedDate=await evaluate('(async()=>JSON.parse((await getCareerRecord(careerId)).raw).clock.date)()');assert.equal(savedDate,target);await shot("desktop-july-advanced");
 await display(390,844,true);await shot("mobile-july-advanced");assert(await evaluate("document.documentElement.scrollWidth<=innerWidth+1"));pass("Native summer advance click persists three days, desktop and mobile",{before,target,savedDate});
  results.complete=true;write();
},{preload}).catch(error=>{console.error(error);process.exitCode=1;});
