// Domestic knockout cup rules and career-local draws. Source scores are used only
// through the opening date; subsequent outcomes are simulated, never imported.
const cupConfigs={
  fa:{label:"FA Cup",short:"FA",first:"third-round",stages:["third-round","fourth-round","fifth-round","quarterfinals","semifinals","final"],
    dates:[["2027-01-09"],["2027-02-13"],["2027-03-06"],["2027-04-03"],["2027-04-24"],["2027-05-22"]]},
  carabao:{label:"Carabao Cup",short:"EFL",first:"quarterfinals",stages:["second-round","third-round","fourth-round","quarterfinals","semifinals","final"],
    dates:[["2026-08-25"],["2026-09-15"],["2026-10-27"],["2026-12-15"],["2027-01-12","2027-02-02"],["2027-03-21"]]},
  copa:{label:"Copa del Rey",short:"CDR",first:"round-of-32",stages:["first-round","second-round","round-of-32","round-of-16","quarterfinals","semifinals","final"],
    dates:[["2026-10-28"],["2026-12-02"],["2026-12-16"],["2027-01-06"],["2027-01-13"],["2027-02-10","2027-03-03"],["2027-04-24"]]},
};
const cupStageNames={"first-round":"First round","second-round":"Second round","third-round":"Third round","fourth-round":"Fourth round","fifth-round":"Fifth round","round-of-32":"Round of 32","round-of-16":"Round of 16",quarterfinals:"Quarter-finals",semifinals:"Semi-finals",final:"Final"};
const cupKeys=isLaLigaCareer?["copa"]:["fa","carabao"];
const domesticCupClubMap=new Map(),cupClubNamesById=new Map();
for(const [name,url] of Object.entries(clubCrestUrls)){
  const id=/\/(\d+)\.png$/.exec(url)?.[1];if(id)cupClubNamesById.set(id,name);
}
for(const data of Object.values(domesticCupData))for(const club of Object.values(data.clubs)){
  const name=cupClubNamesById.get(club.id)??club.name;
  cupClubNamesById.set(club.id,name);
  if(!domesticCupClubMap.has(name)||club.players?.length)domesticCupClubMap.set(name,{...club,name});
  clubBranding[name]??=[club.code,club.color,club.accent];
  clubCrestUrls[name]??="https://a.espncdn.com/i/teamlogos/soccer/500/"+club.id+".png";
}
const cupName=id=>cupClubNamesById.get(String(id))??String(id);
function cupRosterFor(club){
  const data=domesticCupClubMap.get(club),tier=data?.tier??4;
  const impact=({1:.92,2:.84,3:.76,4:.70,5:.65})[tier]??.65;
  return (data?.players??[]).map(([id,name,position,birthDate])=>({id:"espn-"+id,name,position,birthDate,impact:impact+(Number(id)%11-5)*.007,impactVersion:goalModelVersion}));
}
const isCupCompetition=key=>Object.hasOwn(cupConfigs,key);
const cupFixtures=opening=>Object.values(opening.cups??{}).flatMap(state=>state.fixtures);
const allCupState=(opening,key)=>opening.cups?.[key];
const cupDates=(key,stage,year)=>cupConfigs[key].dates[cupConfigs[key].stages.indexOf(stage)].map(date=>shiftEuropeanDate(date,52*(year-2026)));
function shuffledCupTeams(teams){
  const out=teams.slice();
  for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
  return out;
}
function cupSafeDate(date,home,away,ignore=null){
  if(home!==managedClub&&away!==managedClub)return date;
  let d=date;
  const rows=[...seasonOpening.fixtures,...europeanFixtures(seasonOpening),...cupFixtures(seasonOpening)];
  while(rows.some(row=>row!==ignore&&row[0]===d&&(row[1]===managedClub||row[2]===managedClub)))d=shiftEuropeanDate(d,1/7);
  return d;
}
function cupResultFromSource(row){
  if(!Number.isInteger(row.hg)||!Number.isInteger(row.ag))return null;
  return {homeGoals:row.hg,awayGoals:row.ag,winner:row.winner?cupName(row.winner):row.hg>row.ag?cupName(row.home):row.ag>row.hg?cupName(row.away):null,shootout:row.shootout,real:true,events:(row.events??[]).map(e=>({team:cupName(e.team),scorer:e.scorer&&{id:e.scorer[0],name:e.scorer[1]},assist:e.assist&&{id:e.assist[0],name:e.assist[1]},clock:e.clock||undefined}))};
}
function insertCupSourceRound(state,stage,source,cutoff){
  const pairLegs=new Map();
  for(const raw of source){
    const home=cupName(raw.home),away=cupName(raw.away),pair=[home,away].sort().join("|");
    const leg=(pairLegs.get(pair)??0)+1;pairLegs.set(pair,leg);
    const tie=stage+"-"+pair;
    const row=[raw.date,home,away,state.key,raw.id,stage,tie,leg];
    const result=raw.date<=cutoff?cupResultFromSource(raw):null;
    if(result)state.matches[row[4]]=result;
    else if(raw.date<=cutoff)row[0]=shiftEuropeanDate(cutoff,1/7);
    state.fixtures.push(row);
  }
}
function emptyCupState(key,year,clubs,cutoff=null){return {key,year,clubs:[...new Set(clubs)],fixtures:[],matches:{},winner:null,runnerUp:null,cutoff,byes:[]};}
function newLiveCup(key,start){
  const config=cupConfigs[key],source=domesticCupData[key].rounds[config.first];
  const state=emptyCupState(key,2026,source.flatMap(r=>[cupName(r.home),cupName(r.away)]),start);
  insertCupSourceRound(state,config.first,source,start);
  progressCup(state);
  return state;
}
function cupLowerPool(key,clubs){
  const keys=key==="copa"?["copa"]:key==="carabao"?["carabao"]:["fa","carabao"];
  return [...new Set(keys.flatMap(k=>domesticCupData[k].pool.map(cupName)))].filter(c=>!clubs.includes(c));
}
function addCupRound(state,stage,teams,domestic=state.domestic??[]){
  const dates=cupDates(state.key,stage,state.year);
  const all=shuffledCupTeams(teams);
  if(all.length%2!==0)throw Error("Odd cup draw: "+state.key+" "+stage);
  let pairs=[];
  // In Spain, lower-category clubs host higher-category opponents where possible.
  if(state.key==="copa"&&dates.length===1&&stage!=="final"){
    const higher=all.filter(c=>domestic.includes(c)),lower=all.filter(c=>!domestic.includes(c));
    while(higher.length&&lower.length)pairs.push([lower.pop(),higher.pop()]);
    const rest=[...higher,...lower];for(let i=0;i<rest.length;i+=2){const pair=rest.slice(i,i+2);if((domesticCupClubMap.get(pair[1])?.tier??1)>(domesticCupClubMap.get(pair[0])?.tier??1))pair.reverse();pairs.push(pair);}
  }else for(let i=0;i<all.length;i+=2)pairs.push(all.slice(i,i+2));
  for(const [i,[home,away]] of pairs.entries()){
    const tie=stage+"-"+i;
    dates.forEach((date,j)=>{
      const a=j?away:home,b=j?home:away;
      const after=state.cutoff&&date<=state.cutoff?shiftEuropeanDate(state.cutoff,1/7):date;
      state.fixtures.push([cupSafeDate(after,a,b),a,b,state.key,"cup-"+state.key+"-"+state.year+"-"+tie+"-"+(j+1),stage,tie,j+1]);
    });
  }
  state.fixtures.sort((a,b)=>a[0].localeCompare(b[0]));
}
function nextDomesticCups(year,clubs,europe,ranked){
  const out={};
  for(const key of cupKeys){
    const lower=shuffledCupTeams(cupLowerPool(key,clubs));
    if(key==="fa"){
      const teams=[...clubs,...lower.slice(0,64-clubs.length)];
      const state=emptyCupState(key,year,teams);state.domestic=clubs;addCupRound(state,"third-round",teams);out[key]=state;
    }else if(key==="carabao"){
      const qualified=new Set(Object.values(europe).flatMap(s=>s.clubs));
      const byes=clubs.filter(c=>qualified.has(c));
      const early=clubs.filter(c=>!byes.includes(c)),count=2*(32-byes.length)-early.length;
      const teams=[...early,...lower.slice(0,count)];
      const state=emptyCupState(key,year,[...teams,...byes]);state.domestic=clubs;state.byes=byes;addCupRound(state,"second-round",teams);out[key]=state;
    }else{
      const last=allCupState(seasonOpening,key);
      const seeds=[...new Set([last?.winner,last?.runnerUp,...ranked.map(r=>r.club)])].filter(c=>clubs.includes(c)).slice(0,4);
      const teams=[...clubs.filter(c=>!seeds.includes(c)),...lower.slice(0,96)];
      const state=emptyCupState(key,year,[...teams,...seeds]);state.domestic=clubs;state.byes=seeds;addCupRound(state,"first-round",teams);out[key]=state;
    }
  }
  return out;
}
function cupTieWinner(state,rows){
  if(rows.length===1)return state.matches[rows[0][4]]?.winner;
  const last=rows.at(-1),result=state.matches[last[4]];
  if(!result)return null;
  if(result.aggregateWinner)return result.aggregateWinner;
  const totals={};
  for(const r of rows){const m=state.matches[r[4]];if(!m)return null;totals[r[1]]=(totals[r[1]]??0)+m.homeGoals;totals[r[2]]=(totals[r[2]]??0)+m.awayGoals;}
  return totals[last[1]]===totals[last[2]]?result.winner:totals[last[1]]>totals[last[2]]?last[1]:last[2];
}
function progressCup(state){
  const config=cupConfigs[state.key];
  while(!state.winner){
    const stage=config.stages.filter(s=>state.fixtures.some(r=>r[5]===s)).at(-1);
    const rows=state.fixtures.filter(r=>r[5]===stage);
    if(!rows.length||rows.some(r=>!state.matches[r[4]]))return;
    const ties=new Map();for(const r of rows){if(!ties.has(r[6]))ties.set(r[6],[]);ties.get(r[6]).push(r);}
    let winners=[...ties.values()].map(r=>cupTieWinner(state,r));
    if(winners.some(c=>!c))return;
    if(stage==="final"){state.winner=winners[0];state.runnerUp=[rows[0][1],rows[0][2]].find(c=>c!==state.winner);return;}
    const next=config.stages[config.stages.indexOf(stage)+1];
    if((state.key==="carabao"&&next==="third-round")||(state.key==="copa"&&next==="round-of-32"))winners=[...winners,...state.byes];
    const source=state.cutoff?domesticCupData[state.key].rounds[next]:null;
    const sourceTeams=new Set(source?.flatMap(r=>[cupName(r.home),cupName(r.away)])??[]);
    const realDraw=rows.every(r=>state.matches[r[4]]?.real)&&sourceTeams.size===winners.length&&winners.every(c=>sourceTeams.has(c))&&source.length===winners.length/2*cupDates(state.key,next,state.year).length;
    if(realDraw)insertCupSourceRound(state,next,source,state.cutoff);
    else addCupRound(state,next,winners);
  }
}
function playCupExtraTime(match){
  for(let min=91;min<=120;min++){
    const [home,away]=match.sides;
    if(min===105){
      let changed=false;
      for(const [index,side] of match.sides.entries())if(Math.random()<.72&&side.subs.length<6)changed=makeMatchSubstitutions(side,105,1,side.goals-match.sides[1-index].goals,6).length>0||changed;
      if(changed){const plans=match.sides.map(side=>evaluateLineup(side.club,side.formation,side.onPitch,[]));[home.mean,away.mean]=matchExpectedMeans(home.club,away.club,plans,match.neutral);}
    }
    const goal=goalSideForMinute(home.mean,away.mean,90,Math.random(),Math.random());
    if(goal===null)continue;
    const side=match.sides[goal],event=goalEvent(side.club,side.onPitch,min,side.roles);
    event.clock=min+"′";side.goals++;match.events.push(event);
  }
}
function simulateCupShootout(){
  let home=0,away=0;
  for(let i=0;i<5;i++){
    home+=Number(Math.random()<.76);if(home-away>5-i||away-home>4-i)return [home,away];
    away+=Number(Math.random()<.76);if(Math.abs(home-away)>4-i)return [home,away];
  }
  while(home===away){home+=Number(Math.random()<.76);away+=Number(Math.random()<.76);}
  return [home,away];
}
function finishDomesticCupMatch(match,row){
  const [date,home,away,key,id,stage,tie,leg]=row,state=allCupState(seasonOpening,key);
  const tieRows=state.fixtures.filter(r=>r[6]===tie);
  let priorHome=0,priorAway=0;
  if(leg===2)for(const r of tieRows.filter(r=>r[4]!==id)){const m=state.matches[r[4]];if(m){priorHome+=r[1]===home?m.homeGoals:m.awayGoals;priorAway+=r[2]===away?m.awayGoals:m.homeGoals;}}
  const decisive=tieRows.length===1||leg===2;
  let shootout=null,extraTime=false,winner=null;
  if(decisive){
    const aggregate=()=>priorHome+match.sides[0].goals-(priorAway+match.sides[1].goals);
    if(aggregate()===0&&(key!=="carabao"||stage==="semifinals"||stage==="final")){playCupExtraTime(match);extraTime=true;}
    const margin=aggregate();
    if(margin===0){shootout=simulateCupShootout();winner=shootout[0]>shootout[1]?home:away;}
    else winner=margin>0?home:away;
  }
  const result={homeGoals:match.sides[0].goals,awayGoals:match.sides[1].goals,winner,aggregateWinner:leg===2?winner:undefined,shootout,extraTime,events:match.events.map(({team,scorer,assist,minute,clock})=>({team,scorer:scorer&&{id:scorer.id,name:scorer.name},assist:assist&&{id:assist.id,name:assist.name},minute,clock}))};
  state.matches[id]=result;progressCup(state);syncCompetitionCalendar();return result;
}
function cupMatchNote(row,result){
  if(result.shootout)return (result.winner??result.aggregateWinner)+" won on penalties ("+result.shootout.join("–")+")";
  if(result.aggregateWinner)return result.aggregateWinner+" advanced on aggregate";
  return result.extraTime?"After extra time":null;
}
function cupManagedResult(row,result){
  const margin=(result.homeGoals-result.awayGoals)*(row[1]===managedClub?1:-1);
  return {score:result.homeGoals+"–"+result.awayGoals,outcome:result.shootout&&result.winner?(result.winner===managedClub?"Win":"Loss"):margin>0?"Win":margin<0?"Loss":"Draw",real:result.real,events:result.events,cupNote:cupMatchNote(row,result)};
}
function renderDomesticCups(key=cupKeys[0],year=null){
  if(!cupKeys.includes(key))key=cupKeys[0];
  const source=year?archiveForYear(year):seasonOpening,state=source?.cups?.[key];
  document.querySelector("#cups-title").textContent=cupConfigs[key].label;
  const tabs=document.querySelector("#cup-tabs");tabs.replaceChildren(...cupKeys.map(k=>{const a=document.createElement("a");a.className="button";a.href="#cups/"+k+(year?"/"+year:"");a.textContent=cupConfigs[k].label;if(k===key)a.setAttribute("aria-current","page");return a;}));
  const history=document.querySelector("#cup-seasons");
  history.replaceChildren(...[seasonYear,...historyYears()].filter(y=>y===seasonYear||archiveForYear(y)?.cups?.[key]).map(y=>{const a=document.createElement("a");a.className="button";a.href="#cups/"+key+(y===seasonYear?"":"/"+y);a.textContent=careerSeasonLabel(y);if(y===(year??seasonYear))a.setAttribute("aria-current","page");return a;}));
  const status=document.querySelector("#cups-status"),content=document.querySelector("#cup-rounds");
  content.replaceChildren();document.querySelector("#cup-leaders").hidden=true;
  if(!state){status.textContent="This cup is available from your next season. Existing careers already past the starting round retain their completed matches.";return;}
  const managedRows=state.fixtures.filter(r=>r[1]===managedClub||r[2]===managedClub),last=managedRows.at(-1),lastResult=last&&state.matches[last[4]];
  const eliminated=lastResult?.winner&&lastResult.winner!==managedClub;
  status.textContent=state.winner?"Winner: "+state.winner:!state.clubs.includes(managedClub)?"Your club was eliminated before the career’s opening round.":eliminated?"Eliminated in the "+cupStageNames[last[5]].toLowerCase():managedClub+" · "+careerSeasonLabel(state.year);
  const leaders=document.querySelector("#cup-leaders");leaders.hidden=false;
  for(const [kind,field] of [["goals","scorer"],["assists","assist"]]){
    const counts=new Map();
    for(const result of Object.values(state.matches))for(const event of result.events??[]){const p=event[field];if(!p||!event.team)continue;const k=event.team+":"+valuationKey(p.name),entry=counts.get(k)??{name:p.name,team:event.team,count:0};entry.count++;counts.set(k,entry);}
    const tbody=document.querySelector("#cup-"+kind);tbody.replaceChildren(...[...counts.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name)).slice(0,10).map((p,i)=>{const tr=document.createElement("tr");setCells(tr,[i+1,p.name+" · "+p.team,p.count]);return tr;}));
  }
  const stages=cupConfigs[key].stages.filter(stage=>state.fixtures.some(row=>row[5]===stage));
  for(const stage of stages){
    const section=document.createElement("details");section.className="transfer-log";section.open=stage===stages.at(-1);
    const heading=document.createElement("summary");heading.textContent=cupStageNames[stage];section.append(heading);
    const list=document.createElement("ol");list.className="cup-result-list";
    for(const row of state.fixtures.filter(r=>r[5]===stage)){
      const [,home,away,,id]=row,result=state.matches[id],li=document.createElement("li");
      const match=document.createElement("div");match.className="cup-result-match";
      match.append(transferDealClub(home,"home"));const score=document.createElement("strong");score.textContent=result?result.homeGoals+"–"+result.awayGoals:"v";match.append(score,transferDealClub(away,"away"));
      const meta=document.createElement("small");meta.textContent=row[0]+(result?.real?" · Real":"")+(result&&cupMatchNote(row,result)?" · "+cupMatchNote(row,result):"");li.append(match,meta);list.append(li);
    }
    section.append(list);content.append(section);
  }
}
