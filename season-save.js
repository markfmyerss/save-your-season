const seasonSaveStatus = document.querySelector("#season-save-status");
const seasonSaveError = document.querySelector("#season-save-error");
const careerParams = new URLSearchParams(location.search);
const requestedClub = careerParams.get("club");
const requestedCareerId = careerParams.get("save");
const careerId = validCareerId(requestedCareerId) ? requestedCareerId : legacyCareerId;
const canStartCareer = validCareerId(requestedCareerId) && careerId !== legacyCareerId && careerClubs.includes(requestedClub);
const seasonSaveKey = careerStorageKey(careerId);
let lastStoredSeason = careerInitialRecord?.raw??null;
let lastStoredRevision = careerInitialRecord?.revision??null;
let careerWriteInFlight=null;
let blockedSeasonSave = false;
let careerSaveFailed=false;
let careerRecoveryRaw=null;
let careerRecoveryShortlist=[];
let careerFailedRollover=null;
function showSeasonSaveError(message) {
  seasonSaveError.textContent = message;
  seasonSaveError.hidden = false;
  document.querySelector("#career-save-alert").hidden=false;
  document.querySelector("#career-retry-save").hidden=blockedSeasonSave||Boolean(careerFailedRollover&&!careerRecoveryRaw);
}

const restoredSeason = lastStoredSeason===null?null:(careerInitialRecord?.decodedSave??parseSeasonSave(lastStoredSeason));
const managedClub = restoredSeason ? (restoredSeason.managedClub ?? originalManagedClub)
  : canStartCareer ? requestedClub : null;
// URL setup choices are read only for a new, explicitly configured career.
function readInitialCareerSettings(params){
 const choice=(key,allowed,fallback)=>allowed.includes(params.get(key))?params.get(key):fallback;
 const amount=key=>params.has(key)&&params.get(key).trim()!==""?Number(params.get(key)):NaN;
 const january=amount("january"),summer=amount("summer");
 const custom=params.get("budget")==="custom"&&[january,summer].every(n=>Number.isFinite(n)&&n>=0&&Number.isSafeInteger(Math.round(n*1e6)));
 return {budget:custom?{january,summer}:null,currency:choice("currency",Object.keys(careerCurrencySymbols),null),fitness:choice("fitness",["balanced","realistic","off"],"balanced"),availability:choice("availability",["balanced","realistic","off"],"balanced"),management:choice("management",["advisory","active","off"],"advisory"),transfers:choice("transfers",["realistic","manual"],"realistic"),offerPause:params.get("offerPause")!=="0",scope:choice("scope",["next","continuous"],"next"),speed:choice("speed",["live","fast"],"live")};
}
const initialCareerSettings=!restoredSeason&&canStartCareer&&careerParams.get("setup")==="1"?readInitialCareerSettings(careerParams):null;
const managedClubId = managedClub === originalManagedClub ? "manchester-united" : "managed:" + managedClub;

