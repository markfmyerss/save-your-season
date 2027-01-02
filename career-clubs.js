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
const careerLeagueCatalog = createWorldOpeningCatalog({...Object.fromEntries(Object.entries(secondTierLeagueData).map(([id,d])=>[id,d.table.map(r=>r[0])])),"premier-league":premierCareerClubs,"la-liga":[...laLigaClubNames],...Object.fromEntries(europeanScouting.filter(l=>worldContinentalLeague(l.key)).map(l=>[l.key,l.clubs.map(c=>c.name)]))});
// Phase C1: the Portuguese and Dutch clubs are kept apart from the original
// catalogue, which older careers still use to tell where a club belongs.
const careerPinnedCatalog = createWorldOpeningCatalog(Object.fromEntries(Object.entries(worldScopedClubs).filter(([id])=>worldLeagueIsPinned(id))));
const careerStartCatalog = id => worldLeagueIsPinned(id) ? careerPinnedCatalog : careerLeagueCatalog;
const careerStartLeague = club => careerLeagueCatalog.leagueFor(club) ?? careerPinnedCatalog.leagueFor(club);
// Too few verified players for a full squad. They stay opponents until reviewed
// players are approved; no invented player fills the gap.
// None now: the owner approved cover for Moreirense and Rio Ave on 1 January 2027.
const careerClubsOnHold = Object.freeze({});
const canStartCareerAt = club => careerClubs.includes(club) && !Object.hasOwn(careerClubsOnHold,club) && (pinnedCareersOpen || !worldLeagueIsPinned(careerStartLeague(club)?.id));
const careerClubs = [...careerLeagueCatalog.playableClubs(),...careerPinnedCatalog.playableClubs()].sort((a,b)=>a.localeCompare(b,"en-GB"));

// Optional presentation preference; old saves intentionally omit this field.
const careerCurrencySymbols = Object.freeze({GBP:"£",USD:"$",EUR:"€"});
function validCareerCurrency(value){return typeof value==="string"&&Object.hasOwn(careerCurrencySymbols,value);}
const seasonSaveVersion = 7;
// Version 8 is written only by careers that pin a league list. Careers on the
// original seven leagues keep writing version 7, and older code refuses 8.
const pinnedLeaguesSaveVersion = 8;
// Version 9 is version 8 plus the separate MLS record (world version 7).
const mlsSaveVersion = 9;
// Version 10 (Phase C1): new careers that can manage Portuguese and Dutch clubs
// and play both added cups (world version 8).
const pinnedCareerSaveVersion = 10;
const careerSaveVersionFor = world => world?.version===8 ? pinnedCareerSaveVersion : world?.version===7 ? mlsSaveVersion : world?.version===6 ? pinnedLeaguesSaveVersion : seasonSaveVersion;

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

// V4 adds cup and qualification records to the existing compressed opening.
function validatePhase6dOpening(opening,clock,leagueId,pinnedCups=false){
  const keys=["fa","carabao","copa","dfb","coppa","cdf",...(pinnedCups?Object.values(worldPinnedCups):[]),...Object.values(worldPlayoffKeys)];
  if(opening.cups!==undefined){
    if(!opening.cups||typeof opening.cups!=="object"||Array.isArray(opening.cups))throw Error("Invalid cup collection");
    for(const [key,state] of Object.entries(opening.cups)){
      if(!keys.includes(key)||state.key!==key||state.year!==(opening.year??2026)||!Array.isArray(state.clubs)||new Set(state.clubs).size!==state.clubs.length||!Array.isArray(state.fixtures)||!state.matches||state.background!==undefined&&typeof state.background!=="boolean")throw Error("Invalid cup state");
      const ids=new Set();
      for(const row of state.fixtures){
        if(!seasonDate(row[0])||row[3]!==key||!state.clubs.includes(row[1])||!state.clubs.includes(row[2])||row[1]===row[2]||ids.has(row[4]))throw Error("Invalid cup fixture");
        ids.add(row[4]);
        const m=state.matches[row[4]];
        if(m&&(!Number.isInteger(m.homeGoals)||!Number.isInteger(m.awayGoals)||Math.min(m.homeGoals,m.awayGoals)<0||m.winner&&!row.slice(1,3).includes(m.winner)||row[0]>clock.date))throw Error("Invalid cup result");
      }
      if(Object.keys(state.matches).some(k=>!ids.has(k))||state.winner&&!state.clubs.includes(state.winner))throw Error("Invalid cup result identity");
    }
  }
  validateLeagueDeciders(opening.leagueDeciders,leagueId,opening.table.map(r=>r[0]),clock.atEnd,clock.date);
  const covered=["champions","europa","conference"].filter(k=>opening[k]?.qualification);
  if(covered.length){
    const seen=new Set();
    if(covered.length!==3)throw Error("Incomplete European qualification");
    for(const key of covered){
      const state=opening[key],q=state.qualification;
      if(!Array.isArray(q)||q.length!==36||state.clubs?.length!==36||q.some((r,i)=>r.club!==state.clubs[i]||typeof r.reason!=="string"||seen.has(r.club)||(seen.add(r.club),false)))throw Error("Invalid European qualification");
    }
  }
}

