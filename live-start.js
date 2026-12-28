function nextLeagueDate(date) {
  const day = new Date(date + "T00:00:00Z");
  day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, 10);
}

function startingTableThrough(clubs, results) {
  const table = new Map(clubs.map(([club]) => [club, [club, 0, 0, 0, 0, 0, 0, 0]]));
  for (const [, home, away, homeGoals, awayGoals] of results) {
    for (const [club, gf, ga] of [[home, homeGoals, awayGoals], [away, awayGoals, homeGoals]]) {
      const row = table.get(club);
      row[1]++;
      row[gf > ga ? 2 : gf === ga ? 3 : 4]++;
      row[5] += gf;
      row[6] += ga;
      row[7] += gf > ga ? 3 : gf === ga ? 1 : 0;
    }
  }
  return [...table.values()];
}

// A fresh career shares a clock across every domestic league. If a recent
// match is still unconfirmed, start on that matchday rather than pretending
// it was postponed. Older unresolved rows are handled by the isolated fallback.
function coherentLiveStart(today, sources) {
  const pastWeek = new Date(today + "T00:00:00Z");
  pastWeek.setUTCDate(pastWeek.getUTCDate() - 7);
  const floor = pastWeek.toISOString().slice(0, 10);
  return sources.flatMap(source => source.fixtures)
    .map(row => row[0]).filter(date => date >= floor && date < today)
    .sort()[0] ?? today;
}

function buildLiveStart(startDate, table, publishedFixtures, publishedResults) {
  const realResults = publishedResults.filter(([date]) => date <= startDate);
  const futureResults = publishedResults.filter(([date]) => date > startDate);
  const fixtures = publishedFixtures.filter(([date]) => date >= startDate).map(row => row.slice())
    .concat(futureResults.map(([date, home, away]) => [date, home, away]));
  const overdue = publishedFixtures.filter(([date]) => date < startDate);
  const booked = new Map();
  function book([date, home, away]) {
    if (!booked.has(date)) booked.set(date, new Set());
    const clubs = booked.get(date);
    clubs.add(home);
    clubs.add(away);
  }
  fixtures.forEach(book);
  realResults.forEach(book);

  const rescheduledFixtures = [];
  const earliest = nextLeagueDate(startDate);
  for (const [original, home, away] of overdue) {
    let date = earliest;
    while (booked.get(date)?.has(home) || booked.get(date)?.has(away)) date = nextLeagueDate(date);
    const fixture = [date, home, away];
    book(fixture);
    fixtures.push(fixture);
    rescheduledFixtures.push([...fixture, original]);
  }
  fixtures.sort(([a, homeA], [b, homeB]) => a.localeCompare(b) || homeA.localeCompare(homeB));
  return {
    startDate,
    table:futureResults.length ? startingTableThrough(table, realResults) : table,
    fixtures,
    realResults,
    rescheduledFixtures,
  };
}

// Apply late confirmations only to fixtures still waiting to be played in a live-start save.
function reconcileRescheduledResults(save, publishedResults, managedClub) {
  const opening = save?.opening;
  if (!opening?.rescheduledFixtures?.length || (opening.year ?? 2026) !== 2026) return;
  const {clock, league} = save;
  const finals = new Map(publishedResults.filter(([date]) => date <= opening.startDate)
    .map(result => [JSON.stringify(result.slice(0, 3)), result]));
  const settled = new Set();
  const standings = new Map(league.standings);
  for (const [date, home, away, original] of opening.rescheduledFixtures) {
    const actual = finals.get(JSON.stringify([original, home, away]));
    if (!actual || clock.atEnd || date < clock.date) continue;
    const managed = home === managedClub || away === managedClub;
    const queued = clock.otherMatches.some(match => match[0] === date && match[1] === home && match[2] === away);
    if (date === clock.date && !(managed ? clock.nextUnitedFixture === date : queued)) continue;
    if (managed && (clock.active?.fixture.date === date || league.results.some(([day]) => day === date))) continue;

    opening.realResults.push(actual);
    settled.add(JSON.stringify([date, home, away]));
    if (managed && clock.nextUnitedFixture === date) delete clock.nextUnitedFixture;
    const [, , , homeGoals, awayGoals] = actual;
    for (const [club, gf, ga] of [[home, homeGoals, awayGoals], [away, awayGoals, homeGoals]]) {
      const row = standings.get(club);
      row.played++;
      row.gf += gf;
      row.ga += ga;
      if (gf > ga) { row.wins++; row.points += 3; }
      else if (gf === ga) { row.draws++; row.points++; }
      else row.losses++;
    }
  }
  if (!settled.size) return;
  const keep = match => !settled.has(JSON.stringify(match.slice(0, 3)));
  opening.fixtures = opening.fixtures.filter(keep);
  opening.rescheduledFixtures = opening.rescheduledFixtures.filter(keep);
  clock.otherMatches = clock.otherMatches.filter(keep);
  opening.realResults.sort(([a, homeA], [b, homeB]) => a.localeCompare(b) || homeA.localeCompare(homeB));
  opening.table = startingTableThrough(opening.table, opening.realResults);
}
