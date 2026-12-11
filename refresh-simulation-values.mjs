import {verifiedFixtures} from "./verified-fixtures.mjs";
import { readFile, writeFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";

const marketSource = await readFile(new URL("./market-values.js", import.meta.url), "utf8");
const market = runInNewContext(marketSource + "\n({marketValueSource, marketCsvRows, indexValuations, valuationClub, valuationKey, valuationAliases, marketNegotiationFacts, marketContractDates})", {
  normalize: text => String(text ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase(),
});
async function readSource(path, url) {
  if (path) return readFile(path, "utf8");
  const response = await fetch(url, {signal: AbortSignal.timeout(30_000)});
  if (!response.ok) throw new Error("Simulation data feed returned HTTP " + response.status);
  return response.text();
}

const [playerCsv, fixtureCsv] = await Promise.all([
  readSource(process.argv[2], market.marketValueSource),
  readSource(process.argv[3], new URL("fixtures.csv", market.marketValueSource)),
]);
const rows = market.marketCsvRows(playerCsv, ["player_id", "team", "position", "status", "market_value_eur", "tm_id"]);
const completed = await verifiedFixtures(market.marketCsvRows(fixtureCsv, ["fixture_id", "kickoff_time", "home_team", "away_team", "finished"]), market.valuationClub);
const asOf = completed.map(row => row.kickoff_time.slice(0, 10)).sort().at(-1);
if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf ?? "") || completed.length > 380
  || new Set(completed.map(row => row.fixture_id)).size !== completed.length) {
  throw new Error("Incomplete fixture history for the simulation snapshot.");
}

const values = [...market.indexValuations(rows)].filter(([, value]) => Number.isFinite(value) && value > 0);
const birthDates = [...market.marketNegotiationFacts].filter(([,facts]) => /^\d{4}-\d{2}-\d{2}$/.test(facts?.birthDate??""))
  .map(([key,facts])=>[key,facts.birthDate]).sort(([a],[b])=>a.localeCompare(b));
const contractDates=[...market.marketContractDates].filter(([,date])=>/^\d{4}-\d{2}-\d{2}$/.test(date??"")).sort(([a],[b])=>a.localeCompare(b));
const clubCounts = new Map();
for (const [key] of values) {
  const club = key.split(":")[0];
  clubCounts.set(club, (clubCounts.get(club) ?? 0) + 1);
}
if (clubCounts.size !== 20 || [...clubCounts.values()].some(count => count < 15)) {
  throw new Error("Simulation values must cover all 20 Premier League clubs.");
}
values.sort(([a], [b]) => a.localeCompare(b));
const baseSource = await readFile(new URL("./league-rosters.js", import.meta.url), "utf8");
const baseRosters = runInNewContext(baseSource + "\nleagueRosters");
const names = new Map(Object.keys(baseRosters).map(club => [market.valuationClub(club), club]));
const squads = Object.fromEntries([...names.values()].map(club => [club, []]));
const ids = new Set();
const positions = {GKP:"GK", DEF:"DEF", MID:"MID", FWD:"FWD"};
for (const row of rows) {
  const clubKey = market.valuationClub(row.team);
  const club = names.get(clubKey);
  if (!club || row.status === "u") continue;
  const aliases = [row.known_name, row.tm_name, row.full_name, row.first_name + " " + row.second_name, row.web_name];
  const keys = new Set(aliases.filter(Boolean).map(market.valuationKey));
  const original = baseRosters[club].filter(player => {
    const key = market.valuationKey(player.name);
    const alias = market.valuationAliases[clubKey + ":" + key];
    return keys.has(key) || (alias && keys.has(market.valuationKey(alias)));
  });
  const name = original.length === 1 ? original[0].name : aliases.find(value => value?.trim());
  const position = original.length === 1 ? original[0].position
    : /winger/i.test(row.position_detail ?? "") ? "FWD" : positions[row.position];
  if (!/^\d+$/.test(row.player_id) || ids.has(row.player_id) || !name || !["GK", "DEF", "MID", "FWD"].includes(position)) {
    throw new Error("Invalid player in simulation roster for " + club + ": " + name);
  }
  squads[club].push({name, position});
  ids.add(row.player_id);
}

for (const [club, players] of Object.entries(squads)) {
  const count = position => players.filter(player => player.position === position).length;
  if (players.length < 18 || count("GK") < 1 || count("DEF") < 3 || count("MID") < 3 || count("FWD") < 1
    || new Set(players.map(player => market.valuationKey(player.name))).size !== players.length) {
    throw new Error("Incomplete simulation roster for " + club + ".");
  }
  players.sort((a, b) => a.name.localeCompare(b.name));
}
const destination = new URL("./simulation-values.js", import.meta.url);
const previousData = await readFile(destination, "utf8");
const previousRoster = previousData.match(/^const simulationRosterSnapshot = (.+);$/m)?.[1];
if (previousRoster) {
  const published = JSON.parse(previousRoster);
  if (asOf < published.asOf || completed.length < published.matchCount) {
    throw new Error("Incoming roster data predates the published simulation snapshot.");
  }
}
const rosterSnapshot = {asOf, matchCount:completed.length, squads};
const output = "// Generated by refresh-simulation-values.mjs from pl-catalogue. Values in EUR.\n"
  + "const simulationPlayerValues = " + JSON.stringify(values) + ";\n"
  + "const simulationRosterSnapshot = " + JSON.stringify(rosterSnapshot) + ";\n"
  + "const simulationPlayerBirthDates = " + JSON.stringify(birthDates) + ";\n"
  + "const simulationPlayerContractDates = " + JSON.stringify(contractDates) + ";\n";
if (output !== previousData) await writeFile(destination, output);
console.log(values.length + " valuation entries and " + ids.size + " eligible players across " + names.size + " clubs.");
