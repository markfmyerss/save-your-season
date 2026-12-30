const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict"),vm=require("node:vm");
const root=path.join(__dirname,"../.."),dir=path.join(root,"data/league-expansion");
const read=f=>JSON.parse(fs.readFileSync(path.join(dir,f)));
const sha=f=>crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const d=read("identity-reconciliation-a2d.json"),cohorts=["liga-portugal-a2a.json","eredivisie-a2b.json","mls-a2c.json"].map(read);
assert.equal(d.schema,1);assert.equal(d.phase,"A2D");assert.equal(d.active,false);
for(const [f,h] of Object.entries(d.sourceDrafts))assert.equal(sha(path.join(dir,f)),h);
for(const [f,h] of Object.entries(d.existingCatalogueHashes))assert.equal(sha(path.join(root,f)),h);
const prior=new Map(cohorts.flatMap(c=>c.players.map(p=>[p.candidateId,{...p,leagueId:c.leagueId}])));
const people=new Map(d.people.map(p=>[p.personKey,p])),obs=new Map(d.observations.map(o=>[o.candidateId,o]));
assert.equal(prior.size,2547);assert.equal(obs.size,prior.size);assert.equal(d.observations.length,obs.size);
assert.equal(people.size,d.people.length);assert.equal(people.size,2543);
assert.equal(d.people.filter(p=>p.candidateIds.length>1).length,4);
const source=f=>{const raw=fs.readFileSync(path.join(root,f),"utf8");return JSON.parse(raw.slice(raw.indexOf("={")+1,raw.lastIndexOf(";")));};
const base=source("p2-opening-data.js"),ext=source("p2-external-data.js");
const original=new Map([...Object.entries(base.clubs).flatMap(([club,rows])=>rows.map(p=>[p[0],{club,kind:"primary"}])),
 ...base.denied.map(p=>[p[1],{club:p[0],kind:"denied"}]),
 ...Object.entries(ext.clubs).flatMap(([club,rows])=>rows.map(p=>[p.key,{club,kind:"external"}]))]);
