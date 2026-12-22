// Career-native scorer and assist weights. No external player-record table.
// Only distribute goals which have already occurred; never change team odds.
const goalAttributionCache=new Map();
function attributionSkillFactor(attributes,overall,kind){
  if(!attributes||!Number.isFinite(overall))return 1;
  const weights=kind==="scorer"
    ?{finishing:.55,composure:.20,heading:.15,pace:.10}
    :{vision:.38,passing:.35,crossing:.15,dribbling:.12};
  if(!Object.keys(weights).every(k=>Number.isFinite(attributes[k])))return 1;
  const score=Object.entries(weights).reduce((sum,[k,w])=>sum+attributes[k]*w,0);
  // Overall and position already count in goalEvent. Use relative skill strength
  // rather than multiplying by raw ability a second time.
  const reference=overall<=80?overall:80+(overall-80)*.6;
  return Math.max(.75,Math.min(1.25,1+(score-reference)/100));
}
function careerGoalAttribution(player,club,role,kind){
  if(!role||role==="GK"||!player?.name||player.position==="GK")return 1;
  // Player development is initialized by the time a managed or CPU match runs.
  const identity=developmentIdentity(player,club),entry=developmentEntry(player,club);
  if(!entry)return 1;
  const stored=careerDevelopmentState.skillProfiles[identity];
  let saved=goalAttributionCache.get(identity);
  if(!saved||saved.ability!==entry[0]||saved.potential!==entry[1]||saved.position!==player.position||saved.stored!==stored){
    const age=calculatePlayerAge(valuationBirthDate(player,club),iso(simulationDate));
    const state=trialSkillPath(player,club,entry,age),overall=careerSkillModel.interpolateCurve(entry[0],trialDevelopmentCurve(player.position));
    saved={ability:entry[0],potential:entry[1],position:player.position,stored,scorer:attributionSkillFactor(state.attributes,overall,"scorer"),assist:attributionSkillFactor(state.attributes,overall,"assist")};
    goalAttributionCache.set(identity,saved);
  }
  return saved[kind]??1;
}

const leagueToday = new Intl.DateTimeFormat("en-CA", {
  timeZone:isLaLigaCareer ? "Europe/Madrid" : "Europe/London", year:"numeric", month:"2-digit", day:"2-digit",
}).format(new Date());
reconcileRescheduledResults(restoredSeason, careerLeagueData.realResults, managedClub);
const seasonOpening = restoredSeason?.opening ?? {
  ...buildLiveStart(leagueToday, careerLeagueData.table, careerLeagueData.fixtures, careerLeagueData.realResults),
  playerValues: simulationPlayerValues,
};
if (!Object.hasOwn(seasonOpening, "cpuSelection")) {
  const selection = isLaLigaCareer ? laLigaCareerData.selection : cpuSelectionSnapshot;
  seasonOpening.cpuSelection = selection.asOf <= seasonOpening.startDate
    && selection.matchCount <= seasonOpening.realResults.length ? selection : null;
}
if (!Object.hasOwn(seasonOpening, "cpuRosters")) {
  const current = simulationRosterSnapshot;
  seasonOpening.cpuRosters = !isLaLigaCareer && !restoredSeason && current.asOf <= seasonOpening.startDate
    && current.matchCount <= seasonOpening.realResults.length ? current : null;
}
const seasonYear = seasonOpening.year ?? 2026;
const finalSeasonYear = 2039;
const {opening:januaryOpening, closing:januaryClosing} = winterTransferWindow(seasonYear, isLaLigaCareer);
const nextSeasonButtons = document.querySelectorAll("[data-next-season]");
const seasonPlayerValues = new Map(seasonOpening.playerValues ?? simulationPlayerValues);
const seasonCpuProfiles = new Map(seasonOpening.cpuSelection?.players);
const {table: seasonTable, fixtures: seasonFixtures, realResults: seasonRealResults} = seasonOpening;
const addEuropeanAtStart=!restoredSeason||(seasonYear===2026&&restoredSeason.clock.date===seasonOpening.startDate&&!restoredSeason.clock.active&&!restoredSeason.league.reports.length);
if(addEuropeanAtStart)for(const key of europeanKeys)if(!seasonOpening[key])seasonOpening[key]=newChampionsSeason(seasonOpening.startDate,key);
let addedCupsAtStart=false;
if(!seasonOpening.cups){
  const current=restoredSeason?.clock.date??seasonOpening.startDate;
  seasonOpening.cups={};
  if(seasonYear===2026){
    for(const key of cupKeys){
      const first=domesticCupData[key].rounds[cupConfigs[key].first];
      if(!restoredSeason||current<=first[0].date){
        const state=newLiveCup(key,current);state.domestic=seasonTable.map(r=>r[0]);seasonOpening.cups[key]=state;addedCupsAtStart=true;
      }
    }
  }else if(!restoredSeason||current===seasonOpening.startDate&&!restoredSeason.clock.active&&!restoredSeason.league.reports.length){
    seasonOpening.cups=nextDomesticCups(seasonYear,seasonTable.map(r=>r[0]),Object.fromEntries(europeanKeys.filter(k=>seasonOpening[k]).map(k=>[k,seasonOpening[k]])),(seasonOpening.ratingTable??seasonTable).map(r=>({club:r[0]})));addedCupsAtStart=true;
  }
}
const isManagedFixture = ([, home, away]) => home === managedClub || away === managedClub;
const managedFixture = ([date, home, away, competition, id, stage]) => ({date, opponent:home === managedClub ? away : home, home:home === managedClub, ...(europeanKeys.includes(competition)||isCupCompetition(competition)?{competition,id,stage}:{})});
// Reconcile every competition together rather than bumping only the managed
// club's same-day cup matches. Preserve saved dates for the active matchday.
function rebalanceCareerCalendar(current,newDraw=false) {
  const origins = seasonOpening.fixtureScheduleOrigins ??= {};
  const changed = scheduleCareerFixtures({
    league:seasonFixtures, european:europeanFixtures(seasonOpening),
    cups:cupFixtures(seasonOpening), realResults:seasonRealResults, current, origins, newDraw,
    isCompleted:row=>Boolean(row[3] && (seasonOpening[row[3]] ?? allCupState(seasonOpening,row[3]))?.matches[row[4]]),
  });
  seasonFixtures.sort((a,b)=>a[0].localeCompare(b[0]));
  for(const state of [...europeanKeys.map(key=>seasonOpening[key]).filter(Boolean),...Object.values(seasonOpening.cups??{})])
    state.fixtures.sort((a,b)=>a[0].localeCompare(b[0]));
  // Late-confirmation bookkeeping must track the new simulation date, not the
  // original postponed date. Its original real fixture date stays the same.
  for(const row of seasonOpening.rescheduledFixtures??[]){
    const moved=seasonFixtures.find(f=>f[1]===row[1]&&f[2]===row[2]);
    if(moved)row[0]=moved[0];
  }
  return changed;
}
const scheduleMigrated = !restoredSeason?.clock.atEnd &&
  rebalanceCareerCalendar(restoredSeason?.clock.date ?? seasonOpening.startDate);
const remainingManagedFixtures = seasonFixtures.filter(isManagedFixture).map(managedFixture);
const playedManagedFixtures = seasonRealResults.filter(isManagedFixture);
const fixtures = [...playedManagedFixtures.map(managedFixture), ...remainingManagedFixtures];
function syncCompetitionCalendar(rebalance=true){
  if(rebalance && [...europeanFixtures(seasonOpening),...cupFixtures(seasonOpening)].some(row=>!Object.hasOwn(seasonOpening.fixtureScheduleOrigins??{},fixtureScheduleKey(row))))rebalanceCareerCalendar(iso(simulationDate),true);
  for(const row of [...seasonFixtures,...europeanFixtures(seasonOpening),...cupFixtures(seasonOpening)].filter(isManagedFixture)){
    const key=row[3];
    const candidate=managedFixture(row);
    const existing=key ? fixtures.find(f=>f.competition===key&&f.id===row[4])
      : remainingManagedFixtures.find(f=>!f.competition&&f.home===candidate.home&&f.opponent===candidate.opponent);
    const original=seasonOpening.fixtureScheduleOrigins?.[fixtureScheduleKey(row)];
    if(existing){
      existing.date=row[0];
      existing.originalDate=original;
      continue;
    }
    candidate.originalDate=original;
    fixtures.push(candidate);
    if(!key||!(seasonOpening[key]??allCupState(seasonOpening,key)).matches[row[4]])remainingManagedFixtures.push(candidate);
  }
  fixtures.sort((a,b)=>a.date.localeCompare(b.date));
  remainingManagedFixtures.sort((a,b)=>a.date.localeCompare(b.date));
}
function syncChampionsCalendar(){syncCompetitionCalendar();}
syncCompetitionCalendar(false);
function postponedLeagueOriginal(fixture) {
  return !fixture.competition && (seasonOpening.rescheduledFixtures??[]).find(row=>row[0]===fixture.date&&isManagedFixture(row))?.[3];
}
const standings = new Map(restoredSeason?.league.standings ?? seasonTable.map(([club, played, wins, draws, losses, gf, ga, points]) =>
  [club, {club, played, wins, draws, losses, gf, ga, points}]));
const recent = [];
const reports = new Map(restoredSeason?.league.reports);
const reportPicker = document.querySelector("#report-picker");
const simulatedOptions = document.querySelector("#simulated-report-options");
const realReports = realMatchReports(seasonRealResults);
function realMatchReports(fixtures) {
  return new Map(fixtures.map(([date, home, away, homeGoals, awayGoals]) => [
    "real-" + clubBranding[home][0] + "-" + clubBranding[away][0],
    {date, label:home + " " + homeGoals + "–" + awayGoals + " " + away, real:true},
  ]));
}
let otherMatches = [];

function setCells(row, values) {
  for (const value of values) row.insertCell().textContent = value;
}

function compareStanding(a, b) {
  return b.points - a.points || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || a.club.localeCompare(b.club);
}

function rankedStandings() {
  if (!isLaLigaCareer) return [...standings.values()].sort(compareStanding);
  const matches = seasonRealResults.map(match => match.slice(1));
  for (const report of reports.values()) {
    if (report.scoreline) {
      matches.push(report.scoreline);
      continue;
    }
    const match = /^(.*?) (\d+)–(\d+) (.+)$/.exec(report.label);
    if (match) matches.push([match[1], match[4], Number(match[2]), Number(match[3])]);
  }
  return rankLaLiga(standings.values(), matches, compareStanding);
}

