// Estimated ceiling bands on the December-calibrated overall scale.
function academyPotentialTier(ceiling){
  if(!Number.isFinite(ceiling))return {key:"unknown",label:"Unknown"};
  if(ceiling>=93)return {key:"generational",label:"Generational"};
  if(ceiling>=87)return {key:"world-class",label:"World class"};
  if(ceiling>=79)return {key:"starter",label:"First-team starter"};
  if(ceiling>=72)return {key:"rotation",label:"Rotation"};
  return {key:"reserve",label:"Reserve"};
}

function academyPotentialTag(ceiling){
  const tier=academyPotentialTier(ceiling),tag=document.createElement("span");
  tag.className="potential-tier";
  tag.dataset.tier=tier.key;
  tag.textContent=tier.label;
  tag.title="Estimated career ceiling. Playing time and development affect whether this level is reached.";
  return tag;
}

// Career-local intake and retirement. These never rewrite the source rosters.
const retiredClub={id:"career-retired",name:"Retired"};
const generationState=restoredSeason?.generations??{intakes:{},academy:[],market:[],retired:{},changedClubs:{},summers:{}};
for(const key of ["intakes","retired","changedClubs","summers"])generationState[key]??={};
generationState.academy??=[];generationState.market??=[];
const generationPlayerKey=(player,club)=>fitnessIdentity(player,club);
function generationRetired(player,club){
  if(!player)return false;
  if(player.currentClubId===retiredClub.id)return true;
  return Boolean(generationState.retired[generationPlayerKey(player,club)]);
}
function generationChangedClub(club){return Boolean(generationState.changedClubs[marketCanonicalClub(club)]);}
function generationRegion(club){
  const league=club===managedClub?careerLeagueName:otherSquadLeague(club);
  return ({"La Liga":"ES","Segunda División":"ES","Ligue 1":"FR","Bundesliga":"DE","Serie A":"IT","Primeira Liga":"PT","Eredivisie":"NL",...(careerManagesPinned?{"Liga Portugal":"PT"}:{})})[league]??"GB";
}
function generationAcademyQuality(club,roster){
  const best=roster.map(p=>playerImpact(p,club)).sort((a,b)=>b-a).slice(0,11);
  return generationClamp(((best.reduce((n,x)=>n+x,0)/Math.max(1,best.length))-.72)/.55,.15,.9);
}
function newCareerProspect(club,year,index,quality,position,names){
  const player=youthProspect(careerId,club,year,index,generationRegion(club),quality,position,names);
  const id="academy-"+year+"-"+encodeURIComponent(valuationClub(club))+"-"+index;
  // New academy potential also obeys the career skill trial ceiling.
  player.academyPotential=Math.max(player.academyAbility,Math.min(player.academyPotential,developmentRound(careerSkillModel.interpolateCurve(94,trialDevelopmentCurve(player.position),true))));
  const valueEur=Math.round(Math.max(100000,1e7*(2**((player.academyAbility-.66)/.19)-1))/50000)*50000;
  return {...player,id,fitnessIdentityKey:id,originalClub:club,valueEur,
    careerContract:{expiry:(year+3)+"-06-30",weeklyGbp:Math.round(1000+valueEur*.0004)}};
}
function seedAcademyDevelopment(player){
  const key=player.fitnessIdentityKey;
  careerDevelopmentState.players[key]??=[player.academyAbility,player.academyPotential,null,0,0];
}
function ensureAcademyIntake(year){
  if(generationState.intakes[year])return false;
  const roster=managedPlayers(),names=new Set([...snapshot.players,...generationState.academy,...generationState.market.filter(p=>p.originalClub===managedClub)].map(p=>p.name));
  const quality=generationAcademyQuality(managedClub,roster);
  const positions=youthPositionDeficits(roster);
  // An intake is small; a manager always has the opportunity to address a critical goalkeeper gap.
  const roles=positions.slice(0,4);
  while(roles.length<4)roles.push(null);
  for(let index=0;index<4;index++){
    const p=newCareerProspect(managedClub,year,index,quality,roles[index],names);names.add(p.name);
    generationState.academy.push(p);seedAcademyDevelopment(p);
  }
  generationState.intakes[year]=true;
  return true;
}
function syncGenerationMarket(){
  const ids=new Set(marketPlayers.map(p=>p.marketId));
  for(const entry of generationState.market){
    const id="academy-"+entry.id;
    if(ids.has(id))continue;
    const club=entry.originalClub;
    marketPlayers.push({...entry,club,league:club===managedClub?careerLeagueName:otherSquadLeague(club),marketId:id,...(club===managedClub?{careerPlayerId:entry.id}:{})});
    ids.add(id);
  }
}
function recordRetirement(player,club,year){
  const key=generationPlayerKey(player,club);
  if(generationState.retired[key])return false;
  generationState.retired[key]={name:player.name,club,year,position:player.position};
  for(const record of snapshot.players){
    if(generationPlayerKey(record,managedClub)!==key)continue;
    record.currentClubId=retiredClub.id;
    for(const offer of transferMarketState.offers)if(offer.playerId===record.id&&offer.status==="pending"){offer.status="withdrawn";offer.reason="Player retired";}
  }
  if(!snapshot.clubs.some(c=>c.id===retiredClub.id))snapshot.clubs.push(retiredClub);
  generationState.changedClubs[club]=true;
  return true;
}
function generationRetirementAge(player,club,date){
  let birth=valuationBirthDate(player,club);
  // Some legacy senior squad records omit a date that is present on the
  // exact matched transfer/profile record. Use the same verified age source.
  if(!birth&&club===managedClub&&player.currentClubId===managedClubId&&player.id){
    const profile=squadProfilePlayer(encodeURIComponent(player.id));
    if(profile)birth=valuationBirthDate(profile,profile.club??club);
  }
  return calculatePlayerAge(birth,date);
}
function generationRetirementCheck(player,club,year,shares){
  if(generationRetired(player,club)||realWorldLoanInfo(player,club))return false;
  const date=year+"-07-01",age=generationRetirementAge(player,club,date);
  if(age==null||age<33)return false;
  const key=generationPlayerKey(player,club),contract=player.careerContract?.expiry??(scoutingReady?contractExpiryForOffers(playerContractEnd({...player,club})):lookupPlayerMarketData({...player,club},valuationContractDates));
  return shouldRetirePlayer({age,position:player.position,ability:playerImpact(player,club),
    share:shares.get(key)??null,contractExpiring:Boolean(contract&&contract<date)},careerId+"|"+key+"|"+year);
}
function generationPlayingShares(){
  const minutes=new Map(),games=new Map();
  for(const report of reports.values())for(const [club,lineup] of report.lineups??[]){
    games.set(club,(games.get(club)??0)+1);
    const subs=report.teamSheets?.[club]?.subs??[];
    for(const p of lineup){const key=generationPlayerKey(p,club);minutes.set(key,(minutes.get(key)??0)+(subs.find(s=>substitutionKey(s.out)===substitutionKey(p))?.minute??90));}
    for(const sub of subs){const key=generationPlayerKey(sub.in,club);minutes.set(key,(minutes.get(key)??0)+90-sub.minute);}
  }
  const result=new Map();
  for(const [club,count] of games)if(count>=6)for(const p of club===managedClub?managedPlayers():marketCpuRoster(club)){
    const key=generationPlayerKey(p,club);result.set(key,generationClamp((minutes.get(key)??0)/(count*90),0,1));
  }
  return result;
}
function advanceGenerationSummer(){
  const year=seasonYear+1;
  if(generationState.summers[year])return false;
  const shares=generationPlayingShares(),retirements=[];
  for(const p of managedPlayers())if(generationRetirementCheck(p,managedClub,year,shares)&&recordRetirement(p,managedClub,year))retirements.push(p.name);
  // Free agents must also eventually leave the active transfer market.
  for(const p of snapshot.players.filter(p=>p.currentClubId===freeAgentClub.id))if(generationRetirementCheck(p,managedClub,year,shares))recordRetirement(p,managedClub,year);
  const clubs=new Set([...careerWorldMembership.keys(),...standings.keys(),...(seasonOpening.relegated??[]),...historicalPromotionClubs,
    ...europeanKeys.flatMap(key=>seasonOpening[key]?.clubs??[]),...Object.keys(leagueRosters),...marketArchiveClubs.keys(),
    ...Object.keys(transferMarketState.externalRosters),...Object.values(seasonOpening.cups??{}).flatMap(c=>c.clubs??[]),...careerMarketLeagueCatalog.clubs()].map(marketCanonicalClub));
  for(const club of clubs){
    if(club===managedClub||!expansionGenerationAllowed(club))continue;
    const marketRoster=marketCpuRoster(club);
    // Match-only anonymous slots must never be persisted as academy players.
    if(p2ExternalEnabled&&!p2HasPrimaryClub(club)&&!marketRoster.length)continue;
    const roster=marketRoster.length?marketRoster:cupRosterFor(club);
    if(roster.length<11)continue;
    const quality=generationAcademyQuality(club,roster),leaving=roster.filter(p=>generationRetirementCheck(p,club,year,shares));
    recordForcedReplacementDepartures(club,leaving,"Retirement");
    for(const p of leaving)recordRetirement(p,club,year);
    const remaining=roster.filter(p=>!generationRetired(p,club));
    const deficits=youthPositionDeficits(remaining);
    // Keep teams competitive, without building bloated squads.
    const count=Math.max(leaving.length,deficits.length,Math.min(2,Math.max(0,24-remaining.length)));
    if(!count&&!leaving.length)continue;
    const actual=marketExternalRoster(club,true)??(transferMarketState.externalRosters[club]=roster.slice());
    actual.splice(0,actual.length,...remaining);
    const names=new Set([...remaining,...generationState.market.filter(p=>p.originalClub===club)].map(p=>p.name));
    const roles=[...deficits,...leaving.map(p=>p.position)];
    for(let i=0;i<count;i++){
      const p=newCareerProspect(club,year,i,quality,roles[i],names);names.add(p.name);seedAcademyDevelopment(p);
      actual.push(p);generationState.market.push(p);
    }
    generationState.changedClubs[club]=true;
  }
  // Prospects develop slowly in the academy; senior minutes remain more valuable.
  for(const p of generationState.academy){
    seedAcademyDevelopment(p);
    const entry=careerDevelopmentState.players[p.id],room=Math.max(0,entry[1]-entry[0]);
    entry[0]=Math.round(Math.min(entry[1],entry[0]+room*(.08+.06*generationDraw(p.id,String(year))))*1000)/1000;
  }
  ensureAcademyIntake(year);
  // Academy players age out at 20; a promoted player remains in the senior squad.
  generationState.academy=generationState.academy.filter(p=>calculatePlayerAge(p.birthDate,year+"-07-01")<20);
  generationState.summers[year]={retirements};
  reconcileSavedLineupForRosterChange();
  syncGenerationMarket();
  renderGenerationNotice();
  return true;
}
function reconcileSummerRetirementLimits(){
  // Reopening an old save during an already-open summer may have missed the
  // annual retirement pass. Repair mandatory retirements only, not rolls for
  // ordinary players. Never take a player out of a match or midseason squad.
  if(active||careerComplete()||activeTransferWindow()!=="summer")return false;
  const year=atEnd?seasonYear+1:seasonYear,date=year+"-07-01";
  const retired=[];
  for(const p of managedPlayers()){
    if(realWorldLoanInfo(p,managedClub)||activeIncomingLoanForPlayer(p)||signedInCurrentWindow(p))continue;
    const already=generationRetired(p,managedClub);
    const age=generationRetirementAge(p,managedClub,date);
    if(!already&&(age==null||age<retirementAgeLimit(p.position)))continue;
    if(already){
      // A legacy snapshot may still hold a player already marked retired.
      p.currentClubId=retiredClub.id;
    }else if(!recordRetirement(p,managedClub,year))continue;
    retired.push(p.name);
  }
  if(!retired.length)return false;
  if(!snapshot.clubs.some(c=>c.id===retiredClub.id))snapshot.clubs.push(retiredClub);
  generationState.summerCorrections??={};
  generationState.summerCorrections[year]=[...new Set([...(generationState.summerCorrections[year]??[]),...retired])];
  reconcileSavedLineupForRosterChange();
  return true;
}
function renderGenerationNotice(){
  const note=document.querySelector("#retirement-notice");
  if(!note)return;
  const year=atEnd?seasonYear+1:seasonYear;
  const names=[...new Set([...(generationState.summers[year]?.retirements??[]),...(generationState.summerCorrections?.[year]??[])])];
  note.hidden=!names.length;
  note.textContent=names.length?"Retired at the end of last season: "+names.join(", ")+".":"";
}
async function promoteAcademyPlayer(id){
  if(active||running)return false;
  const index=generationState.academy.findIndex(p=>p.id===id);
  if(index<0)return false;
  const p=generationState.academy[index],record={...p,currentClubId:managedClubId,parentClubId:null,academyPromotedAt:atEnd&&activeTransferWindow()==="summer"?marketToday():iso(simulationDate)};
  generationState.academy.splice(index,1);snapshot.players.push(record);generationState.market.push(p);seedAcademyDevelopment(p);
  // Promotion populates genuine reserves; it must not overwrite a saved XI.
  const undo=reconcileSavedLineupForRosterChange();
  if(!await storeSeason()){
    undo();generationState.market.pop();snapshot.players.pop();generationState.academy.splice(index,0,p);return false;
  }
  syncGenerationMarket();render();renderAcademy();return true;
}
async function releaseAcademyPlayer(id){
  if(active||running)return false;
  const index=generationState.academy.findIndex(p=>p.id===id);if(index<0)return false;
  const p=generationState.academy[index];if(!confirm("Release "+p.name+" from the academy?"))return false;
  generationState.academy.splice(index,1);
  if(!await storeSeason()){generationState.academy.splice(index,0,p);return false;}
  renderAcademy();return true;
}
function renderAcademy(){
  const year=atEnd&&activeTransferWindow()==="summer"?seasonYear+1:seasonYear;
  const old=Boolean(generationState.intakes[year]),fresh=ensureAcademyIntake(year);
  if(fresh&&!old)storeSeason();
  const date=atEnd&&activeTransferWindow()==="summer"?marketToday():iso(simulationDate);
  document.querySelector("#academy-status").textContent=generationState.academy.length+" prospects · Annual fictional intake · "+careerSeasonLabel(year);
  const list=document.querySelector("#academy-prospects");
  const players=[...generationState.academy].sort((a,b)=>b.academyPotential-a.academyPotential);
  list.replaceChildren(...players.map(p=>{
    const card=tlElement("article","academy-card"),entry=careerDevelopmentState.players[p.id]??[p.academyAbility,p.academyPotential];
    const ability=developmentDisplay(entry[0],p.position),ceiling=developmentDisplay(entry[1],p.position);
    card.append(tlElement("strong","",p.name),tlElement("small","source",(specificPositions[p.primaryPosition]?.[0]??positions[p.position])+" · Age "+(calculatePlayerAge(p.birthDate,date)??"—")+" · "+p.nationality));
    const ratings=tlElement("div","academy-ratings");ratings.append(tlElement("span","","OVR "+ability),tlElement("span","","Potential "+ceiling),academyPotentialTag(ceiling));card.append(ratings);
    const actions=tlElement("div","academy-actions");const promote=tlElement("button","primary","Promote"),release=tlElement("button","","Release");promote.type=release.type="button";
    promote.disabled=release.disabled=Boolean(active||running);
    promote.addEventListener("click",async()=>{if(!await promoteAcademyPlayer(p.id))document.querySelector("#academy-feedback").textContent="Promotion could not be saved.";else document.querySelector("#academy-feedback").textContent=p.name+" promoted to your senior squad.";});
    release.addEventListener("click",()=>releaseAcademyPlayer(p.id));actions.append(promote,release);card.append(actions);return card;
  }));
  if(!players.length)list.append(tlElement("p","source","No prospects currently in your academy. The next intake arrives in summer."));
  renderGenerationNotice();
}
