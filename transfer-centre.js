// Presentation of the existing career-local market. No fee, acceptance or
// save rules are changed here; all dates are simulation dates.
const tcTabs=new Set(["inbox","loans","listings","market"]);
let tcArchiveLimit=24,tcArchiveWindow=null,tcOfferFilter="all",tcFeedbackScope=null;
function tcEl(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
function tcDate(date){
 if(!date||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date)))return "Date unavailable";
 return new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(date+"T00:00:00Z"));
}
function tcDays(date){return date&&Number.isFinite(Date.parse(date))?Math.round((Date.parse(date)-Date.parse(marketToday()))/86400000):null;}
function tcDeadline(date){
 const days=tcDays(date);
 return (days===null?"Decision date · ":days<0?"Past deadline · ":days===0?"Due today · ":days===1?"1 day left · ":days+" days left · ")+tcDate(date);
}
function tcStatus(offer){
 return ({"pending":"Awaiting your decision","accepted":"Completed","rejected":"Rejected by you","player declined":"Player declined","withdrawn":"Club withdrew","expired":"Expired"})[offer.status]??offer.status;
}
function tcLoanCounts(){
 const incoming=careerLoans(),options=incoming.filter(l=>l.status==="option available"&&tcDays(l.optionDeadline)!=null&&tcDays(l.optionDeadline)>=0&&activeTransferWindow()&&l.optionWindow===marketWindowKey());
 const active=incoming.filter(l=>l.status==="active").length+outgoingDeals.filter(d=>d.kind==="loan"&&!d.returned&&!d.converted).length;
 return {active,options:options.length};
}
function tcCurrentTab(focusId){
 const id=focusId??(location.hash.startsWith("#offers/")?decodeURIComponent(location.hash.split("/")[1]??""):"");
 return tcTabs.has(id)?id:id?"listings":"inbox";
}
function tcFeedbackMessage(message,tone="info"){
 const box=document.querySelector("#offer-feedback");
 box.textContent=message;box.dataset.tone=tone;box.hidden=!message;
 tcFeedbackScope=message?marketToday()+"|"+location.hash:null;
 if(message&&!document.querySelector("#view-offers").hidden&&["inbox","loans"].includes(tcCurrentTab())){const r=box.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)box.scrollIntoView({block:"nearest",behavior:"auto"});}
}
function tcClearFeedbackIfChanged(){
 if(tcFeedbackScope&&tcFeedbackScope!==marketToday()+"|"+location.hash)tcFeedbackMessage("");
}
function tcRenderSummary(){
 const window=activeTransferWindow(),pending=realisticTransfers()?pendingMarketOffers():[],loan=tcLoanCounts(),optionBadge=document.querySelector("#transfer-shortcut-option-count");
 const badge=(id,n)=>{const b=document.getElementById(id);if(b){b.hidden=!n;b.textContent=n;}};
 badge("tc-inbox-count",pending.length);badge("tc-loans-count",loan.options);
 if(optionBadge){optionBadge.textContent=loan.options+" due";optionBadge.hidden=!loan.options;}
 document.querySelector("#transfer-loan-card-description").textContent=loan.active||loan.options?loan.active+" active loan"+(loan.active===1?"":"s")+" · "+loan.options+" purchase option"+(loan.options===1?"":"s")+" due":"Loan agreements and purchase options";
 document.querySelector("#tc-budget").textContent=window?budgetLabel(budget):"—";
 document.querySelector("#tc-pending").textContent=pending.length;
 document.querySelector("#tc-options").textContent=loan.options;
 document.querySelector("#tc-window-title").textContent=window?dealWindowLabel(marketWindowKey())+" · Open":"Transfer window closed";
 const closing=window?cpuBidClosing():null;
 const deadline=document.querySelector("#tc-window-deadline");
 deadline.textContent=window?tcDate(marketToday())+" · "+(tcDays(closing)===0?"Deadline day":"Closes "+tcDate(closing)):"Offers resume in the next transfer window.";
 tcClearFeedbackIfChanged();
}
function tcRenderNavigation(focusId){
 const tab=tcCurrentTab(focusId),realistic=realisticTransfers();
 for(const a of document.querySelectorAll("[data-tc-tab]")){
  const is=a.dataset.tcTab===tab;
  if(is)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
  a.hidden=!realistic&&["listings","market"].includes(a.dataset.tcTab);
 }
 for(const p of document.querySelectorAll("[data-tc-panel]"))p.hidden=p.dataset.tcPanel!==tab||(!realistic&&["listings","market"].includes(tab));
 document.querySelector("#offer-content").hidden=tab==="loans"||(!realistic&&["listings","market"].includes(tab));
 document.querySelector("#tc-manual-note").hidden=realistic||tab!=="inbox";
 document.querySelector("#tc-inbox-realistic").hidden=!realistic;
 document.querySelector("#tc-manual-redirect").hidden=realistic||!["listings","market"].includes(tab);
 if(tab==="loans")document.querySelector("#career-loans-list").closest("details").open=true;
 tcRenderSummary();
 if(focusId&&!tcTabs.has(focusId)){
  document.querySelector("#tc-listing-search").value="";document.querySelector("#tc-listing-status").value="all";
 }
}
function tcOfferSelection(){
 const all=transferMarketState.offers,active=all.filter(o=>o.status==="pending").sort((a,b)=>(a.deadline??"").localeCompare(b.deadline??"")||Number(b.kind==="sale")-Number(a.kind==="sale")||b.fee-a.fee||(b.date??"").localeCompare(a.date??""));
 const archived=all.filter(o=>o.status!=="pending").slice().reverse();
 const windowKey=displayedDealWindow(),keys=[...new Set([windowKey,...archived.map(o=>o.windowKey).filter(k=>/^\d{4}:(summer|january)$/.test(k??""))])].sort((a,b)=>windowStart(b).localeCompare(windowStart(a)));
 const select=document.querySelector("#tc-archive-window");
 const chosen=tcArchiveWindow??windowKey;
 select.replaceChildren(selectOption("all","All windows"),...keys.map(k=>selectOption(k,dealWindowLabel(k))));
 select.value=chosen;
 if(!select.value)select.value=windowKey;
 const history=archived.filter(o=>select.value==="all"||o.windowKey===select.value);
 const filter=tcOfferFilter;
 const visible=active.filter(o=>filter==="all"||o.kind===filter);
 document.querySelector("#tc-archive-count").textContent=history.length+" recorded "+(history.length===1?"offer":"offers");
 const more=document.querySelector("#tc-more-archive");more.hidden=history.length<=tcArchiveLimit;
 more.textContent="Show "+Math.min(24,Math.max(0,history.length-tcArchiveLimit))+" more";
 document.querySelector("#tc-offer-kind").value=filter;
 return {offers:[...visible,...history.slice(0,tcArchiveLimit)],visible,active,history,archiveTotal:archived.length};
}
function tcOfferCard(card,o,heading,detail,reason){
 card.dataset.status=o.status;card.dataset.offerId=o.id;card.dataset.player=o.playerId;card.dataset.kind=o.kind;
 const active=o.status==="pending";
 card.classList.add(active?"trial-active-offer":"tc-archived-offer");
 const club=tcEl("div","trial-offer-club"),team=tcEl("div"),status=tcEl("span","trial-offer-status",tcStatus(o));
 const badgeKind=active?(tcDays(o.deadline)!=null&&tcDays(o.deadline)<=1?"urgent":"pending"):o.status==="accepted"?"success":o.status==="player declined"?"warn":"neutral";
 status.dataset.state=badgeKind;
 tlClubStyle(card,o.club,"--offer-kit");card.style.setProperty("--offer-club",card.style.getPropertyValue("--offer-kit-base")||"var(--line)");
 team.append(tcEl("small","",o.kind==="loan"?"LOAN PROPOSAL":"TRANSFER BID"),tcEl("strong","",o.club));
 club.append(tlCrest(o.club),team,status);
 const main=tcEl("div","trial-offer-main"),player=tcEl("div"),fee=tcEl("div","trial-offer-fee");
 player.append(tcEl("small","","PLAYER"),tcEl(active?"h3":"strong","tc-player-title",o.playerName));
 if(o.kind==="sale"&&Number.isFinite(o.value))player.append(tcEl("p","","Market estimate "+budgetLabel(o.value)));
 fee.append(tcEl("small","",o.kind==="sale"?"TRANSFER FEE":"WAGE COVERAGE"),tcEl("strong","",o.kind==="sale"?budgetLabel(o.fee):o.wageShare==null?"—":o.wageShare+"%"));
 if(o.kind==="loan")fee.append(tcEl("small","","Borrower contribution"));
 main.append(player,fee);
 const timeline=tcEl("div","tc-offer-timeline");
 if(active){
  const due=tcEl("b","",tcDeadline(o.deadline));due.dataset.urgent=String(tcDays(o.deadline)!=null&&tcDays(o.deadline)<=1);
  timeline.append(due,tcEl("small","",o.counters?"Revised offer · "+o.counters+" counter"+(o.counters===1?"":"s"):"Original proposal"));
 }else timeline.append(tcEl("small","",(o.windowKey?dealWindowLabel(o.windowKey)+" · ":"")+"Offered "+tcDate(o.date)));
 reason.classList.add("trial-offer-reason");reason.textContent=o.reason??"";
 heading.replaceWith(club);detail.replaceWith(main);reason.after(timeline);
}
function tcArrangeOffers(selection){
 const list=document.querySelector("#offer-list"),archive=document.querySelector("#trial-offer-archive"),past=document.querySelector("#trial-previous-offers"),cards=[...list.children];
 const pairs=selection.offers.map((o,i)=>({o,card:cards[i]})).filter(x=>x.card);
 past.replaceChildren();
 for(const {o,card} of pairs)if(o.status!=="pending")past.append(card);
 const groups=new Map();
 for(const {o,card} of pairs.filter(x=>x.o.status==="pending")){
  if(!groups.has(o.playerId))groups.set(o.playerId,[]);groups.get(o.playerId).push({o,card});
 }
 list.replaceChildren();
 for(const rows of groups.values()){
  const box=tcEl("section","tc-player-offers"),head=tcEl("div","tc-player-group-title");
  const player=rows[0].o.playerName,all=selection.active.filter(o=>o.playerId===rows[0].o.playerId),sales=all.filter(o=>o.kind==="sale");
  head.append(tcEl("strong","",player),tcEl("span","",all.length>1?all.length+" clubs interested"+(sales.length>1?" · Best fee "+budgetLabel(Math.max(...sales.map(o=>o.fee))):""):"1 offer"));
  box.append(head);const grid=tcEl("div","tc-player-grid");for(const r of rows)grid.append(r.card);box.append(grid);list.append(box);
 }
 if(!groups.size)list.append(tcEl("div","tc-empty",selection.active.length?"No offers match this filter.":activeTransferWindow()?"No pending offers. List players to invite interest.":"No decisions awaiting you. The transfer window is closed."));
 if(!selection.history.length)past.append(tcEl("p","tc-empty","No previous offers in this window."));
 archive.hidden=!selection.archiveTotal;
 archive.querySelector("summary").textContent="Previous offers · "+selection.archiveTotal;
 const count=document.querySelector("#trial-inbox-count");count.hidden=false;
 count.replaceChildren(tcEl("b","",selection.active.length),document.createTextNode(selection.active.length===1?" offer awaiting decision":" offers awaiting decision"));
}
function tcFilterListings(){
 const query=normalize(document.querySelector("#tc-listing-search").value),status=document.querySelector("#tc-listing-status").value;
 let shown=0,total=0;
 for(const row of document.querySelectorAll("#offer-listings .offer-listing")){
  ++total;const visible=(!query||normalize(row.querySelector("strong").textContent).includes(query))&&(status==="all"||row.querySelector("select").value===status);row.hidden=!visible;if(visible)shown++;
 }
 document.querySelector("#tc-listing-count").textContent=shown+" of "+total+" eligible players";document.querySelector("#tc-listing-empty").hidden=!!shown;
}
function tcLoanCard(name,club,kind,desc,deadline,optionFee=null){
 const card=tcEl("article","tc-loan-card"),head=tcEl("div","tc-loan-header"),identity=tcEl("div","tc-loan-identity"),type=tcEl("span","trial-offer-status",kind);
 type.dataset.state=kind==="Purchase option"?(tcDays(deadline)!=null&&tcDays(deadline)<=1?"urgent":"pending"):"neutral";
 identity.append(tcEl("small","",club),tcEl("strong","",name));head.append(tlCrest(club),identity,type);card.append(head,tcEl("p","tc-loan-description",desc));
 if(deadline){const footer=tcEl("div","tc-loan-deadline");footer.append(tcEl("span","",kind==="Purchase option"?tcDeadline(deadline):"Loan ends "+tcDate(deadline)));if(optionFee)footer.append(tcEl("strong","",budgetLabel(optionFee)+" option"));card.append(footer);}
 return card;
}
function tcRenderMarketWatch(){
 const pane=document.querySelector("#tc-market-races"),grid=document.querySelector("#tc-market-races-grid");
 renderCpuBidBoard("all","other",pane,grid);
 document.querySelector("#tc-no-races").hidden=!pane.hidden;
}
function tcRenderNegotiation(){
 const node=document.getElementById("tc-negotiation-steps"),title=document.getElementById("tc-negotiation-status");if(!node||document.querySelector("#view-negotiate").hidden)return;
 const active=negotiation?.player,done=!active&&String(outcome.textContent).includes(" joins "),personal=!personalTerms.hidden;
 const phase=done?3:personal?2:1;
 for(const step of node.querySelectorAll("[data-tc-step]")){
  const n=Number(step.dataset.tcStep);step.dataset.state=n<phase?"complete":n===phase?"current":"waiting";
  if(n===phase)step.setAttribute("aria-current","step");else step.removeAttribute("aria-current");
 }
 title.textContent=done?"Signing complete":personal?"Agree the player's contract":!offer.hidden?"Agree a transfer fee":"Transfer availability";
 document.querySelector("#negotiation-budget").textContent="Transfer budget · "+budgetLabel(budget);
 const text=outcome.textContent.trim();if(outcome.hidden!==!text)outcome.hidden=!text;
 outcome.dataset.tone=done?"success":personal?"info":text&&/(declin|reject|no longer|will not|cannot|exceed|unavailable|could not|insufficient)/i.test(text)?"warn":"info";
}
function tcInit(){
 document.querySelector("#tc-offer-kind").addEventListener("change",e=>{tcOfferFilter=e.target.value;renderOfferInbox();});
 document.querySelector("#tc-archive-window").addEventListener("change",e=>{tcArchiveWindow=e.target.value;tcArchiveLimit=24;renderOfferInbox();});
 document.querySelector("#tc-more-archive").addEventListener("click",()=>{tcArchiveLimit+=24;renderOfferInbox();});
 for(const el of [document.querySelector("#tc-listing-search"),document.querySelector("#tc-listing-status")])el.addEventListener(el.tagName==="SELECT"?"change":"input",tcFilterListings);
 const observer=new MutationObserver(tcRenderNegotiation);
 for(const n of [document.querySelector("#offer"),document.querySelector("#personal-terms"),document.querySelector("#outcome"),document.querySelector("#view-negotiate")])observer.observe(n,{attributes:true,attributeFilter:["hidden"],childList:n.id==="outcome",characterData:n.id==="outcome",subtree:n.id==="outcome"});
}
tcInit();
