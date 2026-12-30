const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),vm=require("node:vm");
const root=path.join(__dirname,"../..");
const d=JSON.parse(fs.readFileSync(path.join(root,"data/league-expansion/eredivisie-a2b.json")));
assert.equal(d.schema,1);assert.equal(d.leagueId,"eredivisie");assert.equal(d.season,"2026/27");assert.equal(d.active,false);
assert.equal(Object.keys(d.clubs).length,18);assert.equal(new Set(Object.values(d.clubs).map(c=>c.espnId)).size,18);
assert.equal(new Set(Object.values(d.clubs).map(c=>c.eredivisieId)).size,18);
const roles=new Set(["GK","DEF","MID","FWD"]),accepted=d.players.filter(p=>p.status==="ready-for-rating-review"),held=d.players.filter(p=>p.status==="held");
assert.equal(accepted.length+held.length,d.players.length);
for(const [club,c] of Object.entries(d.clubs)){
 const rows=d.players.filter(p=>p.club===club);
 assert.equal(rows.filter(p=>p.official).length,c.officialCount);
 assert.equal(rows.filter(p=>p.espn).length,c.espnCount);
 assert.equal(c.officialCount>=18,true);assert.equal(c.espnCount>=18,true);
 assert.equal(rows.filter(p=>p.status==="ready-for-rating-review").length,d.summary.clubs[club].ready);
 // Missing proof must remain held; no arbitrary minimum in a source audit.
 assert.ok(c.officialSource.startsWith("https://eredivisie.com/"));
 assert.ok(c.espnSource.includes("/ned.1/teams/"));
}
for(const p of d.players){
 assert.equal(p.recruit,false);assert.equal(p.ownershipStatus,"unverified");
 if(p.status==="ready-for-rating-review"){
  assert.ok(p.official&&p.espn&&p.matchMethod&&p.birthDate&&roles.has(p.position));
  assert.ok(p.espn.appearances>0||p.historicalSeniorEvidence?.minutes_played>0);
  assert.equal(p.flags.length,0);
  assert.equal(p.espn.defaultTeamId===null||p.espn.defaultTeamId===d.clubs[p.club].espnId,true);
  assert.equal(p.official.position,p.espn.position);
 }else assert.ok(p.flags.length);
 if(p.datedValuation)assert.ok(p.datedValuation.date<=d.asOf);
 if(p.historicalSeniorEvidence)assert.ok(p.historicalSeniorEvidence.date<=d.asOf);
 if(p.preserveExistingKey)assert.ok(p.existing.some(e=>e.key===p.preserveExistingKey&&e.club===p.club));
 if(p.flags.includes("cross-catalogue-club-conflict"))assert.equal(p.status,"held");
}
for(const field of ["candidateId","tmId"]){
 const ids=accepted.map(p=>p[field]).filter(Boolean);assert.equal(new Set(ids).size,ids.length,field);
}
const portugal=JSON.parse(fs.readFileSync(path.join(root,"data/league-expansion/liga-portugal-a2a.json")));
const pids=new Set(portugal.players.map(p=>p.tmId).filter(Boolean));
const sourceUrls=new Set(Object.values(d.sources).map(s=>s.url));
for(const p of d.players){
 if(p.priorCohortConflicts.length||p.tmId&&pids.has(p.tmId)){
  assert.ok(p.flags.includes("cross-expansion-identity-review"));assert.equal(p.status,"held");
 }
 if(p.official)assert.ok(sourceUrls.has(p.official.url)||!p.official.birthDate);
}
const raw=fs.readFileSync(path.join(root,"p2-external-data.js"),"utf8");const canonical=JSON.parse(raw.slice(raw.indexOf("={")+1,raw.lastIndexOf(";")));
for(const club of ["AZ Alkmaar","Ajax Amsterdam","FC Twente","Feyenoord Rotterdam","NEC Nijmegen","PSV Eindhoven"]){
 assert.ok(d.clubs[club]&&canonical.clubs[club]);
}
const loan=d.players.find(p=>p.tmId==="74857"&&p.club==="Ajax Amsterdam");assert.equal(loan.status,"held");assert.ok(loan.flags.includes("documented-current-loan-review"));assert.equal(loan.currentEvidence.loanFrom,"FC Barcelona");assert.ok(sourceUrls.has(loan.currentEvidence.source));
const pending=vm.runInNewContext(fs.readFileSync(path.join(root,"league-world.js"),"utf8")+"\n({ready:leagueDefinition('eredivisie').marketReady,world:worldActiveLeagues.length})");
assert.equal(pending.ready,false);assert.equal(pending.world,7);
assert.equal(d.summary.status["ready-for-rating-review"],accepted.length);assert.equal(d.summary.status.held,held.length);
console.log(JSON.stringify({clubs:Object.keys(d.clubs).length,official:d.players.filter(p=>p.official).length,espn:d.players.filter(p=>p.espn).length,matched:d.players.filter(p=>p.official&&p.espn).length,ready:accepted.length,held:held.length,existingKeys:d.players.filter(p=>p.preserveExistingKey).length,readyWithDatedValue:accepted.filter(p=>p.datedValuation).length,goalkeeperGateHolds:Object.entries(d.summary.clubs).filter(([,c])=>c.readyGK<2).map(([c])=>c),marketActivated:false},null,2));
