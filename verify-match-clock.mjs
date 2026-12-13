import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const ctx=vm.createContext({});
vm.runInContext(fs.readFileSync(new URL("./match-clock.js",import.meta.url),"utf8")+
  "\nthis.api={regulationMatchLength,matchLength,matchHalfEnd,matchClockMinute,extraTimeMinute,matchClockStatus,matchAtBreak};",ctx);
const {regulationMatchLength,matchLength,matchHalfEnd,matchClockMinute,extraTimeMinute,matchClockStatus,matchAtBreak}=ctx.api;
const match={minute:0,firstStoppage:2,secondStoppage:5};
assert.equal(matchClockStatus(match),"Kick-off");
match.minute=matchHalfEnd(match);
assert.equal(matchClockStatus(match),"Half-time");
assert.equal(matchClockMinute(match),"45+2′");
match.minute=regulationMatchLength(match);
assert.equal(matchClockMinute(match),"90+5′");
assert.equal(matchClockStatus(match),"Full time");
match.extraTime=true;
assert.equal(matchLength(match),127);
assert.equal(matchClockStatus(match),"Extra time");
assert.equal(matchAtBreak(match),true);
for(let n=91;n<=120;n++){
  match.minute=regulationMatchLength(match)+n-90;
  assert.equal(extraTimeMinute(match),n);
  assert.equal(matchClockMinute(match),n+"′");
  if(n===105){assert.equal(matchClockStatus(match),"Extra-time interval");assert.equal(matchAtBreak(match),true);}
}
assert.equal(matchClockStatus(match),"Full time");
assert.equal(matchAtBreak(match),false);
console.log("Regulation, stoppage time, 30-minute extra time and clock boundaries passed.");
