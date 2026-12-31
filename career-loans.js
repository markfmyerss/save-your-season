// Career-local loan agreements. Fees are GBP millions; weekly salaries are GBP.
function careerLoans(){return transferMarketState.careerLoans??=[];}
function loanEndDate(){return (marketWindowYear()+(activeTransferWindow()==="summer"?2:1))+"-06-30";}
function loanParentExpiry(p,club){const contract=playerContractEnd({...p,club:p.originalClub??club});return contract?.[0]?contractExpiryForOffers(contract):null;}
function loanRole(opportunity){return opportunity>=.74?"starter":opportunity>=.46?"rotation":"development";}
const loanRoleCeiling={starter:1,rotation:.73,development:.45};
const loanRoleLabels={starter:"First-team opportunity",rotation:"Regular rotation",development:"Development / depth"};
function loanTermText(t){return (loanRoleLabels[t.expectedRole]??"Role not agreed")+" · "+t.wageShare+"% wages covered · "+(t.optionFee?budgetLabel(t.optionFee)+" optional purchase":"No purchase option")+" · Ends "+contractDateText(t.expiry);}
function loanConsent(player,source,target,opportunity,sourceOpportunity){
  const age=calculatePlayerAge(valuationBirthDate(player,source),marketToday());
  const development=Number.isFinite(age)?age<=23?.9:age<=28?.66:.44:.62;
  const interest=Math.max(0,Math.min(1,.45+.52*(opportunity-sourceOpportunity)+.18*(development-.5)+.14*(opportunity-.5)));
  const chance=Math.max(.12,Math.min(.97,.57+(interest-.5)*1.35));
  const roll=marketRandom(careerId+marketWindowKey()+marketPlayerKey(player,source)+target+"loan-consent-v2");
  return {interest,willing:interest>=.47&&roll<chance,reason:opportunity<.46?"The player wants more regular football.":sourceOpportunity>opportunity+.12?"The player prefers their current role.":"The player is considering the projected playing time and development opportunity.",version:2,expectedRole:loanRole(opportunity)};
}
function outgoingLoanTerms(player,ctx,fit,decision){
  if(typeof expansionRouteAllowed==="function"&&!expansionRouteAllowed(player,managedClub,ctx.club,"loan"))return null;
  const weeklyGbp=Math.round(fit.wage),cap=Math.min(ctx.wageCap,ctx.wageRoom);
  const maxShare=Math.min(100,Math.floor(cap/Math.max(1,weeklyGbp)*20)*5);
  if(maxShare<25)return null;
  const wageShare=Math.min(maxShare,Math.max(35,Math.round((45+fit.need*35+marketRandom(player.id+ctx.club+"share")*20)/5)*5));
  const expiry=loanEndDate(),parentExpiry=loanParentExpiry(player,managedClub);
  if(parentExpiry&&parentExpiry<expiry)return null;
  const optionCeiling=roundTransferFee(Math.min(ctx.budget*1.25,fit.value*(1.2+fit.need*.18)));
  const optionFee=(!parentExpiry||parentExpiry>expiry)&&optionCeiling>=fit.value*.9&&marketRandom(player.id+ctx.club+marketWindowKey()+"buy-option")<.38?roundTransferFee(Math.min(optionCeiling,fit.value*1.08)):null;
  return {wageShare,maxShare,weeklyGbp,expectedRole:decision.expectedRole,optionFee,optionCeiling,expiry,parentExpiry};
}
function validLoanTerms(t){return t&&Number.isFinite(t.wageShare)&&t.wageShare>=0&&t.wageShare<=100&&Number.isSafeInteger(t.weeklyGbp)&&t.weeklyGbp>=0&&Object.hasOwn(loanRoleLabels,t.expectedRole)&&t.expiry===loanEndDate()&&(t.optionFee===null||Number.isFinite(t.optionFee)&&t.optionFee>0);}
function activeIncomingLoanForPlayer(p){return p&&careerLoans().find(l=>l.status==="active"&&(l.playerId===p.id||l.marketId===p.marketId||l.id===p.careerLoanId));}
function activeCareerLoanForMarketPlayer(p){return p&&careerLoans().find(l=>l.status==="active"&&(l.marketId===p.marketId||l.playerId===p.careerPlayerId||l.id===p.careerLoanId));}
function protectedLoanOption(p,club){return p&&careerLoans().find(l=>l.status==="option available"&&marketCanonicalClub(l.parentClub)===marketCanonicalClub(club)&&(l.marketId===p.marketId||l.key===marketPlayerKey(p,club))&&activeTransferWindow()==="summer"&&l.optionWindow===marketWindowKey()&&marketToday()<=l.optionDeadline);}
function expireCareerLoanOptions(){for(const l of careerLoans())if(l.status==="option available"&&(!activeTransferWindow()||l.optionWindow!==marketWindowKey()||marketToday()>l.optionDeadline))l.status="option expired";}
function loanSellerRecord(p,club){const roster=careerRosters[club]??marketExternalRoster(club,true)??[];return roster[marketRosterPlayerIndex(roster,p)];}
function loanTermsForm(t,submit,{counter=false,optionAllowed=true}={}){
  const form=document.createElement("form");form.className="career-loan-form stack";
  const row=document.createElement("div");row.className="career-loan-fields";
  const field=(title,input)=>{const label=document.createElement("label");label.textContent=title;label.append(input);row.append(label);return input;};
  const number=(value,min,max,step)=>{const n=document.createElement("input");n.type="number";n.min=min;n.max=max;n.step=step;n.value=value;return n;};
  const share=field("Borrower wage share (%)",number(t.wageShare,0,100,5));
  const role=document.createElement("select");for(const [v,label] of Object.entries(loanRoleLabels))role.append(selectOption(v,label));role.value=t.expectedRole;field("Expected role",role);
  const option=field("Purchase option ("+careerCurrencySymbol+"m; 0 = none)",number(t.optionFee?Math.round(careerMoney(t.optionFee)*100)/100:0,0,1000,.01));option.disabled=!optionAllowed;
  const button=document.createElement("button");button.type="submit";button.textContent=counter?"Counter loan terms":"Submit loan proposal";
  form.append(row,button);
  form.addEventListener("submit",e=>{e.preventDefault();if(form.reportValidity())submit({wageShare:Number(share.value),expectedRole:role.value,optionFee:Number(option.value)>0?roundTransferFee(fromCareerMoney(Number(option.value))):null});});
  return form;
}
async function loanCounterOffer(offer,terms){
  expireMarketOffers();
  const player=managedPlayers().find(p=>p.id===offer.playerId);
  if(offer.status!=="pending"||!player||offer.kind!=="loan"||!canDepart(player,"loan")||!offer.loanTerms)return false;
  const old=structuredClone(offer),ctx=recruitmentContext(offer.club),fit=recruitmentScore(player,managedClub,ctx,"loan");
  const base=offer.loanTerms;
  if(!fit){marketOfferMessage("The destination no longer has space for this loan.");return false;}
  const opportunity=preferenceOpportunity(player,ctx.club,ctx,null,managedClub),actual=loanRole(opportunity);
  const rank={starter:2,rotation:1,development:0};
  const proposed={...base,...terms};
  if(!validLoanTerms(proposed)||rank[terms.expectedRole]>rank[actual]||terms.wageShare>Math.min(base.maxShare,Math.floor(Math.min(ctx.wageCap,ctx.wageRoom)/base.weeklyGbp*100))||
    (terms.optionFee!==null&&(terms.optionFee>base.optionCeiling||terms.optionFee<fit.value*.85||loanParentExpiry(player,managedClub)&&loanParentExpiry(player,managedClub)<=base.expiry))){
    marketOfferMessage(offer.club+" cannot agree to those terms. Adjust the wage share, playing-time expectation or price.");return false;
  }
  const consent=loanConsent(player,managedClub,ctx.club,Math.min(opportunity,loanRoleCeiling[terms.expectedRole]),preferenceOpportunity(player,managedClub,preferenceClubContext(managedClub)));
  if(declinedLoansFor(player.id)>0&&!consent.willing){marketOfferMessage("The revised terms would not resolve the player’s playing-time concerns.");return false;}
  offer.loanTerms=proposed;offer.wageShare=proposed.wageShare;offer.willing=consent.willing;offer.loanInterest=consent.interest;offer.loanReason=consent.reason;offer.loanDecisionVersion=2;offer.counters++;
  if(!await storeSeason()){Object.assign(offer,old);return false;}
  renderOfferInbox();marketOfferMessage(offer.club+" agreed to the revised loan terms. Player consent is based on the agreed role and does not reroll.");return true;
}
function validateOutgoingLoan(offer,player){
  if(typeof expansionRouteAllowed==="function"&&!expansionRouteAllowed(player,managedClub,offer.club,"loan"))return false;
  if(!offer.loanTerms)return true; // pending legacy offer
  const t=offer.loanTerms,ctx=recruitmentContext(offer.club),roles={starter:2,rotation:1,development:0};
  const actual=loanRole(preferenceOpportunity(player,ctx.club,ctx,null,managedClub));
  return roles[actual]>=roles[t.expectedRole]&&validLoanTerms(t)&&t.weeklyGbp*t.wageShare/100<=Math.min(ctx.wageCap,ctx.wageRoom)&&(!loanParentExpiry(player,managedClub)||loanParentExpiry(player,managedClub)>=t.expiry);
}
function settleOutgoingLoanOption(deal){
  const t=deal.loanTerms;
  if(!t?.optionFee||deal.converted||deal.returned||!activeTransferWindow()||careerComplete())return false;
  const player=deal.player;
  if(typeof expansionRouteAllowed==="function"&&!expansionRouteAllowed(player,managedClub,deal.club,"sale"))return false;
  if(signedInCurrentWindow(player))return false;
  const ctx=recruitmentContext(deal.club);
  const expiry=loanParentExpiry(player,managedClub)??t.parentExpiry;
  const value=marketValueMillions(player,managedClub),opportunity=preferenceOpportunity(player,deal.club,ctx,null,managedClub);
  const consent=assessCareerTransferPreference(player,preferenceClubContext(managedClub),ctx,null);
  const canBuy=(!expiry||expiry>t.expiry)&&t.optionFee<=unreservedRecruitBudget(deal.club)+1e-7&&t.optionFee<=value*1.28&&t.weeklyGbp<=Math.min(ctx.wageCap,ctx.wageRoom)&&opportunity>=.46&&consent.willing;
  if(!canBuy){deal.optionStatus="declined";return false;}
  const roster=careerRosters[deal.club]??marketExternalRoster(deal.club),entry=roster?.find(p=>p.id===player.id);
  if(!entry){deal.optionStatus="declined";return false;}
  const contract={expiry:newSigningExpiry("summer",3),weeklyGbp:t.weeklyGbp};
  entry.careerContract=contract;player.careerContract=contract;
  deal.converted=true;deal.optionStatus="exercised";
  outgoingDeals.push({player,kind:"sale",window:"summer",year:marketWindowYear(),date:marketToday(),sequence:nextTransferDealSequence(),fee:t.optionFee,club:deal.club,loanOption:true});
  budget=Math.round((budget+t.optionFee)*1e6)/1e6;
  return true;
}
async function requestIncomingLoan(player,terms){
  const availability=marketTransferAvailability(player),parent=availability.club;
  const fail=message=>({ok:false,message});
  if(typeof expansionRouteStatus==="function"){const gate=expansionRouteStatus(player,parent,managedClub,"loan");if(!gate.allowed)return fail(gate.reason);}
  if(!realisticTransfers()||availability.reason||availability.freeAgent||!activeTransferWindow()||availability.buyback)return fail(availability.reason||"This player is unavailable for a loan.");
  const rivalry=transferRivalry(parent,managedClub);
  if(rivalry!=="none"&&marketRandom(careerId+marketWindowKey()+marketPlayerKey(player,parent)+managedClub+"loan-rivalry")>rivalryOfferMultiplier(rivalry))return fail(parent+" is reluctant to loan a player to a rival.");
  if(cpuBidFloor(player,parent)>0)return fail("Another club is negotiating a permanent move.");
  const roster=careerRosters[parent]??marketExternalRoster(parent,true),entry=loanSellerRecord(player,parent);
  if(!entry||!roster||roster.length<=20||managedPlayers().length>=34)return fail("The club cannot release this player or your squad is full.");
  const context=recruitmentContext(parent),candidate=formationSellerOptions(context,true).find(r=>r.player===entry);
  if(!candidate||candidate.established||candidate.sellerRisk>.5||candidate.replacementAssessment&&!candidate.replacementAssessment.allowed)return fail(parent+" wants to retain this player in its first-team squad.");
  const weeklyGbp=Math.round(marketWage(entry,parent)),expiry=loanEndDate(),parentExpiry=loanParentExpiry(player,parent);
  if(parentExpiry&&parentExpiry<expiry)return fail("The parent contract expires before this loan ends.");
  const source=preferenceOpportunity(entry,parent,context,null,parent);
  const target=preferenceOpportunity(entry,managedClub,preferenceClubContext(managedClub),null,parent);
  const rank={starter:2,rotation:1,development:0},actual=loanRole(target),minimum=Math.round((45+source*20)/5)*5;
  const t={...terms,weeklyGbp,expiry};
  if(!validLoanTerms(t)||terms.wageShare<minimum)return fail(parent+" requires at least "+minimum+"% wage coverage.");
  if(rank[terms.expectedRole]>rank[actual])return fail("The proposed role exceeds the current first-team opportunity.");
  const price=marketValueMillions(entry,parent);
  if(t.optionFee&&(t.optionFee<roundTransferFee(price*1.15)||(parentExpiry&&parentExpiry<=expiry)))return fail(parent+" will not agree to that purchase option. Propose at least "+budgetLabel(roundTransferFee(price*1.15))+" or remove the clause.");
  const consent=loanConsent(entry,parent,managedClub,Math.min(target,loanRoleCeiling[terms.expectedRole]),source);
  if(!consent.willing)return fail(player.name+" declined. "+consent.reason);
  const seq=nextTransferDealSequence(),id="career-loan-"+seq;
  const loan={...t,parentExpiry,id,marketId:player.marketId,key:marketPlayerKey(player,parent),playerId:id,name:player.name,parentClub:parent,borrowerClub:managedClub,sourcePlayer:structuredClone(entry),marketPlayer:{...player},windowKey:marketWindowKey(),date:marketToday(),sequence:seq,status:"active"};
  if(snapshot.players.some(p=>p.id===entry.id||fitnessIdentity(p,parent)===fitnessIdentity(entry,parent)))return fail("Existing career-owned players are unavailable for this loan.");
  const value=careerValuationEur(entry,parent);
  const signing={...entry,id,currentClubId:managedClubId,name:entry.name,originalClub:entry.originalClub??player.club,valuationSourceClub:player.club,fitnessIdentityKey:fitnessIdentity(entry,parent),careerLoanId:id,careerContract:{expiry:parentExpiry,weeklyGbp},impact:playerImpact(entry,parent),impactVersion:goalModelVersion,...(value?{valueEur:value}:{}),registration:{category:"pending",homegrown:null}};
  if(!parentExpiry)delete signing.careerContract;
  const index=roster.indexOf(entry);roster.splice(index,1);snapshot.players.push(signing);careerLoans().push(loan);
  const rollbackLineup=reconcileSavedLineupForRosterChange();
  if(!await autosaveCareerChange()){rollbackLineup();careerLoans().pop();snapshot.players.pop();roster.splice(index,0,entry);return fail("The loan could not be saved.");}
  renderOutgoingLog();render();renderMarket();renderShortlist();showDate();return {ok:true,message:player.name+" joined on loan. No permanent transfer fee was paid."};
}
function returnCareerLoans(){
  let changed=false;
  for(const l of careerLoans())if(l.status==="active"&&l.expiry<=(seasonYear+1)+"-06-30"){
    const ix=snapshot.players.findIndex(p=>p.id===l.playerId);
    if(ix<0)continue;
    const p=snapshot.players.splice(ix,1)[0];
    const roster=careerRosters[l.parentClub]??marketExternalRoster(l.parentClub,true);
    if(!roster?.some(x=>sameLoanPlayer(x,l.sourcePlayer)))roster?.push({...l.sourcePlayer,fitnessIdentityKey:p.fitnessIdentityKey});
    l.returnDate=(seasonYear+1)+"-07-01";l.returnSequence=nextTransferDealSequence();l.returnWindow=seasonYear+":summer";l.status="returned";
    const expiry=Object.hasOwn(l,"parentExpiry")?l.parentExpiry:loanParentExpiry(l.marketPlayer,l.parentClub);
    if(l.optionFee&&!careerComplete()&&(!expiry||expiry>l.expiry)){l.status="option available";l.optionWindow=seasonYear+":summer";l.optionDeadline=(seasonYear+1)+"-07-15";}
    changed=true;
  }
  if(changed)reconcileSavedLineupForRosterChange();
  return changed;
}
async function exerciseIncomingOption(l,years,weeklyGbp){
  const fail=message=>({ok:false,message});
  expireCareerLoanOptions();
  if(l.status!=="option available"||!protectedLoanOption(l.marketPlayer,l.parentClub))return fail("The purchase option has expired.");
  if(![1,2,3,4,5].includes(years)||!Number.isSafeInteger(weeklyGbp)||weeklyGbp<l.weeklyGbp)return fail("Offer at least the existing salary and a contract of 1–5 years.");
  const amount=Math.round(l.optionFee*1e6);
  if(amount>Math.round(budget*1e6))return fail("Insufficient transfer budget for the agreed option.");
  const entry=loanSellerRecord(l.marketPlayer,l.parentClub),roster=careerRosters[l.parentClub]??marketExternalRoster(l.parentClub,true);
  if(!entry||!roster||currentMarketClub(l.marketPlayer)!==l.parentClub||generationRetired(entry,l.parentClub)||managedPlayers().length>=34)return fail("Player unavailable or squad full.");
  const decision=managedIncomingPreference(l.marketPlayer,l.parentClub,weeklyGbp,years);
  if(!decision.willing)return fail("The player declined the permanent contract. "+decision.reason);
  const prev=budget,index=roster.indexOf(entry),id="market-signing-"+l.marketId;
  const ctx=recruitmentContext(l.parentClub),assessment=replacementAssessment(ctx,entry);
  const rollbackReplacement=managedReplacementDeparture({ctx,player:entry,...assessment,allowed:true});
  const signing={...entry,id,currentClubId:managedClubId,originalClub:entry.originalClub??l.marketPlayer.club,valuationSourceClub:l.marketPlayer.club,fitnessIdentityKey:fitnessIdentity(entry,l.parentClub),careerContract:{expiry:newSigningExpiry("summer",years),weeklyGbp},registration:{category:"pending",homegrown:null}};
  const purchaseId=l.marketId;
  roster.splice(index,1);snapshot.players.push(signing);budget=(Math.round(budget*1e6)-amount)/1e6;l.status="converted";
  negotiatedSignings.set(purchaseId,{player:l.marketPlayer,signedPlayerId:id,fee:amount,year:marketWindowYear(),window:activeTransferWindow(),date:marketToday(),sequence:nextTransferDealSequence(),sellerClub:l.parentClub,valuationEur:careerValuationEur(entry,l.parentClub),loanOption:true});
  refreshReplacementClub(l.parentClub);
  const rollback=reconcileSavedLineupForRosterChange();
  if(!await autosaveCareerChange()){rollback();rollbackReplacement();l.status="option available";negotiatedSignings.delete(purchaseId);snapshot.players.pop();roster.splice(index,0,entry);budget=prev;return fail("The signing could not be saved.");}
  renderOutgoingLog();render();renderMarket();showDate();return {ok:true,message:l.name+" signed permanently for "+budgetLabel(l.optionFee)+"."};
}
function renderLoanRequest(player,availability){
  const panel=document.querySelector("#career-loan-request");panel.replaceChildren();panel.hidden=!player||!availability||Boolean(availability.reason)||availability.freeAgent||availability.buyback||!realisticTransfers();if(!panel.hidden&&typeof expansionRouteAllowed==="function"&&!expansionRouteAllowed(player,availability.club,managedClub,"loan"))panel.hidden=true;if(panel.hidden)return;
  const details=document.createElement("details");details.className="career-loan-box";const summary=document.createElement("summary");summary.textContent="Request a loan";details.append(summary);
  const description=document.createElement("p");description.className="source";description.textContent="Until "+contractDateText(loanEndDate())+" · No transfer fee unless a purchase option is later exercised.";
  const parent=availability.club,playerRecord=marketAbilityRecord(player,parent),context=preferenceClubContext(managedClub);
  const role=loanRole(preferenceOpportunity(playerRecord,managedClub,context,null,parent));
  const feedback=document.createElement("p");feedback.setAttribute("role","status");
  details.append(description,loanTermsForm({wageShare:65,expectedRole:role,optionFee:null},async terms=>{const result=await requestIncomingLoan(player,terms);if(result.ok){renderMarketProfile();document.querySelector("#player-market-status").textContent=result.message;}else feedback.textContent=result.message;}),feedback);panel.append(details);
}
function renderLoanDashboard(){
  expireCareerLoanOptions();
  const list=document.querySelector("#career-loans-list"),rows=[];
  const out=outgoingDeals.filter(d=>d.kind==="loan"&&!d.returned&&!d.converted);
  const incoming=careerLoans().filter(l=>l.status==="active"||l.status==="option available");
  const terms=t=>(loanRoleLabels[t.expectedRole]??"Role not agreed")+" · "+t.wageShare+"% borrower wage coverage";
  for(const d of out)rows.push(tcLoanCard(d.player.name,d.club,"Loan out",d.loanTerms?terms(d.loanTerms):(d.wageShare==null?"Wage share not recorded":d.wageShare+"% borrower wage coverage"),d.loanTerms?.expiry,d.loanTerms?.optionFee));
  for(const l of incoming){
    const el=tcLoanCard(l.name,l.parentClub,l.status==="active"?"Loan in":"Purchase option",l.status==="active"?terms(l):"Loan completed · Agree a permanent contract to exercise this option.",l.status==="active"?l.expiry:l.optionDeadline,l.optionFee);
    if(l.status==="option available"){
      const form=document.createElement("form");form.className="career-loan-form";const yrs=document.createElement("select"),wage=document.createElement("input"),label=document.createElement("label"),wlabel=document.createElement("label"),b=document.createElement("button");
      for(let i=1;i<=5;i++)yrs.append(selectOption(i,i+" years"));yrs.value="3";label.textContent="Contract";label.append(yrs);wage.type="number";wage.min=Math.ceil(careerMoney(l.weeklyGbp));wage.step="1";wage.value=Math.ceil(careerMoney(l.weeklyGbp*1.1));wlabel.textContent="Weekly salary ("+careerCurrencySymbol+")";wlabel.append(wage);b.textContent="Exercise purchase option";b.className="primary";b.type="submit";const feedback=document.createElement("p");feedback.setAttribute("role","status");
      form.append(label,wlabel,b,feedback);form.addEventListener("submit",async e=>{e.preventDefault();const result=await exerciseIncomingOption(l,Number(yrs.value),careerPounds(Number(wage.value)));if(result.ok){renderLoanDashboard();tcRenderSummary();marketOfferMessage(result.message);}else feedback.textContent=result.message;});el.append(form);
    }rows.push(el);
  }
  list.replaceChildren(...rows);if(!rows.length)list.textContent="No active loan agreements or purchase options.";
  const details=list.closest("details"),optionCount=incoming.filter(l=>l.status==="option available").length;details.querySelector("summary").textContent="Loan agreements & purchase options"+(rows.length?" · "+rows.length:"");if(!details.dataset.initialized){details.open=rows.length>0;details.dataset.initialized="true";}if(optionCount>Number(details.dataset.options??0))details.open=true;details.dataset.options=String(optionCount);
}
function incomingLoanWage(p,gross){const l=activeIncomingLoanForPlayer(p);return l?Math.round(l.weeklyGbp*l.wageShare/100):gross;}
function outgoingLoanPayroll(){return outgoingDeals.filter(d=>d.kind==="loan"&&!d.returned&&!d.converted&&(d.loanTerms||Number.isFinite(d.wageShare))).reduce((n,d)=>n+Math.round((d.loanTerms?.weeklyGbp??marketWage(d.player,managedClub))*(100-(d.loanTerms?.wageShare??d.wageShare))/100),0);}

