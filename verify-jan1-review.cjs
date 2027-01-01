const assert=require("node:assert/strict"),{makeContext}=require("./verify-career-runtime.cjs");
const ctx=makeContext("Genoa CFC",true,null,__dirname,"2027-01-20T18:00:00Z");
const run=ctx.run;
const cases=[
 ["sscnapoli:lorenzolucca","Genoa CFC","SSC Napoli"],
 ["fclorient:formosemendy","Angers SCO","FC Lorient"],
 ["lincolncity:chiedozieogbene","Ipswich Town",null],
 ["stadebrestois29:djyliannguessan","Liverpool",null],
 ["fcandorra:marcdomenech","Atlético Madrileño","Mallorca"],
 ["fcandorra:hugolopez","FC Andorra",null]
];
for(const [key,club,parent] of cases){
 const id=JSON.stringify(key),entry=JSON.stringify(club);
 assert.equal(run(`p2KeyIndex.get(${id}).club`),club,key);
 const loan=run(`startingLoanRegistry().find(x=>x.player?.p2OpeningKey===${id})?.parent??null`);
 assert.equal(loan,parent,key+" loan parent");
 assert.equal(run(`marketPlayers.filter(x=>x.p2OpeningKey===${id}&&x.club===${entry}).length`),1,key+" unique market entry");
}
assert.equal(run('liveSquadEdit({p2OpeningKey:"sscnapoli:lorenzolucca"}).loan.purchaseOptionEur'),30000000);
assert.equal(run('liveSquadBudgetDelta("Liverpool")'),0);
assert.equal(run('liveSquadBudgetDelta("Genoa CFC")'),0);
assert.equal(run('liveSquadEdit({p2OpeningKey:"fclorient:formosemendy"}).event.sourceDate'),null);
assert.equal(run('liveSquadEdit({p2OpeningKey:"fcandorra:marcdomenech"}).event.sourceDate'),"2026-08-22");
const before=makeContext("Arsenal",true,null,__dirname,"2026-12-30T00:00:00Z").run;
assert.equal(before('liveSquadEvents.some(e=>e.id==="owner:2027-01-01:chiedozieogbene")'),false);
console.log("PASS five owner-reviewed moves, loan parents and purchase-option metadata, budget handling, unknown date, rejected identity and date cutoff");
