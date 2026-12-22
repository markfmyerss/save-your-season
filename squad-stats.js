const squadStatsRequests=new Map();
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

function loadRealPlayerStats(leagueId=careerLeagueCatalog.leagueFor(managedClub)?.id??careerLeagueId) {
  if(!["premier-league","la-liga"].includes(leagueId))return Promise.resolve({});
  if(squadStatsRequests.has(leagueId))return squadStatsRequests.get(leagueId);
  const spain=leagueId==="la-liga";
  const request=fetch(spain?"la-liga-match-details.json":"player-stats-data.json",{cache:"no-cache",signal:AbortSignal.timeout(12000)})
    .then(response=>{if(!response.ok)throw new Error("Real player stats unavailable.");return response.json();})
    .then(({matches})=>spain?Object.fromEntries(Object.entries(matches).filter(([,match])=>match.events).map(([key,match])=>[key,match.events])):matches)
    .catch(error=>{squadStatsRequests.delete(leagueId);throw error;});
  squadStatsRequests.set(leagueId,request);return request;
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

// Derive managed-club simulated statistics from completed league reports.
// Historical source feeds contain goals/assists, not a complete minutes feed.
function simulatedSquadPerformance(squad,archive=null){
  const rows=new Map(squad.map(player=>[player.id,{apps:0,starts:0,minutes:0,simGoals:0,simAssists:0,cleanSheets:0,yellows:0,reds:0,ratingSum:0,ratingCount:0}]));
  const ids=new Map(squad.map(p=>[p.id,p.id]));
  const names=new Map(squad.map(p=>[statsNameKey(p.name),p.id]));
  const identity=p=>p&&(ids.get(p.id)??names.get(statsNameKey(p.name)));
  const matches=archive?(archive.matches??[]).map(m=>({
    label:m[2],analysis:m[6],events:archivedMatchEvents(m,archive),incidents:m[5]??[],
    lineups:(m[4]??[]).map(([club,lineup])=>[club,lineup.map(i=>archivedPlayer(i,archive))]),
    teamSheets:Object.fromEntries((m[4]??[]).map(([club,,,subs])=>[club,{subs:(subs??[]).map(([incoming,outgoing,minute])=>({in:archivedPlayer(incoming,archive),out:archivedPlayer(outgoing,archive),minute}))}]))
  })):reports.values();
  for(const report of matches){
    if(!report)continue;
    const lineup=report.lineups?.find(([club])=>club===managedClub)?.[1];
    if(!lineup)continue;
    const sheet=report.teamSheets?.[managedClub]??report.teamSheet;
    const minutesByPlayer=new Map();
    const add=(p,start,end,starter)=>{
      if(!p)return;const id=identity(p);if(!id||!rows.has(id))return;
      minutesByPlayer.set(id,{player:p,start,end,starter,goals:0,assists:0,yellows:0,reds:0});
    };
    for(const p of lineup)add(p,0,90,true);
    for(const sub of sheet?.subs??[]){
      const minute=Math.max(0,Math.min(90,sub.minute??60)),out=minutesByPlayer.get(identity(sub.out));
      if(out)out.end=Math.min(out.end,minute);
      add(sub.in,minute,90,false);
    }
    for(const event of report.incidents??[]){
      if(event.club!==managedClub)continue;
      const id=names.get(statsNameKey(event.player)),appearance=minutesByPlayer.get(id);
      if(!appearance)continue;
      if(event.type==="yellow")appearance.yellows++;
      else if(event.type==="red"){appearance.reds++;appearance.end=Math.min(appearance.end,event.minute);}
      else if(event.type==="injury")appearance.end=Math.min(appearance.end,event.minute);
    }
    for(const event of report.events??[]){
      if(event.team!==managedClub)continue;
      const scorer=minutesByPlayer.get(identity(event.scorer)),assist=minutesByPlayer.get(identity(event.assist));
      if(scorer)scorer.goals++;if(assist)assist.assists++;
    }
    let margin=null,conceded=null;
    const score=report.scoreline??(()=>{const m=/^(.*?) (\d+)–(\d+) (.+)$/.exec(report.label??"");return m?[m[1],m[4],Number(m[2]),Number(m[3])]:null;})();
    if(score){const [home,away,hg,ag]=score;if(home===managedClub){margin=hg-ag;conceded=ag;}else if(away===managedClub){margin=ag-hg;conceded=hg;}}
    const recorded=report.analysis?.ratings?.[report.analysis.clubs.indexOf(managedClub)];
    const grades=new Map(recorded?.map(([name,grade])=>[name,grade]));
    for(const [id,p] of minutesByPlayer){
      const row=rows.get(id),played=Math.max(0,p.end-p.start);
      // A player substituted on at 90 still made an appearance.
      row.apps++;row.starts+=Number(p.starter);row.minutes+=played;
      row.simGoals+=p.goals;row.simAssists+=p.assists;row.yellows+=p.yellows;row.reds+=p.reds;
      const cleanSheet=conceded===0&&played>=60;row.cleanSheets+=Number(cleanSheet);
      const estimate=grades.get(p.player.name)??(played>=10?performanceRating(p,margin,cleanSheet):null);
      if(estimate!=null){
        row.ratingSum+=estimate;row.ratingCount++;
      }
    }
  }
  for(const row of rows.values()){
    row.goals90=row.minutes?row.simGoals*90/row.minutes:null;
    row.assists90=row.minutes?row.simAssists*90/row.minutes:null;
    row.matchRating=row.ratingCount?row.ratingSum/row.ratingCount:null;
  }
  return rows;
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
  const performance=simulatedSquadPerformance(squad,archive);
  return [...rows.values()].map(row => ({
    ...row, ...performance.get(row.player.id), goals:row.real[0] + row.sim[0], assists:row.real[1] + row.sim[1],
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
    if (!squadStatsRequests.size) status.textContent = "Loading season totals…";
    try {
      data = await loadRealPlayerStats(archive?managedArchiveLeague(archive.year):careerLeagueId);
    } catch {
      // The saved match reports can still supply the simulated portion.
    }
    if (location.hash !== hash) return;
  }

  const real = realStatsForSave(data, realFixtures);
  const season = careerSeasonLabel(archive?.year ?? seasonYear);
  const summary=season+" "+worldLeagueDefinition(archive?managedArchiveLeague(archive.year):careerLeagueId).name;
  status.textContent = !count || real.covered === count ? summary
    : summary + " · Starting player records are incomplete. Some totals may be low.";

  body.replaceChildren(...statsForSquad(real, archive).map(({player,goals,assists,apps,starts,minutes,simGoals,simAssists,goals90,assists90,cleanSheets,yellows,reds,matchRating}) => {
    const row = document.createElement("tr");
    const name = document.createElement("th");
    name.scope = "row";
    if (archive) name.textContent = player.name;
    else name.append(squadPlayerLink(player, "stats"));
    row.append(name);
    setCells(row,[goals,assists,apps,starts,minutes.toLocaleString("en-GB"),simGoals,simAssists,goals90==null?"—":goals90.toFixed(2),assists90==null?"—":assists90.toFixed(2),cleanSheets,yellows,reds,matchRating==null?"—":matchRating.toFixed(2)]);
    row.cells[1].className=row.cells[2].className="squad-stat-total";
    row.cells[13].className="squad-match-rating";
    return row;
  }));
}

function renderProfilePerformance(player){
  const section=document.querySelector("#profile-performance");
  if(!section)return;
  const body=document.querySelector("#profile-performance-rows");
  section.hidden=!player;
  if(!player){body.replaceChildren();return;}
  const years=[seasonYear,...historyYears()],rows=[];
  for(const year of years){
    const archive=year===seasonYear?null:archiveForYear(year);
    const squad=archive?.squad??(year===seasonYear?managedPlayers():[]);
    const original=squad.find(p=>p.id===player.id);
    if(!original)continue;
    const stats=simulatedSquadPerformance([original],archive).get(original.id);
    if(!stats)continue;
    const row=document.createElement("tr");
    setCells(row,[careerSeasonLabel(year),stats.apps,stats.minutes.toLocaleString("en-GB"),stats.simGoals,stats.simAssists,stats.matchRating==null?"—":stats.matchRating.toFixed(2)]);
    rows.push(row);
  }
  body.replaceChildren(...rows);
  section.hidden=!rows.length;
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
    if (!squadStatsRequests.size) status.textContent = "Loading season totals…";
    try {
      data = await loadRealPlayerStats(archive?managedArchiveLeague(archive.year):careerLeagueId);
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
