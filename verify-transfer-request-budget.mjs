import assert from "node:assert/strict";
import {apiFootballTransport,createTransferRequestSession,createCachedTransferSession,primaryTransferQuery,sharedSourceRunMode,scheduledPrimaryReserve} from "./transfer-request-budget.mjs";
const ids=Array.from({length:30},(_,i)=>i+1),extras=[101,102,103];
const env={GITHUB_ACTIONS:"true",GITHUB_REF:"refs/heads/main",GITHUB_WORKFLOW_REF:"markfmyerss/save-your-season/.github/workflows/refresh-live-squads.yml@refs/heads/main",GITHUB_EVENT_NAME:"schedule",GITHUB_RUN_ATTEMPT:"1"};
assert.equal(sharedSourceRunMode(env),"scheduled");
assert.equal(sharedSourceRunMode({...env,GITHUB_RUN_ATTEMPT:"2"}),"manual");
assert.equal(sharedSourceRunMode({...env,GITHUB_EVENT_NAME:"workflow_dispatch"}),"manual");
for(const change of [{GITHUB_REF:"refs/heads/codex/league-expansion"},{GITHUB_WORKFLOW_REF:"other"},{GITHUB_ACTIONS:"false"},{GITHUB_EVENT_NAME:"push"},{LIVE_SQUAD_DATE:"2027-01-01"}])
 assert.equal(sharedSourceRunMode({...env,...change}),null);
assert.equal(scheduledPrimaryReserve(new Date("2027-01-01T00:00:00Z")),88);
assert.equal(scheduledPrimaryReserve(new Date("2027-01-01T00:11:00Z")),66);
const clubs=new Set(Array.from({length:142},(_,i)=>"C"+i)),idOf=new Map([...clubs].map((c,i)=>[c,i+1]));idOf.set("Expansion",1000);
const flags=[...clubs].slice(0,20).map(to=>({to})).concat({to:"Expansion"});
const query=primaryTransferQuery({rosterMoves:flags,primaryClubs:clubs,idOf,slot:100});
assert(query.length<=22);assert(!query.includes("Expansion"));assert.equal(new Set(query).size,query.length);

