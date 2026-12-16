import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const context=vm.createContext({});
vm.runInContext(readFileSync(new URL("./generation-model.js",import.meta.url),"utf8"),context);
const {retirementProbability,shouldRetirePlayer,youthProspect,youthPositionDeficits}=context;
assert.equal(retirementProbability({age:null,position:"GK"}),0);
assert.equal(retirementProbability({age:32,position:"FWD"}),0);
assert.equal(retirementProbability({age:36,position:"GK"}),0);
assert.equal(retirementProbability({age:43,position:"GK"}),1);
assert.ok(retirementProbability({age:36,position:"FWD"})>retirementProbability({age:36,position:"DEF"}));
assert.ok(retirementProbability({age:35,position:"FWD",share:0,contractExpiring:true})>retirementProbability({age:35,position:"FWD",share:1,contractExpiring:false}));
assert.equal(shouldRetirePlayer({age:35,position:"FWD"},"identity"),shouldRetirePlayer({age:35,position:"FWD"},"identity"));
let elite=0,mean=0;const names=new Set();
for(let i=0;i<1000;i++){
 const a=youthProspect("seed","Club",2030,i,"ES",.8,null,names);
 assert.ok(a.fictional&&a.birthDate&&a.academyAbility<=a.academyPotential&&a.academyPotential<=1.46);
 assert.ok(!names.has(a.name));names.add(a.name);
 mean+=a.academyAbility;elite+=Number(a.academyPotential>=1.25);
}
assert.ok(elite<130&&elite>0);
assert.ok(mean/1000>.67&&mean/1000<.85);
assert.equal(youthPositionDeficits([{position:"GK"}]).filter(x=>x==="GK").length,1);
console.log("Retirement and youth generation balance passed",{elite,mean:mean/1000});
