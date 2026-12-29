// Real match and world season engine; only presentation and durable storage are stubbed.
const assert=require("node:assert/strict");
const {make}=require("./verify-phase34.cjs");
(async()=>{
const {run,c}=make("Arsenal");
const r=run,clone=x=>JSON.parse(JSON.stringify(x));
r('initializeManagedSquad();initializeBudgets();queueMatchday(iso(simulationDate));');
r(`tacticalPresets=[{name:"First XI",formation:savedTeamSheet.formation,order:reconciledOrder(savedTeamSheet.order,savedTeamSheet.formation,availableTeam()),tactics:normalizeTactics({press:"High press"})}];
simulationScope='continuous';matchSpeed.value='fast';transferMarketState.mode='manual';transferMarketState.pause=false;simulationRunPurpose='continuous';
renderCalendar=()=>{};renderMatchdays=()=>{};showFixture=()=>{};updateLiveFixture=()=>{};selectFixture=f=>{selectedFixture=f};
renderStandings=(sorted=rankedStandings())=>sorted.findIndex(x=>x.club===managedClub)+1;addReportToView=()=>{};
renderFitnessCalendar=()=>{};renderFitnessSettings=()=>{};renderMatchManagement=()=>{};renderSimulationControls=()=>{};
renderMarketClubFilter=()=>{};renderMarket=()=>{};renderShortlist=()=>{};renderValuationReview=()=>{};renderSummerCalendarControls=()=>{};renderMarketOfferNotice=()=>{};
showDate=()=>{trainingUpdate();boardUpdate();month=new Date(Date.UTC(simulationDate.getUTCFullYear(),simulationDate.getUTCMonth(),1));newsUpdate();};`);
assert(await r('storeSeason()'));
let month="",steps=0;
while(!r('atEnd')){
 const v=clone(r(`(()=>{let n=0;while(!atEnd&&n<160){if(nextManagedFixture&&!managedSquadReady())throw Error("Not enough squad");advanceSeason();n++}return {n,date:iso(simulationDate),reports:reports.size}})()`));
 steps+=v.n;if(month!==v.date.slice(0,7)){month=v.date.slice(0,7);console.log("PROGRESS",v);}
 if(steps>30000)throw Error("Overshot");
}
const stats=clone(r('p4AwardSelection(p4ReportStats(p4Reports(seasonYear),p4Metadata(seasonYear)),seasonYear)'));
assert(stats.leagueCoverage);assert(stats.xi.flatMap(x=>x.players).length===11);assert(stats.club);assert(stats.league);console.log("SEASON AWARDS",stats.club.name,stats.league.name,stats.xi.flatMap(x=>x.players.map(p=>[p.name,p.club,p.rating.toFixed(2)])));
const completed=clone(r('({year:seasonYear,allPlayed:[...standings.values()].every(x=>x.played===2*(standings.size-1)),backgroundFinished:!worldPending(careerWorld.current),reports:reports.size})'));
assert(completed.allPlayed&&completed.backgroundFinished);console.log("COMPLETE",completed);
const rolled=await r('automaticRolloverTask??finishSummerWindow()');
assert(rolled&&c.reloaded);const saved=clone(r('parseSeasonSave(savedRaw)'));assert(saved.opening.year===2027);assert.equal(saved.tacticalPresets[0].name,"First XI");
assert(saved.archive.matches.every(m=>m[6]?.ratings?.length===2));
assert(saved.archive.squad.some(p=>p.birthDate&&p.position));
if(process.env.P4_QA_OUTPUT)require("node:fs").writeFileSync(process.env.P4_QA_OUTPUT,r('savedRaw'));
const next=make("Arsenal",saved);next.run("restoreSeasonTransfers(restoredSeason);normalizeWorldRosterOwnership();reconcileSavedLineupForRosterChange();initializeBudgets()");
assert.equal(next.run('tacticalPresets[0].tactics.press'),"High press");
const awards=clone(next.run('p4AwardSelection(p4ReportStats(p4Reports(2026),p4Metadata(2026)),2026)'));assert.equal(awards.club.name,stats.club.name);assert.equal(awards.league.name,stats.league.name);assert.equal(awards.xi.flatMap(g=>g.players).length,11);
const historic=clone(next.run('p4RecordFrame()'));assert.equal(historic.seasons.length,2);assert(historic.totals.some(p=>p.goals>0));
const pastNews=clone(next.run('p4NewsFrame(2026)'));assert(pastNews.some(n=>n.kind==="Honours"));assert(pastNews.some(n=>n.kind==="Movement"));assert(pastNews.every(n=>n.date<="2027-06-30"));
console.log("PASS archived awards, records, trophy/news evidence, and rollover");
console.log("ROLLOVER / PRESET / ARCHIVED AWARDS PASSED",saved.opening.year,"save bytes",r('savedRaw.length'));
})().catch(e=>{console.error(e);process.exitCode=1})