function renderStandings(sorted = rankedStandings()) {
  document.querySelector("#standings").replaceChildren(...sorted.map((club, index) => {
    const row = document.createElement("tr");
    if (club.club === managedClub) {row.className = "united";row.dataset.managed="true";}
    row.dataset.zone=index<4?"champions":index===4?"europa":index>=sorted.length-3?"relegation":"neutral";
    setCells(row, [index + 1]);
    const clubCell=row.insertCell(),label=labeledClub(club.club);
    if(club.club!==managedClub){const link=document.createElement("a");link.className="club-squad-link";link.href=otherSquadRoute(club.club);link.title="View current "+club.club+" squad";link.append(label);clubCell.append(link);}else clubCell.append(label);
    setCells(row, [club.played,club.wins,club.draws,club.losses,club.gf,club.ga,club.gf - club.ga,club.points]);
    return row;
  }));
  return sorted.findIndex(club => club.club === managedClub) + 1;
}

function reportOption(id, date, label) {
  const option = document.createElement("option");
  option.value = id;
  option.textContent = date + " · " + label;
  return option;
}

function finishLeagueMatch(match) {
  recordMatchFitness(match);
  const {sides,events}=match;
  const [home, away] = sides.map(side => side.club);
  const [homeGoals, awayGoals] = sides.map(side => side.goals);
  for (const [team, gf, ga] of [[home,homeGoals,awayGoals],[away,awayGoals,homeGoals]]) {
    const club = standings.get(team);
    club.played++;
    club.gf += gf;
    club.ga += ga;
    if (gf > ga) { club.wins++; club.points += 3; }
    else if (gf === ga) { club.draws++; club.points++; }
    else club.losses++;
  }
  const label = home + " " + homeGoals + "–" + awayGoals + " " + away;
  const id = String(reports.size + 1);
  const lineups = sides.map(side => [side.club, side.lineup.filter(Boolean)]);
  const teamSheets = Object.fromEntries(sides.map(({club, formation, startingFormation, subs}) => [club, {formation:startingFormation??formation, subs}]));
  const report = {label, date:iso(simulationDate), events, ...(match.stats?{analysis:matchAnalysis(match)}:{}), ...(sides.some(side=>side.club===managedClub)?{incidents:match.incidents??[]}:{}), lineups, teamSheets,
    ...(isLaLigaCareer ? {scoreline:[home, away, homeGoals, awayGoals]} : {})};
  reports.set(id, report);
  const rank = renderStandings();
  document.querySelector("#league-ticker").textContent = label + " · " + managedClub + " #" + rank + ", " + standings.get(managedClub).points + " pts";
  if (location.hash === "#table/leaders") renderLeagueLeaders(false);
  addReportToView(id, report);
  document.querySelector("#league-results").replaceChildren(...recent);
}

function matchReportClub(club, side) {
  const team=document.createElement("span");
  team.className="result-club result-"+side;
  applyHomeKit(team,club,"--result-kit");
  const name=document.createElement("span");
  name.className="result-club-name";name.textContent=club;
  const crest=clubCrest(club);
  team.append(...(side==="home"?[crest,name]:[name,crest]));
  return team;
}
function matchReportLink(id, label, archiveYear, date) {
  const item = document.createElement("li");
  const link = document.createElement("a");
  link.href = "#report/" + id + (archiveYear ? "/" + archiveYear : "");
  const scoreline=/^(.*?) (\d+)–(\d+) (.+)$/.exec(label);
  if(!scoreline || !clubBranding[scoreline[1]] || !clubBranding[scoreline[4]]) {
    link.textContent=label;item.append(link);return item;
  }
  const [,home,hg,ag,away]=scoreline;
  link.className="result-scorecard";
  link.setAttribute("aria-label",label+(date?", "+date:"")+", open match report");
  const score=document.createElement("span");score.className="result-score";
  const scoreText=document.createElement("strong");scoreText.textContent=hg+"–"+ag;
  const status=document.createElement("small");status.textContent="FT";
  score.append(scoreText,status);
  link.append(matchReportClub(home,"home"),score,matchReportClub(away,"away"));
  item.append(link);
  return item;
}

function addReportToView(id, {date, label}) {
  const item = matchReportLink(id, label, null, date);
  simulatedOptions.prepend(reportOption(id, date, label));
  recent.unshift(item);
  if (recent.length > 12) recent.pop();
}

const publishedOpeningRosters = new Map(Object.entries(careerRosters));
let matchModel;

function initializeMatchModel() {
  const references = {...seasonOpening.lineupReferences};
  for (const [club] of seasonTable) {
    if (references[club]) continue;
    const roster = seasonOpening.cpuRosters?.squads[club] ?? publishedOpeningRosters.get(club) ?? careerRosters[club];
    references[club] = referenceLineup(cpuMatchPlan(club, roster));
  }
  seasonOpening.lineupReferences = references;
  // Keep league scoring calibrated to real opening results across seasons.
  // Historical team residuals still use their own season's observed mean.
  if(!Number.isFinite(seasonOpening.goalMeanAnchor)||seasonOpening.goalMeanAnchor<=0){
    const observed=seasonYear===2026?seasonTable:careerLeagueData.table;
    const games=observed.reduce((sum,row)=>sum+row[1],0),goals=observed.reduce((sum,row)=>sum+row[5],0);
    seasonOpening.goalMeanAnchor=games>0&&goals>0?goals/games:1.4;
  }
  matchModel = createMatchModel(seasonOpening.ratingTable ?? seasonTable, references, {
    goalMeanAnchor:seasonOpening.goalMeanAnchor,
    // Real opening results are useful evidence. Subsequent simulated results
    // contain more random noise and must not outweigh the current squad.
    historicalMaximum: seasonOpening.ratingTable ? 0.40 : 0.65,
  });
}

function rolloverLineupReferences(clubs) {
  const references = {};
  const wanted = new Set(clubs);
  for (const report of [...reports.values()].reverse()) {
    for (const [club, lineup] of report.lineups ?? []) {
      if (!wanted.has(club) || references[club] || lineup.length !== 11) continue;
      const formation = report.teamSheets?.[club]?.formation ?? (club === managedClub ? report.teamSheet?.formation : null);
      if (formation && Object.hasOwn(formations, formation)) {
        references[club] = referenceLineup(evaluateLineup(club, formation, lineup, []));
      }
    }
    if (Object.keys(references).length === wanted.size) break;
  }
  for (const club of clubs) {
    if (!references[club] && seasonOpening.lineupReferences?.[club]) references[club] = seasonOpening.lineupReferences[club];
  }
  return references;
}

function expectedGoals(home, away, homePlan, awayPlan) {
  if (!matchModel) initializeMatchModel();
  return matchGoalMeans(matchModel, home, away, homePlan, awayPlan);
}

function matchExpectedMeans(home,away,plans,neutral=false){
  const means=expectedGoals(home,away,...plans);
  const base=neutral?[bounded(means[0]/1.12,.15,4.2),bounded(means[1]/.88,.15,4.2)]:means;
  return tacticalGoalMeans(base,plans[0].tactics,plans[1].tactics);
}
function prepareMatch(home, away, neutral=false, context={}) {
  const clubs = [home, away];
  if(!matchModel)initializeMatchModel();
  const rosters=clubs.map(club=>club===managedClub?managedPlayers():simulationSquad(club));
  const plans = clubs.map((club,index) => club === managedClub ? managedMatchPlan(true,context) :
    cpuMatchPlan(club,availableMatchRoster(rosters[index],club,context.competition),{...context,opponent:clubs[1-index],useFitness:true}));
  const tie=matchTieContext(context);
  const tactics=matchTacticsForPlans(clubs,plans,tie);
  plans.forEach((plan,index)=>plan.tactics=tactics[index]);
  const means = matchExpectedMeans(home,away,plans,neutral);
  return {clubs,rosters,plans,means,tie,tactics};
}
function createLeagueMatch(home, away, neutral=false, context={}) {
  const {clubs,rosters,plans,means,tie,tactics}=prepareMatch(home,away,neutral,context);
  clubs.forEach((club,index)=>serveMatchSuspensions(rosters[index],club,context.competition));
  const day=fitnessDay();
  const sides = plans.map(({lineup, bench, roles, formation}, index) => {
    const side={club:clubs[index],mean:means[index],lineup,bench,roles,formation,startingFormation:formation,startingRoles:roles.slice(),onPitch:lineup.slice(),goals:0,subs:[],tactics:tactics[index],openingTactics:tactics[index],manualSubs:false};
    side.startFitness=fitnessKickoffSide(side,day);
    side.subPlan=newSubstitutionPlan(side);
    return side;
  });
  return {
    sides, tie, stats:sides.map(newMatchStats), changes:[], minute:0, events:[], incidents:[], competition:context.competition??null, availabilityMode:careerAvailabilityState.mode, fitnessMode:careerFitnessState.mode, modelVersion:goalModelVersion,...(neutral?{neutral:true}:{}),
    firstStoppage:1 + Math.floor(Math.random() * 3),
    secondStoppage:3 + Math.floor(Math.random() * 5),
  };
}

function addMatchCommentary(match, kind, text) {
  if (!match.commentary) return;
  match.commentary.push({clock:matchClockMinute(match), kind, text});
  if (match.commentary.length > 8) match.commentary.shift();
  if (kind === "goal" || kind === "phase") document.querySelector("#match-announcement").textContent = text;
}

