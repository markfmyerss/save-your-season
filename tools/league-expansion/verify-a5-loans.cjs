'use strict';
// Loan return clock for the 83 opening loans of the new cohorts, in the real
// runtime. --seasons also plays to January 2028 through a real save/rollover.
const path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {root,policy,base,rehearsal,checkout}=require('./a5-rehearsal.cjs');
const {makeContext}=require(path.join(root,'verify-career-runtime.cjs'));
const terms=require('./a5-loan-terms-full.json').rows;
assert.equal(terms.length,83);
const manifest=rehearsal('labeled-estimate'),rows=Object.values(manifest.externalPatch.clubs).flat();
const noClock=structuredClone(manifest);delete Object.values(noClock.externalPatch.clubs).flat().find(r=>r.expansion.loanRestricted).expansion.loan.clock;
assert.throws(()=>policy.prepareRelease(base,noClock),/without a reviewed return clock/);
assert.doesNotThrow(()=>policy.prepareRelease(base,rehearsal('verified-only')));
const tmp=checkout(manifest),now='2026-12-30T18:00:00Z';
const make=(club,restored=null)=>{const x=makeContext(club,true,restored,tmp,now);x.json=e=>JSON.parse(x.run('JSON.stringify('+e+')'));return x;};
const state=x=>{x.c.terms=terms;return x.json(`terms.map(t=>{const row=expansionLoanCommitments().find(l=>l.key===t.personKey),p=p2ExternalPlayer(row.row),mine=q=>q.p2ExternalKey===t.personKey;
 const places=[...new Set([...Object.keys(careerRosters),...Object.keys(transferMarketState.externalRosters),...careerMarketLeagueCatalog.clubs()])].filter(c=>marketCpuRoster(c).some(mine));
 const home={...p,club:places[0]??null};
 return {name:t.name,places,copies:places.reduce((n,c)=>n+marketCpuRoster(c).filter(mine).length,0),records:(seasonOpening.loanReturns??[]).filter(r=>r.expansionLoanKey===t.personKey).length,
 loan:places[0]?realWorldLoanInfo(home,places[0]):null,candidate:p2TransferCandidate({...p,p2ExternalMatchOnly:places[0]?marketCpuRoster(places[0]).find(mine).p2ExternalMatchOnly:true}),market:marketPlayers.filter(q=>q.p2ExternalKey===t.personKey).map(q=>[q.club,q.league]),
 sell:places[0]&&places[0]!==managedClub?expansionRouteAllowed(marketCpuRoster(places[0]).find(mine),places[0],managedClub,'sale'):null}})`);};
