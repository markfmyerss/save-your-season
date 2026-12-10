import {readFile} from "node:fs/promises";

// Both weekly snapshots use the same verified results as the live career.
export async function verifiedFixtures(rows, clubKey) {
  const source = await readFile(new URL("./league-data.js", import.meta.url), "utf8");
  const results = JSON.parse(source.match(/^const realLeagueResults = (.*);$/m)[1]);
  const pair = (home, away) => clubKey(home) + ":" + clubKey(away);
  const dates = new Intl.DateTimeFormat("en-CA", {timeZone:"Europe/London", year:"numeric", month:"2-digit", day:"2-digit"});
  const byPair = new Map(rows.map(row => [pair(row.home_team, row.away_team), row]));
  return results.map(([date, home, away, hg, ag]) => {
    const row = byPair.get(pair(home, away));
    if (!row || dates.format(new Date(row.kickoff_time)) !== date) {
      throw new Error("Verified fixture missing or rescheduled in catalogue: " + home + " v " + away);
    }
    return {...row, home_score:String(hg), away_score:String(ag), finished:"1"};
  }).sort((a,b) => a.kickoff_time.localeCompare(b.kickoff_time));
}
