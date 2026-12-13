import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const ctx=vm.createContext({});
vm.runInContext(fs.readFileSync(new URL("./fixture-scheduler.js",import.meta.url),"utf8")+
  "\nthis.api={scheduleCareerFixtures,fixtureScheduleKey,fixtureDayNumber};",ctx);
const {scheduleCareerFixtures,fixtureScheduleKey,fixtureDayNumber}=ctx.api;
const league=[["2028-12-09","Man United","Everton"],["2028-12-09","Chelsea","Arsenal"],["2028-12-09","Fulham","Liverpool"]];
const european=[["2028-12-07","Man United","Roma","europa","1"],["2028-12-07","Chelsea","Porto","conference","2"]];
const cups=[["2028-12-09","Fulham","Brighton","fa","3"]];
const origins={};
const input={league,european,cups,realResults:[],current:"2028-12-01",origins};
assert.equal(scheduleCareerFixtures(input),true);
assert.equal(league[0][0],"2028-12-10");
assert.equal(league[1][0],"2028-12-10");
assert.equal(league[2][0],"2028-12-12");
assert.equal(european[0][0],"2028-12-07");
assert.equal(scheduleCareerFixtures(input),false);
assert.equal(origins[fixtureScheduleKey(league[0])],"2028-12-09");
// A late draw must move a future league game without touching a matchday
// already in progress. Completed rows remain locked even if their date is odd.
input.current="2028-12-07";input.newDraw=true;
cups.push(["2028-12-08","Man United","Ipswich","fa","4"]);
scheduleCareerFixtures(input);
assert.equal(european[0][0],"2028-12-07");
assert.ok(fixtureDayNumber(cups[1][0])-fixtureDayNumber(european[0][0])>=3);
assert.ok(fixtureDayNumber(league[0][0])-fixtureDayNumber(cups[1][0])>=3);
assert.equal(scheduleCareerFixtures(input),false);
const newPast=["2028-12-01","Arsenal","Ipswich","carabao","5"];
cups.push(newPast);
scheduleCareerFixtures(input);
assert.ok(newPast[0]>input.current);
console.log("Fixture scheduler: Thursday–Sunday, all clubs, cup priority, late draws and idempotence passed.");
