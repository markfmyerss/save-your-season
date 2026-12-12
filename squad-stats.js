let squadStatsRequest;
const statsSquadSort = {column:"goals", direction:-1};
bindSquadSort("#squad-stats", statsSquadSort, renderSquadStats);
const statsNameAliases = {
  olivermcburnie:"olimcburnie",
  charalamboskostoulas:"charalamposkostoulas",
  andyrobertson:"andrewrobertson",
};

function statsNameKey(name) {
  const key = valuationKey(name);
  return statsNameAliases[key] ?? key;
}

function loadRealPlayerStats() {
  return squadStatsRequest ??= fetch(isLaLigaCareer ? "la-liga-match-details.json" : "player-stats-data.json", {cache:"no-cache", signal:AbortSignal.timeout(12000)})
    .then(response => {
      if (!response.ok) throw new Error("Real player stats unavailable.");
      return response.json();
    }).then(({matches}) => isLaLigaCareer
      ? Object.fromEntries(Object.entries(matches).filter(([,match]) => match.events).map(([key,match]) => [key,match.events]))
      : matches).catch(error => {
      squadStatsRequest = null;
      throw error;
    });
}

function statsIdentity(club, name) {
  const key = valuationClub(club) + ":" + valuationKey(name);
  const alias = valuationAliases[key];
  if (key === "arsenal:gabrielmagalhaes") return "arsenal:gabriel";
  return valuationClub(club) + ":" + statsNameKey(alias ?? name);
}

function realStatsForSave(data, realFixtures = seasonRealResults) {
  const totals = new Map();
  const identities = new Map();
  const leagueNames = new Map();
  const players = new Map();
  let covered = 0;
  const credit = (team, [id, name], field) => {
    const key = statsIdentity(team, name);
    if (!identities.has(key)) identities.set(key, new Set());
    identities.get(key).add(id);
    const nameKey = statsNameKey(name);
    if (!leagueNames.has(nameKey)) leagueNames.set(nameKey, new Set());
    leagueNames.get(nameKey).add(id);
    if (!totals.has(id)) totals.set(id, [0, 0]);
    totals.get(id)[field]++;
    if (!players.has(id)) players.set(id, {name, clubs:new Set()});
    players.get(id).clubs.add(team);
  };
  for (const fixture of realFixtures) {
    const events = data?.[JSON.stringify(fixture)];
    if (!events) continue;
    covered++;
    for (const [team, scorer, assist] of events) {
      credit(team, scorer, 0);
      if (assist) credit(team, assist, 1);
    }
  }
  return {totals, identities, leagueNames, players, covered};
}

function statsForSquad(real, archive = null) {
  const squad = archive?.squad ?? managedPlayers();
  const byId = new Map(squad.map(player => [player.id, player]));
  const byIdentity = new Map();
  const rows = new Map(squad.map(player => [player.id, {player, real:[0, 0], sim:[0, 0]}]));
  for (const player of squad) {
    const signing = negotiatedSignings.get(player.id.replace(/^market-signing-/, ""));
    const keys = new Set([statsIdentity(managedClub, player.name)]);
    if (signing) keys.add(statsIdentity(signing.player.club, signing.player.name));
    for (const deal of outgoingDeals) {
      if (deal.player.id === player.id && (!archive || (deal.year ?? 2026) <= archive.year)) keys.add(statsIdentity(deal.club, player.name));
    }
    const realIds = new Set();
    for (const key of keys) {
      byIdentity.set(key, player);
      const ids = real.identities.get(key);
      if (ids?.size === 1) realIds.add(ids.values().next().value);
    }
    // A player may have contributed in the Premier League before a real-world club move.
    const leagueIds = real.leagueNames.get(statsNameKey(player.name));
    if (!realIds.size && leagueIds?.size === 1) realIds.add(leagueIds.values().next().value);
    if (realIds.size === 1) rows.get(player.id).real = real.totals.get(realIds.values().next().value);
  }

  const matches = archive ? archive.matches.map(match => ({events:archivedMatchEvents(match,archive)})) : reports.values();
  for (const {events = []} of matches) {
    for (const {team, scorer, assist} of events) {
      addSimStat(team, scorer, 0);
      addSimStat(team, assist, 1);
    }
  }
  function addSimStat(team, eventPlayer, field) {
    if (!eventPlayer) return;
    const player = byId.get(eventPlayer.id) ?? byIdentity.get(statsIdentity(team, eventPlayer.name));
    if (player) rows.get(player.id).sim[field]++;
  }
  return [...rows.values()].map(row => ({
    ...row, goals:row.real[0] + row.sim[0], assists:row.real[1] + row.sim[1],
  })).sort((a, b) => compareSquadValues(a, b, statsSquadSort));
}

