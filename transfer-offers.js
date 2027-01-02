// Formation-aware CPU recruitment. Financial and deal-level eligibility are
// enforced separately by the existing transfer engine.
const recruitBound=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
const validRoleQuality=(row,role)=>Number.isFinite(row?.quality?.[role])?row.quality[role]:null;

// Maximum-weight rectangular assignment. A dummy player permits open slots.
// Filling a compatible slot takes priority over maximizing quality; no player
// can count as cover for two slots at once.
function assignRecruitmentCover(roles,rows){
  const n=roles.length,m=rows.length+n;
  if(!n)return [];
  const u=new Float64Array(n+1),v=new Float64Array(m+1);
  const p=new Int32Array(m+1),way=new Int32Array(m+1);
  const cost=(i,j)=>{
    if(j>rows.length)return 0;
    const q=validRoleQuality(rows[j-1],roles[i-1]);
    return q==null?1:-(1000+q);
  };
  for(let i=1;i<=n;i++){
    p[0]=i;let j0=0;
    const min=new Float64Array(m+1).fill(Infinity),used=new Uint8Array(m+1);
    do{
      used[j0]=1;
      const i0=p[j0];let delta=Infinity,j1=0;
      for(let j=1;j<=m;j++)if(!used[j]){
        const cur=cost(i0,j)-u[i0]-v[j];
        if(cur<min[j]){min[j]=cur;way[j]=j0;}
        if(min[j]<delta){delta=min[j];j1=j;}
      }
      for(let j=0;j<=m;j++)if(used[j]){u[p[j]]+=delta;v[j]-=delta;}else min[j]-=delta;
      j0=j1;
    }while(p[j0]!==0);
    do{const j1=way[j0];p[j0]=p[j1];j0=j1;}while(j0);
  }
  const assigned=Array(n).fill(null);
  for(let j=1;j<=rows.length;j++)if(p[j]&&validRoleQuality(rows[j-1],roles[p[j]-1])!=null)assigned[p[j]-1]=rows[j-1];
  return assigned;
}

function buildRecruitmentPlan({rows,roles,lineup,standard,formation}){
  if(roles.length!==lineup.length)throw Error("Invalid recruitment formation");
  const selected=new Set(lineup.filter(Boolean));
  const reserves=rows.filter(r=>!selected.has(r));
  const cover=assignRecruitmentCover(roles,reserves);
  return {formation,standard,reserves,slots:roles.map((role,i)=>{
    const starter=lineup[i],backup=cover[i];
    const sq=validRoleQuality(starter,role),cq=validRoleQuality(backup,role);
    const starterFloor=standard-3;
    const coverFloor=Math.max(standard-(standard>=83?7:9),(sq??standard)-11);
    const starterGap=recruitBound((starterFloor-(sq??starterFloor-12))/10);
    const coverGap=recruitBound((coverFloor-(cq??coverFloor-12))/10);
    const older=starter?.age!=null&&starter.age>=(role==="GK"?35:31);
    return {role,starter,cover:backup,starterQuality:sq,coverQuality:cq,starterFloor,coverFloor,starterGap,coverGap,older};
  })};
}
function evaluateRecruitmentCandidate({candidate,plan,agePreference,budget,value}){
  const {ovr,potential,age}=candidate;
  const options=[];
  const urgentStarter=Math.max(0,...plan.slots.map(s=>s.starterGap));
  const urgentCover=Math.max(0,...plan.slots.map(s=>s.coverGap));
  for(const slot of plan.slots){
    const q=validRoleQuality(candidate,slot.role);
    if(q==null)continue;
    const s=slot.starterQuality??slot.starterFloor-12,c=slot.coverQuality??slot.coverFloor-12;
    const gain=q-s,coverGain=q-c;
    const succession=(slot.succession??slot.older)&&age<=28&&q>=(slot.successionFloor??Math.max(slot.starterFloor,s-2))&&potential>=ovr;
    const starter=q>=slot.starterFloor&&(gain>=1.5&&(slot.starterGap>0||gain>=3)||slot.starterQuality==null);
    const backup=q>=slot.coverFloor&&coverGain>=1.5&&(slot.coverGap>0||coverGain>=3||slot.coverQuality==null);
    const target=slot.replacement;
    const fillsStarter=target?.kind==="starter"&&q>=Math.max(target.floor,slot.starterFloor)&&(gain>=1.5||target.vacancy&&q>=(target.previousQuality??target.floor-12)+1.5);
    const fillsCover=target?.kind==="cover"&&q>=Math.max(target.floor,slot.coverFloor)&&(starter||coverGain>=1.5||target.vacancy&&q>=(target.previousQuality??target.floor-12)+1.5);
    const replacement=fillsStarter||fillsCover;
    const prospect=age<=22&&agePreference<=25&&potential>=plan.standard&&potential-ovr>=4&&q>=plan.standard-13&&
      (slot.coverGap>=.20||slot.older||slot.starterGap>=.25)&&coverGain>=1;
    if(!starter&&!succession&&!backup&&!prospect&&!replacement)continue;
    const kind=replacement?(fillsStarter||starter?"First-team replacement":"Replacement depth"):starter?"First-team upgrade":succession?"Succession signing":backup?"Competitive squad depth":"High-potential prospect";
    const need=replacement?.88:starter?Math.max(slot.starterGap,.25*slot.coverGap):succession?Math.max(.35,slot.starterGap):slot.coverGap;
    const improvement=starter||succession?recruitBound((Math.max(0,gain)+2)/12):recruitBound((Math.max(0,coverGain)+1)/12);
    const quality=recruitBound((q-(plan.standard-13))/16);
    const priority=replacement?((fillsStarter||starter)?.92:.84):starter?.58+.36*slot.starterGap:succession?.65:backup?.42+.36*slot.coverGap:.39+.20*slot.coverGap;
    const ageFit=recruitBound(1-Math.abs(age-agePreference)*.055,.25,1);
    const affordability=recruitBound(budget/Math.max(value*1.45,1));
    const missedNeed=starter||succession?Math.max(0,urgentStarter-slot.starterGap):
      Math.max(0,urgentCover-slot.coverGap)*.45+urgentStarter*.35;
    const upside=prospect?recruitBound((potential-plan.standard+2)/10):0;
    const score=.43*priority+.27*quality+.17*improvement+.07*ageFit+.06*affordability-.09*missedNeed+.04*upside+(replacement?.07:0);
    options.push({kind,role:slot.role,score,need,quality:q,starterQuality:slot.starterQuality,coverQuality:slot.coverQuality,
      floor:replacement?Math.max(target.floor,fillsStarter||starter?slot.starterFloor:slot.coverFloor):starter||succession?slot.starterFloor:backup?slot.coverFloor:plan.standard-13,...(replacement?{replacementId:target.id,replacementStage:target.stage}:{} )});
  }
  return options.sort((a,b)=>b.score-a.score)[0]??null;
}
function recruitmentPlanMetrics(plan){
  const sum=(key)=>plan.slots.reduce((n,s)=>n+(s[key]??0),0);
  return {formation:plan.formation,standard:plan.standard,starterGaps:plan.slots.filter(s=>s.starterGap>0).length,
    coverGaps:plan.slots.filter(s=>s.coverGap>0).length,uncoveredStarters:plan.slots.filter(s=>s.starterQuality==null).length,
    uncoveredCover:plan.slots.filter(s=>s.coverQuality==null).length,
    starterGap:sum("starterGap"),coverGap:sum("coverGap")};
}

// Sellers may still move established players at an appropriate premium.
// Prevent completely exposing a starting slot, and make the loss of a
// heavily relied-upon starter or unique cover a meaningful negative.
function sellerRoleRisk(plan,row){
  let risk=0,starter=false;
  const assigned=new Set(plan.slots.map(s=>s.cover).filter(Boolean));
  for(const slot of plan.slots){
    if(slot.starter===row){
      starter=true;
      if(slot.starterQuality!=null&&slot.coverQuality==null)return {blocked:true,starter:true,risk:1};
      const drop=(slot.starterQuality??slot.starterFloor-5)-(slot.coverQuality??slot.coverFloor-10);
      risk=Math.max(risk,recruitBound((drop-2)/15),.65*slot.coverGap);
    }
    if(slot.cover===row){
      const alternative=plan.reserves.filter(r=>r!==row&&!assigned.has(r)).map(r=>validRoleQuality(r,slot.role)).filter(Number.isFinite);
      const quality=alternative.length?Math.max(...alternative):null;
      risk=Math.max(risk,quality==null?.7:recruitBound(((slot.coverQuality??slot.coverFloor)-quality-1)/12)*.7);
    }
  }
  return {blocked:false,starter,risk};
}

const recruitmentSkillCache=new Map();
function recruitmentPilotRow(row,club,roles){
  const player=row.player,entry=developmentEntry(player,club);
  const key=developmentIdentity(player,club),marker=careerDevelopmentState.skillProfiles[key];
  const cached=recruitmentSkillCache.get(key);
  if(cached&&cached.club===club&&cached.ability===entry[0]&&cached.potential===entry[1]&&cached.marker===marker&&cached.age===row.age)
    return {...row,potential:cached.resultPotential,quality:cached.quality};
  const path=trialSkillPath(player,club,entry,row.age);
  const own=careerSkillModel.continuousSkillOverall(path.attributes,path.role);
  const quality={};
  for(const role of roles){
    const grade=playerRoleFit(player,club,role);
    if(grade>1)continue;
    const target=careerSkillModel.continuousSkillOverall(path.attributes,role);
    // Only the relative fit to the target role affects assessed quality.
    // Current overall remains the baseline so skills are not counted twice.
    quality[role]=row.ovr+recruitBound(target-own,-6,3)-(grade===1?2:0);
  }
  const potential=developmentDisplay(entry[1]??entry[0],player.position);
  recruitmentSkillCache.set(key,{club,ability:entry[0],potential:entry[1],marker,age:row.age,resultPotential:potential,quality});
  return {...row,potential,quality};
}
function cpuRecruitmentPlan(ctx){
  if(ctx.needs.has("$formation-plan"))return ctx.needs.get("$formation-plan");
  const plan=cpuMatchPlan(ctx.club,ctx.roster);
  const roles=Object.keys(slotPosition);
  const rows=Object.values(ctx.byRole).flat().map(row=>recruitmentPilotRow(row,ctx.club,roles));
  const byPlayer=new Map(rows.map(r=>[r.player,r]));
  ctx.recruitmentRows=byPlayer;
  // Keep the starting standard within this window if a club sells good players.
  // It can reset between windows, so genuine decline and relegation still matter.
  const window=transferMarketState.recruitmentStandards??={};
  const standards=window[marketWindowKey()]??={};
  const standard=standards[ctx.club]??ctx.standard;
  standards[ctx.club]=standard;
  const result=buildRecruitmentPlan({rows,roles:plan.roles,lineup:plan.lineup.map(p=>byPlayer.get(p)??null),
    formation:plan.formation,standard});
  ctx.needs.set("$formation-plan",result);return decorateReplacementPlan(ctx,result);
}
function formationRecruitmentFit(player,seller,ctx,record,kind="sale"){
  const fit=recruitmentScore(player,seller,ctx,kind);
  if(!fit)return null;
  const plan=cpuRecruitmentPlan(ctx);
  const candidate=record.trialRow??(record.trialRow=recruitmentPilotRow(record,seller,Object.keys(slotPosition)));
  const strategy=evaluateRecruitmentCandidate({candidate:{...candidate,age:fit.age},plan,
    agePreference:ctx.profile.age,budget:kind==="free"?Math.max(1,ctx.budget):ctx.budget,value:kind==="free"?0:fit.value});
  if(!strategy)return null;
  const score=.88*strategy.score+.12*fit.score-rivalryFitPenalty(transferRivalry(seller,ctx.club))*.35-(record.sellerRisk??0)*.095;
  return {...fit,score,need:Math.max(fit.need,strategy.need),strategy:strategy.kind,ovr:candidate.ovr,standard:plan.standard,
    targetRole:strategy.role,targetQuality:Math.round(strategy.quality),targetFloor:Math.round(strategy.floor),...(strategy.replacementId?{replacementId:strategy.replacementId,replacementStage:strategy.replacementStage}:{}),
    reason:strategy.kind+" · "+strategy.role+" · "+ctx.profile.style};
}

