import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const ctx=vm.createContext({restoredSeason:null,seasonYear:2026,readOpeningRatingDraft:()=>[]});
vm.runInContext(fs.readFileSync(new URL("./player-development.js",import.meta.url),"utf8")+
  "\nthis.api={initialDevelopmentAbility,initialDevelopmentPotential,developmentSeasonStep,developmentDisplay};",ctx);
const {initialDevelopmentAbility,initialDevelopmentPotential,developmentSeasonStep,developmentDisplay}=ctx.api;
const start=1.15;
assert.equal(initialDevelopmentAbility(start,34,"FWD",true),start);
assert.ok(initialDevelopmentAbility(start,19,"FWD")<start);
assert.ok(initialDevelopmentAbility(start,34,"FWD")>start);
assert.ok(initialDevelopmentPotential(start,19,"FWD","player:a")>start);
assert.equal(initialDevelopmentPotential(start,35,"FWD","player:a"),start);
assert.equal(initialDevelopmentPotential(start,null,"FWD","player:a"),null);
const input={ability:1.05,potential:1.26,position:"FWD",share:.8,minutes:2400,goals:15,assists:8,identity:"player:example",year:2027};
const young=developmentSeasonStep({...input,age:20});
const benched=developmentSeasonStep({...input,age:20,share:.05,minutes:90,goals:0,assists:0});
const older=developmentSeasonStep({...input,age:35});
const keeper=developmentSeasonStep({...input,age:35,position:"GK",goals:0,assists:0});
console.log({young,benched,older,keeper});
assert.ok(young.ability>input.ability&&young.ability>benched.ability);
assert.ok(older.ability<input.ability&&keeper.ability>older.ability);
assert.ok(young.ability<=young.potential);
assert.equal(developmentSeasonStep({...input,age:20}).ability,young.ability);
assert.ok(developmentSeasonStep({...input,age:20,coverage:.4}).change<young.change);
assert.ok(developmentDisplay(1.3)>developmentDisplay(.9));
assert.equal(developmentDisplay(.72,"FWD"),68);
assert.equal(developmentDisplay(1.15,"FWD"),85);
assert.equal(developmentDisplay(1.15,"GK"),89);
assert.equal(developmentDisplay(1.52,"GK"),99);
assert.equal(developmentDisplay(1.52,"MID"),99);
for(const position of ["GK","DEF","MID","FWD"]){
  let last=0;
  for(let v=600;v<=1520;v++){
    const next=developmentDisplay(v/1000,position);assert.ok(next>=last&&next<=99);last=next;
  }
}
let state={ability:.9,potential:1.1,stalled:0};
for(let y=2027;y<=2031;y++){
  const result=developmentSeasonStep({...input,...state,age:19+y-2027,year:y});
  assert.ok(result.ability<=result.potential);
  assert.ok(Math.abs(result.change)<=.065);
  state=result;
}
assert.ok(state.ability<=1.12);
console.log("Age-adjusted initial estimates, potential, sustained minutes, growth limits and later goalkeeper decline passed.");
