'use strict';
// Invented dates/deals in a temporary, explicitly approved release copy only.
const assert=require('node:assert/strict'),path=require('node:path');
const {root,rehearsal,checkout}=require('./a5-rehearsal.cjs');
const {makeContext}=require(path.join(root,'verify-career-runtime.cjs'));
// The published ledger now holds real reviewed moves; count only this test's own.
(async()=>{
 const {draftProjectionInputs}=await import('./january-transfer-ledger.mjs');
 const ctx=await draftProjectionInputs(),manifest=rehearsal('labeled-estimate');
 manifest.liveSquads=true;
 const {model,primary}=ctx,profile=manifest.version;
 const boot=(ledger,date='2027-01-20T18:00:00Z',saved=null)=>makeContext('Arsenal',true,saved,checkout(manifest,ledger),date);
 const [a,b]=manifest.additionalMarketClubs['liga-portugal'];
 const [first,second]=manifest.externalPatch.clubs[a].filter(r=>r.recruit&&r.position!=='GK');
 const out=primary.clubs.Arsenal.find(r=>r[2]!=='GK'&&!primary.reviewedLoans.some(l=>l.activeLoan&&l.name===r[1]));
 const ev=(key,from,to,effective,feeEur)=>{const v={key,from,to,effective,sourceDate:effective,feeEur,kind:'permanent',source:'https://www.api-football.com/',registrationSources:['https://site.api.espn.com/a','https://site.api.espn.com/b'],espnId:'123',sourcePlayerId:123,expansionProfile:profile};return {...v,id:model.expansionEventId(v)};};
 const events=[ev(first.key,a,'Arsenal','2027-01-01',1000000),ev(second.key,a,b,'2027-01-01',2000000),ev(out[0],'Arsenal',b,'2027-01-01',3000000)];
 const ledger={schema:1,profile,active:true,events};
 // The sourced role, or unknown when no source gives one (never just "MID").
 const positions=new Function(require('node:fs').readFileSync(path.join(root,'scouting/expansion-positions.js'),'utf8')+';return {byId:expansionPrimaryPositions,byKey:expansionLineupPositions}')();
 const sourcedRole=row=>['GK','DEF','MID','FWD'].includes(row.expansion.role)?positions.byKey[row.key]??positions.byId[row.tm]:row.expansion.role;
 const old=boot(ledger,'2026-12-30T18:00:00Z');
 assert.equal(old.run('liveSquadEvents.filter(e=>!liveSquadData.events.some(x=>x.id===e.id)).length'),0);
 const fresh=boot(ledger),run=fresh.run;
 assert.equal(run('liveSquadEvents.filter(e=>!liveSquadData.events.some(x=>x.id===e.id)).length'),3);
 const k=JSON.stringify(first.key),j=JSON.stringify(second.key),o=JSON.stringify(out[0]);
 assert.equal(run('snapshot.players.filter(p=>p.expansionKey==='+k+').length'),1);
 assert.equal(run('marketPlayers.filter(p=>p.expansionKey==='+k+').length'),1);
 assert.equal(run('p2InitialOverall(snapshot.players.find(p=>p.expansionKey==='+k+'))'),first.overall);
 assert.equal(run('expansionPlayerRecord(snapshot.players.find(p=>p.expansionKey==='+k+')).expansion.potential'),first.expansion.potential);
 assert.equal(run('sourcePlayerWeeklyWage(snapshot.players.find(p=>p.expansionKey==='+k+')).pounds'),first.expansion.weeklyGbpReference);
 assert.equal(run('snapshot.players.find(p=>p.expansionKey==='+k+').valueEur'),first.valueEur);
 assert.equal(run('sourcePlayerContractEnd(snapshot.players.find(p=>p.expansionKey==='+k+'))'),null);
 assert.equal(run('p2ExternalRoster('+JSON.stringify(a)+').some(p=>p.expansionKey==='+j+')'),false);
 assert.equal(run('p2ExternalRoster('+JSON.stringify(b)+').filter(p=>p.expansionKey==='+j+').length'),1);
 assert.equal(run('p2ExternalRoster('+JSON.stringify(b)+').filter(p=>p.p2OpeningKey==='+o+').length'),1);
 assert.equal(run('p2PrimaryRoster("Arsenal").some(p=>p.p2OpeningKey==='+o+')'),false);
 assert.equal(run('expansionPlayerRecord(p2ExternalRoster('+JSON.stringify(b)+').find(p=>p.expansionKey==='+j+')).club'),b);
 assert.equal(run('activeMarketExpansion.records.get('+j+').club'),a);
 assert.equal(run('primaryPosition(p2ExternalRoster('+JSON.stringify(b)+').find(p=>p.expansionKey==='+j+'))'),sourcedRole(second));
 assert.equal(run('expansionRouteAllowed(p2ExternalRoster('+JSON.stringify(b)+').find(p=>p.expansionKey==='+j+'),'+JSON.stringify(b)+',"Arsenal","sale")'),true);
 assert.equal(run('expansionRouteAllowed(p2ExternalRoster('+JSON.stringify(b)+').find(p=>p.expansionKey==='+j+'),'+JSON.stringify(a)+',"Arsenal","sale")'),false);
 assert.equal(run('expansionRouteAllowed(p2ExternalRoster('+JSON.stringify(b)+').find(p=>p.expansionKey==='+j+'),'+JSON.stringify(b)+',"Arsenal","loan")'),second.expansion.leagueId!=='mls'); // ordinary loans from Phase C1
 assert.equal(run('liveSquadBudgetDelta("Arsenal")'),2*run('poundsPerEuro'));
 // Same money added in a different order may differ in the last binary digit.
 const near=(x,y)=>assert(Math.abs(x-y)<1e-9,x+' vs '+y);
 near(run('expansionBudget('+JSON.stringify(a)+',"january")'),manifest.clubFinance[a].approvedBudgetGbpMillions.january+3*run('poundsPerEuro'));
 near(run('expansionBudget('+JSON.stringify(b)+',"january")'),Math.max(0,manifest.clubFinance[b].approvedBudgetGbpMillions.january-5*run('poundsPerEuro')));
 run('initializeManagedSquad();initializeBudgets();queueMatchday(iso(simulationDate));commitCareerRecord=async(id,revision,raw)=>{globalThis.savedRaw=raw;return {revision:"test",raw}}');
 assert(await run('storeSeason()'));
 const saved=JSON.parse(JSON.stringify(run('parseSeasonSave(savedRaw)')));
 assert.equal(saved.opening.liveSquadEvents.filter(e=>!e.id.startsWith('owner:')).length,3);
 // A later ledger update must not enter an existing career on restore.
 const later=manifest.externalPatch.clubs[b].find(r=>r.recruit&&r.position!=='GK');
 const extended={...ledger,events:[...events,ev(later.key,b,a,'2027-01-02',1000000)]};
 const reopened=boot(extended,'2027-01-25T18:00:00Z',saved);
 assert.equal(reopened.run('liveSquadEvents.filter(e=>!liveSquadData.events.some(x=>x.id===e.id)).length'),3);
 reopened.run('restoreSeasonTransfers(restoredSeason);normalizeWorldRosterOwnership();reconcileSavedLineupForRosterChange();initializeBudgets()');
 assert.equal(reopened.run('managedPlayers().filter(p=>p.expansionKey==='+k+').length'),1);
 assert.equal(reopened.run('liveSquadEvents.some(e=>e.key==='+JSON.stringify(later.key)+')'),false);
 // A genuine v3 save keeps the old seven-league catalogue even in this test
 // checkout with a registered expansion release and later events.
 const oldProfile=makeContext('Arsenal',true,null,require("./a5-rehearsal.cjs").inactiveCheckout(),'2026-12-30T18:00:00Z');
 oldProfile.run('initializeManagedSquad();initializeBudgets();queueMatchday(iso(simulationDate));commitCareerRecord=async(id,revision,raw)=>{globalThis.savedRaw=raw;return {revision:"test",raw}}');
 assert(await oldProfile.run('storeSeason()'));
 const oldSaved=JSON.parse(JSON.stringify(oldProfile.run('parseSeasonSave(savedRaw)')));
 const oldRestored=boot(extended,'2027-01-25T18:00:00Z',oldSaved);
 assert.equal(oldRestored.run('p2OpeningVersion'),oldSaved.opening.p2OpeningCatalogue);
 assert.equal(oldRestored.run('careerMarketLeagueCatalog.clubs().length'),0);
 assert.equal(oldRestored.run('liveSquadEvents.length'),oldSaved.opening.liveSquadEvents.length);
 assert.equal(oldRestored.run('marketPlayers.length'),oldProfile.run('marketPlayers.length'));
 // Optional full public-main save isolation. These are real v7 save
 // payloads from each of the seven published league paths, opened in the
 // synthetic release checkout with a later January event prefix.
 if(process.argv.includes('--baseline')){
  const baseDir=path.resolve(process.argv[process.argv.indexOf('--baseline')+1]);
  const td=checkout(manifest,extended);
  const clubs=['Arsenal','FC Barcelona','FC Bayern Munich','Juventus FC','Paris Saint-Germain'];
  const b=makeContext(clubs[0],true,null,baseDir,'2026-12-30T18:00:00Z');
  clubs.push(...JSON.parse(JSON.stringify(b.run("['championship','segunda-division'].map(id=>careerLeagueCatalog.clubsFor(id)[0])"))));
  const init='initializeManagedSquad();initializeBudgets();queueMatchday(iso(simulationDate));commitCareerRecord=async(id,revision,raw)=>{globalThis.savedRaw=raw;return {revision:"test",raw}}';
  const restore='restoreSeasonTransfers(restoredSeason);normalizeWorldRosterOwnership();reconcileSavedLineupForRosterChange();initializeBudgets()';
  const state=`JSON.stringify({
   roster:managedPlayers().map(p=>[p.id,p.name,p.valueEur]),lineup:savedTeamSheet,
   market:marketPlayers.map(p=>[p.marketId,currentMarketClub(p)]),budget:currentClubBudgets().get(managedClub),
   date:iso(simulationDate),events:liveSquadEvents,world:careerWorld.current.map(r=>r.ledger)
  })`;
  for(const club of clubs){
   const creator=club===clubs[0]?b:makeContext(club,true,null,baseDir,'2026-12-30T18:00:00Z');
   creator.run(init);assert(await creator.run('storeSeason()'));
   const save=JSON.parse(JSON.stringify(creator.run('parseSeasonSave(savedRaw)')));
   const baseline=makeContext(club,true,save,baseDir,'2027-01-25T18:00:00Z');
   const restored=makeContext(club,true,save,td,'2027-01-25T18:00:00Z');
   baseline.run(restore);restored.run(restore);
   assert.equal(restored.run('p2OpeningVersion'),save.opening.p2OpeningCatalogue);
   assert.equal(restored.run('careerMarketLeagueCatalog.clubs().length'),0);
   assert.equal(restored.run(state),baseline.run(state),'Later expansion ledger changed prior career: '+club);
   console.log('PASS published v7 save isolated from synthetic later expansion ledger:',club);
  }
 }
 assert.throws(()=>boot({...ledger,active:false}),/not approved/);
 assert.throws(()=>boot({...ledger,profile:'other'}),/not approved/);
 console.log('PASS expansion career: approved-version gate, coherent date, three routes, OVR/POT/value/wage/contract evidence, no duplicate roster or market entries, fee balances, save round trip and old prefix on extended ledger');
})().catch(e=>{console.error(e);process.exitCode=1;});