async function renderSquadStats() {
  const status = document.querySelector("#squad-stats-status");
  const body = document.querySelector("#squad-stats-rows");
  const hash = location.hash;
  const archive = archiveForYear(Number(hash.split("/")[2]));
  const realFixtures = archive?.realResults ?? seasonRealResults;
  const count = realFixtures.length;
  showHistorySeason("stats", previousSeasonArchive, archive?.year);
  if (archive) document.querySelector("#squad-player-count").textContent = archive.squad.length + " players";
  let data;
  if (count) {
    if (!squadStatsRequest) status.textContent = "Loading season totals…";
    try {
      data = await loadRealPlayerStats();
    } catch {
      // The saved match reports can still supply the simulated portion.
    }
    if (location.hash !== hash) return;
  }

  const real = realStatsForSave(data, realFixtures);
  const season = careerSeasonLabel(archive?.year ?? seasonYear);
  const summary = season + " " + careerLeagueName;
  status.textContent = !count || real.covered === count ? summary
    : summary + " · Starting player records are incomplete. Some totals may be low.";

  body.replaceChildren(...statsForSquad(real, archive).map(({player, goals, assists}) => {
    const row = document.createElement("tr");
    const name = document.createElement("th");
    name.scope = "row";
    if (archive) name.textContent = player.name;
    else name.append(squadPlayerLink(player, "stats"));
    row.append(name);
    setCells(row, [goals, assists]);
    row.cells[1].className = row.cells[2].className = "squad-stat-total";
    return row;
  }));
}

function leagueStatTotals(real, matches) {
  const rows = new Map([...real.players].map(([id, {name, clubs}]) =>
    ["real:" + id, {name, clubs:new Set(clubs), totals:[...real.totals.get(id)]}]));
  const simulatedIds = new Map();
  const simulatedIdentities = new Map();

  function credit(team, player, field) {
    if (!player) return;
    const signing = player.id?.startsWith("market-signing-")
      ? negotiatedSignings.get(player.id.slice("market-signing-".length)) : null;
    const identity = signing ? statsIdentity(signing.player.club, signing.player.name) : statsIdentity(team, player.name);
    let key = player.id ? simulatedIds.get(player.id) : null;
    if (!key) {
      const exact = real.identities.get(identity);
      const candidates = exact ?? real.leagueNames.get(statsNameKey(player.name));
      key = candidates?.size === 1 ? "real:" + candidates.values().next().value
        : simulatedIdentities.get(identity) ?? "sim:" + (player.id ?? identity);
    }
    if (player.id) simulatedIds.set(player.id, key);
    simulatedIdentities.set(identity, key);
    if (!rows.has(key)) rows.set(key, {name:player.name, clubs:new Set(), totals:[0, 0]});
    const row = rows.get(key);
    row.clubs.add(team);
    row.totals[field]++;
  }

  for (const {events = []} of matches) {
    for (const {team, scorer, assist} of events) {
      credit(team, scorer, 0);
      credit(team, assist, 1);
    }
  }
  return [...rows.values()];
}

function renderLeagueLeaderboard(body, totals, field, emptyMessage) {
  const ranked = totals.filter(row => row.totals[field] > 0).sort((a, b) =>
    b.totals[field] - a.totals[field] || a.name.localeCompare(b.name));
  let rank = 0;
  const rows = [];
  for (const [index, player] of ranked.entries()) {
    const count = player.totals[field];
    if (index === 0 || count !== ranked[index - 1].totals[field]) rank = index + 1;
    if (rank > 10) break;
    const row = document.createElement("tr");
    setCells(row, [rank]);
    const name = document.createElement("th");
    name.scope = "row";
    const clubs = document.createElement("small");
    clubs.textContent = [...player.clubs].join(" · ");
    name.append(player.name, clubs);
    row.append(name);
    setCells(row, [count]);
    rows.push(row);
  }
  if (!rows.length) {
    const row = document.createElement("tr");
    const cell = row.insertCell();
    cell.colSpan = 3;
    cell.textContent = emptyMessage;
    rows.push(row);
  }
  body.replaceChildren(...rows);
}

async function renderLeagueLeaders(showingPrevious) {
  const hash = location.hash;
  const archive = showingPrevious ? archiveForYear(showingPrevious) : null;
  const realFixtures = archive?.realResults ?? (showingPrevious ? [] : seasonRealResults);
  const status = document.querySelector("#league-leaders-status");
  const unavailable = showingPrevious && !archive;
  let data;
  if (realFixtures.length) {
    if (!squadStatsRequest) status.textContent = "Loading season totals…";
    try {
      data = await loadRealPlayerStats();
    } catch {
      // Completed simulated matches remain available.
    }
    if (location.hash !== hash) return;
  }
  const real = realStatsForSave(data, realFixtures);
  const matches = archive ? archive.matches.map(match => ({events:archivedMatchEvents(match,archive)}))
    : unavailable ? [] : reports.values();
  const totals = leagueStatTotals(real, matches);
  status.textContent = careerSeasonLabel(showingPrevious || seasonYear)
    + (unavailable ? " · This save rolled over before match history was recorded."
      : real.covered < realFixtures.length ? " · Starting player records are incomplete. Some totals may be low."
      : " · Top 10 ranks");
  const empty = unavailable ? "Season stats unavailable." : "No goals recorded yet.";
  renderLeagueLeaderboard(document.querySelector("#league-goals"), totals, 0, empty);
  renderLeagueLeaderboard(document.querySelector("#league-assists"), totals, 1,
    unavailable ? empty : "No assists recorded yet.");
}
