const formations = {
  "4-2-3-1": { lines:[["ST"],["LW","AM","RW"],["DM","DM"],["LB","CB","CB","RB"],["GK"]], attack:1, defence:1 },
  "4-3-3": { lines:[["LW","ST","RW"],["CM","DM","CM"],["LB","CB","CB","RB"],["GK"]], attack:1.06, defence:1.04 },
  "4-4-2": { lines:[["ST","ST"],["LW","CM","CM","RW"],["LB","CB","CB","RB"],["GK"]], attack:1.04, defence:1.02 },
  "3-4-2-1": { lines:[["ST"],["AM","AM"],["LWB","CM","CM","RWB"],["CB","CB","CB"],["GK"]], attack:1.03, defence:0.99 },
  "4-3-2-1": { lines:[["ST"],["AM","AM"],["CM","DM","CM"],["LB","CB","CB","RB"],["GK"]], attack:1.01, defence:1 },
  "5-4-1": { lines:[["ST"],["LM","CM","CM","RM"],["LWB","CB","CB","CB","RWB"],["GK"]], attack:0.91, defence:0.9 },
  "5-3-2": { lines:[["ST","ST"],["CM","DM","CM"],["LWB","CB","CB","CB","RWB"],["GK"]], attack:0.94, defence:0.91 },
};
const slotPosition = {
  GK:"GK", LB:"DEF", CB:"DEF", RB:"DEF", LWB:"DEF", RWB:"DEF",
  DM:"MID", CM:"MID", AM:"MID", LM:"MID", RM:"MID", LW:"FWD", RW:"FWD", ST:"FWD",
};
const originalLineup = [
  "benjamin-sesko","matheus-cunha","bryan-mbeumo","bruno-fernandes","carlos-baleba","kobbie-mainoo",
  "patrick-dorgu","lisandro-martinez","matthijs-de-ligt","diogo-dalot","senne-lammens",
];
const firstBench = 11;
const firstReserve = 20;
let chosenFormation = "4-2-3-1";
let teamOrder = [];
let selectedSlot = null;
let manualLineupDraft = false;
const defaultOrder = managedClub === originalManagedClub ? originalLineup : [];
const teamSheetStorage = "pl-transfer-simulator:manchester-united:team-sheet:v1";
function readSavedTeamSheet() {
  try {
    const legacy = managedClub === originalManagedClub && !requestedClub && !restoredSeason;
    const value = restoredSeason?.teamSheet ?? (legacy ? JSON.parse(localStorage.getItem(teamSheetStorage) ?? "null") : null);
    if (value && Object.hasOwn(formations,value.formation) && Array.isArray(value.order)
      && value.order.every(id => id === null || typeof id === "string")
      && new Set(value.order.filter(Boolean)).size === value.order.filter(Boolean).length) return value;
  } catch {}
  return {formation:"4-2-3-1",order:[]};
}
let savedTeamSheet = readSavedTeamSheet();
chosenFormation = savedTeamSheet.formation;
teamOrder = savedTeamSheet.order.slice();

const formationControl = document.querySelector("#formation");
const sheetStatus = document.querySelector("#sheet-status");
const saveSheet = document.querySelector("#save-sheet");
formationControl.value = chosenFormation;
const availableTeam = () => new Map(managedPlayers().map(player => [player.id,player]));

function lineupForRoles(pool, roles) {
  return pickCpuLineup(pool, roles, (player, role) => playerRolePreference(player, managedClub, role)).lineup;
}

