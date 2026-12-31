'use strict';
// Confirmed January moves between playable and recruitment-only clubs in the
// actual release. Invented moves of real players, temporary copy only.
// --season also plays to the next season through a real save and rollover.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),{makeContext}=require(path.join(root,'verify-career-runtime.cjs'));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sys-january-routes-'));process.on('exit',()=>fs.rmSync(dir,{recursive:true,force:true}));
for(const n of fs.readdirSync(root))if(!['.git','live-squad-data.js'].includes(n))fs.symlinkSync(path.join(root,n),path.join(dir,n));
const write=events=>fs.writeFileSync(path.join(dir,'live-squad-data.js'),'const liveSquadData='+JSON.stringify({schema:1,events})+';');
const make=(club,restored=null,now='2027-01-20T18:00:00Z')=>{const x=makeContext(club,true,restored,dir,now);x.json=e=>JSON.parse(x.run('JSON.stringify('+e+')'));return x;};
write([]);const base=make('Liverpool');
const rows=base.json('Object.values(p2OpeningProfile.externalData.clubs).flat().filter(e=>e.kind==="expansion").map(e=>({key:e.key,name:e.name,club:e.club,position:e.position,overall:e.overall,valueEur:e.valueEur,held:e.expansion.loanRestricted,owner:e.expansion.loan?.clock?.owner,tracked:e.expansion.loan?.clock?.ownerTracked}))');
const primary=base.json('p2OpeningData.clubs'),outfield=(c,i)=>primary[c].filter(p=>p[2]!=='GK'&&p[3]&&Number.isInteger(p[6]))[i];
const free=(c,i=0)=>rows.filter(r=>r.club===c&&!r.held&&r.position!=='GK')[i],heldTo=o=>rows.find(r=>r.held&&r.owner===o);
const ev=(name,key,from,to,kind,more={})=>({id:'test:'+name,key,from,to,kind,effective:'2027-01-05',source:'https://example.test/x',feeEur:kind==='permanent'?4e6:null,...(kind==='loan'?{parent:from}:{}),...more});
const wolves=heldTo('Wolverhampton Wanderers'),feyenoord=heldTo('Feyenoord Rotterdam'),chelsea=heldTo('Chelsea');assert(wolves&&feyenoord&&chelsea);
const A=outfield('Arsenal',0),B=outfield('Arsenal',1),porto=free('FC Porto'),mls=free('LAFC'),mls2=free('Columbus Crew'),psv=free('PSV Eindhoven'),gone=free('Heerenveen')??free('sc Heerenveen');
const cases=[
 ['playable to Dutch club on loan',ev('a',A[0],'Arsenal','Ajax Amsterdam','loan'),'Arsenal'],
 ['playable to MLS',ev('b',B[0],'Arsenal','LAFC','permanent')],
 ['Portuguese club to playable on loan',ev('c',porto.key,'FC Porto','Everton','loan'),'FC Porto'],
 ['MLS to playable on loan',ev('d',mls2.key,'Columbus Crew','Aston Villa','loan'),'Columbus Crew'],
 ['MLS to playable',ev('e',mls.key,'LAFC','Liverpool','permanent')],
 ['Dutch club to playable',ev('f',psv.key,'PSV Eindhoven','Brighton & Hove Albion','permanent')],
 ['recall to a playable owner',ev('g',wolves.key,wolves.club,'Wolverhampton Wanderers','recall',{confirmedParent:'Wolverhampton Wanderers'})],
 ['recall to a Dutch owner',ev('h',feyenoord.key,feyenoord.club,'Feyenoord Rotterdam','recall',{confirmedParent:'Feyenoord Rotterdam'})]];
const all=cases.map(c=>c[1]),again=ev('i',chelsea.key,chelsea.club,'Chelsea','recall',{confirmedParent:'Chelsea'}),onward=ev('j',chelsea.key,'Chelsea','PSV Eindhoven','loan',{effective:'2027-01-08'});
all.push(again,onward);cases.push(['recalled, then loaned out again',onward,'Chelsea']);all.sort((a,b)=>a.effective.localeCompare(b.effective)||a.id.localeCompare(b.id));
const where=(x,key)=>x.json(`(()=>{const k=${JSON.stringify(key)},mine=p=>p.p2OpeningKey===k||p.p2ExternalKey===k;
 const clubs=[...new Set([...Object.keys(p2OpeningData.clubs),...Object.values(p2OpeningProfile.additionalMarketClubs).flat()])];
 const at=clubs.flatMap(c=>(marketCpuRoster(c)??[]).filter(mine).map(p=>[c,p])),[club,p]=at[0]??[];
 return {clubs:at.map(r=>r[0]),overall:p&&p2InitialOverall(p),loan:p?realWorldLoanInfo({...p,club},club):null,sell:p&&expansionRouteAllowed(p,club,club==="Barcelona"?"Real Madrid":"Barcelona","sale"),candidate:p&&p2TransferCandidate(p),market:marketPlayers.filter(mine).map(q=>[currentMarketClub(q),q.league])}})()`);
