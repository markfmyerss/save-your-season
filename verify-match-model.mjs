// Run with node verify-match-model.mjs; no browser or network required.
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const sandbox = vm.createContext({valuationKey: name => name.toLowerCase()});
vm.runInContext(fs.readFileSync(new URL("./match-model.js", import.meta.url), "utf8") +
  "\nthis.model = {marketTalent, matchQualityPower, lineupRatings, historicalWeight, referenceLineup, createMatchModel, matchGoalMeans};", sandbox);
const {marketTalent, matchQualityPower, historicalWeight, referenceLineup, createMatchModel, matchGoalMeans} = sandbox.model;
const team = (name, attack, defence) => ({lineup:Array.from({length:11}, (_, index) => ({name:name+index})), attack, defence});
const elite = team("elite", 1.24, 0.84);
const modest = team("modest", 0.9, 1.12);
const refs = {Elite:referenceLineup(elite), Modest:referenceLineup(modest)};
const rows = [["Elite",38,25,7,6,80,30,82],["Modest",38,10,10,18,35,53,40]];
const current = createMatchModel(rows, refs, {historicalMaximum:0.4});
const opening = createMatchModel(rows, refs);
assert.equal(matchQualityPower, 1.8);
assert.ok(marketTalent(100e6) > marketTalent(20e6));
assert.equal(marketTalent(undefined), 0.85); // preserve old save / transfer fallback scale
assert.ok(historicalWeight(38,refs.Elite,elite,0.4) < historicalWeight(38,refs.Elite,elite));
assert.ok(historicalWeight(38,refs.Elite,team("recruits",1.24,0.84),0.4) < historicalWeight(38,refs.Elite,elite,0.4));
const [eliteGoals, modestGoals] = matchGoalMeans(current,"Elite","Modest",elite,modest);
assert.ok(eliteGoals > modestGoals && modestGoals > 0);
assert.ok(matchGoalMeans(opening,"Elite","Modest",elite,modest).every(Number.isFinite));
const [improved, opponent] = matchGoalMeans(current,"Elite","Modest",{...elite,attack:1.32,defence:0.8},modest);
assert.ok(improved > eliteGoals && opponent < modestGoals);
const [tired, opponentAgainstTired] = matchGoalMeans(current,"Elite","Modest",{...elite,attack:1.12,defence:0.93},modest);
assert.ok(tired < eliteGoals && opponentAgainstTired > modestGoals);
console.log("Match balance, history, ability, and fatigue assertions passed.");