function reconciledOrder(order, formation, roster) {
  const roles = formations[formation].lines.flat();
  const fillDefaultBench = order.length < firstReserve;
  if (!order.length) {
    const priority = [...defaultOrder.map(id => roster.get(id)).filter(Boolean),
      ...[...roster.values()].filter(player => !defaultOrder.includes(player.id))];
    const xi = lineupForRoles(priority, roles).filter(Boolean).map(player => player.id);
    order = [...xi, ...priority.map(player => player.id).filter(id => !xi.includes(id))];
  }
  order = order.map(id => roster.has(id) ? id : null);
  const extras = [...roster.keys()].filter(id => !order.includes(id));
  order.push(...extras);
  while (order.length < firstReserve) order.push(null);
  for (let index = 0; index < firstReserve; index++) {
    if (order[index] || (index >= firstBench && !fillDefaultBench)) continue;
    const start = index < firstBench ? firstBench : firstReserve;
    let replacements = order.flatMap((id, at) => id && at >= start ? [at] : []);
    if (index < firstBench) {
      const role = roles[index];
      const onBench = replacements.filter(at => at < firstReserve);
      // A player explicitly in reserves stays there if an outfield substitute (or a keeper for
      // the keeper's slot) can cover the vacancy. Only use reserves when the bench cannot fill it.
      const eligibleBench = onBench.filter(at => role === "GK" ? roster.get(order[at])?.position === "GK"
        : roster.get(order[at])?.position !== "GK");
      if (eligibleBench.length) replacements = eligibleBench;
      replacements.sort((a, b) => playerRolePreference(roster.get(order[a]), managedClub, role)
        - playerRolePreference(roster.get(order[b]), managedClub, role));
    }
    const replacement = replacements[0] ?? -1;
    if (replacement >= 0) [order[index],order[replacement]] = [order[replacement],null];
  }
  order = [...order.slice(0,firstReserve), ...order.slice(firstReserve).filter(Boolean)];
  return order;
}

function reconcileTeamOrder() {
  const roster = availableTeam();
  // Rebuild the displayed active sheet from the saved selection, not from a previously
  // auto-filled display. Only a deliberate unsaved edit should be carried forward.
  if (!manualLineupDraft) {
    chosenFormation = savedTeamSheet.formation;
    teamOrder = savedTeamSheet.order.slice();
  }
  teamOrder = reconciledOrder(teamOrder,chosenFormation,roster);
  return roster;
}

// Bind replacement choices to the career exactly once for an actual roster change.
// A subsequent signing must not cause earlier vacancies to be re-filled or reorder the XI.
function reconcileSavedLineupForRosterChange() {
  const before = {saved:savedTeamSheet,order:teamOrder.slice(),formation:chosenFormation,
    draft:manualLineupDraft,slot:selectedSlot};
  const roster=availableTeam();
  savedTeamSheet={formation:savedTeamSheet.formation,order:reconciledOrder(savedTeamSheet.order,savedTeamSheet.formation,roster)};
  teamOrder=manualLineupDraft ? reconciledOrder(teamOrder,chosenFormation,roster) : savedTeamSheet.order.slice();
  selectedSlot=null;
  return () => {
    savedTeamSheet=before.saved;teamOrder=before.order;chosenFormation=before.formation;
    manualLineupDraft=before.draft;selectedSlot=before.slot;
  };
}
function teamSheetHasDraft(roster=availableTeam()) {
  if (!manualLineupDraft) return false;
  const savedOrder=reconciledOrder(savedTeamSheet.order,savedTeamSheet.formation,roster);
  const draftOrder=reconciledOrder(teamOrder,chosenFormation,roster);
  return chosenFormation!==savedTeamSheet.formation||draftOrder.length!==savedOrder.length||draftOrder.some((id,index)=>id!==savedOrder[index]);
}
function discardTeamSheetDraft(){
  manualLineupDraft=false;
  chosenFormation=savedTeamSheet.formation;
  teamOrder=savedTeamSheet.order.slice();
  formationControl.value=chosenFormation;
  selectedSlot=null;
  renderTeamSheet();
}
function updateSaveButton(roster) {
  saveSheet.disabled = !teamSheetHasDraft(roster);
  if (saveSheet.disabled) manualLineupDraft = false;
  const saveState = document.querySelector("#sheet-save-state");
  saveState.dataset.draft = String(!saveSheet.disabled);
  saveState.textContent = saveSheet.disabled ? "Lineup active" : "Unsaved changes";
}

function changeFormation(next) {
  if (!Object.hasOwn(formations,next)) return;
  const roster = reconcileTeamOrder();
  const previous = teamOrder.slice(0,firstBench).map(id => roster.get(id)).filter(Boolean);
  manualLineupDraft = true;
  chosenFormation = next;
  teamOrder.splice(0,firstBench,...lineupForRoles(previous, formations[next].lines.flat()).map(p => p?.id ?? null));
  selectedSlot = null;
  sheetStatus.textContent = next + " selected. Save lineup to apply it.";
  renderTeamSheet();
}

