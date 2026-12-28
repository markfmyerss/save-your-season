import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {TextEncoder,TextDecoder} from "node:util";
const context=vm.createContext({console,TextEncoder,TextDecoder,btoa,atob});
for(const name of ["league-world","league-data","la-liga-data","continental-league-data","second-tier-data","champions-data","europa-data","conference-data","career-archive-codec","champions-league","european-performance","european-qualification"]){
  if(name==="champions-league")vm.runInContext("const clubBranding={},clubCrestUrls={},p2ExternalEnabled=false;",context);
  const path=fs.existsSync(name+".js")?name+".js":"../"+name+".js";
  vm.runInContext(fs.readFileSync(path,"utf8"),context,{filename:name+".js"});
}
vm.runInContext(`
const rankings=Object.fromEntries(Object.entries({"premier-league":startingTable,"la-liga":laLigaData.table,...Object.fromEntries(Object.entries(continentalLeagueData).map(([k,v])=>[k,v.table]))}).map(([k,v])=>[k,v.map(r=>worldCanonicalClub(r[0]))]));
const association=Object.fromEntries(Object.entries(rankings).flatMap(([id,c])=>c.map(n=>[n,id])));
for(const [id,v] of Object.entries(secondTierLeagueData))for(const row of v.table)association[worldCanonicalClub(row[0])]=worldTopFlight(id);
const opening=Object.fromEntries(europeanKeys.map(k=>[k,newChampionsSeason("1900-01-01",k)]));
const template=Object.fromEntries(europeanKeys.map(k=>[k,opening[k].clubs]));
`,context);
const run=s=>vm.runInContext(s,context);
const data=s=>JSON.parse(JSON.stringify(run(s)));
assert.equal(run('epsLeagueBonus("champions",1)'),96);
assert.equal(run('epsLeagueBonus("champions",24)'),50);
assert.equal(run('epsLeagueBonus("champions",25)'),48);
assert.equal(run('epsLeagueBonus("europa",1)'),48);
assert.equal(run('epsLeagueBonus("europa",24)'),2);
assert.equal(run('epsLeagueBonus("europa",25)'),0);
assert.equal(run('epsLeagueBonus("conference",1)'),32);
assert.equal(run('epsLeagueBonus("conference",8)'),18);
assert.equal(run('epsLeagueBonus("conference",9)'),16);
assert.equal(run('epsLeagueBonus("conference",24)'),1);
assert.equal(run('epsLeagueBonus("conference",25)'),0);
assert.equal(run('calculateEuropeanPerformance(opening,association,2026).status'),"unavailable");
const real=data('calculateEuropeanPerformance(Object.fromEntries(europeanKeys.map(k=>[k,newChampionsSeason("2026-12-28",k)])),association,2026)');
assert.equal(real.status,"provisional");
assert.equal(real.awards.length,2);
assert.ok(real.played>0);
console.log("Opening race:",real.ranking.map(r=>[r.id,r.clubs,r.units/8,r.coefficient]));
// Complete every actual fixture and each subsequent knockout round.
run(`
for(const key of europeanKeys){
 const state=opening[key];
 for(const stage of Object.keys(championsStageNames)){
   for(const row of state.fixtures.filter(r=>r[5]===stage)){
     state.matches[row[4]]={homeGoals:1,awayGoals:1,penalties:row[1]};
     if(row[6])state.ties[row[6]].winner=row[1];
   }
   championsProgress(state);
 }
}
`);
const final=data('calculateEuropeanPerformance(opening,association,2026)');
assert.equal(final.status,"final");
assert.equal(final.played,144*2+108+45*3);
assert.equal(final.awards.length,2);
assert.ok(final.ranking.every(r=>r.coefficient===Math.floor(r.units*1000/(r.clubs*8))));
run('opening.champions.matches[opening.champions.fixtures[0][4]].penalties="Different winner"');
assert.deepEqual(data('calculateEuropeanPerformance(opening,association,2026)'),final);
assert.equal(run('calculateEuropeanPerformance({champions:opening.champions},association,2026).status'),"unavailable");
console.log("Closed race:",final.ranking.map(r=>[r.id,r.clubs,r.units/8,r.coefficient]));
// Independently count match and ranking/stage points for the all-draw season.
const independent=data(`Object.keys(epsAssociations).map(id=>{
 const clubs=europeanKeys.flatMap(k=>opening[k].clubs.filter(c=>association[c]===id));
 let points=0;
 for(const k of europeanKeys){
   const state=opening[k];
   points+=state.fixtures.reduce((n,r)=>n+Number(clubs.includes(r[1]))+Number(clubs.includes(r[2])),0);
   championsTable(state).forEach((r,i)=>{
     if(!clubs.includes(r.club))return;
     points+=k==="champions"?Math.max(6,12-i/4):k==="europa"?Math.max(0,6-i/4):i<8?4-i/4:i<24?2-(i-8)/8:0;
   });
   for(const stage of ["round16","quarter","semi","final"]){
     const entrants=new Set(state.fixtures.filter(r=>r[5]===stage).flatMap(r=>[r[1],r[2]]));
     points+=clubs.filter(c=>entrants.has(c)).length*(k==="champions"?1.5:k==="europa"?1:.5);
   }
 }
 return {id,points,clubs:clubs.length};
})`);
for(const r of final.ranking){const expected=independent.find(x=>x.id===r.id);assert.equal(r.units/8,expected.points);assert.equal(r.clubs,expected.clubs);}
// Test all ten EPS pairs with cup winners and titleholders above/below cutoffs.
run(`
const ids=Object.keys(epsAssociations);
const cupWinners=Object.fromEntries(ids.map(id=>[id,rankings[id][8]]));
cupWinners.carabao=rankings["premier-league"][10];
const pairs=ids.flatMap((id,i)=>ids.slice(i+1).map(other=>[id,other]));
function fixtureAudit(q){
 for(const key of europeanKeys){
   const mapped=assignEuropeanTemplateSlots(newChampionsSeason("1900-01-01",key),q.fields[key],association);
   for(const [,a,b] of opening[key].fixtures.filter(r=>r[5]==="league")){
     const x=mapped.get(a),y=mapped.get(b);
     if(association[x]&&association[x]===association[y])throw Error("same-country fixture");
   }
 }
}
`);
let scenarios=0;
for(const [a,b] of data("pairs")){
  for(const holders of [0,1,2]){
    context.awards=[a,b];context.holders=holders;
    const result=data(`(()=>{
      const titleholders=holders===0?{}:holders===1?{champions:rankings[awards[0]][4],europa:rankings[awards[0]][5],conference:rankings[awards[1]][9]}:{champions:rankings[awards[0]][0],europa:rankings[awards[1]][8],conference:rankings[awards[0]][9]};
      const q=allocateEuropeanPlaces({rankings,cupWinners,titleholders,template,association,performanceSpots:awards});
      fixtureAudit(q);
      return {fields:q.fields,titleholders,rankings};
    })()`);
    const all=Object.values(result.fields).flat();
    assert.equal(all.length,108);assert.equal(new Set(all.map(r=>r.club)).size,108);
    for(const id of [a,b]){
      const eps=result.fields.champions.find(r=>r.league===id&&r.reason.startsWith("European Performance Spot"));
      assert.ok(eps);
      const domestic=result.rankings[id];
      for(const club of domestic.slice(0,domestic.indexOf(eps.club)))assert.ok(result.fields.champions.some(r=>r.club===club));
      assert.ok(result.fields.europa.some(r=>r.league===id));
    }
    for(const k of ["champions","europa"])if(result.titleholders[k])assert.ok(result.fields.champions.some(r=>r.club===result.titleholders[k]));
    scenarios++;
  }
}
const packed=data(`(()=>{const metadata=calculateEuropeanPerformance(opening,association,2026);const save={opening:{champions:{performanceSpots:metadata}}};return unpackCareerSaveSections(JSON.parse(JSON.stringify(packCareerSaveSections(save)))).opening.champions.performanceSpots;})()`);
assert.deepEqual(packed,final);
console.log("PASS:",scenarios,"qualification/draw cases, scoring, opening data, shootouts, legacy coverage and save packing");
