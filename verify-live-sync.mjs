import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {scoreboardFinals,completePendingFixtures,resultKey} from "./fixture-refresh.mjs";

const read=name=>fs.readFileSync(new URL(name,import.meta.url),"utf8");
const ctx=vm.createContext({});
vm.runInContext(["league-world.js","world-league-ledger.js","world-season.js","live-start.js","fixture-scheduler.js"].map(read).join("\n")+
  "\nthis.api={coherentLiveStart,buildLiveStart,startingTableThrough,scheduleCareerFixtures,fixtureScheduleKey,worldSchedule,newWorldLeagueLedger,worldRecord,worldLedgerFixtures,worldLedgerDay,worldLedgerFixtureIndex,worldRoundRobin};",ctx);
const {coherentLiveStart,buildLiveStart,startingTableThrough,scheduleCareerFixtures,fixtureScheduleKey,worldSchedule,newWorldLeagueLedger,worldRecord,worldLedgerFixtures,worldLedgerDay,worldLedgerFixtureIndex,worldRoundRobin}=ctx.api;
const copy=value=>JSON.parse(JSON.stringify(value));
const today="2026-12-28",united="Manchester United",forest="Nottingham Forest",ids={[united]:"360",[forest]:"393",Chelsea:"363"};
const actual=["2026-12-27",united,forest,2,0];
const event=(opts={})=>({date:"2026-12-27T16:30:00Z",status:{type:{completed:true,state:"post",name:"STATUS_FULL_TIME"}},competitions:[{competitors:[
  {homeAway:"home",team:{id:"360",displayName:"Man Utd"},score:"2"},
  {homeAway:"away",team:{id:"393",displayName:"Nott'm Forest"},score:"0"},
]}],...opts});
const now=Date.parse(today+"T12:00:00Z"), warnings=[];
const mocked=events=>async url=>{assert.match(url,/eng\.1\/scoreboard\?dates=20261227/);return {ok:true,json:async()=>({events})};};
const pending=actual.slice(0,3);
const recovered=await scoreboardFinals("premier-league",[pending],ids,{now,fetchImpl:mocked([event()])});
assert.deepEqual(recovered.get(resultKey(pending)),actual,"Blank primary score can be recovered");
const stale=await scoreboardFinals("premier-league",[[...pending,0,0]],ids,{now,fetchImpl:mocked([event()]),warn:msg=>warnings.push(msg)});
assert.deepEqual(stale.get(resultKey(pending)),actual);
assert.equal(warnings.length,1);
for(const bad of [
  event({status:{type:{completed:false,state:"in",name:"STATUS_IN_PROGRESS"}}}),
  event({status:{type:{completed:true,state:"post",name:"STATUS_CANCELED"}}}),
  event({date:"2026-12-26T16:30:00Z"}),
  event({competitions:[{competitors:[{homeAway:"home",team:{id:"393"},score:"2"},{homeAway:"away",team:{id:"360"},score:"0"}]}]}),
  event({competitions:[{competitors:[{homeAway:"home",team:{id:"360"},score:""},{homeAway:"away",team:{id:"393"},score:"0"}]}]}),
]) assert.equal((await scoreboardFinals("premier-league",[pending],ids,{now,fetchImpl:mocked([bad])})).size,0);
assert.equal((await scoreboardFinals("premier-league",[pending],ids,{now,fetchImpl:mocked([event(),event()])})).size,0);
assert.equal((await scoreboardFinals("premier-league",[pending],ids,{now,fetchImpl:async()=>{throw Error("Network");},warn:()=>{}})).size,0);
assert.equal((await scoreboardFinals("premier-league",[["2027-01-02",united,forest]],ids,{now,fetchImpl:()=>{throw Error("Do not request future fixture");}})).size,0);
const retained=await completePendingFixtures("premier-league",[pending],[],[actual],ids,{now,offline:true});
assert.deepEqual(retained,{fixtures:[],realResults:[actual]});
await assert.rejects(completePendingFixtures("premier-league",[],[],[actual],ids,{now,offline:true}),/removed/);