function careerLoanHistoryRows(p){
  const rows=[];
  const owned=careerMarketPlayer(p);
  for(const l of careerLoans()){
    if(l.marketId!==p.marketId&&l.id!==p.careerLoanId&&l.playerId!==p.careerPlayerId&&l.key!==marketPlayerKey(p,p.club))continue;
    rows.push([l.date,l.parentClub,l.borrowerClub,"Loan (career)","—"]);
    if(l.returnDate)rows.push([l.returnDate,l.borrowerClub,l.parentClub,"Loan return (career)","—"]);
    if(l.status==="converted"){const d=negotiatedSignings.get(l.marketId);if(d?.loanOption)rows.push([d.date,l.parentClub,l.borrowerClub,"Purchase option (career)",feeLabel(d.fee)]);}
  }
  for(const d of outgoingDeals){
    if(d.player?.id!==owned?.id||(!d.loanTerms&&!d.loanOption&&!d.returnDate))continue;
    if(d.kind==="loan"){rows.push([d.date??windowStart(dealWindowKey(d)),managedClub,d.club,"Loan (career)","—"]);if(d.returnDate)rows.push([d.returnDate,d.club,managedClub,"Loan return (career)","—"]);}
    else if(d.loanOption)rows.push([d.date,managedClub,d.club,"Purchase option (career)",budgetLabel(d.fee)]);
  }
  return rows;
}
