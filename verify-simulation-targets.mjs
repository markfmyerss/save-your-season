import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const source=fs.readFileSync(new URL("./calendar.js",import.meta.url),"utf8");
const html=fs.readFileSync(new URL("./career.html",import.meta.url),"utf8");
function snippet(start,end){return source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));}
const resolve=vm.runInNewContext(snippet("function resolveSimulationTarget(","function simulationTargetContext(")+";resolveSimulationTarget");
const base={today:"2027-01-10",chosenDate:"2027-04-05",seasonEnd:"2027-06-03",winterOpen:"2027-01-01",winterClose:"2027-02-01",summerClose:null,hasNextSeason:true};
const get=(kind,patch={})=>JSON.stringify(resolve(kind,{...base,...patch}));
assert.equal(get("date"),'{"kind":"date","date":"2027-04-05"}');
for(const chosenDate of ["",base.today,"2027-06-04","2026-12-31"])assert.equal(get("date",{chosenDate}),"null");
assert.equal(get("date",{chosenDate:"2027-06-03"}),'{"kind":"date","date":"2027-06-03"}');
assert.equal(get("window",{today:"2026-12-30"}),'{"kind":"window","date":"2027-01-01"}');
assert.equal(get("window"),'{"kind":"window","boundary":true}');
assert.equal(get("window",{hasNextSeason:false}),"null");
assert.equal(get("deadline"),'{"kind":"deadline","date":"2027-02-01"}');
assert.equal(get("deadline",{today:"2026-08-25",summerClose:"2026-09-01"}),'{"kind":"deadline","date":"2026-09-01"}');
assert.equal(get("deadline",{today:"2027-02-01"}),"null");
assert.equal(get("end",{hasNextSeason:false}),'{"kind":"end","boundary":true}');

// Exercise actual tick and target-completion functions against a deterministic
// shared-clock stub; these tests deliberately do not replace the match engine.
const tickSource=snippet("function tick()","function updateLiveFixture(");
const finishSource=snippet("function finishSimulationTarget()","function renderSimulationControls()");
const targetReached=snippet("function simulationTargetReached(","function simulationTargetContext(");
function runTick({target,today,active=null,purpose="target",advanceTo,tickInFlight=false,queued=false,offerPause=false}){
  const ctx=vm.createContext({simulationTarget:target,simulationDate:today,active,simulationRunPurpose:purpose,nextManagedFixture:queued?{date:today}:undefined,
    careerWriteInFlight:tickInFlight,careerSaveFailed:false,blockedSeasonSave:false,atEnd:false,pendingMatchSave:false,
    iso:d=>d,format:()=>({format:()=>""}),simulationTargetMessage:()=>{},selectFixture:()=>{},renderSimulationControls:()=>{},matchAtBreak:()=>false,
    flushMatchSave(){ctx.flushed=(ctx.flushed||0)+1;},
    pause(){ctx.paused=true;ctx.simulationRunPurpose=null;},
    stopAtManagedKickoff(){ctx.stoppedAtKickoff=true;return true;},
    advanceSeason(){ctx.advanced=true;advanceTo?.(ctx);if(offerPause){ctx.paused=true;ctx.simulationRunPurpose=null;return false;}return true;}
  });
  vm.runInContext(targetReached+finishSource+tickSource+"; globalThis.continued=tick();",ctx);
  return ctx;
}
let state=runTick({target:{kind:"date",date:"2027-04-05"},today:"2027-04-04",advanceTo:c=>{c.simulationDate="2027-04-05";c.nextManagedFixture={date:c.simulationDate};}});
assert.equal(state.continued,false);assert.equal(state.paused,true);assert.equal(state.simulationTarget,null);assert.equal(state.pendingMatchSave,true);
state=runTick({target:{kind:"date",date:"2027-04-05"},today:"2027-04-05",queued:true});
assert.equal(state.advanced,undefined);assert.equal(state.paused,true);
state=runTick({target:{kind:"date",date:"2027-04-05"},today:"2027-04-04",offerPause:true,advanceTo:c=>{c.simulationDate="2027-04-04";}});
assert.equal(state.continued,false);assert.equal(state.simulationTarget.date,"2027-04-05");
state=runTick({target:{kind:"deadline",date:"2027-04-05"},today:"2027-04-05",active:{events:[],sides:[],minute:90},advanceTo:c=>{c.active=null;}});
assert.equal(state.advanced,true);assert.equal(state.continued,false);
state=runTick({target:{kind:"window",boundary:true},today:"2027-05-30",tickInFlight:true});
assert.equal(state.advanced,undefined);assert.equal(state.continued,false);
state=runTick({target:null,today:"2027-04-05",purpose:"calendar",queued:true});
assert.equal(state.stoppedAtKickoff,true);assert.equal(state.advanced,undefined);
state=runTick({target:{kind:"end",boundary:true},today:"2027-05-30"});
assert.equal(state.continued,true);assert.equal(state.advanced,true);
for(const kind of ["date","window","deadline","end"])assert.ok(html.includes('data-sim-target="'+kind+'"'));
assert.ok(html.includes('calendar.js?v=p3a-sim-targets1'));
assert.ok(source.includes('simulationRunPurpose!=="continuous" && simulationRunPurpose!=="target"'));
console.log("P3A: destination resolution, tick boundaries, active match completion, offer interruption, storage guard, and existing kickoff behavior passed.");
