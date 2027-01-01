/** A1 registry isolation and compatibility checks using real career scripts.
 * No upstream fetches, real dates frozen, DOM/storage stubbed by runtime harness.
 * Optional --baseline points to the exact published source checkout for
 * independent equivalence and old-save restore tests.
 */
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),crypto=require("node:crypto");
const {makeContext}=require("./verify-career-runtime.cjs");
const {inactiveWorld,inactiveCheckout}=require("./tools/league-expansion/a5-rehearsal.cjs");
const source=inactiveWorld();
const runRegistry=(code=source)=>{
 const c=vm.createContext({});vm.runInContext(code,c);
 return expr=>vm.runInContext(expr,c);
};
const plain=value=>JSON.parse(JSON.stringify(value));
const r=runRegistry();
const existing=["premier-league","la-liga","bundesliga","serie-a","ligue-1","championship","segunda-division"];
const expansion=["liga-portugal","eredivisie","mls"];
assert.deepEqual(plain(r("worldActiveLeagues")),existing);
assert.deepEqual(plain(r("worldPlayableLeagues")),existing);
assert.deepEqual(plain(r("worldUefaTopLeagues")),existing.slice(0,5));
assert.equal(r("Object.keys(leagueRegistry).length"),10);
assert.equal(r("worldActiveLeagues.reduce((n,id)=>n+worldLeagueDefinition(id).clubCount,0)"),142);
assert.equal(r("worldActiveLeagues.reduce((n,id)=>n+worldLeagueDefinition(id).fixtureCount,0)"),2766);
assert.equal(r("Object.values(leagueRegistry).reduce((n,d)=>n+d.clubCount,0)"),208);
assert.equal(r("worldTopFlight('championship')"),"premier-league");
assert.equal(r("worldTopFlight('segunda-division')"),"la-liga");
assert.equal(r("worldTopFlight('serie-a')"),"serie-a");
for(const id of expansion){
 const q=JSON.stringify(id),d=plain(r("leagueDefinition("+q+")"));
 assert.equal(d.integrationLevel,"market");
 assert.equal(d.marketReady,false);
 assert.equal(d.enabled,false);
 assert.equal(r("worldLeagueDefinition("+q+")"),null);
 assert.equal(r("leagueCanRecruit(leagueDefinition("+q+"))"),false);
 assert.equal(r("worldLeagueIsPlayable("+q+")"),false);
 assert.equal(r("worldBackgroundLeagues('premier-league').includes("+q+")"),false);
 assert.throws(()=>r("createMarketOpeningCatalog({["+q+"]:Array.from({length:"+d.clubCount+"},(_,i)=>'Test '+i)})"),/Unaudited market/);
 assert.throws(()=>r("createWorldOpeningCatalog({["+q+"]:[]})"),/Invalid opening provider/);
 assert.throws(()=>r("buildWorldMembership([{leagueId:"+q+",clubs:['Test A']}])"),/Invalid domestic league/);
 assert.throws(()=>r("worldFixtureKey("+q+",2026,'Test A','Test B')"),/Unknown fixture league/);
 assert.throws(()=>r("careerWorldMetadata("+q+",{year:2026})"),/Unsupported managed league/);
}
assert.equal(r("leagueDefinition('mls').fixtureCount"),null);
assert.equal(r("leagueDefinition('mls').confederation"),"CONCACAF");
assert.equal(r("leagueDefinition('mls').currency"),"USD");
assert.equal(r("leagueDefinition('mls').timeZone"),null);
assert.equal(r("leagueDefinition('liga-portugal').clubCount"),18);
assert.equal(r("leagueDefinition('eredivisie').fixtureCount"),306);
assert.equal(r("leagueDefinition('__proto__')"),null);
// Verify capability hierarchy independent of selecting a real league.
for(const level of ["market","background","playable"]){
 const def=r("createLeagueDefinition({...leagueDefinition('eredivisie'),integrationLevel:"+JSON.stringify(level)+",marketReady:true,selectionKey:"+JSON.stringify(level==="playable"?"test":null)+"})");
 assert.equal(def.enabled,level!=="market");
 assert.equal(def.selectionKey!==null,level==="playable");
}
assert.throws(()=>r("createLeagueDefinition({...leagueDefinition('mls'),integrationLevel:'background',marketReady:true})"),/Missing league fixture format adapter/);
assert.throws(()=>r("createLeagueDefinition({...leagueDefinition('eredivisie'),marketReady:true,selectionKey:'bad'})"),/selection eligibility/);
// In an isolated fixture, mark the two European market cohorts audited.
// Production flags remain pending, and a current version with no providers
// still sees nothing even after a league is marked ready in the registry.
const synthetic=runRegistry(source.replace('"por.1","market",false','"por.1","market",true').replace('"ned.1","market",false','"ned.1","market",true'));
synthetic("const pt=Array.from({length:18},(_,i)=>'Test Portugal '+i),nl=Array.from({length:18},(_,i)=>'Test Netherlands '+i);");
assert.equal(synthetic("createMarketOpeningCatalog({}).clubs().length"),0);
assert.equal(synthetic("createMarketOpeningCatalog({'liga-portugal':pt,eredivisie:nl}).clubs().length"),36);
assert.equal(synthetic("createMarketOpeningCatalog({eredivisie:nl}).leagueFor(nl[0]).id"),"eredivisie");
assert.deepEqual(plain(synthetic("worldActiveLeagues")),existing);
assert.throws(()=>synthetic("createMarketOpeningCatalog({eredivisie:nl.slice(1)})"),/Unaudited market/);
assert.throws(()=>synthetic("createMarketOpeningCatalog({eredivisie:[nl[0],...nl.slice(0,17)]})"),/Duplicate club/);
assert.throws(()=>synthetic("createMarketOpeningCatalog({'liga-portugal':pt,eredivisie:[pt[0],...nl.slice(1)]})"),/multiple domestic leagues/);
assert.throws(()=>synthetic("createMarketOpeningCatalog({eredivisie:nl},{leagueFor:c=>c===nl[0]?{}:null})"),/duplicates world/);
// A background-only league can be scheduled but cannot be managed. This is a
// capability test, not an attempt to enable the future league in a v7 save.
const background=runRegistry(source.replace('"ned.1","market",false','"ned.1","background",true'));
background("const bgClubs=Array.from({length:18},(_,i)=>'Test '+i), bgCatalog=createWorldOpeningCatalog({eredivisie:bgClubs});");
assert.equal(background("worldActiveLeagues.includes('eredivisie')"),true);
assert.equal(background("worldPlayableLeagues.includes('eredivisie')"),false);
assert.equal(background("bgCatalog.clubs().length"),18);
assert.equal(background("bgCatalog.playableClubs().length"),0);
assert.equal(background("bgCatalog.bySelection(null)"),null);
assert.throws(()=>background("careerWorldMetadata('eredivisie',{year:2026})"),/Unsupported managed league/);


