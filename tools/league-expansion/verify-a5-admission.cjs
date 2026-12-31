'use strict';
// Rehearse the owner-chosen "labeled-estimate" admission standard with the real
// inactive A4C candidate rows. Approvals exist only in this temporary VM copy.
// Usage: node verify-a5-admission.cjs [--season]
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const {makeContext}=require(path.join(root,'verify-career-runtime.cjs')),policy=require(path.join(root,'market-expansion-policy.js'));
const draft=JSON.parse(read('data/market-candidates/expansion-a4c-candidate.json'));
assert.equal(draft.releaseApproved,false);assert.equal(draft.selectable,false);
const base=vm.runInNewContext(read('p2-external-data.js')+'\np2ExternalData');
function rehearsal(standard){
 const m=structuredClone(draft);
 Object.assign(m,{schema:'sys-expansion-release-v1',version:'p2-market-expansion-test-only',releaseApproved:true,selectable:true,approvedMlsDeals:[]});
 if(standard)m.admissionStandard=standard;
 for(const f of Object.values(m.clubFinance)){
  f.releaseApproved=true;
  if(f.leagueId==='mls')continue;
  f.cpuRecruit=true;f.wageCapGbp=f.unapprovedWageCapReferenceGbp;f.wageRoomGbp=f.unapprovedWageRoomReferenceGbp;
  f.approvedBudgetGbpMillions={january:f.unapprovedBudgetReference.januaryGbpMillions,summer:f.unapprovedBudgetReference.summerGbpMillions};
 }
 for(const row of Object.values(m.externalPatch.clubs).flat()){
  Object.assign(row.expansion,{releaseApproved:true,registrationVerified:true,priceProposalPending:false});
  row.recruit=policy.saleReady(row,standard);
 }
 return m;
}
// Default stays strict, and unknown standards are refused.
const strict=rehearsal();
assert.equal(policy.prepareRelease(base,strict).admissionStandard,'verified-only');
assert.equal(Object.values(strict.externalPatch.clubs).flat().filter(r=>r.recruit).length,0);
assert.throws(()=>policy.prepareRelease(base,{...rehearsal('labeled-estimate'),admissionStandard:'anything'}),/unknown admission standard/);
assert.throws(()=>policy.prepareRelease(base,{...draft,admissionStandard:'labeled-estimate'}),/inactive or unapproved release/);
const manifest=rehearsal('labeled-estimate'),rows=Object.values(manifest.externalPatch.clubs).flat();
const blocked=rows.filter(r=>!r.recruit);
assert.equal(rows.length,1465);assert.equal(rows.filter(r=>r.expansion.loanRestricted).length,20);
assert(blocked.every(r=>r.expansion.loanRestricted||r.expansion.rightsClub&&r.expansion.rightsClub!==r.club));
assert(rows.filter(r=>r.expansion.loanRestricted).every(r=>!r.recruit));
const loan=structuredClone(manifest);Object.values(loan.externalPatch.clubs).flat().find(r=>r.expansion.loanRestricted).recruit=true;
assert.throws(()=>policy.prepareRelease(base,loan),/unverified sale rights/);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'sys-a5-'));
process.on('exit',()=>fs.rmSync(tmp,{recursive:true,force:true}));
for(const e of fs.readdirSync(root,{withFileTypes:true}))
 if(!['.git','p2-opening-catalogue.js','league-world.js'].includes(e.name))fs.symlinkSync(path.join(root,e.name),path.join(tmp,e.name));
const swap=(s,a,b)=>{assert(s.includes(a),'Harness anchor missing: '+a);return s.replace(a,()=>b);};
let world=read('league-world.js');for(const code of ['por.1','ned.1','usa.1'])world=swap(world,`"${code}","market",false`,`"${code}","market",true`);
fs.writeFileSync(path.join(tmp,'league-world.js'),world);
let cat=swap(read('p2-opening-catalogue.js'),'const p2CatalogueProfiles=Object.freeze','const syntheticRelease='+JSON.stringify(manifest)+';\nconst p2CatalogueProfiles=Object.freeze');
const candidate='makeP2CatalogueProfile({version:marketExpansionPolicy.candidateVersion,selectable:false}),';
cat=swap(cat,candidate,candidate+'\n makeP2ExpansionProfile(syntheticRelease),');
cat=swap(cat,'const p2DefaultOpeningVersion=p2PositionReviewVersion','const p2DefaultOpeningVersion=syntheticRelease.version');
fs.writeFileSync(path.join(tmp,'p2-opening-catalogue.js'),cat);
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
const mls=json(`(()=>{const p=marketPlayers.find(p=>p.league==='MLS'),s=currentMarketClub(p);return {sale:expansionRouteAllowed(p,s,managedClub,'sale'),loan:expansionRouteAllowed(p,s,managedClub,'loan'),buyMls:expansionRouteAllowed(managedPlayers()[0],managedClub,s,'sale'),wallet:remainingRecruitBudget(s),wage:expansionWageScreen(s).wageCap}})()`);
assert.deepEqual(mls,{sale:true,loan:false,buyMls:false,wallet:0,wage:0});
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
 let steps=0;while(!run('atEnd')){steps+=run('(()=>{let n=0;while(!atEnd&&n<12){tick();n++}return n})()');assert(steps<30000);}
 const s=json(`(()=>{const exp=new Set(careerMarketLeagueCatalog.clubs()),mlsClubs=new Set(careerMarketLeagueCatalog.clubsFor('mls'));const m=transferMarketState.cpuMoves;
  return {date:iso(simulationDate),moves:m.length,fromNew:m.filter(x=>exp.has(marketCanonicalClub(x.from))).length,toNew:m.filter(x=>exp.has(marketCanonicalClub(x.to))).length,toMls:m.filter(x=>mlsClubs.has(marketCanonicalClub(x.to))).length,fromMls:m.filter(x=>mlsClubs.has(marketCanonicalClub(x.from))).length,
  examples:m.filter(x=>exp.has(marketCanonicalClub(x.from))||exp.has(marketCanonicalClub(x.to))).slice(0,8).map(x=>x.name+': '+x.from+' > '+x.to+' £'+x.fee+'m')}})()`);
 console.log('Rest of season:',s);assert.equal(s.toMls,0);
 run('advanceGenerationSummer()');
 const g=json(`(()=>{const mlsClubs=careerMarketLeagueCatalog.clubsFor('mls'),sizes=careerMarketLeagueCatalog.clubs().map(c=>marketCpuRoster(c).length);
  const messi=marketPlayers.find(p=>p.name==='Lionel Messi');
  const youth=mlsClubs.flatMap(c=>marketCpuRoster(c).filter(p=>p.fictional).map(p=>[p,c]));
  return {minSquad:Math.min(...sizes),maxSquad:Math.max(...sizes),mlsYouth:youth.length,messiRetired:generationRetired(messi,'Inter Miami CF'),youthRoute:youth.length?expansionRouteStatus(youth[0][0],youth[0][1],managedClub,'sale'):null}})()`);
 console.log('First summer:',g);
 assert(g.minSquad>=11);assert.equal(g.messiRetired,true);assert(g.mlsYouth>0);assert.equal(g.youthRoute.allowed,true);
}
console.log('PASS A5 admission: strict default unchanged; '+open.length+' of 1,465 candidates signable under labeled-estimate, '+blocked.length+' blocked by loan/ownership; MLS sells but cannot buy or loan; candidate still inactive.');
})().catch(e=>{console.error(e);process.exitCode=1;});