const expected=[
  ["2026-12-30",united,"Sunderland"],["2027-01-02","Brighton & Hove Albion",united],
  ["2027-01-07",united,"Newcastle United"],["2027-01-16","Aston Villa",united],["2027-01-24",united,"Liverpool"],
];
const clubs=[...new Set([united,forest,...expected.flatMap(row=>row.slice(1))])].map(c=>[c,0,0,0,0,0,0,0]);
const fixtureSource=[pending,...expected];
assert.equal(coherentLiveStart(today,[{fixtures:fixtureSource}]),"2026-12-27");
assert.equal(coherentLiveStart(today,[{fixtures:expected}]),today);
assert.equal(coherentLiveStart(today,[{fixtures:expected},{fixtures:[["2026-12-26","A","B"]]}]),"2026-12-26");
assert.equal(coherentLiveStart(today,[{fixtures:[["2026-10-03","A","B"]]}]),today,"Old postponement must not rewind months");
const start=buildLiveStart(today,startingTableThrough(clubs,[actual]),expected,[actual]);
assert.deepEqual(copy(start.realResults),[actual]);
assert.deepEqual(copy(start.fixtures),expected);
const league=copy(start.fixtures),european=[["2027-01-20",united,"FC Bayern Munich","champions","1"],["2027-01-27","Villarreal CF",united,"champions","2"]],cups=[["2027-01-10","Chelsea",united,"fa","3"]];
const origins={},keys=new Set(league.map(fixtureScheduleKey));
scheduleCareerFixtures({league,european,cups,realResults:[actual],current:today,origins,protectedLeagueKeys:keys});
assert.deepEqual(league,expected);
assert.deepEqual(copy(start.table).find(row=>row[0]===united).slice(1),[1,1,0,0,2,0,3]);
// A blank score for an old fixture cannot shove the known schedule back.
const overdue=buildLiveStart(today,clubs,[["2026-10-03",united,forest],...expected],[]);
const fixed=copy(overdue.fixtures),unresolved=new Set(overdue.rescheduledFixtures.map(row=>fixtureScheduleKey(row.slice(0,3))));
const protectedKeys=new Set(fixed.map(fixtureScheduleKey).filter(k=>!unresolved.has(k)));
const og={};
const input={league:fixed,european,cups,realResults:[],current:today,origins:og,protectedLeagueKeys:protectedKeys};
scheduleCareerFixtures(input);
assert.deepEqual(fixed.filter(row=>protectedKeys.has(fixtureScheduleKey(row))),expected);
assert.equal(scheduleCareerFixtures(input),false);
assert.deepEqual(fixtureSource,[pending,...expected],"Never mutate published input rows");
// Two days' real-world rest is not itself a reason to change a confirmed date.
const tight=[["2026-12-30",united,"Sunderland"],["2027-01-01",united,forest]];
scheduleCareerFixtures({league:tight,european:[],cups:[],realResults:[],current:today,protectedLeagueKeys:new Set(tight.map(fixtureScheduleKey))});
assert.equal(tight[1][0],"2027-01-01");
// A same-day cup conflict moves only the conflicting league fixture.
const direct=copy(expected);
scheduleCareerFixtures({league:direct,european:[],cups:[["2027-01-02",united,"X","fa","x"]],realResults:[],current:today,protectedLeagueKeys:new Set(direct.map(fixtureScheduleKey))});
assert.notEqual(direct[1][0],"2027-01-02");
for(const i of [0,2,3,4])assert.deepEqual(direct[i],expected[i]);

// Background leagues use identical protections, including compact score ledgers.
const teamNames=Array.from({length:20},(_,i)=>"Club "+i);
const rounds=worldRoundRobin(teamNames,()=>.5,i=>new Date(Date.UTC(2026,11,29+4*i)).toISOString().slice(0,10));
// This is a full double round robin, but the synthetic season must finish in June.
const ledger=newWorldLeagueLedger("premier-league",2026,teamNames,rounds);
const record=worldRecord(ledger),sample=worldLedgerFixtures(ledger).find(row=>row.date==="2026-12-29");
const later=worldLedgerFixtures(ledger).find(row=>row.date==="2027-01-02"&&(row.home===sample.home||row.away===sample.home));
const before=ledger.days.slice();
worldSchedule(record,[["2026-12-30",sample.home,"Opponent","fa","id"]],today,today);
assert.deepEqual(copy(ledger.days),copy(before),"Background actual dates survive adjacent cup fixture");
worldSchedule(record,[[sample.date,sample.home,"Opponent","fa","id"]],today,today);
assert.notEqual(ledger.days[sample.index],before[sample.index]);
assert.equal(ledger.days[later.index],before[later.index]);
console.log("Live-sync regression: blank/tied/stale scores, failed lookup, identity/date/status guard, safe cutoff, exact United fixtures, non-cascading primary/background calendars and legacy scheduler compatibility passed.");
