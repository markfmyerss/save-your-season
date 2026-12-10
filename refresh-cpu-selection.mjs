import {verifiedFixtures} from "./verified-fixtures.mjs";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";

const cache = process.argv[2];
const source = await readFile(new URL("./market-values.js", import.meta.url), "utf8");
const {marketCsvRows, marketValueSource, valuationClub, valuationKey} = runInNewContext(
  source + "\n({marketCsvRows, marketValueSource, valuationClub, valuationKey})",
  {normalize: text => String(text ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()},
);
const catalogue = new URL(".", marketValueSource);
const espn = "https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1";

async function read(name, url, json = false) {
  const cached = cache && await readFile(resolve(cache, name), "utf8").catch(error => {
    if (error.code !== "ENOENT") throw error;
    return null;
  });
  const text = cached ?? await fetch(url, {signal: AbortSignal.timeout(25_000)}).then(response => {
    if (!response.ok) throw new Error(name + " returned HTTP " + response.status);
    return response.text();
  });
  return json ? JSON.parse(text) : text;
}

async function batched(items, operation) {
  const output = [];
  for (let index = 0; index < items.length; index += 5) {
    output.push(...await Promise.all(items.slice(index, index + 5).map(operation)));
  }
  return output;
}

const [fixtureCsv, playerCsv] = await Promise.all([
  read("fixtures.csv", new URL("fixtures.csv", catalogue)),
  read("players.csv", marketValueSource),
]);
const finalMatches = await verifiedFixtures(marketCsvRows(fixtureCsv, ["fixture_id", "gw", "kickoff_time", "home_team", "away_team", "finished"]), valuationClub);
const matchesByClub = new Map();
for (const fixture of finalMatches) {
  for (const name of [fixture.home_team, fixture.away_team]) {
    const club = valuationClub(name);
    if (!matchesByClub.has(club)) matchesByClub.set(club, []);
    matchesByClub.get(club).push(fixture);
  }
}
if (matchesByClub.size !== 20) throw new Error("Completed fixtures must cover all 20 clubs.");

const clubWindows = new Map([...matchesByClub].map(([club, fixtures]) => [club, fixtures.slice(-5)]));
const windowFixtures = [...new Set([...clubWindows.values()].flat())];
const weeks = [...new Set(windowFixtures.map(row => row.gw))];
const days = [...new Set(windowFixtures.map(row => row.kickoff_time.slice(0, 10).replaceAll("-", "")))];
const [gameweeks, scoreboards] = await Promise.all([
  batched(weeks, async week => marketCsvRows(await read("gw" + week + ".csv", new URL("gws/gw" + week + ".csv", catalogue)),
    ["fixture_id", "element", "team", "minutes", "starts"])),
  batched(days, day => read("day-" + day + ".json", espn + "/scoreboard?dates=" + day, true)),
]);
const appearances = new Map();
const selectedIds = new Set(windowFixtures.map(row => row.fixture_id));
for (const row of gameweeks.flat()) {
  if (!selectedIds.has(row.fixture_id) || !row.element || row.minutes === "" || row.starts === "") continue;
  const minutes = Number(row.minutes);
  const starts = Number(row.starts);
  if (!Number.isFinite(minutes) || minutes < 0 || (starts !== 0 && starts !== 1)) continue;
  const key = row.fixture_id + ":" + valuationClub(row.team);
  if (!appearances.has(key)) appearances.set(key, new Map());
  appearances.get(key).set(row.element, {minutes:Math.min(minutes, 90), starts});
}

const eventKey = (date, home, away) => [date, home, away].join(":");
const events = new Map();
for (const event of scoreboards.flatMap(board => board.events ?? [])) {
  if (!event.status?.type?.completed) continue;
  const sides = event.competitions?.[0]?.competitors ?? [];
  const home = sides.find(side => side.homeAway === "home");
  const away = sides.find(side => side.homeAway === "away");
  if (!home || !away) continue;
  events.set(eventKey(event.date.slice(0, 10), valuationClub(home.team.displayName), valuationClub(away.team.displayName)),
    {id:event.id, home:Number(home.score), away:Number(away.score)});
}
const matchReports = new Map(await batched(windowFixtures, async fixture => {
  const home = valuationClub(fixture.home_team);
  const away = valuationClub(fixture.away_team);
  const event = events.get(eventKey(fixture.kickoff_time.slice(0, 10), home, away));
  if (!event || event.home !== Number(fixture.home_score) || event.away !== Number(fixture.away_score)) {
    throw new Error("Unable to verify the match report for fixture " + fixture.fixture_id);
  }
  const report = await read("match-" + event.id + ".json", espn + "/summary?event=" + event.id, true);
  return [fixture.fixture_id, report.rosters];
}));

// ESPN labels wide attackers AM-L/R and occasionally a striker behind the main forward CF-L/R.
function positionGroup(position, formation) {
  if (position === "G") return "GK";
  if (/^(CD(?:-[LR])?|LB|RB|LWB|RWB)$/.test(position)) return "DEF";
  if (/^[LR]M$/.test(position) && /^3-/.test(formation)) return "DEF";
  if (/^AM-[LR]$/.test(position)) return "FWD";
  if (/^CF-[LR]$/.test(position) && formation.endsWith("-2-1")) return "MID";
  if (/^(?:F|LF|RF|CF(?:-[LR])?)$/.test(position)) return "FWD";
  if (/M/.test(position)) return "MID";
  return null;
}

const clubs = {};
const clubUsage = new Map();
const clubRoles = new Map();
for (const [club, fixtures] of clubWindows) {
  const totals = new Map();
  const formationWeights = new Map();
  const roles = new Map();
  let denominator = 0;
  for (const [index, fixture] of fixtures.entries()) {
    const weight = index + 1;
    const matchRows = appearances.get(fixture.fixture_id + ":" + club);
    const side = matchReports.get(fixture.fixture_id)?.find(record => valuationClub(record.team?.displayName) === club);
    const starters = side?.roster?.filter(player => player.starter) ?? [];
    const formation = side?.formation;
    if (!matchRows || [...matchRows.values()].reduce((count, row) => count + row.starts, 0) !== 11 ||
        starters.length !== 11 || !/^\d(?:-\d){2,4}$/.test(formation) ||
        formation.split("-").reduce((total, line) => total + Number(line), 0) !== 10) {
      throw new Error("Incomplete starting lineup for " + club + ", fixture " + fixture.fixture_id);
    }

    denominator += weight;
    formationWeights.set(formation, (formationWeights.get(formation) ?? 0) + weight);
    for (const [id, {starts, minutes}] of matchRows) {
      const totalsRow = totals.get(id) ?? [0, 0];
      totalsRow[0] += starts * weight;
      totalsRow[1] += minutes * weight;
      totals.set(id, totalsRow);
    }
    for (const player of starters) {
      const name = valuationKey(player.athlete?.displayName);
      const group = positionGroup(player.position?.abbreviation ?? "", formation);
      if (!name || !group) continue;
      if (!roles.has(name)) roles.set(name, new Set());
      roles.get(name).add(group);
    }
  }
  clubs[club] = Object.fromEntries(formationWeights);
  clubRoles.set(club, roles);
  clubUsage.set(club, new Map([...totals].map(([id, [starts, minutes]]) => [
    id, Math.round((0.7 * starts / denominator + 0.3 * minutes / (90 * denominator)) * 1000) / 1000,
  ])));
}

const profiles = new Map();
for (const player of marketCsvRows(playerCsv, ["player_id", "team", "web_name", "full_name", "tm_name"])) {
  const club = valuationClub(player.team);
  const usage = clubUsage.get(club)?.get(player.player_id);
  if (usage === undefined) continue;
  const names = [player.full_name, player.known_name, player.tm_name, player.web_name, player.first_name + " " + player.second_name]
    .map(valuationKey).filter(Boolean);
  const groups = [...new Set(names.flatMap(name => [...(clubRoles.get(club).get(name) ?? [])]))].sort();
  for (const name of names) {
    const key = club + ":" + name;
    const row = [usage, groups];
    profiles.set(key, profiles.has(key) && JSON.stringify(profiles.get(key)) !== JSON.stringify(row) ? null : row);
  }
}
for (const [club, roles] of clubRoles) {
  for (const [name, groups] of roles) {
    const key = club + ":" + name;
    if (!profiles.has(key)) profiles.set(key, [null, [...groups].sort()]);
  }
}

const cpuSelection = {
  asOf: finalMatches.at(-1).kickoff_time.slice(0, 10),
  matchCount: finalMatches.length, clubs,
  players: [...profiles].filter(([, profile]) => profile).sort(([a], [b]) => a.localeCompare(b)),
};
const output = "// Generated by refresh-cpu-selection.mjs from pl-catalogue appearances and ESPN starting formations.\n"
  + "const cpuSelectionSnapshot = " + JSON.stringify(cpuSelection) + ";\n";
await writeFile(new URL("./cpu-selection-data.js", import.meta.url), output);
console.log(windowFixtures.length + " matches verified across all 20 clubs through " + cpuSelection.asOf + ".");
