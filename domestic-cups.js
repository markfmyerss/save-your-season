// Domestic knockout cup rules and career-local draws. Source scores are used only
// through the opening date; subsequent outcomes are simulated, never imported.
// Phase C1 careers also play these two, each round over one match. The semi-finals
// of the Taça are on neutral ground. Round dates for later seasons are modeled.
const pinnedCupConfigs={
  taca:{label:"Taça de Portugal",short:"TP",first:"round-of-16",stages:["round-of-64","round-of-32","round-of-16","quarterfinals","semifinals","final"],
    dates:[["2026-10-17"],["2026-11-21"],["2026-12-16"],["2027-02-03"],["2027-05-22"],["2027-05-30"]],
    // Real 2026/27 draw: each quarter-final pair, then each semi-final pair, in order.
    drawn:["Sporting CP","Felgueiras 1932","Marítimo","Gil Vicente","Braga","FC Porto","Mafra","Benfica","SC Farense","Académica de Coimbra"]},
  knvb:{label:"KNVB Cup",short:"KNVB",first:"round-of-16",stages:["round-of-64","round-of-32","round-of-16","quarterfinals","semifinals","final"],
    dates:[["2026-10-28"],["2026-12-02"],["2027-01-13"],["2027-02-03"],["2027-03-03"],["2027-04-18"]]},
};
const careerPlaysPinnedCups=careerManagesPinned;
if(careerPlaysPinnedCups)Object.assign(domesticCupData,pinnedCupData);
const cupConfigs={
  ...(careerPlaysPinnedCups?pinnedCupConfigs:{}),
  "promotion-eng":{label:"Championship promotion playoffs",short:"PO",stages:worldPlayoffStages("promotion-eng"),dates:[],first:"eliminator"},
  "promotion-esp":{label:"Segunda promotion playoffs",short:"PO",stages:worldPlayoffStages("promotion-esp"),dates:[],first:"semifinals"},
  fa:{label:"FA Cup",short:"FA",first:"third-round",stages:["third-round","fourth-round","fifth-round","quarterfinals","semifinals","final"],
    dates:[["2027-01-09"],["2027-02-13"],["2027-03-06"],["2027-04-03"],["2027-04-24"],["2027-05-22"]]},
  carabao:{label:"Carabao Cup",short:"EFL",first:"quarterfinals",stages:["second-round","third-round","fourth-round","quarterfinals","semifinals","final"],
    dates:[["2026-08-25"],["2026-09-15"],["2026-10-27"],["2026-12-15"],["2027-01-12","2027-02-02"],["2027-03-21"]]},
  copa:{label:"Copa del Rey",short:"CDR",first:"round-of-32",stages:["first-round","second-round","round-of-32","round-of-16","quarterfinals","semifinals","final"],
    dates:[["2026-10-28"],["2026-12-02"],["2026-12-16"],["2027-01-06"],["2027-01-13"],["2027-02-10","2027-03-03"],["2027-04-24"]]},
  dfb:{label:"DFB-Pokal",short:"DFB",first:"quarterfinals",stages:["round-of-64","round-of-32","round-of-16","quarterfinals","semifinals","final"],
    dates:[["2026-08-22"],["2026-10-27"],["2026-12-01"],["2027-02-02"],["2027-04-20"],["2027-05-29"]]},
  coppa:{label:"Coppa Italia",short:"CI",first:"round-of-16",stages:["preliminary","first-round","second-round","round-of-16","quarterfinals","semifinals","final"],
    dates:[["2026-08-09"],["2026-08-16"],["2026-09-02"],["2026-12-02"],["2027-02-03"],["2027-03-03","2027-04-21"],["2027-05-19"]]},
  cdf:{label:"Coupe de France",short:"CDF",first:"round-of-64",stages:["round-of-64","round-of-32","round-of-16","quarterfinals","semifinals","final"],
    dates:[["2026-12-18"],["2027-01-09"],["2027-02-03"],["2027-03-03"],["2027-04-21"],["2027-05-15"]]},
};
const cupStageNames={eliminator:"Eliminators",preliminary:"Preliminary round","round-of-64":"Round of 64","first-round":"First round","second-round":"Second round","third-round":"Third round","fourth-round":"Fourth round","fifth-round":"Fifth round","round-of-32":"Round of 32","round-of-16":"Round of 16",quarterfinals:"Quarter-finals",semifinals:"Semi-finals",final:"Final"};
const worldCupLeagueKeys={"premier-league":["fa","carabao"],"la-liga":["copa"],bundesliga:["dfb"],"serie-a":["coppa"],"ligue-1":["cdf"],...(careerPlaysPinnedCups?Object.fromEntries(Object.entries(worldPinnedCups).map(([id,key])=>[id,[key]])):{})};
const cupKeys=worldCupLeagueKeys[worldTopFlight(careerLeagueId)]??[];
const worldCupKeys=[...cupKeys,...Object.keys(cupConfigs).filter(k=>!cupKeys.includes(k)&&!isPromotionPlayoff(k))];
const cupLeague=key=>Object.keys(worldCupLeagueKeys).find(id=>worldCupLeagueKeys[id].includes(key));
const cupNeutralVenue=(key,stage)=>stage==="final"&&key!=="promotion-esp"||key==="taca"&&stage==="semifinals";
const domesticCupClubMap=new Map(),cupClubNamesById=new Map();
for(const [name,url] of Object.entries(clubCrestUrls)){
  if(worldReserveClub(name))continue; // A reserve shares its parent crest, not its cup identity.
  const id=/\/(\d+)\.png$/.exec(url)?.[1];if(id)cupClubNamesById.set(id,name);
}
for(const data of Object.values(domesticCupData))for(const club of Object.values(data.clubs)){
  const name=worldCanonicalClub(cupClubNamesById.get(club.id)??club.name);
  cupClubNamesById.set(club.id,name);
  if(!domesticCupClubMap.has(name)||club.players?.length)domesticCupClubMap.set(name,{...club,name});
  clubBranding[name]??=[club.code,club.color,club.accent];
  if(/^\d+$/.test(club.id))clubCrestUrls[name]??="https://a.espncdn.com/i/teamlogos/soccer/500/"+club.id+".png";
}
const cupName=id=>worldCanonicalClub(cupClubNamesById.get(String(id))??String(id));
function cupRosterFor(club){
  if(p2HasPrimaryClub(club))return marketCpuRoster(club);
  if(p2ExternalEnabled)return p2ExternalMatchRoster(club,marketCpuRoster(club));
  const data=domesticCupClubMap.get(club),tier=data?.tier??4;
  const impact=({1:.92,2:.84,3:.76,4:.70,5:.65})[tier]??.65;
  if(data&&!data.players?.length){
    // Fallback only for a cup opponent outside available market rosters.
    // These fictional players never enter the transfer pool.
    const region=({dfb:"DE",coppa:"IT",cdf:"FR",fa:"GB",carabao:"GB",copa:"ES",taca:"PT",knvb:"NL"})[worldCupKeys.find(k=>domesticCupData[k].pool.some(id=>cupName(id)===club))]??"GB";
    const names=new Set(),positions=["GK","GK",...Array(7).fill("DEF"),...Array(6).fill("MID"),...Array(5).fill("FWD")];
    return positions.map((position,i)=>{const player=youthProspect("cup-only",club,2026,i,region,.25,position,names);names.add(player.name);return {id:"cup-only-"+club+"-"+i,name:player.name+" (sim)",position,primaryPosition:player.primaryPosition,birthDate:String(2026-22-i%11)+"-01-01",impact:impact-.035+i%9*.008,impactVersion:goalModelVersion,fictional:true};});
  }
  return p2FilterExternalRoster(club,(data?.players??[]).map(([id,name,position,birthDate])=>({id:"espn-"+id,name,position,birthDate,impact:impact+(Number(id)%11-5)*.007,impactVersion:goalModelVersion})));
}
const isCupCompetition=key=>Object.hasOwn(cupConfigs,key);
const cupFixtures=opening=>Object.values(opening.cups??{}).flatMap(state=>state.fixtures);
const allCupState=(opening,key)=>opening.cups?.[key];
const cupDates=(key,stage,year)=>cupConfigs[key].dates[cupConfigs[key].stages.indexOf(stage)].map(date=>projectedSeasonDate(date,year-2026,year));
function shuffledCupTeams(teams,random=Math.random){
  const out=teams.slice();
  for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
  return out;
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
    const tie=state.key==="coppa"?stage+"-"+source.indexOf(raw):stage+"-"+pair;
    const row=[raw.date,home,away,state.key,raw.id,stage,tie,leg];
    const result=raw.date<=cutoff?cupResultFromSource(raw):null;
    if(result)state.matches[row[4]]=result;
    else if(raw.date<=cutoff)row[0]=shiftEuropeanDate(cutoff,1/7);
    state.fixtures.push(row);
  }
}
function emptyCupState(key,year,clubs,cutoff=null){return {key,year,background:!cupKeys.includes(key),clubs:[...new Set(clubs)],fixtures:[],matches:{},winner:null,runnerUp:null,cutoff,byes:[]};}
function newLiveCup(key,start){
  const config=cupConfigs[key],source=domesticCupData[key].rounds[config.first];
  const state=emptyCupState(key,2026,source.flatMap(r=>[cupName(r.home),cupName(r.away)]),start);
  insertCupSourceRound(state,config.first,source,start);
  progressCup(state);
  return state;
}
function cupLowerPool(key,clubs){
  const keys=key==="fa"?["fa","carabao"]:[key];
  return [...new Set(keys.flatMap(k=>domesticCupData[k].pool.map(cupName)))].filter(c=>!clubs.includes(c));
}
function addCupRound(state,stage,teams,domestic=state.domestic??[]){
  const dates=cupDates(state.key,stage,state.year);
  const drawn=state.cutoff?cupConfigs[state.key].drawn:null,bracketed=drawn&&teams.every(c=>drawn.includes(c));
  const all=bracketed?teams.slice().sort((a,b)=>drawn.indexOf(a)-drawn.indexOf(b)):state.key==="coppa"?teams.slice():shuffledCupTeams(teams,state.background?worldRandom(state.key+state.year+stage):Math.random);
  if(all.length%2!==0)throw Error("Odd cup draw: "+state.key+" "+stage);
  let pairs=[];
  // In Spain, lower-category clubs host higher-category opponents where possible.
  if((["copa","dfb","cdf"].includes(state.key)||["taca","knvb"].includes(state.key)&&stage==="round-of-64")&&dates.length===1&&stage!=="final"){
    const higher=all.filter(c=>domestic.includes(c)),lower=all.filter(c=>!domestic.includes(c));
    while(higher.length&&lower.length)pairs.push([lower.pop(),higher.pop()]);
    const rest=[...higher,...lower];for(let i=0;i<rest.length;i+=2){const pair=rest.slice(i,i+2);if((domesticCupClubMap.get(pair[1])?.tier??1)>(domesticCupClubMap.get(pair[0])?.tier??1))pair.reverse();pairs.push(pair);}
  }else for(let i=0;i<all.length;i+=2)pairs.push(all.slice(i,i+2));
  for(const [i,[home,away]] of pairs.entries()){
    const tie=stage+"-"+i;
    dates.forEach((date,j)=>{
      const a=j?away:home,b=j?home:away;
      const after=state.cutoff&&date<=state.cutoff?shiftEuropeanDate(state.cutoff,1/7):date;
      state.fixtures.push([after,a,b,state.key,"cup-"+state.key+"-"+state.year+"-"+tie+"-"+(j+1),stage,tie,j+1]);
    });
  }
  state.fixtures.sort((a,b)=>a[0].localeCompare(b[0]));
}
function nextDomesticCups(year,clubs,europe,ranked,nextWorld=null){
  const out={},members=Object.fromEntries((nextWorld?.current??careerWorld.current).map(r=>[r.ledger.leagueId,r.ledger.clubs]));
  members[nextWorld?.primaryLeagueId??careerLeagueId]=clubs;
  for(const key of worldCupKeys){
    const id=cupLeague(key),teamsInLeague=members[id]??runtimeLeagueProviders[id].openingData().table.map(r=>r[0]);
    const lastRecord=careerWorld.current.find(r=>r.ledger.leagueId===id);
    const ranks=id===careerLeagueId?ranked:lastRecord?worldRank(lastRecord.ledger,lastRecord.deciders):teamsInLeague.map(club=>({club}));
    const lowerId=worldLeagueDefinition(id).secondTier;
    const tracked=(members[lowerId]??[]).filter(c=>!worldReserveClub(c)&&!teamsInLeague.includes(c));
    const lower=[...shuffledCupTeams(tracked,worldRandom(key+year+"tracked")), ...shuffledCupTeams(cupLowerPool(key,teamsInLeague).filter(c=>!tracked.includes(c)&&!worldReserveClub(c)),worldRandom(key+year+"pool"))];
    const domestic=teamsInLeague;
    const last=allCupState(seasonOpening,key);
    const seedsFor=n=>[...new Set([last?.winner,last?.runnerUp,...ranks.map(r=>r.club),...domestic])].filter(c=>domestic.includes(c)).slice(0,n);
    let teams,byes=[],first=cupConfigs[key].stages[0];
    if(key==="fa"||key==="dfb"||key==="cdf"||key==="taca"||key==="knvb"){
      teams=[...domestic,...lower.slice(0,64-domestic.length)];
    }else if(key==="carabao"){
      const qualified=new Set(Object.values(europe).flatMap(s=>s.clubs));
      byes=[...domestic,...tracked].filter(c=>qualified.has(c));
      const early=domestic.filter(c=>!byes.includes(c)),count=2*(32-byes.length)-early.length;
      teams=[...early,...lower.filter(c=>!byes.includes(c)).slice(0,count)];
    }else if(key==="copa"){
      byes=seedsFor(4);teams=[...domestic.filter(c=>!byes.includes(c)),...lower.slice(0,96)];
    }else{
      byes=seedsFor(8);
      // Four third-tier and four lowest (modeled) second-tier participants
      // enter a preliminary round. The fixed bracket is retained thereafter.
      const third=lower.filter(c=>domesticCupClubMap.get(c)?.tier===3).slice(0,4);
      const second=lower.filter(c=>!third.includes(c)).slice(0,20);
      teams=second.slice(-4).flatMap((c,i)=>[c,third[i]]);
      const state=emptyCupState(key,year,[...domestic,...second,...third]);
      state.domestic=domestic;state.byes=byes;state.earlyByes=[...domestic.filter(c=>!byes.includes(c)),...second.slice(0,-4)];
      addCupRound(state,first,teams);out[key]=state;continue;
    }
    const state=emptyCupState(key,year,[...teams,...byes]);state.domestic=domestic;state.byes=byes;
    addCupRound(state,first,teams);out[key]=state;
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
  if(isPromotionPlayoff(state.key)){progressPromotionPlayoff(state);return;}
  const config=cupConfigs[state.key];
  while(!state.winner){
    const stage=config.stages.filter(s=>state.fixtures.some(r=>r[5]===s)).at(-1);
    const rows=state.fixtures.filter(r=>r[5]===stage);
    if(!rows.length||rows.some(r=>!state.matches[r[4]]))return;
    const ties=new Map();for(const r of rows){if(!ties.has(r[6]))ties.set(r[6],[]);ties.get(r[6]).push(r);}
    let winners=[...ties.values()].sort((a,b)=>state.key==="coppa"?Number(a[0][6].split("-").at(-1))-Number(b[0][6].split("-").at(-1)):0).map(r=>cupTieWinner(state,r));
    if(winners.some(c=>!c))return;
    if(stage==="final"){state.winner=winners[0];state.runnerUp=[rows[0][1],rows[0][2]].find(c=>c!==state.winner);return;}
    const next=config.stages[config.stages.indexOf(stage)+1];
    if((state.key==="carabao"&&next==="third-round")||(state.key==="copa"&&next==="round-of-32"))winners=[...winners,...state.byes];
    if(state.key==="coppa"&&next==="first-round")winners=[...state.earlyByes,...winners];
    if(state.key==="coppa"&&next==="round-of-16")winners=state.byes.flatMap((c,i)=>[c,winners[i]]);
    const source=state.cutoff?domesticCupData[state.key].rounds[next]:null;
    const sourceTeams=new Set(source?.flatMap(r=>[cupName(r.home),cupName(r.away)])??[]);
    const realDraw=rows.every(r=>state.matches[r[4]]?.real)&&sourceTeams.size===winners.length&&winners.every(c=>sourceTeams.has(c))&&source.length===winners.length/2*cupDates(state.key,next,state.year).length;
    if(realDraw)insertCupSourceRound(state,next,source,state.cutoff);
    else addCupRound(state,next,winners);
  }
}
// Both managed and CPU fixtures use the normal clock for extra time. This
// helper only decides whether the competition's tie requires another period.
function domesticCupTieContext(match,row){
  const [,home,away,key,id,stage,tie,leg]=row,state=allCupState(seasonOpening,key);
  const tieRows=state.fixtures.filter(r=>r[6]===tie);
  let priorHome=0,priorAway=0;
  if(leg===2)for(const r of tieRows.filter(r=>r[4]!==id)){const m=state.matches[r[4]];if(m){priorHome+=r[1]===home?m.homeGoals:m.awayGoals;priorAway+=r[2]===away?m.awayGoals:m.homeGoals;}}
  return {decisive:tieRows.length===1||leg===2,
    margin:priorHome+match.sides[0].goals-priorAway-match.sides[1].goals,
    allowsExtraTime:cupAllowsExtraTime(key,stage)};
}

function cupAllowsExtraTime(key,stage){
  if(key==="cdf")return stage==="final";
  if(key==="carabao"||key==="coppa")return stage==="semifinals"||stage==="final";
  return true;
}
function beginCupExtraTime(match,row){
  if(!row||match.extraTime||match.minute<regulationMatchLength(match))return false;
  const tie=domesticCupTieContext(match,row);
  if(!tie.decisive||tie.margin!==0||!tie.allowsExtraTime)return false;
  match.extraTime=true;
  addMatchCommentary(match,"phase","End of regulation. Extra time begins.");
  return true;
}
function simulateCupShootout(random=Math.random){
  let home=0,away=0;
  for(let i=0;i<5;i++){
    home+=Number(random()<.76);if(home-away>5-i||away-home>4-i)return [home,away];
    away+=Number(random()<.76);if(Math.abs(home-away)>4-i)return [home,away];
  }
  while(home===away){home+=Number(random()<.76);away+=Number(random()<.76);}
  return [home,away];
}
function finishDomesticCupMatch(match,row){
  recordMatchFitness(match);
  recordCupDevelopment(match);
  const [date,home,away,key,id,stage,tie,leg]=row,state=allCupState(seasonOpening,key);
  const {decisive,margin}=domesticCupTieContext(match,row);
  let shootout=null,extraTime=Boolean(match.extraTime),winner=null;
  if(decisive){
    if(margin===0){if(key==="promotion-esp")winner=worldPlayoffBetterSeed(state,home,away);else{shootout=simulateCupShootout();winner=shootout[0]>shootout[1]?home:away;}}
    else winner=margin>0?home:away;
  }
  const result={homeGoals:match.sides[0].goals,awayGoals:match.sides[1].goals,...([home,away].includes(managedClub)?{incidents:match.incidents??[]}:{}),winner,aggregateWinner:leg===2?winner:undefined,shootout,extraTime,...(key==="promotion-esp"&&decisive&&margin===0?{higherSeed:true}:{}),events:match.events.map(({team,scorer,assist,minute,clock})=>({team,scorer:scorer&&{id:scorer.id,name:scorer.name},assist:assist&&{id:assist.id,name:assist.name},minute,clock}))};
  state.matches[id]=result;progressCup(state);syncCompetitionCalendar();return result;
}
function finishBackgroundCupMatch(row){
  const [,home,away,key,id,stage,tie,leg]=row,state=allCupState(seasonOpening,key);
  if(state.matches[id])return state.matches[id];
  const strength=c=>marketCpuRoster(c).length?worldClubStrength(c):({1:.94,2:.84,3:.76,4:.70,5:.65})[domesticCupClubMap.get(c)?.tier??4];
  const h=strength(home),a=strength(away),seed=state.year+"|"+key+"|"+id,random=worldRandom(seed+"|decider");
  let [hg,ag]=worldScore(key==="promotion-eng"&&stage==="final"?h*Math.pow(1.16/1.47,1/5.4):h,a,seed),shootout=null,extraTime=false,winner=null;
  const match={sides:[{goals:hg},{goals:ag}]};
  let context=domesticCupTieContext(match,row);
  if(context.decisive){
    if(!context.margin&&context.allowsExtraTime){
      extraTime=true;hg+=worldPoisson(.45*h/a,random);ag+=worldPoisson(.42*a/h,random);
      match.sides[0].goals=hg;match.sides[1].goals=ag;context=domesticCupTieContext(match,row);
    }
    if(!context.margin&&key!=="promotion-esp")shootout=simulateCupShootout(random);
    winner=context.margin?context.margin>0?home:away:key==="promotion-esp"?worldPlayoffBetterSeed(state,home,away):shootout[0]>shootout[1]?home:away;
  }
  const result={homeGoals:hg,awayGoals:ag,winner,aggregateWinner:leg===2?winner:undefined,shootout,extraTime,...(key==="promotion-esp"&&context.decisive&&context.margin===0?{higherSeed:true}:{}),scoreOnly:true};
  state.matches[id]=result;const count=state.fixtures.length;progressCup(state);if(count!==state.fixtures.length)syncCompetitionCalendar();return result;
}
function cupMatchNote(row,result){
  if(result.higherSeed)return result.winner+" advanced as the higher league finisher";
  if(result.shootout)return (result.winner??result.aggregateWinner)+" won on penalties ("+result.shootout.join("–")+")";
  if(result.aggregateWinner)return result.aggregateWinner+" advanced on aggregate";
  return result.extraTime?"After extra time":null;
}
function cupManagedResult(row,result){
  const margin=(result.homeGoals-result.awayGoals)*(row[1]===managedClub?1:-1);
  return {score:result.homeGoals+"–"+result.awayGoals,outcome:result.shootout&&result.winner?(result.winner===managedClub?"Win":"Loss"):margin>0?"Win":margin<0?"Loss":"Draw",real:result.real,events:result.events,incidents:result.incidents,cupNote:cupMatchNote(row,result)};
}
function renderDomesticCups(key=cupKeys[0],year=null){
  if(!cupKeys.length){
    document.querySelector("#cups-title").textContent="Domestic cups";
    document.querySelector("#cups-status").textContent="Domestic cups for this country are not yet simulated.";
    document.querySelector("#cup-tabs").replaceChildren();document.querySelector("#cup-seasons").replaceChildren();
    document.querySelector("#cup-rounds").replaceChildren();document.querySelector("#cup-leaders").hidden=true;return;
  }
  if(!worldCupKeys.includes(key)&&!isPromotionPlayoff(key))key=cupKeys[0];
  const source=year?archiveForYear(year):seasonOpening,state=source?.cups?.[key];
  document.querySelector("#cups-title").textContent=cupConfigs[key].label;
  const tabs=document.querySelector("#cup-tabs");tabs.replaceChildren(...[...worldCupKeys,...Object.values(worldPlayoffKeys)].map(k=>{const a=document.createElement("a");a.className="button";a.href="#cups/"+k+(year?"/"+year:"");a.textContent=cupConfigs[k].label;if(k===key)a.setAttribute("aria-current","page");return a;}));
  const history=document.querySelector("#cup-seasons");
  history.replaceChildren(...[seasonYear,...historyYears()].filter(y=>y===seasonYear||archiveForYear(y)?.cups?.[key]).map(y=>{const a=document.createElement("a");a.className="button";a.href="#cups/"+key+(y===seasonYear?"":"/"+y);a.textContent=careerSeasonLabel(y);if(y===(year??seasonYear))a.setAttribute("aria-current","page");return a;}));
  const status=document.querySelector("#cups-status"),content=document.querySelector("#cup-rounds");
  content.replaceChildren();document.querySelector("#cup-leaders").hidden=true;
  if(!state){status.textContent=isPromotionPlayoff(key)?"Playoffs are drawn after this division’s regular season is complete; not available for legacy seasons without completed tracking.":"This cup is available from your next season. Existing careers already past the starting round retain their completed matches.";return;}
  const managedRows=state.fixtures.filter(r=>r[1]===managedClub||r[2]===managedClub),last=managedRows.at(-1),lastResult=last&&state.matches[last[4]];
  const eliminated=lastResult?.winner&&lastResult.winner!==managedClub;
  status.textContent=state.winner?"Winner: "+state.winner:!state.clubs.includes(managedClub)?"Your club was eliminated before the career’s opening round.":eliminated?"Eliminated in the "+cupStageNames[last[5]].toLowerCase():managedClub+" · "+careerSeasonLabel(state.year);
  if(isPromotionPlayoff(key)&&state.winner)status.textContent="Promoted: "+state.winner+" · "+state.automatic.join(" and ")+" automatic";
  if(state.background&&!isPromotionPlayoff(key))status.textContent=(state.winner?"Winner: "+state.winner:careerSeasonLabel(state.year))+" · Scores only";
  if(state.year===2026&&key==="cdf")status.textContent+=" · Clermont/Red Star uses the published on-field result (appeal pending at snapshot).";
  const leaders=document.querySelector("#cup-leaders");leaders.hidden=Boolean(state.background);
  for(const [kind,field] of [["goals","scorer"],["assists","assist"]]){
    const counts=new Map();
    for(const result of Object.values(state.matches))for(const event of result.events??[]){const p=event[field];if(!p||!event.team)continue;const k=event.team+":"+valuationKey(p.name),entry=counts.get(k)??{name:p.name,team:event.team,count:0};entry.count++;counts.set(k,entry);}
    const tbody=document.querySelector("#cup-"+kind);tbody.replaceChildren(...[...counts.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name)).slice(0,10).map((p,i)=>{const tr=document.createElement("tr");setCells(tr,[i+1,p.name+" · "+p.team,p.count]);return tr;}));
  }
  const stages=cupConfigs[key].stages;
  const first=stages.findIndex(stage=>state.fixtures.some(row=>row[5]===stage));
  renderBrandedKnockoutBracket(content,state,stages.slice(Math.max(0,first)),cupStageNames,key);
}
