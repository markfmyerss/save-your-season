// Career-owned CPU contract lifecycle. Opening sources are never rewritten.
function cpuContractFromRoster(player){
  if(!player || !player.marketId)return player?.careerContract??null;
  const club=currentMarketClub(player);
  if(club===freeAgentClub.name||club===retiredClub.name)return null;
  if(club===managedClub)return careerMarketPlayer(player)?.careerContract??player.careerContract??null;
  const roster=marketCpuRoster(club),index=marketRosterPlayerIndex(roster,player);
  return index>=0?roster[index].careerContract??null:player.careerContract??null;
}
function cpuContractSource(player,club){
  return {...player,club:player.originalClub??player.valuationSourceClub??club,marketId:undefined};
}
function cpuOpeningContractExpiry(player,club){
  const source=cpuContractSource(player,club);
  if(p2ExternalEnabled&&player.p2ExternalKey)return contractExpiryForOffers(sourcePlayerContractEnd(source));
  return contractExpiryForOffers(sourcePlayerContractEnd(source))
    ??lookupPlayerMarketData(source,valuationContractDates);
}
function cpuNewContract(player,source,destination,date,priorWage=null){
  const age=calculatePlayerAge(valuationBirthDate(player,source),date)??26;
  const value=careerValuationEur(player,source);
  const old=priorWage??sourcePlayerWeeklyWage(cpuContractSource(player,source)).pounds??25000;
  const estimate=estimateWeeklyWageGbp({...player,club:destination,valueEur:value??player.valueEur});
  const years=age>=35?1:age>=32?2:age>=29?3:age<=25?4+(marketRandom(fitnessIdentity(player,source)+date+"term")>.60?1:0):4;
  const year=Number(date.slice(0,4));
  return {expiry:(year+years)+"-06-30",
    weeklyGbp:Math.max(1000,Math.round(Math.max(old,Math.min(old*1.25,estimate))/500)*500)};
}
function cpuContractSnapshotOwner(player,from,to,contract){
  // A formerly managed player retains its saved profile and identity.
  const record=snapshot.players.find(p=>p.currentClubId!==managedClubId&&p.id===player.id&&sameLoanPlayer(p,player));
  if(!record)return;
  const id=to===freeAgentClub.name?freeAgentClub.id:"outgoing:"+to;
  if(!snapshot.clubs.some(c=>c.id===id))snapshot.clubs.push({id,name:to});
  record.currentClubId=id;
  if(contract)record.careerContract=contract;else delete record.careerContract;
}
function cpuContractMove(player,club,destination,date,reason,contract){
  const managedOrigin=outgoingDeals.find(d=>d.player?.id===player.id)?.player;
  const origin=player.originalClub??player.valuationSourceClub??managedOrigin?.originalClub??managedOrigin?.valuationSourceClub??(managedOrigin?managedClub:club);
  const receipt={...player,originalClub:origin,fitnessIdentityKey:fitnessIdentity(player,club),
    primaryPosition:primaryPosition(player,player.originalClub??club),valueEur:careerValuationEur(player,club)??player.valueEur};
  if(contract)receipt.careerContract=contract;else {receipt.releasedFrom=club;receipt.releaseDate=date;delete receipt.careerContract;}
  transferMarketState.cpuMoves.push({key:marketPlayerKey(receipt,origin),name:player.name,player:receipt,originalClub:origin,
    transfermarktId:player.transfermarktId,from:club,to:destination,fee:0,date,sequence:nextTransferDealSequence(),
    windowKey:marketWindowKey(),reason,kind:destination===freeAgentClub.name?"release":"free-signing"});
  cpuContractSnapshotOwner(player,club,destination,contract);
  return receipt;
}
function reviewCpuContracts(){
  if(active||careerComplete()||activeTransferWindow()!=="summer")return false;
  const year=marketWindowYear()+1,date=year+"-07-01";
  const reviews=transferMarketState.cpuContractReviews??={};
  if(reviews[year])return false;
  const shares=generationPlayingShares(),summary={renewed:0,released:0,estimated:0,newDeals:0,migrated:0};
  const clubs=new Set([...standings.keys(),...Object.keys(careerRosters),...Object.keys(leagueRosters),
    ...marketArchiveClubs.keys(),...Object.keys(transferMarketState.externalRosters),...Object.keys(europeanClubData),...careerMarketLeagueCatalog.clubs()].map(marketCanonicalClub));
  for(const club of clubs){
    if(club===managedClub||!expansionLifecycleAllowed(club)||marketCpuRoster(club).length<11)continue;
    const roster=marketExternalRoster(club,true);
    if(!roster?.length)continue;
    const eligible=roster.filter(p=>(!p2ExternalEnabled||!p.p2ExternalMatchOnly)&&!generationRetired(p,club)&&!realWorldLoanInfo(p,club)&&
      !activeCareerLoanForMarketPlayer({...p,club})&&!outgoingDeals.some(d=>d.kind==="loan"&&!d.returned&&!d.converted&&d.player.id===p.id));
    const ranked=roster.map(p=>({p,ovr:developmentDisplay(playerImpact(p,club),p.position)})).sort((a,b)=>b.ovr-a.ovr);
    const standard=ranked[Math.min(10,ranked.length-1)]?.ovr??75;
    const wages=eligible.map(p=>sourcePlayerWeeklyWage(cpuContractSource(p,club)).pounds??25000).sort((a,b)=>b-a);
    const topWage=wages[Math.min(4,wages.length-1)]??25000;
    const expiring=[];
    for(const p of eligible){
      const expiry=p.careerContract?.expiry??cpuOpeningContractExpiry(p,club);
      const moved=cpuPlayerMovedThisWindow({...p,club})||outgoingDeals.some(d=>d.kind==="sale"&&d.player?.id===p.id&&d.window==="summer"&&d.year===marketWindowYear());
      if(moved&&(!p.careerContract||expiry<date)){
        p.careerContract=cpuNewContract(p,club,club,date);cpuContractSnapshotOwner(p,club,club,p.careerContract);summary.newDeals++;continue;
      }
      if(!expiry){
        if(expansionClubPolicy(club)&&p.expansionProfileVersion&&!expansionUsesEstimates())continue; // no guessed opening term under verified-only
        const draw=generationDraw(careerId+"|"+fitnessIdentity(p,club),"opening-contract");
        const age=calculatePlayerAge(valuationBirthDate(p,club),date)??26;
        p.careerContract={expiry:(year+1+Math.floor(draw*(age>=32?2:4)))+"-06-30",weeklyGbp:sourcePlayerWeeklyWage(cpuContractSource(p,club)).pounds??25000};
        summary.estimated++;continue;
      }
      // A pre-update save may still carry opening source dates from several
      // seasons ago. Those players have already remained at their clubs in
      // this career: infer an intervening renewal rather than replaying years
      // of missed departures all at once. Current-year expiries and explicit
      // career agreements still go through the ordinary decision below.
      if(!p.careerContract&&expiry<(year-1)+"-07-01"){
        p.careerContract=cpuNewContract(p,club,club,date);
        cpuContractSnapshotOwner(p,club,club,p.careerContract);summary.migrated++;continue;
      }
      if(expiry<date)expiring.push(p);
    }
    // Retain the strongest players first; weaker/older and expensive fringe
    // players are more likely to leave, unless the club needs basic cover.
    const leaving=[],remaining=roster.filter(p=>!generationRetired(p,club));
    for(const p of expiring.sort((a,b)=>playerImpact(b,club)-playerImpact(a,club))){
      const ovr=developmentDisplay(playerImpact(p,club),p.position),age=calculatePlayerAge(valuationBirthDate(p,club),date)??26;
      const rank=ranked.findIndex(row=>row.p===p),share=shares.get(fitnessIdentity(p,club))??(rank<11?.72:rank<20?.32:.10);
      const wage=sourcePlayerWeeklyWage(cpuContractSource(p,club)).pounds??25000;
      const key=careerId+"|"+fitnessIdentity(p,club)+"|"+year;
      const core=rank<11||ovr>=standard+2;
      const positionCount=remaining.filter(x=>x.position===p.position&&!leaving.includes(x)).length;
      const floor=({GK:2,DEF:5,MID:4,FWD:3})[p.position]??2;
      const mustKeep=remaining.length-leaving.length<=19||positionCount<=floor;
      const clubHistory=historicalClubStature(club,standard);
      const ambition=(ovr>=85&&age<31&&clubHistory<82)? .11:0;
      const probability=Math.max(.12,Math.min(.97,(core?.88:.55)+.24*(share-.35)+Math.max(-.20,Math.min(.15,(ovr-standard)*.025))-(age>=34?.23:age>=31?.10:0)-(wage>topWage*1.25&&!core?.18:0)-ambition));
      if(mustKeep||generationDraw(key,"renewal")<probability){
        p.careerContract=cpuNewContract(p,club,club,date,wage);cpuContractSnapshotOwner(p,club,club,p.careerContract);summary.renewed++;
      }else leaving.push(p);
    }
    recordForcedReplacementDepartures(club,leaving,"Contract expiry");
    for(const p of leaving){
      cpuContractMove(p,club,freeAgentClub.name,date,"Contract expired",null);
      roster.splice(roster.indexOf(p),1);summary.released++;
    }
    if(leaving.length)generationState.changedClubs[club]=true;
  }
  // Free agents not recruited in previous seasons still age and can retire.
  const latest=cpuAvailableFreeAgents();
  for(const p of latest)if(generationRetirementCheck(p,p.originalClub,year,shares))recordRetirement(p,p.originalClub,year);
  reviews[year]=summary;
  if(scoutingReady){syncCpuMarketRecords();renderMarketClubFilter();}
  return true;
}
function cpuAvailableFreeAgents(){
  const latest=new Map();
  for(const move of transferMarketState.cpuMoves)latest.set(move.key,move);
  const released=[...latest.values()].filter(m=>m.kind==="release"&&m.player)
    .map(m=>({...m.player,club:m.originalClub??m.from}));
  // Managed releases use snapshot ownership; avoid duplicating CPU release records.
  for(const p of snapshot.players.filter(p=>p.currentClubId===freeAgentClub.id)){
    if(released.some(x=>sameLoanPlayer(x,p)&&(x.id===p.id||fitnessIdentity(x,x.club)===fitnessIdentity(p,managedClub))))continue;
    const origin=p.originalClub??p.valuationSourceClub??managedClub;
    released.push({...p,club:origin,originalClub:origin,careerPlayerId:p.id,fitnessIdentityKey:fitnessIdentity(p,managedClub),releasedFrom:managedClub});
  }
  return released.filter(p=>(!p2ExternalEnabled||p2TransferCandidate(p))&&currentMarketClub(p)===freeAgentClub.name&&!generationRetired(p,p.club));
}
function recruitCpuFreeAgents(contexts,date){
  const candidates=cpuAvailableFreeAgents().sort((a,b)=>marketRandom(a.name+date)-marketRandom(b.name+date)).slice(0,30);
  const completed=[];
  for(const ctx of contexts.slice().sort((a,b)=>marketRandom(a.club+date)-marketRandom(b.club+date)).slice(0,18)){
    if(completed.length>=3||ctx.roster.length>=30)continue;
    const viable=candidates.map(p=>{
      if(ctx.roster.some(x=>sameLoanPlayer(x,p))||p.releasedFrom===ctx.club&&p.releaseDate?.slice(0,4)===date.slice(0,4))return null;
      const ability=playerImpact(p,p.originalClub),age=calculatePlayerAge(valuationBirthDate(p,p.originalClub),date)??26;
      const candidate={player:p,ability,age,ovr:developmentDisplay(ability,p.position)};
      const fit=formationRecruitmentFit(p,freeAgentClub.name,ctx,candidate,"free");
      if(!fit||fit.score<.48||fit.wage>Math.min(ctx.wageCap,ctx.wageRoom)||!replacementBudgetAllows(ctx,fit,0))return null;
      const contract=cpuNewContract(p,p.originalClub,ctx.club,date,fit.wage);
      if(contract.weeklyGbp>Math.min(ctx.wageCap,ctx.wageRoom))return null;
      const decision=assessCareerTransferPreference(p,preferenceClubContext(freeAgentClub.name),ctx,fit,{offerWage:contract.weeklyGbp});
      return decision.willing?{p,fit,contract,score:fit.score+.10*decision.score}:null;
    }).filter(Boolean).sort((a,b)=>b.score-a.score);
    const pick=viable[0];if(!pick)continue;
    const roster=marketExternalRoster(ctx.club,true);if(!roster)continue;
    const receipt=cpuContractMove(pick.p,freeAgentClub.name,ctx.club,date,pick.fit.reason,pick.contract);
    roster.push(receipt);candidates.splice(candidates.indexOf(pick.p),1);
    refreshReplacementClub(ctx.club);completed.push({buyer:ctx.club,seller:freeAgentClub.name});
  }
  return completed;
}