function formationSellerOptions(seller,global,excludeGroup=null){
  const plan=replacementProjectedPlan(seller,excludeGroup);
  const byPlayer=new Map([...plan.slots.flatMap(s=>[s.starter,s.cover]).filter(Boolean),...plan.reserves].map(r=>[r.player,r]));
  return cpuSellerOptions(seller,global).flatMap(record=>{
    const row=byPlayer.get(record.player);
    if(!row)return [];
    const assessment=replacementDecisionForRow(plan,row);
    return [{...record,established:record.established||assessment.starter,sellerRisk:assessment.risk,replacementAssessment:assessment}];
  });
}

// A career-local market. All amounts are GBP millions; display uses the career currency.
const transferMarketState=restoredSeason?.transfers.market ?? {
  mode:restoredSeason?"manual":initialCareerSettings?.transfers??"realistic",pause:initialCareerSettings?.offerPause??true,status:{},offers:[],cpuMoves:[],externalRosters:{},lastRun:{},summerDays:{},windowBudgets:{},
};
Object.assign(transferMarketState,{status:transferMarketState.status??{},offers:transferMarketState.offers??[],
  cpuMoves:transferMarketState.cpuMoves??[],externalRosters:transferMarketState.externalRosters??{},
  lastRun:transferMarketState.lastRun??{},summerDays:transferMarketState.summerDays??{},windowBudgets:transferMarketState.windowBudgets??{}});