function advanceLeagueMatch(match) {
  if (match.minute >= matchLength(match)) return;
  match.minute++;
  const [home, away] = match.sides;
  const extraMinute = extraTimeMinute(match);
  const duration = extraMinute === null ? regulationMatchLength(match) : 90;
  const goaltender = side => side.onPitch[side.roles.indexOf("GK")];
  const shot=shotForMinute(home.mean,away.mean,duration);
  // A legacy match already in progress has no record of its earlier attempts.
  if(match.stats)trackMatchMinute(match,shot);
  const goalSide=shot?.goal?shot.index:null;
  if (goalSide !== null) {
    const side = match.sides[goalSide];
    const roles = match.modelVersion === goalModelVersion ? side.roles : null;
    const event = goalEvent(side.club, side.onPitch, extraMinute ?? match.minute, roles);
    event.clock = matchClockMinute(match);
    side.goals++;
    match.events.push(event);
    const scorer = event.scorer?.name ?? side.club;
    const assist = event.assist ? " Assisted by " + event.assist.name + "." : "";
    addMatchCommentary(match, "goal", "Goal for " + side.club + ". " + scorer + "." + assist);
  } else if (match.commentary && shot) {
    const side = match.sides[shot.index];
    const keeper = goaltender(side === home ? away : home);
    if(keeper&&shot.onTarget){
      const defending=match.sides[1-shot.index],key=substitutionKey(keeper);
      defending.saves??={};
      defending.saves[key]=(defending.saves[key]??0)+1;
    }
    const shooter = pickPlayer(side.onPitch, player => scoringWeights[player.position] ?? 0);
    if (shooter) {
      const key=substitutionKey(shooter);
      side.shotImpact??={};
      side.shotImpact[key]=(side.shotImpact[key]??0)+(shot.onTarget?.08:0)-shot.xg*.45;
      const description = keeper && shot.onTarget
        ? keeper.name + " saves a shot from " + shooter.name + "."
        : shot.onTarget ? shooter.name + " has a shot cleared off the line." : shooter.name + " fires wide for " + side.club + ".";
      addMatchCommentary(match, "chance", description);
    }
  }

  const incidentCount=match.incidents?.length??0;
  const availabilityChanged=advanceMatchAvailability(match);
  if(match.stats&&match.incidents.length>incidentCount){
    for(const event of match.incidents.slice(incidentCount)){
      if(event.type!=="injury")match.stats[Number(event.club===away.club)].fouls++;
    }
  }
  const tacticChange=reactToMatch(match,incidentMinute(match),availabilityChanged||goalSide!==null);
  if((availabilityChanged||tacticChange)&&match.minute<=matchHalfEnd(match)){
    const plans=match.sides.map(side=>inPlayMatchPlan(side,Math.min(45,match.minute)));
    [home.mean,away.mean]=matchExpectedMeans(home.club,away.club,plans,match.neutral);
  }
  if (match.minute === matchHalfEnd(match)) addMatchCommentary(match, "phase", "Half-time.");
  if(extraMinute===105)addMatchCommentary(match,"phase","Extra-time interval.");
  if(match.minute>matchHalfEnd(match)){
    const regularMinute=extraMinute??(match.minute-(match.firstStoppage??0));
    let changed=availabilityChanged||tacticChange;
    for(const [index,side] of match.sides.entries()){
      if(side.club===managedClub&&side.manualSubs)continue;
      const opponent=match.sides[1-index];
      const batch=extraMinute===null?automaticSubstitutions(side,opponent,regularMinute,side.club===managedClub?0:(index?-1:1)*(match.tie?.lead??0)):
        extraMinute===105&&side.subs.length<6&&(new Set(side.subs.map(s=>s.minute)).size<4||side.subs.some(s=>s.minute===105))&&Math.random()<.72
          ?makeMatchSubstitutions(side,105,1,side.goals-opponent.goals+(index?-1:1)*(match.tie?.lead??0),6):[];
      if(!batch.length)continue;
      changed=true;
      addMatchCommentary(match,"substitution",side.club+" bring on "+batch.map(change=>change.in.name+" for "+change.out.name).join(", ")+".");
    }
    const refreshRatings=extraMinute===null?[50,60,70,80,90].includes(regularMinute):[100,105,110,120].includes(extraMinute);
    if((changed||refreshRatings)&&match.modelVersion===goalModelVersion&&match.sides.every(side=>side.formation&&Object.hasOwn(formations,side.formation))){
      const plans=match.sides.map(side=>inPlayMatchPlan(side,regularMinute));
      [home.mean,away.mean]=matchExpectedMeans(home.club,away.club,plans,match.neutral);
    }
  }
}

function advanceFixtureMatch(match,cupRow=null) {
  if (beginCupExtraTime(match,cupRow)) return;
  advanceLeagueMatch(match);
  beginCupExtraTime(match,cupRow);
}

function simulateOtherMatch(home, away) {
  const match = createLeagueMatch(home, away);
  while (match.minute < matchLength(match)) advanceLeagueMatch(match);
  finishLeagueMatch(match);
}

const scoringWeights = {GK:0, DEF:1, MID:3, FWD:7};
const assistWeights = {GK:0, DEF:2, MID:6, FWD:4};
function pickPlayer(players, weightOf) {
  const weights = players.map((player, index) => player ? weightOf(player, index) : 0);
  let pick = Math.random() * weights.reduce((sum, value) => sum + value, 0);
  return players.find((player, index) => (pick -= weights[index]) < 0);
}

function goalEvent(team, lineup, minute, roles) {
  const weight = (player, index, field, legacy) => roles?.[index]
    ? matchRoleWeights[roles[index]][field] * playerImpact(player, team) ** 2
      * (player.position === "GK" ? 0 : 1 - 0.2 * playerRoleFit(player, team, roles[index]))
    : legacy[player.position] ?? 0;
  const scorer = pickPlayer(lineup, (player, index) => weight(player, index, 2, scoringWeights) * careerGoalAttribution(player, team, roles?.[index], "scorer"));
  const assist = scorer && Math.random() < 0.75
    ? pickPlayer(lineup, (player, index) => player === scorer ? 0 : weight(player, index, 3, assistWeights) * careerGoalAttribution(player, team, roles?.[index], "assist")) : null;
  return {team, scorer, assist, minute};
}

const calendar = document.querySelector("#calendar");
const title = document.querySelector("#month");
const previousMonth = document.querySelector("#previous");
const firstSeasonMonth = new Date(seasonYear + (seasonYear>2026?"-07-01T00:00:00Z":"-08-01T00:00:00Z"));
const matchSpeed = document.querySelector("#match-speed");
const matchSpeedMenu = document.querySelector("#match-speed-menu");
const matchSpeedSummary = matchSpeedMenu.querySelector("summary");
const matchSpeedOptions = matchSpeedMenu.querySelectorAll("[data-value]");
function refreshMatchSpeedMenu() {
  for (const option of matchSpeedOptions) {
    const selected = option.dataset.value === matchSpeed.value;
    option.setAttribute("aria-pressed", String(selected));
    if (selected) document.querySelector("#match-speed-current").textContent = option.textContent;
  }
}
function closeMatchSpeedMenu() {
  matchSpeedMenu.open = false;
  matchSpeedSummary.focus();
}
for (const option of matchSpeedOptions) {
  option.addEventListener("click", () => {
    matchSpeed.value = option.dataset.value;
    refreshMatchSpeedMenu();
    closeMatchSpeedMenu();
  });
}
matchSpeed.addEventListener("change", refreshMatchSpeedMenu);
matchSpeedMenu.addEventListener("keydown", event => {
  if (event.key !== "Escape" || !matchSpeedMenu.open) return;
  event.preventDefault();
  closeMatchSpeedMenu();
});
window.addEventListener("click", event => {
  if (matchSpeedMenu.open && !matchSpeedMenu.contains(event.target)) matchSpeedMenu.open = false;
});
refreshMatchSpeedMenu();

let pendingMatchSave = false;
let shownCommentary = null;
const iso = date => date.toISOString().slice(0, 10);
const format = options => new Intl.DateTimeFormat("en-GB", {...options, timeZone:"UTC"});
const latestResultDate = seasonRealResults.at(-1)?.[0];
const lastFixtureDate = () => [seasonFixtures.at(-1)?.[0], ...europeanFixtures(seasonOpening).map(r=>r[0]), ...cupFixtures(seasonOpening).map(r=>r[0]), latestResultDate, ...europeanKeys.filter(key=>seasonOpening[key]).map(key=>europeanCompetitions[key].dates[seasonYear].final[0]), ...Object.keys(seasonOpening.cups??{}).map(key=>cupDates(key,"final",seasonYear)[0])].filter(Boolean).sort().at(-1);
const simulationDate = new Date((restoredSeason?.clock.date ?? seasonOpening.startDate) + "T00:00:00Z");
const results = new Map(restoredSeason?.league.results ?? playedManagedFixtures.map(([date, home, , homeGoals, awayGoals]) => {
  const margin = (homeGoals - awayGoals) * (home === managedClub ? 1 : -1);
  return [date, {score:homeGoals + "–" + awayGoals, outcome:margin > 0 ? "Win" : margin < 0 ? "Loss" : "Draw", real:true}];
}));
for (const row of europeanFixtures(seasonOpening).filter(isManagedFixture)) {
  const result=seasonOpening[row[3]].matches[row[4]];
  if(result&&!results.has(row[0]))results.set(row[0],championsManagedResult(row,result));
}
for(const row of cupFixtures(seasonOpening).filter(isManagedFixture)){
  const result=allCupState(seasonOpening,row[3]).matches[row[4]];
  if(result&&!results.has(row[0]))results.set(row[0],cupManagedResult(row,result));
}
let nextManagedFixture;
let month;
let running = false;
let simulationScope=restoredSeason?.simulationScope==="continuous"?"continuous":"next";
let simulationRunPurpose=null;
const simulationScopeMenu=document.querySelector("#simulation-scope-menu");
function renderSimulationControls(){
  const ready=!atEnd&&!active&&Boolean(nextManagedFixture);
  const label=running?"Pause":active?"Resume match":ready?"Start match":simulationScope==="continuous"?"Play simulation":"Sim to next match";
  advance.textContent=label;advance.disabled=atEnd;
  const scope=document.querySelector("#simulation-scope");
  scope.hidden=atEnd||Boolean(active&&running);
  document.querySelector("#simulation-scope-current").textContent=simulationScope==="continuous"?"Continuous":"Until next match";
  for(const option of simulationScopeMenu.querySelectorAll("[data-scope]")){
    option.setAttribute("aria-pressed",String(option.dataset.scope===simulationScope));
    option.disabled=running;
  }
  if(running||atEnd||active)simulationScopeMenu.open=false;
  const notice=document.querySelector("#kickoff-ready");
  const shortSquad=ready&&!managedSquadReady();
  const squadWarning=document.querySelector("#season-squad-warning");
  squadWarning.hidden=!shortSquad;
  advance.disabled=atEnd||shortSquad;
  notice.hidden=!ready||running||shortSquad;
  if(ready&&!running&&!shortSquad){
    renderMatchBriefing(notice,nextManagedFixture);
  }
  renderSummerAdvanceButton();
}
for(const option of simulationScopeMenu.querySelectorAll("[data-scope]"))option.addEventListener("click",()=>{
  if(running)return;
  const before=simulationScope;simulationScope=option.dataset.scope;
  if(lastStoredSeason!==null&&!storeSeason())simulationScope=before;
  renderSimulationControls();simulationScopeMenu.open=false;simulationScopeMenu.querySelector("summary").focus();
});
simulationScopeMenu.addEventListener("keydown",event=>{
  if(event.key==="Escape"&&simulationScopeMenu.open){event.preventDefault();simulationScopeMenu.open=false;simulationScopeMenu.querySelector("summary").focus();}
});
window.addEventListener("click",event=>{if(simulationScopeMenu.open&&!simulationScopeMenu.contains(event.target))simulationScopeMenu.open=false;});
let timer;
let goalHoldMatch=null,goalHoldUntil=0;
function goalHoldRemaining(){
  return active&&active===goalHoldMatch?Math.max(0,goalHoldUntil-performance.now()):0;
}
let active;
let atEnd = restoredSeason?.clock.atEnd ?? seasonFixtures.length === 0;
let selectedFixture;
let scheduleView = seasonOpening.inheritedSummerWindow&&!seasonOpening.inheritedSummerClosed?"grid":"matchdays";


