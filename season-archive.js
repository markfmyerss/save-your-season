// Older match reports only need player names and IDs. Store each identity once.
function archiveCompletedSeason() {
  const players = [];
  const playerIndices = new Map();
  function playerIndex(player) {
    if (!player) return null;
    const key = JSON.stringify([player.id ?? null, player.name]);
    if (!playerIndices.has(key)) {
      playerIndices.set(key, players.length);
      players.push([player.id ?? null, player.name]);
    }
    return playerIndices.get(key);
  }
  const matches = [...reports].map(([id, report]) => {
    const events = (report.events ?? []).map(event =>
      [event.team, playerIndex(event.scorer), playerIndex(event.assist), event.minute, event.clock]);
    const lineups = (report.lineups ?? []).map(([club, lineup]) => {
      const sheet = report.teamSheets?.[club] ?? (club === managedClub ? report.teamSheet : null);
      const subs = (sheet?.subs ?? []).map(sub => [playerIndex(sub.in), playerIndex(sub.out), sub.minute]);
      return [club, lineup.map(playerIndex), sheet?.formation ?? null, subs];
    });
    return [id, report.date, report.label, events, lineups];
  });
  const squad = snapshot.players.filter(player => {
    const signing = negotiatedSignings.get(player.id.replace(/^market-signing-/, ""));
    return signing?.year !== seasonYear || signing?.window !== "summer";
  }).map(({id, name}) => ({id, name}));
  return {year:seasonYear, ...Object.fromEntries(europeanKeys.map(key=>[key,seasonOpening[key]])), realResults:seasonRealResults, players, matches, squad};
}

const previousSeasonArchive = restoredSeason?.archive ?? null;
const archivedReports = new Map((previousSeasonArchive?.matches ?? []).map(match => [match[0], match]));
const archivedRealReports = realMatchReports(previousSeasonArchive?.realResults ?? []);

function archivedPlayer(index) {
  if (index === null) return null;
  const [id, name] = previousSeasonArchive.players[index];
  return {id, name};
}

function archivedMatchEvents(match) {
  return match[3].map(([team, scorer, assist, minute, clock]) => ({
    team, scorer:archivedPlayer(scorer), assist:archivedPlayer(assist), minute, clock,
  }));
}

function archivedMatchReport(id) {
  const match = archivedReports.get(id);
  if (!match) return archivedRealReports.get(id);
  const [, date, label, , sheets] = match;
  const lineups = sheets.map(([club, lineup]) => [club, lineup.map(archivedPlayer)]);
  const teamSheets = Object.fromEntries(sheets.map(([club, , formation, subs]) => [club, {
    formation, subs:subs.map(([incoming, outgoing, minute]) => ({
      in:archivedPlayer(incoming), out:archivedPlayer(outgoing), minute,
    })),
  }]));
  return {date, label, events:archivedMatchEvents(match), lineups, teamSheets};
}
