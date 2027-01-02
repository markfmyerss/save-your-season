// Career-local bids. All fees GBP millions. A single uncontested offer can
// complete immediately; credible multiple suitors create a short race.
function initializeCpuBidMarket(){
 const state=transferMarketState;
 const seen=new Set(),date=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value));
 state.cpuBidGroups=Array.isArray(state.cpuBidGroups)?state.cpuBidGroups.filter(g=>{
  if(!g||typeof g.id!=='string'||seen.has(g.id)||!/^\d{4}:(summer|january)$/.test(g.windowKey)||typeof g.key!=='string'||typeof g.identity!=='string'||typeof g.from!=='string'||typeof g.name!=='string'||!date(g.date)||!date(g.dueDate)||g.dueDate<g.date||!['pending','completed','expired','withdrawn','managed signing'].includes(g.status)||!Array.isArray(g.bids)||!g.bids.length||g.bids.length>3||!g.bids.every(b=>b&&typeof b.club==='string'&&b.club!==g.from&&Number.isFinite(b.fee)&&b.fee>0&&Number.isFinite(b.preference)&&['pending','accepted','outbid','withdrawn','expired'].includes(b.status))||new Set(g.bids.map(b=>b.club)).size!==g.bids.length)return false;
  if(g.status==='pending'&&!g.bids.some(b=>b.status==='pending'))return false;seen.add(g.id);return true;
 }):[];
 state.cpuBidSequence=Math.max(0,Number.isInteger(state.cpuBidSequence)?state.cpuBidSequence:0,...state.cpuBidGroups.map(g=>Number(g.id.split(':').at(-1))||0));
 state.cpuBidStats=state.cpuBidStats&&typeof state.cpuBidStats==='object'&&!Array.isArray(state.cpuBidStats)?state.cpuBidStats:{};
}
function cpuBidStats(window){const all=transferMarketState.cpuBidStats;let stats=all[window];if(!stats||typeof stats!=='object'||Array.isArray(stats))stats=all[window]={};for(const k of ['groups','bids','contested','completed','failed','userWon','lowerBidWon'])if(!Number.isFinite(stats[k]))stats[k]=0;return stats;}
function pendingCpuBidGroups(){if(!realisticTransfers()||!activeTransferWindow())return [];const key=marketWindowKey();return transferMarketState.cpuBidGroups.filter(g=>g.status==='pending'&&g.windowKey===key);}
function cpuBidClosing(){return activeTransferWindow()==='january'?januaryClosing:summerMarketEnd(marketWindowYear());}
function cpuBidReservations(club,excludeGroup=null){
 return pendingCpuBidGroups().filter(g=>g.id!==excludeGroup).reduce((total,g)=>total+g.bids.filter(b=>b.status==='pending'&&marketCanonicalClub(b.club)===marketCanonicalClub(club)).reduce((s,b)=>s+b.fee,0),0);
}
function managedOfferReservations(club,excludeOffer=null){return pendingMarketOffers().filter(o=>o.id!==excludeOffer&&marketCanonicalClub(o.club)===marketCanonicalClub(club)&&o.kind==='sale').reduce((s,o)=>s+o.fee,0);}
function unreservedRecruitBudget(club,excludeGroup=null,excludeOffer=null){return Math.max(0,remainingRecruitBudget(club)-cpuBidReservations(club,excludeGroup)-managedOfferReservations(club,excludeOffer));}
function pendingCpuBidsForClub(club){return pendingCpuBidGroups().reduce((n,g)=>n+g.bids.filter(b=>b.club===club&&b.status==='pending').length,0);}
function pendingCpuSalesForClub(club){return pendingCpuBidGroups().filter(g=>g.from===club).length;}
function pruneCpuBidGroups(){const active=transferMarketState.cpuBidGroups.filter(g=>g.status==='pending'),finished=transferMarketState.cpuBidGroups.filter(g=>g.status!=='pending').slice(-100);transferMarketState.cpuBidGroups=[...finished,...active];}
function closeCpuBidGroup(group,status,winner=null){
 if(group.status!=='pending')return;
 group.status=status;group.winner=winner;
 for(const bid of group.bids)if(bid.status==='pending')bid.status=winner&&bid.club===winner?'accepted':status==='completed'||status==='managed signing'?'outbid':status;
 const stats=cpuBidStats(group.windowKey);
 if(status==='completed')stats.completed++;else if(status==='managed signing')stats.userWon++;else stats.failed++;
}
function expireCpuBidGroups(){
 const key=activeTransferWindow()?marketWindowKey():null;
 for(const group of transferMarketState.cpuBidGroups)if(group.status==='pending'&&(!realisticTransfers()||group.windowKey!==key))closeCpuBidGroup(group,'expired');
 pruneCpuBidGroups();
}
function cpuBidPlayerKey(player,club){return marketPlayerKey(player,club);}
function activeCpuBidForPlayer(player,club){
 if(!player||!club)return null;
 const record=marketAbilityRecord(player,club),key=cpuBidPlayerKey(record,club),identity=fitnessIdentity(record,club);
 return pendingCpuBidGroups().find(g=>g.from===marketCanonicalClub(club)&&g.key===key&&g.identity===identity)??null;
}
function playerChoiceScore(fit,buyer,seller){
 // A close-fee race can be decided by first-team opportunity and competitive level.
 // Full individual preference profiles are a later phase.
 const opportunity=Math.max(0,Math.min(1,.55*fit.quality+.45*fit.need));
 const stature=Math.max(0,Math.min(1,.5+(buyer.standard-seller.standard)/24));
 return .7*opportunity+.3*stature;
}
function chooseCompetitiveBid(bids){
 const viable=bids.filter(b=>Number.isFinite(b.fee)&&b.fee>0&&Number.isFinite(b.preference));if(!viable.length)return null;
 const best=Math.max(...viable.map(b=>b.fee));
 return viable.filter(b=>b.fee>=best*.93).sort((a,b)=>(.75*b.fee/best+.25*b.preference)-(.75*a.fee/best+.25*a.preference)||b.fee-a.fee||a.club.localeCompare(b.club))[0];
}
function cpuBidRecruitment(fit){return {type:fit.strategy,ovr:fit.ovr,standard:Math.round(fit.standard),targetRole:fit.targetRole,targetQuality:fit.targetQuality,targetFloor:fit.targetFloor,...(fit.replacementId?{replacementId:fit.replacementId,replacementStage:fit.replacementStage}:{} )};}
function cpuBidCandidate(player,record,seller,buyer,date,global,scouted=false){
 if(!p2TransferCandidate(player)||!receivingWindowOpen(buyer.club,date))return null;
 if(buyer.club===seller.club||global&&(standings.has(seller.club)&&standings.has(buyer.club))||buyer.budget<1||buyer.roster.length+(buyer.pendingBidCount??pendingCpuBidsForClub(buyer.club))>=cpuSquadLimit(buyer.club)||(buyer.pendingBidCount??pendingCpuBidsForClub(buyer.club))>=2)return null;
 const rivalry=transferRivalry(seller.club,buyer.club),key=marketPlayerKey(player,seller.club);
 // A pathway target has already passed its own interest check.
 if(!scouted&&marketRandom(date+key+buyer.club)>(record.established?.11:.21)*rivalryOfferMultiplier(rivalry))return null;
 let establishedPremium=cpuEstablishedPremium(record,seller,buyer,rivalry);
 // Moving to a top-five league is itself a step up for an established player.
 if(establishedPremium===null&&scouted==="step"&&rivalry!=="major"&&buyer.standard>=seller.standard-2)establishedPremium=.25;
 if(establishedPremium===null)return null;
 let fit=formationRecruitmentFit(player,seller.club,buyer,record);
 if(scouted==="step"&&!(fit?.score>=.48))fit=stepUpRecruitmentFit(player,seller.club,buyer);
 if(!fit||fit.score<.48)return null;
 const premium=sellerTerms({marketValue:fit.value*1e6,age:fit.age,playingShare:cpuPlayerProfile(player,seller.club)?.[0]??null,rivalry}).premium;
 const fee=roundTransferFee(fit.value*(.9+fit.need*.25+establishedPremium)*(1+premium));if(fee>buyer.budget||!replacementBudgetAllows(buyer,fit,fee))return null;
  const decision=assessCareerTransferPreference(player,seller,buyer,fit);if(!decision.willing)return null;
  if(record.replacementAssessment&&!record.replacementAssessment.allowed&&!expansionStepSale(player,seller,buyer)){noteReplacementInterest(seller,player,record.replacementAssessment);return null;}
  return {buyer,seller,player,record,fit,fee,decision};
}
function createCpuBidGroup(primary,buyers,date,global){
 const {seller,player,record,fit,fee}=primary,key=marketPlayerKey(player,seller.club),windowKey=marketWindowKey();
 const bids=[{club:primary.buyer.club,fee,preference:primary.decision.score,playerInterest:primary.decision.interest,playerReason:primary.decision.reason,status:'pending',recruitment:cpuBidRecruitment(fit)}];
 // Only some transfers become genuine races. All rival buyers must pass the
 // same recruitment, rivalry, selling-club and budget checks as the first.
 if(marketRandom(date+key+'-race')<.48){
  const rivals=[];
  for(const buyer of buyers){if(buyer.club===primary.buyer.club)continue;const candidate=cpuBidCandidate(player,record,seller,buyer,date,global);if(candidate)rivals.push(candidate);}
  rivals.sort((a,b)=>b.fit.score-a.fit.score||a.buyer.club.localeCompare(b.buyer.club));
  for(const {buyer,fit:other,fee:base,decision} of rivals.slice(0,2)){
   const stronger=Math.min(buyer.budget,base*1.06,Math.max(base,fee*1.035));
   const offered=Math.floor(stronger*20+1e-7)/20;if(offered<base-1e-6||offered>buyer.budget+1e-6)continue;
   bids.push({club:buyer.club,fee:offered,preference:decision.score,playerInterest:decision.interest,playerReason:decision.reason,status:'pending',recruitment:cpuBidRecruitment(other)});
  }
 }
 const dueDate=bids.length>1?[marketDatePlus(date,2),...bids.map(b=>receivingWindowCloses(b.club))].sort()[0]:date;
 const group={id:windowKey+':'+(++transferMarketState.cpuBidSequence),key,identity:fitnessIdentity(player,seller.club),name:player.name,position:player.position,from:seller.club,date,dueDate,windowKey,global,status:'pending',bids};
 transferMarketState.cpuBidGroups.push(group);const stats=cpuBidStats(windowKey);stats.groups++;stats.bids+=bids.length;if(bids.length>1)stats.contested++;
 return group;
}
function commitCpuBid(group,bid,player,fit,date){
 if(!receivingWindowOpen(bid.club,date))return false;
 if(typeof expansionRouteAllowed==="function"&&!expansionRouteAllowed(player,group.from,bid.club,"sale"))return false;
 if(!p2TransferCandidate(player)||group.status!=='pending'||bid.status!=='pending'||group.windowKey!==marketWindowKey()||cpuPlayerMovedThisWindow({...player,club:group.from})||bid.fee>unreservedRecruitBudget(bid.club,group.id)+1e-6)return false;
 const sellerRoster=careerRosters[group.from]??marketExternalRoster(group.from,true),buyerRoster=careerRosters[bid.club]??marketExternalRoster(bid.club,true);
 const index=sellerRoster?.findIndex(p=>marketPlayerKey(p,group.from)===group.key&&fitnessIdentity(p,group.from)===group.identity)??-1;
 if(index<0||!p2TransferCandidate(sellerRoster[index])||!buyerRoster||sellerRoster.length<=20||buyerRoster.length>=cpuSquadLimit(bid.club)||buyerRoster.some(p=>sameLoanPlayer(p,player))||realWorldLoanInfo(sellerRoster[index],group.from))return false;
 const sellerContext=recruitmentContext(group.from),departure=replacementAssessment(sellerContext,sellerRoster[index],group.id);
 if(!departure.allowed&&!expansionStepSale(sellerRoster[index],sellerContext,recruitmentContext(bid.club))){noteReplacementInterest(sellerContext,sellerRoster[index],departure);return false;}
 const moved=sellerRoster[index],receipt={...moved,id:moved.id??'cpu-'+group.key,originalClub:moved.originalClub??group.from,valueEur:moved.valueEur??fit.value*1e6/poundsPerEuro,primaryPosition:primaryPosition(moved,group.from),fitnessIdentityKey:fitnessIdentity(moved,group.from),marketImpact:marketBasedImpact(moved,group.from),impact:playerImpact(moved,group.from),impactVersion:goalModelVersion};
 const requirements=recordReplacementDeparture(sellerContext,moved,departure);
 receipt.careerContract=cpuNewContract(moved,group.from,bid.club,date);
 sellerRoster.splice(index,1);buyerRoster.push(receipt);
 cpuContractSnapshotOwner(moved,group.from,bid.club,receipt.careerContract);
 const best=Math.max(...group.bids.filter(b=>b.status==='pending').map(b=>b.fee));
 if(best>bid.fee+1e-6)cpuBidStats(group.windowKey).lowerBidWon++;
 transferMarketState.cpuMoves.push({key:group.key,name:moved.name,player:{...moved},originalClub:moved.originalClub??group.from,transfermarktId:moved.transfermarktId,from:group.from,to:bid.club,fee:bid.fee,date,sequence:nextTransferDealSequence(),windowKey:group.windowKey,reason:fit.reason,recruitment:cpuBidRecruitment(fit),...(requirements.length?{replacementNeeds:[...new Set(requirements.map(n=>n.id))]}:{}),...(group.bids.length>1?{competition:{bidders:group.bids.length,clubs:group.bids.map(b=>b.club)}}:{})});
 closeCpuBidGroup(group,'completed',bid.club);refreshReplacementClub(group.from);refreshReplacementClub(bid.club);return true;
}
function settleCpuBidGroups(date){
 const completed=[];
 for(const group of pendingCpuBidGroups().filter(g=>g.dueDate<=date)){
  const seller=recruitmentContext(group.from),player=seller.roster.find(p=>marketPlayerKey(p,group.from)===group.key&&fitnessIdentity(p,group.from)===group.identity);
  if(!player||seller.roster.length<=20||realWorldLoanInfo(player,group.from)||cpuPlayerMovedThisWindow({...player,club:group.from})){closeCpuBidGroup(group,'withdrawn');continue;}
  const record=formationSellerOptions(seller,group.global,group.id).find(r=>r.player===player);if(!record||record.replacementAssessment&&!record.replacementAssessment.allowed&&!group.bids.some(b=>b.status==='pending'&&expansionStepSale(player,seller,recruitmentContext(b.club)))){if(record)noteReplacementInterest(seller,player,record.replacementAssessment);closeCpuBidGroup(group,'withdrawn');continue;}
  const eligible=[];
  for(const bid of group.bids){if(bid.status!=='pending')continue;const buyer=recruitmentContext(bid.club);buyer.budget=unreservedRecruitBudget(bid.club,group.id);
   if(buyer.roster.length>=31||bid.fee>buyer.budget+1e-6||cpuEstablishedPremium(record,seller,buyer,transferRivalry(group.from,bid.club))===null){bid.status='withdrawn';continue;}
   const fit=formationRecruitmentFit(player,group.from,buyer,record);
   if(!fit||fit.score<.48||!replacementBudgetAllows(buyer,fit,bid.fee)){bid.status='withdrawn';continue;}
   const decision=assessCareerTransferPreference(player,seller,buyer,fit);bid.preference=decision.score;bid.playerInterest=decision.interest;bid.playerReason=decision.reason;if(!decision.willing){bid.status="withdrawn";continue;}eligible.push({bid,fit,club:bid.club,fee:bid.fee,preference:bid.preference});
  }
  while(eligible.length){const winner=chooseCompetitiveBid(eligible);if(!winner)break;if(commitCpuBid(group,winner.bid,player,winner.fit,date)){completed.push({buyer:winner.club,seller:group.from});break;}winner.bid.status='withdrawn';eligible.splice(eligible.indexOf(winner),1);}
  if(group.status==='pending')closeCpuBidGroup(group,'withdrawn');
 }
 pruneCpuBidGroups();return completed;
}
function cpuBidFloor(player,club){const group=activeCpuBidForPlayer(player,club);return group?Math.round(Math.max(0,...group.bids.filter(b=>b.status==='pending').map(b=>b.fee))*1e6):0;}
function finishManagedBidRace(player,club){
 const group=activeCpuBidForPlayer(player,club);if(!group)return ()=>{};
 const before=group.status,oldWinner=group.winner,bids=group.bids.map(b=>b.status),stats=cpuBidStats(group.windowKey);closeCpuBidGroup(group,'managed signing',managedClub);
 return ()=>{group.status=before;group.winner=oldWinner;group.bids.forEach((b,i)=>b.status=bids[i]);stats.userWon--;};
}
function renderNegotiationCompetition(player,club){
 const node=document.querySelector('#negotiation-competition');if(!node)return;
 const group=player&&activeCpuBidForPlayer(player,club);node.hidden=!group;node.replaceChildren();if(!group)return;
 const title=document.createElement('strong');title.textContent='Competing bids · '+group.bids.filter(b=>b.status==='pending').length+' clubs';
 const info=document.createElement('p');info.textContent=group.bids.filter(b=>b.status==='pending').sort((a,b)=>b.fee-a.fee).map(b=>b.club+' · '+budgetLabel(b.fee)).join(' / ')+'. '+tcDeadline(group.dueDate)+'. Match the strongest existing bid to stay in contention.';node.append(title,info);
}
function renderCpuBidBoard(chosen,scope,section=document.querySelector('#cpu-bid-board-section'),grid=document.querySelector('#cpu-bid-board')){
 if(!section||!grid)return;
 const groups=pendingCpuBidGroups().filter(g=>chosen==='all'||g.windowKey===chosen).sort((a,b)=>a.dueDate.localeCompare(b.dueDate)||b.date.localeCompare(a.date)||Math.max(...b.bids.map(x=>x.fee))-Math.max(...a.bids.map(x=>x.fee)));
 section.hidden=scope==="mine"||!groups.length;grid.replaceChildren();if(section.hidden)return;section.querySelector("summary").textContent="Active negotiations · "+groups.length+(groups.length>12?" · Showing 12 soonest":"");
 for(const g of groups.slice(0,12)){
   const bids=g.bids.filter(b=>b.status==="pending").sort((a,b)=>b.fee-a.fee);if(!bids.length)continue;
   const card=tcEl("article","cpu-bid-card"),head=tcEl("div","tc-bid-header"),identity=tcEl("div"),deadline=tcEl("span","trial-offer-status",tcDays(g.dueDate)===0?"Due today":tcDays(g.dueDate)===1?"1 day left":tcDays(g.dueDate)+" days left");
   deadline.dataset.state=tcDays(g.dueDate)<=1?"urgent":"pending";
   identity.append(tcEl("strong","",g.name),tcEl("small","",g.from+" · "+bids.length+" bidding club"+(bids.length===1?"":"s")));head.append(identity,deadline);card.append(head,tcEl("small","tc-bid-meta","Decision by "+tcDate(g.dueDate)+" · Best bid "+budgetLabel(bids[0].fee)));
   for(const bid of bids){const wrap=tcEl("div","tc-bid-row-wrap"),row=tcEl("div","cpu-bid-row"),name=tcEl("span","tc-bid-club");name.append(tlCrest(bid.club),tcEl("span","",bid.club));row.append(name,tcEl("b","",budgetLabel(bid.fee)));wrap.append(row);if(bid.playerInterest)wrap.append(tcEl("small","",bid.playerInterest+" · "+bid.playerReason));card.append(wrap);}
   grid.append(card);
 }

}