const baselineDir=process.argv.includes("--baseline")?path.resolve(process.argv[process.argv.indexOf("--baseline")+1]):null;
// Optional TEMPORARY checkout with matching public snapshot files. Never
// overwrite the working branch just to make a comparison pass.
const candidateDir=process.argv.includes("--candidate")?path.resolve(process.argv[process.argv.indexOf("--candidate")+1]):inactiveCheckout();
const now="2026-12-30T18:00:00Z";
const summaryExpr=`JSON.stringify({
 managed:managedClub,league:careerLeagueId,version:p2OpeningVersion,clubs:careerClubs,
 world:worldActiveLeagues,openingCount:seasonOpening.fixtures.length+seasonOpening.realResults.length,
 date:seasonOpening.startDate,primary:seasonOpening.table,fixtures:seasonOpening.fixtures,realResults:seasonOpening.realResults,
 background:careerWorld.current.map(r=>r.ledger),roster:snapshot.players,
 market:marketPlayers.map(p=>[p.marketId,p.club,p.league,p.name,p.transfermarktId,p.p2OpeningOverall,p.p2ExternalMatchOnly]),
 projected:liveSquadEvents,providerIds:Object.keys(runtimeLeagueProviders).sort(),
 budget:currentClubBudgets().get(managedClub),qualification:currentEuropeanAssociations()
})`;
const hash=value=>crypto.createHash("sha256").update(value).digest("hex");
const clubs=["Arsenal","FC Barcelona","FC Bayern Munich","Juventus FC","Paris Saint-Germain"];
// Derive second-tier representatives from the committed, actual providers.
const runtime=makeContext(clubs[0],true,null,candidateDir,now);
clubs.push(...plain(runtime.run("['championship','segunda-division'].map(id=>careerLeagueCatalog.clubsFor(id)[0])")));
(async()=>{
 for(const club of clubs){
  const current=club===clubs[0]?runtime:makeContext(club,true,null,candidateDir,now),q=current.run;
  assert.equal(q("careerLeagueCatalog.playableClubs().length"),142);
  assert.equal(q("worldActiveLeagues.length"),7);
  assert.equal(q("careerWorld.current.length"),6);
  assert.equal(q("careerMarketLeagueCatalog.clubs().length"),0);
  assert.equal(q("additionalMarketLeagueNames.length"),0);
  assert.equal(q("p2OpeningVersion"),"p2e6-opening-v3-positional");
  assert.equal(q("p2OpeningProfile.external"),true);
  assert.equal(q("p2OpeningProfile.liveSquads"),true);
  assert.equal(q("marketPlayers.some(p=>['Liga Portugal','Eredivisie','MLS'].includes(p.league))"),false);
  assert.equal(q("Object.keys(runtimeLeagueProviders).length"),7);
  assert.equal(q("worldFixtureKey(careerLeagueId,2026,careerLeagueData.table[0][0],careerLeagueData.table[1][0]).length>0"),true);
  if(baselineDir){
   const baseline=makeContext(club,true,null,baselineDir,now);
   assert.equal(hash(q(summaryExpr)),hash(baseline.run(summaryExpr)),"Published baseline changed for "+club);
   // Same transfer availability and pricing inputs; exercise every original
   // league rather than only the Premier League. Freeze save creation date.
   const init='initializeManagedSquad();initializeBudgets();queueMatchday(iso(simulationDate));commitCareerRecord=async(id,revision,raw)=>{globalThis.savedRaw=raw;return {revision:"test",raw}}';
   const restore='restoreSeasonTransfers(restoredSeason);normalizeWorldRosterOwnership();reconcileSavedLineupForRosterChange();initializeBudgets()';
   const stateExpr=`JSON.stringify({
     managed:managedClub,league:careerLeagueId,roster:managedPlayers().map(p=>[p.id,p.name,p.club,p.valueEur]),
     market:marketPlayers.map(p=>[p.marketId,currentMarketClub(p),marketTransferAvailability(p)]),
     budget:currentClubBudgets().get(managedClub),lineup:savedTeamSheet,
     events:liveSquadEvents,opening:[seasonOpening.startDate,seasonOpening.table,seasonOpening.fixtures,seasonOpening.realResults],world:careerWorld.current.map(r=>r.ledger)
   })`;
   baseline.run(init);q(init);
   const compareState=(a,b,label)=>{
    const aa=JSON.parse(a),bb=JSON.parse(b);
    for(const key of Object.keys(aa))assert.equal(hash(JSON.stringify(aa[key])),hash(JSON.stringify(bb[key])),label+" / "+key);
   };
   compareState(q(stateExpr),baseline.run(stateExpr),"New-career transfer state changed for "+club);
   assert(await baseline.run("storeSeason()"));
   const save=plain(baseline.run("parseSeasonSave(savedRaw)"));
   assert.equal(save.version,7);
   const previous=makeContext(club,true,save,baselineDir,now);
   previous.run(restore);
   for(const dir of new Set([candidateDir,__dirname])){
    const loaded=makeContext(club,true,save,dir,now);
    loaded.run(restore);
    assert.equal(loaded.run("careerMarketLeagueCatalog.clubs().length"),0);
    compareState(loaded.run(stateExpr),previous.run(stateExpr),"Existing v7 save/transfer state changed for "+club);
   }
   console.log("PASS public v7 save and transfer state:",club);
  }
  console.log("PASS unchanged career opening:",club);
 }
 // Existing save shape and pinned catalogue roundtrip. When provided, the
 // source is the published code, not the changed test implementation.
 const {scoreboardFinals}=await import("./fixture-refresh.mjs");
 for(const league of expansion)await assert.rejects(scoreboardFinals(league,[],{},{
  fetchImpl:()=>{throw Error("Pending league must never request the network");}
 }),/Unknown scoreboard league/);
 const creator=baselineDir?makeContext("Arsenal",true,null,baselineDir,now):runtime;
 creator.run('initializeManagedSquad();initializeBudgets();queueMatchday(iso(simulationDate));commitCareerRecord=async(id,revision,raw)=>{globalThis.savedRaw=raw;return {revision:"test",raw}}');
 assert(await creator.run("storeSeason()"));
 const raw=creator.c.savedRaw;
 runtime.c.testRaw=raw;
 const save=plain(runtime.run("parseSeasonSave(testRaw)"));
 assert.equal(save.version,7);
 assert.equal(save.opening.p2OpeningCatalogue,"p2e6-opening-v3-positional");
 const reopened=makeContext("Arsenal",true,save,candidateDir,now);
 reopened.run("restoreSeasonTransfers(restoredSeason);normalizeWorldRosterOwnership();reconcileSavedLineupForRosterChange();initializeBudgets()");
 assert.equal(reopened.run("careerMarketLeagueCatalog.clubs().length"),0);
 assert.equal(reopened.run("careerWorld.current.length"),6);
 assert.equal(reopened.run("p2OpeningVersion"),save.opening.p2OpeningCatalogue);
 const bad=structuredClone(save);bad.world.primaryLeagueId="mls";
 runtime.c.badRaw=JSON.stringify(bad);
 assert.throws(()=>runtime.run("parseSeasonSave(badRaw)"),/Invalid managed league identity/);
 console.log("PASS registry, pending-data gates, UEFA exclusion, market scope, all 7 career starts, existing v7 save roundtrip"+(baselineDir?", published baseline parity":""));
})().catch(error=>{console.error(error);process.exitCode=1});
