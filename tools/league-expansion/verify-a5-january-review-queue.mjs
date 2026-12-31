// Fabricated fixtures only; never publish, schedule or notify.
import assert from "node:assert/strict";
import {updateReviewQueue} from "./january-review-queue.mjs";
import {draftProjectionInputs,appendEvidence,emptyLedger,inspectDraftProjection} from "./january-transfer-ledger.mjs";
import {retainRosterSnapshots} from "./monitor-january-rosters.mjs";
const context=await draftProjectionInputs(),{profile,primary,cohorts,external}=context;
const date="2027-01-10",later="2027-01-11";
const [from,to]=cohorts["liga-portugal"],mls=cohorts.mls[0];
const row=external.clubs[from].find(r=>r.position!=="GK"&&!r.expansion.loanRestricted&&!r.expansion.rightsClub);
const key=row.key;
const links=["https://site.api.espn.com/a","https://site.api.espn.com/b"];
const people=new Map([[key,{name:row.name}]]),clubs=new Map([[from,{url:links[0]}],[to,{url:links[1]}]]);
const pending={key,player:row.name,from,to,possibleDestinations:[to],date:null,reason:"Typed transfer response not yet available (quota or query priority)",source:links[1]};
const unknown={club:mls,espnId:"99999",name:"Synthetic Unknown",birthDate:"2004-01-01",reason:"New listing without a unique known identity",source:"https://site.api.espn.com/c"};
const outage={key:"outage-player",player:"Synthetic Outage",from:mls,to:null,possibleDestinations:[],reason:"Origin roster unavailable"};
const evidence={key,from,to,kind:"permanent",effective:"2027-01-05",sourceDate:"2027-01-05",source:"https://www.api-football.com/",feeEur:1200000,
 registrationSources:links,espnId:"123",sourcePlayerId:123,providerClubsRead:[1],classificationSource:null};