function storeSeason(rollover = {}, transitionWriter = false) {
  // Once the transition owns the write boundary, background scouting loads
  // and other old-season callbacks cannot overwrite its committed successor.
  if(blockedSeasonSave||careerWriteInFlight||(!transitionWriter&&typeof preparingSeasonRollover!=="undefined"&&preparingSeasonRollover))return Promise.resolve(false);
  const operation=careerFailedRollover?retryRolloverCommit():performSeasonSave(rollover);
  careerWriteInFlight=operation;
  operation.finally(()=>{if(careerWriteInFlight===operation)careerWriteInFlight=null;});
  return operation;
}
async function retryRolloverCommit(){
  if(!careerRecoveryRaw)return false;
  try{
    const record=await commitCareerRecord(careerId,lastStoredRevision,careerRecoveryRaw,careerRecoveryShortlist,careerFailedRollover);
    lastStoredRevision=record.revision;lastStoredSeason=record.raw;careerSaveFailed=false;careerFailedRollover=null;
    careerRecoveryRaw=null;pendingMatchSave=false;
    location.hash="#calendar";location.reload();return true;
  }catch(error){
    if(error.name==="CareerConflictError")blockedSeasonSave=true;
    showSeasonSaveError(blockedSeasonSave?error.message:"Could not commit the next season. Your previous save remains intact. Retry or export the prepared next-season backup.");
    return false;
  }
}
async function performSeasonSave(rollover){
  let save,newsSaved;
  seasonSaveStatus.textContent="Saving career…";
  careerRecoveryRaw=null;careerRecoveryShortlist=[];
  try {
    boardUpdate();
    newsSaved=newsSaveState();
    save = JSON.stringify(packCareerSaveSections({
      version: careerSaveVersionFor(rollover.world??careerWorld),
      managedClub,
      ...(careerDisplayCurrency?{displayCurrency:careerDisplayCurrency}:{}),
      world:worldSaveState(rollover.world??careerWorld),
      savedAt:Date.now(),
      archive:packCareerArchiveYears(rollover.archive ?? previousSeasonArchive),
      opening: rollover.opening ?? seasonOpening,
      clock: rollover.clock ?? {
        date: iso(simulationDate), atEnd,
        otherMatches, nextUnitedFixture: nextManagedFixture?.date,
        active,
      },
      league: compactCareerLeague(rollover.league ?? {standings: [...standings], results: [...results], reports: [...reports]}),
      transfers: {
        budget: rollover.budget ?? budget, plan: rollover.plan ?? budgetPlan, players: rollover.players ?? snapshot.players, clubs: rollover.clubs ?? snapshot.clubs, rosters: rollover.rosters ?? careerRosters,
        outgoing: outgoingDeals, signings: [...negotiatedSignings], market:rollover.market??transferMarketState, valuations:careerValuationState,
      },
      teamSheet: savedTeamSheet,
      tacticalPresets:normalizeTacticalPresets(tacticalPresets),
      fitness: rollover.opening ? compactFitnessState(fixtureDayNumber(rollover.opening.startDate)) : careerFitnessState,
      development: developmentSaveState(rollover.opening?.year),
      availability: availabilitySaveState(rollover.opening?.year),
      tactics:careerTactics,
      simulationScope,matchSpeed:matchSpeed.value,
      generations:generationState,
      clubManagement:clubManagementSaveState(newsSaved),
    }));
    // A rollover is rare and irreversible after navigation: validate its full
    // serialized form before replacing the current season.
    if(rollover.opening)parseSeasonSave(save);
    const signedKeys=new Set([...negotiatedSignings.values()].filter(({player})=>currentMarketClub(player)===managedClub).map(({player})=>marketKey(player)));
    const list=[...shortlist].filter(key=>!signedKeys.has(key));
    careerRecoveryRaw=save;careerRecoveryShortlist=list;
    const record=await commitCareerRecord(careerId,lastStoredRevision,save,list,{club:managedClub,date:rollover.clock?.date??iso(simulationDate),complete:rollover.clock?.atEnd??atEnd,savedAt:Date.now()});
    lastStoredRevision=record.revision;
    lastStoredSeason=save;
    careerRecoveryRaw=null;careerSaveFailed=false;
    document.querySelector("#career-recovery-export").hidden=true;
    try{if(typeof clearOpeningRatingDraft==="function")clearOpeningRatingDraft();}catch{}
  } catch(error) {
    careerSaveFailed=true;
    if(rollover.opening)careerFailedRollover={club:managedClub,date:rollover.clock.date,complete:rollover.clock.atEnd,savedAt:Date.now()};
    if(error.name==="CareerConflictError")blockedSeasonSave=true;
    // Stop advancing without recursively trying to save the failed mutation.
    clearTimeout(timer);running=false;simulationRunPurpose=null;
    try{tlBroadcastRunState();renderSimulationControls();}catch{}
    seasonSaveStatus.textContent="Progress not saved";
    showSeasonSaveError(blockedSeasonSave?error.message:"The career could not be saved. Your last committed save is unchanged. Retry Save or export a recovery backup before leaving.");
    document.querySelector("#career-recovery-export").hidden=!careerRecoveryRaw;
    return false;
  }
  clubManagementState.news=newsSaved;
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
  const status = "Saved through " + (rollover.clock?.date??seasonDateLabel());
  if (seasonSaveStatus.textContent !== status) seasonSaveStatus.textContent = status;
  seasonSaveError.hidden = true;
  document.querySelector("#career-save-alert").hidden=true;
  return true;
}

async function autosaveCareerChange() {
  // Explicit career mutations are durable even before the first simulation tick.
  return await storeSeason();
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
  for(const club of Object.keys(careerRosters))delete careerRosters[club];
  Object.assign(careerRosters, transfers.rosters);
  const playersById = new Map(snapshot.players.map(player => [player.id, player]));
  for (const deal of transfers.outgoing) {
    outgoingDeals.push({...deal, player: playersById.get(deal.player.id)});
  }
  for (const [id, signing] of transfers.signings) negotiatedSignings.set(id, signing);
  signed = negotiatedSignings.size > 0;
}

async function retryCareerSave(){
  const prepared=Boolean(careerFailedRollover);
  if(await storeSeason()){
    pendingMatchSave=false;
    if(!prepared){renderSimulationControls();updateTransfers();scheduleAutomaticRollover();}
  }
}
document.querySelector("#save-season").addEventListener("click",retryCareerSave);
document.querySelector("#career-retry-save").addEventListener("click",retryCareerSave);
document.querySelector("#career-recovery-export").addEventListener("click",()=>{
  if(careerRecoveryRaw)downloadCareerPayload(careerRecoveryRaw,careerRecoveryShortlist,"save-your-season-recovery-"+careerId+".json");
});
// Mutations are serialized during a pending write. UI events cannot start a
// second change while the first transaction is settling. Pause remains usable.
for(const type of ["click","submit","change","keydown"])document.addEventListener(type,event=>{
  if(!careerWriteInFlight&&!preparingSeasonRollover){
    if(!careerSaveFailed)return;
    const target=event.target;
    if(event.type==="click"&&(target.closest?.("#career-save-alert, #save-season")||target.closest?.("a[href]")&&!target.closest("a[href]").getAttribute("href")?.startsWith("#")))return;
    if(event.type==="keydown"&&(["Tab","Escape"].includes(event.key)||target.closest?.("#career-save-alert, #save-season")))return;
    event.preventDefault();event.stopImmediatePropagation();return;
  }
  if(event.type==="click"&&(event.target===advance||advance.contains(event.target))&&running){event.preventDefault();event.stopImmediatePropagation();pause();return;}
  event.preventDefault();event.stopImmediatePropagation();
},true);
window.addEventListener("beforeunload",event=>{
  if(careerWriteInFlight||careerSaveFailed||pendingMatchSave){event.preventDefault();event.returnValue="";}
});

