import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const context=vm.createContext({
  managedClub:"My team",restoredSeason:null,standings:new Map(),seasonOpening:{},
  addMatchCommentary(){},matchLength:()=>97,matchClockMinute:m=>m.minute+"′"
});
const files=["match-model.js","career-tactics.js","matchday-model.js"];
const model=vm.runInContext(files.map(file=>fs.readFileSync(new URL(file,import.meta.url),"utf8")).join("\n")+
  "\n;({matchForecast,matchTieContext,managerResponse,matchTacticsForPlans,managerIdentity,reactToMatch,shotForMinute,newMatchStats,trackMatchMinute,matchStatLines,neutralTactics})",context);
const equal={attack:1,defence:1};
const tie={lead:0,knockout:false,firstLeg:false};
const clubs=["Arsenal","Liverpool"];
const plans=model.matchTacticsForPlans(clubs,[equal,equal],tie);
assert.equal(plans[0].style,"Possession");
assert.equal(plans[1].press,"High press");
const user=model.matchTacticsForPlans(["My team","Liverpool"],[equal,equal],tie);
assert.deepEqual(user[0],model.neutralTactics());
assert.deepEqual(user[1],plans[1]);
assert.equal(model.managerResponse(plans[0],-1,62,false,tie).mentality,"Attacking");
assert.equal(model.managerResponse(plans[0],1,82,false,tie).mentality,"Defensive");
assert.equal(model.managerResponse(plans[1],0,30,true,tie).line,"Deep line");
assert.equal(model.managerResponse(plans[0],-1,55,false,{knockout:true,firstLeg:true}).mentality,"Balanced");
for(const competition of ["champions","carabao"]){
  const state={fixtures:[["","B","A",competition,"one","semi","tie",1],["","A","B",competition,"two","semi","tie",2]],matches:{one:{homeGoals:0,awayGoals:2}}};
  if(competition==="champions")context.seasonOpening.champions=state;
  else context.seasonOpening.cups={carabao:state};
  const second=model.matchTieContext({competition,id:"two",stage:"semi"});
  assert.equal(second.lead,2);
  const match={minute:80,tie:second,sides:clubs.map((club,i)=>({club,onPitch:[],goals:i,tactics:plans[i],openingTactics:plans[i]}))};
  assert.ok(model.reactToMatch(match,80,true));
  assert.equal(match.sides[0].tactics.mentality,"Defensive");
  assert.equal(match.sides[1].tactics.mentality,"Attacking");
}
const manual={minute:80,tie,sides:["My team","Arsenal"].map((club,i)=>({club,onPitch:[],goals:i,tactics:user[i],openingTactics:user[i]}))};
model.reactToMatch(manual,80,true);
assert.deepEqual(manual.sides[0].tactics,model.neutralTactics());
const forecast=model.matchForecast([1.9,.9]);
assert.equal(forecast.reduce((a,b)=>a+b),100);
assert.ok(forecast[0]>forecast[2]);
let seed=1216;
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
for(const means of [[1.9,.9],[.15,.15],[4.2,4.2]]){
  const goals=[0,0],xg=[0,0],n=10000;
  for(let i=0;i<n*97;i++){
    const shot=model.shotForMinute(...means,97,random);
    if(!shot)continue;
    if(shot.goal)assert.ok(shot.onTarget);
    assert.ok(shot.xg>0&&shot.xg<1);
    goals[shot.index]+=Number(shot.goal);
    xg[shot.index]+=shot.xg;
  }
  for(const [i,mean] of means.entries()){
    const total=means[0]+means[1],expected=97*(-Math.expm1(-total/97))*mean/total;
    assert.ok(Math.abs(goals[i]/n-expected)<.065);
    assert.ok(Math.abs(xg[i]/n-expected)<.035);
  }
  console.log("Input",means,"goals",goals.map(g=>g/n),"xG",xg.map(g=>(g/n).toFixed(3)));
}
const match={minute:1,stats:plans.map(model.newMatchStats),sides:plans.map(tactics=>({mean:1.2,tactics}))};
model.trackMatchMinute(match,{index:1,xg:.16,goal:true,onTarget:true});
const lines=model.matchStatLines(match);
assert.equal(lines[0][0]+lines[1][0],100);
assert.deepEqual(Array.from(lines[1].slice(1,4)),[1,1,.16]);
console.log("Matchday tactics, forecast and shot checks passed.");
