import { appendFile, readFile, rename, writeFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { scoreboardFinals, resultKey, validScore } from "./fixture-refresh.mjs";

const source = "https://raw.githubusercontent.com/oladeeayo/pl-catalogue/main/data/2026-27/fixtures.csv";
const destination = new URL("./league-data.js", import.meta.url);
const aliases = {
  Bournemouth: "AFC Bournemouth",
  Brighton: "Brighton & Hove Albion",
  Leeds: "Leeds United",
  "Man City": "Manchester City",
  "Man Utd": "Manchester United",
  Newcastle: "Newcastle United",
  "Nott'm Forest": "Nottingham Forest",
  Spurs: "Tottenham Hotspur",
};
// The league confirms this final while the feed still flags it as in progress.
// https://www.premierleague.com/en/clubs/9/stats
const verifiedFinals = new Map([
  ["125", ["2026-12-01", "Coventry City", "Ipswich Town", 2, 0]],
  // Matchweek 16 — official Premier League match results, December 19–20;
  // December 21 Chelsea/Villa final independently confirmed by Reuters/AP.
  // https://www.premierleague.com/en/matches/premier-league/2026-27?cl=15&co=1
  // https://www.reuters.com/sports/soccer/alysson-brace-gives-emerys-10-man-villa-early-christmas-present-chelsea-2026-12-21/
  ["151", ["2026-12-20", "Arsenal", "Manchester United", 3, 2]],
  ["152", ["2026-12-19", "AFC Bournemouth", "Coventry City", 1, 1]],
  ["153", ["2026-12-19", "Brentford", "Newcastle United", 1, 4]],
  ["154", ["2026-12-20", "Brighton & Hove Albion", "Ipswich Town", 4, 0]],
  ["155", ["2026-12-21", "Chelsea", "Aston Villa", 0, 2]],
  ["156", ["2026-12-19", "Leeds United", "Fulham", 3, 0]],
  ["157", ["2026-12-19", "Liverpool", "Tottenham Hotspur", 2, 1]],
  ["158", ["2026-12-19", "Manchester City", "Hull City", 2, 1]],
  ["159", ["2026-12-20", "Nottingham Forest", "Everton", 2, 1]],
  ["160", ["2026-12-20", "Sunderland", "Crystal Palace", 2, 2]],
  // Matchweek 17 – official Premier League match reports and results.
  // https://www.premierleague.com/en/match/2645362/overview
  // https://www.premierleague.com/en/news/4805003/key-talking-points-from-sunday-27-december-matches-in-premier-league/
  ["161", ["2026-12-26", "Aston Villa", "Leeds United", 2, 0]],
  ["162", ["2026-12-27", "Coventry City", "Chelsea", 1, 3]],
  ["163", ["2026-12-27", "Crystal Palace", "Arsenal", 1, 1]],
  ["164", ["2026-12-26", "Everton", "Sunderland", 0, 2]],
  ["165", ["2026-12-26", "Fulham", "Brighton & Hove Albion", 0, 4]],
  ["166", ["2026-12-26", "Hull City", "Liverpool", 1, 1]],
  ["167", ["2026-12-26", "Ipswich Town", "Brentford", 0, 0]],
  ["168", ["2026-12-27", "Manchester United", "Nottingham Forest", 2, 0]],
  ["169", ["2026-12-26", "Newcastle United", "Manchester City", 1, 2]],
  ["170", ["2026-12-26", "Tottenham Hotspur", "AFC Bournemouth", 1, 0]],
]);
const londonDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit",
});

const localFile = process.argv[2];
const csv = localFile ? await readFile(localFile, "utf8") : await fetch(source, {
  signal: AbortSignal.timeout(30_000),
}).then(response => {
  if (!response.ok) throw new Error("Fixture feed returned HTTP " + response.status);
  return response.text();
});

const lines = csv.trim().split(/\r?\n/);
const split = line => [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)]
  .map(match => (match[1] ?? match[2]).replaceAll('""', '"'));
const fields = split(lines.shift());
const matches = lines.map(line => {
  const values = split(line);
  if (values.length !== fields.length) throw new Error("Malformed fixture row.");
  return Object.fromEntries(fields.map((field, index) => [field, values[index]]));
});
const clubName = name => aliases[name] ?? name;
const clubs = [...new Set(matches.flatMap(match => [clubName(match.home_team), clubName(match.away_team)]))].sort();
const previous = await readFile(destination, "utf8");
const previousTable = JSON.parse(previous.match(/^const startingTable = (.*);$/m)[1]);
if (matches.length !== 380 || clubs.length !== 20 ||
    clubs.some(club => !previousTable.some(([known]) => known === club))) {
  throw new Error("The feed must contain the 380 fixtures for the simulator's 20 Premier League clubs.");
}

const previousResults = JSON.parse(previous.match(/^const realLeagueResults = (.*);$/m)?.[1] ?? "[]");
const pairKey = (home, away) => JSON.stringify([home, away]);
const published = new Map(previousResults.map(row => [pairKey(row[1], row[2]), row]));
const scorePair = match => [match.home_score, match.away_score].map(score => score?.trim() ? Number(score) : NaN);
const validScores = scores => scores.every(validScore);
const candidates = matches.filter(match => match.finished === "0"
  && Number.isFinite(Date.parse(match.kickoff_time)) && !verifiedFinals.has(match.fixture_id)
  && !published.has(pairKey(clubName(match.home_team), clubName(match.away_team))))
  .map(match => [londonDate.format(new Date(match.kickoff_time)),clubName(match.home_team),clubName(match.away_team),...scorePair(match)]);
