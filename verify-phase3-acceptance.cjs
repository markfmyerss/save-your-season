const assert=require('node:assert/strict');
const {make}=require('./verify-career-runtime.cjs');
const plain=x=>JSON.parse(JSON.stringify(x));
(async()=>{
const {run:r,c}=make('Arsenal',null,12345,'2026-12-29T18:00:00Z');
r('initializeManagedSquad();initializeBudgets();queueMatchday(iso(simulationDate));');
r(`renderCalendar=()=>{};renderMatchdays=()=>{};showFixture=()=>{};updateLiveFixture=()=>{};selectFixture=f=>{selectedFixture=f};
renderStandings=(sorted=rankedStandings())=>sorted.findIndex(x=>x.club===managedClub)+1;addReportToView=()=>{};
renderFitnessCalendar=()=>{};renderFitnessSettings=()=>{};renderMatchManagement=()=>{};renderMatchBriefing=()=>{};
renderMarketClubFilter=()=>{};renderMarket=()=>{};renderShortlist=()=>{};renderValuationReview=()=>{};renderSummerCalendarControls=()=>{};renderMarketOfferNotice=()=>{};
showDate=()=>{trainingUpdate();boardUpdate();month=new Date(Date.UTC(simulationDate.getUTCFullYear(),simulationDate.getUTCMonth(),1));newsUpdate();};`);
async function flush(){await r('matchSavePromise??careerWriteInFlight??Promise.resolve(true)')}
async function untilStop(){let n=0;while(r('running')){r('tick()');await flush();if(++n>20000)throw Error('simulation did not stop');}await flush();return n;}
assert(await r('storeSeason()'));
r('chooseSimulationTarget("date");simTargetDate.value=iso(simulationDate);simTargetDate.listeners.change[0]();');
assert(r('advance.disabled'));r('startSimulation()');assert(!r('running'));
r('chooseSimulationTarget("date");simTargetDate.value=iso(new Date(+simulationDate+86400000));simTargetDate.listeners.change[0]()');
const date=r('simulationTarget.date');r('startSimulation()');await untilStop();
assert.equal(r('iso(simulationDate)'),date);assert(!r('active'));assert(!r('simulationTarget'));assert.equal(r('parseSeasonSave(savedRaw).clock.date'),date);
console.log('PASS real target-date run, invalid-date guard, exact stop and persisted clock',date);
r('chooseSimulationTarget("window")');const winter=r('simulationTarget.date');assert(winter);r('startSimulation()');await flush();if(r('running')){r('pause()');await flush();assert.equal(r('simulationTarget.date'),winter);r('startSimulation()');}await untilStop();
assert.equal(r('iso(simulationDate)'),winter);assert(!r('active'));assert.equal(r('activeTransferWindow()'),'january');
console.log('PASS real next-window run, pause/resume, winter opening',winter);
// Simulate the entire winter window with the real engine. To avoid repeatedly
// serializing large archives in this VM, batch interim writes and flush once
// at the final destination; the short date/window runs above test normal writes.
r('globalThis.originalFlush=flushMatchSave;flushMatchSave=()=>Promise.resolve(false);chooseSimulationTarget("deadline")');
const deadline=r('simulationTarget.date');assert(deadline);r('startSimulation()');await untilStop();
assert.equal(r('iso(simulationDate)'),deadline);assert(!r('active'));assert(!r('simulationTarget'));
r('flushMatchSave=originalFlush');assert(await r('flushMatchSave()'));assert.equal(r('parseSeasonSave(savedRaw).clock.date'),deadline);
console.log('PASS real deadline-day stop and saved clock',deadline);
await r('loadScoutingData()');
const roster=plain(r('managedPlayers()'));
const original=JSON.stringify(r('savedTeamSheet'));
const click=id=>r('p3El('+JSON.stringify(id)+').listeners.click[0]()');
const set=(id,value)=>{c.testValue=value;r('p3El('+JSON.stringify(id)+').value=testValue')};
set('p3-preset-name','');await click('p3-preset-save');assert.equal(r('tacticalPresets.length'),0);
set('p3-preset-name','Starting XI');await click('p3-preset-save');assert.equal(r('tacticalPresets.length'),1);assert.equal(JSON.stringify(r('savedTeamSheet')),original);
c.confirm=()=>false;set('p3-preset-name','STARTING XI');await click('p3-preset-save');assert.equal(r('tacticalPresets[0].name'),'Starting XI');
c.confirm=()=>true;await click('p3-preset-save');assert.equal(r('tacticalPresets.length'),1);assert.equal(r('tacticalPresets[0].name'),'STARTING XI');
for(let i=1;i<=7;i++){set('p3-preset-name','Preset '+i);await click('p3-preset-save');}
assert.equal(r('tacticalPresets.length'),8);set('p3-preset-name','Ninth');await click('p3-preset-save');assert.equal(r('tacticalPresets.length'),8);
set('p3-preset-choice','Preset 7');c.confirm=()=>false;await click('p3-preset-delete');assert.equal(r('tacticalPresets.length'),8);
c.confirm=()=>true;await click('p3-preset-delete');assert.equal(r('tacticalPresets.length'),7);
r('globalThis.originalStore=storeSeason;storeSeason=async()=>false');set('p3-preset-name','Failure');await click('p3-preset-save');assert(!r('tacticalPresets.some(p=>p.name==="Failure")'));r('storeSeason=originalStore');
set('p3-preset-choice','STARTING XI');r('manualLineupDraft=true;chosenFormation="5-3-2"');c.confirm=()=>false;await click('p3-preset-apply');assert.equal(r('chosenFormation'),'5-3-2');c.confirm=()=>true;await click('p3-preset-apply');assert(!r('manualLineupDraft'));
const gk=r('tacticalPresets[0].order[10]');c.departed=gk;r('snapshot.players.find(p=>p.id===departed).currentClubId="test-unowned"');assert(!r('availableTeam().has(departed)'));set('p3-preset-choice','STARTING XI');await click('p3-preset-apply');assert(!r('savedTeamSheet.order.includes(departed)'));assert.equal(r('availableTeam().get(savedTeamSheet.order[10]).position'),'GK');
r('snapshot.players.find(p=>p.id===departed).currentClubId=managedClubId;reconcileSavedLineupForRosterChange()');
console.log('PASS preset limit, overwrite, cancel, delete, failed-write rollback, draft handling and departed GK replacement');
const haaland=r('p3SearchEntries("Haaland").find(x=>x.name.includes("Haaland"))');assert(haaland);c.hk=haaland.key;
r('p3ChooseCompare(hk,0);p3ChooseCompare(hk,1)');assert(!r('p3Compare[1]'));r('p3ChooseCompare("own:"+managedPlayers()[0].id,1)');assert(r('p3Compare[1].startsWith("own:")'));assert.equal(r('p3El("p3-compare-rows").children.length'),9);
r('location.hash="#player/"+hk.slice(7);p3El("p3-profile-compare").listeners.click[0]()');assert.equal(c.location.hash,'#compare');
r('shortlist.add(marketKey(p3CompareEntry(hk).player));p3PlannerFormation="4-4-2";renderSquadPlanner()');
assert(r('p3SearchEntries("",true).some(x=>x.key===hk)'));
const before=JSON.stringify(r('savedTeamSheet')),deals=r('negotiatedSignings.size'),beforeWallet=JSON.stringify(r('transferMarketState'));
r('globalThis.eligible=p3El("p3-planner-rows").children.flatMap(c=>c.children).filter(n=>n.attributes?.["aria-label"]&&n.children.some(o=>o.value===hk))');assert(r('eligible.length')>=2);
r('eligible[0].value=hk;eligible[0].listeners.change[0]();');assert(r('p3El("p3-planner-preview").children[0].textContent.includes("1 shortlisted target")'));
r('eligible=p3El("p3-planner-rows").children.flatMap(c=>c.children).filter(n=>n.attributes?.["aria-label"]&&n.children.some(o=>o.value===hk));eligible[1].value=hk;eligible[1].listeners.change[0]()');assert.equal(r('Object.values(p3PlannerTargets).filter(k=>k===hk).length'),1);
assert.equal(JSON.stringify(r('savedTeamSheet')),before);assert.equal(r('negotiatedSignings.size'),deals);assert.equal(JSON.stringify(r('transferMarketState')),beforeWallet);
r('shortlist.delete(marketKey(p3CompareEntry(hk).player));renderSquadPlanner()');assert(r('p3El("p3-planner-preview").children[0].textContent.includes("0 shortlisted targets")'));
console.log('PASS comparison duplicate prevention, linked profiles, shortlist search, planner preview and read-only isolation');
r('globalThis.hplayer=p3CompareEntry(hk).player;transferMarketState.cpuMoves.push({name:hplayer.name,player:hplayer,transfermarktId:hplayer.transfermarktId,from:hplayer.club,to:"Real Madrid",key:marketPlayerKey(hplayer,hplayer.club),windowKey:marketWindowKey()})');
assert.equal(r('currentMarketClub(hplayer)'),'Real Madrid');
const found=r('p3SearchEntries("Haaland Real Madrid").some(x=>x.key===hk)');
const stale=r('p3SearchEntries("Haaland Manchester City").some(x=>x.key===hk)');
console.log('CURRENT CLUB SEARCH', {found,stale});
for(const name of ['Arsenal','Real Madrid','FC Bayern Munich','Inter Milan','Paris Saint-Germain','Wrexham','Real Valladolid']){
 const {run:t}=make(name);t('initializeManagedSquad();initializeBudgets();');
 assert.equal(t('managedClub'),name);
 for(const shape of plain(t('Object.keys(formations)'))){const rows=plain(t('p3PlannerRows('+JSON.stringify(shape)+',managedPlayers()).map(x=>({role:x.role,id:x.starter?.id,pos:x.starter?.position,covers:x.covers.map(p=>p.id),rating:x.rating}))'));assert.equal(rows.length,11);assert(rows.every(x=>x.id&&Number.isFinite(x.rating)));const xi=new Set(rows.map(x=>x.id));assert.equal(xi.size,11);assert(rows.every(x=>x.covers.every(id=>!xi.has(id))));assert.equal(rows.find(x=>x.role==='GK').pos,'GK');}
 console.log('PASS seven formations for',name);
}
assert(found&&!stale,'Comparison search must match current club, not original club');
console.log('P3 acceptance passed');
})().catch(e=>{console.error(e);process.exitCode=1});