const rating=key=>rows.find(r=>r.key===key)?.overall??base.run('p2KeyIndex.get('+JSON.stringify(key)+').overall');
const expansion=new Set(rows.map(r=>r.club));
function check(x,label,returned=false){
 for(const [name,e,parent] of cases){
  const s=where(x,e.key),tag=label+': '+name,home=returned&&parent?parent:e.to;
  assert.deepEqual(s.clubs,[home],tag+' has one registration');assert.equal(s.overall,rating(e.key),tag+' rating');
  if(parent&&!returned){assert.equal(s.loan?.parent,parent,tag);assert.equal(s.loan.expiry,'2027-06-30');assert.equal(s.loan.estimatedExpiry,true);if(expansion.has(home))assert.equal(s.sell,false,tag+' cannot be sold');}
  else{assert.equal(s.loan,null,tag);assert.equal(s.sell,true,tag+' can be sold');assert.equal(s.candidate,true,tag);assert.equal(s.market.length,1,tag+' market');assert.equal(s.market[0][0],home,tag);assert.notEqual(s.market[0][1],'Other clubs',tag);}
 }
}
(async()=>{
 // Unsupported or contradictory events are still refused.
 for(const [name,bad] of [['recall to a club that does not own him',{...again,to:'Everton',confirmedParent:'Everton'}],['sale of a borrowed player',ev('k',wolves.key,wolves.club,'Everton','permanent')],
  ['contract change at a recruitment club',ev('l',porto.key,'FC Porto','FC Porto','contract',{expiry:'2030-06-30'})],['loan with no return clock',ev('m',A[0],'Arsenal','LAFC','loan',{expiry:'2027-12-31'})]]){
  write([bad]);assert.throws(()=>make('Liverpool'),undefined,name);
 }
 write(all);const x=make('Everton');
 assert.equal(x.run('liveSquadEvents.length'),all.length);check(x,'opening');
 assert.equal(x.run("managedPlayers().filter(p=>p.p2OpeningKey==="+JSON.stringify(porto.key)+").length"),1,'borrowed player joins the managed squad');
 const eur=x.run('poundsPerEuro');assert(Math.abs(x.run("liveSquadBudgetDelta('LAFC')"))<1e-9);assert(Math.abs(x.run("liveSquadBudgetDelta('PSV Eindhoven')")-4*eur)<1e-9);
 assert.equal(make('Arsenal',null,'2026-12-30T18:00:00Z').run('liveSquadEvents.length'),0,'nothing applies early');
 const start=y=>y.run('initializeManagedSquad();initializeBudgets();queueMatchday(iso(simulationDate));commitCareerRecord=async(id,revision,raw)=>{globalThis.savedRaw=raw;globalThis.n=(globalThis.n??0)+1;return {revision:"vm-"+globalThis.n,raw}}');
 const reopen=(raw,club)=>{const y=make(club,raw);y.run('restoreSeasonTransfers(restoredSeason);normalizeWorldRosterOwnership();reconcileSavedLineupForRosterChange();initializeBudgets()');return y;};
 start(x);assert(await x.run('storeSeason()'));const saved=x.json('parseSeasonSave(savedRaw)');
 write([]);const y=reopen(saved,'Everton');assert.equal(y.run('liveSquadEvents.length'),all.length,'save keeps its own list');check(y,'reload');
 write(all);const z=make('Everton');start(z);z.run('atEnd=true;settleStartingLoans();settleExpansionLoans(expansionLoansThrough())');check(z,'after 30 June',true);
 assert.equal(z.run("managedPlayers().filter(p=>p.p2OpeningKey==="+JSON.stringify(porto.key)+").length"),0,'borrowed player has left');
 if(process.argv.includes('--season')){
  const quiet=`simulationScope='continuous';matchSpeed.value='fast';transferMarketState.mode='off';transferMarketState.pause=false;simulationRunPurpose='continuous';
renderCalendar=()=>{};renderMatchdays=()=>{};showFixture=()=>{};updateLiveFixture=()=>{};selectFixture=f=>{selectedFixture=f};renderStandings=(sorted=rankedStandings())=>sorted.findIndex(x=>x.club===managedClub)+1;addReportToView=()=>{};scheduleAutomaticRollover=()=>{};
renderFitnessCalendar=()=>{};renderFitnessSettings=()=>{};renderMatchManagement=()=>{};renderSimulationControls=()=>{};renderMarketClubFilter=()=>{};renderMarket=()=>{};renderShortlist=()=>{};renderValuationReview=()=>{};renderSummerCalendarControls=()=>{};renderMarketOfferNotice=()=>{};
showDate=()=>{month=new Date(Date.UTC(simulationDate.getUTCFullYear(),simulationDate.getUTCMonth(),1));};`;
  const s=make('Everton');start(s);s.c.confirm=()=>true;s.c.location.reload=()=>{s.c.reloaded=true;};s.run(quiet);
  let n=0;while(!s.run('atEnd')){vm.runInContext('(()=>{let n=0;while(n<6&&!atEnd){advanceSeason();n++}})()',s.c);assert(++n<20000);}
  assert(await s.run('finishSummerWindow()'));assert(s.c.reloaded);
  const next=reopen(s.json('parseSeasonSave(savedRaw)'),'Everton');assert.equal(next.run('seasonYear'),2027);
  // Computer clubs may trade, so only loans and duplicates are asserted here.
  for(const [name,e,parent] of cases){const w=where(next,e.key);assert(w.clubs.length<=1,name+' duplicated');assert.equal(w.loan,null,name);if(parent)assert.notEqual(w.clubs[0],e.to,name+' did not go home');console.log(' next season |',name,'|',w.clubs[0]??'left the game');}
 }
 console.log('PASS January routes: '+cases.length+' transfer types place one player each with the same rating; loans block sales, survive save and reload, return once and can then be sold; 4 unsupported cases still refused.');
})().catch(e=>{console.error(e);process.exitCode=1;});
