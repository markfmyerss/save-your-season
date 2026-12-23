// CPU succession and replacement planning: targets are football requirements,
// not reserved cash, promised sales or transactions. Ownership remains with
// the normal bidding and contract system.
const replacementStatuses=new Set(["open","fulfilled","adapted","expired","superseded"]);
function replacementLedger(){
 const s=transferMarketState;
 if(!Array.isArray(s.replacementNeeds))s.replacementNeeds=[];
 return s.replacementNeeds;
}
function initializeReplacementPlanning(){
 const seen=new Set(),state=transferMarketState;
 state.replacementNeeds=replacementLedger().filter(n=>n&&typeof n.id==="number"&&!seen.has(n.id)&&seen.add(n.id)&&typeof n.club==="string"&&Object.hasOwn(slotPosition,n.role)&&["starter","cover"].includes(n.kind)&&["before","after"].includes(n.stage)&&Number.isFinite(n.floor)&&n.floor>=40&&n.floor<=99&&Number.isInteger(n.count)&&n.count>=1&&n.count<=4&&replacementStatuses.has(n.status)&&typeof n.windowKey==="string");
 state.replacementSequence=Math.max(0,Number.isSafeInteger(state.replacementSequence)?state.replacementSequence:0,...state.replacementNeeds.map(n=>n.id));
}
function currentReplacementNeeds(club){
 if(!activeTransferWindow())return [];
 return replacementLedger().filter(n=>n.club===club&&n.status==="open"&&(n.stage==="after"||n.windowKey===marketWindowKey()));
}
function finishReplacementNeed(n,status){
 if(n.status!=="open")return;
 n.status=status;n.closedDate=marketToday();n.closedWindow=marketWindowKey();
}
function pruneReplacementNeeds(){
 if(!activeTransferWindow())return;
 for(const n of replacementLedger())if(n.status==="open"&&n.stage==="before"&&n.windowKey!==marketWindowKey())finishReplacementNeed(n,"expired");
 const active=replacementLedger().filter(n=>n.status==="open"),finished=replacementLedger().filter(n=>n.status!=="open").slice(-350);
 transferMarketState.replacementNeeds=[...finished,...active];
}
function replacementTemporary(row,ctx){
 if(!row?.player||!ctx)return false;
 const p=row.player,cache=ctx.replacementTemporary??=new Map();
 if(!cache.has(p)){
  const careerBorrowed=typeof outgoingDeals!=="undefined"&&outgoingDeals.some(d=>d.kind==="loan"&&!d.returned&&!d.converted&&d.club===ctx.club&&d.player?.id===p.id);
  const real=typeof realWorldLoanInfo==="function"&&Boolean(realWorldLoanInfo(p,ctx.club));
  cache.set(p,careerBorrowed||real);
 }
 return cache.get(p);
}
function replacementRecordCount(plan,role,kind,floor,ctx=null){
 const key=kind==="starter"?"starterQuality":"coverQuality";
 return plan.slots.filter(s=>s.role===role&&s[key]!=null&&s[key]+.00001>=floor&&!replacementTemporary(s[kind],ctx)).length;
}
function replacementNeedTarget(plan,slot,kind,stage){
 // A top club doesn't need another 95-rated player immediately just because
 // its departing star had that rating. Protect the club's credible level.
 const q=slot.starterQuality??slot.starterFloor;
 const floor=kind==="starter"?Math.round(Math.max(slot.starterFloor,Math.min(q-3,plan.standard+3))):stage==="before"?Math.round(Math.max(slot.coverFloor,Math.min(q-4,plan.standard-5))):Math.round(slot.coverFloor);
 const qualified=replacementRecordCount(plan,slot.role,kind,floor),count=stage==="before"?Math.min(plan.slots.filter(s=>s.role===slot.role).length,qualified+(slot.coverQuality==null||slot.coverQuality<floor?1:0)):qualified;
 return {role:slot.role,kind,floor,count:Math.max(1,count)};
}
function replacementDecisionForRow(plan,row){
 const risk=sellerRoleRisk(plan,row);
 const targets=[],preTargets=[];
 let blocked=risk.blocked,reason=blocked?"No compatible replacement is available.":"";
 const assigned=new Set(plan.slots.flatMap(s=>[s.starter,s.cover]).filter(Boolean));
 for(const slot of plan.slots){
  if(slot.starter===row){
   const q=slot.starterQuality,c=slot.coverQuality,drop=(q??slot.starterFloor)-(c??slot.coverFloor-12);
   // Adequate cover makes a sale viable even when the starter is a star.
   // A serious shortfall, or no compatible player at all, requires a recruit first.
   if(c==null||drop>=7&&c<Math.min(slot.starterFloor-4,plan.standard-8)){
    blocked=true;reason="The club needs a credible "+slot.role+" replacement before releasing this starter.";
    preTargets.push(replacementNeedTarget(plan,slot,"cover","before"));
   }
   targets.push(replacementNeedTarget(plan,slot,"starter","after"));
   targets.push(replacementNeedTarget(plan,slot,"cover","after"));
  }else if(slot.cover===row){
   const alternatives=plan.reserves.filter(r=>r!==row&&!assigned.has(r)).map(r=>validRoleQuality(r,slot.role)).filter(Number.isFinite);
   // Leaving a goalkeeper with no other natural keeper is especially severe.
   const alternative=alternatives.length?Math.max(...alternatives):null;
   const credible=slot.coverQuality!=null&&slot.coverQuality>=slot.coverFloor-2;
   // Do not dismantle a usable second unit to finance unrelated signings.
   // A weak surplus can still leave; a quality backup with no viable
   // alternative needs a new recruit first, just like an exposed starter.
   if((slot.role==="GK"&&slot.starterQuality!=null&&alternative==null)||credible&&(alternative==null||alternative<slot.coverFloor-5&&slot.coverQuality-alternative>=5)){
    blocked=true;reason=slot.role==="GK"?"The club must retain goalkeeper cover.":"The club needs credible "+slot.role+" cover before releasing this player.";
    preTargets.push({...replacementNeedTarget(plan,slot,"cover","before"),excludeSource:true});
   }
   targets.push(replacementNeedTarget(plan,slot,"cover","after"));
  }
 }
 return {allowed:!blocked,risk:risk.risk,starter:risk.starter,reason,targets,preTargets};
}
function replacementProjectedPlan(ctx,excludeGroup=null){
 const pending=pendingCpuBidGroups().filter(g=>g.from===ctx.club&&g.id!==excludeGroup);
 if(!pending.length)return cpuRecruitmentPlan(ctx);
 const signature=pending.map(g=>g.id).sort().join("|"),key="$projected:"+signature;
 if(ctx.needs.has(key))return ctx.needs.get(key);
 const unavailable=new Set(pending.map(g=>g.identity));
 const roster=ctx.roster.filter(p=>!unavailable.has(fitnessIdentity(p,ctx.club)));
 const actual=cpuRecruitmentPlan(ctx),selection=cpuMatchPlan(ctx.club,roster),rows=[...new Set([...actual.slots.flatMap(s=>[s.starter,s.cover]).filter(Boolean),...actual.reserves])].filter(r=>roster.includes(r.player));
 const byPlayer=new Map(rows.map(r=>[r.player,r]));
 const plan=buildRecruitmentPlan({rows,roles:selection.roles,lineup:selection.lineup.map(p=>byPlayer.get(p)??null),formation:selection.formation,standard:actual.standard});
 ctx.needs.set(key,plan);return plan;
}
function replacementAssessment(ctx,player,excludeGroup=null){
 const actual=cpuRecruitmentPlan(ctx);
 const blocked=(reason,blockType)=>({allowed:false,risk:1,starter:false,reason,blockType,targets:[],preTargets:[]});
 // Archive rosters are reconstructed on read. Resolve to the context's
 // authoritative record before comparing the plan's internal row references.
 const index=ctx.roster.indexOf(player),resolved=index>=0?index:marketRosterPlayerIndex(ctx.roster,player);
 if(resolved<0)return blocked("The player's current roster record could not be confirmed.","roster");
 const record=ctx.roster[resolved];
 const find=plan=>plan.slots.flatMap(s=>[s.starter,s.cover]).concat(plan.reserves).find(r=>r?.player===record);
 const actualRow=find(actual);
 if(!actualRow)return blocked("The player's role in the selling club's squad could not be confirmed.","roster");
 const projected=replacementProjectedPlan(ctx,excludeGroup),row=find(projected);
 if(!row){
  const pending=pendingCpuBidGroups().some(g=>g.from===ctx.club&&g.id!==excludeGroup&&g.identity===fitnessIdentity(record,ctx.club));
  return pending?blocked("The player is already committed in another negotiation.","competition"):blocked("The player's projected squad role could not be confirmed.","roster");
 }
 const result=replacementDecisionForRow(projected,row);
 // Actual roster loss is the anchor for the post-sale requirement, rather
 // than the hypothetical roster with multiple pending sales.
 const targets=replacementDecisionForRow(actual,actualRow).targets;
 return {...result,targets,...(!result.allowed?{blockType:"cover"}:{})};
}
function replacementRefusalMessage(club,assessment){
 if(assessment.blockType==="roster")return assessment.reason+" Reopen negotiations to refresh the player record.";
 if(assessment.blockType==="competition")return assessment.reason+" Reopen negotiations to check competing bids.";
 return club+" will not release this player yet. "+assessment.reason+(assessment.blockType==="cover"&&assessment.preTargets?.length?" Try again after they recruit cover.":"");
}
function addReplacementNeed(club,player,target,stage,formation){
 if(!activeTransferWindow())return null;
 const all=replacementLedger(),key=marketWindowKey();
 const existing=all.find(n=>n.club===club&&n.role===target.role&&n.kind===target.kind&&n.stage===stage&&n.status==="open"&&(stage==="after"||n.windowKey===key));
 if(existing){
  // Multiple departures in a role raise the target, rather than creating
  // two promises which the same new player could appear to fulfil twice.
  existing.floor=Math.max(existing.floor,target.floor);existing.count=Math.max(existing.count,target.count);
  if(target.fundedSale)existing.fundedSale=true;
  return existing;
 }
 if(stage==="before"&&currentReplacementNeeds(club).filter(n=>n.stage==="before").length>=2)return null;
 const record={id:++transferMarketState.replacementSequence,club,role:target.role,kind:target.kind,floor:target.floor,count:target.count,stage,formation,excludeSource:!!target.excludeSource,sourceName:player.name,sourceIdentity:fitnessIdentity(player,club),windowKey:key,date:marketToday(),status:"open"};
 if(target.fundedSale)record.fundedSale=true;
 all.push(record);return record;
}
function noteReplacementInterest(ctx,player,assessment){
 if(assessment.allowed||!assessment.preTargets.length)return;
 for(const t of assessment.preTargets)addReplacementNeed(ctx.club,player,t,"before",cpuRecruitmentPlan(ctx).formation);
}
function recordReplacementDeparture(ctx,player,assessment){
 if(!assessment.allowed)return [];
 // A concluded departure supersedes a prior pre-sale intention.
 const identity=fitnessIdentity(player,ctx.club);
 for(const n of currentReplacementNeeds(ctx.club))if(n.stage==="before"&&n.sourceIdentity===identity)finishReplacementNeed(n,"superseded");
 return assessment.targets.map(t=>addReplacementNeed(ctx.club,player,assessment.fundedSale?{...t,fundedSale:true}:t,"after",cpuRecruitmentPlan(ctx).formation)).filter(Boolean);
}
function replacementContractExpiry(row,club){
 const p=row?.player;if(!p)return null;
 if(p.careerContract?.expiry)return p.careerContract.expiry;
 // The published contract at a former club is not the new CPU contract.
 if(p.originalClub&&marketCanonicalClub(p.originalClub)!==club)return null;
 try{return loanParentExpiry(p,club);}catch{return null;}
}
function decorateReplacementPlan(ctx,plan){
 if(!activeTransferWindow())return plan;
 const today=marketToday(),soon=marketDatePlus(today,390),recent=marketDatePlus(today,-45);
 const imminent=expiry=>!!expiry&&expiry>=recent&&expiry<=soon;
 for(const slot of plan.slots){
  const expiry=replacementContractExpiry(slot.starter,ctx.club);
  const coverExpiry=replacementContractExpiry(slot.cover,ctx.club);
  const floor=Math.max(slot.starterFloor,Math.min((slot.starterQuality??slot.starterFloor)-4,plan.standard+1));
  const prepared=!replacementTemporary(slot.cover,ctx)&&slot.coverQuality!=null&&slot.coverQuality>=floor&&(slot.cover?.age??25)<=29&&!imminent(coverExpiry);
  slot.succession=!!slot.starter&&!prepared&&(slot.older||imminent(expiry));
  slot.successionFloor=floor;
 }
 const identitySet=new Set(ctx.roster.map(p=>fitnessIdentity(p,ctx.club)));
 for(const n of currentReplacementNeeds(ctx.club).sort((a,b)=>Number(b.stage==="after")-Number(a.stage==="after")||Number(b.kind==="starter")-Number(a.kind==="starter")||b.floor-a.floor||a.id-b.id)){
  if(n.stage==="before"&&!identitySet.has(n.sourceIdentity)){finishReplacementNeed(n,"superseded");continue;}
  const slots=plan.slots.filter(s=>s.role===n.role);
  if(!slots.length){
   // A tactical change can remove a requirement, but cannot create false
   // claims about the quality of the new formation.
   if(plan.slots.every(s=>s.starterQuality!=null&&s.starterQuality>=s.starterFloor-2))finishReplacementNeed(n,"adapted");
   continue;
  }
  const count=Math.min(n.count,slots.length);
  const sourceSlot=n.excludeSource?slots.find(s=>s.cover&&fitnessIdentity(s.cover.player,ctx.club)===n.sourceIdentity):null;
  const assigned=new Set(plan.slots.flatMap(s=>[s.starter,s.cover]).filter(Boolean));
  const spare=sourceSlot?plan.reserves.filter(r=>!assigned.has(r)&&!replacementTemporary(r,ctx)&&fitnessIdentity(r.player,ctx.club)!==n.sourceIdentity).map(r=>validRoleQuality(r,n.role)).filter(Number.isFinite):[];
  const spareQuality=spare.length?Math.max(...spare):null;
  const qualified=replacementRecordCount(plan,n.role,n.kind,n.floor,ctx)-(sourceSlot&&sourceSlot.coverQuality>=n.floor&&!replacementTemporary(sourceSlot.cover,ctx)?1:0)+(spareQuality!=null&&spareQuality>=n.floor?1:0);
  if(qualified>=count){finishReplacementNeed(n,"fulfilled");continue;}
  const key=n.kind==="starter"?"starterQuality":"coverQuality";
  const weak=slots.filter(s=>!s.replacement&&(s===sourceSlot||replacementTemporary(s[n.kind],ctx)||s[key]==null||s[key]<n.floor)).sort((a,b)=>(a[key]??0)-(b[key]??0));
  for(const s of weak.slice(0,count-qualified))s.replacement={id:n.id,kind:n.kind,floor:n.floor,stage:n.stage,...((s===sourceSlot||replacementTemporary(s[n.kind],ctx))?{vacancy:true,previousQuality:spareQuality}:{} )};
 }
 return plan;
}
function replacementClubPriority(ctx){
 if(!activeTransferWindow())return 0;
 const needs=currentReplacementNeeds(ctx.club);
 if(!needs.length)return 0;
 const plan=cpuRecruitmentPlan(ctx); // closes requirements only against actual squad
 return plan.slots.reduce((n,s)=>Math.max(n,s.replacement?(s.replacement.kind==="starter"?.9:s.replacement.stage==="after"?.65:.5):0),0);
}
function refreshReplacementClub(club){
 if(club!==managedClub&&currentReplacementNeeds(club).length)cpuRecruitmentPlan(recruitmentContext(club));
}
// A sale can finance its replacement. This quote never credits hypothetical
// proceeds to any budget; only the ordinary completed deal does that.
function fundedReplacementQuote({window,daysLeft,marketValue,availableBudget,clubAverage,sellerHistory,buyerHistory,sellerStandard,buyerStandard,rivalry,seniorCount,keeperCount,defenders,midfielders,forwards,position,openVacancies,sameRole}){
 if(window!=="summer"||daysLeft<7||rivalry==="major"||sameRole||openVacancies>=2)return null;
 if(seniorCount<20||keeperCount<(position==="GK"?2:1)||defenders<3||midfielders<2||forwards<2)return null;
 if(!Number.isFinite(marketValue)||marketValue<=0)return null;
 const smaller=sellerHistory<=80&&(buyerHistory>=sellerHistory+6||buyerStandard>=sellerStandard+4);
 const leading=sellerHistory>=86;
 const ratio=(smaller?1.06:leading?1.28:1.16)+(daysLeft<14?.16:daysLeft<25?.06:0)+(rivalry==="regional"?.08:0);
 // A normal club-standard replacement, not another player as expensive
 // as the outgoing star. Existing uncommitted funds also count.
 const replacementCost=Math.min(marketValue,Math.max(1500000,clubAverage*1e6*1.12));
 return Math.ceil(Math.max(marketValue*ratio,replacementCost-Math.max(0,availableBudget)*1e6)/1000)*1000;
}
function managedFundedReplacement(ctx,player,assessment,group,offer){
 if(assessment.allowed||!assessment.starter||!assessment.preTargets.length||!offer)return assessment;
 const pending=new Set(pendingCpuBidGroups().filter(g=>g.from===ctx.club&&g.id!==group?.id).map(g=>g.identity));
 const remaining=ctx.roster.filter(p=>p!==player&&!pending.has(fitnessIdentity(p,ctx.club)));
 const counts=position=>remaining.filter(p=>p.position===position).length;
 const outstanding=currentReplacementNeeds(ctx.club).filter(n=>n.fundedSale&&n.stage==="after"&&n.kind==="starter");
 const buyer=preferenceClubContext(managedClub);
 const daysLeft=Math.max(0,Math.round((Date.parse(cpuBidClosing())-Date.parse(marketToday()))/86400000));
 const requiredFee=fundedReplacementQuote({window:activeTransferWindow(),daysLeft,marketValue:offer.marketValue,
  availableBudget:unreservedRecruitBudget(ctx.club,group?.id),clubAverage:ctx.average,
  sellerHistory:historicalClubStature(ctx.club,ctx.standard),buyerHistory:historicalClubStature(managedClub,buyer.standard),
  sellerStandard:ctx.standard,buyerStandard:buyer.standard,rivalry:transferRivalry(ctx.club,managedClub),
  seniorCount:remaining.length,keeperCount:counts("GK"),defenders:counts("DEF"),midfielders:counts("MID"),forwards:counts("FWD"),
  position:player.position,openVacancies:outstanding.length,sameRole:outstanding.some(n=>assessment.targets.some(t=>t.role===n.role))});
 if(!requiredFee)return assessment;
 const allowed=offer.fee>=requiredFee;
 return {...assessment,allowed,requiredFee,fundedSale:allowed,
  reason:"The club is prepared to sell and use the proceeds to recruit a replacement.",
  // The new cover should match the club's actual level, not the unique
  // departing star. Keep a credible first-team replacement target.
  targets:assessment.targets.map(t=>({...t,floor:Math.min(t.floor,Math.round(ctx.standard-(t.kind==="starter"?3:ctx.standard>=83?5:7)))}))};
}
function managedReplacementAssessment(player,club,register=false,offer=null){
 if(!realisticTransfers()||club===freeAgentClub.name)return {allowed:true};
 const roster=marketCpuRoster(club);
 // Partial/untracked external rosters are not reliable enough to invent
 // a hard refusal. Tracked active clubs always have authoritative squads.
 if(roster.length<15)return {allowed:true};
 const ctx=recruitmentContext(club),index=marketRosterPlayerIndex(ctx.roster,player);
 if(index<0)return {allowed:false,blockType:"roster",reason:"The player's current roster record could not be confirmed.",targets:[],preTargets:[]};
 const p=ctx.roster[index],group=activeCpuBidForPlayer(p,club);
 let assessment=replacementAssessment(ctx,p,group?.id);
 if(roster.length<=18&&(!assessment.blockType||assessment.blockType==="cover")){assessment.allowed=false;assessment.blockType="depth";assessment.reason="The club needs sufficient senior squad depth before another departure.";}
 else assessment=managedFundedReplacement(ctx,p,assessment,group,offer);
 if(register&&!assessment.allowed&&!assessment.requiredFee)noteReplacementInterest(ctx,p,assessment);
 return {ctx,player:p,...assessment};
}
function managedReplacementDeparture(info){
 if(!info?.ctx||!info.allowed)return ()=>{};
 const before=structuredClone(replacementLedger()),sequence=transferMarketState.replacementSequence;
 recordReplacementDeparture(info.ctx,info.player,info);
 // After the roster has been changed, callers refresh the seller before save.
 return ()=>{transferMarketState.replacementNeeds=before;transferMarketState.replacementSequence=sequence;};
}

