// Read-only projection of authoritative current and archived league state.
// Never create historic fixtures, tables or player statistics at browse time.
const worldPageSize=24;
let worldBrowseState={league:null,year:null,record:null,page:0,club:"",status:"played",mlsView:""};
// MLS has its own record, only in careers that track it (world version 7).
const worldBrowseLeagues=()=>careerWorld.mls?[...careerWorldLeagues,mlsId]:careerWorldLeagues;
const worldBrowseName=id=>id===mlsId?mlsName:worldLeagueDefinition(id).name;
const worldBrowseSeason=(id,year)=>id===mlsId?mlsSeasonLabel(year):careerSeasonLabel(year);
const worldPath=(id,year)=>"#table/background/"+id+"/"+year;
function worldDecode(value){try{return value?decodeURIComponent(value):null;}catch{return null;}}
function worldReturnPath(value){const m=/^#table\/background\/([a-z-]+)\/(\d{4})$/.exec(value??"");return m&&worldBrowseLeagues().includes(m[1])&&+m[2]>=2026&&+m[2]<=seasonYear?value:null;}
function worldBrowseYears(){return [...new Set([seasonYear,...historyYears(),...careerWorld.history.map(r=>r.ledger.year)])].sort((a,b)=>b-a);}
function worldDetailedScore(label){const m=/^(.*?) (\d+)–(\d+) (.+)$/.exec(label);return m?{home:m[1],away:m[4],score:[+m[2],+m[3]]}:null;}
function worldMlsBrowseRecord(year,includeFixtures){
  const mls=careerWorld.mls,rec=mls&&[...mls.history,mls.current].find(r=>r.year===year);
  if(!rec)return null;
  const table=mlsTable(rec);if(!includeFixtures)return {id:mlsId,year,table,mls:rec};
  const real=new Set(rec.real),bracket=mlsBracket(rec);
  const fixtures=rec.games.map((g,i)=>({date:worldLedgerDate(g.day),home:mlsClubs[g.home],away:mlsClubs[g.away],score:g.score,real:real.has(i)}));
  for(const round of bracket.rounds)for(const m of mlsRoundMatches(round))fixtures.push({date:m.date,home:m.home,away:m.away,score:m.result?mlsMatchScore(m.result):null,real:false,round:round.name,note:mlsResultNote(m.result)});
  return {id:mlsId,year,table,bracket,mls:rec,fixtures:fixtures.sort((a,b)=>a.date.localeCompare(b.date)||a.home.localeCompare(b.home)),detailed:false,archiveAvailable:true,deciders:[]};
}
const mlsMatchScore=r=>r.length>2?[r[0]+r[2],r[1]+r[3]]:r.slice(0,2);
const mlsResultNote=r=>!r||r.length<4?"":r.length===4?"after extra time":r[4]+"–"+r[5]+" on penalties";
function worldBrowseRecord(id,year,includeFixtures=true){
  if(id===mlsId)return worldMlsBrowseRecord(year,includeFixtures);
  const current=year===seasonYear,primary=current?careerLeagueId:managedArchiveLeague(year);
  if(id===primary&&(current||historyTable(year))){
    const archive=current?null:archiveForYear(year),table=current?rankedStandings():(historyTable(year)??[]).map(([club,played,wins,draws,losses,gf,ga,points])=>({club,played,wins,draws,losses,gf,ga,points}));
    if(!table.length)return null;
    if(!includeFixtures)return {id,year,table};
    const fixtures=[],done=new Set(),pair=(a,b)=>a+"\u0000"+b;
    for(const [date,home,away,hg,ag] of current?seasonRealResults:archive?.realResults??[]){
      done.add(pair(home,away));fixtures.push({date,home,away,score:[hg,ag],real:true,reportId:"real-"+clubBranding[home][0]+"-"+clubBranding[away][0]});
    }
    const games=current?[...reports].map(([key,r])=>[key,r.date,r.label]):archive?.matches??[];
    for(const [key,date,label] of games){const score=worldDetailedScore(label);if(!score)continue;done.add(pair(score.home,score.away));fixtures.push({date,...score,reportId:key});}
    if(current)for(const [date,home,away] of seasonFixtures)if(!done.has(pair(home,away)))fixtures.push({date,home,away,score:null});
    return {id,year,table,fixtures:fixtures.sort((a,b)=>a.date.localeCompare(b.date)||a.home.localeCompare(b.home)),detailed:true,archiveAvailable:current||Boolean(archive),deciders:current?seasonOpening.leagueDeciders:archive?.leagueDeciders??[]};
  }
  const rec=(current?careerWorld.current:careerWorld.history).find(r=>r.ledger.leagueId===id&&r.ledger.year===year);
  if(!rec)return null;
  if(!includeFixtures)return {id,year,table:worldRank(rec.ledger,rec.deciders)};
  const real=new Set(rec.real);
  return {id,year,table:worldRank(rec.ledger,rec.deciders),fixtures:worldLedgerFixtures(rec.ledger).map(f=>({...f,real:real.has(f.index)})),detailed:false,archiveAvailable:true,deciders:rec.deciders??[]};
}
function worldBrowseLink(label,href){const a=document.createElement("a");a.className="button";a.textContent=label;a.href=href;return a;}
function worldClubLink(club,origin,forStandings=false){const label=forStandings?standingsClubLabel(club):labeledClub(club);if(club!==managedClub&&!marketCpuRoster(club).length)return label;const a=document.createElement("a");a.className="club-squad-link";a.href=club===managedClub?"#squad":otherSquadRoute(club)+"/"+encodeURIComponent(origin);a.title="View current "+club+" squad";a.append(label);return a;}
function worldMovementFor(year){
  if(year===seasonYear)return atEnd?completedMovementPlan().changes:null;
  const next=year===seasonYear-1?seasonOpening:archiveForYear(year+1);
  return next?.transition?.year===year?next.transition.changes:null;
}
function worldBrowseZone(id,table,i,movement){
 const club=table[i].club;
 const move=movement?.find(m=>m.club===club&&m.from===id);
 if(movement)return move?.reason==="automatic"?"auto":move?.reason==="playoff"?"playoff":move?"down":"";
 if(worldSecondTier(id)){
   if(worldReserveClub(club))return "";
   const eligible=table.slice(0,i+1).filter(r=>!worldReserveClub(r.club)).length;
   return eligible<=2?"auto":eligible<=(id==="championship"?8:6)?"playoff":"";
 }
 return worldPromotionPairs[id]&&i>=table.length-3?"down":"";
}
// Places for the leagues without simulated cups or qualifying rounds.
function worldEuropeanNote(id){
 const access=Object.hasOwn(pinnedEuropeanAccess,id)?pinnedEuropeanAccess[id]:null;if(!access)return "";
 if(Object.hasOwn(worldCupLeagueKeys,id))return " European places for the following season: "+access[0]+" in the Champions League, "+access[1]+" in the Europa League including the cup winner, and "+access[2]+" in the Conference League. Qualifying places are approximated from the table, and open places can add clubs.";
 const ordinal=n=>n+(n===1?"st":n===2?"nd":n===3?"rd":"th");let at=0;
 return " European places for the following season: "+access.map((n,i)=>{const from=at+1;at+=n;return (n>1?ordinal(from)+"–"+ordinal(at):ordinal(from))+" "+["Champions League","Europa League","Conference League"][i];}).join(", ")+". Cup and qualifying places are approximated from the table, and open places can add clubs.";
}
function navigateWorld(){
 const id=document.querySelector("#background-league-choice").value,year=Number(document.querySelector("#background-league-season").value);
 location.hash=worldPath(id,year);
}
function renderBackgroundLeague(requestedId=null,requestedYear=null){
 const choice=document.querySelector("#background-league-choice"),select=document.querySelector("#background-league-season"),years=worldBrowseYears();
 const leagues=worldBrowseLeagues(),id=leagues.includes(requestedId)?requestedId:leagues.includes(choice.value)?choice.value:careerLeagueId;
 const year=years.includes(Number(requestedYear))?Number(requestedYear):years.includes(Number(select.value))?Number(select.value):seasonYear;
 const origin=worldPath(id,year),changed=id!==worldBrowseState.league||year!==worldBrowseState.year;
 choice.replaceChildren(...leagues.map(l=>selectOption(l,worldBrowseName(l))));choice.value=id;
 select.replaceChildren(...years.map(y=>selectOption(String(y),worldBrowseSeason(id,y))));select.value=String(year);
 document.querySelector("#world-league-links").replaceChildren(...leagues.map(l=>{const a=worldBrowseLink(worldBrowseName(l),worldPath(l,year));if(l===id)a.setAttribute("aria-current","page");return a;}));
 const tableHeading=worldBrowseName(id)+" · "+worldBrowseSeason(id,year);
 document.querySelector("#background-league-title").textContent=tableHeading;
 document.querySelector("#background-table-heading").textContent=tableHeading;
 const record=worldBrowseRecord(id,year);
 worldBrowseState={...worldBrowseState,league:id,year,record,...(changed?{page:0,club:"",status:"played",mlsView:""}:{})};
 document.querySelector("#world-mls").hidden=document.querySelector("#world-mls-playoffs").hidden=!record?.mls;
 document.querySelector("#background-league-data").hidden=!record;
 document.querySelector("#world-coverage").textContent=record?record.detailed?(record.archiveAvailable?"Detailed league":"Table only"):"Scores only":"Not tracked";
 const note=document.querySelector("#background-league-note");
 note.textContent=!record?"No saved results for this league and season. Older careers may begin world tracking in a later season.":record.detailed?record.archiveAvailable?"Detailed match reports and available player statistics are recorded in this league. Club links show current squads.":"Only the saved final table is available; match records were not retained.": "Score-only simulation; individual match statistics are not recorded. Club links show current squads.";
 if(!record)return;
 if(record.mls){renderWorldMls(record,origin);renderWorldFixtureFilters(record,changed);return;}
 const {table,fixtures}=record,played=fixtures.filter(f=>f.score).length,expected=worldLeagueDefinition(id).fixtureCount,complete=table.every(r=>r.played===2*(table.length-1)),movement=worldMovementFor(year);
 if(record.deciders?.length)note.textContent+=" "+record.deciders.map(d=>d.kind+(d.order?": "+d.order.join(", "):" pending")).join(" · ");
 const summary=document.querySelector("#world-summary");
 summary.replaceChildren(...[[complete&&(year!==seasonYear||atEnd)?"Champion":"Leader",table.some(r=>r.played>0)?table[0]?.club??"—":"—"],["Matches played",Math.round(table.reduce((n,r)=>n+r.played,0)/2)+" / "+expected],["Clubs",String(table.length)]].map(([label,value])=>{const div=document.createElement("div"),small=document.createElement("small"),strong=document.createElement("strong");small.textContent=label;strong.textContent=value;div.append(small,strong);return div;}));
 const links=document.querySelector("#world-detail-links"),detail=[worldBrowseLink("Browse club squads","#squad/clubs//"+encodeURIComponent(origin))];
 if(record.detailed){const suffix=year===seasonYear?"":"/"+year;detail.push(worldBrowseLink("Detailed league table","#table"+suffix),worldBrowseLink("Stat leaders","#table/leaders"+suffix));}
 const cup=worldPlayoffKeys[id];if(cup)detail.push(worldBrowseLink("Promotion playoffs","#cups/"+cup+(year===seasonYear?"":"/"+year)));
 links.replaceChildren(...detail);links.hidden=!detail.length;
 const zones=document.querySelector("#world-zones");zones.textContent=movement?"Season movement is shown where it was recorded.":worldSecondTier(id)?"Green: automatic promotion places · Gold: playoff places (eligible clubs only). Lower boundary not tracked.":worldPromotionPairs[id]?"Red: relegation places to the playable second tier.":"Relegation below this league is not tracked."+worldEuropeanNote(id);
 document.querySelector("#background-standings").replaceChildren(...table.map((r,i)=>{
   const tr=document.createElement("tr");if(r.club===managedClub)tr.dataset.managed="true";
   tr.dataset.zone=worldBrowseZone(id,table,i,movement);setCells(tr,[i+1]);const cell=tr.insertCell();cell.append(worldClubLink(r.club,origin,true));setStandingStats(tr,r);return tr;
 }));
 const moves=(movement??[]).filter(m=>m.from===id||m.to===id);
 document.querySelector("#world-movement").hidden=!moves.length;
 document.querySelector("#world-movement-list").replaceChildren(...moves.map(m=>{const li=document.createElement("li");li.textContent=m.club+" · "+(worldLeagueDefinition(m.from)?.name??"Untracked third tier")+" → "+(worldLeagueDefinition(m.to)?.name??"Untracked third tier")+" · "+m.reason;return li;}));
 renderWorldFixtureFilters(record,changed);
}
function renderWorldFixtureFilters({table,fixtures},changed){
 const played=fixtures.some(f=>f.score);
 const clubChoice=document.querySelector("#world-fixture-club");
 if(!table.some(r=>r.club===worldBrowseState.club))worldBrowseState.club="";
 clubChoice.replaceChildren(selectOption("","All clubs"),...table.map(r=>r.club).sort((a,b)=>a.localeCompare(b)).map(c=>selectOption(c)));clubChoice.value=worldBrowseState.club;
 if(!played&&fixtures.some(f=>!f.score)&&changed)worldBrowseState.status="pending";
 document.querySelector("#world-fixture-status").value=worldBrowseState.status;
 renderWorldFixtures();
}
// Conference tables exist only in the Sprint Season; later seasons have one table
// and five divisions, whose places count divisional matches only.
function mlsViews(year){
 const groups=Object.keys(mlsGroups(year));
 return mlsIsSprint(year)?[...groups.map(g=>[g,g+" Conference"]),["all","All clubs (Supporters’ Shield)"]]:[["all","League table"],...groups.map(g=>[g,g+" Division"])];
}
function mlsPhase(record,bracket){
 if(bracket.champion)return "Complete";
 if(mlsRegularComplete(record))return bracket.rounds.at(-1).name;
 const first=Math.min(...record.games.map(g=>g.day));
 return record.games.some(g=>g.score)?"Regular season":"Starts "+new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"long",timeZone:"UTC"}).format(new Date(worldLedgerDate(first)));
}
function renderWorldMls({mls,table,bracket,fixtures,year},origin){
 const views=mlsViews(year),view=views.some(v=>v[0]===worldBrowseState.mlsView)?worldBrowseState.mlsView:views[0][0],sprint=mlsIsSprint(year),started=mls.games.some(g=>g.score);
 const select=document.querySelector("#world-mls-view");select.replaceChildren(...views.map(([value,label])=>selectOption(value,label)));select.value=view;
 document.querySelector("#background-league-note").textContent="Score-only simulation; individual match statistics are not recorded. "+(sprint?"A one-off 14-match season inside the two conferences, using the real fixtures.":"One table and five divisions. Fixtures follow MLS’s announced format; dates are approximate.")+" The Concacaf Champions Cup, Leagues Cup, US Open Cup and Canadian Championship are not simulated.";
 document.querySelector("#background-table-heading").textContent=views.find(v=>v[0]===view)[1]+" · "+mlsSeasonLabel(year);
 document.querySelector("#world-summary").replaceChildren(...[["Stage",mlsPhase(mls,bracket)],["Matches played",fixtures.filter(f=>f.score).length+" / "+(mls.games.length+(sprint?15:27))],bracket.champion?["MLS Cup",bracket.champion]:["Overall leader",started?table[0].club:"—"]].map(([label,value])=>{const div=document.createElement("div"),small=document.createElement("small"),strong=document.createElement("strong");small.textContent=label;strong.textContent=value;div.append(small,strong);return div;}));
 const links=document.querySelector("#world-detail-links");links.replaceChildren(worldBrowseLink("Browse club squads","#squad/clubs//"+encodeURIComponent(origin)));links.hidden=false;
 document.querySelector("#world-movement").hidden=true;
 const rows=view==="all"?table:mlsGroupTable(mls,view),places=new Set(started?mlsQualifiers(mls,table).flat():[]);
 document.querySelector("#world-zones").textContent=sprint?"Green: playoff places (top eight in each conference). No relegation."
  :view==="all"?"Green: playoff places (five division winners and the next 11 clubs). No relegation."
  :"Divisional matches only. The winner reaches the playoffs; other places come from the league table.";
 document.querySelector("#background-standings").replaceChildren(...rows.map((r,i)=>{
  const tr=document.createElement("tr");tr.dataset.zone=started&&(sprint||view==="all"?places.has(r.club):i===0)?"auto":"";
  setCells(tr,[i+1]);tr.insertCell().append(worldClubLink(r.club,origin,true));setStandingStats(tr,r);return tr;
 }));
 const box=document.querySelector("#world-mls-rounds"),p=document.createElement("p");p.className="source";
 p.textContent=bracket.rounds.length?"The higher league finisher hosts"+(sprint?". ":" single matches and second legs. ")+"Level ties go to extra time, then penalties. MLS had not confirmed every playoff rule or date, so these are approximate."
  :"The bracket is set when the regular season ends.";
 box.replaceChildren(p,...bracket.rounds.slice().reverse().flatMap(round=>{
  const h=document.createElement("h5"),list=document.createElement("ol");h.textContent=round.name;list.className="world-fixtures";
  list.append(...mlsRoundMatches(round).map(m=>{
   const li=document.createElement("li"),date=document.createElement("small"),score=document.createElement("strong"),note=mlsResultNote(m.result);
   date.textContent=m.date+(round.ties[0].legs.length>1?" · leg "+(m.leg+1):"")+(note?" · "+note:"");score.textContent=m.result?mlsMatchScore(m.result).join("–"):"v";
   li.append(date,worldClubLink(m.home,origin),score,worldClubLink(m.away,origin));return li;
  }));
  return [h,list];
 }));
}
function renderWorldFixtures(){
 const {record,club,status,league,year}=worldBrowseState;if(!record)return;
 const origin=worldPath(league,year);
 const rows=record.fixtures.filter(f=>(!club||f.home===club||f.away===club)&&(status==="all"||(status==="played"?Boolean(f.score):!f.score)));
 if(status==="played")rows.reverse();
 const pages=Math.max(1,Math.ceil(rows.length/worldPageSize));worldBrowseState.page=Math.max(0,Math.min(pages-1,worldBrowseState.page));
 const {page}=worldBrowseState;
 document.querySelector("#world-fixture-count").textContent=rows.length+" matches";
 document.querySelector("#world-fixture-page").textContent=rows.length?"Page "+(page+1)+" of "+pages:"No matches";
 document.querySelector("#world-fixture-prev").disabled=page===0;document.querySelector("#world-fixture-next").disabled=page===pages-1;
 const nodes=rows.slice(page*worldPageSize,(page+1)*worldPageSize).map(f=>{
   const li=document.createElement("li"),date=document.createElement("small"),score=document.createElement(f.reportId?"a":"strong");
   date.textContent=f.date+(f.real?" · real":f.score?" · simulated":" · scheduled")+(f.round?" · "+f.round:"")+(f.note?" · "+f.note:"");
   li.append(date,worldClubLink(f.home,origin));score.textContent=f.score?f.score.join("–"):"v";
   if(f.reportId){score.href="#report/"+f.reportId+"/"+year+"/"+encodeURIComponent(origin);score.title="Open match report";}
   li.append(score,worldClubLink(f.away,origin));return li;
 });
 if(!nodes.length){const li=document.createElement("li");li.className="source";li.textContent=record.archiveAvailable?"No matches for these filters.":"Match records were not retained for this season.";nodes.push(li);}
 document.querySelector("#world-fixture-list").replaceChildren(...nodes);
}
function worldClubHistory(club){
 return worldBrowseYears().flatMap(year=>{
  for(const id of careerWorldLeagues){
    const current=year===seasonYear,primary=current?careerLeagueId:managedArchiveLeague(year);
    const members=id===primary&&(current||historyTable(year))?(current?seasonTable:historyTable(year)).map(t=>t[0]):(current?careerWorld.current:careerWorld.history).find(r=>r.ledger.leagueId===id&&r.ledger.year===year)?.ledger.clubs;
    if(!members?.includes(club))continue;
    const record=worldBrowseRecord(id,year,false),i=record?.table.findIndex(r=>r.club===club)??-1;if(i>=0)return [{year,id,rank:i+1,points:record.table[i].points,current:year===seasonYear}];}
  if(careerWorld.mls&&mlsClubIndex.has(club)){
    const table=worldBrowseRecord(mlsId,year,false)?.table,i=table?.findIndex(r=>r.club===club)??-1;if(i>=0)return [{year,id:mlsId,rank:i+1,points:table[i].points,current:year===seasonYear}];
  }
  return [];
 });
}
document.querySelector("#world-mls-view").addEventListener("change",e=>{worldBrowseState.mlsView=e.target.value;if(worldBrowseState.record?.mls)renderWorldMls(worldBrowseState.record,worldPath(mlsId,worldBrowseState.year));});
document.querySelector("#world-fixture-club").addEventListener("change",e=>{worldBrowseState.club=e.target.value;worldBrowseState.page=0;renderWorldFixtures();});
document.querySelector("#world-fixture-status").addEventListener("change",e=>{worldBrowseState.status=e.target.value;worldBrowseState.page=0;renderWorldFixtures();});
document.querySelector("#world-fixture-prev").addEventListener("click",()=>{worldBrowseState.page--;renderWorldFixtures();});
document.querySelector("#world-fixture-next").addEventListener("click",()=>{worldBrowseState.page++;renderWorldFixtures();});
