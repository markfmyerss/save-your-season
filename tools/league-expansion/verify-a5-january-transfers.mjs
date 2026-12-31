// Synthetic scenario tests only: none of these invented deals are live data.
import assert from "node:assert/strict";
import {mkdtemp,writeFile,rm,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
import {gzipSync} from "node:zlib";
import {loadLiveSquadInputs} from "../../live-squad-rosters.mjs";
import {validateRehearsalCache,rehearseJanuaryReview} from "./rehearse-january-review.mjs";
import {monitorInputs,detectRegistrationChanges,collectMonitor} from "./monitor-january-rosters.mjs";
import {verifyExpansionEvidence,expansionQuery} from "./january-transfer-evidence.mjs";
import {createCachedTransferSession,createTransferRequestSession} from "../../transfer-request-budget.mjs";
import {movesFrom,sameName} from "../../transfer-source.mjs";
import {draftProjectionInputs,emptyLedger,appendEvidence} from "./january-transfer-ledger.mjs";

const now="2027-01-10",slot=0,input=await monitorInputs(now);
const {clubs,people}=input,cp=c=>clubs.get(c).providerId;
const rosterEnvelope=(c,athletes)=>({team:{id:c.espnId},...(c.code==="usa.1"?{season:{year:2027,type:14628,name:"Sprint Season"}}:{}),athletes});
const ledgerBefore=await readFile(new URL("../../live-squad-data.js",import.meta.url),"utf8");
function fixture(){
 const rosters=new Map([...clubs.keys()].map(c=>[c,[]])),byKey=new Map(),moved=new Set(),responses=new Map();
 let generated=90000000,seq=1000000;
 for(const p of people.values())if(rosters.has(p.club)&&p.birth){
  const a={id:p.espnId??String(++generated),fullName:p.name,dateOfBirth:p.birth+"T00:00Z"};rosters.get(p.club).push(a);byKey.set(p.key,a);
 }
 const baseline=detectRegistrationChanges(input,rosters,{now});
 const person=(from,{tm=false,linked=false,loan=false,keys=null}={})=>[...people.values()].find(p=>p.club===from&&byKey.has(p.key)&&!moved.has(p.key)&&
  Boolean(p.loanRestricted)===loan&&(!keys||keys.has(p.key))&&!p.formerListing&&(loan||!p.rightsClub||p.rightsClub===from)&&(!tm||p.tm!=null)&&(!linked||p.espnId)&&
  !baseline.review.some(r=>r.key===p.key)&&
  ![...people.values()].some(o=>o.club===p.club&&o.key!==p.key&&sameName(p.name,[o.name,...o.aliases])));
 const transfer=(from,to,{type="Transfer",date="2027-01-08",sourceAt=null,keep=false,pick={},sourceId=null}={})=>{
  const p=person(from,pick);assert(p,"No eligible fixture identity for "+from);
  moved.add(p.key);const a=byKey.get(p.key);
  if(!keep)rosters.get(from).splice(rosters.get(from).indexOf(a),1);
  if(to)rosters.get(to).push(a);
  const record={player:{id:sourceId??++seq,name:p.name},transfers:[{date,type,teams:{out:{id:cp(from),name:from},in:{id:to?cp(to):999999,name:to??"Untracked FC"}}}]};
  const add=(club,r=record)=>{const id=cp(club);if(!responses.has(id))responses.set(id,[]);responses.get(id).push(r);};
  if(sourceAt)add(sourceAt);
  return {p,from,to,record,add,a};
 };
 const run=async({primary=[],typedRows=[],at=slot,session=null,previous=null,date=now}={})=>{
  session??=createCachedTransferSession(async id=>({response:responses.get(id)??[]}));
  await session.runPrimary(primary.map(cp));
  return verifyExpansionEvidence({input,rosters,session,typedRows,now:date,slot:at,previous});
 };
 return {rosters,responses,transfer,run,baseline,person};
}
const eligible=(r,x)=>r.eligibleEvidence.find(e=>e.key===x.p.key),held=(r,x)=>r.review.find(e=>e.key===x.p.key);

// Real draft and primary identity sets, mock data; existing-club receipts are
// reused across scopes and one extra receiving-club request covers intra-new.
{
 const f=fixture(),a=f.transfer("Arsenal","Benfica",{pick:{tm:true},sourceAt:"Arsenal"}),b=f.transfer("Ajax Amsterdam","Manchester United",{sourceAt:"Manchester United",type:"Free"}),c=f.transfer("FC Porto","PSV Eindhoven",{sourceAt:"PSV Eindhoven"});
 const results=await f.run({primary:["Arsenal","Manchester United"],typedRows:[{tm_id:String(a.p.tm),from_club:a.from,to_club:a.to,fee_type:"permanent",fee_eur:"1234567"}]});
 assert.equal(results.active,false);assert.equal(results.checkedRosters,208);
 assert.equal(eligible(results,a).feeEur,1234567);assert.equal(eligible(results,b).feeEur,0);assert.equal(eligible(results,c).feeEur,null);
 assert.deepEqual(results.plannedExpansionClubIds,[cp(c.to)]);
 for(const x of [a,b,c]){
  const ev=eligible(results,x);assert.equal(ev.key,x.p.key);assert.equal(ev.from,x.from);assert.equal(ev.to,x.to);
  assert.equal(ev.registrationSources.length,2);assert.equal(ev.effective,"2027-01-08");assert(!held(results,x));
 }
 // Same actual path, complete cached roster data from all 208 teams.
 const tmp=await mkdtemp(join(tmpdir(),"sys-expansion-evidence-"));
 try{
  await Promise.all([...clubs.values()].map(c=>writeFile(join(tmp,"roster-"+c.espnId+".json"),JSON.stringify(rosterEnvelope(c,f.rosters.get(c.club))))));
  for(const [id,response] of f.responses)await writeFile(join(tmp,"api-"+id+".json"),JSON.stringify({response}));
  const scanned=await collectMonitor({now,cache:tmp});
  const session=createCachedTransferSession(async id=>JSON.parse(await readFile(join(tmp,"api-"+id+".json"),"utf8")));
  await session.runPrimary([cp("Arsenal"),cp("Manchester United")]);
  const offline=await verifyExpansionEvidence({...scanned,session,now,slot,typedRows:[]});
  assert.equal(offline.checkedRosters,208);assert.equal(offline.eligibleEvidence.length,3);assert.equal(offline.primaryAttempts+offline.expansionAttempts,0);
 }finally{await rm(tmp,{recursive:true,force:true});}
}

// A5.7e: every directed European route, with distinct permanent/free source
// classification, actual draft identities and the inactive ledger projector.
{
 const context=await draftProjectionInputs();
 const routes=[
  ["Arsenal","Benfica"],["Benfica","Arsenal"],
  ["Manchester United","Ajax Amsterdam"],["Ajax Amsterdam","Manchester United"],
  ["FC Porto","PSV Eindhoven"],["PSV Eindhoven","FC Porto"],
  ["FC Porto","Benfica"],["Ajax Amsterdam","PSV Eindhoven"]
 ];
 for(const [from,to] of routes)for(const type of ["Transfer","Free"]){
  const f=fixture(),primary=[from,to].filter(c=>!clubs.get(c).expansion),sourceAt=primary[0]??to;
  const x=f.transfer(from,to,{type,sourceAt,pick:{tm:true}});
  const fee=type==="Free"?0:1234567;
  const r=await f.run({primary,typedRows:[{tm_id:String(x.p.tm),from_club:from,to_club:to,fee_type:type==="Free"?"free":"permanent",fee_eur:String(fee)}]});
  const ev=eligible(r,x);
  assert(ev,from+" → "+to+": "+JSON.stringify(held(r,x)));
  assert.equal(ev.kind,type==="Free"?"free":"permanent");assert.equal(ev.feeEur,fee);
  const staged=appendEvidence({context,ledger:emptyLedger(context.profile),primaryEvents:[],report:r,now});
  assert.equal(staged.staged.length,1,JSON.stringify(staged.held));
  assert.equal(staged.ledger.active,false);assert.equal(staged.ledger.events[0].key,x.p.key);
  assert.equal(staged.projection.fees.get(from)??0,fee);
  assert.equal(staged.projection.fees.get(to)??0,-fee||0);
  const replay=appendEvidence({context,ledger:staged.ledger,primaryEvents:[],report:r,now});
  assert.equal(replay.duplicate.length,1);assert.deepEqual(replay.ledger,staged.ledger);
 }
 console.log("PASS 16 European permanent/free cases: both directions for each cross-cohort pair, within both new European leagues; staging, replay and fee balances");
}
// The evidence window itself must never admit an observation before opening
// or after the bounded deadline-week rehearsal.
for(const date of ["2026-12-30","2027-02-09"]){
 const f=fixture();await assert.rejects(()=>f.run({date}),/Outside January/);
}
{
 const f=fixture(),x=f.transfer("Benfica","Arsenal",{sourceAt:"Arsenal"});
 // Supply an unsupported, known third-party rights holder in memory only.
 // This cannot be inferred from a registration or transfer receipt.
 const old=x.p.rightsClub;
 try{
  x.p.rightsClub="FC Porto";
  const r=await f.run({primary:["Arsenal"]});
  assert(!eligible(r,x));assert.match(held(r,x).reason,/rights club/);
 }finally{x.p.rightsClub=old;}
}

// A historical season can be scanned for comparison, but cannot take
// part in a January typed-evidence session, even with a synthetic ledger.
{
 const f=fixture(),historical=await monitorInputs(now,"2026");
 const session=createCachedTransferSession(async()=>({response:[]}));
 await session.runPrimary([]);
 await assert.rejects(()=>verifyExpansionEvidence({input:historical,rosters:f.rosters,session,typedRows:[],now,slot}),/requires the MLS Sprint Season/);
 const absence=f.transfer("LAFC",null,{pick:{linked:true},sourceAt:"LAFC"});
 const r=await f.run();assert.match(held(r,absence).reason,/offseason rights/);
 assert.deepEqual(r.plannedExpansionClubIds,[]);
}

// Cross-scope priority, use the changed expansion side if primary source
// doesn't yet list the move, enforce two additional distinct clubs per run.
{
 const f=fixture(),a=f.transfer("Arsenal","Benfica",{sourceAt:"Benfica"}),b=f.transfer("Ajax Amsterdam","Manchester United",{sourceAt:"Ajax Amsterdam"});
 const c=f.transfer("FC Porto","PSV Eindhoven",{sourceAt:"PSV Eindhoven"}),d=f.transfer("Sporting CP","AZ Alkmaar",{sourceAt:"AZ Alkmaar"});
 const report=detectRegistrationChanges(input,f.rosters,{now}),planned=expansionQuery({report,input,replies:new Map([[cp("Arsenal"),[]]]),slot});
 assert.deepEqual(new Set(planned),new Set([cp(a.to),cp(b.from)]));
 let attempts=[],used=0,clock=Date.parse("2027-01-10T18:11:00Z");
 const session=createTransferRequestSession({mode:"scheduled",clock:()=>new Date(clock),sleep:async ms=>{clock+=ms;},transport:{
  status:async()=>({limit:100,used,minute:9}),
  club:async id=>{attempts.push(id);used++;return {limit:100,used,minute:9,moves:movesFrom(f.responses.get(id)??[],"2026-12-30")};}
 }});
 const r=await f.run({primary:["Arsenal"],session});assert.equal(r.primaryAttempts,1);assert.equal(r.expansionAttempts,2);
 assert.deepEqual(new Set(attempts.slice(1)),new Set(planned));assert.equal(r.eligibleEvidence.length,2);
 for(const x of [c,d])assert.match(held(r,x).reason,/quota or query priority/);
}

// Unresolved identity rows alone do not even initialize the provider status.
{
 const f=fixture(),a=f.transfer("Ajax Amsterdam","Arsenal",{keep:true,sourceAt:"Arsenal"});
 let statusCalls=0;
 const session=createTransferRequestSession({mode:"scheduled",clock:()=>new Date("2027-01-10T18:11:00Z"),transport:{
  status:async()=>{statusCalls++;throw Error("Must not ask for quota");},
  club:async()=>{throw Error("Must not ask for transfers");}
 }});
 const r=await f.run({session});
 assert.match(held(r,a).reason,/Origin still/);assert.equal(r.plannedExpansionClubIds.length,0);assert.equal(statusCalls,0);
}
// Overloaded cross-scope groups rotate between slots rather than always
// spending both requests on the same first two unresolved rows.
{
 const f=fixture(),a=f.transfer("Arsenal","Benfica"),b=f.transfer("Ajax Amsterdam","Manchester United"),c=f.transfer("FC Porto","Chelsea"),d=f.transfer("Sporting CP","Villarreal CF");
 const report=detectRegistrationChanges(input,f.rosters,{now});
 const planned=new Set([0,1].flatMap(slot=>expansionQuery({report,input,replies:new Map(),slot})));
 assert.deepEqual(planned,new Set([cp(a.to),cp(b.from),cp(c.from),cp(d.from)]));
}

// Contradictory source types on two different club replies. The additional
// club was requested for another move, not just to re-query an existing one.
{
 const f=fixture(),a=f.transfer("Arsenal","Benfica",{sourceAt:"Arsenal"}),b=f.transfer("Benfica","Manchester United",{sourceAt:"Benfica"});
 const conflicting=structuredClone(a.record);conflicting.transfers[0].type="Loan";a.add("Benfica",conflicting);
 const r=await f.run({primary:["Arsenal","Manchester United"]});assert.match(held(r,a).reason,/conflicting/);assert(eligible(r,b));
}

// Same reply repeated on both sides, fee/type validation and date boundaries.
{
 const f=fixture(),a=f.transfer("Arsenal","Ajax Amsterdam",{pick:{tm:true},sourceAt:"Arsenal",date:"2026-12-31"});
 const b=f.transfer("Ajax Amsterdam","Chelsea",{pick:{tm:true},sourceAt:"Chelsea"}),c=f.transfer("Ajax Amsterdam","Villarreal CF",{sourceAt:"Ajax Amsterdam",date:"2027-01-15"});
 const duplicate=structuredClone(a.record);a.add("Ajax Amsterdam",duplicate);
 const r=await f.run({primary:["Arsenal","Chelsea","Villarreal CF"],typedRows:[
  {tm_id:String(a.p.tm),from_club:a.from,to_club:"Ajax",fee_type:"permanent",fee_eur:""},
  {tm_id:String(b.p.tm),from_club:"Ajax",to_club:b.to,fee_type:"loan",fee_eur:"1"}
 ]});
 assert.equal(eligible(r,a).sourceDate,"2026-12-31");assert.equal(eligible(r,a).effective,"2027-01-01");assert.equal(eligible(r,a).feeEur,null);
 assert.match(held(r,b).reason,/disagrees/);assert.match(held(r,c).reason,/future/);
}

// No automatic MLS entry, intra-MLS move or outbound authorization. Existing
// known loans and new loan/recall events remain held even with exact rosters.
for(const [from,to,type,pick,pattern] of [
 ["Arsenal","San Diego FC","Transfer",{},/MLS receiver/],
 ["LAFC","Manchester United","Transfer",{},/MLS departure/],
 ["Inter Miami CF","San Diego FC","Free",{},/MLS receiver/],
 ["Ajax Amsterdam","Arsenal","Loan",{},/Loan or loan return/],
 ["Benfica","Arsenal","Return from loan",{},/Loan or loan return/],
 ["Benfica","Arsenal","Transfer",{loan:true},/Loan or loan return/]
]){
 const f=fixture(),x=f.transfer(from,to,{type,pick,sourceAt:clubs.get(from).expansion?from:to});
 // Both-new route preference is destination; make receipt available there too.
 x.add(clubs.get(to).expansion?to:from);
 const r=await f.run();assert(!eligible(r,x));assert.match(held(r,x).reason,pattern);assert(held(r,x).typedEvidence);
}

// Known absence, unknown destination, dual origins, stale MLS rows, malformed
// source identities, invalid dates and unavailable origin all stop admission.
{
 const f=fixture(),a=f.transfer("Ajax Amsterdam",null,{pick:{linked:true},sourceAt:"Ajax Amsterdam"}),b=f.transfer("FC Porto","Arsenal",{keep:true,sourceAt:"Arsenal"});
 const r=await f.run({primary:["Arsenal"]});assert.match(held(r,a).reason,/untracked destination/);assert.equal(held(r,a).reportedDestination,"Untracked FC");assert.match(held(r,b).reason,/Origin still/);assert.equal(r.eligibleEvidence.length,0);
}
for(const mode of ["missing-origin","missing-dob","bad-dob","bad-id","bad-date","early"]){
 const f=fixture(),x=f.transfer("Arsenal","Benfica",{sourceAt:"Arsenal",date:mode==="bad-date"?"2027-01-32":mode==="early"?"2026-12-30":"2027-01-08"});
 if(mode==="missing-origin")f.rosters.set("Arsenal",[]);
 if(mode==="bad-dob")x.a.dateOfBirth="2000-01-01T00:00Z";
 if(mode==="missing-dob")delete x.a.dateOfBirth;
 if(mode==="bad-id")x.record.player.id=null;
 const r=await f.run({primary:["Arsenal"],previous:f.baseline});assert(!eligible(r,x));if(!["bad-dob","missing-dob"].includes(mode))assert(held(r,x));else assert(held(r,x)||r.unknown.some(a=>a.espnId===String(x.a.id)));
 if(mode==="missing-origin")assert.equal(r.checkedRosters,207);
}
// Actual shared runner: primary archive confirms a shared expansion-to-primary
// move in memory; the expansion stage sees its new registration rather than
// adding the same fee again. Two other European moves use the cached broker.
{
 const api=await loadLiveSquadInputs(),f=fixture();
 const legacy=new Set(Object.values(api.p2ExternalData.clubs).flat().filter(r=>r.tm!=null&&Number.isInteger(r.overall)).map(r=>r.key));
 const from=[...clubs.values()].find(c=>c.expansion&&c.code!=="usa.1"&&f.person(c.club,{tm:true,keys:legacy}))?.club;
 assert(from,"Need a shared legacy identity for rehearsal");
 const shared=f.transfer(from,"Manchester United",{pick:{tm:true,keys:legacy},sourceAt:"Manchester United"});
 const a=f.transfer("Arsenal","Benfica",{sourceAt:"Benfica"}),b=f.transfer("FC Porto","PSV Eindhoven",{sourceAt:"PSV Eindhoven"});
 const tmp=await mkdtemp(join(tmpdir(),"sys-expansion-runner-"));
 try{
  await Promise.all([...clubs.values()].map(c=>writeFile(join(tmp,"roster-"+c.espnId+".json"),JSON.stringify(rosterEnvelope(c,f.rosters.get(c.club))))));
  for(const c of clubs.values())await writeFile(join(tmp,"api-"+c.providerId+".json"),JSON.stringify({response:f.responses.get(c.providerId)??[]}));
  const archive="player_id,transfer_date,from_club_name,to_club_name,transfer_fee,player_name\n"+"1,2020-01-01,A,B,0,Old\n".repeat(10001)+
   [shared.p.tm,"2027-01-08",shared.from,shared.to,1000000,shared.p.name].join(",")+"\n";
  await writeFile(join(tmp,"transfers.csv.gz"),gzipSync(archive));
  await writeFile(join(tmp,"pl-transfers.csv"),"tm_id,from_club,to_club,fee_type,fee_eur,transfer_id\n"+"1,A,B,loan,,1\n".repeat(101)+
   [shared.p.tm,shared.from,shared.to,"permanent",1000000,2].join(",")+"\n");
  const cwd=new URL("../..",import.meta.url);
  const reviewFile=new URL("../../live-squad-review.json",import.meta.url);
  const readReview=()=>readFile(reviewFile,"utf8").catch(e=>{if(e.code==="ENOENT")return null;throw e;});
  const priorReview=await readReview();
  const run=(date=now)=>execFileSync(process.execPath,["refresh-live-squads.mjs",tmp,"--expansion-rehearsal"],{cwd,encoding:"utf8",env:{...process.env,LIVE_SQUAD_DATE:date,API_FOOTBALL_KEY:""},stdio:["ignore","pipe","pipe"]});
  const raw=name=>readFile(join(tmp,name),"utf8"),json=async name=>JSON.parse(await raw(name));
  const preview=()=>json("expansion-notification-preview.json"),queue=()=>json("expansion-review-queue.json"),snapshot=()=>json("expansion-roster-report.json");
  const noWatcher=output=>assert(!/LIVE_SQUAD_REVIEW |EXPANSION_SQUAD_REVIEW /.test(output));
  const output=run();
  noWatcher(output);
  const result=JSON.parse(await readFile(join(tmp,"expansion-evidence-report.json"),"utf8"));
  const saved=await readFile(join(tmp,"expansion-ledger.json"),"utf8"),events=JSON.parse(saved).events;
  assert.equal(result.checkedRosters,208);
  assert.equal(events.length,2,JSON.stringify(result.ledgerHolds));
  assert(events.some(e=>e.key===a.p.key)&&events.some(e=>e.key===b.p.key));
  assert(!result.eligibleEvidence.some(e=>e.key===shared.p.key));
  assert(!result.review.some(e=>e.key===shared.p.key));
  assert.equal((await preview()).deliver,false);
  assert.equal((await queue()).mode,"rehearsal");
  noWatcher(run());assert.equal(await raw("expansion-ledger.json"),saved);
  assert.equal((await preview()).alerts.length,0,"Stable rerun cannot generate another preview");

  // Outage followed by recovery with an unmatched listing: old observation
  // is retained and marked stale, fresh corroboration remains unavailable.
  const c=clubs.get("San Diego FC"),rosterFile=join(tmp,"roster-"+c.espnId+".json"),oldRoster=JSON.parse(await readFile(rosterFile,"utf8"));
  const initialSnapshot=await snapshot();
  await rm(rosterFile);
  noWatcher(run("2027-01-11"));
  const outage=await snapshot();
  assert.equal(outage.checkedRosters,207);assert(outage.failedClubs.includes(c.club));
  assert.deepEqual(outage.snapshot[c.club],initialSnapshot.snapshot[c.club]);
  assert.equal(outage.snapshotDates[c.club],now);assert(!outage.freshSnapshotClubs.includes(c.club));
  assert(!(await preview()).alerts.some(x=>x.from===c.club&&x.destinations.length===0&&x.reasons.every(r=>/Origin roster unavailable/.test(r))));
  const unknown={id:"999999999",fullName:"Synthetic Unknown Listing",dateOfBirth:"2005-01-20T00:00Z"};
  oldRoster.athletes.push(unknown);
  await writeFile(rosterFile,JSON.stringify(oldRoster));
  noWatcher(run("2027-01-12"));
  const recovered=await snapshot();assert.equal(recovered.checkedRosters,208);assert.equal(recovered.snapshotDates[c.club],"2027-01-12");
  const alert=(await preview()).alerts.find(x=>x.player===unknown.fullName);
  assert(alert&&alert.deliver===false&&alert.sources.includes(c.url));
  noWatcher(run("2027-01-12"));
  assert(!(await preview()).alerts.some(x=>x.notificationId===alert.notificationId));
  assert((await queue()).items.some(x=>x.id===alert.id&&x.status==="held"));

  // Simulate a previous expansion ledger record now contradicted by the
  // primary run's later confirmation (same stable key/route/date, different fee).
  const prior={key:shared.p.key,from:shared.from,to:shared.to,kind:"permanent",sourceDate:"2027-01-08",effective:"2027-01-08",
   source:"https://www.api-football.com/",registrationSources:[clubs.get(shared.from).url,clubs.get(shared.to).url],
   espnId:shared.a.id,sourcePlayerId:shared.record.player.id,feeEur:2000000,classificationSource:null,providerClubsRead:[cp(shared.from)],expansionProfile:input.version};
  prior.id=api.liveSquadModel.expansionEventId(prior);
  const oldLedger={...JSON.parse(saved),events:[...events,prior]};
  await writeFile(join(tmp,"expansion-ledger.json"),JSON.stringify(oldLedger,null,2)+"\n");
  const ledgerBytes=await raw("expansion-ledger.json"),snapshotBytes=await raw("expansion-roster-report.json");
  function blockedRun(){
   try{run("2027-01-13");assert.fail("Contradictory prefix must fail closed");}
   catch(e){assert.equal(e.status,2,e.stderr);noWatcher(e.stdout);}
  }
  blockedRun();
  const blocked=await json("expansion-evidence-report.json"),blockedPreview=await preview();
  assert(blocked.blocked);assert.equal(blocked.checkedRosters,0);assert.equal(blocked.plannedExpansionClubIds.length,0);
  assert.equal(blocked.ledgerHolds.length,1);assert.equal(blocked.ledgerHolds[0].relatedEvents.length,2);
  assert(blockedPreview.health.blocked);assert.equal(blockedPreview.alerts.length,1);
  assert.deepEqual(blockedPreview.alerts[0].feeReferencesEur,[1000000,2000000]);
  assert.equal(await raw("expansion-ledger.json"),ledgerBytes);assert.equal(await raw("expansion-roster-report.json"),snapshotBytes);
  blockedRun();assert.equal((await preview()).alerts.length,0);
  assert.equal(await raw("expansion-ledger.json"),ledgerBytes);assert.equal(await raw("expansion-roster-report.json"),snapshotBytes);
  // Guard direct calls and competing sessions; neither can write output.
  await assert.rejects(()=>validateRehearsalCache(new URL("../..",import.meta.url)),/outside the repository/);
  await assert.rejects(()=>rehearseJanuaryReview({session:{summary:()=>({mode:"scheduled"})}}),/offline-only/);
  await writeFile(join(tmp,".expansion-review.lock"),"");
  assert.throws(()=>run("2027-01-13"),e=>e.status!==0&&e.stderr.includes("locked by another rehearsal"));
  await rm(join(tmp,".expansion-review.lock"));
  assert.equal(await raw("expansion-ledger.json"),ledgerBytes);
  assert.equal(await readReview(),priorReview);
  console.log("PASS shared runner: 208 cached rosters, in-memory reconciliation, repeat dedup, outage/recovery unknown, immutable conflict freeze, cache/session guards, no published files or watcher lines");
 }finally{await rm(tmp,{recursive:true,force:true});}
}
assert.equal(await readFile(new URL("../../live-squad-data.js",import.meta.url),"utf8"),ledgerBefore);
console.log("PASS A5.7b: 208-club cached rehearsal; primary receipt reuse, two-query priority, cross-scope/intra-cohort evidence, independent source/date/fee checks, MLS/loan/unknown/partial holds; no ledger changes or real source requests.");
