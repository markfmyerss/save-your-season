import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const ctx=vm.createContext({restoredSeason:null,initialCareerSettings:null});
vm.runInContext(fs.readFileSync(new URL("./career-fitness.js",import.meta.url),"utf8")+
  "\nthis.api={fitnessModeFromSave,recoverFitnessEntry,fitnessFromEntry,applyFitnessWorkload,fitnessPerformanceFactor,fitnessSelectionPenalty};",ctx);
const {fitnessModeFromSave,recoverFitnessEntry,fitnessFromEntry,applyFitnessWorkload,fitnessPerformanceFactor,fitnessSelectionPenalty}=ctx.api;
assert.equal(fitnessModeFromSave(undefined),"balanced");
assert.equal(fitnessModeFromSave("off"),"off");
assert.equal(fitnessModeFromSave("invalid"),"balanced");
const full=(entry,day,mode)=>fitnessFromEntry(recoverFitnessEntry(entry,day,mode));
for(const mode of ["balanced","realistic"]){
 const game=applyFitnessWorkload(null,0,mode,90,"CM",26),sub=applyFitnessWorkload(null,0,mode,20,"CM",26);
 assert.ok(full(sub,0,mode)>full(game,0,mode));
 assert.ok(full(game,3,mode)>full(game,0,mode));
 assert.equal(full(game,7,mode),100);
 assert.ok(full(applyFitnessWorkload(null,0,mode,120,"CM",26),0,mode)<full(game,0,mode));
 assert.ok(full(applyFitnessWorkload(null,0,mode,90,"GK",26),0,mode)>full(game,0,mode));
 assert.ok(full(applyFitnessWorkload(null,0,mode,90,"CM",35),0,mode)<full(game,0,mode));
 assert.equal(full(game,40,mode),100);
}
function sequence(mode,gaps){let day=0,entry=null,pre=[];for(const gap of gaps){day+=gap;pre.push(full(entry,day,mode));entry=applyFitnessWorkload(entry,day,mode,90,"CM",26);}return pre;}
const weekly=sequence("balanced",Array(12).fill(7));
const congested=sequence("balanced",Array(12).fill(3));
const realistic=sequence("realistic",Array(12).fill(3));
console.log({weekly,congested,realistic});
assert.ok(weekly.every(x=>x===100));
assert.ok(congested[2] < 95 && congested[2] >= 85);
assert.ok(congested.at(-1)<congested[2]&&congested.at(-1)>=70);
assert.ok(realistic.at(-1)<congested.at(-1));
assert.equal(full(applyFitnessWorkload(null,0,"off",120,"CM",26),0,"off"),100);
assert.equal(fitnessPerformanceFactor(100),1);
assert.equal(fitnessPerformanceFactor(95),1);
assert.ok(fitnessPerformanceFactor(65)<fitnessPerformanceFactor(85));
assert.equal(fitnessSelectionPenalty(100,.8),0);
assert.ok(fitnessSelectionPenalty(60,.8)>fitnessSelectionPenalty(85,.8));
console.log("Career fitness recovery, settings, workload, extra time, chronic fatigue and rotation passed.");