function swapSelection(index) {
  const roster = reconcileTeamOrder();
  if (selectedSlot === index) {
    selectedSlot = null;
    sheetStatus.textContent = "Selection cleared.";
  } else if (selectedSlot === null) {
    if (!teamOrder[index]) return;
    selectedSlot = index;
    sheetStatus.textContent = roster.get(teamOrder[index]).name + " selected. Pick a second player to swap.";
  } else {
    const previous = selectedSlot;
    const first = roster.get(teamOrder[previous]);
    const second = roster.get(teamOrder[index]);
    if (!second && previous < firstBench) {
      sheetStatus.textContent = "Choose another player to keep a full starting XI.";
      return;
    }
    manualLineupDraft = true;
    [teamOrder[previous],teamOrder[index]] = [teamOrder[index],teamOrder[previous]];
    selectedSlot = null;
    sheetStatus.textContent = (second ? first.name + " swapped with " + second.name + "."
      : first.name + " moved to the bench.") + " Save lineup to apply.";
  }
  renderTeamSheet();
  document.querySelector('[data-sheet-slot="' + index + '"]')?.focus();
}

function teamPlayerButton(index, player, role) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = role ? "pitch-player" : "sheet-player";
  const fit = role && player ? playerRoleFit(player, managedClub, role) : 0;
  const naturalSecondary = role && player && secondaryPosition(player, managedClub) === role;
  if (fit) button.classList.add(fit === 1 ? "cover-role" : "out-of-role");
  button.dataset.sheetSlot = index;
  if (role) button.dataset.role = role;
  if (!player) button.dataset.empty = "true";
  button.setAttribute("aria-pressed", String(selectedSlot === index));
  button.setAttribute("aria-label", (player?.name ?? "Empty slot") + (role ? ", " + role : "")
    + (naturalSecondary ? ", natural secondary position" : fit === 1 ? ", can cover" : fit === 2 ? ", out of position" : "")
    + (player ? ", ability "+developmentDisplay(playerImpact(player,managedClub),player.position) : "")
    + (player&&fitnessEnabled()? ", fitness "+Math.round(careerFitnessValue(player,managedClub))+" percent":""));
  const badge = document.createElement("span");
  badge.className = "sheet-role";
  badge.textContent = role ?? player?.position ?? "—";
  const name = document.createElement("strong");
  name.textContent = player?.name ?? "Empty slot";
  button.append(badge,name);
  if(player){
    const metrics=document.createElement("span");metrics.className="player-metrics";
    metrics.append(playerAbilityBadge(player,managedClub));
    if(fitnessEnabled())metrics.append(fitnessBadge(careerFitnessValue(player,managedClub)));
    const availability=availabilityBadge(player,managedClub);if(availability)metrics.append(availability);
    button.append(metrics);
  }
  button.addEventListener("click", () => swapSelection(index));
  return button;
}

function renderTeamSheet() {
  leadershipSheetSummary();
  const roster = reconcileTeamOrder();
  renderTacticsSettings();
  document.querySelector("#recommend-rotation").hidden=!fitnessEnabled();
  updateSaveButton(roster);
  if (selectedSlot !== null && !teamOrder[selectedSlot]) selectedSlot = null;
  document.querySelector("#sheet-formation").textContent = chosenFormation;
  const field = document.createElement("div");
  field.className = "sheet-field";
  field.setAttribute("aria-hidden", "true");
  for (let side = 0; side < 2; side++) {
    const box = document.createElement("span");
    box.className = "sheet-box";
    field.append(box);
  }
  const shape = formations[chosenFormation];
  let index = 0;
  document.querySelector("#pitch-lineup").replaceChildren(field, ...shape.lines.map(line => {
    const row = document.createElement("div");
    row.className = "pitch-line";
    for (const role of line) {
      row.append(teamPlayerButton(index,roster.get(teamOrder[index]),role));
      index++;
    }
    return row;
  }));
  for (const [pool, start, end] of [["bench", firstBench, firstReserve], ["reserves", firstReserve, teamOrder.length]]) {
    const slots = teamOrder.slice(start, end);
    const entries = slots.map((id, offset) => teamPlayerButton(start + offset, roster.get(id)));
    document.querySelector("#sheet-" + pool).replaceChildren(...entries);
    const count = slots.filter(id => roster.has(id)).length;
    document.querySelector("#" + pool + "-count").textContent = pool === "bench" ? count + " / " + slots.length : count;
  }
  const player = roster.get(teamOrder[selectedSlot]);
  const details = document.querySelector("#sheet-player");
  details.hidden = !player;
  if (!player) return;
  const role = shape.lines.flat()[selectedSlot];
  const pool = selectedSlot < firstBench ? "Starting XI" : selectedSlot < firstReserve ? "Bench" : "Reserves";
  const name = document.createElement("strong");
  name.className = "sheet-player-name";
  name.textContent = player.name;
  const primary = primaryPosition(player, managedClub);
  const review=reviewedNaturalRoles(player);
  const secondary = review?review.secondary.join(" / "):secondaryRoleForPlayer(player,primary);
  const fit = role ? playerRoleFit(player, managedClub, role) : 0;
  details.replaceChildren(name, document.createTextNode(
    " · " + (review?review.primary.join(" / "):primary ?? positions[player.position] ?? "Position unavailable")
    + (secondary ? " / " + secondary : "") + " · " + pool
    + " · Ability " + developmentDisplay(playerImpact(player,managedClub),player.position)
    + (fit === 1 ? " · Can cover " + role : fit === 2 ? " · Out of position at " + role : "")
  ));

}

