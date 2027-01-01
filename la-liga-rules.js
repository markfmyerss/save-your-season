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

function winterTransferWindow(year, laLiga, id) {
  if(id==="serie-a")return {opening:year+"-12-28",closing:(year+1)+"-02-01"};
  // Portugal (league notice no. 1) and the Netherlands (KNVB), 2026/27. Later seasons assume the same dates.
  if(id==="liga-portugal"||id==="eredivisie")return {opening:(year+1)+"-01-04",closing:(year+1)+(id==="eredivisie"?"-02-02":"-02-01")};
  // La Liga's 2026/27 dates are confirmed. The same dates are used for the simulated 2027/28 season.
  const day = laLiga ? "02" : "01";
  return {opening:(year + 1) + "-01-" + day, closing:(year + 1) + "-02-" + day};
}
