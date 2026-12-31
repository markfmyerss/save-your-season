// Market estimates evolve only at season end. The career stores one valuation per player identity,
// independent of actual transfer fees and the club the player subsequently joins.
const careerValuationState=restoredSeason?.transfers.valuations??{values:{},applied:{}};
careerValuationState.values??={};careerValuationState.applied??={};
const valuationBirthDates=new Map(typeof simulationPlayerBirthDates==="undefined"?[]:simulationPlayerBirthDates);
const valuationContractDates=new Map(typeof simulationPlayerContractDates==="undefined"?[]:simulationPlayerContractDates);
function seasonValuationIdentity(player,club){
  if(player.fitnessIdentityKey)return player.fitnessIdentityKey;
  const deal=player.currentClubId&&player.id?signedDealForCareerPlayer(player):null;
  const source=player.valuationSourceClub??deal?.player?.club??player.originalClub??player.club??club??managedClub;
  return statsIdentity(source,player.name);
}
function dynamicValuationEntry(player,club=player?.club){
  if(!player?.name)return null;
  return careerValuationState.values[seasonValuationIdentity(player,club)]??null;
}
function dynamicValuationEur(player,club){return numericMarketValue(dynamicValuationEntry(player,club)?.eur);}
function dynamicValuationDescription(player,club){
  const entry=dynamicValuationEntry(player,club);
  if(!entry)return "";
  const sign=entry.percent>0?"+":"";
  return (entry.percent?sign+entry.percent+"%":"Unchanged")+" · "+entry.year+"/"+String(entry.year+1).slice(-2)+" season review";
}
function valuationBirthDate(player,club){
  if(validContractDate(player.birthDate))return player.birthDate;
  if(p2OpeningEnabled&&(player.p2OpeningKey||player.p2ReviewedPersonId))return null; // do not restore a missing audited DOB from an alternate
  const deal=player.currentClubId&&player.id?signedDealForCareerPlayer(player):null;
  const source=player.valuationSourceClub??deal?.player?.club??player.originalClub??club;
  const record={name:player.name,club:source};
  return lookupPlayerMarketData(record,valuationBirthDates)??lookupPlayerMarketData(record,marketNegotiationFacts)?.birthDate??null;
}
const valueClamp=(n,min,max)=>Math.max(min,Math.min(max,n));
function seasonValuationChange({position,age,share,minutes,goals,assists,euroGoals,euroAssists,clubChange,contractDays,priorShare,abilityChange=0}){
  let delta=0;
  if(age!=null){
    const adjusted=age-(position==="GK"?3:0);
    delta+=adjusted<=20?.05:adjusted<=23?.03:adjusted<=27?0:adjusted<=30?-.02:adjusted<=33?-.05:-.09;
  }
  if(share!=null){
    delta+=valueClamp((share-.45)*.12,-.065,.06);
    if(priorShare!=null)delta+=valueClamp((share-priorShare)*.045,-.025,.025);
  }
  if(minutes>=450&&position!=="GK"){
    const expected=({FWD:.4,MID:.23,DEF:.08})[position]??.2;
    const rate=(goals+assists*.7)/(minutes/90);
    delta+=valueClamp((rate-expected)*.12,-.04,.10);
  }
  delta+=Math.min(.045,euroGoals*.008+euroAssists*.005);
  delta+=clubChange;
  delta+=valueClamp(abilityChange*.35,-.025,.025);
  if(contractDays!=null&&contractDays<=365)delta-=.025;
  return valueClamp(delta,-.18,.20);
}
function applySeasonValuations(){
  if(careerValuationState.applied[seasonYear]||!atEnd)return false;
  const matchCount=reports.size;
  if(!matchCount)return false; // A legacy save without simulated reports cannot support a review.
  trainingUpdate();
  const byId=new Map(snapshot.players.map(p=>[p.id,p]));
  const candidates=new Map(),statistics=new Map(),appearancesByClub=new Map(),cpuIdentityById=new Map();
  function canonical(player,club){
    const own=player.id&&byId.get(player.id);
    return own?seasonValuationIdentity(own,managedClub):player.id&&cpuIdentityById.get(player.id)||seasonValuationIdentity(player,club);
  }
  function stats(player,club){
    if(!player?.name)return null;
    const key=canonical(player,club);
    if(!statistics.has(key))statistics.set(key,{minutes:0,goals:0,assists:0,euroGoals:0,euroAssists:0,clubs:new Map()});
    return statistics.get(key);
  }
  function addCandidate(player,club,domestic){
    if(!player?.name||p2ExternalEnabled&&player.p2Anonymous)return;
    const own=player.id&&byId.get(player.id);
    const key=canonical(player,club),record=own??player;
    if(player.id&&!own&&!cpuIdentityById.has(player.id))cpuIdentityById.set(player.id,key);
    const old=candidates.get(key);
    if(!old||own||(!old.domestic&&domestic))candidates.set(key,{player:record,club,domestic});
  }
  for(const [club,roster] of Object.entries(careerRosters))if(club!==managedClub&&standings.has(club)){
    for(const p of roster)addCandidate(p,club,true);
    for(const p of simulationSquad(club))addCandidate(p,club,true);
  }
  for(const p of snapshot.players){
    const club=p.currentClubId===managedClubId?managedClub:snapshot.clubs.find(c=>c.id===p.currentClubId)?.name;
    if(club&&club!==freeAgentClub.name)addCandidate(p,club,standings.has(club));
  }
  // Every materialized market squad ages, including clubs without simulated
  // domestic fixtures. Unknown minutes remain unknown (neutral development).
  const externalClubs=new Set([...Object.keys(europeanClubData),...Object.keys(leagueRosters),
    ...marketArchiveClubs.keys(),...Object.keys(transferMarketState.externalRosters),...careerMarketLeagueCatalog.clubs()].map(marketCanonicalClub));
  for(const club of externalClubs)if(club!==managedClub&&!standings.has(club)){
    for(const p of marketCpuRoster(club))addCandidate(p,club,false);
  }
  // Use only matches that actually happened in this career; no assumed minutes for real opening results.
  for(const report of reports.values()){
    for(const [club,lineup] of report.lineups??[]){
      appearancesByClub.set(club,(appearancesByClub.get(club)??0)+1);
      const subs=report.teamSheets?.[club]?.subs??[];
      for(const p of lineup){
        const row=stats(p,club);
        const out=subs.find(s=>s.out&&(s.out.id&&s.out.id===p.id||valuationKey(s.out.name)===valuationKey(p.name)));
        const mins=out?valueClamp(out.minute??60,0,90):90;
        row.minutes+=mins;row.clubs.set(club,(row.clubs.get(club)??0)+mins);
        addCandidate(p,club,true);
      }
      for(const sub of subs){
        const row=stats(sub.in,club);if(!row)continue;
        const mins=90-valueClamp(sub.minute??60,0,90);
        row.minutes+=mins;row.clubs.set(club,(row.clubs.get(club)??0)+mins);addCandidate(sub.in,club,true);
      }
    }
    for(const e of report.events??[]){
      const scorer=stats(e.scorer,e.team),assist=stats(e.assist,e.team);
      if(scorer)scorer.goals++;if(assist)assist.assists++;
    }
  }
  const europeanWinners=new Set(europeanKeys.map(k=>seasonOpening[k]?.winner).filter(Boolean));
  for(const k of europeanKeys)for(const result of Object.values(seasonOpening[k]?.matches??{})){
    if(result.real)continue;
    for(const e of result.events??[]){
      const scorer=stats(e.scorer,e.team),assist=stats(e.assist,e.team);
      if(scorer)scorer.euroGoals++;if(assist)assist.euroAssists++;
    }
  }
  const finalRanks=new Map(rankedStandings().map((r,i)=>[r.club,i+1]));
  const prior=seasonOpening.destinationPriorTable??seasonOpening.ratingTable??seasonTable;
  const openingRanks=new Map(prior.slice().sort((a,b)=>b[7]-a[7]||(b[5]-b[6])-(a[5]-a[6])).map((r,i)=>[r[0],i+1]));
  const at=iso(simulationDate);
  let up=0,down=0,unchanged=0;
  for(const [key,{player,club,domestic}] of candidates){
    const lastDeal=player.currentClubId&&player.id?signedDealForCareerPlayer(player):null;
    // A migrated summer save may already have signed players after the season finished.
    if(lastDeal?.year===seasonYear&&lastDeal.window==="summer")continue;
    if(transferMarketState.cpuMoves.some(m=>m.windowKey===seasonYear+":summer"&&statsIdentity(m.from,m.name)===key))continue;
    const old=careerValuationEur(player,club);
    const stat=statistics.get(key)??{minutes:0,goals:0,assists:0,euroGoals:0,euroAssists:0,clubs:new Map()};
    const playedClub=[...stat.clubs].sort((a,b)=>b[1]-a[1])[0]?.[0]??club;
    const games=Math.max(appearancesByClub.get(playedClub)??0,appearancesByClub.get(club)??0);
    const share=domestic&&games>=6?valueClamp(stat.minutes/(games*90),0,1):null;
    const age=calculatePlayerAge(valuationBirthDate(player,playedClub),at);
    const abilityChange=reviewDevelopmentPlayer(player,club,{age,share,minutes:stat.minutes,goals:stat.goals,assists:stat.assists,games,domestic});
    if(!old)continue; // Ability can evolve even without a source market estimate.
    const priorShare=seasonYear===2026&&seasonOpening.cpuSelection?cpuPlayerProfile(player,playedClub)?.[0]??null:null;
    const before=openingRanks.get(playedClub),after=finalRanks.get(playedClub);
    const clubChange=(before&&after?valueClamp((before-after)*.004,-.035,.035):0)+(europeanWinners.has(playedClub)?.02:0);
    const sourceClub=player.valuationSourceClub??lastDeal?.player?.club??player.originalClub??playedClub;
    const expansion=typeof expansionPlayerRecord==="function"?expansionPlayerRecord(player):null;
    const contract=player.careerContract?.expiry??(expansion?expansion.contractExpiry:
      laLigaCapology({...player,club:playedClub})?.expiry??lookupPlayerMarketData({name:player.name,club:sourceClub},valuationContractDates));
    const contractDays=validContractDate(contract)?(Date.parse(contract)-Date.parse(at))/86400000:null;
    // Outside the domestic simulation, absence from an event feed is not proof of missing minutes.
    if(!domestic&&age==null&&!stat.euroGoals&&!stat.euroAssists)continue;
    if(domestic&&share==null&&age==null&&!stat.euroGoals&&!stat.euroAssists)continue;
    const delta=seasonValuationChange({position:player.position,age,share,minutes:stat.minutes,goals:stat.goals,assists:stat.assists,
      euroGoals:stat.euroGoals,euroAssists:stat.euroAssists,clubChange,contractDays,priorShare,abilityChange});
    const unit=old>=1e6?50000:10000;
    const rounded=Math.abs(delta)<.01?old:Math.max(50000,Math.round(old*(1+delta)/unit)*unit);
    const eur=valueClamp(rounded,old*.82,old*1.20);
    const percent=Math.round((eur/old-1)*100);
    if(percent>0)up++;else if(percent<0)down++;else unchanged++;
    careerValuationState.values[key]={eur,year:seasonYear,percent};
  }
  finishDevelopmentReview();
  careerValuationState.applied[seasonYear]={up,down,unchanged};
  return true;
}
function renderValuationReview(){
  const note=document.querySelector("#season-valuation-review");
  const review=careerValuationState.applied[seasonYear];
  note.hidden=!review;
  renderDevelopmentReview();
  if(review)note.textContent="Season valuation review · "+review.up+" increased · "+review.down+" decreased · "+review.unchanged+" unchanged";
}