initializeCpuBidMarket();
careerLoans();
initializeReplacementPlanning();
const realisticTransfers=()=>transferMarketState.mode==="realistic";
const marketProfiles={
  Chelsea:{age:23,style:"young, high-upside recruits"}, "Real Madrid":{age:24,style:"elite talent and young prospects",elite:true},
  "Brighton & Hove Albion":{age:22,style:"young players with resale potential"}, "Atlético de Madrid":{age:28,style:"experienced, immediate options"},
  Brentford:{age:24,style:"value and resale"}, "FC Bayern Munich":{age:25,style:"established quality and prospects",elite:true},
  Everton:{age:27,style:"affordable first-team improvements"}, Arsenal:{age:24,style:"long-term first-team quality"},
  "Manchester City":{age:25,style:"elite first-team quality",elite:true}, "FC Barcelona":{age:23,style:"young technical players"},
  "Athletic Bilbao":{age:25,style:"Basque eligibility"},
  Liverpool:{age:24,style:"high-tempo first-team and upside"}, "Manchester United":{age:25,style:"first-team upgrades"},
  "Tottenham Hotspur":{age:23,style:"young first-team talent"}, "Newcastle United":{age:25,style:"immediate first-team quality"},
  "Aston Villa":{age:27,style:"experienced quality and depth"}, "AFC Bournemouth":{age:23,style:"young value recruits"},
  "Crystal Palace":{age:24,style:"young first-team upgrades"}, "Nottingham Forest":{age:25,style:"value and squad depth"},
  "Real Sociedad":{age:24,style:"young technical players"}, "Real Betis Balompié":{age:28,style:"experienced value"},
  "Villarreal CF":{age:25,style:"technical first-team options"}, "Sevilla FC":{age:25,style:"value and resale"}, 
  "Borussia Dortmund":{age:22,style:"emerging talent and development"}, "Paris Saint-Germain":{age:23,style:"elite young talent"},
  "Inter Milan":{age:28,style:"experienced first-team options"}, "Juventus FC":{age:25,style:"technical and experienced quality"},
  "AS Roma":{age:26,style:"first-team quality and value"}, "AC Milan":{age:24,style:"younger first-team players"},
};
const marketStatusLabels={protected:"Not for sale",open:"Open to offers",listed:"Transfer listed",loan:"Available for loan"};
const marketStateFor=player=>transferMarketState.status[player.id]??{status:"open",asking:null};
const marketWindowYear=()=>activeTransferWindow()==="summer"&&!atEnd?seasonYear-1:seasonYear;
const marketWindowKey=()=>marketWindowYear()+":"+activeTransferWindow();
const summerMarketStart=year=>(year+1)+"-07-01";
const summerMarketEnd=year=>(year+1)+summerTransferDeadline(careerLeagueId);
// The market runs on the manager's dates, but a club can only register a player
// while its own window is open. MLS (dates unpublished) and clubs outside the
// tracked leagues are not checked. Free agents and loan returns do not ask.
function receivingWindow(club){
  club=marketCanonicalClub(club);
  const id=careerWorldMembership.get(club)??(typeof expansionClubPolicy==="function"?expansionClubPolicy(club)?.leagueId:null);
  if(!Object.hasOwn(transferWindowDates,id??""))return null;
  return activeTransferWindow()==="january"?winterTransferWindow(seasonYear,false,id)
    :{opening:summerMarketStart(marketWindowYear()),closing:(marketWindowYear()+1)+summerTransferDeadline(id)};
}
function receivingWindowOpen(club,date=marketToday()){
  if(!activeTransferWindow())return false;
  const own=receivingWindow(club);return !own||date>=own.opening&&date<=own.closing;
}
// The last day a deal with this club can be completed in the current market.
function receivingWindowCloses(club){
  const market=activeTransferWindow()==="january"?januaryClosing:summerMarketEnd(marketWindowYear()),own=receivingWindow(club);
  return own&&own.closing<market?own.closing:market;
}
const summerMarketMaxDays=()=>Math.max(0,Math.round((Date.parse(nextSeasonKickoff)-Date.parse(summerMarketStart(seasonYear)))/86400000)-1);
function migrateSummerMarketClock(){
  if(transferMarketState.summerStartJuly1)return false;
  if(!transferMarketState.summerStartJune1){
    for(const [year,days] of Object.entries(transferMarketState.summerDays))transferMarketState.summerDays[year]=days+14;
    for(const [key,date] of Object.entries(transferMarketState.lastRun)){
      const [year,window]=key.split(":");
      if(window==="summer"&&date>=(Number(year)+1)+"-06-15"&&transferMarketState.summerDays[year]==null)transferMarketState.summerDays[year]=14;
    }
  }
  for(const [year,days] of Object.entries(transferMarketState.summerDays))transferMarketState.summerDays[year]=Math.max(0,days-30);
  transferMarketState.summerStartJune1=true;transferMarketState.summerStartJuly1=true;
  return true;
}
const marketToday=()=>{
  if(activeTransferWindow()!=="summer"||!atEnd)return iso(simulationDate);
  const date=new Date(summerMarketStart(seasonYear)+"T00:00:00Z");
  date.setUTCDate(date.getUTCDate()+(transferMarketState.summerDays[seasonYear]??0));
  return [iso(date),iso(simulationDate)].sort().at(-1);
};
// Canonical names follow the scouting catalogue so a European competition alias
// cannot maintain a second roster, budget or market identity.
const marketCanonicalClub=worldCanonicalClub;
const marketArchiveClubs=new Map(europeanScouting.flatMap(l=>l.clubs.map(c=>[c.name,{...c,league:l.league,archiveKey:l.key}])));
function marketClubLeague(club){
  club=marketCanonicalClub(club);
  if(club==="Free agents")return club;
  const current=worldLeagueDefinition(careerWorldMembership.get(club));
  if(current)return current.name;
  if(worldBoundaryCandidates.includes(club)||worldReserveClub(club)&&careerWorld.year>2026)return "Primera Federación (untracked)";
  if(Object.hasOwn(leagueRosters,club))return premierLeagueName;
  return careerLeagueCatalog.leagueFor(club)?.name??additionalMarketClubLeague(club)??marketArchiveClubs.get(club)?.league??"Other clubs";
}
function marketExternalRoster(club,create=false){
  club=marketCanonicalClub(club);
  if(careerRosters[club])return careerRosters[club];
  const saved=Object.keys(transferMarketState.externalRosters).find(c=>marketCanonicalClub(c)===club);
  if(saved)return transferMarketState.externalRosters[saved];
  const archived=marketArchiveClubs.get(club);
  const euro=Object.keys(europeanClubData).find(c=>marketCanonicalClub(c)===club);
  const baseline=p2PrimaryRoster(club)??p2ExternalRoster(club)??leagueRosters[club]??secondTierRosters[club]??boundaryRosters[club]??promotionRosters[club]??laLigaPromotionRosters[club]??(archived?.players.map(([transfermarktId,name,position,birthDate,valueEur])=>({id:"tm-"+transfermarktId,transfermarktId,name,position,birthDate,valueEur,archiveKey:archived.archiveKey})))??europeanClubData[euro]?.players;
  if(!baseline)return null;
  // Older saves did not always remove purchases from an unmaterialized overseas roster.
  const sold=[...negotiatedSignings.values()].filter(d=>marketCanonicalClub(d.sellerClub??d.player.club)===club);
  const opening=p2HasPrimaryClub(club)||p2ExternalEnabled?baseline:p2FilterExternalRoster(club,baseline);
  const roster=opening.filter(p=>!sold.some(d=>sameLoanPlayer(p,d.player)));
  if(create)transferMarketState.externalRosters[club]=roster.map(p=>({...p}));
  return transferMarketState.externalRosters[club]??roster;
}
const marketCpuRoster=club=>careerRosters[marketCanonicalClub(club)]??marketExternalRoster(club)??[];
function marketPlayerKey(player,club){return valuationClub(marketCanonicalClub(player.originalClub??club))+":"+valuationKey(player.name);}
function transferComparisonKey(player,club){
  return valuationClub(marketCanonicalClub(player.originalClub??club))+":"+transferNameKey(player.name);
}
// Career history is append-only and grows every season. Index it so a lookup
// reads only moves that could match; the original predicate still decides, and
// matches keep their history order.
let cpuMoveIndexCache;
function cpuMoveIndex(){
  const rows=transferMarketState.cpuMoves;
  if(cpuMoveIndexCache?.rows!==rows||cpuMoveIndexCache.length>rows.length)
    cpuMoveIndexCache={rows,length:0,fictionalByIdentity:new Map(),byId:new Map(),byKey:new Map(),byPrefix:new Map(),dottedByPrefix:new Map()};
  const index=cpuMoveIndexCache,add=(map,key,i)=>{const bucket=map.get(key);if(bucket)bucket.push(i);else map.set(key,[i]);};
  for(let i=index.length;i<rows.length;i++){
    const move=rows[i];
    // Two academy players match only on a shared career identity (sameLoanPlayer).
    if(move.player?.fictional){if(move.player.fitnessIdentityKey)add(index.fictionalByIdentity,move.player.fitnessIdentityKey,i);continue;}
    const id=move.transfermarktId!=null?String(move.transfermarktId):transfermarktIdentity(move.player);
    if(id)add(index.byId,id,i);
    const key=String(move.key??""),prefix=key.split(":")[0];
    add(index.byKey,key,i);add(index.byPrefix,prefix,i);
    if(/[ıİ]/.test(move.name??move.player?.name??""))add(index.dottedByPrefix,prefix,i);
  }
  index.length=rows.length;
  return index;
}
function cpuMovesFor(player){
  const key=marketPlayerKey(player,player.club),legacyKey=valuationClub(player.originalClub??player.club)+":"+valuationKey(player.name);
  const identity=transfermarktIdentity(player),source=key.split(":")[0],legacySource=legacyKey.split(":")[0];
  const index=cpuMoveIndex(),found=new Set(),take=bucket=>{if(bucket)for(const i of bucket)found.add(i);};
  if(player.fictional)take(index.fictionalByIdentity.get(player.fitnessIdentityKey));
  else{
    if(identity)take(index.byId.get(identity));
    take(index.byKey.get(key));take(index.byKey.get(legacyKey));
    const prefixes=/[ıİ]/.test(player.name)?index.byPrefix:index.dottedByPrefix;
    take(prefixes.get(source));take(prefixes.get(legacySource));
  }
  return [...found].sort((a,b)=>a-b).map(i=>index.rows[i]).filter(move=>{
    if(player.fictional||move.player?.fictional)return sameLoanPlayer(player,move.player);
    if(identity){const otherId=move.transfermarktId!=null?String(move.transfermarktId):transfermarktIdentity(move.player);if(otherId)return identity===otherId;}
    if(move.key===key||move.key===legacyKey)return !move.player||sameLoanPlayer(player,move.player);
    // A legacy ESPN move may have no Transfermarkt ID and use an ASCII name.
    // Only compare within the same original club; never infer a move from an
    // ordinary matching name at a different club.
    const moveKey=String(move.key??"");
    return (moveKey.startsWith(source+":")||moveKey.startsWith(legacySource+":"))&&(/[ıİ]/.test(player.name)||/[ıİ]/.test(move.name??move.player?.name??""))&&sameLoanPlayer(player,move.player??{name:move.name,transfermarktId:move.transfermarktId});
  });
}
function cpuCurrentMarketClub(player){return cpuMovesFor(player).at(-1)?.to;}
function cpuPlayerMovedThisWindow(player){return Boolean(activeTransferWindow()&&cpuMovesFor(player).some(move=>move.kind!=="release"&&move.windowKey===marketWindowKey()));}
function cpuClubChanged(club){return transferMarketState.cpuMoves.some(m=>marketCanonicalClub(m.to)===marketCanonicalClub(club)||marketCanonicalClub(m.from)===marketCanonicalClub(club));}
function syncCpuMarketRecords(){
  const byName=new Map(),ids=new Set();
  const index=p=>{
    const id=transfermarktIdentity(p);if(id&&!p.fictional)ids.add(id);
    const key=transferComparisonKey(p,p.club);
    if(!byName.has(key))byName.set(key,[]);
    byName.get(key).push(p);
  };
  marketPlayers.forEach(index);
  for(const move of transferMarketState.cpuMoves){
    if(!move.player||!p2TransferCandidate(move.player))continue;
    const player={...move.player,club:move.originalClub??move.from,league:marketClubLeague(move.originalClub??move.from)};
    const id=transfermarktIdentity(player);
    if((id&&!player.fictional&&ids.has(id))||(byName.get(transferComparisonKey(player,player.club))??[]).some(p=>sameLoanPlayer(p,player)))continue;
    const card={...player,marketId:"cpu-"+encodeURIComponent(move.key),cpuOrigin:true};
    marketPlayers.push(card);index(card);
  }
}
function marketValueMillions(player,club){
  const euro=careerValuationEur(player,club);
  if(euro)return Math.max(.05,euro*poundsPerEuro/1e6);
  // Invert the current talent model only as a last resort; it yields euros, not pounds.
  const impact=marketBasedImpact(player,club);
  if(impact===.85&&!Number.isFinite(player.marketImpact)&&!(player.impactVersion===goalModelVersion&&Number.isFinite(player.impact)))return .2;
  const estimatedEur=1e7*(2**((impact-.66)/.19)-1);
  return Math.max(.2,Math.min(150,estimatedEur*poundsPerEuro/1e6||2));
}
function marketWage(player,club){return playerWeeklyWage({...player,club:player.originalClub??club}).pounds??25000;}
const roundTransferFee=n=>Math.max(.05,Math.round(n*20)/20);
function clubRecruitBudget(club){
  const window=activeTransferWindow();
  const scoped=typeof expansionBudget==="function"?expansionBudget(club,window):undefined;
  // In a Portuguese or Dutch career these clubs are the managed league, with
  // budgets that follow each season like any other managed league.
  const managedLeague=isPinnedCareer&&currentClubBudgets().has(club);
  if(scoped!==undefined&&!managedLeague&&!seasonOpening.expansionFinances)return scoped;
  const cache=transferMarketState.windowBudgets[marketWindowKey()]??={};
  const support=promotionSupportFor(club);
  if(support&&!(cache[marketCanonicalClub(club)]>=support[1]))return cache[marketCanonicalClub(club)]=support[1];
  // A summer already under way keeps the allocation it opened with.
  if(scoped!==undefined&&!managedLeague)return cache[marketCanonicalClub(club)]??=scoped;
  if(Number.isFinite(cache[club]))return cache[club];
  if(typeof expansionMlsBuyer==="function"&&expansionMlsBuyer(club))
    return cache[club]=marketExpansionPolicy.mlsAllowance(marketCpuRoster(club).reduce((n,p)=>n+marketValueMillions(p,club),0),window);
  const domestic=(window==="summer"&&!atEnd?null:currentClubBudgets().get(club)?.[window]);
  if(Number.isFinite(domestic))return cache[club]=domestic;
  if(scoped!==undefined)return cache[club]=scoped;
  const total=marketCpuRoster(club).reduce((n,p)=>n+marketValueMillions(p,club),0);
  const tier=worldSecondTier(careerWorldMembership.get(club)??careerLeagueCatalog.leagueFor(club)?.id);
  const estimate=tier?Math.max(window==="summer"?1:.5,total*(window==="summer"?.08:.025)):Math.max(window==="summer"?5:2,Math.min(window==="summer"?150:60,total*(window==="summer"?.18:.075)));
  return cache[club]=Math.max(0,estimate+(window==="january"&&seasonYear===2026?liveSquadBudgetDelta(club):0));
}
// A club promoted to the Premier League or La Liga arrives with a full
// second-tier squad, second-tier wages and a small wallet. For its first summer
// only, it gets a share of the middle established club's budget, the wage limit
// of a smaller established club, and room to sign before it sells.
const promotionRules=Object.freeze({leagues:Object.freeze(["premier-league","la-liga"]),budgetShare:1,squadLimit:36,signings:7,reinvesting:4});
function nextPromotionSupport(movement){
  return promotionRules.leagues.flatMap(id=>{
    const promoted=movement.changes.filter(m=>m.to===id&&m.reason!=="relegation").map(m=>m.club);
    const settled=(movement.members[id]??[]).filter(club=>club!==managedClub&&!promoted.includes(club)).map(recruitmentContext);
    if(!promoted.length||settled.length<4)return [];
    const middle=settled.map(c=>clubRecruitBudget(c.club)).sort((a,b)=>a-b)[Math.floor(settled.length/2)];
    const wage=settled.map(c=>c.wageCap).sort((a,b)=>a-b)[Math.floor(settled.length/4)];
    return promoted.filter(club=>club!==managedClub).map(club=>[marketCanonicalClub(club),Math.round(middle*promotionRules.budgetShare*100)/100,Math.round(wage)]);
  });
}
function promotionSupportFor(club){
  if(!seasonOpening.promotionSupport?.length||atEnd||activeTransferWindow()!=="summer")return null;
  club=marketCanonicalClub(club);
  return club===managedClub?null:seasonOpening.promotionSupport.find(row=>row[0]===club)??null;
}
function cpuSquadLimit(club){return promotionSupportFor(club)?promotionRules.squadLimit:31;}
// Ordinary rounds look at a random part of the market and often miss the clubs
// that need players most: promoted ones, and Portuguese and Dutch clubs that
// have sold more than they bought. Each gets its own search of the clubs already
// being considered today. Price, wages, consent, seller cover, rivalry and the
// step-up ceiling all apply as usual, so a search may end without a signing.
function recruitPriorityClubs(contexts,date){
  if(!seasonOpening.recruitmentRules||activeTransferWindow()!=="summer")return [];
  const key=marketWindowKey(),bought=new Map(),sold=new Map(),completed=[];
  for(const m of transferMarketState.cpuMoves)if(m.windowKey===key&&m.fee>0){
    const from=marketCanonicalClub(m.from),to=marketCanonicalClub(m.to);
    sold.set(from,(sold.get(from)??0)+1);bought.set(to,(bought.get(to)??0)+1);
  }
  const promoted=atEnd?[]:(seasonOpening.promotionSupport??[]).map(row=>row[0]).filter(c=>c!==managedClub&&(bought.get(c)??0)<promotionRules.signings);
  const owed=[...sold].filter(([c,n])=>c!==managedClub&&n>(bought.get(c)??0)&&careerWorldMembership.has(c)&&expansionClubPolicy(c)?.cpuRecruit===true&&expansionClubPolicy(c).leagueId!=="mls")
    .map(([c])=>c).sort((a,b)=>marketRandom(date+a+"reinvest")-marketRandom(date+b+"reinvest")).slice(0,promotionRules.reinvesting);
  const pool=new Map(contexts.filter(c=>c.club!==managedClub).map(c=>[c.club,c])),options=new Map();
  const available=(player,club)=>p2TransferCandidate(player)&&!outgoingDeals.some(d=>d.player.id===player.id)&&!realWorldLoanInfo(player,club)&&!protectedLoanOption(player,club)&&!cpuPlayerMovedThisWindow({...player,club})&&!activeCpuBidForPlayer(player,club);
  const sellerOptions=seller=>{
    if(!options.has(seller.club))options.set(seller.club,seller.roster.length-pendingCpuSalesForClub(seller.club)>20&&pendingCpuSalesForClub(seller.club)<2?formationSellerOptions(seller,true).filter(r=>available(r.player,seller.club)):[]);
    return options.get(seller.club);
  };
  for(const club of [...promoted,...owed]){
    if(!receivingWindowOpen(club,date))continue;
    const rising=promoted.includes(club),buyer={...(pool.get(club)??recruitmentContext(club)),budget:unreservedRecruitBudget(club),pendingBidCount:pendingCpuBidsForClub(club)};
    if(buyer.budget<1)continue;
    // Better players first, above all for a promoted club.
    const rank=c=>c.fit.score+(rising?.05:.02)*(c.record.ovr-buyer.standard);
    const choices=[...pool.values()].filter(s=>s.club!==club&&Math.abs(s.standard-buyer.standard)<=8).flatMap(seller=>sellerOptions(seller)
      .filter(r=>r.value<=buyer.budget&&r.ovr>=buyer.standard-3).map(r=>cpuBidCandidate(r.player,r,seller,buyer,date,false,rising?"step":true)).filter(Boolean)).sort((a,b)=>rank(b)-rank(a));
    for(const choice of choices.slice(0,3)){
      const group=createCpuBidGroup(choice,[],date,false);
      if(!commitCpuBid(group,group.bids[0],choice.player,choice.fit,date)){closeCpuBidGroup(group,"withdrawn");continue;}
      for(const changed of [club,choice.seller.club]){if(pool.has(changed))pool.set(changed,recruitmentContext(changed));options.delete(changed);}
      completed.push({buyer:club,seller:choice.seller.club,completed:true});break;
    }
    pruneCpuBidGroups();
  }
  return completed;
}
function remainingRecruitBudget(club){
  const key=marketWindowKey(),base=clubRecruitBudget(club);
  // No sales or loan revenue is credited to an unapproved/MLS wallet.
  if(typeof expansionClubCanReceive==="function"&&!expansionClubCanReceive(club))return 0;
  let balance=base;
  for(const move of transferMarketState.cpuMoves)if(move.windowKey===key){if(marketCanonicalClub(move.to)===club)balance-=move.fee;if(marketCanonicalClub(move.from)===club)balance+=move.fee;}
  for(const deal of outgoingDeals)if((deal.year??2026)===marketWindowYear()&&deal.window===activeTransferWindow()&&deal.kind==="sale"&&marketCanonicalClub(deal.club)===club)balance-=deal.fee;
  for(const deal of negotiatedSignings.values())if(deal.year===marketWindowYear()&&deal.window===activeTransferWindow()&&marketCanonicalClub(deal.sellerClub??deal.player.club)===club)balance+=deal.fee/1e6;
  return Math.max(0,balance);
}
const roleNeeds={GK:3,DEF:8,MID:7,FWD:7};

