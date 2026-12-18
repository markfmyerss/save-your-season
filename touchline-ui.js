// Presentation only; no save schema, transfer policy, or match engine changes.
function tlElement(tag, className, text) {
  const e=document.createElement(tag);
  if(className)e.className=className;
  if(text!==undefined)e.textContent=text;
  return e;
}
function tlClubStyle(node, club, prefix) {
  if(!club)return;
  if(clubBranding[club])applyHomeKit(node,club,prefix);
  else {
    const card=transferDealClub(club,"home");
    for(const prop of ["base","trim","ink","pattern","opacity"]){
      const value=card.style.getPropertyValue("--result-kit-"+prop);
      if(value)node.style.setProperty(prefix+"-"+prop,value);
    }
  }
}
function tlCrest(club) {
  const card=transferDealClub(club,"home");
  return card.firstElementChild;
}
function tlProfile(club) {
  const identity=document.querySelector("#trial-player-identity");
  const holder=document.querySelector("#trial-profile-crest");
  identity.removeAttribute("style");
  holder.replaceChildren();
  if(club){tlClubStyle(identity,club,"--hero-kit");holder.append(tlCrest(club));}
}
function tlNavCount(pending) {
  const badge=document.querySelector("#transfers-nav .trial-nav-count");
  if(badge){badge.hidden=!pending;badge.textContent=pending;badge.setAttribute("aria-label",pending+" pending offers");}
}
function tlBudget() {
  const window=activeTransferWindow();
  const key=displayedDealWindow();
  document.querySelector("#finance-kicker").textContent=dealWindowLabel(key)+" · available funds";
  document.querySelector("#finance-available").textContent=window?budgetLabel(budget):"—";
  document.querySelector("#finance-open").textContent=window?"Current transfer window":"Transfer window closed";
  for(const [id,source] of [["finance-sales","deal-total-sales"],["finance-spending","deal-total-purchases"],["finance-net","deal-net-spend"]])document.getElementById(id).textContent=document.getElementById(source).textContent;
}
function tlOfferCard(card,offer,heading,detail,reason) {
  if(offer.status!=="pending")return;
  card.classList.add("trial-active-offer");
  const club=tlElement("div","trial-offer-club"),team=tlElement("div"),status=tlElement("span","trial-offer-status","Decision required");
  tlClubStyle(card,offer.club,"--offer-kit");
  card.style.setProperty("--offer-club",card.style.getPropertyValue("--offer-kit-base")||"#355348");
  team.append(tlElement("small","","INCOMING "+(offer.kind==="loan"?"LOAN":"BID")),tlElement("strong","",offer.club));
  club.append(tlCrest(offer.club),team,status);
  const main=tlElement("div","trial-offer-main"),player=tlElement("div"),fee=tlElement("div","trial-offer-fee");
  player.append(tlElement("small","","PLAYER"),tlElement("h3","",offer.playerName));
  if(offer.kind==="sale"&&offer.value)player.append(tlElement("p","","Market estimate "+budgetLabel(offer.value)));
  fee.append(tlElement("small","",offer.kind==="sale"?"TRANSFER FEE":"WAGE COVERAGE"),tlElement("strong","",offer.kind==="sale"?budgetLabel(offer.fee):offer.wageShare+"%"));
  if(offer.kind==="loan")fee.append(tlElement("small","","Borrower contribution"));
  main.append(player,fee);
  reason.classList.add("trial-offer-reason");
  heading.replaceWith(club);detail.replaceWith(main);
}
function tlOfferArchive(offers) {
  const list=document.querySelector("#offer-list"),archive=document.querySelector("#trial-offer-archive"),past=document.querySelector("#trial-previous-offers");
  const count=document.querySelector("#trial-inbox-count");
  past.replaceChildren();
  const cards=[...list.children];
  for(let i=0;i<cards.length;i++)if(offers[i]?.status!=="pending")past.append(cards[i]);
  archive.hidden=!past.children.length;
  archive.querySelector("summary").textContent="Previous offers · "+past.children.length;
  const pending=offers.filter(o=>o.status==="pending").length;
  count.hidden=false;
  count.replaceChildren(tlElement("b","",pending),document.createTextNode(pending===1?" pending offer":" pending offers"));
  if(!pending)list.textContent=offers.length?"No pending offers.":"No offers yet. List players to increase interest.";
}
function tlBroadcast(match) {
  const detail=document.querySelector("#fixture-detail"),board=document.querySelector("#broadcast-board");
  const live=Boolean(match);
  detail.classList.toggle("is-broadcast",live);board.hidden=!live;
  document.querySelector("#view-calendar").classList.toggle("touchline-live-match",live);
  document.querySelector("#calendar-title").textContent=live?"Match centre":activeTransferWindow()==="summer"&&atEnd?"Summer calendar":"Season calendar";
  if(!live)return;
  if(board.dataset.fixture!==match.fixture.date||!board.children.length){
    board.dataset.fixture=match.fixture.date;
    const top=tlElement("div","broadcast-topline"),status=tlElement("span","broadcast-live"),dot=tlElement("i");
    status.append(dot,tlElement("span","broadcast-run-label","LIVE"));
    const phase=tlElement("span","","");phase.id="broadcast-phase";
    const speed=tlElement("span","","");speed.id="broadcast-speed";top.append(status,phase,speed);
    const scoreboard=tlElement("div","broadcast-scoreboard");
    const team=(side,venue)=>{
      const el=tlElement("div","broadcast-team"),inner=tlElement("div","broadcast-team-inner");
      tlClubStyle(el,side.club,"--match-kit");el.style.setProperty("--match-team",el.style.getPropertyValue("--match-kit-base"));el.style.setProperty("--match-pattern",el.style.getPropertyValue("--match-kit-pattern")||"none");
      inner.append(tlCrest(side.club),tlElement("span","broadcast-team-name",side.club),tlElement("span","broadcast-venue",venue));el.append(inner);return el;
    };
    const score=tlElement("div","broadcast-score"),numbers=tlElement("div");
    const home=tlElement("b","","0"),away=tlElement("b","","0");home.id="broadcast-home-goals";away.id="broadcast-away-goals";
    numbers.append(home,tlElement("span","broadcast-dash",":"),away);
    const clock=tlElement("span","broadcast-clock","0′");clock.id="broadcast-clock";
    score.append(tlElement("span","broadcast-score-label","Score"),numbers,clock);
    scoreboard.append(team(match.sides[0],"Home"),score,team(match.sides[1],"Away"));
    const progress=tlElement("div","broadcast-progress"),track=tlElement("div","broadcast-progress-track"),labels=tlElement("div","broadcast-progress-labels");
    track.append(tlElement("i"),tlElement("span"));labels.append(tlElement("span","","0′"),tlElement("span","","HT"),tlElement("span","","90′"));
    progress.append(track,labels);board.replaceChildren(top,scoreboard,progress);
    document.querySelector("#fixture-fitness").open=true;
  }
  tlBroadcastRunState();
  document.querySelector("#broadcast-home-goals").textContent=match.sides[0].goals;
  document.querySelector("#broadcast-away-goals").textContent=match.sides[1].goals;
  document.querySelector("#broadcast-clock").textContent=matchClockMinute(match);
  document.querySelector("#broadcast-speed").textContent="Match speed · "+(matchSpeed.value==="fast"?"Fast":"Live");
  const phase=matchAtBreak(match)?matchClockStatus(match):match.extraTime?"Extra time":match.minute<=matchHalfEnd(match)?"First half":"Second half";
  document.querySelector("#broadcast-phase").textContent=phase.toUpperCase();
  board.style.setProperty("--match-progress",Math.min(100,match.minute/matchLength(match)*100)+"%");
  board.querySelector(".broadcast-progress-labels span:last-child").textContent=match.extraTime?"120′":"90′";
  board.querySelector(".broadcast-progress-labels span:nth-child(2)").textContent="HT";
  board.style.setProperty("--match-half",matchHalfEnd(match)/matchLength(match)*100+"%");
}
function tlBroadcastRunState(){
  const label=document.querySelector("#broadcast-board .broadcast-run-label");
  if(label)label.textContent=running?"LIVE":"PAUSED";
}
function tlCommentary(row,event){
  const labels={goal:"Goal",chance:"Chance",substitution:"Substitution",phase:"Match update",injury:"Injury",yellow:"Yellow card",red:"Red card",tactics:"Tactical change"};
  const icons={goal:"●",chance:"◎",substitution:"⇄",phase:"◷",injury:"+",yellow:"▮",red:"▮",tactics:"⌘"};
  const icon=tlElement("span","broadcast-event-icon",icons[event.kind]||"·");icon.setAttribute("aria-hidden","true");
  const text=tlElement("div"),time=tlElement("time","",event.clock);
  text.append(tlElement("span","broadcast-event-type",labels[event.kind]||"Match event"),tlElement("p","",event.text));
  row.replaceChildren(time,icon,text);
}
function tlFitnessMeter(row,value){
  const meter=tlElement("span","broadcast-energy-meter"),fill=tlElement("i");
  meter.setAttribute("aria-hidden","true");fill.style.setProperty("--energy",Math.round(value*100)+"%");meter.append(fill);row.insertBefore(meter,row.lastElementChild);
}