function marketBasedImpact(player, club) {
  if (!player) return 0.60;
  const adjusted=dynamicValuationEur(player,club);
  if(adjusted)return marketTalent(adjusted);
  if (Number.isFinite(player.marketImpact)) return player.marketImpact;
  if (player.impactVersion === goalModelVersion && Number.isFinite(player.impact)) return player.impact;
  const signing = player.id && negotiatedSignings.get(player.id.replace(/^market-signing-/, ""));
  const sourceClub = signing?.player.club ?? club;
  const record = {name:player.name, club:sourceClub};
  const value = player.valueEur || signing?.player.valueEur || lookupPlayerMarketData(record, seasonPlayerValues)
    || (player.id && outgoingDeals.some(deal => deal.player.id === player.id)
      ? lookupPlayerMarketData({name:player.name, club:managedClub}, seasonPlayerValues) : null);
  if (value) return marketTalent(value);
  // Earlier saves only stored an impact number for some transfers. Recover its approximate source valuation.
  const previous = player.impact;
  const approximate = Number.isFinite(previous) && previous > 0.88 && previous !== 0.94
    ? 1e7 * (2 ** ((previous - 0.88) / 0.07) - 1) : null;
  return marketTalent(approximate);
}

function playerImpact(player,club){return p2ExternalEnabled&&player?.p2Anonymous?player.impact:playerDevelopmentAbility(player,club);}

function cpuPlayerProfile(player, club) {
  return player.selectionProfile ?? lookupPlayerMarketData({name:player.name, club}, seasonCpuProfiles);
}

const naturalSecondaryRoles = {LW:"RW", RW:"LW", CM:"DM", DM:"CM"};
function reviewedNaturalRoles(player){
 return typeof p2ExpansionPositionReview==="function"?p2ExpansionPositionReview(player):null;
}
function secondaryRoleForPlayer(player,primary){
 const review=reviewedNaturalRoles(player);
 if(review)return review.secondary[0];
  if(player&&!player.fictional&&valuationKey(player.name)==="lenyyoro")return "RB";
  return naturalSecondaryRoles[primary];
}
function secondaryPosition(player, club) {
  return secondaryRoleForPlayer(player,primaryPosition(player, club));
}

const compatibleRoles = {
  LB:["LWB", "RB"], RB:["RWB", "LB"], CB:["DM"],
  LWB:["LB", "LM", "LW", "RWB"], RWB:["RB", "RM", "RW", "LWB"],
  DM:["CB"], CM:["AM", "LM", "RM"], AM:["CM", "SS", "LW", "RW"],
  LM:["LW", "LWB", "CM", "RM"], RM:["RW", "RWB", "CM", "LM"],
  LW:["LM", "LWB", "AM"], RW:["RM", "RWB", "AM"],
  ST:["SS"], SS:["ST", "AM"],
};
const domesticPrimaryPositions = new Map(Object.entries(primaryPositions.premier).flatMap(([club, players]) =>
  Object.entries(players).map(([name, role]) => [valuationClub(club) + ":" + valuationKey(name), role])));
