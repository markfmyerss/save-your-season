// UEFA single-season association coefficient (main phase only).
// Points are stored in eighths to represent every UEFA bonus exactly.
// Five modeled top flights can receive modeled EPS berths. Careers that pin Liga
// Portugal and the Eredivisie rank seven (Phase B3, owner approved 1 January 2027).
const epsAssociations={"premier-league":"England","la-liga":"Spain",bundesliga:"Germany","serie-a":"Italy","ligue-1":"France"};
const epsPinnedAssociations={"liga-portugal":"Portugal",eredivisie:"Netherlands"};
const careerPinsEurope=()=>careerWorldLeagues===worldExpandedLeagues;
const careerEpsAssociations=()=>careerPinsEurope()?{...epsAssociations,...epsPinnedAssociations}:epsAssociations;
const epsOpeningAwards=["premier-league","la-liga"];
const epsHistorical2025={"premier-league":28680,"la-liga":22093,bundesliga:21785,"serie-a":19000,"ligue-1":18321,"liga-portugal":20500,eredivisie:9979};
const epsStages={league:null,playoff:16,round16:16,quarter:8,semi:4,final:1};
function epsLeagueBonus(key,position){
  if(key==="champions")return Math.max(48,96-2*(position-1));
  if(key==="europa")return Math.max(0,48-2*(position-1));
  return position<=8?32-2*(position-1):position<=24?16-(position-9):0;
}
function epsValidScore(m){return m&&Number.isInteger(m.homeGoals)&&m.homeGoals>=0&&Number.isInteger(m.awayGoals)&&m.awayGoals>=0;}
function calculateEuropeanPerformance(opening,association,year,history=[],countries=epsAssociations){
  const rows=Object.keys(countries).map(id=>({id,clubs:0,units:0,coefficient:0}));
  const byId=Object.fromEntries(rows.map(r=>[r.id,r])),allClubs=new Set();
  const rowFor=club=>byId[association[worldCanonicalClub(club)]];
  let complete=true,covered=true,played=0;
  for(const key of ["champions","europa","conference"]){
    const state=opening?.[key];
    if(!state||!Array.isArray(state.clubs)||!Array.isArray(state.fixtures)||!state.matches){complete=covered=false;continue;}
    const clubs=new Set(state.clubs);
    if(clubs.size!==36||state.clubs.some(c=>allClubs.has(worldCanonicalClub(c))))complete=covered=false;
    for(const club of clubs){allClubs.add(worldCanonicalClub(club));const row=rowFor(club);if(row)row.clubs++;}
    const matchIds=new Set(),counts={},reached={round16:new Set(),quarter:new Set(),semi:new Set(),final:new Set()};
    let leaguePlayed=0,validLeague=true;
    for(const [,home,away,,id,stage] of state.fixtures){
      if(matchIds.has(id)||!Object.hasOwn(epsStages,stage)||!clubs.has(home)||!clubs.has(away)||home===away){complete=covered=false;validLeague=false;continue;}
      matchIds.add(id);counts[stage]=(counts[stage]??0)+1;
      if(reached[stage]){reached[stage].add(home);reached[stage].add(away);}
      const score=state.matches[id];
      if(!epsValidScore(score)){complete=false;if(score){covered=false;validLeague=false;}continue;}
      played++;if(stage==="league")leaguePlayed++;
      const h=rowFor(home),a=rowFor(away);
      if(h)h.units+=score.homeGoals>score.awayGoals?16:score.homeGoals===score.awayGoals?8:0;
      if(a)a.units+=score.awayGoals>score.homeGoals?16:score.homeGoals===score.awayGoals?8:0;
    }
    const expectedLeague=key==="conference"?108:144;
    if(counts.league!==expectedLeague){complete=covered=false;validLeague=false;}
    for(const [stage,count] of Object.entries(epsStages))if(stage!=="league"&&counts[stage]!==count)complete=false;
    if(!state.winner||!reached.final.has(state.winner))complete=false;
    // In-progress table bonuses are estimates, not awarded points. No
    // alphabetical bonus forecast before the first league-phase result.
    if(leaguePlayed&&validLeague)championsTable(state).forEach(({club},i)=>{const row=rowFor(club);if(row)row.units+=epsLeagueBonus(key,i+1);});
    const stageBonus=key==="champions"?12:key==="europa"?8:4;
    for(const set of Object.values(reached))for(const club of set){const row=rowFor(club);if(row)row.units+=stageBonus;}
  }
  if(rows.some(r=>!r.clubs))complete=covered=false;
  for(const row of rows)row.coefficient=row.clubs?Math.floor(row.units*1000/(row.clubs*8)):0;
  // UEFA breaks an equal truncated coefficient using preceding seasons,
  // newest first. The real 2025/26 baseline is the last pre-save season.
  const prior=[...history,epsHistorical2025];
  rows.sort((a,b)=>b.coefficient-a.coefficient||prior.reduce((diff,h)=>diff||((h[b.id]??0)-(h[a.id]??0)),0)||a.id.localeCompare(b.id));
  return {sourceYear:year,ranking:rows,played,status:complete?"final":covered&&played?"provisional":"unavailable",awards:complete||covered&&played?rows.slice(0,2).map(r=>r.id):[]};
}
function epsHistory(year){
  const history=[];
  for(let y=year-1;y>=2026;y--){
    const next=y+1===seasonYear?seasonOpening:archiveForYear(y+1);
    const record=next?.champions?.performanceSpots;
    if(record?.sourceYear===y&&record.status==="final"){
      history.push(Object.fromEntries(record.ranking.map(r=>[r.id,r.coefficient])));
    }else if(!record){
      // Old saves can have complete archived competitions without EPS metadata.
      const past=archiveForYear(y);
      if(past){
        const computed=calculateEuropeanPerformance(past,currentEuropeanAssociations(),y,[],careerEpsAssociations());
        if(computed.status==="final")history.push(Object.fromEntries(computed.ranking.map(r=>[r.id,r.coefficient])));
      }
    }
  }
  return history;
}
let epsCached=null;
function currentEuropeanPerformance(){
  // Each fixture result is append-only within a season; the opening object
  // also changes on reload/rollover. Avoid recalculating on each table render.
  const stamp=europeanKeys.map(k=>{const s=seasonOpening[k];return s?[s.fixtures.length,Object.keys(s.matches).length,s.winner].join(":"):"-";}).join("|");
  if(epsCached?.opening===seasonOpening&&epsCached.stamp===stamp)return epsCached.value;
  const value=calculateEuropeanPerformance(seasonOpening,currentEuropeanAssociations(),seasonYear,epsHistory(seasonYear),careerEpsAssociations());
  epsCached={opening:seasonOpening,stamp,value};return value;
}
function europeanPerformanceForYear(year){
  if(!year||year===seasonYear)return currentEuropeanPerformance();
  const next=year+1===seasonYear?seasonOpening:archiveForYear(year+1);
  const record=next?.champions?.performanceSpots;
  return record?.sourceYear===year?record:calculateEuropeanPerformance(archiveForYear(year),currentEuropeanAssociations(),year,epsHistory(year),careerEpsAssociations());
}
function finalEuropeanPerformance(){
  const value=currentEuropeanPerformance();
  if(value.status==="final")return value;
  // Incomplete legacy European histories cannot establish a real ranking.
  // Keep the preceding allocation (or opening allocation) and label it.
  return {...value,status:"carried",awards:seasonOpening.champions?.performanceSpots?.awards??epsOpeningAwards.slice()};
}
function renderEuropeanPerformance(year){
  const value=europeanPerformanceForYear(year),countries=careerEpsAssociations();
  document.querySelector("#eps-scope").textContent=careerPinsEurope()?"seven simulated top flights":"five playable top flights";
  document.querySelector("#eps-status").textContent=value.status==="final"?"Final · two extra Champions League berths awarded for next season.":value.status==="carried"?"Previous allocation retained · full European results unavailable.":value.status==="provisional"?"Provisional · includes estimated league-phase ranking bonuses.":"Awaiting sufficient European results.";
  document.querySelector("#eps-table").replaceChildren(...value.ranking.map((r,i)=>{
    const tr=document.createElement("tr");
    setCells(tr,[value.status==="final"||value.status==="provisional"?i+1:"—",countries[r.id],r.clubs,String(r.units/8),(r.coefficient/1000).toFixed(3),value.awards.includes(r.id)?({final:"EPS",carried:"Carried",provisional:"Projected"}[value.status]??""):"—"]);
    return tr;
  }));
}