function showFixture(fixture, updateOnly = false) {
  const result = results.get(fixture.date);
  const liveMatch = active?.fixture === fixture ? active : null;
  const teams = fixture.home ? [managedClub, fixture.opponent] : [fixture.opponent, managedClub];
  const score = result?.score ?? (liveMatch && matchScore(liveMatch));
  document.querySelector("#fixture-title").textContent = teams.join(score ? " " + score + " " : " v ");
  if (!updateOnly) {
    const marks = document.querySelector("#fixture-clubs");
    marks.replaceChildren(...teams.map(club => clubCrest(club)));
    marks.hidden = false;
  }
  const date = format({day:"numeric", month:"long", year:"numeric"}).format(new Date(fixture.date));
  const status = result ? (result.real ? "Real result" : "Full time") + " · " + managedClub + " " + result.outcome.toLowerCase()
    : liveMatch ? (liveMatch.minute && liveMatch.minute !== matchHalfEnd(liveMatch)
      ? "Live · " + matchClockStatus(liveMatch) : matchClockStatus(liveMatch)) : "Scheduled";
  const original = postponedLeagueOriginal(fixture) ?? (fixture.originalDate!==fixture.date ? fixture.originalDate : null);
  const moved = original ? " · Originally scheduled for "
    + format({day:"numeric",month:"short"}).format(new Date(original)) : "";
  document.querySelector("#fixture-note").textContent = date + " · " + status + moved + (result?.cupNote?" · "+result.cupNote:"") + (fixture.competition ? " · "+(europeanCompetitions[fixture.competition]??cupConfigs[fixture.competition]).label+" · "+(championsStageNames[fixture.stage]??cupStageNames[fixture.stage]) : "");
  leadershipRenderMatch(liveMatch);
  tlBroadcast(liveMatch);
  renderMatchCentre("fixture-analysis",liveMatch,result?.analysis);
  renderFixtureCommentary(liveMatch);
  renderLiveFitness(liveMatch);
  renderAvailabilityIncidents("fixture-incidents",liveMatch?.incidents??result?.incidents);
  renderMatchManagement();
  if (updateOnly) return;
  const report = result ?? (liveMatch?.commentary ? null : liveMatch);
  renderSubstitutionList("#fixture-subs",result?.subs?.map(sub=>({...sub,club:managedClub}))??[]);
  document.querySelector("#goal-events").replaceChildren(...(report?.events ?? []).map(event => {
    const item = document.createElement("li");
    const scorer = event.scorer?.name ?? event.team;
    item.textContent = matchEventMinute(event) + " · " + scorer + (event.assist ? " · Assist: " + event.assist.name : "");
    return item;
  }));

}

function renderFixtureCommentary(match) {
  const feed = document.querySelector("#fixture-commentary");
  feed.hidden = !match?.commentary;
  const latest = match?.commentary?.at(-1);
  if (shownCommentary === latest) return;
  shownCommentary = latest;
  document.querySelector("#commentary-events").replaceChildren(...(match?.commentary ?? []).slice().reverse().map(event => {
    const row = document.createElement("li");
    row.dataset.kind = event.kind;
    tlCommentary(row,event);
    return row;
  }));
}

function selectFixture(fixture) {
  selectedFixture = fixture;
  showFixture(fixture);
  for (const button of document.querySelectorAll("[data-fixture]")) {
    button.setAttribute("aria-pressed", String(button.dataset.fixture === fixture.date));
  }
}

function applyFixtureBranding(button, opponent) {
  const [code, primary, accent] = clubBranding[opponent];
  const kit = homeKitThemes[opponent];
  const background = kit?.base ?? primary;
  button.classList.add("club-day");
  button.style.setProperty("--opponent-color", background);
  button.style.setProperty("--opponent-accent", kit?.trim ?? accent);
  button.style.setProperty("--opponent-ink", clubBrandText(opponent, background));
  if (kit) {
    button.style.setProperty("--opponent-pattern", kit.motif);
    button.style.setProperty("--opponent-pattern-opacity", kit.opacity);
  }
  if (opponent === "Liverpool") button.dataset.crestOutline = "light";
  return code;
}

function renderMatchdays() {
  const monthKey = iso(month).slice(0, 7);
  const container = document.querySelector("#matchdays");
  const cards = fixtures.filter(fixture => fixture.date.startsWith(monthKey)).map(fixture => {
    const button = document.createElement("button");
    const result = results.get(fixture.date);
    const liveMatch = active?.fixture === fixture;
    const date = format({day:"numeric",month:"short"}).format(new Date(fixture.date));
    button.type = "button";
    button.className = liveMatch ? "matchcard is-live" : "matchcard";
    applyFixtureBranding(button, fixture.opponent);
    button.dataset.fixture = fixture.date;
    button.setAttribute("aria-pressed", String(selectedFixture === fixture));
    const label = document.createElement("small");
    label.textContent = date + (fixture.competition ? " · "+(europeanCompetitions[fixture.competition]??cupConfigs[fixture.competition]).short : "") + (fixture.home ? " · Home" : " · Away") + (liveMatch ? " · Live" : (postponedLeagueOriginal(fixture)||fixture.originalDate&&fixture.originalDate!==fixture.date) && !result ? " · Sim date" : "");
    const opponent = document.createElement("strong");
    opponent.textContent = fixture.opponent;
    const scoreline = document.createElement("span");
    scoreline.className = "matchcard-scoreline";
    const status = document.createElement("span");
    status.className = "matchcard-status";
    if (result || liveMatch) {
      const score = document.createElement("strong");
      score.className = "result";
      score.textContent = result ? result.score : matchScore(active);
      scoreline.append(score);
      status.textContent = result ? (result.real ? result.outcome + " · Real" : result.outcome) : matchClockStatus(active);
    } else {
      status.textContent = "Scheduled";
    }
    scoreline.append(status);
    if (result) button.dataset.result = result.outcome;
    const club = document.createElement("span");
    club.className = "match-card-club";
    club.append(clubCrest(fixture.opponent), opponent);
    button.append(label, club, scoreline);
    button.addEventListener("click", () => selectFixture(fixture));
    return button;
  });
  if (cards.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "No " + managedClub + " fixtures this month.";
    cards.push(empty);
  }
  container.replaceChildren(...cards);
}

function renderCalendar() {
  const summer=activeTransferWindow()==="summer", preseason=summer&&atEnd;
  const today=summer?marketToday():iso(simulationDate);
  const summerStart=summer?summerMarketStart(marketWindowYear()):"";
  const summerEnd=summer?summerMarketEnd(marketWindowYear()):"";
  const dailyMoves=new Map(), dailyDeadlines=new Map();
  if(summer){
    for(const row of transferDealRows())if(row.windowKey===marketWindowKey()&&row.dateKnown){dailyMoves.set(row.date,(dailyMoves.get(row.date)??0)+1);}
    for(const offer of pendingMarketOffers())dailyDeadlines.set(offer.deadline,(dailyDeadlines.get(offer.deadline)??0)+1);
  }
  document.querySelector("#schedule-view-switch").hidden=preseason;
  document.querySelector("#matchdays").hidden=preseason||scheduleView!=="matchdays";
  calendar.hidden=!preseason&&scheduleView!=="grid";
  document.querySelector("#fixture-detail").hidden=preseason;
  document.querySelector("#calendar-summer-note").hidden=!summer;
  document.querySelector("#matchday-view").setAttribute("aria-pressed",String(scheduleView==="matchdays"));
  document.querySelector("#grid-view").setAttribute("aria-pressed",String(scheduleView==="grid"));
  document.querySelector("#calendar-match-note").hidden=preseason;
  document.querySelector("#next").disabled=preseason&&iso(month).slice(0,7)>=nextSeasonKickoff.slice(0,7);

  if (month < firstSeasonMonth) month = new Date(firstSeasonMonth);
  previousMonth.hidden = +month === +firstSeasonMonth;
  title.textContent = format({month:"long", year:"numeric"}).format(month);
  const cells = [];
  for (const text of ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]) {
    const label = document.createElement("span");
    label.className = "weekday";
    label.textContent = text;
    cells.push(label);
  }
  for (let i = 0; i < (month.getUTCDay() + 6) % 7; i++) cells.push(document.createElement("span"));
  const date = new Date(month);
  while (date.getUTCMonth() === month.getUTCMonth()) {
    const key = iso(date);
    const fixture = fixtures.find(match => match.date === key);
    const day = document.createElement(fixture ? "button" : "div");
    day.className = "day";
    if (key === today) {day.classList.add("today");day.setAttribute("aria-current","date");}
    const number = document.createElement("div");
    number.textContent = date.getUTCDate() + (fixture?.competition ? " · "+(europeanCompetitions[fixture.competition]??cupConfigs[fixture.competition]).short : "");
    day.append(number);
    if (fixture) {
      const result = results.get(key);
      const selected = selectedFixture === fixture;
      day.type = "button";
      day.setAttribute("aria-pressed", String(selected));
      day.setAttribute("aria-label", (fixture.home ? "Home against " : "Away at ") + fixture.opponent
        + ", " + key + (result ? ", full time " + result.score + ", " + result.outcome : ""));
      day.dataset.fixture = fixture.date;
      day.addEventListener("click", () => selectFixture(fixture));
      const code = applyFixtureBranding(day, fixture.opponent);
      const opponent = document.createElement("span");
      opponent.className = "grid-opponent";
      const venue = document.createElement("small");
      venue.className = "grid-venue";
      venue.textContent = fixture.home ? "H" : "A";
      venue.setAttribute("aria-hidden","true");
      const opponentCode = document.createElement("strong");
      opponentCode.textContent = code;
      opponent.append(opponentCode,venue);
      day.append(opponent,clubCrest(fixture.opponent,"crest-calendar"));
      if (result || active?.fixture === fixture) {
        const score = document.createElement("span");
        score.className = "score";
        score.textContent = result ? result.score + " " + result.outcome[0] : matchScore(active);
        if (result) day.dataset.result = result.outcome;
        day.append(score);
      }
    }
    if (summer&&key>=summerStart&&key<=summerEnd) {
      if(!fixture){
        day.classList.add("summer-market-day");
        day.classList.toggle("past",key<today);
      }
      const label=(text,extra="")=>{const mark=document.createElement("span");mark.className="summer-day-mark "+extra;mark.textContent=text;day.append(mark);};
      if(key===summerStart)label("Opens");
      if(key===summerEnd)label("Closes");
      if(dailyMoves.has(key))label(dailyMoves.get(key)+" moves");
      if(dailyDeadlines.has(key))label(dailyDeadlines.get(key)+" due","summer-day-deadline");
    } else if (key === januaryOpening) {
      const mark = document.createElement("strong");
      mark.textContent = "Window";
      mark.title = "January transfer window opens";
      day.append(mark);
    }
    cells.push(day);
    date.setUTCDate(date.getUTCDate() + 1);
  }
  calendar.replaceChildren(...cells);
  if(!preseason)renderMatchdays();
}

