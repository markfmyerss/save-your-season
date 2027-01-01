// Shared branded knockout bracket for domestic and European competitions.
// Connections are drawn only once a real/simulated draw establishes the next opponent.
const bracketObservers=new WeakMap();
function bracketRoundTies(state,stage){
  const groups=new Map();
  for(const row of state.fixtures.filter(r=>r[5]===stage)){
    const key=row[6]??row[4];if(!groups.has(key))groups.set(key,[]);groups.get(key).push(row);
  }
  return [...groups].map(([key,rows])=>{
    rows.sort((a,b)=>(a[7]??1)-(b[7]??1)||a[0].localeCompare(b[0]));
    const teams=[rows[0][1],rows[0][2]],scores=new Map(teams.map(t=>[t,0]));
    const played=rows.filter(row=>state.matches[row[4]]);
    for(const r of played){const m=state.matches[r[4]];scores.set(r[1],scores.get(r[1])+m.homeGoals);scores.set(r[2],scores.get(r[2])+m.awayGoals);}
    const complete=played.length===rows.length,last=state.matches[rows.at(-1)[4]];
    const winner=complete?(state.ties?.[key]?.winner??last?.aggregateWinner??last?.winner??last?.penalties??
      (scores.get(teams[0])>scores.get(teams[1])?teams[0]:scores.get(teams[1])>scores.get(teams[0])?teams[1]:null)):null;
    return {key,rows,teams,scores,played,complete,winner,last};
  });
}
function bracketExpectedTies(stage,key){
  if(isPromotionPlayoff(key))return ({eliminator:2,semifinals:2,final:1})[stage]??0;
  if(key==="copa")return ({"first-round":56,"second-round":28,"round-of-32":16,"round-of-16":8})[stage]??({quarterfinals:4,semifinals:2,final:1})[stage]??0;
  if(key==="fa")return ({"third-round":32,"fourth-round":16,"fifth-round":8,quarterfinals:4,semifinals:2,final:1})[stage]??0;
  if(key==="carabao")return ({"second-round":23,"third-round":16,"fourth-round":8,quarterfinals:4,semifinals:2,final:1})[stage]??0;
  if(key==="taca"||key==="knvb")return ({"round-of-64":32,"round-of-32":16,"round-of-16":8,quarterfinals:4,semifinals:2,final:1})[stage]??0;
  return ({playoff:8,round16:8,quarter:4,semi:2,final:1})[stage]??0;
}
function bracketDate(date){return format({day:"numeric",month:"short"}).format(new Date(date+"T00:00:00Z"));}
function bracketClubCode(club){return clubBranding[club]?.[0]??club.slice(0,3).toUpperCase();}
function makeBracketTie(tie,state,stage,index){
  const card=document.createElement("article");
  card.className="knockout-tie";card.dataset.tie=tie?.key??"pending-"+stage+"-"+index;
  if(tie?.teams.includes(managedClub))card.dataset.managed="true";
  if(tie?.winner)card.dataset.complete="true";
  const heading=document.createElement("div");heading.className="knockout-tie-heading";
  heading.textContent=tie?(tie.rows.length>1?"Aggregate · ":"")+tie.rows.map(r=>bracketDate(r[0])).join(" / "):"Draw pending";
  card.append(heading);
  for(const club of tie?.teams??[null,null]){
    const row=document.createElement("div");row.className="knockout-team";
    if(club){
      row.dataset.club=club;
      if(tie.winner===club)row.dataset.winner="true";
      const brand=transferDealClub(club,"home");
      const score=document.createElement("strong");score.className="knockout-team-score";
      score.textContent=tie.played.length?String(tie.scores.get(club)):"–";
      score.setAttribute("aria-label",tie.played.length?(tie.rows.length>1?"Aggregate ":"")+"score "+score.textContent:"Not played");
      if(tie.winner===club){const check=document.createElement("span");check.className="knockout-winner-mark";check.textContent="✓";check.setAttribute("aria-label","Advanced");brand.append(check);}
      row.append(brand,score);
    }else{
      const placeholder=document.createElement("span");placeholder.className="knockout-placeholder";placeholder.textContent="To be decided";
      const score=document.createElement("strong");score.className="knockout-team-score";score.textContent="–";row.append(placeholder,score);
    }
    card.append(row);
  }
  if(tie){
    const footer=document.createElement("div");footer.className="knockout-tie-footer";
    if(tie.rows.length>1){
      for(const [i,row] of tie.rows.entries()){
        const result=state.matches[row[4]],leg=document.createElement("span");
        leg.textContent="L"+(row[7]??i+1)+" · "+bracketClubCode(row[1])+" "+(result?result.homeGoals+"–"+result.awayGoals:"v")+" "+bracketClubCode(row[2]);
        footer.append(leg);
      }
    }
    const note=tie.last?.higherSeed?"Higher league finisher advances":tie.last?.shootout?"Pens "+tie.last.shootout.join("–")+" · "+(tie.winner??""):tie.last?.penalties?tie.last.penalties+" won on penalties":tie.last?.extraTime?"After extra time":tie.complete&&tie.winner?(stage==="final"?"Winner":"Advanced"):tie.played.length?"First leg complete":null;
    if(note){const text=document.createElement("span");text.className="knockout-tie-note";text.textContent=note;footer.append(text);}
    if(tie.played.length&&tie.played.every(r=>state.matches[r[4]]?.real)){const real=document.createElement("span");real.textContent="Real result";footer.append(real);}
    if(footer.children.length)card.append(footer);
  }
  return card;
}
function renderBrandedKnockoutBracket(container,state,stages,labels,key){
  bracketObservers.get(container)?.disconnect();
  container.replaceChildren();
  if(!state)return;
  const rounds=stages.map(stage=>({stage,ties:bracketRoundTies(state,stage)}));
  // Order prior ties by the subsequently drawn opponent whenever known.
  // This keeps connections readable without implying an undrawn future path.
  for(let i=rounds.length-2;i>=0;i--){
    const next=rounds[i+1].ties;
    if(!next.length)continue;
    const ordered=next.flatMap(t=>t.teams.map(c=>rounds[i].ties.find(previous=>previous.winner===c)).filter(Boolean));
    rounds[i].ties=[...new Set([...ordered,...rounds[i].ties])];
  }
  const heading=document.createElement("div");heading.className="knockout-bracket-heading";
  const title=document.createElement("h3");title.textContent="Knockout bracket";
  const hint=document.createElement("p");hint.className="source";hint.textContent="Scroll across rounds · connections appear as draws are confirmed";
  heading.append(title,hint);
  if(state.winner){
    const winner=document.createElement("div");winner.className="knockout-champion";
    const label=document.createElement("small");label.textContent="🏆 Champion";
    winner.append(label,transferDealClub(state.winner,"home"));heading.append(winner);
  }
  const nav=document.createElement("nav");nav.className="knockout-round-jumps";nav.setAttribute("aria-label","Jump to knockout round");
  const viewport=document.createElement("div");viewport.className="knockout-viewport";viewport.tabIndex=0;viewport.setAttribute("role","region");viewport.setAttribute("aria-label","Scrollable knockout bracket");
  const track=document.createElement("div");track.className="knockout-track";
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.classList.add("knockout-connectors");svg.setAttribute("aria-hidden","true");track.append(svg);
  for(const round of rounds){
    const column=document.createElement("section");column.className="knockout-round";column.dataset.stage=round.stage;
    const roundTitle=document.createElement("h4");roundTitle.textContent=labels[round.stage]??round.stage;
    const body=document.createElement("div");body.className="knockout-round-body";
    if(round.ties.length)body.append(...round.ties.map((tie,index)=>makeBracketTie(tie,state,round.stage,index)));
    else for(let i=0;i<bracketExpectedTies(round.stage,key);i++)body.append(makeBracketTie(null,state,round.stage,i));
    column.append(roundTitle,body);track.append(column);
    const jump=document.createElement("button");jump.type="button";jump.textContent=roundTitle.textContent;jump.dataset.stage=round.stage;jump.addEventListener("click",()=>jumpTo(round.stage,true));nav.append(jump);
  }
  viewport.append(track);container.append(heading,nav,viewport);
  function jumpTo(stage,smooth=false){
    const column=[...track.querySelectorAll(".knockout-round")].find(c=>c.dataset.stage===stage);if(!column)return;
    const tie=column.querySelector(".knockout-tie[data-managed]")??column.querySelector(".knockout-tie");
    const base=track.getBoundingClientRect(),rect=column.getBoundingClientRect(),target=tie?.getBoundingClientRect();
    viewport.scrollTo({left:Math.max(0,rect.left-base.left-10),top:Math.max(0,(target?.top??rect.top)-base.top-90),behavior:smooth?"smooth":"auto"});
    for(const button of nav.querySelectorAll("button"))button.setAttribute("aria-pressed",String(button.dataset.stage===stage));
  }
  function draw(){
    if(!track.clientWidth)return;
    const base=track.getBoundingClientRect();svg.setAttribute("width",track.scrollWidth);svg.setAttribute("height",track.scrollHeight);svg.replaceChildren();
    for(let i=0;i<rounds.length-1;i++){
      const current=track.querySelector('[data-stage="'+rounds[i].stage+'"].knockout-round'),next=track.querySelector('[data-stage="'+rounds[i+1].stage+'"].knockout-round');
      for(const tie of rounds[i].ties){
        if(!tie.winner)continue;
        const card=[...current.querySelectorAll(".knockout-tie")].find(c=>c.dataset.tie===tie.key);
        const target=[...next.querySelectorAll(".knockout-team")].find(c=>c.dataset.club===tie.winner);
        if(!card||!target)continue;
        const a=card.getBoundingClientRect(),b=target.getBoundingClientRect(),x1=a.right-base.left,y1=a.top+a.height/2-base.top,x2=b.left-base.left,y2=b.top+b.height/2-base.top,mid=(x1+x2)/2;
        const path=document.createElementNS("http://www.w3.org/2000/svg","path");path.setAttribute("d","M "+x1+" "+y1+" H "+mid+" V "+y2+" H "+x2);svg.append(path);
      }
    }
  }
  const observer=new ResizeObserver(draw);observer.observe(track);bracketObservers.set(container,observer);
  requestAnimationFrame(()=>{draw();const latest=rounds.filter(r=>r.ties.length).at(-1)??rounds[0];if(latest)jumpTo(latest.stage);});
}
