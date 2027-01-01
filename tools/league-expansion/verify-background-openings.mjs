// Phase B1: opening snapshots for Liga Portugal and Eredivisie. No network.
import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {createRequire} from "node:module";
import {backgroundLeagues,buildSnapshot,confirmedDates} from "../../refresh-background-leagues.mjs";
import {completePendingFixtures} from "../../fixture-refresh.mjs";
const root=new URL("../../",import.meta.url),read=f=>readFileSync(new URL(f,root),"utf8"),copy=x=>JSON.parse(JSON.stringify(x));
const data=copy(runInNewContext(read("background-league-data.js")+";backgroundLeagueData"));
const context=JSON.parse(read("data/league-expansion/ratings-values-a5-mls.json")).clubContext;
const released=copy(runInNewContext(read("expansion-release.js")+";expansionRelease.additionalMarketClubs"));
const scripts=["league-world.js","market-values.js","live-start.js"].map(read).join("\n");
const api=runInNewContext(scripts+"\n({csvRows:marketCsvRows,tableThrough:startingTableThrough,registry:leagueRegistry,active:worldActiveLeagues})");

// Snapshot: exact released clubs and IDs, full double round robin, real table.
assert.deepEqual(Object.keys(data),["liga-portugal","eredivisie"]);
for(const [id,d] of Object.entries(data)){
  const clubs=backgroundLeagues[id].clubs;
  assert.deepEqual(clubs.map(c=>c[1]).sort(),released[id].slice().sort());
  for(const [,club,espn] of clubs){assert.equal(context[club].leagueId,id);assert.equal(String(context[club].espnId),espn);}
  assert.equal(new Set(clubs.flatMap(c=>[c[2]])).size,18);
  const all=[...d.realResults,...d.fixtures],home={},away={};
  for(const [,h,a] of all){home[h]=(home[h]??0)+1;away[a]=(away[a]??0)+1;}
  assert.equal(all.length,306);assert.equal(new Set(all.map(r=>r[1]+"|"+r[2])).size,306);
  for(const [,club] of clubs)assert(home[club]===17&&away[club]===17,club);
  assert.equal(new Set(all.flatMap(([day,h,a])=>[day+h,day+a])).size,612,"Two matches on one day");
  assert(d.realResults.every(r=>r.length===5)&&d.fixtures.every(r=>r.length===3));
  assert.deepEqual(d.table,copy(api.tableThrough(clubs.map(c=>[c[1]]),d.realResults)));
}
// The existing ledger accepts both once a league is simulated (registry relabelled in memory only).
const worldScripts=read("league-world.js").replace('"por.1","market"','"por.1","background"').replace('"ned.1","market"','"ned.1","background"')+"\n"+read("world-league-ledger.js");
const ledger=runInNewContext(worldScripts+"\n((id,d)=>{const l=newWorldLeagueLedger(id,2026,d.table.map(r=>r[0]),[...d.realResults,...d.fixtures],d.realResults);return [...worldLedgerStandings(l).values()].map(r=>[r.club,r.played,r.points]);})");
for(const [id,d] of Object.entries(data)){
  const want=Object.fromEntries(d.table.map(r=>[r[0],[r[1],r[7]]]));
  for(const [club,played,points] of copy(ledger(id,d)))assert.deepEqual([played,points],want[club],club);
}

// Rebuild the Dutch league from feed rows, then break it in ways that must stop.
const id="eredivisie",toFeed=Object.fromEntries(backgroundLeagues[id].clubs.map(c=>[c[1],c[0]])),d=data[id],now=Date.parse("2027-01-01T12:00:00Z");
const csv=(head,rows)=>head+"\n"+rows.map(r=>r.map((v,i)=>i===1||i===2?toFeed[v]??v:v).join(",")).join("\n")+"\n";
const build=(results,fixtures,extra={})=>buildSnapshot(id,{results:csv("date,home,away,ft_home,ft_away",results),fixtures:csv("date,home,away",fixtures),
  csvRows:api.csvRows,tableThrough:api.tableThrough,espnCode:"ned.1",timeZone:"Europe/Amsterdam",now,options:{offline:true},...extra});
const base=()=>[d.realResults.filter(r=>r[0]<"2027-01-01").map(r=>r.slice()),[...d.realResults.filter(r=>r[0]>="2027-01-01").map(r=>r.slice(0,3)),...d.fixtures.map(r=>r.slice())]];
let [results,fixtures]=base();
const clean=await build(results,fixtures);assert.equal(clean.realResults.length+clean.fixtures.length,306);
const broken=async(change,pattern,extra)=>{const [r,f]=base();change(r,f);await assert.rejects(build(r,f,extra),pattern);};
await broken(r=>{r[0][1]="Unknown FC";},/Invalid match/);
await broken(r=>{r[0][3]="";},/Invalid score/);
await broken(r=>{r[0][0]="2026-13-01";},/Invalid match/);
await broken(r=>{r[0][0]="2027-02-01";},/future/);
await broken((r,f)=>{f.pop();},/Incomplete/);
await broken((r,f)=>{f.push(f[0].slice());},/Duplicate/);
await broken((r,f)=>{const [x]=f.splice(0,1);const other=f.find(y=>!y.includes(x[1])&&!y.includes(x[2]));f.push([x[0],x[2],x[1]]);assert(other);},/Duplicate/);
await broken((r,f)=>{const x=f[0],y=f.find(z=>z[0]!==x[0]&&(z.includes(x[1])||z.includes(x[2])));y[0]=x[0];},/conflicting/);
// Upstream trouble: a confirmed result survives a feed that loses it, and cannot be rewritten or removed.
[results,fixtures]=base();
const lost=results.pop();fixtures.push(lost.slice(0,3));
assert.deepEqual((await build(results,fixtures,{prior:[lost]})).realResults.find(r=>r[1]===lost[1]&&r[2]===lost[2]),lost);
await broken(r=>{r[0][3]+=1;},/changed a confirmed result/,{prior:base()[0]});
await broken(r=>{r.shift();},/removed a previously completed/,{prior:base()[0]});

