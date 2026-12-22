import { appendFile, readFile, rename, writeFile } from "node:fs/promises";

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
const nameKey = name => name.toLowerCase().replace(/[^a-z0-9]/g, "")
  .replace("brightonandhovealbion", "brightonhovealbion");
const scorePair = match => [match.home_score, match.away_score].map(score => score?.trim() ? Number(score) : NaN);
const validScores = scores => scores.every(score => Number.isSafeInteger(score) && score >= 0);
const candidates = matches.filter(match => match.finished === "0" && validScores(scorePair(match))
  && Number.isFinite(Date.parse(match.kickoff_time)) && !verifiedFinals.has(match.fixture_id)
  && !published.has(pairKey(clubName(match.home_team), clubName(match.away_team))));
const boards = new Map();
let independentlyVerified = 0;
const overdue = [];
if (!localFile) {
  for (const date of new Set(candidates.map(match => londonDate.format(new Date(match.kickoff_time))))) {
    const day = date.replaceAll("-", "");
    try {
      const response = await fetch("https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard?dates=" + day,
        {signal:AbortSignal.timeout(15_000)});
      if (!response.ok) throw new Error("HTTP " + response.status);
      boards.set(date, (await response.json()).events ?? []);
    } catch (error) {
      console.warn("::warning::Independent final-score check unavailable for " + date + " (" + error.message + ")");
    }
  }
}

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
  if (match.finished === "0" && !verified && validScores(scoresFromFeed)) {
    const event = boards.get(date)?.find(candidate => {
      if (!candidate.status?.type?.completed || candidate.status.type.state !== "post"
        || !Number.isFinite(Date.parse(candidate.date)) || londonDate.format(new Date(candidate.date)) !== date) return false;
      const teams = candidate.competitions?.[0]?.competitors ?? [];
      return [[home, "home", scoresFromFeed[0]], [away, "away", scoresFromFeed[1]]].every(([club, venue, score]) =>
        teams.some(team => team.homeAway === venue && team.team?.displayName
          && nameKey(team.team.displayName) === nameKey(club) && team.score != null
          && String(team.score).trim() && Number(team.score) === score));
    });
    if (event) {
      verified = [date, home, away, ...scoresFromFeed];
      independentlyVerified++;
    }
  }
  if (verified && (verified[0] !== date || verified[1] !== home || verified[2] !== away)) {
    throw new Error("Verified result does not match the fixture: " + match.fixture_id);
  }
  if (match.finished === "0" && !verified) {
    if (validScores(scoresFromFeed) && Date.now() - +kickoff > 4 * 60 * 60 * 1000) {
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
  "- Scored fixtures still unconfirmed more than four hours after kickoff: " + overdue.length,
  ...overdue.map(fixture => "  - " + fixture),
].join("\n");
if (overdue.length) console.warn("::warning::Premier League snapshot is missing " + overdue.length + " scored fixtures pending final verification.");
if (process.env.GITHUB_STEP_SUMMARY) {
  await appendFile(process.env.GITHUB_STEP_SUMMARY, summary + "\n");
}
console.log(summary);
