// Career-local transfer history. Fees are normalized to integer GBP, unlike the outgoing log.
function nextTransferDealSequence(){
  return Math.max(0,...outgoingDeals.map(d=>d.sequence??0),...[...negotiatedSignings.values()].map(d=>d.sequence??0),
    ...transferMarketState.cpuMoves.map(d=>d.sequence??0),...careerLoans().flatMap(l=>[l.sequence??0,l.returnSequence??0]),...outgoingDeals.map(d=>d.returnSequence??0))+1;
}
function dealWindowKey(deal){return deal.windowKey??((deal.year??2026)+":"+deal.window);}
function dealWindowLabel(key){
  const [year,window]=key.split(":");
  return (window==="summer"?"Summer":"January")+" "+(Number(year)+1);
}
function windowStart(key){
  const [year,window]=key.split(":");return (Number(year)+1)+(window==="summer"?"-07-01":"-01-01");
}
function displayedDealWindow(){
  const active=activeTransferWindow();
  if(active)return marketWindowKey();
  if(iso(simulationDate)>=januaryOpening)return seasonYear+":january";
  return seasonYear>2026?(seasonYear-1)+":summer":seasonYear+":january";
}
function transferDealRows(ownedOnly=false){
  const rows=[];
  const add=(record,extra)=>{
    const key=dealWindowKey(record);
    if(!/^[0-9]{4}:(summer|january)$/.test(key))return;
    rows.push({...extra,windowKey:key,date:record.date??windowStart(key),dateKnown:Boolean(record.date),
      sequence:record.sequence??0,ordinal:rows.length});
  };
  for(const d of outgoingDeals){
    if(!d.player)continue;
    add(d,{name:d.player.name,from:managedClub,to:d.club,fee:Math.max(0,Math.round(d.fee*1e6)),kind:d.kind,
      own:true,side:"outgoing",returned:d.returned,converted:d.converted,wageShare:d.wageShare,optionFee:d.loanTerms?.optionFee});
    if(d.returnDate)add({windowKey:d.returnWindow,date:d.returnDate,sequence:d.returnSequence},{name:d.player.name,from:d.club,to:managedClub,fee:0,kind:"loan-return",own:true,side:"loan-return"});
  }
  for(const d of negotiatedSignings.values()){
    const from=d.sellerClub??(d.fee===0?freeAgentClub.name:d.player.club);
    add(d,{name:d.player.name,from,to:managedClub,fee:Math.max(0,Math.round(d.fee)),kind:"sale",own:true,side:"incoming"});
  }
  for(const m of ownedOnly?[]:transferMarketState.cpuMoves){
    if(m.kind==="release")continue;
    add(m,{name:m.name,from:m.from,to:m.to,fee:Math.max(0,Math.round(m.fee*1e6)),kind:"sale",own:false,side:"cpu",competition:m.competition,recruitment:m.recruitment});
  }
  for(const l of careerLoans()){
    add(l,{name:l.name,from:l.parentClub,to:l.borrowerClub,fee:0,kind:"loan",own:true,side:"incoming-loan",wageShare:l.wageShare,optionFee:l.optionFee,returned:l.status!=="active",converted:l.status==="converted"});
    if(l.returnDate)add({windowKey:l.returnWindow,date:l.returnDate,sequence:l.returnSequence},{name:l.name,from:l.borrowerClub,to:l.parentClub,fee:0,kind:"loan-return",own:true,side:"loan-return"});
  }
  for(const r of seasonOpening.loanReturns??[]){
    if(!r.realLoanBorrower)continue;
    add({windowKey:r.loanReturnWindow??"2026:summer",date:r.loanReturnDate??"2027-07-01"},{name:r.name,from:r.realLoanBorrower,to:r.club,
      fee:0,kind:"loan-return",own:r.club===managedClub||r.realLoanBorrower===managedClub,side:"opening-loan-return"});
  }
  return rows;
}
function compareRecentDeals(a,b){
  if(a.sequence||b.sequence){if(a.sequence!==b.sequence)return b.sequence-a.sequence;}
  return b.date.localeCompare(a.date)||b.ordinal-a.ordinal;
}
function transferDealFee(row){
  return row.kind==="loan-return"?"Loan return":row.kind==="loan"?"Loan":row.fee?(row.fee<1e6?feeLabel(row.fee):budgetLabel(row.fee/1e6)):"Free transfer";
}
function windowDealTotals(rows){
  const sales=rows.filter(r=>r.side==="outgoing"&&r.kind==="sale").reduce((n,r)=>n+r.fee,0);
  const purchases=rows.filter(r=>r.side==="incoming").reduce((n,r)=>n+r.fee,0);
  return {sales,purchases,net:purchases-sales};
}
function personalDealLists(rows){
  const ordered=rows.slice().sort((a,b)=>b.fee-a.fee||compareRecentDeals(a,b));
  const sale=ordered.filter(r=>r.side==="outgoing"&&r.kind==="sale");
  const loans=ordered.filter(r=>r.kind==="loan"||r.kind==="loan-return");
  const purchases=ordered.filter(r=>r.side==="incoming");
  function item(row){
    const li=document.createElement("li");
    if(row.side==="incoming")li.textContent=row.name+(row.fee?" · Signed from "+row.from+" · "+feeLabel(row.fee):" · Free transfer");
    else if(row.kind==="loan-return")li.textContent=row.name+" · Loan return to "+row.to+" · No fee";
    else if(row.kind==="sale")li.textContent=row.name+" · "+row.to+" · +"+budgetLabel(row.fee/1e6);
    else li.textContent=row.name+" · "+row.from+" → "+row.to+" · "+(row.converted?"Purchase option exercised":row.returned?"Returned to "+row.from:row.wageShare!=null?row.wageShare+"% wages covered":"No fee")+(row.optionFee?" · Option "+budgetLabel(row.optionFee):"");
    return li;
  }
  return [sale,loans,purchases].map(list=>list.map(item));
}
let previousSummaryWindow=null,previousSummarySignings=0;
function renderManagedDealSummaries(){
  const key=displayedDealWindow(),all=transferDealRows().filter(r=>r.own);
  const current=all.filter(r=>r.windowKey===key),totals=windowDealTotals(current);
  const summary=document.querySelector("#completed-current-window"),details=summary.closest("details");
  const signings=current.filter(r=>r.side==="incoming"||r.side==="incoming-loan").length;
  if(previousSummaryWindow!==key)details.open=signings>0;
  else if(signings>previousSummarySignings)details.open=true;
  previousSummaryWindow=key;
  previousSummarySignings=signings;
  summary.textContent="Completed deals · "+dealWindowLabel(key);
  document.querySelector("#deal-total-sales").textContent=feeLabel(totals.sales);
  document.querySelector("#deal-total-purchases").textContent=feeLabel(totals.purchases);
  document.querySelector("#deal-net-spend").textContent=feeLabel(totals.net);
  tlBudget();
  const lists=personalDealLists(current);
  ["#outgoing-log","#loan-log","#incoming-log"].forEach((selector,i)=>document.querySelector(selector).replaceChildren(...lists[i]));
  const prior=document.querySelector("#completed-prior"),priorList=document.querySelector("#completed-prior-windows");
  const oldOpen=new Set([...priorList.querySelectorAll("details[open]")].map(el=>el.dataset.window));
  const earlier=[...new Set(all.map(r=>r.windowKey))].filter(k=>windowStart(k)<windowStart(key)).sort((a,b)=>windowStart(b).localeCompare(windowStart(a)));
  prior.hidden=!earlier.length;
  priorList.replaceChildren(...earlier.map(k=>{
    const details=document.createElement("details");details.className="transfer-log prior-window";details.dataset.window=k;details.open=oldOpen.has(k);
    const summary=document.createElement("summary");summary.textContent=dealWindowLabel(k);details.append(summary);
    const rows=all.filter(r=>r.windowKey===k),totals=windowDealTotals(rows);
    const dl=document.createElement("dl");dl.className="transfer-deal-totals";
    for(const [label,value] of [["Sales income",totals.sales],["Purchase spending",totals.purchases],["Net spend",totals.net]]){
      const div=document.createElement("div"),dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=label;dd.textContent=feeLabel(value);div.append(dt,dd);dl.append(div);
    }
    const sections=document.createElement("div");sections.className="transfer-log-sections";
    personalDealLists(rows).forEach((items,i)=>{
      const section=document.createElement("section"),h=document.createElement("h3"),ul=document.createElement("ul"),empty=document.createElement("p");
      h.textContent=["Sales","Loans","Purchases"][i];ul.append(...items);empty.className="transfer-log-empty";empty.textContent=["No sales","No loans","No purchases"][i]+" this window";section.append(h,ul,empty);sections.append(section);
    });
    details.append(dl,sections);return details;
  }));
}
function refreshManagedDealWindow(){if(previousSummaryWindow!==displayedDealWindow())renderManagedDealSummaries();}
function transferDealClub(club,side){
  const team=document.createElement("span");
  team.className="result-club result-"+side+" transfer-deal-club";
  const overseas=europeanClubs.get(club)??marketArchiveClubs.get(marketCanonicalClub(club));
  const palette=clubBranding[club]??(overseas?[overseas.abbreviation,overseas.color,overseas.accent]:["–","#34455f","#b7c8e3"]);
  const kit=homeKitThemes[club]??overseasHomeKitThemes[club],base=kit?.base??palette[1];
  team.style.setProperty("--result-kit-base",base);team.style.setProperty("--result-kit-ink",clubBrandText(club,base));
  team.style.setProperty("--result-kit-trim",kit?.trim??palette[2]);
  if(kit){team.style.setProperty("--result-kit-pattern",kit.motif);team.style.setProperty("--result-kit-opacity",kit.opacity);}
  const name=document.createElement("span");name.className="result-club-name";name.textContent=club;
  const crest=clubCrestUrls[club]?clubCrest(club):overseas?crestImage("https://a.espncdn.com/i/teamlogos/soccer/500/"+overseas.crestId+".png",clubTile(club,palette),"crest-standard"):clubTile(club,palette);
  team.append(...(side==="home"?[crest,name]:[name,crest]));return team;
}
function transferDealCard(row,rank=null){
  const card=document.createElement("article");card.className="transfer-deal-card";
  if(row.own)card.dataset.own="true";
  const header=document.createElement("div");header.className="transfer-deal-header";
  const left=document.createElement("div"),meta=document.createElement("small"),name=document.createElement("strong");
  meta.textContent=(rank?"#"+rank+" · ":"")+dealWindowLabel(row.windowKey)+(row.dateKnown?" · "+format({day:"numeric",month:"short"}).format(new Date(row.date)):"");
  name.textContent=row.name;left.append(meta,name);
  const fee=document.createElement("strong");fee.className="transfer-deal-fee";fee.textContent=transferDealFee(row);
  header.append(left,fee);
  const clubs=document.createElement("div");clubs.className="transfer-deal-clubs";
  const arrow=document.createElement("span");arrow.className="transfer-deal-arrow";arrow.textContent="→";arrow.setAttribute("aria-label","to");
  clubs.append(transferDealClub(row.from,"home"),arrow,transferDealClub(row.to,"away"));
  card.append(header,clubs);
  if(row.kind==="loan"&&(row.wageShare!=null||row.returned)){
    const note=document.createElement("p");note.className="source transfer-deal-note";note.textContent=row.converted?"Purchase option exercised":row.returned?"Loan completed · Returned":row.wageShare+"% wages covered"+(row.optionFee?" · Option "+budgetLabel(row.optionFee):"");card.append(note);
  }
  if(row.recruitment?.type){const note=document.createElement("p");note.className="tc-deal-reason";note.textContent=row.recruitment.type+(row.recruitment.targetRole?" · "+row.recruitment.targetRole:"");card.append(note);}
  if(row.competition?.bidders>1){const note=document.createElement("p");note.className="source transfer-deal-note";note.textContent="Won the race · "+row.competition.bidders+" competing clubs";card.append(note);}
  card.setAttribute("aria-label",row.name+" from "+row.from+" to "+row.to+", "+transferDealFee(row));
  return card;
}
let dealBoardMode="recent",dealBoardWindow=null,dealBoardLimit=24;
function renderTransferDeals(){
  const all=transferDealRows(),select=document.querySelector("#deal-window-filter");
  const keys=[...new Set([displayedDealWindow(),...all.map(r=>r.windowKey)])].sort((a,b)=>windowStart(b).localeCompare(windowStart(a)));
  const chosen=dealBoardWindow??displayedDealWindow();
  select.replaceChildren(selectOption("all","All windows"),...keys.map(k=>selectOption(k,dealWindowLabel(k))));
  select.value=chosen;
  const scope=document.querySelector("#deal-scope-filter").value;
  renderCpuBidBoard(chosen,scope);
  let filtered=all.filter(r=>(chosen==="all"||r.windowKey===chosen)&&(scope==="all"||(scope==="mine"?r.own:!r.own)));
  if(dealBoardMode==="top")filtered=filtered.filter(r=>r.kind==="sale").sort((a,b)=>b.fee-a.fee||compareRecentDeals(a,b));
  else filtered.sort(compareRecentDeals);
  for(const b of document.querySelectorAll("[data-deals-mode]"))b.setAttribute("aria-pressed",String(b.dataset.dealsMode===dealBoardMode));
  document.querySelector("#deal-board-count").textContent=filtered.length+" "+(dealBoardMode==="top"?"permanent signings":"completed deals")+" · "+(chosen==="all"?"All windows":dealWindowLabel(chosen))+(filtered.length>dealBoardLimit?" · Showing "+dealBoardLimit:"");
  const more=document.querySelector("#tc-deal-more");more.hidden=filtered.length<=dealBoardLimit;more.textContent="Show "+Math.min(24,Math.max(0,filtered.length-dealBoardLimit))+" more deals";
  const grid=document.querySelector("#deal-board");
  grid.replaceChildren(...filtered.slice(0,dealBoardLimit).map((row,i)=>transferDealCard(row,dealBoardMode==="top"?i+1:null)));
  if(!filtered.length){const empty=document.createElement("p");empty.className="source";empty.textContent="No completed "+(dealBoardMode==="top"?"signings":"deals")+" in this selection.";grid.append(empty);}
}
function renderCpuDealPreview(){
  const news=document.querySelector("#cpu-market-news");
  const rows=transferDealRows().filter(r=>!r.own&&r.windowKey===displayedDealWindow()).sort(compareRecentDeals).slice(0,4);
  news.replaceChildren(...rows.map(r=>transferDealCard(r)));
  if(!rows.length)news.textContent="No other-club deals this window yet.";
}
for(const b of document.querySelectorAll("[data-deals-mode]"))b.addEventListener("click",()=>{dealBoardMode=b.dataset.dealsMode;dealBoardLimit=24;renderTransferDeals();});
document.querySelector("#deal-window-filter").addEventListener("change",event=>{dealBoardWindow=event.target.value;dealBoardLimit=24;renderTransferDeals();});
document.querySelector("#deal-scope-filter").addEventListener("change",()=>{dealBoardLimit=24;renderTransferDeals();});
document.querySelector("#tc-deal-more").addEventListener("click",()=>{dealBoardLimit+=24;renderTransferDeals();});