function careerComplete() {
  return atEnd && seasonYear >= finalSeasonYear;
}

function showDate() {
  trainingUpdate();
  boardUpdate();
  clearShortlistFeedback();
  const summer=activeTransferWindow()==="summer";
  const currentDate=summer?new Date(marketToday()+"T00:00:00Z"):simulationDate;
  month = new Date(Date.UTC(currentDate.getUTCFullYear(), currentDate.getUTCMonth(), 1));
  const dateLabel = format({day:"numeric",month:"long",year:"numeric"}).format(currentDate);
  state.textContent = summer?(atEnd?"Summer transfer window · ":"Summer window open · ")+dateLabel:atEnd ? (careerComplete() ? "Career complete" : "Season complete") + " · " + dateLabel : dateLabel;
  document.querySelector("#calendar-title").textContent=summer&&atEnd?"Summer calendar":"Season calendar";
  renderSummerCalendarControls();
  advance.hidden = atEnd;
  document.querySelector("#simulation-pace").hidden = atEnd;
  if (atEnd) matchSpeedMenu.open = false;
  document.querySelector("#calendar-budget").hidden = careerComplete();
  document.querySelector("#calendar-budget").textContent =
    (activeTransferWindow()==="summer" ? "Summer" : "January") + " transfer budget · " + budgetLabel(budget);
  renderCalendar();
  updateTransfers();
  renderValuationReview();
  renderFitnessCalendar();
  renderSimulationControls();
  newsUpdate();
  if(!document.getElementById("view-club-hub").hidden){boardRender();newsRender();}
}

function pause() {
  clearTimeout(timer);
  running = false;
  tlBroadcastRunState();
  renderMatchManagement();
  simulationRunPurpose=null;
  renderSimulationControls();
  flushMatchSave();
  renderFitnessSettings();
}

function queueMatchday(date) {
  otherMatches = [...seasonFixtures,...europeanFixtures(seasonOpening).filter(row=>!seasonOpening[row[3]].matches[row[4]]),...cupFixtures(seasonOpening).filter(row=>!allCupState(seasonOpening,row[3]).matches[row[4]])].filter(match => match[0] === date && !isManagedFixture(match));
  nextManagedFixture = remainingManagedFixtures.find(fixture => fixture.date === date);
}

function matchScore(match) {
  return match.sides.map(side => side.goals).join("–");
}

function fixtureSetup(fixture){
  const [home,away]=fixture.home?[managedClub,fixture.opponent]:[fixture.opponent,managedClub];
  return [home,away,fixture.stage==="final",{competition:fixture.competition,stage:fixture.stage,id:fixture.id}];
}
function kickOffManagedFixture(fixture) {
  leadershipBeginMatch(fixture);
  active = {...createLeagueMatch(...fixtureSetup(fixture)), fixture, commentary:[]};
  addMatchCommentary(active, "phase", "Kick-off.");
  renderFitnessSettings();
  selectedFixture = fixture;
  const [year, monthNumber] = fixture.date.split("-").map(Number);
  month = new Date(Date.UTC(year, monthNumber - 1, 1));
  renderCalendar();
  showFixture(fixture);
}

function restoreActiveMatch(saved, fixture) {
  if (saved.sides) {
    const commentary = saved.commentary ?? saved.events.map(event => ({
      clock:matchEventMinute(event), kind:"goal",
      text:"Goal for " + event.team + ". " + (event.scorer?.name ?? "") + (event.scorer ? "." : ""),
    }));
    return {...saved, fixture, commentary:commentary.slice(-8)};
  }

  // Older saves retain the score, original odds, lineups, and events of a match already in progress.
  const controlled = {
    club:managedClub, goals:saved.united, mean:saved.means[0], lineup:saved.lineup, bench:saved.bench, roles:saved.roles,
    formation:saved.formation, onPitch:saved.onPitch, subs:saved.subs,
  };
  const opponent = {
    club:fixture.opponent, goals:saved.opponent, mean:saved.means[1], lineup:saved.opponentLineup,
    bench:[], roles:[], formation:null, onPitch:saved.opponentLineup.slice(), subs:[],
  };
  return {fixture, minute:saved.minute, events:saved.events, commentary:[], sides:fixture.home ? [controlled, opponent] : [opponent, controlled]};
}

function flushMatchSave() {
  if (pendingMatchSave && storeSeason()) pendingMatchSave = false;
}

window.addEventListener("pagehide", flushMatchSave);

function stopAtManagedKickoff(){
  if(!nextManagedFixture||active)return false;
  pendingMatchSave=true;
  selectFixture(nextManagedFixture);
  pause();
  return true;
}
function tick() {
  if (atEnd) return false;
  if(simulationRunPurpose==="calendar"&&nextManagedFixture&&!active){stopAtManagedKickoff();return false;}
  const previousMatch = active;
  const previousGoals = active?.events.length;
  const previousSubs = active?.sides.reduce((n,side)=>n+side.subs.length,0);
  const purpose=simulationRunPurpose;
  const shouldContinue = advanceSeason();
  pendingMatchSave = true;
  if (!active || previousMatch !== active || active.events.length !== previousGoals
      || active.sides.reduce((n,side)=>n+side.subs.length,0)!==previousSubs
      || active.minute % 5 === 0 || matchAtBreak(active)) flushMatchSave();
  if(purpose==="calendar"&&nextManagedFixture&&!active){
    stopAtManagedKickoff();return false;
  }
  if(purpose==="match"&&previousMatch&&!active){
    pause();return false;
  }
  renderSimulationControls();
  return shouldContinue;
}

function updateLiveFixture(fixture) {
  const key = '[data-fixture="' + fixture.date + '"]';
  const score = matchScore(active);
  for (const node of document.querySelectorAll(key + " .result, " + key + " .score")) node.textContent = score;
  for (const node of document.querySelectorAll(key + " .matchcard-status")) node.textContent = matchClockStatus(active);
  const gridCell = document.querySelector("#calendar " + key);
  gridCell?.setAttribute("aria-label", (fixture.home ? "Home against " : "Away at ") + fixture.opponent
    + ", " + matchClockStatus(active) + ", " + score);
}