// Dates move only on a confirmed kickoff for the exact home/away IDs.
const row=["2027-01-24","Gil Vicente","Braga"],ids={"Gil Vicente":"3699",Braga:"2994"};
const event=(date,{valid=true,name="STATUS_SCHEDULED",state="pre",h="3699",a="2994"}={})=>({date,status:{type:{state,name}},competitions:[{timeValid:valid,competitors:[{homeAway:"home",team:{id:h}},{homeAway:"away",team:{id:a}}]}]});
const moved=events=>confirmedDates([row],events,ids,"Europe/Lisbon","2027-01-01")[0][0];
assert.equal(moved([event("2027-01-23T18:00Z")]),"2027-01-23");
assert.equal(moved([event("2027-01-24T00:30Z")]),"2027-01-24");
for(const events of [[],[event("2027-01-23T18:00Z",{valid:false})],[event("2027-01-23T18:00Z",{name:"STATUS_POSTPONED"})],[event("2027-01-23T18:00Z",{state:"post"})],
  [event("2027-01-23T18:00Z",{h:"2994",a:"3699"})],[event("2027-01-23T18:00Z"),event("2027-01-25T18:00Z")],[event("2027-02-23T18:00Z")]])assert.equal(moved(events),"2027-01-24");

// A final missing from the primary feed is recovered from the right ESPN league.
[results,fixtures]=base();
const late=results.pop();fixtures.push(late.slice(0,3));
const espn=Object.fromEntries(backgroundLeagues[id].clubs.map(c=>[c[1],c[2]])),asked=[];
const board={events:[{date:late[0]+"T15:00Z",status:{type:{completed:true,state:"post",name:"STATUS_FULL_TIME"}},competitions:[{competitors:[
  {homeAway:"home",team:{id:espn[late[1]]},score:String(late[3])},{homeAway:"away",team:{id:espn[late[2]]},score:String(late[4])}]}]}]};
const recovered=await build(results,fixtures,{options:{warn(){},fetchImpl:async url=>{asked.push(url);return {ok:true,json:async()=>board};}}});
assert.deepEqual(copy(recovered.realResults.find(r=>r[1]===late[1]&&r[2]===late[2])),late);assert(asked.length&&asked.every(u=>u.includes("/ned.1/")));
// The shared helper still refuses an unreleased league that is not passed explicitly.
await assert.rejects(completePendingFixtures(id,[["2026-12-20","PSV Eindhoven","Ajax Amsterdam"]],[],[],espn,{now,fetchImpl:async()=>{throw Error("no request expected");}}),/Unknown scoreboard league/);
// Recruitment-only unless a save pins the leagues; one page loads the data; the shared results refresh updates it.
assert.equal(api.active.length,7);
for(const league of ["liga-portugal","eredivisie"])assert.equal(api.registry[league].integrationLevel,"market");
assert(read("career.html").includes('"background-league-data.js?v='));assert(!read("index.html").includes("background-league-data.js"));
assert.deepEqual(readdirSync(new URL(".github/workflows/",root)).filter(f=>read(".github/workflows/"+f).includes("refresh-background-leagues.mjs")),[]);
assert.equal(read("refresh-results.mjs").split('"refresh-background-leagues.mjs"').length,2,"the shared results refresh runs it, once");
// Scoring evidence and fit. The runtime uses exactly these bases.
const evidence=JSON.parse(read("tools/league-expansion/background-scoring-evidence.json"));
for(const rows of Object.values(evidence.leagues))assert.deepEqual(rows.slice(0,2).map(r=>r.matches),[306,306]);
const runtime=copy(runInNewContext(worldScripts+"\n"+read("world-season.js")+"\nworldLeagueScoringProfiles"));
const fit=createRequire(import.meta.url)("./fit-background-scoring.cjs").fit();
assert.deepEqual(fit["liga-portugal"].bases,[1.33051,1.12469]);assert.deepEqual(fit.eredivisie.bases,[1.6375,1.35048]);
for(const league of Object.keys(backgroundLeagues))assert.deepEqual(runtime[league],fit[league].bases);
for(const league of Object.keys(backgroundLeagues))fit[league].target.forEach((t,i)=>assert(Math.abs(fit[league].simulatedGoals[i]-t)<.03));
console.log("PASS background openings: 612 fixtures, released clubs and IDs, real tables, ledger totals, feed failures, confirmed dates, goal fit");
