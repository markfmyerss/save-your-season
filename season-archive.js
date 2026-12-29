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
    return [id, report.date, report.label, events, lineups, ...(report.analysis?.ratings?[report.incidents??[],report.analysis]:report.incidents?.length?[report.incidents]:[])];
  });
  const squad = snapshot.players.filter(player => {
    if(player.academyPromotedAt&&player.academyPromotedAt>(seasonYear+1)+"-06-30")return false;
    const signing = negotiatedSignings.get(player.id.replace(/^market-signing-/, ""));
    return signing?.year !== seasonYear || signing?.window !== "summer";
  }).map(p => ({id:p.id,name:p.name,position:p.position??null,birthDate:valuationBirthDate(p,managedClub)}));
  return {year:seasonYear,leagueId:careerLeagueId,transition:seasonOpening.transition,cups:seasonOpening.cups,leagueDeciders:seasonOpening.leagueDeciders, table:rankedStandings().map(({club,played,wins,draws,losses,gf,ga,points})=>[club,played,wins,draws,losses,gf,ga,points]), ...(previousSeasonArchive?{prior:{...previousSeasonArchive,table:previousSeasonArchive.table??seasonOpening.ratingTable}}:{}), ...Object.fromEntries(europeanKeys.map(key=>[key,seasonOpening[key]])), realResults:seasonRealResults, players, matches, squad};
}

const previousSeasonArchive = restoredSeason?.archive ?? null;
const careerArchives=new Map();
for(let archive=previousSeasonArchive;archive;archive=archive.prior)careerArchives.set(archive.year,archive);
const archiveForYear=year=>careerArchives.get(Number(year))??null;
const managedArchiveLeague=year=>archiveForYear(year)?.leagueId??(Number(year)===seasonYear-1?seasonOpening.ratingTableLeagueId:null)??careerLeagueCatalog.leagueFor(managedClub)?.id??careerLeagueId;
const historyTable=year=>archiveForYear(year)?.table??(Number(year)===seasonYear-1?seasonOpening.ratingTable:null);
const historyYears=()=>[...new Set([...careerArchives.keys(),...(seasonOpening.ratingTable?[seasonYear-1]:[])])].sort((a,b)=>b-a);
const archivedReportsFor=year=>new Map((archiveForYear(year)?.matches??[]).map(match=>[match[0],match]));
const archivedRealReportsFor=year=>realMatchReports(archiveForYear(year)?.realResults??[]);
const archivedReports = archivedReportsFor(seasonYear-1);
const archivedRealReports = archivedRealReportsFor(seasonYear-1);

function archivedPlayer(index,archive=previousSeasonArchive) {
  if (index === null) return null;
  const [id, name] = archive.players[index];
  return {id, name};
}

function archivedMatchEvents(match,archive=previousSeasonArchive) {
  return match[3].map(([team, scorer, assist, minute, clock]) => ({
    team, scorer:archivedPlayer(scorer,archive), assist:archivedPlayer(assist,archive), minute, clock,
  }));
}

function archivedMatchReport(id,year=seasonYear-1,knownMatch=null) {
  const archive=archiveForYear(year);
  const match = knownMatch??archivedReportsFor(year).get(id);
  if (!match) return archivedRealReportsFor(year).get(id);
  const [, date, label, , sheets] = match;
  const lineups = sheets.map(([club, lineup]) => [club, lineup.map(index=>archivedPlayer(index,archive))]);
  const teamSheets = Object.fromEntries(sheets.map(([club, , formation, subs]) => [club, {
    formation, subs:subs.map(([incoming, outgoing, minute]) => ({
      in:archivedPlayer(incoming,archive), out:archivedPlayer(outgoing,archive), minute,
    })),
  }]));
  return {date, label, events:archivedMatchEvents(match,archive), incidents:match[5]??[], analysis:match[6], lineups, teamSheets};
}