// Portuguese, Dutch and MLS rows were released with only a line (DEF, MID, FWD).
// Read the sourced role instead. Without one the role is unknown, so roleFit
// treats the player as cover in his own line, not as out of position everywhere.
function statedPrimaryPosition(player) {
  const stated = player.primaryPosition;
  if (stated !== "DEF" && stated !== "MID" && stated !== "FWD") return stated;
  if (typeof expansionLineupPositions !== "undefined" && Object.hasOwn(expansionLineupPositions, player.expansionKey ?? "")) return expansionLineupPositions[player.expansionKey];
  const id = player.transfermarktId ?? (String(player.id ?? "").startsWith("tm-") ? String(player.id).slice(3) : null);
  return id != null && typeof expansionPrimaryPositions !== "undefined" ? expansionPrimaryPositions[id] : undefined;
}
const readPrimaryPosition = (player, club) => statedPrimaryPosition(player)
  ?? primaryPositions.abroad[player.transfermarktId]
  ?? domesticPrimaryPositions.get(valuationClub(club) + ":" + valuationKey(player.name));

function primaryPosition(player, club = player.club) {
  const known = readPrimaryPosition(player, club) ?? (typeof liveSquadEdit==="function"&&liveSquadEdit(player)?.registrationChanged?readPrimaryPosition(player,player.originalClub):undefined);
  if(p2OpeningEnabled&&(player.p2OpeningKey||player.p2ReviewedPersonId||player.p2ExternalKey)&&known&&slotPosition[known]!==player.position&&known!==player.position)return null;
  if (known || !player.id) return known;
  const signing = negotiatedSignings.get(player.id.replace(/^market-signing-/, ""));
  if (signing) return readPrimaryPosition(signing.player, signing.player.club);
  if (outgoingDeals.some(deal => deal.player.id === player.id)) return readPrimaryPosition(player, managedClub);
}

// 0 is the primary role, 1 is credible cover, and 2 is out of position.
function playerRoleFit(player, club, role) {
  return player ? roleFit(player, role, primaryPosition(player, club), cpuPlayerProfile(player, club)) : 2;
}

function roleFit(player, role, primary, profile) {
  if (role === "GK" || player.position === "GK") return role === "GK" && player.position === "GK" ? 0 : 2;
  const review=reviewedNaturalRoles(player);
  if (primary === role || secondaryRoleForPlayer(player,primary) === role || review?.primary.includes(role) || review?.secondary.includes(role)) return 0;
  if (compatibleRoles[role]?.includes(primary) || compatibleRoles[primary]?.includes(role)) return 1;
  if (!primary && (player.position === slotPosition[role] || profile?.[1].includes(slotPosition[role]))) return 1;
  return 2;
}

function rolePreference(fit, role, primary, secondary=naturalSecondaryRoles[primary]) {
  // Team selection prefers the primary role; both natural roles are equal in the match model.
  return fit === 0 ? Number(primary!==role&&(Array.isArray(secondary)?secondary.includes(role):secondary===role)) : fit + 1;
}

function playerRolePreference(player, club, role) {
  return rolePreference(playerRoleFit(player, club, role), role, primaryPosition(player, club),reviewedNaturalRoles(player)?.secondary??secondaryPosition(player,club));
}

function evaluateLineup(club, formation, lineup, bench, fit = (player, role) => playerRoleFit(player, club, role), fitness = () => 1) {
  const shape = formations[formation];
  const roles = shape.lines.flat();
  const rating = lineupRatings(roles, lineup, fit, player => playerImpact(player, club) * fitness(player));
  const keeper = lineup[roles.indexOf("GK")];
  return {lineup, bench, formation, roles, fitCost:rating.fitCost,
    attack:shape.attack * rating.attack,
    defence:shape.defence / rating.defence * (keeper?.position === "GK" ? 1 : 1.18)};
}

function pickCpuLineup(squad, roles, fit) {
  const lineup = Array(roles.length).fill(null);
  const available = new Set(squad);
  const slots = roles.map((role, index) => ({
    index, fits: new Map(squad.map(player => [player, fit(player, role)])),
  }));
  // Fill primary roles before secondary roles, then use cover and out-of-position players.
  for (const grade of [0, 1, 2, 3]) {
    const unfilled = slots.filter(({index}) => !lineup[index]).map(slot => ({
      ...slot, candidates:squad.filter(player => available.has(player) && slot.fits.get(player) === grade).length,
    })).sort((a, b) => a.candidates - b.candidates);
    for (const {index, fits} of unfilled) {
      const player = squad.find(candidate => available.has(candidate) && fits.get(candidate) === grade);
      if (!player) continue;
      lineup[index] = player;
      available.delete(player);
    }
  }
  return {lineup, bench:[...available].slice(0, firstReserve - firstBench)};
}

