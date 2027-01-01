'use strict';
// Test the actual branch release assets (not a synthetic approved rehearsal).
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {root,read,policy,base,rehearsal,inactiveCheckout}=require('./a5-rehearsal.cjs');
const {makeContext}=require('../../verify-career-runtime.cjs');
const priorVersion='p2-market-expansion-v1',version='p2-market-expansion-v4-pinned',now='2026-12-30T18:00:00Z';
const [manifest,ledger]=vm.runInNewContext(read('expansion-release.js')+'\n[expansionRelease,expansionReleaseLedger]');
const plain=x=>JSON.parse(JSON.stringify(x));
const expected=Object.assign(rehearsal('labeled-estimate'),{version:priorVersion,liveSquads:true});
for(const key of ['inputs','holdProfiles','summary','unverifiedDefaults'])delete expected[key];
assert.deepEqual(plain(manifest),expected);
assert.deepEqual(plain(ledger),{schema:1,active:true,profile:priorVersion,events:[]});
const approved=policy.prepareRelease(base,manifest);
assert.equal(approved.clubs.size,66);assert.equal(approved.records.size,1614);
assert.equal([...approved.records.values()].filter(r=>r.recruit).length,1531);
assert.equal([...approved.records.values()].filter(r=>r.expansion.loanRestricted).length,83);
assert.equal(manifest.transferPathways,true);
for(const [club,[january,summer]] of Object.entries(require('./a5-release-budget-decision.json').budgetsGbpMillions)){
 assert.deepEqual(plain(manifest.clubFinance[club].approvedBudgetGbpMillions),{january,summer});
}
assert(read('index.html').includes('league-world.js?v=phase-c1'));
assert(read('career.html').includes('"expansion-release.js?v=1", "boundary-squads.js?v=1", "pinned-squad-additions.js?v=c1", "p2-opening-catalogue.js?v=phase-c1"'));
const prior=process.argv[2]?path.resolve(process.argv[2]):inactiveCheckout();
const init='initializeManagedSquad();initializeBudgets();queueMatchday(iso(simulationDate));commitCareerRecord=async(id,revision,raw)=>{globalThis.savedRaw=raw;return {revision:"test",raw}}';
const restore='restoreSeasonTransfers(restoredSeason);normalizeWorldRosterOwnership();reconcileSavedLineupForRosterChange();initializeBudgets()';
const state='JSON.stringify({roster:managedPlayers(),lineup:savedTeamSheet,market:marketPlayers.map(p=>[p.marketId,currentMarketClub(p),marketTransferAvailability(p)]),budget:currentClubBudgets().get(managedClub),date:iso(simulationDate),events:liveSquadEvents,world:careerWorld.current.map(r=>r.ledger)})';
(async()=>{
 const clubs=['Arsenal','FC Barcelona','FC Bayern Munich','Juventus FC','Paris Saint-Germain','Wrexham','Real Valladolid'];
 for(const club of clubs){
  const fresh=makeContext(club,true,null,root,now);
  assert.equal(fresh.run('p2OpeningVersion'),version);
  assert.equal(fresh.run('careerMarketLeagueCatalog.clubs().length'),66);
  // Phase C1: new careers can manage Liga Portugal and Eredivisie clubs. MLS stays recruitment-only here.
  assert.deepEqual(plain(fresh.run("['liga-portugal','eredivisie','mls'].map(id=>[worldLeagueIsPlayable(id),worldLeagueDefinition(id)?.integrationLevel??null,careerWorldLeagues.includes(id),leagueDefinition(id).marketReady])")),[[true,'playable',true,true],[true,'playable',true,true],[false,null,false,true]]);
  assert.equal(fresh.run('worldActiveLeagues.length'),7);assert.equal(fresh.run('careerClubs.length'),178);
  assert.equal(fresh.run('marketPlayers.filter(p=>p.expansionProfileVersion).length'),1534);
  if(club==='Arsenal'){
   const check=fresh.run(`(()=>{const p=marketPlayers.find(p=>p.p2ExternalKey==="exp:tm:1009732");
    const signed={...p2TransferProvenance(p),name:p.name,position:p.position};
    return JSON.stringify({primary:primaryPosition(p),secondary:secondaryPosition(p),label:marketPositionLabel(p),
     fits:["RM","RW","LM","LW","AM"].map(r=>playerRoleFit(p,p.club,r)),preferences:["RM","RW","LM","LW"].map(r=>playerRolePreference(p,p.club,r)),
     filters:["RM","RW","AM"].map(r=>matchesMarketPosition(p,r)),signed:playerRoleFit(signed,p.club,"LW"),
     overall:p.p2OpeningOverall,potential:expansionPlayerRecord(p).expansion.potential,value:p.valueEur})})()`);
   assert.deepEqual(JSON.parse(check),{primary:"RM",secondary:"LM",label:"Right midfielder / Right winger",fits:[0,0,0,0,2],preferences:[0,0,1,1],filters:[true,true,false],signed:0,overall:77,potential:89,value:25000000});
   assert.equal(fresh.run('p2CatalogueProfiles["p2-market-expansion-v1"].marketExpansion.records.get("exp:tm:1009732").expansion.role'),"AM");
  }
  fresh.run(init);assert(await fresh.run('storeSeason()'));
  const saved=plain(fresh.run('parseSeasonSave(savedRaw)'));
  assert.equal(saved.opening.p2OpeningCatalogue,version);
  const loaded=makeContext(club,true,saved,root,now);loaded.run(restore);
  assert.equal(loaded.run('p2OpeningVersion'),version);assert.equal(loaded.run('careerMarketLeagueCatalog.clubs().length'),66);
  assert.equal(loaded.run('primaryPosition(marketPlayers.find(p=>p.p2ExternalKey==="exp:tm:1009732"))'),"RM");
  if(club==='Arsenal'){
   const priorSave=plain(saved);priorSave.opening.p2OpeningCatalogue=priorVersion;
   const priorLoaded=makeContext(club,true,priorSave,root,now);
   assert.equal(priorLoaded.run('primaryPosition(marketPlayers.find(p=>p.p2ExternalKey==="exp:tm:1009732"))'),"AM");
  }
  const old=makeContext(club,true,null,prior,now);old.run(init);assert(await old.run('storeSeason()'));
  const legacySave=plain(old.run('parseSeasonSave(savedRaw)'));
  assert.equal(legacySave.opening.p2OpeningCatalogue,'p2e6-opening-v3-positional');
  const original=makeContext(club,true,legacySave,prior,now);original.run(restore);
  const current=makeContext(club,true,legacySave,root,now);current.run(restore);
  assert.equal(current.run('careerMarketLeagueCatalog.clubs().length'),0);
  assert.equal(current.run(state),original.run(state),'Existing career differs for '+club);
  console.log('PASS active release and old-save equivalence:',club);
 }
 console.log('PASS release manifest, 66 market clubs, 1,531 recruitable, 83 held, approved budgets, empty ledger, all seven playable careers preserved');
})().catch(e=>{console.error(e);process.exitCode=1});
