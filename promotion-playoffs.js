// Live playoff fixtures use the existing cup clock, team selection, extra time,
// reports, fitness and save machinery. Background draws use isolated scores.
function addPromotionRound(state,stage,after){
  const pairs=worldPromotionPairsForStage(state,stage),legs=worldPlayoffLegs(state.key,stage);
  if(!pairs.length||pairs.flat().some(c=>!state.seeds.includes(c)))throw Error("Incomplete promotion draw");
  const day=fixtureDayNumber(after);
  for(const [i,[home,away]] of pairs.entries())for(let j=0;j<legs;j++){
    const tie=stage+"-"+i,id="cup-"+state.key+"-"+state.year+"-"+tie+"-"+(j+1);
    state.fixtures.push([fixtureDateFromDay(day+3+4*j),j?away:home,j?home:away,state.key,id,stage,tie,j+1]);
  }
  state.fixtures.sort((a,b)=>a[0].localeCompare(b[0]));
}
function progressPromotionPlayoff(state){
  if(state.winner)return;
  const stages=worldPlayoffStages(state.key),stage=stages.filter(s=>state.fixtures.some(r=>r[5]===s)).at(-1);
  const rows=state.fixtures.filter(r=>r[5]===stage);
  if(!rows.length||rows.some(r=>!state.matches[r[4]]))return;
  if(stage==="final"){
    const winner=worldPlayoffWinnerFromResults(state,rows.slice().sort((a,b)=>a[7]-b[7]));
    if(!winner)throw Error("Unresolved promotion final");
    state.winner=winner;state.runnerUp=rows[0].slice(1,3).find(c=>c!==winner);return;
  }
  addPromotionRound(state,stages[stages.indexOf(stage)+1],rows.map(r=>r[0]).sort().at(-1));
}
function currentLeagueRecord(id){
  if(id===careerLeagueId){
    return {clubs:seasonTable.map(r=>r[0]),complete:[...standings.values()].every(r=>r.played===2*(careerLeagueDefinition.clubCount-1)),rows:rankedStandings(),matches:primaryLeagueMatches(),deciders:seasonOpening.leagueDeciders??[]};
  }
  const rec=careerWorld.current.find(r=>r.ledger.leagueId===id);
  return rec?{clubs:rec.ledger.clubs,complete:rec.ledger.scores.every(s=>s!==null),rows:worldRank(rec.ledger,rec.deciders),matches:worldLedgerFixtures(rec.ledger).filter(f=>f.score).map(f=>[f.home,f.away,...f.score]),deciders:rec.deciders??[],record:rec}:null;
}
function preparePromotionPlayoffs(date){
  const planned=seasonOpening.lowerDecidersPlanned??=[];
  for(const [id,key] of Object.entries(worldPlayoffKeys)){
    if(seasonOpening.cups[key])continue;
    const rec=currentLeagueRecord(id);
    if(!rec?.complete)continue;
    if(!planned.includes(id)){
      // Last-resort modeled sporting dead heats are resolved before seeds.
      const deciders=planLeagueDeciders(id,rec.rows,rec.matches,date);
      if(id===careerLeagueId)seasonOpening.leagueDeciders=deciders;else rec.record.deciders=deciders;
      planned.push(id);
      if(deciders.length)continue;
    }
    if(rec.deciders.some(d=>!d.order))continue;
    // A migrated season that has no time left before the next kickoff should
    // not invent historic playoff scores. The old season stays intact.
    if(date>(seasonYear+1)+"-06-30")continue;
    const {automatic,seeds}=worldPromotionSeeds(id,rec.rows);
    const state={key,year:seasonYear,leagueId:id,background:id!==careerLeagueId,clubs:seeds.slice(),seeds,automatic,fixtures:[],matches:{},winner:null,runnerUp:null,byes:[]};
    addPromotionRound(state,worldPlayoffStages(key)[0],date);
    seasonOpening.cups[key]=state;syncCompetitionCalendar();
  }
}
function currentMovementPlan(ranked=rankedStandings()){
  const members={},rankings={};
  for(const id of worldActiveLeagues){
    const rec=currentLeagueRecord(id);
    if(rec){members[id]=rec.clubs.slice();if(rec.complete)rankings[id]=worldMovementRanking(id===careerLeagueId?ranked:rec.rows);}
  }
  // When older careers lack a complete league, prospectively initialize the
  // missing cohorts without fabricating historical results or promotions.
  for(const id of worldActiveLeagues)if(!members[id]){
    members[id]=worldSecondTier(id)?worldCompatibleSecondTier(id,members[worldTopFlight(id)]):runtimeLeagueProviders[id].openingData().table.map(r=>r[0]);
  }
  return worldMovementPlan({members,rankings,playoffs:seasonOpening.cups??{},managedClub,sourceYear:seasonYear});
}
// The mutable ownership store follows the club, not the division. Build an
// atomic new primary/external partition from the actual roster, never baseline.
function partitionWorldRosters(clubs){
  const rosters={},externalRosters={...transferMarketState.externalRosters};
  const wanted=new Set(clubs);
  for(const [club,roster] of Object.entries(careerRosters))if(!wanted.has(club))externalRosters[club]=roster;
  for(const club of clubs){
    rosters[club]=marketCpuRoster(club).slice();
    if(rosters[club].length<1)throw Error("Missing destination roster: "+club);
    for(const name of Object.keys(externalRosters))if(worldCanonicalClub(name)===club)delete externalRosters[name];
  }
  return {rosters,externalRosters};
}
function normalizeWorldRosterOwnership(){
  const {rosters,externalRosters}=partitionWorldRosters(seasonTable.map(r=>r[0]));
  for(const club of Object.keys(careerRosters))delete careerRosters[club];
  Object.assign(careerRosters,rosters);
  transferMarketState.externalRosters=externalRosters;
}