function simulationSquad(club) {
  if(p2ExternalEnabled&&!p2HasPrimaryClub(club))return p2ExternalMatchRoster(club,marketCpuRoster(club));
  const published = p2HasPrimaryClub(club)?null:seasonOpening.cpuRosters?.squads[club];
  if (!published||cpuClubChanged(club)||realLoanClubChanged(club)||generationChangedClub(club)) {const roster=marketCpuRoster(club);return roster.length?roster:cupRosterFor(club);}

  const sold = new Set([...negotiatedSignings.values()].filter(({player, buyback}) => !buyback && player.club === club)
    .map(({player}) => valuationKey(player.name)));
  const addedIds = new Set(outgoingDeals.filter(deal => deal.club === club && !deal.returned)
    .map(deal => deal.player.id));
  const arrivals = careerRosters[club].filter(player => addedIds.has(player.id));
  const arrivalNames = new Set(arrivals.map(player => valuationKey(player.name)));
  const remaining = published.filter(player => {
    const name = valuationKey(player.name);
    return !sold.has(name) && !arrivalNames.has(name);
  });
  return [...remaining, ...arrivals];
}

function cpuSelectionPriority(player, club, profile) {
  const source = player.valuationSourceClub ?? player.originalClub;
  const arrived = source && valuationClub(source) !== valuationClub(club);
  // A signing isn't an established reserve merely because the destination
  // club has no historical minutes for him. Treat missing history neutrally.
  const share = profile?.[0] ?? 0.5;
  const familiarity = arrived ? (share + 0.5) / 2 : share;
  const quality = bounded((playerImpact(player, club) - 0.66) / 0.79, 0, 1);
  return 0.35 * familiarity + 0.65 * quality;
}

function cpuMatchPlan(club, roster = simulationSquad(club), context={}) {
  const useFitness=context.useFitness&&fitnessEnabled();
  const day=useFitness?fitnessDay():null,weight=useFitness?rotationWeight(club,context):0;
  const fitness=new Map(useFitness?roster.map(player=>[player,careerFitnessValue(player,club,day)]):[]);
  const condition=player=>fitness.get(player)??100;
  const profiles = new Map(roster.map(player => [player, cpuPlayerProfile(player, club)]));
  const squad = [...profiles].map(([player, profile]) => ({
    player,
    priority: cpuSelectionPriority(player, club, profile)-fitnessSelectionPenalty(condition(player),weight),
  })).sort((a, b) => b.priority - a.priority).map(entry => entry.player);
  const primaryByPlayer = new Map(squad.map(player => [player, primaryPosition(player, club)]));
  const roleFits = new Map(squad.map(player => {
    const primary = primaryByPlayer.get(player);
    return [player, Object.fromEntries(Object.keys(slotPosition).map(role =>
      [role, roleFit(player, role, primary, profiles.get(player))]))];
  }));
  const fit = (player, role) => roleFits.get(player)?.[role] ?? 2;
  const preference = (player, role) => rolePreference(fit(player, role), role, primaryByPlayer.get(player),reviewedNaturalRoles(player)?.secondary??secondaryRoleForPlayer(player,primaryByPlayer.get(player)));
  const habits = seasonOpening.cpuSelection?.clubs[valuationClub(club)] ?? {};
  const plans = Object.entries(formations).map(([formation, shape]) => {
    const {lineup, bench} = pickCpuLineup(squad, shape.lines.flat(), preference);
    return evaluateLineup(club, formation, lineup, bench, fit,player=>fitnessPerformanceFactor(condition(player)));
  });
  const bestFit = Math.min(...plans.map(plan => plan.fitCost));
  const fittingPlans = plans.filter(plan => plan.fitCost <= bestFit + 2);
  const totalHabits = Object.values(habits).reduce((sum, count) => sum + count, 0) || 1;
  const formationScore = plan => Math.log(plan.attack / plan.defence)
    - 0.018 * plan.fitCost + 0.035 * (habits[plan.formation] ?? 0) / totalHabits;
  return fittingPlans.sort((a, b) => formationScore(b) - formationScore(a)
    || a.fitCost - b.fitCost
  )[0];
}

