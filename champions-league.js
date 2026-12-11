// Champions League state lives inside the career opening, independently of domestic standings.
const championsDates = {
  2026: {playoff:["2027-02-16","2027-02-23"], round16:["2027-03-09","2027-03-16"], quarter:["2027-04-06","2027-04-13"], semi:["2027-04-27","2027-05-04"], final:["2027-06-05"]},
  2027: {playoff:["2028-02-15","2028-02-22"], round16:["2028-03-07","2028-03-14"], quarter:["2028-04-04","2028-04-11"], semi:["2028-04-25","2028-05-02"], final:["2028-06-03"]},
};
const championsStageNames = {league:"League phase",playoff:"Knockout play-off",round16:"Round of 16",quarter:"Quarter-final",semi:"Semi-final",final:"Final"};
for (const [name, club] of Object.entries(championsData.clubs)) {
  clubBranding[name] ??= [club.code,club.color,club.accent];
  clubCrestUrls[name] ??= "https://a.espncdn.com/i/teamlogos/soccer/500/" + club.id + ".png";
}
function championsRow(date,home,away,id,stage="league",tie=null,leg=0) {
  return [date,home,away,"champions",String(id),stage,tie,leg];
}
function newChampionsSeason(start) {
  const state = {year:2026, clubs:Object.keys(championsData.clubs), fixtures:[], matches:{}, ties:{}, winner:null};
  for (const [date,home,away,id,hg,ag] of [...championsData.fixtures,...championsData.real]) {
    const row = championsRow(date,home,away,id);
    state.fixtures.push(row);
    if (hg !== undefined && date <= start) {
      state.matches[id] = {homeGoals:hg,awayGoals:ag,real:true,events:(championsData.reports[id] ?? []).map(([team,scorer,assist])=>({
        team,scorer:scorer && {id:scorer[0],name:scorer[1]},assist:assist && {id:assist[0],name:assist[1]},
      }))};
    }
  }
  state.fixtures.sort((a,b)=>a[0].localeCompare(b[0]));
  return state;
}
function nextChampionsSeason(ranked) {
  const previous = newChampionsSeason("1900-01-01");
  const old = previous.clubs.filter(club=>careerRosters[club]);
  const qualifiers = ranked.slice(0,old.length).map(row=>row.club);
  const winner = seasonOpening.champions?.winner;
  if (winner && ranked.some(row=>row.club===winner) && !qualifiers.includes(winner)) qualifiers[qualifiers.length-1]=winner;
  const replacements = new Map(old.map((club,i)=>[club,qualifiers[i]]));
  const startDates = ["2028-01-18","2028-01-26"]; // January rounds follow six autumn rounds.
  const days = ["2027-09-14","2027-09-15","2027-09-16","2027-09-28","2027-09-29","2027-10-19","2027-10-20","2027-11-02","2027-11-03","2027-11-23","2027-11-24","2027-12-07","2027-12-08",...startDates,"2028-01-19"];
  // Preserve the original balanced fixture graph, mapping each actual match date to its new season date.
  const sourceDates = [...new Set(previous.fixtures.map(row=>row[0]))].sort();
  const targetDates = days.sort();
  const dateMap = new Map(sourceDates.map((date,i)=>[date,targetDates[i]]));
  return {year:2027,clubs:previous.clubs.map(club=>replacements.get(club)??club),matches:{},ties:{},winner:null,
    fixtures:previous.fixtures.map(([date,home,away,,id])=>championsRow(dateMap.get(date),replacements.get(home)??home,replacements.get(away)??away,"next-"+id))};
}
function championsTable(state) {
  const table = new Map(state.clubs.map(club=>[club,{club,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0}]));
  for (const [,home,away,,id,stage] of state.fixtures) {
    const result = state.matches[id];
    if (!result || stage!=="league") continue;
    for (const [name,gf,ga] of [[home,result.homeGoals,result.awayGoals],[away,result.awayGoals,result.homeGoals]]) {
      const t=table.get(name); t.p++; t.gf+=gf; t.ga+=ga;
      if(gf>ga){t.w++;t.pts+=3;}else if(gf===ga){t.d++;t.pts++;}else t.l++;
    }
  }
  return [...table.values()].sort((a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.club.localeCompare(b.club));
}
function championsSafeDate(date,home,away) {
  if (home!==managedClub && away!==managedClub) return date;
  let d=date;
  while (seasonFixtures.some(row=>row[0]===d&&isManagedFixture(row))) {
    const next=new Date(d+"T00:00:00Z");next.setUTCDate(next.getUTCDate()+1);d=next.toISOString().slice(0,10);
  }
  return d;
}
function addChampionsRound(state,stage,pairs) {
  const dates=championsDates[state.year][stage];
  pairs.forEach(([a,b],i)=>{
    const tie=stage+"-"+i;
    state.ties[tie]={stage,clubs:[a,b],winner:null};
    // The higher seed hosts the second leg.
    state.fixtures.push(championsRow(championsSafeDate(dates[0],b,a),b,a,tie+"-1",stage,tie,1));
    if(dates[1])state.fixtures.push(championsRow(championsSafeDate(dates[1],a,b),a,b,tie+"-2",stage,tie,2));
  });
  state.fixtures.sort((a,b)=>a[0].localeCompare(b[0]));
}
function championsProgress(state) {
  const stages=Object.keys(championsStageNames);
  const stage=stages.filter(s=>state.fixtures.some(row=>row[5]===s)).at(-1);
  const rows=state.fixtures.filter(row=>row[5]===stage);
  if (!rows.every(row=>state.matches[row[4]])) return;
  const ranked=championsTable(state).map(row=>row.club);
  const winners=Object.values(state.ties).filter(t=>t.stage===stage).map(t=>t.winner);
  if(stage==="league"){
    const pairs=[];
    for(let i=0;i<4;i++){
      const high=ranked.slice(8+i*2,10+i*2),low=ranked.slice(22-i*2,24-i*2);
      if(Math.random()<.5)low.reverse();
      pairs.push([high[0],low[0]],[high[1],low[1]]);
    }
    addChampionsRound(state,"playoff",pairs);
  }else if(stage==="playoff"){
    const pairs=[];
    for(let i=0;i<4;i++){
      const seed=ranked.slice(6-i*2,8-i*2),opp=winners.slice(i*2,i*2+2);
      if(Math.random()<.5)opp.reverse();
      pairs.push([seed[0],opp[0]],[seed[1],opp[1]]);
    }
    addChampionsRound(state,"round16",pairs);
  }else if(stage==="round16"){
    const bracket=[2,4,0,6,3,5,1,7].map(i=>winners[i]);
    addChampionsRound(state,"quarter",Array.from({length:4},(_,i)=>bracket.slice(i*2,i*2+2)));
  }else if(stage==="quarter")addChampionsRound(state,"semi",[winners.slice(0,2),winners.slice(2,4)]);
  else if(stage==="semi")addChampionsRound(state,"final",[winners]);
  else if(stage==="final")state.winner=winners[0];
}
function finishChampionsMatch(match,row) {
  const state=seasonOpening.champions;
  const [,home,away,,id,stage,tie,leg]=row;
  const result={homeGoals:match.sides[0].goals,awayGoals:match.sides[1].goals,
    events:match.events.map(({team,scorer,assist,minute,clock})=>({team,scorer:scorer&&{id:scorer.id,name:scorer.name},assist:assist&&{id:assist.id,name:assist.name},minute,clock}))};
  state.matches[id]=result;
  if (tie && (leg===2 || stage==="final")) {
    const t=state.ties[tie], totals=Object.fromEntries(t.clubs.map(club=>[club,0]));
    for(const r of state.fixtures.filter(r=>r[6]===tie)){
      const m=state.matches[r[4]];totals[r[1]]+=m.homeGoals;totals[r[2]]+=m.awayGoals;
    }
    if(totals[home]===totals[away]){
      t.winner=Math.random()<.5?home:away;
      result.penalties=t.winner;
    }else t.winner=totals[home]>totals[away]?home:away;
    t.aggregate=totals;
  }
  championsProgress(state);
  syncChampionsCalendar();
  return result;
}
function championsManagedResult(row,result) {
  const margin=(result.homeGoals-result.awayGoals)*(row[1]===managedClub?1:-1);
  return {score:result.homeGoals+"–"+result.awayGoals,outcome:margin>0?"Win":margin<0?"Loss":"Draw",real:result.real};
}
function renderChampions(previous=false) {
  const state=previous?previousSeasonArchive?.champions:seasonOpening.champions;
  const status=document.querySelector("#champions-status");
  document.querySelector("#champions-previous").hidden=!previousSeasonArchive?.champions;
  document.querySelector("#champions-current").textContent=seasonYear+"/"+String(seasonYear+1).slice(-2);
  document.querySelector("#champions-content").hidden=!state;
  if(!state){status.textContent="This saved career will add European competition at the next season rollover.";return;}
  status.textContent=(state.winner?"Champions: "+state.winner:state.clubs.includes(managedClub)?managedClub+" qualified":managedClub+" did not qualify")
    +" · "+Object.keys(state.matches).length+" results · "+(state.year===2026?"Real starting results; remaining matches simulated.":"Simulated European season.");
  document.querySelector("#champions-table").replaceChildren(...championsTable(state).map((club,i)=>{
    const tr=document.createElement("tr");if(club.club===managedClub)tr.className="united";
    setCells(tr,[i+1]);tr.insertCell().append(labeledClub(club.club));setCells(tr,[club.p,club.w,club.d,club.l,club.gf,club.ga,club.gf-club.ga,club.pts,i<8?"Round of 16":i<24?"Play-off":"Eliminated"]);return tr;
  }));
  document.querySelector("#champions-matches").replaceChildren(...Object.entries(championsStageNames).filter(([stage])=>state.fixtures.some(r=>r[5]===stage)).map(([stage,title])=>{
    const details=document.createElement("details");details.open=stage===state.fixtures.at(-1)[5];
    const summary=document.createElement("summary");summary.textContent=title;details.append(summary);
    const list=document.createElement("ul");for(const [date,home,away,,id,s,tie] of state.fixtures.filter(r=>r[5]===stage)){
      const m=state.matches[id], li=document.createElement("li");
      li.textContent=date+" · "+home+(m?" "+m.homeGoals+"–"+m.awayGoals+" ":" v ")+away+(m?.real?" · Real":"")+(m?.penalties?" · "+m.penalties+" won on penalties":"");
      if(home===managedClub||away===managedClub)li.style.fontWeight="bold";list.append(li);
    }details.append(list);return details;
  }));
  for(const [kind,field] of [["goals","scorer"],["assists","assist"]]){
    const counts=new Map();
    for(const result of Object.values(state.matches))for(const event of result.events??[]){
      const player=event[field];if(!player)continue;
      const key=event.team+":"+valuationKey(player.name);
      const entry=counts.get(key)??{name:player.name,team:event.team,count:0};entry.count++;counts.set(key,entry);
    }
    document.querySelector("#champions-"+kind).replaceChildren(...[...counts.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name)).slice(0,10).map((p,i)=>{
      const tr=document.createElement("tr");setCells(tr,[i+1,p.name+" · "+p.team,p.count]);return tr;
    }));
  }
}