function recruitmentContext(club){
  const roster=marketCpuRoster(club),byRole={};
  for(const role of Object.keys(roleNeeds))byRole[role]=roster.filter(p=>p.position===role)
    .map(p=>({player:p,value:marketValueMillions(p,club),ability:playerImpact(p,club),role:primaryPosition(p,club),wage:marketWage(p,club)})).sort((a,b)=>b.value-a.value);
  for(const row of Object.values(byRole).flat()){
    row.ovr=developmentDisplay(row.ability,row.player.position);
    row.age=calculatePlayerAge(valuationBirthDate(row.player,club),marketToday());
  }
  const standard=recruitmentSquadStandard(byRole),needs=new Map();
  if(activeTransferWindow()){const windows=transferMarketState.recruitmentStandards??={};const standards=windows[marketWindowKey()]??={};standards[club]??=standard;}
  const values=Object.values(byRole).flat().map(p=>p.value).sort((a,b)=>b-a);
  const average=values.slice(0,11).reduce((a,b)=>a+b,0)/Math.max(1,Math.min(11,values.length));
  const screen=typeof expansionWageScreen==="function"?expansionWageScreen(club):null;
  const wageCap=screen?screen.wageCap:Math.max(12000,...Object.values(byRole).flat().map(p=>p.wage))*1.2;
  const wageTotal=Object.values(byRole).flat().reduce((sum,p)=>sum+p.wage,0);
  const wageRoom=screen?screen.wageRoom:Math.max(wageCap*.5,wageTotal*.12);
  const promotedWage=promotionSupportFor(club)?.[2]??0;
  const ages=roster.map(p=>calculatePlayerAge(p.birthDate,marketToday())).filter(Number.isFinite);
  const typical=ages.length?Math.max(22,Math.min(28,ages.reduce((sum,a)=>sum+a,0)/ages.length-1)):25;
  return {club,roster,byRole,standard,needs,average,wageCap:Math.max(wageCap,promotedWage),wageRoom:Math.max(wageRoom,promotedWage),budget:remainingRecruitBudget(club),profile:marketProfiles[club]??{age:typical,style:"balanced recruitment"}};
}
// Moves and open bids from Portugal, the Netherlands and MLS to the five biggest
// leagues this window. Recounted only when a move or bid changes.
let stepUpCountCache={};
function stepUpCeilingReached(seller,buyer){
  if(typeof expansionPathwaysActive!=="function"||!expansionPathwaysActive()||seller===managedClub||buyer===managedClub||!expansionClubPolicy(seller))return false;
  const rules=marketExpansionPolicy.pathways,top=club=>rules.topLeagues.includes(marketClubLeague(club));
  if(!top(buyer)||top(seller))return false;
  const key=marketWindowKey(),groups=pendingCpuBidGroups(),mark=key+"|"+transferMarketState.cpuMoves.length+"|"+groups.length;
  if(stepUpCountCache.mark!==mark)stepUpCountCache={mark,count:transferMarketState.cpuMoves.filter(m=>m.windowKey===key&&m.kind!=="release"&&expansionClubPolicy(m.from)&&!top(m.from)&&top(m.to)).length
    +groups.filter(g=>expansionClubPolicy(g.from)&&!top(g.from)&&g.bids.some(b=>top(b.club))).length};
  return stepUpCountCache.count>=rules.stepUp.allRoutes[activeTransferWindow()==="january"?"january":"summer"];
}
function recruitmentScore(player,seller,ctx,kind="sale"){
  if(stepUpCeilingReached(seller,ctx.club))return null;
  if(typeof expansionRouteAllowed==="function"&&!expansionRouteAllowed(player,seller,ctx.club,kind))return null;
  if(!player.position||ctx.club===seller||ctx.roster.length<11||ctx.roster.length>=34)return null;
  // No inferred Basque eligibility: this club only recruits known former Athletic players.
  if(ctx.club==="Athletic Bilbao"&&player.originalClub!=="Athletic Bilbao"&&seller!=="Athletic Bilbao")return null;
  if(typeof expansionMlsBuyer==="function"&&expansionMlsBuyer(ctx.club)&&!marketExpansionPolicy.mlsTargetAllowed({sellerLeague:marketClubLeague(seller),age:calculatePlayerAge(valuationBirthDate(player,seller),marketToday())}))return null;
  const value=marketValueMillions(player,seller),wage=marketWage(player,seller);
  if(kind==="sale"&&(value*.65>ctx.budget||wage>ctx.wageCap||wage>ctx.wageRoom))return null;
  if(kind==="free"&&wage>Math.min(ctx.wageCap,ctx.wageRoom))return null;
  if(kind==="loan"&&wage*.55>Math.min(ctx.wageCap,ctx.wageRoom))return null;
  const role=primaryPosition(player,seller),group=ctx.byRole[player.position]??[];
  const exact=role?group.filter(p=>p.role===role):group;
  const depth=group.length,desired=roleNeeds[player.position]??6;
  const need=Math.max(0,Math.min(1,.55+(desired-depth)*.12+(role&&exact.length<2?.15:0)));
  const starterRecord=group[Math.min(group.length-1,player.position==="GK"?0:player.position==="DEF"?3:2)];
  const starter=starterRecord?.value??ctx.average;
  const current=playerImpact(player,seller),starterAbility=starterRecord?.ability??marketTalent(ctx.average*1e6/poundsPerEuro);
  const age=calculatePlayerAge(valuationBirthDate(player,seller),marketToday())??26;
  const potential=developmentEntry(player,seller)?.[1]??current;
  // Keep the existing financial and positional screens. Ability now matters
  // alongside value, with a small upside allowance for youth-oriented clubs.
  const upside=age<=23&&ctx.profile.age<=25?Math.max(0,potential-current)*.35:0;
  const abilityQuality=Math.min(1,((current+upside)/Math.max(.60,starterAbility))**3*.65+.2);
  const valueQuality=Math.min(1,value/Math.max(1,starter)*.65+.2);
  const quality=.60*valueQuality+.40*abilityQuality;
  const ageFit=Math.max(.15,1-Math.abs(age-ctx.profile.age)*.085);
  const affordability=kind==="free"?1:kind==="loan"?.85:Math.min(1,ctx.budget/Math.max(value,1));
  const wageFit=Math.max(0,1-wage/Math.max(ctx.wageCap,1)*.5);
  const stature=Math.min(1,ctx.average/Math.max(2,value)*.5+.35);
  const profile=cpuPlayerProfile(player,seller),performance=Math.min(1,Math.max(0,profile?.[0]??.5));
  const score=.30*need+.20*quality+.15*affordability+.15*ageFit+.10*wageFit+.05*stature+.05*performance-rivalryFitPenalty(transferRivalry(seller,ctx.club));
  return {score,value,wage,need,role,quality,age,reason:(exact.length<2||depth<desired?"Positional depth":current>starterAbility?"First-team upgrade":"Squad competition")+" · "+ctx.profile.style};
}
// CPU-to-CPU transfers retain the original budget/wage/rivalry screens,
// but rank candidates by the actual squad role they can perform.
function cpuRecruitmentFit(player,seller,ctx,record){
  const fit=recruitmentScore(player,seller,ctx);
  if(!fit)return null;
  const role=fit.role,cacheKey=player.position+":"+role;
  let plan=ctx.needs.get(cacheKey);
  if(!plan){plan=assessRecruitmentNeed(ctx.byRole[player.position]??[],player.position,role,ctx.standard);ctx.needs.set(cacheKey,plan);}
  const ability=record.ability??playerImpact(player,seller),ovr=record.ovr??developmentDisplay(ability,player.position);
  const potential=developmentDisplay(developmentEntry(player,seller)?.[1]??ability,player.position);
  const strategy=assessRecruitmentCandidate({ovr,potential,age:fit.age,standard:ctx.standard,plan,budget:ctx.budget,value:fit.value,agePreference:ctx.profile.age});
  if(!strategy)return null;
  // Preserve existing constraints, including fit relative to wages and rivalries.
  const score=.78*strategy.score+.22*fit.score-rivalryFitPenalty(transferRivalry(seller,ctx.club))*.35;
  return {...fit,score,need:Math.max(fit.need,plan.need),strategy:strategy.kind,ovr,standard:ctx.standard,
    reason:strategy.kind+" · "+ctx.profile.style};
}
function stepUpRecruitmentFit(player,seller,buyer){
  const base=recruitmentScore(player,seller,buyer);
  if(!base)return null;
  const ability=playerImpact(player,seller),ovr=developmentDisplay(ability,player.position);
  const potential=developmentDisplay(developmentEntry(player,seller)?.[1]??ability,player.position);
  const strategy=marketExpansionPolicy.stepUpFits({age:base.age,ovr,potential,standard:buyer.standard,position:player.position,
    asGoodInPosition:(buyer.byRole[player.position]??[]).filter(r=>r.ovr>=ovr).length});
  if(!strategy)return null;
  // Ranks suitors by how much he offers them now and later.
  const score=.55+.012*Math.max(-10,Math.min(10,ovr-buyer.standard+4))+.008*Math.max(0,Math.min(20,potential-buyer.standard))+.1*base.score;
  return {...base,score,strategy,ovr,standard:buyer.standard,targetRole:base.role,targetQuality:ovr,targetFloor:Math.round(buyer.standard-4),
    reason:strategy+" · "+buyer.profile.style};
}
// A much bigger top-five club's bid is one these leagues accept, even without
// ready cover, as long as the squad can still field the position.
function expansionStepSale(player,seller,buyer){
  if(typeof expansionPathwaysActive!=="function"||!expansionPathwaysActive())return false;
  const rules=marketExpansionPolicy.pathways;
  if(!expansionClubPolicy(seller.club)||!rules.topLeagues.includes(marketClubLeague(buyer.club))||rules.topLeagues.includes(marketClubLeague(seller.club)))return false;
  const left=seller.roster.filter(p=>p.position===player.position).length-1;
  return seller.roster.length>22&&buyer.standard>=seller.standard+3&&left>=({GK:2,DEF:5,MID:4,FWD:3}[player.position]??3);
}
function cpuSellerOptions(seller,global){
  return Object.entries(seller.byRole).filter(([,group])=>group.length>=3).flatMap(([position,group])=>{
    const ranked=[...group].sort((a,b)=>b.ovr-a.ovr);
    const regular=Math.min(ranked.length-1,Math.max(1,Math.floor(ranked.length*(global?.30:.55))));
    return ranked.map((record,index)=>({...record,established:index<regular,position}))
      .filter(record=>!record.established||position!=="GK"||group.length>=3);
  });
}
function cpuEstablishedPremium(record,seller,buyer,rivalry){
  if(!record.established)return 0;
  if(!Number.isFinite(record.age))return null;
  const p=record.player,contract=p.careerContract?.expiry??lookupPlayerMarketData({...p,club:seller.club},valuationContractDates);
  const days=validContractDate(contract)?Math.round((Date.parse(contract)-Date.parse(marketToday()))/86400000):null;
  return establishedSellerPremium({buyerStandard:buyer.standard,sellerStandard:seller.standard,buyerValue:buyer.average,sellerValue:seller.average,contractDays:days,age:record.age,rivalry});
}
// Loan negotiations first consider the player's own career interests. Being loan-listed is
// the manager's preference, not a guarantee of the player's consent.
function declinedLoansFor(playerId){
  return transferMarketState.offers.filter(o=>o.playerId===playerId&&o.kind==="loan"&&o.windowKey===marketWindowKey()&&o.status==="player declined").length;
}
function loanPlayerDecision(player,ctx,fit,slot,sourceContext=null){
  const opportunity=preferenceOpportunity(player,ctx.club,ctx,null,managedClub);
  const source=preferenceOpportunity(player,managedClub,sourceContext??preferenceClubContext(managedClub));
  return loanConsent(player,managedClub,ctx.club,opportunity,source);
}
function marketRandom(seed){
  let hash=2166136261;for(const c of seed){hash^=c.charCodeAt(0);hash=Math.imul(hash,16777619);}
  return (hash>>>0)/4294967296;
}
function marketDatePlus(date,days){const d=new Date(date+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+days);return iso(d);}
function pendingMarketOffers(){
  const roster=new Map(managedPlayers().map(p=>[p.id,p]));
  return transferMarketState.offers.filter(o=>o.status==="pending"&&o.windowKey===marketWindowKey()&&roster.has(o.playerId)&&(o.kind==="loan"||!signedInCurrentWindow(roster.get(o.playerId))));
}
function expireMarketOffers(){
  const date=marketToday(),window=marketWindowKey();
  const roster=new Map(managedPlayers().map(p=>[p.id,p]));
  for(const offer of transferMarketState.offers)if(offer.status==="pending"){
    const player=roster.get(offer.playerId);
    if(!player)offer.status="withdrawn";
    else if(offer.windowKey!==window||offer.deadline<date||!receivingWindowOpen(offer.club,date))offer.status="expired";
    else if(offer.kind!=="loan"&&signedInCurrentWindow(player)){
      offer.status="withdrawn";offer.reason="Player joined this window · permanent sale unavailable until the next window";
      offer.value=marketValueMillions(player,managedClub);
    } else if((signedDealForCareerPlayer(player)||dynamicValuationEntry(player,managedClub))&&Number.isFinite(offer.value)){
      const corrected=marketValueMillions(player,managedClub);
      if(Math.abs(offer.value-corrected)>Math.max(.05,corrected*.02)){
        offer.status="withdrawn";offer.reason="Offer withdrawn after correcting the player valuation";offer.value=corrected;
      }
    }
    if(offer.status==="pending"&&offer.kind==="loan"){
      if(![1,2].includes(offer.loanDecisionVersion)){
        const ctx=recruitmentContext(offer.club),fit=recruitmentScore(player,managedClub,ctx,"loan");
        if(!fit){offer.status="withdrawn";offer.reason="Loan destination no longer fits the player";continue;}
        const slot=reconciledOrder(savedTeamSheet.order,savedTeamSheet.formation,roster).indexOf(player.id);
        const decision=loanPlayerDecision(player,ctx,fit,slot);
        Object.assign(offer,{willing:decision.willing,loanInterest:decision.interest,loanReason:decision.reason,loanDecisionVersion:decision.version});
        if(decision.interest<.5){offer.status="withdrawn";offer.reason="Player unlikely to agree to this destination";continue;}
      }
      if(declinedLoansFor(player.id)>0&&!offer.willing){
        offer.status="withdrawn";offer.reason="Club withdrew after preliminary talks with the player";
      }
    }
  }
}
function generateManagedOffers(contexts,date){
  const open=pendingMarketOffers(),candidates=[];
  const playerList=managedPlayers().filter(p=>canDepart(p,marketStateFor(p).status==="loan"?"loan":"sale"));
  const activeOrder=reconciledOrder(savedTeamSheet.order,savedTeamSheet.formation,availableTeam());
  const sourceContext=preferenceClubContext(managedClub);
  for(const player of playerList){
    const listing=marketStateFor(player);
    if(open.filter(o=>o.playerId===player.id).length>=2)continue;
    const kind=listing.status==="loan"?"loan":"sale";
    const slot=activeOrder.indexOf(player.id);
    const preference={protected:.075,open:slot>=firstReserve?.55:.23,listed:.9,loan:.9}[listing.status];
    for(const ctx of contexts){
      if(open.some(o=>o.club===ctx.club)||!receivingWindowOpen(ctx.club,date))continue;
      if(transferMarketState.offers.some(o=>o.playerId===player.id&&o.club===ctx.club&&o.windowKey===marketWindowKey()&&(kind==="loan"||o.status!=="expired"||date<marketDatePlus(o.deadline,6))))continue;
      const fit=recruitmentScore(player,managedClub,ctx,kind);if(!fit||fit.score<.47)continue;
      if(marketRandom(careerId+date+player.id+ctx.club)>preference*Math.max(.12,(fit.score-.4)*.9)*rivalryOfferMultiplier(transferRivalry(managedClub,ctx.club)))continue;
      const replacement=kind==="sale"?managedOfferReplacementFit(player,ctx,fit):null;
      if(replacement){fit.reason=replacement.reason;fit.need=Math.max(fit.need,replacement.need);}
      const ask=listing.asking;
      let contract=player.careerContract?.expiry??laLigaCapology({...player,club:managedClub})?.expiry;
      if(!contract)try{contract=playerContractEnd({...player,club:managedClub})?.[0];}catch{}
      const nearExpiry=contract&&contract<marketDatePlus(date,365);
      const multiplier=(listing.status==="listed"?.83:listing.status==="protected"?1.08:.98)*(nearExpiry?.78:1);
      const ceiling=Math.min(ctx.budget,fit.value*(multiplier+.22+fit.need*.2),ask?ask*1.06:Infinity);
      const fee=kind==="loan"?0:roundTransferFee(Math.min(ceiling,fit.value*multiplier*(.92+marketRandom(date+player.id+ctx.club+"fee")*.2)));
      if(kind==="sale"&&(fee>ctx.budget||fee<=0||ceiling<fit.value*.5||!replacementBudgetAllows(ctx,replacement??fit,fee)))continue;
      const loanDecision=kind==="loan"?loanPlayerDecision(player,ctx,fit,slot,sourceContext):null;
      if(loanDecision&&(loanDecision.interest<.47||(declinedLoansFor(player.id)>0&&!loanDecision.willing)))continue;
      const terms=loanDecision?outgoingLoanTerms(player,ctx,fit,loanDecision):null;
      if(loanDecision&&!terms)continue;
      const saleDecision=kind==="sale"?assessCareerTransferPreference(player,sourceContext,ctx,fit):null;
      if(saleDecision&&saleDecision.score<.28)continue;
      const willing=loanDecision?loanDecision.willing:saleDecision.willing;
      const deadline=[marketDatePlus(date,3),receivingWindowCloses(ctx.club)].sort()[0];
      candidates.push({id:marketWindowKey()+":"+date+":"+player.id+":"+ctx.club,playerId:player.id,playerName:player.name,club:ctx.club,kind,
        fee,value:fit.value,ceiling:kind==="loan"?0:Math.max(fee,Math.floor(ceiling*20)/20),wageShare:terms?.wageShare??null,...(terms?{loanTerms:terms}:{}),
        deadline,date,windowKey:marketWindowKey(),status:"pending",
        reason:fit.reason,willing,...(saleDecision?{playerInterest:saleDecision.interest,playerReason:saleDecision.reason,playerRole:saleDecision.role}:{}),...(loanDecision?{loanInterest:loanDecision.interest,loanReason:loanDecision.reason,loanDecisionVersion:loanDecision.version}:{}),score:fit.score+(replacement?.replacementId ? .12 : 0)+(listing.status==="listed"||listing.status==="loan"?.17:0)+(loanDecision?.interest??0)*.12,counters:0});
    }
  }
  candidates.sort((a,b)=>b.score-a.score);
  const picked=[];
  for(const o of candidates){if(picked.length>=2)break;if(picked.some(x=>x.club===o.club))continue;if(o.kind==="loan"&&picked.some(x=>x.kind==="loan")&&candidates.some(x=>x.kind==="sale"&&!picked.some(y=>y.club===x.club)))continue;const same=picked.filter(x=>x.playerId===o.playerId);if(open.filter(x=>x.playerId===o.playerId).length+same.length>=2)continue;if(same.length&&(o.kind!=="sale"||same[0].kind!=="sale"||marketRandom(date+o.playerId+"offer-race")>.42))continue;picked.push(o);}
  transferMarketState.offers.push(...picked);
  return picked.length;
}
function runCpuTransfer(contexts,date,global=false,summerBatch=false){
  // A domestic round and a global round share the same persistent rosters and budgets.
  const domestic=global?contexts:contexts.filter(c=>standings.has(c.club)&&careerRosters[c.club]);
  const pendingGroups=pendingCpuBidGroups(),pendingKeys=new Set(pendingGroups.map(g=>g.key));
  const reserved=club=>managedOfferReservations(club)+cpuBidReservations(club);
  // Give quieter clubs first access to the additional summer recruitment rounds.
  // Eligibility, valuations and every deal-level decision remain unchanged.
  const activePurchases=new Map();
  if(summerBatch){
    for(const move of transferMarketState.cpuMoves)if(move.windowKey===marketWindowKey())activePurchases.set(marketCanonicalClub(move.to),(activePurchases.get(marketCanonicalClub(move.to))??0)+1);
    for(const deal of outgoingDeals)if(deal.kind==="sale"&&(deal.year??2026)===marketWindowYear()&&deal.window==="summer")activePurchases.set(marketCanonicalClub(deal.club),(activePurchases.get(marketCanonicalClub(deal.club))??0)+1);
  }
  if(summerBatch)for(const g of pendingGroups)for(const b of g.bids)if(b.status==="pending")activePurchases.set(b.club,(activePurchases.get(b.club)??0)+1);
  const buyers=domestic.map(c=>({...c,budget:Math.max(0,c.budget-reserved(c.club)),pendingBidCount:pendingCpuBidsForClub(c.club),replacementPriority:replacementClubPriority(c),fundedTargets:fundedReplacementIds(c)})).sort((a,b)=>{
    const funded=Number(b.fundedTargets.size>0)-Number(a.fundedTargets.size>0);
    if(funded)return funded;
    const activity=summerBatch?(activePurchases.get(a.club)??0)-(activePurchases.get(b.club)??0):0;
    if(activity&&Math.abs(activity)>1)return activity;
    const urgency=(b.replacementPriority??0)-(a.replacementPriority??0);
    if(urgency)return urgency;
    if(activity)return activity;
    return global?(Number(standings.has(a.club))-Number(standings.has(b.club))||((marketRandom(date+a.club)-.18*Math.min(1,a.budget/50))-(marketRandom(date+b.club)-.18*Math.min(1,b.budget/50)))):marketRandom(date+a.club)-marketRandom(date+b.club);
  });
  // Screen each seller once per round, then reuse its eligible candidates
  // for every buyer. Recompute the pool after each completed transfer.
  const sellerPool=domestic.filter(seller=>seller.roster.length-pendingCpuSalesForClub(seller.club)>20&&pendingCpuSalesForClub(seller.club)<2).map(seller=>({
    seller,candidates:formationSellerOptions(seller,global)
      .filter(({player})=>p2TransferCandidate(player)&&!outgoingDeals.some(deal=>deal.player.id===player.id)&&!realWorldLoanInfo(player,seller.club)&&!protectedLoanOption(player,seller.club)&&!cpuPlayerMovedThisWindow({...player,club:seller.club}))
      .map(record=>({...record,key:marketPlayerKey(record.player,seller.club)})).filter(record=>!pendingKeys.has(record.key)),
  }));
  for(const ctx of buyers){
    if(ctx.budget<1||ctx.roster.length+ctx.pendingBidCount>=31||ctx.pendingBidCount>=2||!receivingWindowOpen(ctx.club,date))continue;
    const choices=[];
    for(const {seller,candidates} of sellerPool){
      if(seller.club===ctx.club||global&&(standings.has(seller.club)&&standings.has(ctx.club)))continue;
      for(const record of candidates){const candidate=cpuBidCandidate(record.player,record,seller,ctx,date,global);if(candidate)choices.push(candidate);}
    }
    const score=c=>c.fit.score+(c.fit.strategy==="First-team upgrade"?.035:0)+(ctx.fundedTargets.has(c.fit.replacementId)?.45:0);
    choices.sort((a,b)=>score(b)-score(a));
    const choice=choices[0];if(!choice)continue;
    const group=createCpuBidGroup(choice,buyers,date,global);
    if(group.bids.length===1){if(commitCpuBid(group,group.bids[0],choice.player,choice.fit,date)){pruneCpuBidGroups();return {buyer:ctx.club,seller:choice.seller.club,completed:true};}closeCpuBidGroup(group,"withdrawn");continue;}
    return {buyer:ctx.club,seller:choice.seller.club,completed:false};
  }
  return null;
}
// Two routes the general rounds almost never reach: young talent moving up to
// the five biggest leagues, and MLS clubs importing from outside them. Counts
// come from completed moves, so nothing extra is saved.
function recruitExpansionPathways(contexts,date){
  if(typeof expansionPathwaysActive!=="function"||!expansionPathwaysActive())return [];
  const rules=marketExpansionPolicy.pathways,window=activeTransferWindow(),key=marketWindowKey(),completed=[];
  const league=club=>expansionClubPolicy(club)?.leagueId??null;
  const top=club=>rules.topLeagues.includes(marketClubLeague(club));
  const moves=()=>[...transferMarketState.cpuMoves.filter(m=>m.windowKey===key&&m.kind!=="release"),
    ...pendingCpuBidGroups().map(g=>({from:g.from,to:g.bids[0].club}))];
  const cache=new Map(contexts.map(c=>[c.club,c]));
  const context=club=>{let c=cache.get(club);if(!c)cache.set(club,c=recruitmentContext(club));return {...c,budget:unreservedRecruitBudget(club),pendingBidCount:pendingCpuBidsForClub(club)};};
  const sellers=new Map();
  const seller=club=>{let s=sellers.get(club);if(!s){const c=context(club);sellers.set(club,s={seller:c,options:c.roster.length-pendingCpuSalesForClub(club)>20&&pendingCpuSalesForClub(club)<2?formationSellerOptions(c,true):[]});}return s;};
  const available=(player,club)=>p2TransferCandidate(player)&&!outgoingDeals.some(d=>d.player.id===player.id)&&!realWorldLoanInfo(player,club)&&!protectedLoanOption(player,club)&&!cpuPlayerMovedThisWindow({...player,club})&&!activeCpuBidForPlayer(player,club);
  // Between several suitors a rising player usually picks the stronger club.
  const appeal=c=>c.buyer.standard+6*marketRandom(date+c.player.name+c.buyer.club)+4*c.fit.score;
  const attempt=(from,record,buyers,route)=>{
    const {seller:s,options}=seller(from);
    // Roster rows are rebuilt per read until a club changes, so match by key.
    const wanted=marketPlayerKey(record.player,from),fresh=options.find(o=>marketPlayerKey(o.player,from)===wanted);
    if(!fresh)return false;
    const choices=buyers.map(b=>cpuBidCandidate(fresh.player,fresh,s,context(b),date,false,route)).filter(Boolean)
      .sort((a,b)=>appeal(b)-appeal(a)||a.buyer.club.localeCompare(b.buyer.club));
    if(!choices.length)return false;
    // One agreed bid: the suitor that values him most.
    const group=createCpuBidGroup(choices[0],[],date,false);
    if(!commitCpuBid(group,group.bids[0],choices[0].player,choices[0].fit,date)){closeCpuBidGroup(group,"withdrawn");return false;}
    pruneCpuBidGroups();sellers.delete(from);sellers.delete(group.bids[0].club);cache.delete(from);cache.delete(group.bids[0].club);
    completed.push({buyer:group.bids[0].club,seller:from,completed:true});return true;
  };
  const everyClub=[...new Set([...standings.keys(),...careerWorldMembership.keys(),...Object.keys(leagueRosters),...marketArchiveClubs.keys(),...careerMarketLeagueCatalog.clubs()].map(marketCanonicalClub))].filter(c=>c!==managedClub&&marketCpuRoster(c).length>=15);
  // 1. Step up.
  const step=rules.stepUp,upward=m=>league(marketCanonicalClub(m.from))&&top(marketCanonicalClub(m.to));
  let room=Math.min(step.perRun[window],step.perWindow[window]-moves().filter(upward).length);
  if(room>0){
    const buyers=everyClub.filter(top);
    // The very best prospects are on the biggest clubs' radar, not a random few.
    const strength=new Map(buyers.map(b=>[b,context(b).standard]));
    const biggest=[...buyers].sort((a,b)=>strength.get(b)-strength.get(a)).slice(0,20);
    const targets=careerMarketLeagueCatalog.clubs().map(marketCanonicalClub).filter(c=>c!==managedClub).flatMap(club=>marketCpuRoster(club).map(player=>{
      const age=calculatePlayerAge(valuationBirthDate(player,club),marketToday());
      if(!(age<=25))return null;
      const ovr=developmentDisplay(playerImpact(player,club),player.position);
      const potential=developmentDisplay(developmentEntry(player,club)?.[1]??playerImpact(player,club),player.position);
      if(!marketExpansionPolicy.stepUpCandidate({age,ovr,potential}))return null;
      const id=marketPlayerKey(player,club);
      return marketRandom(careerId+key+id+"step")<(potential>=step.starPotential?step.starInterest:step.interest)[window]?{club,player,potential,rank:ovr+potential+marketRandom(careerId+key+id+"rank")*8}:null;
    }).filter(Boolean)).sort((a,b)=>b.rank-a.rank).slice(0,step.scouted);
    for(const t of targets){
      if(room<=0)break;
      const done=moves();
      if(done.filter(m=>upward(m)&&marketCanonicalClub(m.from)===t.club).length>=step.perSeller[window]||!available(t.player,t.club))continue;
      const price=marketValueMillions(t.player,t.club);
      const able=buyers.filter(b=>done.filter(m=>upward(m)&&marketCanonicalClub(m.to)===b).length<step.perBuyer&&unreservedRecruitBudget(b)>=price*.8)
        .sort((a,b)=>marketRandom(date+t.player.name+a)-marketRandom(date+t.player.name+b));
      const open=[...new Set([...(t.potential>=84?able.filter(b=>biggest.includes(b)):[]),...able.slice(0,24)])];
      if(attempt(t.club,t,open,"step"))room--;
    }
  }
  // 2. MLS imports from below the top five (or a veteran from them).
  const mls=rules.mlsImport,imported=club=>moves().filter(m=>marketCanonicalClub(m.to)===club&&league(marketCanonicalClub(m.from))!=="mls").length;
  const shoppers=everyClub.filter(c=>league(c)==="mls"&&marketRandom(careerId+key+c+"import")<mls.interest[window]&&imported(c)<mls.perBuyer[window])
    .sort((a,b)=>marketRandom(date+a+"shop")-marketRandom(date+b+"shop")).slice(0,mls.perRun);
  const sources=everyClub.filter(c=>league(c)!=="mls"&&!top(c));
  for(const club of shoppers){
    const buyer=context(club);
    const looked=[...sources].sort((a,b)=>marketRandom(date+club+a)-marketRandom(date+club+b)).slice(0,14);
    const choices=looked.flatMap(from=>{
      const {seller:s,options}=seller(from);
      return options.filter(o=>o.age<=mls.maxAge&&available(o.player,from)&&o.value<=buyer.budget&&o.wage<=buyer.wageCap)
        .map(o=>cpuBidCandidate(o.player,o,s,buyer,date,false,true)).filter(Boolean);
    }).sort((a,b)=>b.fit.score-a.fit.score||a.player.name.localeCompare(b.player.name));
    for(const c of choices.slice(0,4))if(attempt(c.seller.club,c.record,[club],"import"))break;
  }
  return completed;
}
function runTransferMarket(force=false){
  expireCpuBidGroups();
  expireCareerLoanOptions();
  pruneReplacementNeeds();
  if(activeTransferWindow()==="summer")reviewCpuContracts();
  if(!realisticTransfers()||!activeTransferWindow())return 0;
  const date=marketToday(),key=marketWindowKey();
  expireMarketOffers();
  const completed=settleCpuBidGroups(date);
  const previous=transferMarketState.lastRun[key];
  if(previous===date||!force&&previous&&date<marketDatePlus(previous,3)){refreshCompletedMarketDeals(completed);return 0;}
  transferMarketState.lastRun[key]=date;
  const clubs=[...new Set([...standings.keys(),...careerWorldMembership.keys(),...Object.keys(leagueRosters),...marketArchiveClubs.keys(),...Object.keys(europeanClubData),...careerMarketLeagueCatalog.clubs()].map(marketCanonicalClub))].filter(c=>c!==managedClub&&marketCpuRoster(c).length>=15);
  // Roughly two to three recruits per eligible club over a fully advanced
  // summer, attempted through the same transfer rules. January retains its
  // smaller existing volume. A failed recruitment round is never forced.
  const summer=activeTransferWindow()==="summer";
  const domestic=clubs.filter(c=>standings.has(c));
  const international=clubs.filter(c=>!standings.has(c)).sort((a,b)=>marketRandom(date+a+"pool")-marketRandom(date+b+"pool")).slice(0,summer?52:24);
  const refresh=(contexts,deal)=>deal?contexts.map(c=>c.club===deal.buyer||c.club===deal.seller?recruitmentContext(c.club):c):contexts;
  let contexts=[...domestic,...international].map(recruitmentContext);
  for(const deal of recruitCpuFreeAgents(contexts,date)){completed.push(deal);contexts=refresh(contexts,deal);}
  const rounds=summer?Math.max(8,Math.min(18,Math.ceil(clubs.length*2.4/21))):2;
  const domesticRounds=summer?Math.max(1,Math.min(rounds-1,Math.round(rounds*domestic.length/clubs.length))):1;
  for(const [global,count] of [[false,domesticRounds],[true,rounds-domesticRounds]]){
    for(let i=0;i<count;i++){
      const deal=runCpuTransfer(contexts,date,global,summer);
      if(!deal)break;
      if(deal.completed){completed.push(deal);contexts=refresh(contexts,deal);}
    }
  }
  for(const deal of recruitExpansionPathways(contexts,date)){completed.push(deal);contexts=refresh(contexts,deal);}
  for(const deal of recruitPriorityClubs(contexts,date)){completed.push(deal);contexts=refresh(contexts,deal);}
  for(const deal of settleCpuBidGroups(date)){completed.push(deal);contexts=refresh(contexts,deal);}
  refreshCompletedMarketDeals(completed);
  // Keep the user-facing offer pool and two-offer limit unchanged.
  const offerClubs=new Set([...domestic,...international.slice(0,24)]);
  const offers=generateManagedOffers(contexts.filter(c=>offerClubs.has(c.club)).map(c=>({...c,budget:Math.max(0,c.budget-cpuBidReservations(c.club))})),date);
  renderMarketOfferNotice();
  return offers;
}
function refreshCompletedMarketDeals(completed){
  if(scoutingReady&&completed.length){
    syncCpuMarketRecords();
    const items=[...marketLeague.options].map(o=>[o.value,o.textContent]);
    for(const deal of completed){const league=marketClubLeague(deal.buyer);if(!items.some(([value])=>value===league))items.push([league,league]);}
    if(items.length!==marketLeague.options.length)populateLeagueMenu(items);
    renderMarketClubFilter();
  }
}
let summerAdvancing=false;
function summerAdvanceAvailable(){
  return !summerAdvancing&&activeTransferWindow()==="summer"&&(atEnd||!active&&!nextManagedFixture&&!running);
}
function summerAdvanceDays(){
  if(atEnd)return Math.max(0,Math.min(3,Math.round((Date.parse(marketDatePlus(nextSeasonKickoff,-1))-Date.parse(marketToday()))/86400000)));
  const today=marketToday(),end=summerMarketEnd(marketWindowYear());
  return Math.max(0,Math.min(3,Math.round((Date.parse(end)-Date.parse(today))/86400000)));
}
function renderSummerAdvanceButton(){
  const button=document.querySelector("#calendar-summer-advance");
  const days=activeTransferWindow()==="summer"?summerAdvanceDays():0;
  button.hidden=!summerAdvanceAvailable()||!days;
  button.disabled=preparingSeasonRollover||careerSaveFailed||blockedSeasonSave||!days;
  if(days)button.textContent="Advance "+days+" days";
}
function renderSummerCalendarControls(){
  const summer=activeTransferWindow()==="summer";
  const panel=document.querySelector("#summer-calendar-panel");
  panel.hidden=!summer;
  renderSummerAdvanceButton();
  if(!summer)return;
  const day=Math.max(0,Math.round((Date.parse(marketToday())-Date.parse(summerMarketStart(marketWindowYear())))/86400000)), max=Math.round((Date.parse(summerMarketEnd(marketWindowYear()))-Date.parse(summerMarketStart(marketWindowYear())))/86400000);
  const fixtureNote=document.querySelector("#summer-calendar-next-fixture");
  if(atEnd){
    fixtureNote.textContent="League kick-off scheduled for "+format({day:"numeric",month:"long"}).format(new Date(nextSeasonKickoff));
  }else{
    const first=seasonFixtures[0]?.[0];
    const next=fixtures.find(f=>f.date>=marketToday()&&!results.has(f.date));
    const dateText=date=>format({day:"numeric",month:"long"}).format(new Date(date));
    fixtureNote.textContent=(first?"League opens "+dateText(first):"")
      +(next?(first?" · ":"")+"Next match: "+next.opponent+" ("+(next.home?"H":"A")+") · "+dateText(next.date):"");
  }
  document.querySelector("#summer-calendar-budget").textContent=budgetLabel(budget);
  document.querySelector("#summer-calendar-offers").textContent=realisticTransfers()?pendingMarketOffers().length:0;
  document.querySelector("#summer-calendar-moves").textContent=transferDealRows().filter(r=>r.windowKey===marketWindowKey()).length;
  const progress=document.querySelector("#summer-calendar-progress");
  progress.max=Math.max(1,max);progress.value=Math.min(day,max);
  document.querySelector("#summer-calendar-progress-label").textContent=day>=max?"Deadline day · closes tonight":(max-day)+" days remaining · closes "+format({day:"numeric",month:"long"}).format(new Date(summerMarketEnd(marketWindowYear())));
}
function renderMarketOfferNotice(){
  const notice=document.querySelector("#offer-notice");
  if(!notice)return;
  const pending=realisticTransfers()?pendingMarketOffers().length:0;
  notice.hidden=!pending||activeTransferWindow()==="summer";
  renderSummerCalendarControls();
  notice.textContent=pending+" transfer "+(pending===1?"offer":"offers")+" awaiting decision";
  const nav=document.querySelector("#transfers-nav");
  if(nav)tlNavCount(pending);
  const badge=document.querySelector("#transfer-shortcut-offer-count");
  if(badge){badge.hidden=!pending;badge.textContent=pending+" pending";}
  const description=document.querySelector("#transfer-offer-card-description");
  if(description)description.textContent=realisticTransfers()?"Review and negotiate incoming bids":"Manage your transfer system";
  tcRenderSummary();
}
async function updateOfferStatus(offer,status){
  const before=offer.status;offer.status=status;
  if(!await storeSeason()){offer.status=before;marketOfferMessage("The offer decision could not be saved.");return false;}
  renderOfferInbox();renderMarketOfferNotice();if(status==="rejected")tcFeedbackMessage("Rejected the "+offer.kind+" offer from "+offer.club+" for "+offer.playerName+".","info");return true;
}
function marketOfferMessage(message){tcFeedbackMessage(message,/(declin|withdraw|no longer|could not|cannot|unable|exceeds|invalid|enter a|insufficient)/i.test(message)?"warn":/(has joined|signed permanently|agreed|now offering)/i.test(message)?"success":"info");}
async function acceptMarketOffer(offer){
  expireMarketOffers();
  const player=managedPlayers().find(p=>p.id===offer.playerId);
  if(offer.status!=="pending"||!player||!canDepart(player,offer.kind)||!activeTransferWindow()||offer.windowKey!==marketWindowKey()){marketOfferMessage("This offer is no longer available or would leave your squad short.");return false;}
  if(!offer.willing){
    if(offer.kind==="loan"){
      const other=transferMarketState.offers.filter(o=>o!==offer&&o.playerId===offer.playerId&&o.kind==="loan"&&o.windowKey===offer.windowKey&&o.status==="pending"&&!o.willing);
      const original=other.map(o=>({o,status:o.status,reason:o.reason}));
      other.forEach(o=>{o.status="withdrawn";o.reason="Club withdrew after preliminary talks with the player";});
      if(!await updateOfferStatus(offer,"player declined"))original.forEach(({o,status,reason})=>{o.status=status;o.reason=reason;});
      marketOfferMessage(offer.playerName+" declined the loan. "+(offer.loanReason??"Clubs will now look for a better destination."));
    }else{
      await updateOfferStatus(offer,"player declined");marketOfferMessage(offer.playerName+" declined the proposed move. "+(offer.playerReason??"The player preferred to stay."));
    }
    return false;
  }
  if(offer.fee>unreservedRecruitBudget(offer.club,null,offer.id)+1e-7){await updateOfferStatus(offer,"withdrawn");marketOfferMessage(offer.club+" can no longer afford the offer.");return false;}
  if(offer.kind==="loan"&&!validateOutgoingLoan(offer,player)){marketOfferMessage("The borrower can no longer meet the agreed wage or role terms, or the parent contract is too short.");return false;}
  const previous=offer.status;offer.status="accepted";
  const other=pendingMarketOffers().filter(o=>o.playerId===offer.playerId);
  other.forEach(o=>o.status="withdrawn");
  const ok=await completeOutgoingTransfer({player,kind:offer.kind,window:activeTransferWindow(),fee:offer.fee,club:offer.club,wageShare:offer.wageShare,loanTerms:offer.loanTerms,offerId:offer.id});
  if(!ok){offer.status=previous;other.forEach(o=>o.status="pending");}
  renderOfferInbox();renderMarketOfferNotice();marketOfferMessage(ok?offer.playerName+" has joined "+offer.club+".":"The deal could not be completed or saved.");return ok;
}
async function counterMarketOffer(offer,fee){
  if(offer.status!=="pending"||offer.kind!=="sale"||!Number.isFinite(fee)||fee<=offer.fee){marketOfferMessage("Enter a counteroffer above the current fee.");return false;}
  const old={...offer};offer.counters++;
  const limit=Math.floor(Math.min(offer.ceiling,unreservedRecruitBudget(offer.club,null,offer.id))*20)/20;
  if(fee<=limit)offer.fee=Math.min(limit,roundTransferFee(fee));
  else if(offer.counters>=3||limit<=offer.fee)offer.status="withdrawn";
  else offer.fee=Math.min(limit,roundTransferFee(offer.fee+(limit-offer.fee)*.55));
  if(!await storeSeason()){Object.assign(offer,old);return false;}
  renderOfferInbox();renderMarketOfferNotice();
  marketOfferMessage(offer.status==="withdrawn"?offer.club+" withdrew from negotiations.":offer.club+" is now offering "+budgetLabel(offer.fee)+".");return true;
}
function offerButton(label,fn,primary=false){const b=document.createElement("button");b.type="button";b.textContent=label;if(primary)b.className="primary";b.addEventListener("click",fn);return b;}
function renderTransferSettings(){
  const mode=document.querySelector("#transfer-realism");mode.value=transferMarketState.mode;
  document.querySelector("#offer-pause").checked=transferMarketState.pause;
  document.querySelector("#offer-pause").closest("label").hidden=!realisticTransfers();
  document.querySelector("#trial-offer-settings-title").textContent="Transfer settings · "+(realisticTransfers()?"Realistic offers":"Manual transfers");
}
function renderOfferInbox(focusId){
  expireMarketOffers();renderMarketOfferNotice();renderLoanDashboard();
  renderTransferSettings();
  tcRenderNavigation(focusId);
  document.querySelector("#offer-window").textContent=activeTransferWindow()?marketToday()+" · "+activeTransferWindow()+" window":"Offers arrive during open transfer windows.";
  const marketAdvance=document.querySelector("#offer-advance");
  const daysLeft=activeTransferWindow()==="summer"?summerAdvanceDays():0;
  marketAdvance.hidden=!summerAdvanceAvailable()||!realisticTransfers()||!daysLeft;
  marketAdvance.disabled=preparingSeasonRollover||careerSaveFailed||blockedSeasonSave||!daysLeft;
  marketAdvance.textContent="Advance summer market "+daysLeft+" days";
  if(!realisticTransfers())return;
  const list=document.querySelector("#offer-list");
  const selection=tcOfferSelection(),offers=selection.offers;
  list.replaceChildren(...offers.map(offer=>{
    const card=document.createElement("article");card.className="offer-card stack";
    const heading=document.createElement("strong");heading.textContent=offer.playerName+" · "+offer.club;
    const detail=document.createElement("p");detail.textContent=offer.kind==="sale"?budgetLabel(offer.fee)+" transfer fee"+(offer.value?" · Market estimate "+budgetLabel(offer.value):""):"Loan · "+offer.wageShare+"% wage coverage";
    const reason=document.createElement("small");reason.textContent=offer.reason+" · "+(offer.status==="pending"?"Reply by "+offer.deadline:offer.status);
    card.append(heading,detail,reason);
    tcOfferCard(card,offer,heading,detail,reason);
    if(offer.kind==="sale"&&offer.playerInterest&&(offer.status==="pending"||offer.status==="player declined")){const interest=document.createElement("small");interest.className="source";interest.textContent=offer.playerInterest+" · "+offer.playerRole+" · "+offer.playerReason;card.append(interest);}
    if(offer.kind==="loan"&&offer.loanTerms){const terms=document.createElement("p");terms.className="source";terms.textContent=loanTermText(offer.loanTerms);card.append(terms);}
    if(offer.kind==="loan"&&offer.status==="pending"&&Number.isFinite(offer.loanInterest)){
      const interest=document.createElement("small");interest.className="source";
      interest.textContent="Player interest: "+(offer.loanInterest>=.76?"Strong":offer.loanInterest>=.61?"Possible":"Uncertain")+" · Subject to player agreement";
      card.append(interest);
    }
    if(offer.kind==="loan"&&offer.status==="player declined"&&offer.loanReason){
      const note=document.createElement("small");note.textContent=offer.loanReason;card.append(note);
    }
    if(offer.status==="pending"&&offer.kind==="sale"){const rivals=pendingMarketOffers().filter(o=>o!==offer&&o.playerId===offer.playerId&&o.kind==="sale");if(rivals.length){const note=document.createElement("small");note.className="bid-race-note";note.textContent=(rivals.length+1)+" clubs bidding · "+rivals.map(o=>o.club+" "+budgetLabel(o.fee)).join(" / ");card.append(note);}}
    if(offer.status==="pending"){
      const actions=document.createElement("div");actions.className="offer-actions";
      actions.append(offerButton("Accept",()=>acceptMarketOffer(offer),true),offerButton("Reject",()=>updateOfferStatus(offer,"rejected")));
      if(offer.kind==="sale"){
        const input=document.createElement("input");input.type="number";input.min="0.05";input.step=".05";
        input.value=String(Math.round(careerMoney(offer.fee)*1.15*100)/100);input.setAttribute("aria-label","Counteroffer in "+careerCurrencySymbol+" millions");
        const counterRow=document.createElement("div");counterRow.className="offer-counter-row";
        const counterLabel=document.createElement("label");counterLabel.className="offer-counter-label";
        const title=document.createElement("span");title.className="offer-counter-title";title.textContent="Counteroffer";
        const value=document.createElement("span");value.className="offer-counter-value";
        const money=document.createElement("span");money.textContent=careerCurrencySymbol;money.setAttribute("aria-hidden","true");
        const unit=document.createElement("span");unit.textContent="m";unit.setAttribute("aria-hidden","true");
        value.append(money,input,unit);counterLabel.append(title,value);
        const send=offerButton("Send counter",()=>counterMarketOffer(offer,fromCareerMoney(Number(input.value))));
        send.classList.add("offer-counter-send");counterRow.append(counterLabel,send);actions.append(counterRow);
        const strongest=Math.max(0,...pendingMarketOffers().filter(o=>o!==offer&&o.playerId===offer.playerId&&o.kind==="sale").map(o=>o.fee));if(strongest>offer.fee&&strongest<=Math.min(offer.ceiling,unreservedRecruitBudget(offer.club,null,offer.id))){const match=offerButton("Ask to match "+budgetLabel(strongest),()=>counterMarketOffer(offer,strongest));match.classList.add("match-rival-bid");actions.append(match);}
      }
      if(offer.kind==="loan"&&offer.loanTerms){const box=document.createElement("details");box.className="career-loan-box";const summary=document.createElement("summary");summary.textContent="Negotiate loan terms";box.append(summary,loanTermsForm(offer.loanTerms,t=>loanCounterOffer(offer,t),{counter:true}));card.append(box);}
      card.append(actions);
    }
    return card;
  }));
  tcArrangeOffers(selection);
  const listings=document.querySelector("#offer-listings");
  const rows=managedPlayers().sort((a,b)=>a.name.localeCompare(b.name)).map(player=>{
    const row=document.createElement("div");row.className="offer-listing";row.dataset.player=player.id;
    const canSell=canDepart(player,"sale"),canLoan=canDepart(player,"loan");
    const identity=document.createElement("div");identity.className="tc-listing-player";
    const name=document.createElement("strong");name.textContent=player.name;identity.append(name);
    const restriction=departureRestriction(player);
    if(restriction){const note=document.createElement("small");note.className="source";note.textContent=restriction;identity.append(note);}
    const status=document.createElement("select");status.setAttribute("aria-label",player.name+" transfer status");
    for(const [value,label] of Object.entries(marketStatusLabels)){
      if(canLoan&&!canSell&&value==="listed")continue;
      status.append(selectOption(value,canLoan&&!canSell&&value==="open"?"Sale locked · next window":label));
    }
    const listing=marketStateFor(player);status.value=canLoan&&!canSell&&listing.status==="listed"?"open":listing.status;
    status.disabled=!canSell&&!canLoan;
    const ask=document.createElement("input");ask.type="number";ask.min=".05";ask.step=".05";ask.placeholder="Asking price ("+careerCurrencySymbol+"m)";
    ask.value=listing.asking?String(careerMoney(listing.asking)):"";ask.setAttribute("aria-label",player.name+" asking price");
    ask.disabled=!canSell||status.value==="loan";
    const save=async()=>{
      if(status.disabled||(!canSell&&status.value==="listed"))return;
      ask.disabled=!canSell||status.value==="loan";
      const before=transferMarketState.status[player.id];transferMarketState.status[player.id]={status:status.value,asking:Number(ask.value)>0?fromCareerMoney(Number(ask.value)):null};if(!await storeSeason()){if(before)transferMarketState.status[player.id]=before;else delete transferMarketState.status[player.id];renderOfferInbox();marketOfferMessage("The listing could not be saved.");}else{tcFilterListings();tcFeedbackMessage(player.name+" · Listing updated","success");}
    };
    status.addEventListener("change",save);ask.addEventListener("change",save);
    row.append(identity,status,ask);return row;
  });
  listings.replaceChildren(...rows);
  tcFilterListings();if(tcCurrentTab(focusId)==="market"){renderCpuDealPreview();tcRenderMarketWatch();}
  if(focusId&&!tcTabs.has(focusId))rows.find(r=>r.dataset.player===focusId)?.scrollIntoView({block:"center"});
}
document.querySelector("#transfer-realism").addEventListener("change",async event=>{
  const before=transferMarketState.mode,groups=structuredClone(transferMarketState.cpuBidGroups),stats=structuredClone(transferMarketState.cpuBidStats);transferMarketState.mode=event.target.value;
  expireCpuBidGroups();if(!await storeSeason()){transferMarketState.mode=before;transferMarketState.cpuBidGroups=groups;transferMarketState.cpuBidStats=stats;renderOfferInbox();render();return;}
  if(realisticTransfers()&&activeTransferWindow()){runTransferMarket(true);await storeSeason();}
  renderOfferInbox();render();
});
document.querySelector("#offer-pause").addEventListener("change",async event=>{transferMarketState.pause=event.target.checked;await storeSeason();});
async function advanceSummerMarket(){
  if(!summerAdvanceAvailable()||preparingSeasonRollover||careerWriteInFlight||careerSaveFailed||blockedSeasonSave)return false;
  const days=summerAdvanceDays();
  if(!days)return false;
  if(!atEnd&&teamSheetHasDraft()){
    location.hash="#calendar";lineupDraftWarning.hidden=false;return false;
  }
  summerAdvancing=true;
  renderSummerAdvanceButton();
  try{
    if(atEnd){
      // Legacy/untracked boundary summer: never move the market backwards.
      const day=marketDatePlus(marketToday(),days);
      transferMarketState.summerDays[seasonYear]=Math.round((Date.parse(day)-Date.parse(summerMarketStart(seasonYear)))/86400000);
      runTransferMarket(true);
      if(!await storeSeason())return false;
      showDate();
    }else{
      const target=marketDatePlus(iso(simulationDate),days);
      simulationRunPurpose="calendar";
      // A tick can start an async durable write. Wait for that write before
      // the next tick to advance all leagues, cups, and the shared market.
      while(iso(simulationDate)<target&&!atEnd){
        const more=tick();
        const write=matchSavePromise??careerWriteInFlight;
        if(write&&!await write)return false;
        if(!more)break;
      }
    }
    return !careerSaveFailed;
  }finally{
    summerAdvancing=false;simulationRunPurpose=null;
    renderSimulationControls();
    if(location.hash.startsWith("#offers"))renderOfferInbox();
  }
}
document.querySelector("#offer-advance").addEventListener("click",advanceSummerMarket);
document.querySelector("#calendar-summer-advance").addEventListener("click",advanceSummerMarket);
