import {appendFile, readFile} from "node:fs/promises";
import {runInNewContext} from "node:vm";

const kind = process.argv[2];
const read = name => readFile(new URL(name, import.meta.url), "utf8");
const json = async name => JSON.parse(await read(name));
const lines = ["### Published data coverage"];
function report(label, count, expected) {
  lines.push("- " + label + ": " + count + "/" + expected);
  if (count < expected) console.warn("::warning::" + label + " incomplete (" + count + "/" + expected + ")");
}
if (kind === "premier" || kind === "simulation") {
  const {realLeagueResults, leagueFixtures} = runInNewContext(await read("league-data.js") + "\n({realLeagueResults,leagueFixtures})");
  lines.push("- Premier League latest final: " + (realLeagueResults.at(-1)?.[0] ?? "none"));
  if (kind === "premier") {
    const {matches} = await json("player-stats-data.json");
    report("Premier League goal/assist records", realLeagueResults.filter(row => Object.hasOwn(matches, JSON.stringify(row))).length, realLeagueResults.length);
  } else {
    const cpu = runInNewContext(await read("cpu-selection-data.js") + "\ncpuSelectionSnapshot");
    lines.push("- CPU selection through: " + cpu.asOf);
    report("CPU selection match history", cpu.matchCount, realLeagueResults.length);
    const roster = runInNewContext(await read("simulation-values.js") + "\nsimulationRosterSnapshot");
    lines.push("- Squad and valuation snapshot through: " + roster.asOf);
    report("Squad snapshot match history", roster.matchCount, realLeagueResults.length);
  }
  const overdue = leagueFixtures.filter(([date]) => Date.now() - Date.parse(date + "T23:59:59Z") > 86400000);
  if (overdue.length) console.warn("::warning::" + overdue.length + " Premier League fixtures dated over a day ago remain outstanding (may include postponements)");
  lines.push("- Dated outstanding fixtures over a day old: " + overdue.length);
}
if (kind === "laliga") {
  const {realResults, fixtures} = runInNewContext(await read("la-liga-data.js") + "\nlaLigaData");
  const {matches} = await json("la-liga-match-details.json");
  const details = realResults.map(row => matches[JSON.stringify(row)]);
  const lineups = details.flatMap(match => Object.values(match?.lineups ?? {}));
  lines.push("- La Liga latest final: " + (realResults.at(-1)?.[0] ?? "none"));
  report("La Liga scoring records", details.filter(match => match?.events).length, realResults.length);
  report("La Liga starting lineups", lineups.length, realResults.length * 2);
  report("La Liga lineups with minutes", lineups.filter(lineup => lineup.minutes).length, realResults.length * 2);
  const overdue = fixtures.filter(([date]) => Date.now() - Date.parse(date + "T23:59:59Z") > 86400000);
  if (overdue.length) console.warn("::warning::" + overdue.length + " La Liga fixtures dated over a day ago remain outstanding (may include postponements)");
  lines.push("- Dated outstanding fixtures over a day old: " + overdue.length);
}
if (kind === "u21") {
  const {week, exclusions} = runInNewContext(await read("market-u21-exclusions.js") + "\n({week:marketAppearanceWeek,exclusions:inactiveMarketU21s})");
  lines.push("- Market U21 exclusions: " + exclusions.length, "- Appearance data through gameweek: " + week);
}
const summary = lines.join("\n") + "\n";
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, summary);
