// Transfer preferences are career-local simulations, not claims about real players.
const preferenceClamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
function playerTransferPreference(input){
 const age=input.age??26,young=age<=23,veteran=age>=31;
 const weights=young?[.46,.20,.10,.16,.08]:veteran?[.27,.19,.10,.28,.16]:[.34,.25,.16,.19,.06];
 const role=preferenceClamp((input.targetOpportunity??.55)-(input.currentOpportunity??.55),-1,1);
 const stature=preferenceClamp(((input.targetStandard??75)-(input.currentStandard??75))/15,-1,1);
 const europe=preferenceClamp(Number(input.targetEurope??0)-Number(input.currentEurope??0),-1,1);
 // Pay matters with diminishing returns; an enormous wage is not a purchase of consent.
 const wageRatio=(input.offerWage??input.currentWage??25000)/Math.max(1,input.currentWage??25000);
 const wages=preferenceClamp(Math.log2(Math.max(.25,wageRatio)),-1,1);
 const security=preferenceClamp(((input.years??3)-3)/3,-1,1);
 const loyalty=input.freeAgent?0:preferenceClamp(input.loyalty??.04,0,.10)*(input.currentOpportunity??.5);
 const rival=input.rivalry==='major'?.065:input.rivalry==='regional'?.02:0;
 const factors=[role,stature,europe,wages,security];
 const score=preferenceClamp(.57+factors.reduce((n,x,i)=>n+x*weights[i],0)-loyalty-rival+(input.freeAgent?.08:0));
 const threshold=.43+preferenceClamp(input.caution??0,-.035,.035);
 const reasons=[];const factor=(n,positive,negative)=>{if(n>.12)reasons.push({n,text:positive});else if(n<-.12)reasons.push({n,text:negative});};
 factor(role,'Better chance of regular football','Concern about playing time');factor(stature,'An attractive step up in club outlook','A less attractive sporting outlook');factor(europe,'Stronger European football outlook','Less favorable European football outlook');factor(wages,'Improved personal terms','Lower wages');factor(security,'Longer contract security','Shorter contract security');if(Number.isFinite(input.currentRank)&&Number.isFinite(input.targetRank)&&Math.abs(input.currentRank-input.targetRank)>=4){const n=preferenceClamp((input.currentRank-input.targetRank)/20,-.4,.4);reasons.push({n,text:n>0?'Better league position this season':'Currently lower in the league'});}
 if(Number.isFinite(input.currentHistory)&&Number.isFinite(input.targetHistory)&&Math.abs(input.targetHistory-input.currentHistory)>=6){const n=preferenceClamp((input.targetHistory-input.currentHistory)/40,-.4,.4);reasons.push({n,text:n>0?'Historic club stature':'Less historic prestige'});}
 if(loyalty>.055)reasons.push({n:-loyalty,text:'Established at current club'});if(rival)reasons.push({n:-rival,text:'Reluctant to join a rival'});
 reasons.sort((a,b)=>Math.abs(b.n)-Math.abs(a.n));const willing=score>=threshold;
 const relevant=reasons.filter(r=>willing?r.n>0:r.n<0).map(r=>r.text);
 return {score:Math.round(score*1000)/1000,willing,interest:score>=.70?'Strong interest':score>=threshold?'Interested':score>=threshold-.10?'Hesitant':'Unlikely to agree',reason:relevant.slice(0,2).join(' · ')||'Considering career fit and personal terms',role:(input.targetOpportunity??.55)>=.75?'First-team opportunity':(input.targetOpportunity??.55)>=.45?'Rotation opportunity':'Competition for minutes'};
}
// Club identity/prestige is an independent game-design prior, not the current table.
const preferenceClubKey=value=>String(value??"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const historicalMarquee=new Set(['Real Madrid','FC Barcelona','Manchester United','Liverpool','FC Bayern Munich','AC Milan','Juventus FC','Inter Milan'].map(preferenceClubKey));
const historicalLeading=new Set(['Arsenal','Chelsea','Manchester City','Atlético de Madrid','Atlético Madrid','Paris Saint-Germain','Borussia Dortmund','SL Benfica','FC Porto','Ajax Amsterdam','Sporting CP'].map(preferenceClubKey));
const historicalEstablished=new Set(['Tottenham Hotspur','Newcastle United','Aston Villa','Everton','Athletic Bilbao','Sevilla FC','Valencia CF','AS Roma','SSC Napoli','Olympique Marseille','Olympique Lyon','PSV Eindhoven','Feyenoord Rotterdam','Celtic FC','Rangers FC'].map(preferenceClubKey));
function historicalClubStature(club,defaultStandard=74){const key=preferenceClubKey(club);return historicalMarquee.has(key)?92:historicalLeading.has(key)?86:historicalEstablished.has(key)?80:preferenceClamp(defaultStandard,58,78);}
let preferenceRankCache;
function preferenceRankSnapshot(){
 const key=seasonYear+':'+iso(simulationDate)+':'+reports.size+':'+atEnd;
 if(preferenceRankCache?.key===key)return preferenceRankCache.rows;
 const ranked=rankedStandings(),rows=new Map(ranked.map((r,i)=>[marketCanonicalClub(r.club),{rank:i+1,played:r.played,count:ranked.length}]));preferenceRankCache={key,rows};return rows;
}
function preferenceClubOutlook(standard,history,rank=null){
 const confidence=rank?preferenceClamp(rank.played/16):0;
 const performance=rank?90-22*(rank.rank-1)/Math.max(1,rank.count-1):standard;
 const tableWeight=.36*confidence;
 return standard*(.74-tableWeight)+history*.26+performance*tableWeight;
}
function preferenceStature(club,standard){return preferenceClubOutlook(standard,historicalClubStature(club,standard),preferenceRankSnapshot().get(marketCanonicalClub(club)));}
function preferenceEuropeanOutlook(participation,rank=null,summer=false){
 if(!rank)return .74*participation+.26*.30;
 const projected=rank.rank<=4?.92:rank.rank<=7?.72:rank.rank<=10?.50:rank.rank<=14?.28:.12;
 const confidence=preferenceClamp(rank.played/16),futureWeight=(summer?.85:.72)*confidence;
 return preferenceClamp((1-futureWeight)*participation+futureWeight*projected);
}
function preferenceEuropean(club){
 const canonical=marketCanonicalClub(club);let participation=0;
 for(const k of europeanKeys)if(seasonOpening[k]?.clubs?.some(c=>marketCanonicalClub(c)===canonical))participation=Math.max(participation,k==='champions'?1:k==='europa'?.72:.48);
 return preferenceEuropeanOutlook(participation,preferenceRankSnapshot().get(canonical),atEnd);
}
function preferenceOpportunity(player,club,ctx,fit=null,sourceClub=club){
 if(fit?.strategy)return ({'First-team upgrade':.88,'First-team replacement':.88,'Replacement depth':.57,'Succession signing':.64,'Competitive squad depth':.57,'Step-up squad place':.66,'Step-up prospect':.60,'High-potential prospect':.42,'High-potential prospects':.42})[fit.strategy]??.58;
 const roster=ctx?.roster??(club===managedClub?managedPlayers():marketCpuRoster(club));
 if(club===managedClub&&roster.some(p=>p.id&&p.id===player.id)){
  const slot=reconciledOrder(savedTeamSheet.order,savedTeamSheet.formation,availableTeam()).indexOf(player.id);
  if(slot>=0){const planned=slot<firstBench?.9:slot<firstReserve?.55:.23;
   // At the live opening, actual selection history tempers the nominal XI.
   const minutes=seasonYear===2026?cpuPlayerProfile(player,club)?.[0]:null;
   return Number.isFinite(minutes)?planned*.74+preferenceClamp(minutes)*.26:planned;
  }
 }
 const ovr=developmentDisplay(playerImpact(player,sourceClub),player.position);
 // Compare the offered player's natural position to the actual destination XI,
 // not all defenders/midfielders together. In particular LB/RB depth matters.
 if(sourceClub!==club){
  let slots=[];
  if(club===managedClub){const plan=managedMatchPlan();slots=plan.roles.map((role,i)=>({role,starterQuality:plan.lineup[i]?developmentDisplay(playerImpact(plan.lineup[i],club),plan.lineup[i].position):null}));}
  else if(ctx?.needs)slots=cpuRecruitmentPlan(ctx).slots;
  const compatible=slots.map(slot=>({slot,fit:playerRoleFit(player,sourceClub,slot.role)})).filter(x=>x.fit<=1);
  if(compatible.length)return Math.max(...compatible.map(({slot,fit})=>slot.starterQuality==null?.94:preferenceClamp(.76+(ovr-slot.starterQuality-(fit===1?2:0))*.055,.18,.94)));
 }
 const group=(ctx?.byRole?.[player.position]??roster.filter(p=>p.position===player.position).map(p=>({player:p,ovr:developmentDisplay(playerImpact(p,club),p.position)}))).filter(r=>!sameLoanPlayer(r.player,player)).sort((a,b)=>b.ovr-a.ovr);
 const slots=({GK:1,DEF:4,MID:3,FWD:3})[player.position]??2,bar=group[slots-1]?.ovr;
 if(!Number.isFinite(bar))return .9;
 return preferenceClamp(.72+(ovr-bar)*.045,.18,.94);
}
function preferenceClubContext(club){
 if(club===managedClub){const roster=managedPlayers(),byRole={};for(const p of roster)(byRole[p.position]??=[]).push({player:p,ovr:developmentDisplay(playerImpact(p,club),p.position)});return {club,roster,byRole,standard:recruitmentSquadStandard(byRole)};}
 if(club===freeAgentClub.name)return {club,roster:[],byRole:{},standard:75};return recruitmentContext(club);
}
function assessCareerTransferPreference(player,seller,buyer,fit=null,terms={}){
 const origin=seller.club,destination=buyer.club,freeAgent=origin===freeAgentClub.name;
 const key=fitnessIdentity(player,origin),age=fit?.age??calculatePlayerAge(valuationBirthDate(player,origin),marketToday());
 const currentWage=terms.currentWage??fit?.wage??marketWage(player,origin),offerWage=terms.offerWage??currentWage;
 const currentOpportunity=freeAgent?.18:preferenceOpportunity(player,origin,seller),targetOpportunity=preferenceOpportunity(player,destination,buyer,fit,origin);
 return playerTransferPreference({age,currentOpportunity,targetOpportunity,currentRank:freeAgent?null:preferenceRankSnapshot().get(marketCanonicalClub(origin))?.rank,targetRank:preferenceRankSnapshot().get(marketCanonicalClub(destination))?.rank,currentHistory:freeAgent?null:historicalClubStature(origin,seller.standard),targetHistory:historicalClubStature(destination,buyer.standard),currentStandard:freeAgent?preferenceStature(destination,buyer.standard):preferenceStature(origin,seller.standard),targetStandard:preferenceStature(destination,buyer.standard),currentEurope:freeAgent?0:preferenceEuropean(origin),targetEurope:preferenceEuropean(destination),currentWage,offerWage,years:terms.years??3,loyalty:.025+.07*marketRandom(key+'-loyalty'),caution:(marketRandom(key+'-ambition')-.5)*.06,rivalry:freeAgent?'none':transferRivalry(origin,destination),freeAgent});
}
function managedIncomingPreference(player,club,weeklyGbp,years){const source=marketAbilityRecord(player,club)??player;return assessCareerTransferPreference(source,preferenceClubContext(club),preferenceClubContext(managedClub),null,{currentWage:playerWeeklyWage(player).pounds??weeklyGbp,offerWage:weeklyGbp,years});}
function renderPersonalPreference(){
 const node=document.querySelector('#personal-player-preference');if(!node)return;
 if(!negotiation||personalTerms.hidden||!realisticTransfers()){node.hidden=true;return;}
 const wage=careerPounds(Number(personalWage.value)),years=Number(personalYears.value);
 if(!Number.isFinite(wage)||wage<=0){node.hidden=true;return;}
 const decision=managedIncomingPreference(negotiation.player,negotiation.sellerClub,wage,years);node.hidden=false;node.dataset.interest=decision.willing?'positive':'hesitant';node.replaceChildren();const label=document.createElement('strong');label.textContent=decision.interest+' · '+decision.role;const note=document.createElement('small');note.textContent=decision.reason+(decision.willing?'':' · Improved terms may help, but no move is guaranteed.');node.append(label,note);
}
