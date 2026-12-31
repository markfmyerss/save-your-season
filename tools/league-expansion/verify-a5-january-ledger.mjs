import assert from "node:assert/strict";
import {draftProjectionInputs,emptyLedger,appendEvidence,projectDraft} from "./january-transfer-ledger.mjs";
const context=await draftProjectionInputs(),{model,profile,primary,external,cohorts}=context;
const now="2027-01-15",ledger=emptyLedger(profile);
const [from,to]=cohorts["liga-portugal"],mls=cohorts.mls[0],main="Arsenal";
const row=external.clubs[from].find(r=>r.position!=="GK"&&!r.expansion.loanRestricted&&!r.expansion.rightsClub);
const evidence=(fields={})=>({key:row.key,from,to,kind:"permanent",effective:"2027-01-05",sourceDate:"2027-01-05",source:"https://www.api-football.com/",feeEur:1200000,
 registrationSources:["https://site.api.espn.com/a","https://site.api.espn.com/b"],espnId:"123",sourcePlayerId:123,providerClubsRead:[1],classificationSource:null,...fields});
const stage=(es,l=ledger,p=[])=>appendEvidence({context,ledger:l,primaryEvents:p,report:{profile,active:false,date:now,eligibleEvidence:es},now});
const result=stage([evidence()]);
assert.equal(result.staged.length,1);assert.equal(ledger.events.length,0);
assert.equal(result.projection.outside.get(to)[0].row[0],row.key);
assert.equal(result.projection.fees.get(from),1200000);assert.equal(result.projection.fees.get(to),-1200000);
assert.deepEqual(JSON.parse(JSON.stringify(result.projection.outside.get(to)[0].entry)),JSON.parse(JSON.stringify(row)));
{// The tool must see the players and clubs a new career really loads.
 const {createRequire}=await import("node:module"),{makeContext}=createRequire(import.meta.url)("../../verify-career-runtime.cjs");
 const live=JSON.parse(makeContext("Arsenal",true,null,undefined,"2026-12-31T18:00:00Z").run(`JSON.stringify({version:p2OpeningVersion,cohorts:p2OpeningProfile.additionalMarketClubs,rows:Object.values(p2OpeningProfile.externalData.clubs).flat().map(r=>[r.key,r.club,r.name,r.birth,r.position,r.overall,r.recruit])})`));
 assert.equal(profile,live.version);assert.deepEqual(JSON.parse(JSON.stringify(cohorts)),live.cohorts);
 assert.deepEqual(JSON.parse(JSON.stringify(Object.values(external.clubs).flat().map(r=>[r.key,r.club,r.name,r.birth,r.position,r.overall,r.recruit]))),live.rows);}
const before=JSON.stringify(result.ledger);
assert.equal(stage([evidence()],result.ledger).duplicate.length,1);
assert.equal(stage([evidence({feeEur:2})],result.ledger).held.length,1);
assert.equal(JSON.stringify(result.ledger),before);
for(const e of [evidence({to:mls}),evidence({kind:"loan"}),evidence({key:"not-in-profile"}),evidence({to:"untracked"}),evidence({effective:"2027-01-16",sourceDate:"2027-01-16"}),evidence({feeEur:-1}),evidence({kind:"free",feeEur:100}),evidence({espnId:null})])assert.equal(stage([e]).held.length,1);
const inbound=stage([evidence({to:main})]);assert.equal(inbound.staged.length,1);
assert(inbound.projection.clubs.get(main).some(p=>p.row[0]===row.key));
const original=primary.clubs[main].find(r=>r[2]!=="GK"&&!primary.reviewedLoans.some(l=>l.activeLoan&&l.name===r[1]));
const outbound=evidence({key:original[0],from:main,to});
assert.equal(stage([outbound]).staged.length,1);
const shared={...outbound,id:"test-primary"};delete shared.sourceDate;
const priorOutbound=stage([outbound]).ledger;
const sharedLater=projectDraft({context,ledger:priorOutbound,primaryEvents:[shared],now});
assert.equal(sharedLater.events.length,1);assert.equal(sharedLater.events[0].id,shared.id);
assert.equal(sharedLater.fees.get(main),1200000);assert.equal(priorOutbound.events.length,1);
assert.throws(()=>projectDraft({context,ledger:priorOutbound,primaryEvents:[{...shared,feeEur:5}],now}),/Conflicting shared/);
const matching=stage([outbound],ledger,[shared]);assert.equal(matching.duplicate.length,1);assert.equal(matching.projection.fees.get(main),1200000);
assert.equal(stage([outbound],ledger,[{...shared,feeEur:5}]).held.length,1);
assert.equal(stage([evidence({key:original[0],from:main,to,kind:"free",feeEur:0})],ledger,[shared]).held.length,1);
// Confirmed primary moves to MLS load; a loan with no return clock does not.
assert.doesNotThrow(()=>model.expansionPrefix({...context,primaryEvents:[{...shared,to:mls}],events:[],through:now}));
assert.throws(()=>model.expansionPrefix({...context,primaryEvents:[{...shared,to:mls,kind:"loan",parent:shared.from,feeEur:null,expiry:"2027-12-31"}],events:[],through:now}),/separate review/);
assert.equal(model.expansionPrefix({...context,primaryEvents:[],events:result.ledger.events,through:"2027-01-04"}).length,0);
assert.throws(()=>model.expansionPrefix({...context,profile:"wrong",primaryEvents:[],events:result.ledger.events,through:now}),/Ineligible/);
console.log("PASS inactive expansion ledger: actual profile identities, all three European routes, immutable replay, shared fee once, conflicts and unsupported routes held, coherent prefix");