// All traffic is mocked, including the quota endpoint. Keep one fake account
// across new sessions to prove that a process restart does not reset usage.
const fakeAccount=(initial=0,options={})=>{
 let used=initial,callLog=[],statusCount=0;
 const fetcher=async url=>{
  const status=url.endsWith("/status");const id=status?null:Number(new URL(url).searchParams.get("team"));
  if(status)statusCount++;else {used++;callLog.push(id);}
  if(options.failStatus&&status||options.refuseAt===used&&!status)return new Response("refused",{status:429});
  if(options.throwAt===used&&!status)throw Error("mock timeout");
  const headers={"x-ratelimit-requests-limit":String(options.limit??100),"x-ratelimit-requests-remaining":String((options.limit??100)-(options.staleHeaders&&!status?initial:used)),"x-ratelimit-remaining":String(options.minuteZero&&!status?0:9)};
  if(options.missingHeaders&&!status)delete headers["x-ratelimit-requests-remaining"];
  const errors=options.bodyRefuseAt===used&&!status?{requests:"mock refused"}:[];
  // A sentinel account field is never returned by the adapter.
  const response=status?{account:{privateField:"DO_NOT_LOG"},subscription:{active:true},requests:{current:used,limit_day:options.limit??100}}:[];
  return Response.json({errors,response},{headers});
 };
 const transport=apiFootballTransport({key:"mock",fetcher});
 const start=(iso,mode="scheduled")=>{
  let time=Date.parse(iso);
  const clock=()=>new Date(time),sleep=async ms=>{time+=ms;};
  return createTransferRequestSession({mode,transport,clock,sleep});
 };
 return {start,used:()=>used,log:()=>callLog.slice(),statuses:()=>statusCount,transport};
};
const account=fakeAccount();
for(const hour of ["00","06","12","18"]){
 const s=account.start("2027-01-01T"+hour+":11:00Z");
 await s.runPrimary(ids);await s.runExpansion([1,...extras]);
 assert.equal(s.summary().primaryAttempts,22);assert.equal(s.summary().expansionAttempts,2);
 assert.equal(s.replies().size,24);assert.equal(s.replies().get(1).length,0);
}
assert.equal(account.used(),96);assert.equal(account.statuses(),4);
assert.equal(account.log().filter(id=>id>=101).length,8);
let retry=account.start("2027-01-01T19:00:00Z","manual");
await retry.runPrimary(ids);await retry.runExpansion(extras);assert.equal(retry.summary().requests,0);assert.equal(account.used(),96);
const manualAccount=fakeAccount();
const manual=manualAccount.start("2027-01-01T00:00:00Z","manual");
await manual.runPrimary(ids);await manual.runExpansion(extras);
assert.equal(manual.summary().primaryAttempts,8);assert.equal(manual.summary().expansionAttempts,0);assert.equal(manualAccount.used(),8);
for(const hour of ["00","06","12","18"]){
 const s=manualAccount.start("2027-01-01T"+hour+":11:00Z");
 await s.runPrimary(ids);await s.runExpansion(extras);
 assert.equal(s.summary().primaryAttempts,22);assert.equal(s.summary().expansionAttempts,0);
}
assert.equal(manualAccount.used(),96);
for(const [opts,expected] of [[{failStatus:true},0],[{refuseAt:1},1],[{throwAt:1},1],[{bodyRefuseAt:1},1],[{missingHeaders:true},1],[{minuteZero:true},1]]){
 const a=fakeAccount(0,opts),s=a.start("2027-01-01T18:11:00Z");await s.runPrimary(ids);await s.runExpansion(extras);
 assert.equal(s.summary().requests,expected);assert(s.summary().stopped);assert.equal(a.used(),expected);
}
const staleAccount=fakeAccount(94,{staleHeaders:true}),stale=staleAccount.start("2027-01-01T18:11:00Z");
await stale.runPrimary(ids);await stale.runExpansion(extras);assert.equal(staleAccount.used(),96);
const limited=fakeAccount(0,{limit:50}),small=limited.start("2027-01-01T18:11:00Z");await small.runPrimary(ids);await small.runExpansion(extras);assert.equal(small.summary().requests,24);
const lower=fakeAccount(44,{limit:50}),low=lower.start("2027-01-01T18:11:00Z");await low.runPrimary(ids);await low.runExpansion(extras);assert.equal(lower.used(),46);
const midnight=fakeAccount(),cross=midnight.start("2027-01-01T23:59:55Z");await cross.runPrimary(ids);await cross.runExpansion(extras);assert.equal(midnight.used(),0);assert.match(cross.summary().stopped,/UTC quota day changed/);
const reuse=fakeAccount(),session=reuse.start("2027-01-01T18:11:00Z");
await assert.rejects(session.runExpansion(extras),/Uncoordinated/);
await session.runPrimary([1,1,2]);await session.runExpansion([2,101,101,102,103]);assert.deepEqual(reuse.log(),[1,2,101,102]);
await assert.rejects(session.runExpansion([103]),/Uncoordinated/);
const clean=await reuse.transport.status();assert.deepEqual(Object.keys(clean).sort(),["limit","minute","used"]);
const cache=createCachedTransferSession(async id=>{if(id===1)throw Error("missing");return {response:[]};});
await cache.runPrimary([1,2,3]);await cache.runExpansion([2,101,102,103]);assert.deepEqual([...cache.replies().keys()],[2,3,101,102]);assert.equal(cache.summary().requests,0);
console.log("PASS shared quota: 4x(22+2)=96, restart/manual/retry reservations, no branch keys, refusal/timeouts, stale quota and UTC rollover, single runner reuse and offline cache.");
