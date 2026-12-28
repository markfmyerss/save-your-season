// Refresh the two playable second-tier calendars without modifying their
// independently audited club, squad, branding or valuation snapshots.
import {readFile,writeFile,rename} from "node:fs/promises";
import {runInNewContext} from "node:vm";
import {join} from "node:path";
import {completePendingFixtures,pairKey} from "./fixture-refresh.mjs";

const cache=process.argv[2], local=name=>new URL(name,import.meta.url);
const source="https://raw.githubusercontent.com/oladeeayo/open-matchday/master/data/";
const destination=local("second-tier-data.js"),previous=await readFile(destination,"utf8");
const {prior,branding}=runInNewContext(previous+"\n({prior:secondTierLeagueData,branding:secondTierClubBranding})");
const {csvRows,tableThrough}=runInNewContext((await readFile(local("market-values.js"),"utf8"))+"\n"+(await readFile(local("live-start.js"),"utf8"))+"\n({csvRows:marketCsvRows,tableThrough:startingTableThrough})");
const config={"championship":"ENG_2_championship","segunda-division":"ESP_2_segunda-division"};
const data={};
for(const [id,dir] of Object.entries(config)) {
  const clubs=prior[id].table.map(row=>row[0]),names=new Set(clubs),count=id==="championship"?24:22;
  if(names.size!==count||clubs.length!==count)throw Error("Unexpected second-tier membership: "+id);
  const readFeed=async part=>{
    if(cache)return readFile(join(cache,id+"-"+part+".csv"),"utf8");
    const response=await fetch(source+dir+"/"+part+"_2627.csv",{signal:AbortSignal.timeout(25000)});
    if(!response.ok)throw Error(id+" "+part+" returned "+response.status);
    return response.text();
  };
  const dateOK=date=>/^202[67]-\d{2}-\d{2}$/.test(date)&&date>="2026-08-01"&&date<="2027-06-30"&&new Date(date+"T00:00:00Z").toISOString().slice(0,10)===date;
  function fixture(row){
    if(!dateOK(row.date)||!names.has(row.home)||!names.has(row.away)||row.home===row.away)throw Error("Unknown second-tier fixture: "+JSON.stringify(row));
    return [row.date,row.home,row.away];
  }
  const [resultsText,fixturesText]=await Promise.all([readFeed("results"),readFeed("fixtures")]);
  let fixtures=csvRows(fixturesText,["date","home","away"]).map(fixture);
  let realResults=csvRows(resultsText,["date","home","away","ft_home","ft_away"]).map(row=>{
    if(![row.ft_home,row.ft_away].every(v=>/^\d+$/.test(v)&&Number(v)<=255))throw Error("Invalid second-tier final");
    return [...fixture(row),Number(row.ft_home),Number(row.ft_away)];
  });
  // The Segunda source has historically omitted round 42. Retain only those
  // eleven already sourced final-round fixtures if they're absent; never
  // manufacture a missing pairing or date.
  if(id==="segunda-division"){
    const keys=new Set([...fixtures,...realResults].map(pairKey));
    for(const row of prior[id].fixtures.filter(row=>row[0]==="2027-06-06"))if(!keys.has(pairKey(row)))fixtures.push(row);
  }
  const allBefore=[...fixtures,...realResults],expected=count*(count-1);
  if(allBefore.length!==expected||new Set(allBefore.map(pairKey)).size!==expected)throw Error("Incomplete second-tier pairing coverage: "+id);
  // Reserve teams in the branding catalogue use their parent crests. Do not
  // use those parent IDs as evidence for a reserve-team final.
  const teamIds=Object.fromEntries(clubs.filter(c=>!["RC Celta Fortuna","Real Sociedad II"].includes(c)).map(c=>[c,branding[c]?.[3]]));
  ({fixtures,realResults}=await completePendingFixtures(id,fixtures,realResults,prior[id].realResults,teamIds,{offline:!!cache}));
  const all=[...fixtures,...realResults],occupied=all.flatMap(([date,h,a])=>[date+":"+h,date+":"+a]);
  if(all.length!==expected||new Set(all.map(pairKey)).size!==expected||new Set(occupied).size!==occupied.length)throw Error("Invalid second-tier calendar: "+id);
  data[id]={table:tableThrough(clubs.map(c=>[c]),realResults),fixtures,realResults};
  console.log(id+": "+realResults.length+" final scores and "+fixtures.length+" remaining fixtures validated.");
}
// Preserve every non-calendar byte, including rosters.
const output=previous.replace(/^const secondTierLeagueData = .*;$/m,"const secondTierLeagueData = "+JSON.stringify(data)+";");
if(output!==previous){
  const temp=local("second-tier-data.js.tmp");await writeFile(temp,output);await rename(temp,destination);
}