function parseSeasonSave(raw) {
  const save = unpackCareerSaveSections(JSON.parse(raw));
  const {opening, clock, league, transfers, teamSheet} = save;
  if(save.displayCurrency!==undefined&&!validCareerCurrency(save.displayCurrency))throw Error("Invalid display currency");
  const originalLeague=careerStartLeague(save.managedClub ?? originalManagedClub);
  const leagueDefinition=save.version>=5?worldLeagueDefinition(save.world?.primaryLeagueId):originalLeague;
  if(!worldLeagueIsPlayable(leagueDefinition?.id)||!originalLeague||leagueDefinition.country!==originalLeague.country||save.version<6&&leagueDefinition.id!==originalLeague.id||worldLeagueIsPinned(leagueDefinition.id)&&save.version!==pinnedCareerSaveVersion)throw Error("Invalid managed league identity");
  if (![1,2,3,4,5,6,seasonSaveVersion,pinnedLeaguesSaveVersion,mlsSaveVersion,pinnedCareerSaveVersion].includes(save.version) || (save.version<3&&worldContinentalLeague(leagueDefinition?.id)) || (save.version<5&&worldSecondTier(leagueDefinition?.id)) || !seasonDate(opening.startDate) || !seasonDate(clock.date)
    || !leagueDefinition || !careerClubs.includes(save.managedClub ?? originalManagedClub)
    || !opening.table?.some(([club]) => club === (save.managedClub ?? originalManagedClub))
    || !Array.isArray(opening.fixtures) || !Array.isArray(opening.realResults) || opening.table?.length !== leagueDefinition.clubCount
    || opening.fixtures.length + opening.realResults.length !== leagueDefinition.fixtureCount
    || !Array.isArray(clock.otherMatches) || typeof clock.atEnd !== "boolean"
    || (clock.active && !seasonDate(clock.active.fixture?.date))
    || !seasonEntries(league.standings) || league.standings.length !== leagueDefinition.clubCount
    || !seasonEntries(league.results) || !seasonEntries(league.reports)
    || !Number.isFinite(transfers.budget) || !Number.isFinite(transfers.plan?.january)
    || !Number.isFinite(transfers.plan?.summer) || !["realistic", "custom"].includes(transfers.plan.mode)
    || !Array.isArray(transfers.players) || !Array.isArray(transfers.clubs)
    || !Array.isArray(transfers.outgoing) || !seasonEntries(transfers.signings)
    || !transfers.rosters || !Array.isArray(teamSheet.order) || typeof teamSheet.formation !== "string") {
    throw new Error("Invalid season save");
  }
  if(save.archive!==undefined)save.archive=unpackCareerArchiveYears(save.archive);
  leagueBalance(opening.balanceVersion);suspensionRules(opening.suspensionRules);validateExpansionFinances(opening.expansionFinances);validateRecruitmentRules(opening);
  save.world=save.version===1?restoreCareerWorld(save,careerLeagueCatalog):save.version===2?worldRestoreV2(save,leagueDefinition.id):worldRestoreV3(save,leagueDefinition.id);
  if(save.version>=4)validatePhase6dOpening(opening,clock,leagueDefinition.id,save.version===pinnedCareerSaveVersion);
  if(save.version>=6)validateMovementSave(save,originalLeague.id);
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
