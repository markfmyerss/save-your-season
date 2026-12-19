const seasonSaveStatus = document.querySelector("#season-save-status");
const seasonSaveError = document.querySelector("#season-save-error");
const careerParams = new URLSearchParams(location.search);
const requestedClub = careerParams.get("club");
const requestedCareerId = careerParams.get("save");
const careerId = validCareerId(requestedCareerId) ? requestedCareerId : legacyCareerId;
const canStartCareer = validCareerId(requestedCareerId) && careerId !== legacyCareerId && careerClubs.includes(requestedClub);
const seasonSaveKey = careerStorageKey(careerId);
let lastStoredSeason = null;
let blockedSeasonSave = false;

function showSeasonSaveError(message) {
  seasonSaveError.textContent = message;
  seasonSaveError.hidden = false;
}

function readSeasonSave() {
  try {
    lastStoredSeason = localStorage.getItem(seasonSaveKey);
  } catch {
    showSeasonSaveError("Browser storage is unavailable. This season can only be played in this tab.");
    return null;
  }
  if (lastStoredSeason === null) return null;
  try {
    return parseSeasonSave(lastStoredSeason);
  } catch {
    blockedSeasonSave = true;
    showSeasonSaveError("This career could not be opened. You can choose another career in My Saves.");
    return null;
  }
}

const restoredSeason = readSeasonSave();
const managedClub = restoredSeason ? (restoredSeason.managedClub ?? originalManagedClub)
  : canStartCareer ? requestedClub : null;
const managedClubId = managedClub === originalManagedClub ? "manchester-united" : "managed:" + managedClub;

function storeSeason(rollover = {}) {
  if (blockedSeasonSave) return false;
  let save,newsSaved;
  try {
    if (localStorage.getItem(seasonSaveKey) !== lastStoredSeason) {
      blockedSeasonSave = true;
      showSeasonSaveError("This career changed in another tab. Reopen it from My Saves to continue.");
      return false;
    }
    boardUpdate();
    newsSaved=newsSaveState();
    save = JSON.stringify(packCareerSaveSections({
      version: seasonSaveVersion,
      managedClub,
      savedAt:Date.now(),
      archive:packCareerArchive(rollover.archive ?? previousSeasonArchive),
      opening: rollover.opening ?? seasonOpening,
      clock: rollover.clock ?? {
        date: iso(simulationDate), atEnd,
        otherMatches, nextUnitedFixture: nextManagedFixture?.date,
        active,
      },
      league: compactCareerLeague(rollover.league ?? {standings: [...standings], results: [...results], reports: [...reports]}),
      transfers: {
        budget: rollover.budget ?? budget, plan: rollover.plan ?? budgetPlan, players: rollover.players ?? snapshot.players, clubs: rollover.clubs ?? snapshot.clubs, rosters: rollover.rosters ?? careerRosters,
        outgoing: outgoingDeals, signings: [...negotiatedSignings], market:transferMarketState, valuations:careerValuationState,
      },
      teamSheet: savedTeamSheet,
      fitness: rollover.opening ? compactFitnessState(fixtureDayNumber(rollover.opening.startDate)) : careerFitnessState,
      development: developmentSaveState(rollover.opening?.year),
      availability: availabilitySaveState(rollover.opening?.year),
      tactics:careerTactics,
      simulationScope,
      generations:generationState,
      clubManagement:clubManagementSaveState(newsSaved),
    }));
    localStorage.setItem(seasonSaveKey, save);
    if(typeof clearOpeningRatingDraft==="function")clearOpeningRatingDraft();
  } catch {
    showSeasonSaveError("This career could not be saved. Check available browser storage in My Saves.");
    return false;
  }
  clubManagementState.news=newsSaved;
  lastStoredSeason = save;
  if (canStartCareer && careerParams.has("club")) {
    const params = new URLSearchParams(careerParams);
    params.delete("club");
    try {
      history.replaceState(null, "", "?" + params + (location.hash || "#calendar"));
      careerParams.delete("club");
    } catch {
      // The career was saved; a browser history update is optional.
    }
  }
  const status = "Saved through " + seasonDateLabel();
  if (seasonSaveStatus.textContent !== status) seasonSaveStatus.textContent = status;
  seasonSaveError.hidden = true;
  return true;
}

function autosaveCareerChange() {
  // Changes in a new career stay in this tab until the simulation advances or the career is saved manually.
  return lastStoredSeason === null || storeSeason();
}

function unsavedCareerNote() {
  return lastStoredSeason === null ? " This deal is only in this tab until you advance or save the season." : "";
}

function seasonDateLabel() {
  return format({day:"numeric", month:"short", year:"numeric"}).format(atEnd&&activeTransferWindow()==="summer"?new Date(marketToday()+"T00:00:00Z"):simulationDate);
}

function restoreSeasonTransfers(save) {
  const {transfers} = save;
  budget = transfers.budget;
  budgetPlan = transfers.plan;
  snapshot.players = transfers.players;
  snapshot.clubs = transfers.clubs;
  Object.assign(careerRosters, transfers.rosters);
  const playersById = new Map(snapshot.players.map(player => [player.id, player]));
  for (const deal of transfers.outgoing) {
    outgoingDeals.push({...deal, player: playersById.get(deal.player.id)});
  }
  for (const [id, signing] of transfers.signings) negotiatedSignings.set(id, signing);
  signed = negotiatedSignings.size > 0;
}

document.querySelector("#save-season").addEventListener("click", () => storeSeason());
