// Real match and world season engine; only presentation and durable storage are stubbed.
const assert=require("node:assert/strict");
const {make}=require("./verify-career-runtime.cjs");
(async()=>{
const {run,c}=make("Arsenal");
const r=run,clone=x=>JSON.parse(JSON.stringify(x));
r('initializeManagedSquad();initializeBudgets();queueMatchday(iso(simulationDate));');
r(`tacticalPresets=[{name:"First XI",formation:savedTeamSheet.formation,order:reconciledOrder(savedTeamSheet.order,savedTeamSheet.formation,availableTeam()),tactics:normalizeTactics({press:"High press"})}];
simulationScope='continuous';matchSpeed.value='fast';transferMarketState.mode='manual';transferMarketState.pause=false;simulationRunPurpose='target';simulationTarget={kind:"end",boundary:true};running=true;flushMatchSave=()=>Promise.resolve(false);
renderCalendar=()=>{};renderMatchdays=()=>{};showFixture=()=>{};updateLiveFixture=()=>{};selectFixture=f=>{selectedFixture=f};
renderStandings=(sorted=rankedStandings())=>sorted.findIndex(x=>x.club===managedClub)+1;addReportToView=()=>{};
renderFitnessCalendar=()=>{};renderFitnessSettings=()=>{};renderMatchManagement=()=>{};renderSimulationControls=()=>{};
renderMarketClubFilter=()=>{};renderMarket=()=>{};renderShortlist=()=>{};renderValuationReview=()=>{};renderSummerCalendarControls=()=>{};renderMarketOfferNotice=()=>{};
showDate=()=>{trainingUpdate();boardUpdate();month=new Date(Date.UTC(simulationDate.getUTCFullYear(),simulationDate.getUTCMonth(),1));newsUpdate();};`);
assert(await r('storeSeason()'));
let month="",steps=0;
while(!r('atEnd')){
 const v=clone(r(`(()=>{let n=0;while(!atEnd&&n<160){if(nextManagedFixture&&!managedSquadReady())throw Error("Not enough squad");tick();n++}return {n,date:iso(simulationDate),reports:reports.size}})()`));
 steps+=v.n;if(month!==v.date.slice(0,7)){month=v.date.slice(0,7);console.log("PROGRESS",v);}
 if(steps>30000)throw Error("Overshot");
}
const completed=clone(r('({year:seasonYear,allPlayed:[...standings.values()].every(x=>x.played===2*(standings.size-1)),backgroundFinished:!worldPending(careerWorld.current),reports:reports.size})'));
assert(completed.allPlayed&&completed.backgroundFinished);assert(!r("running")&&!r("simulationTarget"));console.log("COMPLETE",completed);
const rolled=await r('automaticRolloverTask??finishSummerWindow()');
assert(rolled&&c.reloaded);const saved=clone(r('parseSeasonSave(savedRaw)'));assert(saved.opening.year===2027);assert.equal(saved.tacticalPresets[0].name,"First XI");

const next=make("Arsenal",saved);next.run("restoreSeasonTransfers(restoredSeason);normalizeWorldRosterOwnership();reconcileSavedLineupForRosterChange();initializeBudgets()");
assert.equal(next.run('tacticalPresets[0].tactics.press'),"High press");
console.log("P3 END TARGET / ROLLOVER / PRESET",saved.opening.year,"save bytes",r("savedRaw.length"));
})().catch(e=>{console.error(e);process.exitCode=1})