function advanceSeason() {
  if (nextManagedFixture) {
    if(!managedSquadReady()){
      pause();
      return false;
    }
    kickOffManagedFixture(nextManagedFixture);
    nextManagedFixture = undefined;
    return true;
  }
  if (active) {
    const cupRow=isCupCompetition(active.fixture.competition)?allCupState(seasonOpening,active.fixture.competition).fixtures.find(r=>r[4]===active.fixture.id):null;
    const scoreBefore=matchScore(active);
    advanceFixtureMatch(active,cupRow);
    if(matchScore(active)!==scoreBefore){
      // Render the scoring minute, even if this is the last minute of the
      // match. The next scheduled tick handles full time after the celebration.
      if(selectedFixture===active.fixture)showFixture(active.fixture,true);
      else selectFixture(active.fixture);
      updateLiveFixture(active.fixture);
      goalHoldMatch=active;goalHoldUntil=performance.now()+goalCelebrationDuration;
      return true;
    }
    const teams = active.sides.map(side => side.club);
    if (active.minute >= matchLength(active)) {
      leadershipFinishMatch(active);
      const cupResult=cupRow?finishDomesticCupMatch(active,cupRow):null;
      const score=matchScore(active);
      document.querySelector("#match-announcement").textContent = "Full time · " + teams.join(" " + score + " ");
      const played = active.sides.find(side => side.club === managedClub);
      const opponent = active.sides.find(side => side.club !== managedClub);
      results.set(active.fixture.date, {
        score,
        events:active.events,incidents:active.incidents??[],
        ...(active.stats?{analysis:matchAnalysis(active)}:{}),
        lineup:played.lineup.filter(Boolean),
        formation:played.formation,
        subs:played.subs,
        outcome:cupResult?cupManagedResult(cupRow,cupResult).outcome:played.goals > opponent.goals ? "Win" : played.goals < opponent.goals ? "Loss" : "Draw",
        ...(cupResult?{cupNote:cupMatchNote(cupRow,cupResult)}:{})
      });
      const finished = active.fixture;
      if(europeanKeys.includes(finished.competition)){
        const row=seasonOpening[finished.competition].fixtures.find(r=>r[4]===finished.id);
        const result=finishChampionsMatch(active,row);
        if(result.penalties){
          const saved=results.get(finished.date);
          saved.cupNote=result.penalties+" won on penalties";
          saved.outcome=result.penalties===managedClub?"Win":"Loss";
          document.querySelector("#match-announcement").textContent += " · "+saved.cupNote;
        }
      }else if(cupResult){if(cupMatchNote(cupRow,cupResult))document.querySelector("#match-announcement").textContent+=" · "+cupMatchNote(cupRow,cupResult);}else finishLeagueMatch(active);
      active = null;goalHoldMatch=null;goalHoldUntil=0;
      renderFitnessCalendar();
      selectFixture(finished);
      renderCalendar();
    } else {
      if (selectedFixture === active.fixture) showFixture(active.fixture, true);
      else selectFixture(active.fixture);
      updateLiveFixture(active.fixture);
    }
    return true;
  }

  if (otherMatches.length) {
    const row=otherMatches.shift(), [,home,away,competition]=row;
    if(europeanKeys.includes(competition)||isCupCompetition(competition)){
      const match=createLeagueMatch(home,away,row[5]==="final",{competition,stage:row[5],id:row[4]});
      while(match.minute<matchLength(match))advanceFixtureMatch(match,isCupCompetition(competition)?row:null);
      if(isCupCompetition(competition))finishDomesticCupMatch(match,row);else finishChampionsMatch(match,row);
    }else simulateOtherMatch(home, away);
    return true;
  }
  if (iso(simulationDate) >= lastFixtureDate()) {
    trainingUpdate();
    atEnd = true;
    if(!careerComplete()){budget=budgetPlan.summer;seasonOpening.summerWindowOpened=true;}
    returnJanuaryLoans();
    returnWindowLoans("summer",seasonYear-1);
    returnCareerLoans();
    if(!careerComplete())settleStartingLoans();
    applySeasonValuations();
    if(!careerComplete()){advanceGenerationSummer();reviewCpuContracts();}
    if(!careerComplete())runTransferMarket(true);
    showDate();
    pause();
    // The current tick persists the completed season before preparing the new
    // one. Deferring rollover also prevents that tick from overwriting it.
    if(canRollOverSeason())queueMicrotask(finishSummerWindow);
    return false;
  }
  simulationDate.setUTCDate(simulationDate.getUTCDate() + 1);
  if(simulationDate.getUTCDate()===1)compactFitnessState(fixtureDayNumber(iso(simulationDate)));
  closeInheritedSummerIfDue();
  const date = iso(simulationDate);
  queueMatchday(date);
  const arrivals=runTransferMarket();
  showDate();
  if ((date === januaryOpening && simulationRunPurpose!=="continuous") || (arrivals&&transferMarketState.pause)) {
    if(arrivals)document.querySelector("#match-announcement").textContent="New transfer offers have arrived.";
    pause();
    return false;
  }
  return true;
}

function play() {
  if (!running) return;
  // A celebration is a clock hold, not a manual pause. Keep the Pause
  // button available, and respect a user who pauses or changes speed.
  const remaining=goalHoldRemaining();
  if(remaining>0){timer=setTimeout(play,Math.ceil(remaining));return;}
  if(!tick())return;
  const fast = matchSpeed.value === "fast";
  const delay = !active ? (fast ? 45 : 145)
    : matchAtBreak(active) ? (fast ? 200 : 650)
    : fast ? 50 : 170;
  timer = setTimeout(play,Math.max(delay,Math.ceil(goalHoldRemaining())));
}

const lineupDraftWarning=document.querySelector("#lineup-draft-warning");
function startSimulation(){
  if(atEnd)return;
  lineupDraftWarning.hidden=true;
  simulationRunPurpose=simulationScope==="continuous"?"continuous":active||nextManagedFixture?"match":"calendar";
  running=true;
  renderFitnessSettings();
  renderSimulationControls();
  play();
}
advance.addEventListener("click",()=>{
  if(running)return pause();
  if(teamSheetHasDraft()){
    lineupDraftWarning.hidden=false;
    return;
  }
  startSimulation();
});
document.querySelector("#lineup-save-continue").addEventListener("click",()=>{
  if(teamSheetHasDraft()){renderTeamSheet();saveSheet.click();}
  if(!teamSheetHasDraft())startSimulation();
});
document.querySelector("#lineup-discard-continue").addEventListener("click",()=>{
  discardTeamSheetDraft();startSimulation();
});
previousMonth.addEventListener("click", () => {
  if (month <= firstSeasonMonth) return;
  month.setUTCMonth(month.getUTCMonth() - 1);
  renderCalendar();
  if (previousMonth.hidden) title.focus();
});
document.querySelector("#next").addEventListener("click", () => {
  month.setUTCMonth(month.getUTCMonth() + 1);
  renderCalendar();
});
function updateTransfers() {
  const window = activeTransferWindow();
  const open = window !== null;
  document.querySelector("#review-link").hidden = !careerComplete();
  const windowLink = document.querySelector("#window-link");
  windowLink.hidden = !open || window==="summer";
  windowLink.classList.toggle("primary", atEnd);
  windowLink.textContent = window === "summer" ? "Summer transfers" : "January transfers";
  const readyForRollover = atEnd && seasonYear < finalSeasonYear;
  const managedClubRelegated = readyForRollover && rankedStandings().slice(-3).some(row => row.club === managedClub);
  for (const button of nextSeasonButtons) {
    button.hidden = !readyForRollover || managedClubRelegated;
    button.disabled=preparingSeasonRollover;
    button.textContent="Retry "+careerSeasonLabel(seasonYear+1)+" transition";
  }
  for (const notice of document.querySelectorAll(".relegation-notice")) {
    notice.hidden = !managedClubRelegated;
    notice.textContent = managedClubRelegated
      ? managedClub + " finished in the relegation places. This save ends after the summer window."
      : "";
  }
  document.querySelector("#window-status").textContent = open
    ? (window === "summer" ? "Summer" : "January") + " window open · " + budgetLabel(budget) + " available"
    : careerComplete() ? "Career complete. The final transfer window has closed."
    : "Transfer window closed. Winter deals are available from "
      + [januaryOpening, januaryClosing].map(date => format({day:"numeric",month:"long"}).format(new Date(date))).join(" to ") + ".";
  document.querySelector("#negotiation-budget").textContent = "Transfer budget · " + budgetLabel(budget);
  updateOutgoingWindow(window);
  renderMarketOfferNotice();
  refreshManagedDealWindow();
  tlBudget();
}

function renderSubstitutionList(selector,subs){
  const list=document.querySelector(selector);
  list.parentElement.hidden=!subs.length;
  list.replaceChildren(...subs.slice().sort((a,b)=>a.minute-b.minute).map(sub=>{
    const row=document.createElement("li");
    row.textContent=sub.minute+"′ · "+sub.in.name+" replaces "+sub.out.name+" ("+sub.club+")";
    return row;
  }));
}

function renderReport(report) {
  document.querySelector("#report-title").textContent = report?.label ?? "Match report";
  document.querySelector("#report-date").textContent = report
    ? report.date + (report.real ? " · Real result" : " · Simulated")
    : "Select a completed result from the league table.";
  renderMatchCentre("report-analysis",null,report?.analysis);
  renderAvailabilityIncidents("report-incidents",report?.incidents);
  renderSubstitutionList("#report-subs",Object.entries(report?.teamSheets??{}).flatMap(([club,sheet])=>(sheet.subs??[]).map(sub=>({...sub,club}))));
  document.querySelector("#report-events").replaceChildren(...(report?.events ?? []).map(event => {
    const item = document.createElement("li");
    item.textContent = matchEventMinute(event) + " · " + (event.scorer?.name ?? event.team) + " (" + event.team + ")"
      + (event.assist ? " · Assist: " + event.assist.name : "");
    return item;
  }));

}

function careerSeasonLabel(year) {
  return year + "/" + String(year + 1).slice(-2);
}

function showHistorySeason(view, previousAvailable, selectedYear) {
  const current=document.querySelector("#"+view+"-current-season"),previous=document.querySelector("#"+view+"-previous-season");
  const nav=current.parentElement;
  const years=historyYears().filter(year=>view!=="stats"||archiveForYear(year));
  nav.hidden=!years.length;
  const base=view==="stats"?"#squad/stats":current.href.split("#")[1]?.startsWith("table/leaders")?"#table/leaders":"#table";
  current.textContent=careerSeasonLabel(seasonYear);current.href=base;
  current.toggleAttribute("aria-current",!selectedYear);if(!selectedYear)current.setAttribute("aria-current","page");
  for(const other of nav.querySelectorAll("[data-extra-history]"))other.remove();
  previous.hidden=!years.length;
  years.forEach((year,i)=>{
    const link=i===0?previous:document.createElement("a");
    link.className="button";link.href=base+"/"+year;link.textContent=careerSeasonLabel(year);
    if(Number(selectedYear)===year)link.setAttribute("aria-current","page");else link.removeAttribute("aria-current");
    if(i>0){link.dataset.extraHistory="";nav.append(link);}
  });
}
function renderLeagueView(leaders, historyYear) {
  const suffix=historyYear?"/"+historyYear:"";
  const tableTab=document.querySelector("#league-table-tab"),leadersTab=document.querySelector("#league-leaders-tab");
  tableTab.href="#table"+suffix;leadersTab.href="#table/leaders"+suffix;
  (leaders?leadersTab:tableTab).setAttribute("aria-current","page");
  (leaders?tableTab:leadersTab).removeAttribute("aria-current");
  document.querySelector("#table-current-season").href=leaders?"#table/leaders":"#table";
  showHistorySeason("table",historyYears().length,historyYear);
  document.querySelector("#league-table-content").hidden=leaders;
  document.querySelector("#league-leaders").hidden=!leaders;
  if(leaders)renderLeagueLeaders(historyYear);else renderLeagueTableView(historyYear);
}
function renderLeagueTableView(historyYear) {
  const archive=historyYear?archiveForYear(historyYear):null;
  const oldTable=historyYear?historyTable(historyYear)?.map(([club,played,wins,draws,losses,gf,ga,points])=>({club,played,wins,draws,losses,gf,ga,points})):null;
  if(oldTable&&!isLaLigaCareer)oldTable.sort(compareStanding);
  renderStandings(oldTable??rankedStandings());
  const oldMatches=archive?.matches??[];
  document.querySelector("#league-results").replaceChildren(...(historyYear?oldMatches.slice(-12).reverse().map(([id,date,label])=>matchReportLink(id,label,historyYear,date)):recent));
  simulatedOptions.replaceChildren(...(historyYear?oldMatches.slice().reverse().map(([id,date,label])=>reportOption(id+"/"+historyYear,date,label)):[...reports].reverse().map(([id,report])=>reportOption(id,report.date,report.label))));
  const played=historyYear?archivedRealReportsFor(historyYear):realReports;
  document.querySelector("#real-report-options").replaceChildren(...[...played].reverse().map(([id,report])=>reportOption(historyYear?id+"/"+historyYear:id,report.date,report.label)));
  document.querySelector("#table-season-note").textContent=!historyYear?"Updates after each simulated result.":careerSeasonLabel(historyYear)+" final standings"+(archive?"":" · Match history unavailable.");
  reportPicker.disabled=Boolean(historyYear&&!archive);reportPicker.value="";
}

