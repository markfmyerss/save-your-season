const assert=require("node:assert/strict"),{makeContext}=require("./verify-career-runtime.cjs");
const ctx=makeContext("Arsenal",true,null,__dirname,"2027-01-20T18:00:00Z"),run=ctx.run;
const cases=[
 ["realmadrid:thiagopitarch","Racing Santander","Real Madrid",75,20000000],
 ["valenciacf:ryunosukesato","Eldense","Valencia CF",70,4000000],
 ["racingsantander:juancarlosarana","Real Oviedo",null,67,1000000],
 ["exp:espn:323989","Villarreal CF",null,77,7250000],
 ["exp:tm:237244","Shanghai Shenhua",null,73,1200000],
 ["exp:tm:921533","Levante UD","FC Porto",73,4250000],
 ["exp:tm:971663","VfB Stuttgart",null,68,4250000]
];
for(const [key,club,parent,overall,value] of cases){
 const id=JSON.stringify(key);
 assert.equal(run(`p2KeyIndex.get(${id}).club`),club,key);
 assert.equal(run(`p2KeyIndex.get(${id}).overall`),overall);
 assert.equal(run(`p2KeyIndex.get(${id}).valueEur`),value);
 assert.equal(run(`startingLoanRegistry().find(x=>x.player?.p2OpeningKey===${id})?.parent??null`),parent,key+" parent");
 assert.equal(run(`marketPlayers.filter(x=>x.p2OpeningKey===${id}).length`),["exp:tm:237244","exp:tm:921533"].includes(key)?0:1,key+" market");
}
for(const [key,month] of [["racingsantander:juancarlosarana","2029-06"],["exp:espn:323989","2032-06"],["exp:tm:971663","2031-06"]]){
 assert.equal(run(`sourcePlayerContractEnd(p2OpeningPlayer(p2KeyIndex.get(${JSON.stringify(key)})))[0]`),month);
}
assert.equal(run('liveSquadEdit({p2OpeningKey:"exp:tm:921533"}).loan.purchaseOptionEur'),7000000);
assert.equal(run('liveSquadBudgetDelta("Villarreal CF")'),0);
assert.equal(run('liveSquadBudgetDelta("FC Groningen")'),0);
assert.equal(run('liveSquadEdit({p2OpeningKey:"exp:espn:323989"}).event.sourceDate'),null);
assert.equal(run('expansionLoanCommitments().some(x=>x.key==="exp:tm:971663")'),false);
const prior=makeContext("Arsenal",true,null,__dirname,"2026-12-28T18:00:00Z").run;
assert.equal(prior('liveSquadEvents.some(e=>e.id.startsWith("owner:2027-01-02:"))'),false);
const levante=makeContext("Levante UD",true,null,__dirname,"2027-01-20T18:00:00Z").run;
assert.equal(levante('snapshot.players.filter(p=>p.p2OpeningKey==="exp:tm:921533").length'),1);
console.log("PASS January 2 seven reviewed registrations, stable ratings and values, loan parents, return, expiry precision, market exclusion, no estimated fee, date cutoff");