function recommendedTeamSheet() {
  if (managedClub === originalManagedClub&&!p2OpeningEnabled) return {formation:"4-2-3-1", order:[]};
  const {formation, lineup, bench} = cpuMatchPlan(managedClub, managedPlayers());
  return {formation, order:[...lineup.map(player => player?.id ?? null), ...bench.map(player => player.id)]};
}

function initializeManagedSquad() {
  if (managedClub === originalManagedClub&&!p2OpeningEnabled) return;
  snapshot.clubs = [{id:managedClubId, name:managedClub}];
  snapshot.players = simulationSquad(managedClub).map(player => ({
    ...player, id:"career-" + valuationKey(player.name), currentClubId:managedClubId,
  }));
  savedTeamSheet = recommendedTeamSheet();
  manualLineupDraft = false;
  chosenFormation = savedTeamSheet.formation;
  teamOrder = savedTeamSheet.order.slice();
  formationControl.value = chosenFormation;
}

function managedMatchPlan(useFitness=false,context={}) {
  const roster = useFitness?new Map(availableMatchRoster(managedPlayers(),managedClub,context.competition).map(p=>[p.id,p])):availableTeam();
  const {formation,order} = savedTeamSheet;
  const applied = reconciledOrder(order,formation,roster);
  const lineup = applied.slice(0,firstBench).map(id => roster.get(id));
  const bench = applied.slice(firstBench,firstReserve).map(id => roster.get(id)).filter(Boolean);
  const day=useFitness?fitnessDay():null;
  return evaluateLineup(managedClub, formation, lineup, bench,undefined,player=>useFitness?careerFitnessFactor(player,managedClub,day):1);
}

// Three in-play substitution opportunities, five players maximum. Each side
// has its own schedule, and the saved bench is the only source of replacements.
function newSubstitutionPlan(side, currentMinute=0) {
  const used=new Set((side.subs??[]).map(change=>change.minute)).size;
  const tired=side.lineup?.some(p=>p&&kickoffFitness(side,p)<80);
  const minutes=[(tired?49:53)+Math.floor(Math.random()*12),(tired?63:67)+Math.floor(Math.random()*10),80+Math.floor(Math.random()*9)];
  return {minutes:minutes.filter(m=>m>=currentMinute).slice(0,Math.max(0,3-used)),
    next:0,target:tired?5:3+Number(Math.random()<.8)+Number(Math.random()<.45)};
}
function substitutionKey(player){return player?.id??player?.name;}

// Fatigue is modest and applies equally to all clubs. Role and age determine
// the rate; substitutes start fresh. No extra saved state is needed.
function matchFitness(side, player, minute) {
  if (!player || player.position === "GK") return 1;
  const entered = side.subs.find(change => substitutionKey(change.in) === substitutionKey(player))?.minute ?? 0;
  const played = Math.max(0, minute - entered);
  const role = side.roles[side.onPitch.indexOf(player)];
  const highWorkload = ["LB","RB","LWB","RWB","LM","RM","LW","RW","CM","DM","AM"].includes(role);
  const age = calculatePlayerAge(valuationBirthDate(player,side.club),iso(simulationDate)) ?? 26;
  const fatigue = Math.max(0, played - 35) / 55
    * (0.075 + (highWorkload ? 0.035 : 0) + bounded((age-29)*0.006,0,0.035))
    * (side.tactics?.press==="High press"?1.17:side.tactics?.press==="Low block"?.92:1);
  return bounded(1-fatigue,0.84,1);
}