const crests=runInNewContext(await readFile(new URL("./club-branding.js",import.meta.url),"utf8")+"\nclubCrestUrls");
const teamIds=Object.fromEntries(Object.entries(crests).map(([club,url])=>[club,/\/(\d+)\.png$/.exec(url)?.[1]]));
const backup = localFile ? new Map() : await scoreboardFinals("premier-league",candidates,teamIds);
let independentlyVerified = 0;
const overdue = [];

const table = new Map(clubs.map(club => [club, [club, 0, 0, 0, 0, 0, 0, 0]]));
const fixtures = [];
const completed = [];
const ids = new Set();
const pairs = new Set();
const clubDates = new Set();
for (const match of matches) {
  const home = clubName(match.home_team);
  const away = clubName(match.away_team);
  const pair = JSON.stringify([home, away]);
  if (!match.fixture_id || ids.has(match.fixture_id) || pairs.has(pair) || home === away) {
    throw new Error("Duplicate or invalid fixture " + match.fixture_id);
  }
  ids.add(match.fixture_id);
  pairs.add(pair);

  const kickoff = new Date(match.kickoff_time);
  if (!Number.isFinite(+kickoff) || !["0", "1"].includes(match.finished)) {
    throw new Error("Fixture needs a confirmed date and status: " + match.fixture_id);
  }
  const date = londonDate.format(kickoff);
  if (date < "2026-08-01" || date >= "2027-07-01") throw new Error("Fixture is outside the season: " + date);
  for (const club of [home, away]) {
    const key = JSON.stringify([date, club]);
    if (clubDates.has(key)) throw new Error(club + " has two fixtures dated " + date);
    clubDates.add(key);
  }
  let verified = match.finished === "0" ? verifiedFinals.get(match.fixture_id) ?? published.get(pair) : null;
  const scoresFromFeed = scorePair(match);
  if (match.finished === "0" && !verified) {
    verified=backup.get(resultKey([date,home,away]));
    if(verified)independentlyVerified++;
  }
  if (verified && (verified[0] !== date || verified[1] !== home || verified[2] !== away)) {
    throw new Error("Verified result does not match the fixture: " + match.fixture_id);
  }
  if (match.finished === "0" && !verified) {
    if (Date.now() - +kickoff > 4 * 60 * 60 * 1000) {
      overdue.push(date + " " + home + " v " + away);
    }
    fixtures.push([date, home, away]);
    continue;
  }

  const scores = verified ? verified.slice(3) : scoresFromFeed;
  if (!validScores(scores)) {
    throw new Error("Missing or invalid final score: " + match.fixture_id);
  }
  const [homeGoals, awayGoals] = scores;
  completed.push([date, home, away, homeGoals, awayGoals]);
  for (const [club, gf, ga] of [[home, homeGoals, awayGoals], [away, awayGoals, homeGoals]]) {
    const row = table.get(club);
    row[1]++;
    row[gf > ga ? 2 : gf === ga ? 3 : 4]++;
    row[5] += gf;
    row[6] += ga;
    row[7] += gf > ga ? 3 : gf === ga ? 1 : 0;
  }
}

const finishedPairs = new Set(completed.map(([, home, away]) => JSON.stringify([home, away])));
if (previousResults.some(([, home, away]) => !finishedPairs.has(JSON.stringify([home, away]))) ||
    previousTable.some(([club, played]) => table.get(club)[1] < played)) {
  throw new Error("The feed lost previously completed matches. Keeping the published snapshot.");
}

const byDate = ([dateA, clubA], [dateB, clubB]) => dateA.localeCompare(dateB) || clubA.localeCompare(clubB);
const output = "// Generated by refresh-league-start.mjs from pl-catalogue.\n"
  + "const startingTable = " + JSON.stringify([...table.values()]) + ";\n"
  + "const leagueFixtures = " + JSON.stringify(fixtures.sort(byDate)) + ";\n"
  + "const realLeagueResults = " + JSON.stringify(completed.sort(byDate)) + ";\n";
if (previous !== output) {
  const pending = new URL("./league-data.js.tmp", import.meta.url);
  await writeFile(pending, output);
  await rename(pending, destination);
}
console.log(completed.length + " final scores and " + fixtures.length + " outstanding fixtures validated.");
const summary = [
  "### Premier League result freshness",
  "- Latest published final: " + (completed.at(-1)?.[0] ?? "none"),
  "- Finals independently verified this run: " + independentlyVerified,
  "- Fixtures still unconfirmed more than four hours after kickoff: " + overdue.length,
  ...overdue.map(fixture => "  - " + fixture),
].join("\n");
if (overdue.length) console.warn("::warning::Premier League snapshot is missing " + overdue.length + " fixtures pending final verification.");
if (process.env.GITHUB_STEP_SUMMARY) {
  await appendFile(process.env.GITHUB_STEP_SUMMARY, summary + "\n");
}
console.log(summary);
