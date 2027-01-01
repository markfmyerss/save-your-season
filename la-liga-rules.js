// RFEF competition regulations, article 29.3.
function rankLaLiga(rows, matches, overallOrder) {
  const groups = new Map();
  for (const row of [...rows].sort(overallOrder)) {
    if (!groups.has(row.points)) groups.set(row.points, []);
    groups.get(row.points).push(row);
  }

  function resolveTie(group) {
    if (group.length < 2) return group;
    const clubs = new Map(group.map(({club}) => [club, {points:0, difference:0}]));
    const pairings = new Set();
    for (const [home, away, homeGoals, awayGoals] of matches) {
      if (!clubs.has(home) || !clubs.has(away)) continue;
      const pairing = JSON.stringify([home, away]);
      if (pairings.has(pairing)) continue;
      pairings.add(pairing);
      const homeRow = clubs.get(home);
      const awayRow = clubs.get(away);
      homeRow.difference += homeGoals - awayGoals;
      awayRow.difference += awayGoals - homeGoals;
      homeRow.points += homeGoals > awayGoals ? 3 : Number(homeGoals === awayGoals);
      awayRow.points += awayGoals > homeGoals ? 3 : Number(homeGoals === awayGoals);
    }
    if (pairings.size !== group.length * (group.length - 1)) return group;

    const criteria = group.length === 2 ? ["difference"] : ["points", "difference"];
    for (const criterion of criteria) {
      const tied = new Map();
      const sorted = [...group].sort((a, b) => clubs.get(b.club)[criterion] - clubs.get(a.club)[criterion]);
      for (const row of sorted) {
        const value = clubs.get(row.club)[criterion];
        if (!tied.has(value)) tied.set(value, []);
        tied.get(value).push(row);
      }
      if (tied.size > 1) return [...tied.values()].flatMap(resolveTie);
    }
    return group;
  }
  return [...groups.values()].flatMap(resolveTie);
}

// 2026/27 registration dates: winter [opens, closes], summer closes. Later seasons
// assume the same. Spain: RFEF circular 84, article 23. Portugal: league notice
// no. 1. Netherlands: KNVB. MLS has not published its 2027 dates, so it has none.
const transferWindowDates={
  "premier-league":["01-01","02-01","09-01"],championship:["01-01","02-01","09-01"],
  bundesliga:["01-01","02-01","09-01"],"ligue-1":["01-01","02-01","09-01"],
  "serie-a":["12-28","02-01","09-01"],
  "la-liga":["01-02","02-01","09-01"],"segunda-division":["01-02","02-01","09-01"],
  "liga-portugal":["01-04","02-01","09-04"],eredivisie:["01-04","02-02","09-02"],
};
function winterTransferWindow(year, laLiga, id) {
  const [opens,closes]=transferWindowDates[id]??transferWindowDates[laLiga?"la-liga":"premier-league"];
  return {opening:(opens>"06-30"?year:year+1)+"-"+opens,closing:(year+1)+"-"+closes};
}
function summerTransferDeadline(id) { return "-"+(transferWindowDates[id]??transferWindowDates["premier-league"])[2]; }