const report=(fields={})=>({schema:1,profile,active:false,date,review:[],unknown:[],checkedRosters:208,clubCount:208,failedClubs:[],...fields});
const update=(fields={},previous=null,other={})=>updateReviewQueue({previous,report:report(fields),people,clubs,...other});
const first=update({review:[pending,outage,pending],unknown:[unknown,unknown]});
assert.equal(first.queue.items.length,2);assert.equal(first.preview.alerts.length,2);
assert(first.preview.alerts.every(a=>a.deliver===false&&a.mode==="rehearsal"&&a.active===false&&a.scope==="expansion"));
assert(first.preview.alerts.find(a=>a.key===key).sources.includes(links[0]));
assert.deepEqual(first.queue,update({review:[outage,pending,pending],unknown:[unknown,unknown]}).queue);
const again=update({review:[{...pending,reason:"Transfer source has no matching move yet"}],date:later},first.queue);
assert.equal(again.preview.alerts.length,0);assert.equal(again.queue.items.length,2);
assert(again.queue.items.every(i=>i.status==="held"));
const typed={...pending,reason:"Loan or loan return requires verified owner and terms; expansion loans remain held",typedEvidence:{...evidence,kind:"loan",feeEur:null}};
const changed=update({review:[typed],date:later},again.queue);
assert.equal(changed.preview.alerts.length,1);assert.equal(changed.preview.alerts[0].change,"material-change");
assert(changed.preview.alerts[0].kinds.includes("loan"));
assert(changed.preview.alerts[0].effectiveDates.includes(evidence.effective));
assert(changed.preview.alerts[0].verify.some(s=>s.includes("parent/borrower")));
assert.equal(update({review:[pending],date:later},changed.queue).preview.alerts.length,0);
// Multiple sources/holds for same known player/origin are a single case,
// not competing notifications. New source facts are retained as unconfirmed.
const combined=update({review:[typed]},first.queue,{ledgerHolds:[{evidence,reason:"Conflicts with immutable expansion event"}]});
assert.equal(combined.preview.alerts.length,1);
assert.equal(combined.queue.items.filter(i=>i.key===key).length,1);
const sourceMove={...evidence,effective:null,kind:"free",sourcePlayerId:789};
const typeConflict={...pending,reason:"Transfer type is missing or conflicting in the source",reportedMoves:[sourceMove,{...sourceMove,kind:"loan"}]};
const conflict=update({review:[typeConflict]},first.queue);
assert.deepEqual(conflict.preview.alerts[0].kinds,["free","loan"]);
assert.equal(update({review:[{...typeConflict,reportedMoves:typeConflict.reportedMoves.slice().reverse()}]},conflict.queue).preview.alerts.length,0);
const nextRoute={...pending,to:mls,possibleDestinations:[mls]};
const reroute=update({review:[nextRoute]},first.queue);
assert.equal(reroute.preview.alerts.length,1);assert.deepEqual(reroute.preview.alerts[0].destinations,[to,mls].sort());
assert.throws(()=>update({date:"2027-01-09"},first.queue),/Invalid inactive/);
assert.throws(()=>update({}, {...first.queue,profile:"wrong"}),/Invalid inactive/);
assert.throws(()=>update({}, {...first.queue,active:true}),/Invalid inactive/);
// A validated matching prefix can stop repeat reviews without activating or
// releasing a player. Missing observations alone or conflicting facts cannot.
const staged=appendEvidence({context,ledger:emptyLedger(profile),primaryEvents:[],now:date,report:report({eligibleEvidence:[evidence]})});
assert.equal(staged.staged.length,1);
const closed=update({},first.queue,{projection:staged.projection});
assert.equal(closed.queue.items.find(i=>i.key===key).status,"ledger-recorded-inactive");
assert.equal(closed.queue.items.find(i=>i.key===null).status,"held");
assert.equal(closed.preview.alerts.length,0);
assert.equal(update({date:later},changed.queue,{projection:staged.projection}).queue.items.find(i=>i.key===key).status,"held");
assert.equal(update({},reroute.queue,{projection:staged.projection}).queue.items.find(i=>i.key===key).status,"held");
assert.equal(update({},conflict.queue,{projection:staged.projection}).queue.items.find(i=>i.key===key).status,"held");
// Primary/expansion shared conflict is recorded with exact evidence, not
// bypassed. An identical primary transfer has one projected fee.
const primaryCopy={...evidence,id:"synthetic-primary"};
const before=JSON.stringify(staged.ledger);
const ok=inspectDraftProjection({context,ledger:staged.ledger,primaryEvents:[primaryCopy],now:date});
assert.equal(ok.ledgerHolds.length,0);assert.equal(ok.projection.events.length,1);
const bad=inspectDraftProjection({context,ledger:staged.ledger,primaryEvents:[{...primaryCopy,feeEur:42}],now:date});
assert.equal(bad.projection,null);assert.equal(bad.ledgerHolds.length,1);
assert.equal(bad.ledgerHolds[0].relatedEvents.length,2);assert.equal(JSON.stringify(staged.ledger),before);
const blocked=update({blocked:true,checkedRosters:0},closed.queue,{ledgerHolds:bad.ledgerHolds});
assert.equal(blocked.preview.health.blocked,true);assert.equal(blocked.preview.alerts.length,1);
assert.equal(blocked.queue.items.find(i=>i.key===key).status,"held");
assert.equal(update({blocked:true},blocked.queue,{ledgerHolds:bad.ledgerHolds}).preview.alerts.length,0);
// Snapshot preservation including season rollover: carry observation only,
// never claim fresh coverage and never compare old season as current.
const ids=Array.from({length:11},(_,i)=>String(i+1));
const full={profile,active:false,date,rosterSeasons:{[from]:"2026",[mls]:"2026"},snapshot:{[from]:ids,[mls]:ids},checkedRosters:2,failedClubs:[]};
const kept=retainRosterSnapshots({...full,date:later,snapshot:{[from]:ids},rosterSeasons:{...full.rosterSeasons,[mls]:"2027"},checkedRosters:1,failedClubs:[mls]},full);
assert.deepEqual(kept.snapshot[mls],ids.slice().sort());assert.equal(kept.snapshotDates[mls],date);assert.equal(kept.snapshotSeasons[mls],"2026");
assert.equal(kept.rosterSeasons[mls],"2027");assert.deepEqual(kept.freshSnapshotClubs,[from]);assert.equal(kept.checkedRosters,1);
console.log("PASS inactive review queue: stable IDs, new/material-change previews, dedup across reports/holds, no outage flood, retained unknowns, typed facts, exact compatible ledger status, conflict freeze, season-tagged snapshots");