function fundedReplacementIds(ctx){
 const needs=new Set(currentReplacementNeeds(ctx.club).filter(n=>n.fundedSale&&n.stage==="after").map(n=>n.id));
 if(!needs.size)return new Set();
 return new Set(cpuRecruitmentPlan(ctx).slots.filter(s=>s.replacement&&needs.has(s.replacement.id)).map(s=>s.replacement.id));
}
function replacementBudgetAllows(ctx,fit,fee){
  // Keep a modest portion of current, uncommitted funds available for an
  // outstanding first-team hole. No projected outgoing fee is spendable.
  const funded=fundedReplacementIds(ctx);
  if(funded.size&&ctx.roster.length>=29&&!funded.has(fit.replacementId))return false;
  if(fit.replacementId||!currentReplacementNeeds(ctx.club).some(n=>n.stage==="after"&&n.kind==="starter"))return true;
  const urgent=cpuRecruitmentPlan(ctx).slots.some(s=>s.replacement?.stage==="after"&&s.replacement.kind==="starter");
  return !urgent||fee<=ctx.budget*(funded.size?.50:.82)+1e-7;
}
function managedOfferReplacementFit(player,ctx,fit){
 if(!currentReplacementNeeds(ctx.club).length)return null;
 const ability=playerImpact(player,managedClub),candidate={player,ability,age:fit.age,ovr:developmentDisplay(ability,player.position)};
 const advanced=formationRecruitmentFit(player,managedClub,ctx,candidate);
 return advanced?.replacementId?advanced:null;
}

function recordForcedReplacementDepartures(club,players,reason){
 club=marketCanonicalClub(club);
 if(!realisticTransfers()||!activeTransferWindow()||club===managedClub||!players.length)return;
 const roster=marketCpuRoster(club);if(roster.length<15)return;
 const ctx=recruitmentContext(club),plan=cpuRecruitmentPlan(ctx);
 for(const player of players){
  const row=plan.slots.flatMap(s=>[s.starter,s.cover]).find(r=>r?.player===player||r&&sameLoanPlayer(r.player,player));
  if(!row)continue;
  const decision=replacementDecisionForRow(plan,row);
  for(const need of recordReplacementDeparture(ctx,row.player,{...decision,allowed:true}))need.departureReason??=reason;
 }
}
