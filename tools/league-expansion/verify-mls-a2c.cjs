const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),vm=require("node:vm");
const root=path.join(__dirname,"../..");
const load=f=>JSON.parse(fs.readFileSync(path.join(root,"data/league-expansion",f)));
const d=load("mls-a2c.json"),prior=[load("liga-portugal-a2a.json"),load("eredivisie-a2b.json")];
assert.equal(d.schema,1);assert.equal(d.phase,"A2C");assert.equal(d.leagueId,"mls");assert.equal(d.season,"2026");assert.equal(d.active,false);
assert.equal(d.calendar.nextCompetition,"2027 MLS Sprint Season");assert.equal(d.calendar.regularSeasonMatchesPerClub,14);assert.equal(d.calendar.formatActive,false);
const clubs=Object.values(d.clubs);
assert.equal(clubs.length,30);
for(const key of ["espnId","mlsId","optaClubId","sportecClubId"])assert.equal(new Set(clubs.map(c=>c[key])).size,30,key);
for(const conference of ["Eastern Conference","Western Conference"])assert.equal(clubs.filter(c=>c.conference2026===conference).length,15);
assert.ok(d.offseasonDecisions.length>200);assert.ok(d.offseasonMechanisms.length>100);
const sourceUrls=new Set(Object.values(d.sources).map(s=>s.url));
for(const e of [...d.offseasonDecisions,...d.offseasonMechanisms])assert.ok(sourceUrls.has(e.url));
const accepted=d.players.filter(p=>p.status==="ready-for-rating-review"),held=d.players.filter(p=>p.status==="held");
assert.equal(accepted.length+held.length,d.players.length);
const roles=new Set(["GK","DEF","MID","FWD"]),pids=new Set(prior.flatMap(d=>d.players.map(p=>p.tmId).filter(Boolean)));
const flags=new Set(["mls-year-end-decision-review","mls-offseason-rights-review","mls-official-loan-review","mls-unclassified-roster-slot","mls-roster-club-id-conflict","mls-profile-club-conflict","mls-profile-position-conflict"]);
for(const [club,c] of Object.entries(d.clubs)){
 const rows=d.players.filter(p=>p.club===club);
 assert.equal(rows.filter(p=>p.official).length,c.officialCount);
 assert.equal(rows.filter(p=>p.espn).length,c.espnCount);
 assert.ok(c.officialCount>=18);assert.ok(c.espnCount>=18);
 assert.equal(rows.filter(p=>p.status==="ready-for-rating-review").length,d.summary.clubs[club].ready);
 assert.ok(c.officialSource.includes("/clubs/")&&c.espnSource.includes("/usa.1/teams/"));
}
for(const p of d.players){
 assert.equal(p.recruit,false);assert.equal(p.ownershipStatus,"unverified");
 if(p.official){
  assert.equal(p.official.clubSportecId,d.clubs[p.club].sportecClubId);
  assert.ok(sourceUrls.has(p.official.url)||!p.official.birthDate);
  assert.ok(Array.isArray(p.official.playerCategories)&&Array.isArray(p.official.playerStatuses));
 }
 if(p.status==="ready-for-rating-review"){
  assert.ok(p.official&&p.espn&&p.matchMethod&&p.birthDate&&roles.has(p.position));
  assert.ok(p.espn.appearances>0||p.historicalSeniorEvidence?.minutes_played>0);
  assert.equal(p.flags.length,0);
  assert.ok(p.espn.defaultTeamId===null||p.espn.defaultTeamId===d.clubs[p.club].espnId);
  assert.equal(p.official.position,p.espn.position);
  assert.ok(p.official.rosterCategory);
  assert.ok(!p.official.onLoan&&!p.official.playerStatuses.includes("Loaned Out"));
  assert.ok(!p.offseasonEvidence.some(e=>e.hold)&&!p.offseasonMechanismEvidence.length);
 }else assert.ok(p.flags.length);
 if(p.priorCohortConflicts.length||p.tmId&&pids.has(p.tmId))assert.ok(p.flags.includes("cross-expansion-identity-review")&&p.status==="held");
 if(p.flags.some(f=>flags.has(f)))assert.equal(p.status,"held");
 if(p.official?.onLoan||p.official?.playerStatuses.includes("Loaned Out"))assert.ok(p.flags.includes("mls-official-loan-review"));
 if(p.offseasonEvidence.some(e=>e.hold))assert.ok(p.flags.includes("mls-year-end-decision-review"));
 if(p.offseasonMechanismEvidence.length)assert.ok(p.flags.includes("mls-offseason-rights-review"));
 if(p.datedValuation)assert.ok(p.datedValuation.date<=d.asOf);
 if(p.historicalSeniorEvidence)assert.ok(p.historicalSeniorEvidence.date<=d.asOf);
 if(p.preserveExistingKey)assert.ok(p.existing.some(e=>e.key===p.preserveExistingKey&&e.club===p.club));
}
for(const field of ["candidateId","tmId"]){
 const ids=accepted.map(p=>p[field]).filter(Boolean);assert.equal(new Set(ids).size,ids.length,field);
}
for(const name of ["Matt Turner","Santiago Moreno"]){
 const row=d.players.find(p=>p.name===name&&p.official&&p.espn);assert.ok(row,name);assert.equal(row.status,"held");assert.ok(row.offseasonEvidence.some(e=>e.loanFrom));
}
const pending=vm.runInNewContext(fs.readFileSync(path.join(root,"league-world.js"),"utf8")+"\n({ready:leagueDefinition('mls').marketReady,world:worldActiveLeagues.length,format:leagueDefinition('mls').fixtureFormat,fixtures:leagueDefinition('mls').fixtureCount})");
assert.equal(pending.ready,false);assert.equal(pending.world,7);assert.equal(pending.format,"mls-transition");assert.equal(pending.fixtures,null);
assert.equal(d.summary.status["ready-for-rating-review"],accepted.length);assert.equal(d.summary.status.held,held.length);
console.log(JSON.stringify({clubs:clubs.length,official:d.players.filter(p=>p.official).length,espn:d.players.filter(p=>p.espn).length,matched:d.players.filter(p=>p.official&&p.espn).length,ready:accepted.length,held:held.length,existingKeys:d.players.filter(p=>p.preserveExistingKey).length,readyWithDatedValue:accepted.filter(p=>p.datedValuation).length,goalkeeperGateHolds:Object.entries(d.summary.clubs).filter(([,c])=>c.readyGK<2).map(([c])=>c),yearEndDecisions:d.offseasonDecisions.length,offseasonMechanismEntries:d.offseasonMechanisms.length,marketActivated:false},null,2));
