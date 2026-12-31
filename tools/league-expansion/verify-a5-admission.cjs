'use strict';
// Rehearse the owner-chosen "labeled-estimate" admission standard with the real
// inactive A5 candidate rows. Approvals exist only in this temporary VM copy.
// Usage: node verify-a5-admission.cjs [--season]
const path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {root,policy,draft,base,rehearsal,checkout}=require('./a5-rehearsal.cjs');
const {makeContext}=require(path.join(root,'verify-career-runtime.cjs'));
// Default stays strict, and unknown standards are refused.
const strict=rehearsal();
assert.equal(policy.prepareRelease(base,strict).admissionStandard,'verified-only');
assert.equal(Object.values(strict.externalPatch.clubs).flat().filter(r=>r.recruit).length,0);
assert.throws(()=>policy.prepareRelease(base,{...rehearsal('labeled-estimate'),admissionStandard:'anything'}),/unknown admission standard/);
assert.throws(()=>policy.prepareRelease(base,{...draft,admissionStandard:'labeled-estimate'}),/inactive or unapproved release/);
const manifest=rehearsal('labeled-estimate'),rows=Object.values(manifest.externalPatch.clubs).flat();
const blocked=rows.filter(r=>!r.recruit);
assert.equal(rows.length,1599);assert.equal(rows.filter(r=>r.expansion.loanRestricted).length,83);
assert(blocked.every(r=>r.expansion.loanRestricted||r.expansion.rightsClub&&r.expansion.rightsClub!==r.club));
assert(rows.filter(r=>r.expansion.loanRestricted).every(r=>!r.recruit));
const loan=structuredClone(manifest);Object.values(loan.externalPatch.clubs).flat().find(r=>r.expansion.loanRestricted).recruit=true;
assert.throws(()=>policy.prepareRelease(base,loan),/unverified sale rights/);
const tmp=checkout(manifest);
(async()=>{
const {run,c}=makeContext('Arsenal',true,null,tmp,'2026-12-30T18:00:00Z');
const json=x=>JSON.parse(run('JSON.stringify('+x+')'));
run('initializeManagedSquad();initializeBudgets();');
const before=run('simulationDate.getTime()');
run("simulationDate.setTime(Date.parse('2027-01-15T12:00:00Z'));");
assert.equal(run('activeTransferWindow()'),'january');
const market=json(`marketPlayers.filter(p=>p.expansionProfileVersion).map(p=>({key:p.expansionKey,league:p.league,reason:marketTransferAvailability(p).reason}))`);
const open=market.filter(p=>!p.reason),byLeague={},reasons={};
for(const p of open)byLeague[p.league]=(byLeague[p.league]??0)+1;
for(const p of market)if(p.reason)reasons[p.reason]=(reasons[p.reason]??0)+1;
console.log('Available in January:',open.length,byLeague,'| not available in market list:',reasons);
assert.equal(open.length,rows.length-blocked.length);
assert(['Liga Portugal','Eredivisie','MLS'].every(l=>byLeague[l]>0));
// Every player admitted without a contract date shows it as unknown.
assert.equal(run('marketPlayers.filter(p=>p.expansionProfileVersion&&sourcePlayerContractEnd(p)).length'),0);
const mls=json(`(()=>{const p=marketPlayers.find(p=>p.league==='MLS'),s=currentMarketClub(p);return {sale:expansionRouteAllowed(p,s,managedClub,'sale'),loan:expansionRouteAllowed(p,s,managedClub,'loan'),buyMls:expansionRouteAllowed(managedPlayers()[0],managedClub,s,'sale'),wallet:remainingRecruitBudget(s),wage:recruitmentContext(s).wageCap}})()`);
// Transfer pathways: MLS clubs may buy, from a squad-based game allowance.
assert.equal(mls.sale,true);assert.equal(mls.loan,false);assert.equal(mls.buyMls,true);
assert(mls.wallet>0&&mls.wallet<=30&&mls.wage>0,'MLS game allowance');
assert.equal(run('worldActiveLeagues.length'),7);
run(`simulationDate.setTime(${before})`);
if(process.argv.includes('--season')){
 run('queueMatchday(iso(simulationDate));');
 run(`simulationScope='continuous';matchSpeed.value='fast';transferMarketState.mode='realistic';transferMarketState.pause=false;simulationRunPurpose='target';simulationTarget={kind:"end",boundary:true};running=true;flushMatchSave=()=>Promise.resolve(false);
renderCalendar=()=>{};renderMatchdays=()=>{};showFixture=()=>{};updateLiveFixture=()=>{};selectFixture=f=>{selectedFixture=f};
renderStandings=(sorted=rankedStandings())=>sorted.findIndex(x=>x.club===managedClub)+1;addReportToView=()=>{};
renderFitnessCalendar=()=>{};renderFitnessSettings=()=>{};renderMatchManagement=()=>{};renderSimulationControls=()=>{};
renderMarketClubFilter=()=>{};renderMarket=()=>{};renderShortlist=()=>{};renderValuationReview=()=>{};renderSummerCalendarControls=()=>{};renderMarketOfferNotice=()=>{};
showDate=()=>{month=new Date(Date.UTC(simulationDate.getUTCFullYear(),simulationDate.getUTCMonth(),1));};`);
 let steps=0;while(!run('atEnd')){/* The season-end step can pass the harness's 30s limit in Node. */const t=Date.now();steps+=vm.runInContext('(()=>{let n=0;while(!atEnd&&n<12){tick();n++}return n})()',c);if(Date.now()-t>15000)console.log('Slow step',run('iso(simulationDate)'),Math.round((Date.now()-t)/1000)+'s');assert(steps<30000);}
 const s=json(`(()=>{const exp=new Set(careerMarketLeagueCatalog.clubs()),mlsClubs=new Set(careerMarketLeagueCatalog.clubsFor('mls'));const m=transferMarketState.cpuMoves;
  return {date:iso(simulationDate),moves:m.length,fromNew:m.filter(x=>exp.has(marketCanonicalClub(x.from))).length,toNew:m.filter(x=>exp.has(marketCanonicalClub(x.to))).length,toMls:m.filter(x=>mlsClubs.has(marketCanonicalClub(x.to))).length,fromMls:m.filter(x=>mlsClubs.has(marketCanonicalClub(x.from))).length,
  examples:m.filter(x=>exp.has(marketCanonicalClub(x.from))||exp.has(marketCanonicalClub(x.to))).slice(0,8).map(x=>x.name+': '+x.from+' > '+x.to+' £'+x.fee+'m')}})()`);
 console.log('Rest of season:',s);assert(s.toMls>0,'MLS imports happen over a season');
 run('advanceGenerationSummer()');
 const g=json(`(()=>{const mlsClubs=careerMarketLeagueCatalog.clubsFor('mls'),sizes=careerMarketLeagueCatalog.clubs().map(c=>marketCpuRoster(c).length);
  const messi=marketPlayers.find(p=>p.name==='Lionel Messi');
  const youth=mlsClubs.flatMap(c=>marketCpuRoster(c).filter(p=>p.fictional).map(p=>[p,c]));
  return {minSquad:Math.min(...sizes),maxSquad:Math.max(...sizes),mlsYouth:youth.length,messiRetired:generationRetired(messi,'Inter Miami CF'),youthRoute:youth.length?expansionRouteStatus(youth[0][0],youth[0][1],managedClub,'sale'):null}})()`);
 console.log('First summer:',g);
 assert(g.minSquad>=11);assert.equal(g.messiRetired,true);assert(g.mlsYouth>0);assert.equal(g.youthRoute.allowed,true);
}
console.log('PASS A5 admission: strict default unchanged; '+open.length+' of 1,599 candidates signable under labeled-estimate, '+blocked.length+' blocked by loan/ownership; MLS sells and buys but cannot loan; candidate still inactive.');
})().catch(e=>{console.error(e);process.exitCode=1;});
