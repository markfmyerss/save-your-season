const legacySaveKey = "pl-transfer-simulator:season";
const careerSavePrefix = legacySaveKey + ":";
const legacyCareerId = "legacy";

function validCareerId(id) {
  return id === legacyCareerId || /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id ?? "");
}

function careerStorageKey(id) {
  return id === legacyCareerId ? legacySaveKey : careerSavePrefix + id;
}

function careerUrl(id, club) {
  const params = new URLSearchParams({save:id});
  if (club) params.set("club", club);
  return "career.html?" + params + "#calendar";
}

function shortlistKey(id, club) {
  const prefix = "pl-transfer-simulator:shortlist:v1";
  if (id !== legacyCareerId) return prefix + ":save:" + id;
  return club === originalManagedClub ? prefix : prefix + ":managed:" + club;
}

const originalManagedClub = "Manchester United";
const premierCareerClubs = startingTable.map(([club]) => club);
const careerClubs = [...premierCareerClubs, ...laLigaClubNames].sort((a, b) => a.localeCompare(b, "en-GB"));

const seasonSaveVersion = 1;

function seasonDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(value));
}

function seasonEntries(value) {
  return Array.isArray(value) && value.every(entry =>
    Array.isArray(entry) && entry.length === 2 && typeof entry[0] === "string" && entry[1] !== null
  );
}

// Intern report player snapshots to keep three-season careers within browser
// storage limits. Historical reports retain the exact player data used at kick-off.
function compactCareerLeague(league){
  const players=[],indices=new Map();
  const intern=player=>{if(player==null)return null;const key=JSON.stringify(player);if(!indices.has(key)){indices.set(key,players.length);players.push(player);}return indices.get(key);};
  const report=entry=>{
    const [id,value]=entry;
    const encodeSubs=subs=>subs?.map(sub=>({...sub,in:intern(sub.in),out:intern(sub.out)}));
    const encodeSheet=sheet=>sheet?{...sheet,...(sheet.subs?{subs:encodeSubs(sheet.subs)}:{})}:sheet;
    return [id,{...value,...(value.lineups?{lineups:value.lineups.map(([club,lineup])=>[club,lineup.map(intern)])}:{}),
      ...(value.lineup?{lineup:value.lineup.map(intern)}:{}),
      ...(value.subs?{subs:encodeSubs(value.subs)}:{}),
      ...(value.teamSheets?{teamSheets:Object.fromEntries(Object.entries(value.teamSheets).map(([club,sheet])=>[club,encodeSheet(sheet)]))}:{}),
      ...(value.teamSheet?{teamSheet:encodeSheet(value.teamSheet)}:{}),
      ...(value.events?{events:value.events.map(e=>({...e,scorer:intern(e.scorer),assist:intern(e.assist)}))}:{})}];
  };
  const reports=league.reports.map(report),results=league.results.map(report);
  return {...league,reports,results,reportPlayers:players};
}
function expandCareerLeague(league){
  if(!Array.isArray(league.reportPlayers))return league;
  const player=index=>index==null?null:league.reportPlayers[index];
  const report=([id,value])=>{
    const decodeSubs=subs=>subs?.map(sub=>({...sub,in:player(sub.in),out:player(sub.out)}));
    const decodeSheet=sheet=>sheet?{...sheet,...(sheet.subs?{subs:decodeSubs(sheet.subs)}:{})}:sheet;
    return [id,{...value,...(value.lineups?{lineups:value.lineups.map(([club,lineup])=>[club,lineup.map(player)])}:{}),
      ...(value.lineup?{lineup:value.lineup.map(player)}:{}),
      ...(value.subs?{subs:decodeSubs(value.subs)}:{}),
      ...(value.teamSheets?{teamSheets:Object.fromEntries(Object.entries(value.teamSheets).map(([club,sheet])=>[club,decodeSheet(sheet)]))}:{}),
      ...(value.teamSheet?{teamSheet:decodeSheet(value.teamSheet)}:{}),
      ...(value.events?{events:value.events.map(e=>({...e,scorer:player(e.scorer),assist:player(e.assist)}))}:{})}];
  };
  const expanded={...league,reports:league.reports.map(report),results:league.results.map(report)};delete expanded.reportPlayers;return expanded;
}

function parseSeasonSave(raw) {
  const save = unpackCareerSaveSections(JSON.parse(raw));
  const {opening, clock, league, transfers, teamSheet} = save;
  if (save.version !== seasonSaveVersion || !seasonDate(opening.startDate) || !seasonDate(clock.date)
    || !careerClubs.includes(save.managedClub ?? originalManagedClub)
    || !opening.table?.some(([club]) => club === (save.managedClub ?? originalManagedClub))
    || !Array.isArray(opening.fixtures) || !Array.isArray(opening.realResults) || opening.table?.length !== 20
    || opening.fixtures.length + opening.realResults.length !== 380
    || !Array.isArray(clock.otherMatches) || typeof clock.atEnd !== "boolean"
    || (clock.active && !seasonDate(clock.active.fixture?.date))
    || !seasonEntries(league.standings) || league.standings.length !== 20
    || !seasonEntries(league.results) || !seasonEntries(league.reports)
    || !Number.isFinite(transfers.budget) || !Number.isFinite(transfers.plan?.january)
    || !Number.isFinite(transfers.plan?.summer) || !["realistic", "custom"].includes(transfers.plan.mode)
    || !Array.isArray(transfers.players) || !Array.isArray(transfers.clubs)
    || !Array.isArray(transfers.outgoing) || !seasonEntries(transfers.signings)
    || !transfers.rosters || !Array.isArray(teamSheet.order) || typeof teamSheet.formation !== "string") {
    throw new Error("Invalid season save");
  }
  if(save.archive!==undefined)save.archive=unpackCareerArchive(save.archive);
  save.league=expandCareerLeague(league);
  if(save.development?.customRatings!==undefined){
    if(!Array.isArray(save.development.customRatings))throw Error("Invalid custom ratings");
    if(save.development.customRatings.length)save.development.customRatings=validateCustomRatings(save.development.customRatings);
  }
  if(save.development?.skillProfileCodec!==undefined){
    save.development.skillProfiles=unpackSkillProfiles(save.development.skillProfiles,save.development.skillProfileCodec);
    delete save.development.skillProfileCodec;
  }
  return save;
}