function check(x,through,label){
 const s=state(x);
 terms.forEach((t,i)=>{const r=s[i],back=t.end<=through;
  assert.equal(r.records,back?1:0,label+' records '+t.name);
  if(!back){assert.deepEqual(r.places,[t.borrower],label+' '+t.name);assert.equal(r.loan.expiry,t.end);assert.equal(r.loan.parent,t.owner);assert.equal(r.loan.estimatedExpiry,t.estimated);assert.equal(r.candidate,false);assert.equal(r.sell,false);}
  else if(t.ownerTracked){assert.deepEqual(r.places,[t.owner],label+' '+t.name);assert.equal(r.copies,1);assert.equal(r.loan,null);assert.equal(r.candidate,true,t.name);assert.equal(r.market.length,1,t.name);assert.notEqual(r.market[0][1],'Other clubs',t.name);if(r.sell!==null)assert.equal(r.sell,true,t.name);}
  else {assert.deepEqual(r.places,[],label+' '+t.name);assert.equal(r.candidate,false);assert.equal(r.market.length,0);}
 });
 const thin=x.json("careerMarketLeagueCatalog.clubs().map(c=>[c,marketCpuRoster(c).length,marketCpuRoster(c).filter(p=>p.position==='GK').length]).filter(r=>r[1]<11||r[2]<1)");
 return thin;
}
(async()=>{
// Every published profile is untouched: no commitments and no settlement.
const live=makeContext('Arsenal',true,null,require("./a5-rehearsal.cjs").inactiveCheckout(),now);
assert.equal(live.run('expansionLoanCommitments().length'),0);assert.equal(live.run("settleExpansionLoans('2039-12-31')"),false);
assert.equal(live.run('(seasonOpening.loanReturns??[]).length'),0);
const x=make('Arsenal');x.run('initializeManagedSquad();initializeBudgets();');
assert.equal(x.run('settleExpansionLoans(expansionLoansThrough())'),false);
const thinBefore=check(x,'2026-12-29','opening');
assert.equal(x.run("settleExpansionLoans('2027-05-30')"),false);
assert.equal(x.run("settleExpansionLoans('2027-05-31')"),true);check(x,'2027-05-31','may');
assert.equal(x.run("settleExpansionLoans('2027-06-29')"),false);
assert.equal(x.run("settleExpansionLoans('2027-06-30')"),true);const thinJune=check(x,'2027-06-30','june');
assert.equal(x.run("settleExpansionLoans('2027-06-30')"),false);check(x,'2027-06-30','june repeat');
assert.equal(x.run("settleExpansionLoans('2027-12-30')"),false);
assert.equal(x.run("settleExpansionLoans('2027-12-31')"),true);const thinDec=check(x,'2027-12-31','december');
assert.deepEqual(x.json("transferDealRows().filter(r=>r.name==='Matt Turner').map(r=>[r.windowKey,r.date,r.from,r.to])"),[['2027:january','2028-01-01','New England Revolution','Olympique Lyon']]);
const small=x.json("careerMarketLeagueCatalog.clubs().map(c=>[c,marketCpuRoster(c).length,...['GK','DEF','MID','FWD'].map(k=>marketCpuRoster(c).filter(p=>p.position===k).length)]).filter(r=>r[1]<20||r[2]<2||r[3]<5||r[4]<5||r[5]<4)");
console.log('Small squads after all returns, before any summer signing (total, GK, DEF, MID, FWD):',small.map(r=>r.join(' ')).join('; '));
const fresh=(a,b)=>a.filter(r=>!b.some(o=>o[0]===r[0]));
console.log('Clubs left without 11 rated players or a keeper by returns:',fresh(thinJune,thinBefore),fresh(thinDec,thinBefore));
// The managed club can be the owner.
const city=make('Manchester City');city.run('initializeManagedSquad();initializeBudgets();');
const size=city.run('managedPlayers().length');city.run("settleExpansionLoans('2027-06-30')");
assert.equal(city.run('managedPlayers().length'),size+1);assert.equal(city.run("managedPlayers().filter(p=>p.name==='Claudio Echeverri').length"),1);
assert.equal(city.run("realWorldLoanInfo(managedPlayers().find(p=>p.name==='Claudio Echeverri'),managedClub)"),null);
if(process.argv.includes('--seasons')){
 const quiet=`simulationScope='continuous';matchSpeed.value='fast';transferMarketState.mode='realistic';transferMarketState.pause=false;simulationRunPurpose='continuous';
renderCalendar=()=>{};renderMatchdays=()=>{};showFixture=()=>{};updateLiveFixture=()=>{};selectFixture=f=>{selectedFixture=f};
renderStandings=(sorted=rankedStandings())=>sorted.findIndex(x=>x.club===managedClub)+1;addReportToView=()=>{};scheduleAutomaticRollover=()=>{};
renderFitnessCalendar=()=>{};renderFitnessSettings=()=>{};renderMatchManagement=()=>{};renderSimulationControls=()=>{};
renderMarketClubFilter=()=>{};renderMarket=()=>{};renderShortlist=()=>{};renderValuationReview=()=>{};renderSummerCalendarControls=()=>{};renderMarketOfferNotice=()=>{};
showDate=()=>{month=new Date(Date.UTC(simulationDate.getUTCFullYear(),simulationDate.getUTCMonth(),1));};
commitCareerRecord=async(id,revision,raw)=>{globalThis.savedRaw=raw;globalThis.n=(globalThis.n??0)+1;return {revision:"vm-"+globalThis.n,raw}};`;
 const setup=y=>{y.c.confirm=()=>true;y.c.location.reload=()=>{y.c.reloaded=true;};y.run(quiet);};
 const play=(y,stop)=>{let n=0;while(!y.run(stop)){/* The summer step alone exceeds the harness's 30s limit, in published careers too. */const t=Date.now();vm.runInContext('(()=>{let n=0;while(n<6&&!('+stop+')){advanceSeason();n++}})()',y.c);if(Date.now()-t>15000)console.log('Slow step',y.run('iso(simulationDate)'),Math.round((Date.now()-t)/1000)+'s');assert(++n<20000,'overran at '+y.run('iso(simulationDate)'));}};
 const y=make('Arsenal');y.run('initializeManagedSquad();initializeBudgets();queueMatchday(iso(simulationDate));');setup(y);
 play(y,'atEnd');
 const count=z=>z.json("(seasonOpening.loanReturns??[]).filter(r=>r.expansionLoanKey).map(r=>r.name)");
 assert.equal(count(y).length,81);console.log('Season end',y.run('iso(simulationDate)'),'returned',count(y).length);
 assert(await y.run('finishSummerWindow()'));assert(y.c.reloaded);
 const saved=JSON.parse(y.run('JSON.stringify(parseSeasonSave(savedRaw))'));
 const z=make('Arsenal',saved);z.run('restoreSeasonTransfers(restoredSeason);normalizeWorldRosterOwnership();reconcileSavedLineupForRosterChange();initializeBudgets();');setup(z);
 assert.equal(z.run('seasonYear'),2027);assert.equal(count(z).length,81);
 const where=()=>z.json("['Matt Turner','Santiago Moreno'].map(n=>{const l=expansionLoanCommitments().find(l=>l.name===n);return [n,marketCpuRoster(l.borrower).some(p=>p.p2ExternalKey===l.key),l.tracked&&marketCpuRoster(l.parent).some(p=>p.p2ExternalKey===l.key)]})");
 assert.deepEqual(where(),[['Matt Turner',true,false],['Santiago Moreno',true,false]]);
 z.run('queueMatchday(iso(simulationDate));');
 play(z,"iso(simulationDate)>='2027-12-31'");assert.equal(z.run('iso(simulationDate)'),'2027-12-31');assert.equal(count(z).length,81);
 play(z,"iso(simulationDate)>='2028-01-02'");assert.equal(count(z).length,83);assert.equal(new Set(count(z)).size,83);
 assert.equal(where()[0][1],false);assert.equal(where()[1][1],false);
 assert(await z.run('storeSeason()'));const again=JSON.parse(z.run('JSON.stringify(parseSeasonSave(savedRaw))'));
 const w=make('Arsenal',again);w.run('restoreSeasonTransfers(restoredSeason);normalizeWorldRosterOwnership();');
 assert.equal(count(w).length,83);assert.equal(w.run('settleExpansionLoans(expansionLoansThrough())'),false);
 console.log('January 2028: all 83 returned once and the reload adds none.',where(),'New England keepers:',w.run("marketCpuRoster('New England Revolution').filter(p=>p.position==='GK').length"));
}
console.log("PASS A5 loans: 1 returns for 31 May 2027, 80 for 30 June and 2 for 31 December; "+terms.filter(t=>t.ownerTracked).length+" rejoin modelled owners and can be sold, "+terms.filter(t=>!t.ownerTracked).length+" leave without an invented squad; published careers unchanged.");
})().catch(e=>{console.error(e);process.exitCode=1;});
