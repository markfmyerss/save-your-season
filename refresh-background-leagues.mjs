// Opening snapshots for score-only background leagues. Only new careers read them.
// Scheduled by .github/workflows/refresh-background-leagues.yml once on main.
//   node refresh-background-leagues.mjs            live sources
// Primary: open-matchday (fixtures and finals). ESPN confirms missing finals and
// supplies a date only when it lists a confirmed kickoff time for that fixture.
import {completePendingFixtures,pairKey,validScore} from "./fixture-refresh.mjs";
import {readFile,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {runInNewContext} from "node:vm";
const local=name=>new URL(name,import.meta.url);
const source="https://raw.githubusercontent.com/oladeeayo/open-matchday/master/data/";
// [open-matchday name, released canonical club, ESPN team ID], checked 1 January
// 2027 against both complete fixture lists. An unknown name stops the refresh.
export const backgroundLeagues={
  "liga-portugal":{dir:"POR_1_primeira-liga",clubs:[
    ["Académico","Académico de Viseu","21607"],["CD Nacional","CD Nacional","3472"],["Casa Pia AC","Casa Pia","21581"],
    ["Estoril Praia","Estoril","12216"],["Estrela Amadora","Estrela Amadora","21610"],["FC Alverca","Alverca","21613"],
    ["FC Arouca","Arouca","15784"],["FC Famalicão","FC Famalicão","12698"],["FC Porto","FC Porto","437"],
    ["Gil Vicente FC","Gil Vicente","3699"],["Marítimo","Marítimo","552"],["Moreirense FC","Moreirense","3696"],
    ["Rio Ave FC","Rio Ave","3822"],["SC Braga","Braga","2994"],["SL Benfica","Benfica","1929"],
    ["Santa Clara","Santa Clara","12215"],["Sporting CP","Sporting CP","2250"],["Vitória SC","Vitória Guimarães","5309"]]},
  "eredivisie":{dir:"NED_1_eredivisie",clubs:[
    ["ADO Den Haag","ADO Den Haag","2726"],["AZ","AZ Alkmaar","140"],["Ajax","Ajax Amsterdam","139"],
    ["Excelsior Rotterdam","Excelsior","2566"],["FC Groningen","FC Groningen","145"],["FC Twente","FC Twente","152"],
    ["FC Utrecht","FC Utrecht","153"],["Feyenoord","Feyenoord Rotterdam","142"],["Fortuna Sittard","Fortuna Sittard","143"],
    ["Go Ahead Eagles","Go Ahead Eagles","3706"],["N.E.C. Nijmegen","NEC Nijmegen","147"],["PEC Zwolle","PEC Zwolle","2565"],
    ["PSV","PSV Eindhoven","148"],["SC Cambuur","SC Cambuur","3736"],["Sparta Rotterdam","Sparta Rotterdam","151"],
    ["Telstar","Telstar","3735"],["Willem II","Willem II","156"],["sc Heerenveen","Heerenveen","146"]]},
};
const sort=(a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1],"en")||a[2].localeCompare(b[2],"en");
const realDate=date=>/^202[67]-\d{2}-\d{2}$/.test(date)&&date>="2026-08-01"&&date<="2027-06-30"&&Number.isFinite(Date.parse(date+"T00:00:00Z"))&&new Date(date+"T00:00:00Z").toISOString().slice(0,10)===date;
const localDate=(value,timeZone)=>new Intl.DateTimeFormat("en-CA",{timeZone,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(value));

// Only future fixtures with a confirmed ESPN kickoff can take a new date, by exact
// home/away IDs. Placeholder ("TBD"), ambiguous or distant rows change nothing.
export function confirmedDates(fixtures,events,teamIds,timeZone,today){
  const dates=new Map();
  for(const e of events){
    const match=e.competitions?.[0],type=e.status?.type;
    if(match?.timeValid!==true||type?.state!=="pre"||type.name!=="STATUS_SCHEDULED"||!Number.isFinite(Date.parse(e.date)))continue;
    const side=name=>match.competitors?.find(t=>t.homeAway===name)?.team?.id,key=side("home")+":"+side("away");
    if(!dates.has(key))dates.set(key,new Set());
    dates.get(key).add(localDate(e.date,timeZone));
  }
  return fixtures.map(row=>{
    const found=dates.get(teamIds[row[1]]+":"+teamIds[row[2]]);
    if(row[0]<today||found?.size!==1)return row;
    const [date]=found;
    if(date<today||!realDate(date)||Math.abs(Date.parse(date)-Date.parse(row[0]))>4*86400000)return row;
    return [date,row[1],row[2]];
  });
}
export async function buildSnapshot(id,{results,fixtures:scheduled,events=[],prior=[],csvRows,tableThrough,espnCode,timeZone,now=Date.now(),options={}}){
  const {clubs}=backgroundLeagues[id],names=new Map(clubs.map(c=>[c[0],c[1]])),teamIds=Object.fromEntries(clubs.map(c=>[c[1],c[2]]));
  const count=clubs.length;
  const match=row=>{
    const home=names.get(row.home),away=names.get(row.away);
    if(!home||!away||home===away||!realDate(row.date))throw Error("Invalid match: "+id+" "+JSON.stringify(row));
    return [row.date,home,away];
  };
  const today=localDate(now,timeZone);
  const finals=csvRows(results,["date","home","away","ft_home","ft_away"]).map(row=>{
    if(![row.ft_home,row.ft_away].every(s=>/^\d+$/.test(s)&&validScore(Number(s))))throw Error("Invalid score: "+id);
    const m=match(row);if(m[0]>today)throw Error("Result dated in the future: "+id+" "+JSON.stringify(m));
    return [...m,Number(row.ft_home),Number(row.ft_away)];
  }).sort(sort);
  // A confirmed score never changes silently; a real correction needs review.
  const known=new Map(prior.map(r=>[pairKey(r),JSON.stringify(r)]));
  for(const r of finals)if(known.has(pairKey(r))&&known.get(pairKey(r))!==JSON.stringify(r))throw Error("Feed changed a confirmed result: "+id+" "+JSON.stringify(r));
  const planned=confirmedDates(csvRows(scheduled,["date","home","away"]).map(match).sort(sort),events,teamIds,timeZone,today);
  const {fixtures,realResults}=await completePendingFixtures(id,planned,finals,prior,teamIds,{now,scoreboard:[espnCode,timeZone],...options});
  const all=[...realResults,...fixtures],days=all.flatMap(([d,h,a])=>[d+":"+h,d+":"+a]);
  if(all.length!==count*(count-1)||new Set(all.map(pairKey)).size!==all.length||new Set(days).size!==days.length)throw Error("Incomplete or conflicting schedule: "+id);
  return {table:tableThrough(clubs.map(c=>[c[1]]),realResults),fixtures:fixtures.sort(sort),realResults:realResults.sort(sort)};
}
async function main(){
  const files=await Promise.all(["league-world.js","market-values.js","live-start.js"].map(n=>readFile(local(n),"utf8")));
  const {csvRows,tableThrough,registry}=runInNewContext(files.join("\n")+"\n({csvRows:marketCsvRows,tableThrough:startingTableThrough,registry:leagueRegistry})");
  const dest=local("background-league-data.js"),previous=await readFile(dest,"utf8").catch(e=>{if(e.code==="ENOENT")return null;throw e;});
  const prior=previous===null?{}:runInNewContext(previous+";backgroundLeagueData"),data={};
  const get=async(url,type)=>{const r=await fetch(url,{signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error(url+" returned "+r.status);return r[type]();};
  for(const [id,{dir}] of Object.entries(backgroundLeagues)){
    const {espnCode,timeZone}=registry[id],[y,m]=localDate(Date.now(),timeZone).split("-").map(Number);
    const months=[0,1,2].map(i=>new Date(Date.UTC(y,m-1+i,1)).toISOString().slice(0,7).replace("-",""));
    const [results,fixtures,...boards]=await Promise.all([get(source+dir+"/results_2627.csv","text"),get(source+dir+"/fixtures_2627.csv","text"),
      // Optional: without ESPN the primary dates stand.
      ...months.map(month=>get("https://site.api.espn.com/apis/site/v2/sports/soccer/"+espnCode+"/scoreboard?dates="+month+"&limit=300","json")
        .catch(e=>{console.warn("::warning::"+id+" kickoff dates unavailable ("+e.message+")");return {};}))]);
    data[id]=await buildSnapshot(id,{results,fixtures,events:boards.flatMap(b=>b.events??[]),prior:prior[id]?.realResults??[],csvRows,tableThrough,espnCode,timeZone});
    console.log(id+": "+data[id].realResults.length+" finals, "+data[id].fixtures.length+" scheduled.");
  }
  // Both leagues validate before the single output changes.
  const output="// Generated by refresh-background-leagues.mjs from open-matchday and ESPN. Opening data for careers that pin these leagues.\nconst backgroundLeagueData = "+JSON.stringify(data)+";\n";
  if(output!==previous)await writeFile(dest,output);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
