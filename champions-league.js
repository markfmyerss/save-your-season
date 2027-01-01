// Champions League state lives inside the career opening, independently of domestic standings.
const championsDates = {
  2026: {playoff:["2027-02-16","2027-02-23"], round16:["2027-03-09","2027-03-16"], quarter:["2027-04-06","2027-04-13"], semi:["2027-04-27","2027-05-04"], final:["2027-06-05"]},
  2027: {playoff:["2028-02-15","2028-02-22"], round16:["2028-03-07","2028-03-14"], quarter:["2028-04-04","2028-04-11"], semi:["2028-04-25","2028-05-02"], final:["2028-06-03"]},
};
const europeanCompetitions = {
  champions:{label:"Champions League",short:"UCL",data:championsData,dates:championsDates,
    nextDates:["2027-09-14","2027-09-15","2027-09-16","2027-09-28","2027-09-29","2027-10-19","2027-10-20","2027-11-02","2027-11-03","2027-11-23","2027-11-24","2027-12-07","2027-12-08","2028-01-18","2028-01-19","2028-01-26"]},
  europa:{label:"Europa League",short:"UEL",data:europaData,dates:{
    2026:{playoff:["2027-02-18","2027-02-25"],round16:["2027-03-11","2027-03-18"],quarter:["2027-04-08","2027-04-15"],semi:["2027-04-29","2027-05-06"],final:["2027-05-26"]},
    2027:{playoff:["2028-02-17","2028-02-24"],round16:["2028-03-09","2028-03-16"],quarter:["2028-04-06","2028-04-13"],semi:["2028-04-27","2028-05-04"],final:["2028-05-24"]}},
    nextDates:["2027-09-22","2027-09-23","2027-10-14","2027-10-21","2027-11-03","2027-11-04","2027-11-25","2027-12-09","2028-01-20","2028-01-27"]},
  conference:{label:"Conference League",short:"UECL",data:conferenceData,dates:{
    2026:{playoff:["2027-02-18","2027-02-25"],round16:["2027-03-11","2027-03-18"],quarter:["2027-04-08","2027-04-15"],semi:["2027-04-29","2027-05-06"],final:["2027-06-02"]},
    2027:{playoff:["2028-02-17","2028-02-24"],round16:["2028-03-09","2028-03-16"],quarter:["2028-04-06","2028-04-13"],semi:["2028-04-27","2028-05-04"],final:["2028-05-31"]}},
    nextDates:["2027-10-14","2027-10-21","2027-11-04","2027-11-25","2027-12-09","2027-12-16"]},
};
const europeanKeys=Object.keys(europeanCompetitions);
function shiftEuropeanDate(date,weeks){const next=new Date(date+"T00:00:00Z");next.setUTCDate(next.getUTCDate()+weeks*7);return next.toISOString().slice(0,10);}
function projectedSeasonDate(date,years,season){
  if(season<=2029)return shiftEuropeanDate(date,52*years);
  const source=new Date(date+"T00:00:00Z"),next=new Date(source);
  next.setUTCFullYear(source.getUTCFullYear()+years);
  const delta=(source.getUTCDay()-next.getUTCDay()+10)%7-3;
  next.setUTCDate(next.getUTCDate()+delta);
  return next.toISOString().slice(0,10);
}
for(const config of Object.values(europeanCompetitions))for(let year=2028;year<=2039;year++)config.dates[year]=Object.fromEntries(Object.entries(config.dates[2027]).map(([stage,dates])=>[stage,dates.map(d=>projectedSeasonDate(d,year-2027,year))]));
const europeanClubData=Object.fromEntries(Object.entries(Object.assign({},...Object.values(europeanCompetitions).map(c=>c.data.clubs))).map(([club,data])=>[worldCanonicalClub(club),data]));
const europeanFixtures=opening=>europeanKeys.flatMap(key=>opening[key]?.fixtures??[]);
const europeanCompetitionOf=state=>state.competition??"champions";
const championsStageNames = {league:"League phase",playoff:"Knockout play-off",round16:"Round of 16",quarter:"Quarter-final",semi:"Semi-final",final:"Final"};
for (const [name, club] of Object.entries(Object.assign({},...Object.values(europeanCompetitions).map(c=>c.data.clubs),europeanClubData))) {
  clubBranding[name] ??= [club.code,club.color,club.accent];
  clubCrestUrls[name] ??= "https://a.espncdn.com/i/teamlogos/soccer/500/" + club.id + ".png";
}
function championsRow(date,home,away,id,stage="league",tie=null,leg=0,competition="champions") {
  return [date,home,away,competition,String(id),stage,tie,leg];
}
function newChampionsSeason(start,competition="champions") {
  const data=europeanCompetitions[competition].data;
  const state = {year:2026, competition, clubs:Object.keys(data.clubs).map(worldCanonicalClub), fixtures:[], matches:{}, ties:{}, winner:null};
  for (const [date,home,away,id,hg,ag] of [...data.fixtures,...data.real]) {
    const row = championsRow(date,worldCanonicalClub(home),worldCanonicalClub(away),id,"league",null,0,competition);
    state.fixtures.push(row);
    if (hg !== undefined && date <= start) {
      state.matches[id] = {homeGoals:hg,awayGoals:ag,real:true,events:(data.reports[id] ?? []).map(([team,scorer,assist])=>({
        team:worldCanonicalClub(team),scorer:scorer && {id:scorer[0],name:scorer[1]},assist:assist && {id:assist[0],name:assist[1]},
      }))};
    }
  }
  state.fixtures.sort((a,b)=>a[0].localeCompare(b[0]));
  // A December live start can already contain every league-phase result.
  // Seed the first knockout draw before the career calendar is balanced.
  if(p2ExternalEnabled&&state.fixtures.length&&state.fixtures.every(row=>state.matches[row[4]]))championsProgress(state);
  return state;
}
// Reuse the fixture template, not last year's club identities. The allocation
// is globally unique before any fixtures are generated.
function nextEuropeanSeasons(ranked) {
  const qualification=currentEuropeanQualification(ranked),nextYear=seasonYear+1,result={};
  for(const key of europeanKeys){
    const config=europeanCompetitions[key],previous=newChampionsSeason("1900-01-01",key);
    const entrants=qualification.fields[key],clubs=entrants.map(r=>r.club);
    const replacements=assignEuropeanTemplateSlots(previous,entrants,qualification.association);
    const sourceDates=[...new Set(previous.fixtures.map(r=>r[0]))].sort();
    if(sourceDates.length!==config.nextDates.length)throw Error("European season calendar mismatch: "+key);
    const dateMap=new Map(sourceDates.map((date,i)=>[date,projectedSeasonDate(config.nextDates[i],nextYear-2027,nextYear)]));
    result[key]={year:nextYear,competition:key,clubs,matches:{},ties:{},winner:null,
      qualification:entrants,qualificationCoverage:qualification.coverage,
      ...(key==="champions"?{performanceSpots:qualification.performance}:{}),
      fixtures:previous.fixtures.map(([date,home,away,,id])=>championsRow(dateMap.get(date),replacements.get(home),replacements.get(away),"next-"+id,"league",null,0,key))};
  }
  return result;
}
function nextChampionsSeason(ranked){return nextEuropeanSeasons(ranked).champions;}
function championsTable(state) {
  const table = new Map(state.clubs.map(club=>[club,{club,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0,awayGoals:0,awayWins:0,opponents:[]}]));
  for (const [,home,away,,id,stage] of state.fixtures) {
    const result = state.matches[id];
    if (!result || stage!=="league") continue;
    for (const [name,opponent,gf,ga,isAway] of [[home,away,result.homeGoals,result.awayGoals,false],[away,home,result.awayGoals,result.homeGoals,true]]) {
      const t=table.get(name); t.p++; t.gf+=gf; t.ga+=ga;t.opponents.push(opponent);
      if(isAway)t.awayGoals+=gf;
      if(gf>ga){t.w++;t.pts+=3;if(isAway)t.awayWins++;}else if(gf===ga){t.d++;t.pts++;}else t.l++;
    }
  }
  // UEFA sporting tiebreaks in order. Disciplinary/coefficient data is not simulated.
  const opponentTotal=(row,fn)=>row.opponents.reduce((total,club)=>total+fn(table.get(club)),0);
  const sumDiff=(a,b,fn)=>opponentTotal(b,fn)-opponentTotal(a,fn);
  return [...table.values()].sort((a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf
    ||b.awayGoals-a.awayGoals||b.w-a.w||b.awayWins-a.awayWins||sumDiff(a,b,t=>t.pts)
    ||sumDiff(a,b,t=>t.gf-t.ga)||sumDiff(a,b,t=>t.gf)||a.club.localeCompare(b.club));
}
function addChampionsRound(state,stage,pairs) {
  const competition=europeanCompetitionOf(state),dates=europeanCompetitions[competition].dates[state.year][stage];
  pairs.forEach(([a,b],i)=>{
    const tie=stage+"-"+i;
    state.ties[tie]={stage,clubs:[a,b],winner:null};
    // The higher seed hosts the second leg.
    state.fixtures.push(championsRow(dates[0],b,a,tie+"-1",stage,tie,1,competition));
    if(dates[1])state.fixtures.push(championsRow(dates[1],a,b,tie+"-2",stage,tie,2,competition));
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
  recordMatchFitness(match);
  recordCupDevelopment(match);
  const [,home,away,competition,id,stage,tie,leg]=row;
  const state=seasonOpening[competition];
  const result={homeGoals:match.sides[0].goals,awayGoals:match.sides[1].goals,...([home,away].includes(managedClub)?{incidents:match.incidents??[]}:{}),
    events:match.events.map(({team,scorer,assist,minute,clock})=>({team:worldCanonicalClub(team),scorer:scorer&&{id:scorer.id,name:scorer.name},assist:assist&&{id:assist.id,name:assist.name},minute,clock}))};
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
  return {score:result.homeGoals+"–"+result.awayGoals,outcome:margin>0?"Win":margin<0?"Loss":"Draw",real:result.real,incidents:result.incidents};
}
function renderChampions(previous=false,competition="champions") {
  const config=europeanCompetitions[competition];
  const state=previous?archiveForYear(previous)?.[competition]:seasonOpening[competition];
  document.querySelector("#champions-title").textContent="UEFA "+config.label;
  for(const tab of document.querySelectorAll("[data-european-competition]")){
    if(tab.dataset.europeanCompetition===competition)tab.setAttribute("aria-current","page");else tab.removeAttribute("aria-current");
    tab.href="#"+tab.dataset.europeanCompetition+(previous?"/"+previous:"");
  }
  const status=document.querySelector("#champions-status");
  const current=document.querySelector("#champions-current"),past=document.querySelector("#champions-previous"),nav=current.parentElement;
  const years=historyYears().filter(year=>archiveForYear(year)?.[competition]);past.hidden=!years.length;
  current.href="#"+competition;current.textContent=careerSeasonLabel(seasonYear);current.toggleAttribute("aria-current",!previous);if(!previous)current.setAttribute("aria-current","page");
  for(const other of nav.querySelectorAll("[data-extra-history]"))other.remove();
  years.forEach((year,i)=>{const link=i===0?past:document.createElement("a");link.className="button";link.href="#"+competition+"/"+year;link.textContent=careerSeasonLabel(year);if(previous===year)link.setAttribute("aria-current","page");else link.removeAttribute("aria-current");if(i>0){link.dataset.extraHistory="";nav.append(link);}});
  document.querySelector("#champions-content").hidden=!state;
  if(!state){status.textContent="This competition is available in new careers or from the next season rollover.";return;}
  status.textContent=(state.winner?"Champions: "+state.winner:state.clubs.includes(managedClub)?managedClub+" qualified":managedClub+" did not qualify")
    +" · "+Object.keys(state.matches).length+" results · "+(state.year===2026?"Real starting results; remaining matches simulated.":"Simulated European season.")+(state.qualification?.find(r=>r.club===managedClub)?" · "+state.qualification.find(r=>r.club===managedClub).reason:"")+(state.qualificationCoverage&&Object.values(state.qualificationCoverage).some(c=>!c.standings||c.cup===false||c.leagueCup===false)?" · Some previous-season cup/league records unavailable":"");
  renderEuropeanPerformance(previous||seasonYear);
  document.querySelector("#champions-table").replaceChildren(...championsTable(state).map((club,i)=>{
    const tr=document.createElement("tr");if(club.club===managedClub)tr.className="united";
    setCells(tr,[i+1]);tr.insertCell().append(labeledClub(club.club));setCells(tr,[club.p,club.w,club.d,club.l,club.gf,club.ga,club.gf-club.ga,club.pts,(Object.keys(state.matches).length>=state.fixtures.filter(r=>r[5]==="league").length?"":"Provisional · ")+(i<8?"Round of 16":i<24?"Play-off":"Eliminated")]);return tr;
  }));
  document.querySelector("#champions-matches").replaceChildren(...Object.entries(championsStageNames).filter(([stage])=>stage==="league"&&state.fixtures.some(r=>r[5]===stage)).map(([stage,title])=>{
    const details=document.createElement("details");details.open=stage===state.fixtures.at(-1)[5];
    const summary=document.createElement("summary");summary.textContent=title;details.append(summary);
    const list=document.createElement("ul");for(const [date,home,away,,id,s,tie] of state.fixtures.filter(r=>r[5]===stage)){
      const m=state.matches[id], li=document.createElement("li");
      li.textContent=date+" · "+home+(m?" "+m.homeGoals+"–"+m.awayGoals+" ":" v ")+away+(m?.real?" · Real":"")+(m?.penalties?" · "+m.penalties+" won on penalties":"");
      if(home===managedClub||away===managedClub)li.style.fontWeight="bold";list.append(li);
    }details.append(list);return details;
  }));
  renderBrandedKnockoutBracket(document.querySelector("#europe-knockout-bracket"),state,Object.keys(championsStageNames).filter(stage=>stage!=="league"),championsStageNames,competition);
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