const sourceUrls=new Set([...Object.values(d.sources),...cohorts.flatMap(c=>Object.values(c.sources))].map(s=>s.url));
const seenCandidate=new Set(),tm=new Set(),espn=new Set(),ready=new Set();
const roles=new Set(["GK","DEF","MID","FWD"]);
for(const p of people.values()){
 assert.equal(p.recruit,false);assert.ok(p.marketHoldReasons.includes("not-activated"));
 if(p.tmId&&p.identityState!=="conflict"){assert.ok(!tm.has(p.tmId));tm.add(p.tmId);}
 for(const id of p.espnIds){assert.ok(!espn.has(id));espn.add(id);}
 for(const e of p.existingKeys){assert.deepEqual({club:e.club,kind:e.kind},original.get(e.key));}
 if(p.existingKeys.length===1&&p.identityState!=="conflict")assert.equal(p.personKey,p.existingKeys[0].key);
 for(const id of p.candidateIds){assert.ok(prior.has(id));assert.ok(!seenCandidate.has(id));seenCandidate.add(id);assert.equal(obs.get(id).personKey,p.personKey);}
 const candidates=p.candidateIds.map(id=>obs.get(id));
 const accepted=candidates.filter(x=>x.ratingStatus==="ready-for-rating-review");
 assert.ok(accepted.length<=1);
 assert.equal(p.ratingStatus==="ready-for-rating-review",accepted.length===1);
 if(accepted.length){
  const o=accepted[0],r=prior.get(o.candidateId);assert.ok(o.canonicalCurrent);assert.equal(p.registeredClub,o.observedClub);assert.equal(o.ratingFlags.length,0);assert.ok(p.birthDate&&roles.has(o.position));
  assert.ok(!p.existingKeys.some(e=>e.kind==="primary"||e.kind==="denied"));
  const proof=r.espn?.appearances>0||r.historicalSeniorEvidence?.minutes_played>0||o.evidence.some(e=>["prior-competitive-appearance","parent-club-senior-appearance"].includes(e.type));
  assert.ok(proof,"No confirmed senior proof "+p.name);
  assert.ok(r.official&&r.espn||o.evidence.some(e=>["prior-competitive-appearance","parent-club-senior-appearance"].includes(e.type)));
  ready.add(p.personKey);
 }
 if(p.loan){assert.equal(p.loan.ordinaryTransferBlocked,true);assert.ok(p.marketHoldReasons.includes("loan-no-ordinary-sale"));assert.equal(p.marketDisposition,"loan-restricted");if(p.loan.owner)assert.notEqual(p.loan.owner,p.loan.borrower);}
 if(p.documentedEvent){assert.ok(sourceUrls.has(p.documentedEvent.url));assert.ok(!p.documentedEvent.published||p.documentedEvent.published<=d.asOf);}
 if(p.contract.expiryExact){assert.equal(p.contract.expiryExact,p.documentedEvent?.endExact);assert.equal(p.contract.status,"official-announced-term");}
 if(p.contract.expiryMonth){assert.match(p.contract.expiryMonth,/^202[6-9]-\d{2}$|^203[01]-\d{2}$/);assert.equal(p.contract.expiryExact,null);assert.ok(p.contractEvidence.some(e=>e.expiryMonth===p.contract.expiryMonth&&e.club===p.registeredClub));}
 if(p.ownershipState==="reported-club-rights"){assert.equal(p.rightsClub,p.registeredClub);assert.ok(p.transactionEvidence.some(t=>t.club===p.registeredClub&&["transfer","trade"].includes(t.type)&&t.relation==="from"));}
}
assert.equal(seenCandidate.size,prior.size);
for(const o of d.observations){assert.equal(o.recruit,false);assert.equal(o.priorStatus,prior.get(o.candidateId).status);assert.deepEqual(o.priorFlags,prior.get(o.candidateId).flags);}
const p=n=>[...people.values()].find(p=>p.tmId===n);
for(const [id,owner,borrower] of [["392964","Atlanta United FC","1.FC Union Berlin"],["944181","Columbus Crew","ESTAC Troyes"],["1073378","San Diego FC","Benfica"],["74857","FC Barcelona","Ajax Amsterdam"],["425306","Olympique Lyon","New England Revolution"],["654766","Fluminense FC","FC Dallas"],["866086","Benfica","New England Revolution"],["513963","FC Twente","Real Salt Lake"]]){
 const q=p(id);assert.equal(q.loan.owner,owner);assert.equal(q.loan.borrower,borrower);assert.equal(q.ownershipState,"documented-loan");
}
for(const [id,club] of [["886747","Charlotte FC"],["1356045","Nashville SC"],["1214906","Nashville SC"]]){
 const q=p(id);assert.equal(q.registeredClub,club);assert.equal(q.candidateIds.length,2);assert.equal(q.ratingStatus,"ready-for-rating-review");
}
for(const [id,club] of [["619461","FC Lorient"],["911328","US Lecce"]]){
 const q=p(id);assert.equal(q.registeredClub,club);assert.equal(q.ratingStatus,"held");assert.ok(q.candidateIds.some(id=>obs.get(id).ratingFlags.includes("rejected-wrong-person-club-association")));
}
for(const [id,birth] of [["liga-pt:83784","2004-10-08"],["liga-pt:86031","2002-09-07"]]){
 const q=people.get(obs.get(id).personKey);assert.equal(q.birthDate,birth);assert.equal(q.registeredClub,"Gil Vicente");assert.equal(q.existingKeys.length,0);
}
for(const [id,club] of [["490362","Austin FC"],["1160854","Inter Miami CF"],["625617","Vila Nova FC"]]){
 const q=p(id);assert.equal(q.registeredClub,club);assert.equal(q.ratingStatus,"held");assert.equal(q.canonicalCandidateId,null);
}
assert.ok(d.baselineLoans.some(l=>l.tmId==="636697"&&l.owner==="Arouca"&&l.borrower==="Atlético Madrileño"));
for(const t of d.latestTracker){assert.ok(t.published<=d.asOf);for(const k of t.matchedPersonKeys)assert.ok(people.has(k));}
assert.equal(d.latestTracker.length,30);assert.equal(d.summary.trackerUnmatched,4);
assert.equal(d.transactionRegister.length,887);assert.equal(d.transactionUnparsed.length,1);
assert.equal(ready.size,d.summary.ready);assert.equal(d.summary.priorReady,1441);
const pending=vm.runInNewContext(fs.readFileSync(path.join(root,"league-world.js"),"utf8")+"\n({ready:['liga-portugal','eredivisie','mls'].every(id=>!leagueDefinition(id).marketReady),world:worldActiveLeagues.length})");
assert.equal(pending.ready,true);assert.equal(pending.world,7);
console.log(JSON.stringify({observations:obs.size,identityGroups:people.size,existingKeysReused:d.summary.existingKeysReused,duplicateGroups:d.summary.multiObservationGroups,priorReady:d.summary.priorReady,ready:ready.size,promoted:d.summary.promoted,reheld:d.summary.reheld,documentedLoans:d.people.filter(p=>p.ownershipState==="documented-loan").length,loanRelationships:d.people.filter(p=>p.loan).length,contractPeopleMatched:d.summary.contractPeopleMatched,contractMonthProxies:d.people.filter(p=>p.contract.expiryMonth).length,keeperGateHolds:Object.entries(d.summary.clubs).filter(([,c])=>c.readyGK<2).map(([club])=>club),trackerIntake:d.summary.trackerUnmatched,marketActivated:false},null,2));