reportPicker.addEventListener("change", () => {
  if (reportPicker.value) location.hash = "#report/" + reportPicker.value;
});

async function route() {
  clearShortlistFeedback();
  tcClearFeedbackIfChanged();
  const hash = location.hash;
  const [candidate, id, playerId, from] = hash.slice(1).split("/");
  const pages = ["calendar", "table", "champions", "cups", "report", "review", "club-hub", "team-sheet", "squad", "outgoing", "transfers", "offers", "deals", "budgets", "shortlist", "player", "negotiate"];
  const selected = europeanKeys.includes(candidate) ? "champions" : candidate === "squad-moves" ? "squad"
    : candidate === "squad-player" ? "player"
    : pages.includes(candidate) ? candidate : "calendar";
  for (const page of pages) {
    document.querySelector("#view-" + page).hidden = page !== selected;
  }
  for (const link of document.querySelectorAll(".nav a")) {
    const current = candidate === "squad-player" ? "squad" : (selected === "negotiate" || selected === "player" || selected === "shortlist" || selected === "budgets" || selected === "offers" || selected === "deals") ? "transfers" : selected === "report" ? (from==="review"?"review":"table") : selected === "outgoing" ? "squad" : selected;
    if (link.hash === "#" + current) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  const leaders = selected === "table" && id === "leaders";
  const requestedTableYear=Number(leaders?playerId:id);
  const previousTable=selected==="table"&&historyYears().includes(requestedTableYear)?requestedTableYear:null;
  if (selected !== "calendar" && selected !== "table" || previousTable) pause();
  if(selected==="calendar"&&!teamSheetHasDraft())lineupDraftWarning.hidden=true;
  if(selected==="calendar"&&activeTransferWindow()==="summer")showDate();
  else if(selected==="calendar"&&nextManagedFixture)renderSimulationControls();
  window.scrollTo(0, 0);
  const scoutingStatus = document.querySelector("#scouting-load-status");
  scoutingStatus.hidden = true;
  if (selected === "club-hub") {
    renderClubManagement();
    if(clubManagementState.mode!=="off"&&(marketValueState==="idle"||marketValueState==="loading")){
      await loadMarketValues();if(location.hash===hash)newsRender();
    }
    return;
  }
  if (selected === "review") renderCareerReview();
  if (selected === "team-sheet") render();
  if (selected === "table") renderLeagueView(leaders, previousTable);
  if (selected === "champions") renderChampions(archiveForYear(Number(id))?Number(id):null,candidate);
  if(selected==="cups"){renderDomesticCups(id,archiveForYear(Number(playerId))?Number(playerId):null);return;}
  if (selected === "offers") {renderOfferInbox(id?decodeURIComponent(id):null);return;}
  if (selected === "deals") {
    renderTransferDeals();
    if(!scoutingReady)try{await loadScoutingData();if(location.hash===hash)renderTransferDeals();}catch{}
    return;
  }
  if (selected === "report") {
    const historic = Boolean(archiveForYear(Number(playerId)));
    const back = document.querySelector("#report-back");
    const fromReview = from === "review";
    back.href = fromReview ? "#review" : historic ? "#table/" + playerId : "#table";
    back.textContent = fromReview ? "Back to career review" : "Back to league table";
    renderReport(historic ? archivedMatchReport(id,Number(playerId)) : reports.get(id) ?? realReports.get(id));
  }

  const squad = selected === "squad" ? squadView(id) : null;
  if (squad) showSquadView(squad);
  if (squad === "academy") {renderAcademy();return;}
  if (squad === "stats") {
    renderSquadStats();
    return;
  }
  if (!["transfers", "shortlist", "player", "squad", "outgoing", "negotiate"].includes(selected)) return;
  if (!scoutingReady) {
    scoutingStatus.textContent = "Loading player data…";
    scoutingStatus.hidden = false;
    try {
      await loadScoutingData();
    } catch {
      if (location.hash === hash) scoutingStatus.textContent = "Player data could not load. Open another tab in the simulator and come back to try again.";
      return;
    }
    if (location.hash !== hash) return;
    scoutingStatus.hidden = true;
  }
  if (selected === "transfers") renderMarket();
  if (squad === "roster") renderSquad();
  if (squad === "clubs") {renderOtherSquads(playerId?decodeURIComponent(playerId):null);return;}
  if (squad === "financial") {
    renderSquadFinancial();
    if (marketValueState === "idle" || marketValueState === "loading") {
      await loadMarketValues();
      if (location.hash !== hash) return;
      renderSquadFinancial();
    }
  }
  if (selected === "outgoing") renderOutgoing(id, playerId);
  renderMarketProfile();
  routeNegotiation();
}
for (const [id, view] of [["#matchday-view","matchdays"],["#grid-view","grid"]]) {
  document.querySelector(id).addEventListener("click", () => {
    scheduleView = view;
    document.querySelector("#matchdays").hidden = scheduleView !== "matchdays";
    calendar.hidden = scheduleView !== "grid";
    document.querySelector("#matchday-view").setAttribute("aria-pressed", String(scheduleView === "matchdays"));
    document.querySelector("#grid-view").setAttribute("aria-pressed", String(scheduleView === "grid"));
  });
}
window.addEventListener("hashchange", route);
function generateNextFixtures(clubs, start) {
  const rotation = clubs.slice();
  for (let index = rotation.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [rotation[index], rotation[other]] = [rotation[other], rotation[index]];
  }
  const firstLeg = [];
  const rounds = rotation.length - 1;
  for (let round = 0; round < rounds; round++) {
    firstLeg.push(Array.from({length:rotation.length / 2}, (_, index) => {
      const pair = [rotation[index], rotation[rotation.length - 1 - index]];
      return (index === 0 ? round % 2 : index % 2) ? pair.reverse() : pair;
    }));
    rotation.splice(1, 0, rotation.pop());
  }
  return [...firstLeg, ...firstLeg.map(round => round.map(([home, away]) => [away, home]))]
    .flatMap((round, index) => {
      const day = new Date(start);
      day.setUTCDate(day.getUTCDate() + 7 * (index + Number(index >= 4) + Number(index >= 28)));
      return round.map(([home, away]) => [iso(day), home, away]);
    });
}

let preparingSeasonRollover = false;
function showRolloverStatus(message) {
  for (const status of document.querySelectorAll("[data-rollover-status]")) {
    status.textContent = message;
    status.hidden = !message;
  }
}

function canRollOverSeason(){
  return atEnd&&seasonYear<finalSeasonYear&&!rankedStandings().slice(-3).some(row=>row.club===managedClub);
}
function managedSquadReady(){
  const roster=managedPlayers();
  return roster.length>=11&&roster.some(player=>player.position==="GK");
}
function finishSummerWindow() {
  if(!canRollOverSeason()||preparingSeasonRollover)return false;
  const ranked = rankedStandings();
  const relegated = ranked.slice(-3).map(({club}) => club);
  preparingSeasonRollover = true;
  showRolloverStatus("Preparing next season’s fixtures…");
  const startDate = summerMarketStart(seasonYear);
  // Saved summer careers may already have progressed into August. Use their
  // existing transfer date, so the new calendar never rewinds the window.
  const transitionDate = marketToday()<startDate?startDate:marketToday();
  settleStartingLoans();
  if(reconcileSummerRetirementLimits()){
    renderGenerationNotice();syncGenerationMarket();storeSeason();render();
  }
  const releases = expiringManagedPlayers(transitionDate);
  const promotionAdds = seasonYear===2026?(isLaLigaCareer ? laLigaPromotionRosters : promotionRosters):{};
  const rosters = {...careerRosters};
  for(const [club,baseline] of Object.entries(promotionAdds))rosters[club]=transferMarketState.externalRosters[club]?.length>=11?transferMarketState.externalRosters[club]:baseline;
  // Newly promoted clubs may contain opening loans too; their known returns are already recorded.
  for(const returned of seasonOpening.loanReturns??[]){
    const borrower=returned.realLoanBorrower,club=returned.club;
    if(Object.hasOwn(promotionAdds,borrower))rosters[borrower]=rosters[borrower].filter(p=>!sameLoanPlayer(p,returned));
    if(Object.hasOwn(promotionAdds,club)){
      const current=transferMarketState.externalRosters[club];
      if((!current||current.some(p=>sameLoanPlayer(p,returned)))&&!rosters[club].some(p=>sameLoanPlayer(p,returned)))rosters[club]=[...rosters[club],returned];
    }
  }
  // The summer transfer window gives the manager time to fill vacancies.
  // Enforce the existing eleven-player/keeper requirement at kick-off.
  const promoted = seasonYear===2026?(isLaLigaCareer?Object.keys(laLigaPromotionRosters):fixedPromotions):seasonOpening.relegated;
  const clubs = [...ranked.slice(0, -3).map(({club}) => club), ...promoted];
  const ratingTable = ranked.map(({club, played, wins, draws, losses, gf, ga, points}) =>
    [club, played, wins, draws, losses, gf, ga, points]);
  const table = clubs.map(club => [club, 0, 0, 0, 0, 0, 0, 0]);
  const fixtures = generateNextFixtures(clubs, nextSeasonKickoff + "T00:00:00Z");
  const followOnBudgets = calculateFollowOnBudgets(ratingTable, true, promoted, relegated);
  const plan = budgetPlan.mode === "custom" ? budgetPlan : realisticPlan(new Map(followOnBudgets));
  const lineupReferences = rolloverLineupReferences(clubs);
  const european=nextEuropeanSeasons(ranked);
  const cups=nextDomesticCups(seasonYear+1,clubs,european,ranked);
  // Preserve the old season's allocated club and user budgets until deadline day.
  const summerCache=transferMarketState.windowBudgets[marketWindowKey()]??={};
  for(const [club,clubPlan] of currentClubBudgets())summerCache[club]??=clubPlan.summer;
  const opening = {...seasonOpening, ...european,cups, inheritedSummerWindow:true,inheritedSummerClosed:false, lineupReferences, fixtureScheduleOrigins:{}, year:seasonYear+1, startDate, fixtures, table, ratingTable, followOnBudgets, promoted, relegated, firstPromoted:seasonOpening.firstPromoted??(seasonYear===2026?promoted:seasonOpening.promoted), firstRelegated:seasonOpening.firstRelegated??(seasonYear===2026?relegated:seasonOpening.relegated), summerWindowOpened:false, realResults:[], behind:false, rescheduledFixtures:[]};
  // In a late legacy summer save, move any fixtures that would already have
  // passed to the earliest valid dates. They must all still be played.
  const continental=europeanFixtures(opening),domestic=cupFixtures(opening);
  scheduleCareerFixtures({league:fixtures,european:continental,cups:domestic,realResults:[],
    current:marketDatePlus(transitionDate,-1),origins:opening.fixtureScheduleOrigins,newDraw:true});
  fixtures.sort((a,b)=>a[0].localeCompare(b[0]));
  for(const state of [...europeanKeys.map(key=>opening[key]).filter(Boolean),...Object.values(cups)])state.fixtures.sort((a,b)=>a[0].localeCompare(b[0]));
  const matchday=[...fixtures,...continental,...domestic].filter(row=>row[0]===transitionDate);
  const clock = {date:transitionDate,atEnd:false,otherMatches:matchday.filter(row=>!isManagedFixture(row)),
    nextUnitedFixture:matchday.some(isManagedFixture)?transitionDate:undefined};
  const league = {standings:table.map(([club]) => [club, {club, played:0, wins:0, draws:0, losses:0, gf:0, ga:0, points:0}]),
    results:[], reports:[]};
  const players = snapshot.players.map(player => releases.includes(player)
    ? {...player,currentClubId:freeAgentClub.id} : player);
  opening.loanReturns = seasonOpening.loanReturns??[];
  const careerClubsAfterExpiry = releases.length && !snapshot.clubs.some(club => club.id === freeAgentClub.id)
    ? [...snapshot.clubs, freeAgentClub] : snapshot.clubs;
  const archive = archiveCompletedSeason();
  if (!storeSeason({opening, clock, league, rosters, players, clubs:careerClubsAfterExpiry, budget, plan, archive})) {
    preparingSeasonRollover=false;
    showRolloverStatus(seasonSaveError.textContent);
    updateTransfers();
    return false;
  }
  pendingMatchSave=false;
  location.hash = "#calendar";
  location.reload();
  return true;
}
for (const button of nextSeasonButtons) button.addEventListener("click", finishSummerWindow);

function migrateExistingAugustSummer(){
  if(!restoredSeason||atEnd||seasonYear<=2026||seasonOpening.inheritedSummerWindow!==undefined||iso(simulationDate)>summerMarketEnd(seasonYear-1))return false;
  // Old saves used to close the summer at kick-off; reconstruct its remaining
  // budget from the original allocation and the completed window transactions.
  let priorBudgets=seasonYear===2027?clubBudgets:null;
  if(seasonYear>2027){
    const table=historyTable(seasonYear-2);
    if(table)priorBudgets=new Map(calculateFollowOnBudgets(table,true,seasonOpening.firstPromoted,seasonOpening.firstRelegated,seasonYear-2));
  }
  const allocation=budgetPlan.mode==="custom"?budgetPlan.summer:priorBudgets?.get(managedClub)?.summer;
  if(!Number.isFinite(allocation))return false;
  const key=(seasonYear-1)+":summer",cache=transferMarketState.windowBudgets[key]??={};
  for(const [club,plan] of priorBudgets??[])cache[club]??=plan.summer;
  const totals=windowDealTotals(transferDealRows().filter(row=>row.windowKey===key));
  budget=Math.max(0,allocation+totals.sales/1e6-totals.purchases/1e6);
  seasonOpening.inheritedSummerWindow=true;seasonOpening.inheritedSummerClosed=false;
  return true;
}
function closeInheritedSummerIfDue(){
  if(!seasonOpening.inheritedSummerWindow||seasonOpening.inheritedSummerClosed||iso(simulationDate)<=summerMarketEnd(seasonYear-1))return false;
  seasonOpening.inheritedSummerClosed=true;
  seasonOpening.followOnBudgets=calculateFollowOnBudgets(seasonOpening.ratingTable,true,seasonOpening.promoted,seasonOpening.relegated,seasonYear-1);
  if(budgetPlan.mode==="realistic")budgetPlan=realisticPlan();
  budget=budgetPlan.january;
  expireMarketOffers();renderClubBudgets();renderBudgetSettings();
  return true;
}
function initializeSeason() {
  initializeFitnessUI();
  initializeAvailabilityUI();
  initializeTacticsUI();
  initializeMatchManagement();
  mountClubBranding();
  for (const label of document.querySelectorAll("[data-currency]")) label.textContent = careerCurrencySymbol;
  document.querySelector("#table-title").textContent = careerLeagueName;
  if (isLaLigaCareer) {
    document.querySelector("#calendar-data-source").textContent = "Fixtures and results from open-matchday.";
    document.querySelector("#calendar-data-source").href = "https://github.com/oladeeayo/open-matchday";
    for (const note of document.querySelectorAll("[data-premier-source]")) note.hidden = true;
    document.querySelector("#la-liga-budget-note").hidden = false;
  }
  document.querySelector("#season-label").textContent = careerLeagueName + " · " + seasonYear + "/" + String(seasonYear + 1).slice(-2);
  document.querySelector("#previous-season-summary").hidden = !seasonOpening.ratingTable;
  if (seasonOpening.ratingTable) {
    const previous = seasonOpening.ratingTable.find(([club]) => club === managedClub);
    document.querySelector("#previous-season-summary").textContent =
      careerSeasonLabel(seasonYear-1)+" final record · " + previous[2] + " wins, " + previous[3] + " draws, " + previous[4] + " losses · " + previous[7] + " pts";
  }
  const startingRank = renderStandings();
  const finals = seasonRealResults.length + " real results loaded";
  const rescheduled = seasonOpening.rescheduledFixtures?.length ?? 0;
  document.querySelector("#start-snapshot").textContent = seasonYear > 2026
    ? "Generated "+careerSeasonLabel(seasonYear)+" fixtures" + (seasonOpening.promoted ? " · Promoted " + seasonOpening.promoted.join(", ") : "")
    : seasonOpening.behind
    ? "Latest available start · " + finals + ". An earlier fixture still has no confirmed result."
    : "Live start · " + finals + (latestResultDate
      ? " through " + format({day:"numeric", month:"short"}).format(new Date(latestResultDate))
      : "") + (rescheduled ? " · " + rescheduled + (rescheduled === 1 ? " unresolved fixture moved" : " unresolved fixtures moved") + " in this save" : "");
  const rank = managedClub + " #" + startingRank + ", " + standings.get(managedClub).points + " pts";
  document.querySelector("#league-ticker").textContent =
    ([...reports.values()].at(-1)?.label ?? "Starting table") + " · " + rank;
  if (restoredSeason) {
    restoreSeasonTransfers(restoredSeason);
    reconcileSavedLineupForRosterChange();
    const {clock} = restoredSeason;
    otherMatches = clock.otherMatches;
    if((addEuropeanAtStart||addedCupsAtStart)&&!clock.active)queueMatchday(clock.date);
    nextManagedFixture = remainingManagedFixtures.find(fixture => fixture.date === clock.nextUnitedFixture) ?? (addEuropeanAtStart ? nextManagedFixture : undefined);
    if (clock.active) {
      const fixture = remainingManagedFixtures.find(match => match.date === clock.active.fixture.date);
      if (fixture) active = restoreActiveMatch(clock.active, fixture);
    }
    for (const [id, report] of reports) addReportToView(id, report);
    document.querySelector("#league-results").replaceChildren(...recent);
    renderOutgoingLog();
    renderIncomingLog();
    seasonSaveStatus.textContent = "Resumed from " + seasonDateLabel();
  } else {
    initializeManagedSquad();
    queueMatchday(iso(simulationDate));
  }
  initializeBudgets();
  if (atEnd) {
    if (!restoredSeason && !careerComplete()) budget = budgetPlan.summer;
    pause();
  }
  const migratedMarketClock=migrateSummerMarketClock();
  const reopenedAugust=migrateExistingAugustSummer();
  const closedSummer=closeInheritedSummerIfDue();
  // Previously completed careers can enter a newly available summer window.
  const reopenedSummer=atEnd&&seasonYear>2026&&seasonYear<finalSeasonYear&&!seasonOpening.summerWindowOpened;
  if(reopenedSummer){
    budget=budgetPlan.summer;
    returnJanuaryLoans();returnWindowLoans("summer",seasonYear-1);returnCareerLoans();
    seasonOpening.summerWindowOpened=true;
  }
  const migratedLoans=(seasonYear>2026||atEnd)&&settleStartingLoans();
  if(seasonOpening.loanReturns?.length)syncRealLoanMarketRecords();
  const correctedRatings=reconcileMarketDevelopmentRatings();
  const migratedValuationReview=atEnd&&applySeasonValuations();
  if(reopenedSummer&&seasonYear===2029)advanceGenerationSummer();
  const correctedRetirements=reconcileSummerRetirementLimits();
  const correctedCpuContracts=reviewCpuContracts();
  syncGenerationMarket();renderGenerationNotice();
  expireCareerLoanOptions();
  if(realisticTransfers()&&activeTransferWindow())runTransferMarket();
  showDate();
  if((restoredSeason&&scheduleMigrated)||reopenedAugust||closedSummer||reopenedSummer||migratedValuationReview||migratedLoans||correctedRetirements||correctedCpuContracts||(restoredSeason&&correctedRatings)||(restoredSeason&&(migratedMarketClock||addedCupsAtStart)))storeSeason();
  const currentFixture = active?.fixture ?? nextManagedFixture ?? fixtures.find(fixture => fixture.date === iso(simulationDate) && results.has(fixture.date));
  if (currentFixture) selectFixture(currentFixture);
  route();
  if(canRollOverSeason())queueMicrotask(finishSummerWindow);
}