function inPlayMatchPlan(side, minute) {
  const plan=evaluateLineup(side.club,side.formation,side.onPitch,[],undefined,player=>matchPlayerFitnessFactor(side,player,minute));
  plan.tactics=side.tactics;
  const short=side.onPitch.filter(p=>!p).length;
  if(short){plan.attack*=.90**short;plan.defence*=1.13**short;}
  return plan;
}
function makeMatchSubstitutions(side, minute, limit, goalDiff, maximum=5) {
  const changes=[];
  const used=new Set(side.subs.flatMap(change=>[substitutionKey(change.in),substitutionKey(change.out)]));
  const attacking=goalDiff<=0;
  const highWorkload=new Set(["LB","RB","LWB","RWB","LM","RM","LW","RW","CM","DM","AM"]);
  const defensive=new Set(["CB","LB","RB","LWB","RWB","DM"]);
  const offensive=new Set(["LW","RW","ST","SS","AM","LM","RM"]);
  while(changes.length<limit&&side.subs.length<maximum){
    const options=[];
    for(const [benchIndex,substitute] of side.bench.entries()){
      if(!substitute||substitute.position==="GK"||used.has(substitutionKey(substitute))||side.onPitch.some(p=>substitutionKey(p)===substitutionKey(substitute)))continue;
      for(const [index,player] of side.onPitch.entries()){
        const role=side.roles[index];
        if(!player||role==="GK"||used.has(substitutionKey(player)))continue;
        const fit=playerRoleFit(substitute,side.club,role);
        if(fit>1)continue;
        const age=calculatePlayerAge(valuationBirthDate(player,side.club),iso(simulationDate))??26;
        const fatigue=(minute/90)*(.36+(highWorkload.has(role)?.19:0)+Math.max(0,age-29)*.025);
        const improvement=Math.max(-.5,Math.min(.5,playerImpact(substitute,side.club)*fitnessPerformanceFactor(kickoffFitness(side,substitute))-playerImpact(player,side.club)*matchPlayerFitnessFactor(side,player,minute)));
        const tactical=(attacking?offensive.has(role):defensive.has(role))?.13:0;
        const roleGain=(playerRoleFit(player,side.club,role)-fit)*.13;
        const score=fatigue+Math.max(0,85-kickoffFitness(side,player))*.009+improvement*.95+roleGain+(fit===0?.1:0)+tactical+(1-benchIndex/Math.max(1,side.bench.length))*.055+Math.random()*.30;
        options.push({substitute,player,index,score});
      }
    }
    options.sort((a,b)=>b.score-a.score);
    const choice=options[0];if(!choice)break;
    side.onPitch[choice.index]=choice.substitute;
    const change={in:choice.substitute,out:choice.player,minute};
    side.subs.push(change);changes.push(change);
    used.add(substitutionKey(choice.substitute));used.add(substitutionKey(choice.player));
  }
  return changes;
}
function automaticSubstitutions(side, opponent, minute, aggregateLead=0) {
  if(!side.roles?.length||!side.bench?.length||side.subs.length>=5||minute<49||minute>89||new Set(side.subs.map(s=>s.minute)).size>=3)return [];
  const plan=side.subPlan??=newSubstitutionPlan(side,minute);
  if(plan.next>=plan.minutes.length)return [];
  const differential=side.goals-opponent.goals+aggregateLead;
  const opportunity=plan.minutes[plan.next]-(differential<0?4:0);
  if(minute<opportunity)return [];
  const last=plan.next===plan.minutes.length-1;
  plan.next++;
  // A team searching for a goal, or comfortably ahead and rotating, tends
  // to use all five. A finely balanced match may need fewer changes.
  const target=Math.min(5,Math.max(plan.target,differential<0||differential>=3?5:0));
  const remaining=target-side.subs.length;
  if(remaining<=0)return [];
  const count=last?remaining:Math.min(remaining,Math.random()<(differential<0?.78:.60)?2:1);
  return makeMatchSubstitutions(side,minute,count,differential);
}

saveSheet.addEventListener("click", async () => {
  if (saveSheet.disabled) return;
  reconcileTeamOrder();
  savedTeamSheet = {formation:chosenFormation,order:teamOrder.slice()};
  manualLineupDraft = false;
  selectedSlot = null;
  // The explicit Save lineup action must persist even before the first simulation tick.
  sheetStatus.textContent = await storeSeason() ? "Lineup saved for the next kick-off."
    : "Lineup applied for this tab. The season could not be saved.";
  renderTeamSheet();
});

formationControl.addEventListener("change", () => changeFormation(formationControl.value));
document.querySelector("#reset-sheet").addEventListener("click", () => {
  const suggested = recommendedTeamSheet();
  manualLineupDraft = true;
  chosenFormation = suggested.formation;
  formationControl.value = chosenFormation;
  teamOrder = suggested.order;
  selectedSlot = null;
  sheetStatus.textContent = "Default lineup loaded as a draft. Save lineup to apply it.";
  renderTeamSheet();
});
