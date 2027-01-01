// Phase 6F: only England/Spain have both playable tiers. The untracked
// boundaries are deliberately not simulated as fictitious league tables.
const worldPromotionPairs=Object.freeze({"premier-league":"championship","la-liga":"segunda-division"});
const worldPlayoffKeys=Object.freeze({"championship":"promotion-eng","segunda-division":"promotion-esp"});
const worldPlayoffLeague=key=>Object.keys(worldPlayoffKeys).find(id=>worldPlayoffKeys[id]===key)??null;
const isPromotionPlayoff=key=>Boolean(worldPlayoffLeague(key));
const worldReserveParents=Object.freeze({"RC Celta Fortuna":"Celta de Vigo","Real Sociedad II":"Real Sociedad"});
// Both are genuine 2026/27 Primera Federación clubs with sourced cup squads.
// Only used to fill a forced reserve vacancy, not a fictional third-tier result.
const worldBoundaryCandidates=Object.freeze(["Real Zaragoza","FC Cartagena"]);
const worldOutsideLeague="primera-federacion-untracked";
function worldMovementRanking(rows){return rows.map(r=>typeof r==="string"?r:Array.isArray(r)?r[0]:r.club);}
function worldPromotionEligible(id,rows){
  return worldMovementRanking(rows).filter(club=>id!=="segunda-division"||!worldReserveClub(club));
}
function worldPromotionSeeds(id,rows){
  const order=worldPromotionEligible(id,rows);
  return {automatic:order.slice(0,2),seeds:order.slice(2,id==="championship"?8:6)};
}
function worldPromotionPairsForStage(state,stage){
  const seeds=state.seeds;
  if(stage==="eliminator")return [[seeds[2],seeds[5]],[seeds[3],seeds[4]]]; // fifth/eighth, sixth/seventh
  if(stage==="semifinals"){
    if(state.key==="promotion-esp")return [[seeds[3],seeds[0]],[seeds[2],seeds[1]]]; // higher seed hosts return
    const winner=i=>state.matches["cup-"+state.key+"-"+state.year+"-eliminator-"+i+"-1"]?.winner;
    const survivors=[winner(0),winner(1)].sort((a,b)=>seeds.indexOf(a)-seeds.indexOf(b));
    return [[survivors[1],seeds[0]],[survivors[0],seeds[1]]];
  }
  if(stage==="final"){
    const winner=i=>state.matches["cup-"+state.key+"-"+state.year+"-semifinals-"+i+"-2"]?.aggregateWinner;
    const finalists=[winner(0),winner(1)].sort((a,b)=>seeds.indexOf(a)-seeds.indexOf(b));
    return state.key==="promotion-esp"?[[finalists[1],finalists[0]]]:[finalists];
  }
  return [];
}
function worldPlayoffStages(key){return key==="promotion-eng"?["eliminator","semifinals","final"]:["semifinals","final"];}
function worldPlayoffLegs(key,stage){return stage==="semifinals"||key==="promotion-esp"&&stage==="final"?2:1;}
function worldPlayoffBetterSeed(state,home,away){return state.seeds.indexOf(home)<state.seeds.indexOf(away)?home:away;}
function worldPlayoffWinnerFromResults(state,rows){
  const last=rows.at(-1),result=state.matches[last[4]];
  if(!result)return null;
  let margin=0;
  for(const row of rows){
    const m=state.matches[row[4]];if(!m)return null;
    margin+=(row[1]===last[1]?1:-1)*(m.homeGoals-m.awayGoals);
  }
  if(margin)return margin>0?last[1]:last[2];
  if(state.key==="promotion-esp")return worldPlayoffBetterSeed(state,last[1],last[2]);
  return result.shootout?.[0]>result.shootout?.[1]?last[1]:result.shootout?.[1]>result.shootout?.[0]?last[2]:null;
}
function validatePromotionPlayoff(state,leagueId,year,clock,clubs,ranked=null){
  const key=worldPlayoffKeys[leagueId],expected=key==="promotion-eng"?6:4;
  if(!state||state.key!==key||state.year!==year||state.leagueId!==leagueId||!Array.isArray(state.seeds)||state.seeds.length!==expected||!Array.isArray(state.automatic)||state.automatic.length!==2||new Set([...state.seeds,...state.automatic]).size!==expected+2||state.seeds.some(c=>!clubs.includes(c)||worldReserveClub(c))||state.automatic.some(c=>!clubs.includes(c)||worldReserveClub(c))||JSON.stringify(state.clubs)!==JSON.stringify(state.seeds))throw Error("Invalid promotion playoff seeds");
  if(ranked){
    const seeds=worldPromotionSeeds(leagueId,ranked);
    if(JSON.stringify(seeds.seeds)!==JSON.stringify(state.seeds)||JSON.stringify(seeds.automatic)!==JSON.stringify(state.automatic))throw Error("Playoff seeds do not match final standings");
  }
  const stages=worldPlayoffStages(key);
  let priorComplete=true,seen=new Set(),lastWinner=null;
  for(const stage of stages){
    const rows=state.fixtures.filter(r=>r[5]===stage);
    if(!rows.length){priorComplete=false;continue;}
    if(!priorComplete)throw Error("Premature playoff stage");
    const pairs=worldPromotionPairsForStage(state,stage),legs=worldPlayoffLegs(key,stage);
    if(rows.length!==pairs.length*legs)throw Error("Incorrect playoff fixture count");
    for(const [i,pair] of pairs.entries()){
      const games=[];
      for(let j=0;j<legs;j++){
        const id="cup-"+key+"-"+year+"-"+stage+"-"+i+"-"+(j+1),row=rows.find(r=>r[4]===id);
        if(!row||row[6]!==stage+"-"+i||row[7]!==j+1||row[1]!==pair[j?1:0]||row[2]!==pair[j?0:1]||!seasonDate(row[0])||row[0]<year+"-08-01"||row[0]>(year+1)+"-07-20"||j&&row[0]<=games[0][0])throw Error("Invalid playoff fixture identity");
        seen.add(id);games.push(row);
        const m=state.matches[id];if(!m)continue;
        if(row[0]>clock.date||!Number.isInteger(m.homeGoals)||!Number.isInteger(m.awayGoals)||Math.min(m.homeGoals,m.awayGoals)<0||m.winner&&!pair.includes(m.winner)||m.shootout&&(!(Array.isArray(m.shootout)&&m.shootout.length===2&&m.shootout.every(n=>Number.isInteger(n)&&n>=0)&&m.shootout[0]!==m.shootout[1])||key==="promotion-esp"))throw Error("Invalid playoff score");
        if(j<legs-1&&(m.winner||m.aggregateWinner))throw Error("Premature playoff winner");
      }
      if(games.every(r=>state.matches[r[4]])){
        const m=state.matches[games.at(-1)[4]],winner=worldPlayoffWinnerFromResults(state,games);
        if(!winner||m.winner!==winner||legs===2&&m.aggregateWinner!==winner)throw Error("Invalid playoff winner");
        if(stage==="final")lastWinner=winner;
      }
    }
    priorComplete=rows.every(r=>state.matches[r[4]]);
  }
  if(seen.size!==state.fixtures.length||Object.keys(state.matches).some(id=>!seen.has(id))||(state.winner??null)!==(lastWinner??null)||clock.atEnd&&!lastWinner)throw Error("Incomplete promotion playoff");
}
function worldMovementPlan({members,rankings,playoffs,managedClub,sourceYear}){
  const next=Object.fromEntries(Object.entries(members).map(([id,clubs])=>[id,clubs.slice()]));
  const changes=[],coverage={};
  for(const [top,lower] of Object.entries(worldPromotionPairs)){
    const topRank=rankings[top],lowerRank=rankings[lower],playoff=playoffs[worldPlayoffKeys[lower]];
    const valid=Array.isArray(topRank)&&Array.isArray(lowerRank)&&topRank.length===members[top]?.length&&lowerRank.length===members[lower]?.length&&topRank.every(c=>members[top].includes(c))&&lowerRank.every(c=>members[lower].includes(c))&&new Set(topRank).size===topRank.length&&new Set(lowerRank).size===lowerRank.length;
    if(!valid||!playoff?.winner){coverage[top]="deferred: no completed two-tier sporting record";continue;}
    const {automatic,seeds}=worldPromotionSeeds(lower,lowerRank);
    if(!seeds.includes(playoff.winner)||JSON.stringify(automatic)!==JSON.stringify(playoff.automatic)||JSON.stringify(seeds)!==JSON.stringify(playoff.seeds))throw Error("Promotion playoff does not match final table");
    const promoted=[...automatic,playoff.winner],relegated=topRank.slice(-3);
    next[top]=[...topRank.filter(c=>!relegated.includes(c)),...promoted];
    next[lower]=[...lowerRank.filter(c=>!promoted.includes(c)),...relegated];
    promoted.forEach((club,i)=>changes.push({club,from:lower,to:top,reason:i===2?"playoff":"automatic"}));
    relegated.forEach(club=>changes.push({club,from:top,to:lower,reason:"relegation"}));
    coverage[top]="complete";
  }
  // Also reconcile a conflict inherited from a legacy fixed-promotion save.
  // The replacement is a transparent admission, not a claimed third-tier result.
  const lower="segunda-division";
  for(const [reserve,parent] of Object.entries(worldReserveParents)){
    if(!next[lower]?.includes(reserve)||!next[lower].includes(parent))continue;
    const occupied=new Set(Object.values(next).flat());
    const replacement=worldBoundaryCandidates.find(c=>!occupied.has(c));
    if(!replacement)throw Error("No sourced reserve vacancy replacement");
    next[lower]=next[lower].filter(c=>c!==reserve).concat(replacement);
    changes.push({club:reserve,from:lower,to:worldOutsideLeague,reason:"parent relegation"},{club:replacement,from:worldOutsideLeague,to:lower,reason:"modeled vacancy admission"});
  }
  const membership=buildWorldMembership(Object.entries(next).map(([leagueId,clubs])=>({leagueId,clubs})));
  for(const [id,clubs] of Object.entries(next))if(clubs.length!==worldLeagueDefinition(id).clubCount)throw Error("Invalid next-season membership count");
  return {year:sourceYear,primary:membership.get(managedClub)??worldOutsideLeague,members:next,changes,coverage};
}
function worldMembershipSummary(plan,club){
  const move=plan?.changes?.find(r=>r.club===club);
  if(!move)return "";
  if(move.to===worldOutsideLeague)return club+" must drop below Segunda because its senior side was relegated. This career is preserved at the untracked third-tier boundary.";
  return club+(move.reason==="relegation"?" relegated to ":" promoted to ")+worldLeagueDefinition(move.to).name+(move.reason==="playoff"?" via the playoffs.":".");
}
// Save validation runs in both the launcher and career page without runtime
// rosters, network or simulation. Validate the actual previous-season
// sporting proof before accepting any changed managed primary identity.
function worldCompleteSourceMembers(members,scope=worldActiveLeagues){
  const next={...members};
  for(const id of scope)if(!next[id]){
    if(Object.hasOwn(worldScopedClubs,id))throw Error("Missing pinned league history: "+id);
    const original=careerLeagueCatalog.clubsFor(id);
    next[id]=worldSecondTier(id)?[...new Set([...original,...careerLeagueCatalog.clubsFor(worldTopFlight(id))])].filter(c=>!next[worldTopFlight(id)].includes(c)):original;
  }
  return next;
}
function worldAllowedMember(id,club){
  if(Object.hasOwn(worldScopedClubs,id))return worldScopedClubs[id].includes(club);
  const original=careerLeagueCatalog.leagueFor(club);
  return original?worldTopFlight(original.id)===worldTopFlight(id):worldBoundaryCandidates.includes(club)&&worldTopFlight(id)==="la-liga";
}
function worldValidateKnownMembers(members,requireFull=false,scope=worldActiveLeagues){
  for(const [id,clubs] of Object.entries(members)){
    const def=worldLeagueDefinition(id);
    if(!def?.enabled||clubs.length!==def.clubCount||clubs.some(c=>!worldAllowedMember(id,c)||id==="la-liga"&&worldReserveClub(c)))throw Error("Invalid club cohort: "+id);
  }
  buildWorldMembership(Object.entries(members).map(([leagueId,clubs])=>({leagueId,clubs})));
  if(requireFull){
    if(Object.keys(members).length!==scope.length)throw Error("Missing current world league");
    for(const [reserve,parent] of Object.entries(worldReserveParents))if(members["segunda-division"].includes(reserve)&&members["segunda-division"].includes(parent))throw Error("Reserve and parent share a division");
  }
}
function validateMovementSave(save,originalId){
  const {opening,clock,world,archive}=save,scope=worldPinnedLeagues(world),primary=world.primaryLeagueId,year=world.year,club=save.managedClub??originalManagedClub;
  const primaryClubs=worldClubList(opening.table.map(r=>r[0]));
  if(opening.leagueId!==undefined&&opening.leagueId!==primary)throw Error("Invalid saved primary identity");
  const standingsClubs=worldClubList(save.league.standings.map(r=>r[0]));
  if(!primaryClubs.every(c=>standingsClubs.includes(c)))throw Error("Invalid managed standings membership");
  const pairs=new Set();
  for(const row of [...opening.fixtures,...opening.realResults]){
    const [date,h,a]=row,pair=JSON.stringify([h,a]);
    if(!seasonDate(date)||h===a||!primaryClubs.includes(h)||!primaryClubs.includes(a)||pairs.has(pair))throw Error("Invalid primary fixture pairing");
    pairs.add(pair);
  }
  const members={[primary]:primaryClubs},rankings={};
  for(const r of world.current){const l=r.ledger;members[l.leagueId]=l.clubs;if(l.scores.every(s=>s!==null))rankings[l.leagueId]=worldMovementRanking(worldRank(l,r.deciders));}
  if(save.league.standings.every(([,r])=>r.played===2*(primaryClubs.length-1))){
    // Primary detailed reports are still packed for player snapshots, but the
    // scoreline/label is already available to verify league sporting order.
    const matches=opening.realResults.map(r=>r.slice(1));
    for(const [,r] of save.league.reports){const m=/^(.*?) (\d+)–(\d+) (.+)$/.exec(r.label);if(r.scoreline)matches.push(r.scoreline);else if(m)matches.push([m[1],m[4],+m[2],+m[3]]);}
    rankings[primary]=worldMovementRanking(applyLeagueDeciders(worldDomesticRank(primary,save.league.standings.map(r=>r[1]),matches),opening.leagueDeciders));
  }
  const transition=opening.transition;
  worldValidateKnownMembers(members,Boolean(transition),scope);
  for(const [id,key] of Object.entries(worldPlayoffKeys))if(opening.cups?.[key]){
    if(!rankings[id])throw Error("Playoff before complete regular season");
    validatePromotionPlayoff(opening.cups[key],id,year,clock,members[id],rankings[id]);
  }
  if(!transition){if(primary!==originalId)throw Error("Missing managed promotion proof");return;}
  if(!archive||archive.year!==year-1||transition.year!==year-1||transition.from!==(archive.leagueId??originalId)||transition.to!==primary)throw Error("Invalid previous season movement identity");
  const previousId=transition.from;
  const previousMembers={[previousId]:archive.table.map(r=>r[0])},previousRanks={[previousId]:archive.table.map(r=>r[0])};
  for(const r of world.history.filter(r=>r.ledger.year===year-1)){
    const l=r.ledger;if(previousMembers[l.leagueId])throw Error("Duplicate historical league");
    previousMembers[l.leagueId]=l.clubs;previousRanks[l.leagueId]=worldMovementRanking(worldRank(l,r.deciders));
  }
  for(const [id,key] of Object.entries(worldPlayoffKeys))if(archive.cups?.[key]){
    if(!previousRanks[id])throw Error("Missing archived playoff league");
    validatePromotionPlayoff(archive.cups[key],id,year-1,{date:year+"-07-20",atEnd:true},previousMembers[id],previousRanks[id]);
  }
  const proven=worldMovementPlan({members:worldCompleteSourceMembers(previousMembers,scope),rankings:previousRanks,playoffs:archive.cups??{},managedClub:club,sourceYear:year-1});
  if(proven.primary!==primary||JSON.stringify(proven.changes)!==JSON.stringify(transition.changes)||JSON.stringify(proven.coverage)!==JSON.stringify(transition.coverage))throw Error("Unproven club movement");
  for(const id of scope)if(JSON.stringify([...proven.members[id]].sort())!==JSON.stringify([...members[id]].sort()))throw Error("Invalid promoted/relegated cohort: "+id);
}
