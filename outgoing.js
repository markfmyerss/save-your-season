const outgoingDeals = [];
const outgoingForm = document.querySelector("#outgoing-form");
const outgoingLeague = document.querySelector("#outgoing-league");
const outgoingDestination = document.querySelector("#outgoing-destination");
const outgoingConfirm = document.querySelector("#outgoing-confirm");
let outgoingSelection;
let outgoingRequest = 0;
let lastOutgoingWindow;

function activeTransferWindow() {
  if (atEnd) return careerComplete() ? null : "summer";
  const today = iso(simulationDate);
  if(seasonOpening.inheritedSummerWindow&&!seasonOpening.inheritedSummerClosed&&today<=summerMarketEnd(seasonYear-1))return "summer";
  return today >= januaryOpening && today <= januaryClosing ? "january" : null;
}

function managedPlayers() {
  return snapshot.players.filter(player => player.currentClubId === managedClubId);
}

function signedDealForCareerPlayer(player) {
  if(!player?.id)return null;
  return [...negotiatedSignings.values()].findLast(deal=>{
    if(deal.signedPlayerId)return deal.signedPlayerId===player.id;
    return player.id==="market-signing-"+deal.player.marketId
      || deal.player.careerPlayerId===player.id
      || valuationKey(deal.player.name)===valuationKey(player.name);
  })??null;
}
function signedInCurrentWindow(player) {
  const window=activeTransferWindow(),deal=window&&signedDealForCareerPlayer(player);
  return Boolean(deal&&(deal.year??2026)===marketWindowYear()&&deal.window===window);
}
// The same-window rule protects permanent ownership, not development loans.
function canDepart(player,kind="sale") {
  return player?.currentClubId === managedClubId && (kind==="loan"||!signedInCurrentWindow(player)) && !realWorldLoanInfo(player,managedClub) && !activeIncomingLoanForPlayer(player) && managedPlayers().length > 11
    && (player.position !== "GK" || managedPlayers().filter(entry => entry.position === "GK").length > 1);
}
function departureRestriction(player){
  if(realWorldLoanInfo(player,managedClub)||activeIncomingLoanForPlayer(player))return "Borrowed player · cannot sell or loan out";
  if(!canDepart(player,"loan"))return "Needed for full XI or goalkeeper cover";
  return signedInCurrentWindow(player)?"Joined this window · loan only until next window":"";
}

function updateOutgoingWindow(window) {
  if (lastOutgoingWindow === window) return;
  lastOutgoingWindow = window;
  render();
}

function squadView(id) {
  return id === "financial" || id === "stats" || id === "clubs" || id === "academy" ? id : "roster";
}

function showSquadView(view) {
  for (const name of ["roster", "financial", "stats", "clubs", "academy"]) {
    document.querySelector("#squad-" + name).hidden = view !== name;
  }
  document.querySelector("#squad-fitness-sort-label").hidden=view!=="roster"||!fitnessEnabled();
  for (const link of document.querySelectorAll(".squad-tabs a")) {
    if (link.hash === (view === "roster" ? "#squad" : "#squad/" + view)) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  document.querySelector("#squad-player-count").textContent = managedPlayers().length + " players";
}

function squadPlayerLink(player, view) {
  const name = document.createElement("a");
  name.className = "squad-profile-link";
  name.href = "#squad-player/" + encodeURIComponent(player.id) + (view === "roster" ? "" : "/" + view);
  name.textContent = player.name;
  return name;
}

function sortedSquad() {
  return managedPlayers().sort((a, b) => a.name.localeCompare(b.name, "en-GB"));
}

function renderSquad() {
  const roster = sortedSquad();
  const control=document.querySelector("#squad-fitness-sort");
  control.closest("label").hidden=!fitnessEnabled();
  if(fitnessEnabled()&&control.value!=="name"){
    const day=fitnessDay(),direction=control.value==="low"?1:-1;
    roster.sort((a,b)=>direction*(careerFitnessValue(a,managedClub,day)-careerFitnessValue(b,managedClub,day)));
  }
  const groups = {GK:"Goalkeepers", DEF:"Defenders", MID:"Midfielders", FWD:"Forwards", other:"Other players"};
  const sections = [];
  for (const [group, title] of Object.entries(groups)) {
    const players = roster.filter(player => (Object.hasOwn(groups, player.position) ? player.position : "other") === group);
    if (!players.length) continue;
    const section = document.createElement("section");
    section.className = "squad-group";
    section.dataset.position = group;
    const heading = document.createElement("h3");
    heading.textContent = title;
    const list = document.createElement("ul");
    list.className = "squad-group-list";
    list.append(...players.map(squadRosterRow));
    section.append(heading, list);
    sections.push(section);
  }
  document.querySelector("#squad-roster").replaceChildren(...sections);
}

function squadRosterRow(player) {
  const row = document.createElement("li");
  row.className = "squad-move";
  const identity = document.createElement("div");
  identity.append(squadPlayerLink(player, "roster"));
  const profile = squadProfilePlayer(encodeURIComponent(player.id));
  const role = profile && specificPositions[primaryPosition(profile)]?.[0];
  if (role) {
    const position = document.createElement("p");
    position.className = "source";
    position.textContent = role;
    identity.append(position);
  }
  row.append(identity);
  const metrics=document.createElement("div");metrics.className="player-metrics";
  metrics.append(playerAbilityBadge(player,managedClub));
  if(fitnessEnabled())metrics.append(fitnessBadge(careerFitnessValue(player,managedClub)));
  const availability=availabilityBadge(player,managedClub);if(availability)metrics.append(availability);
  row.append(metrics);
  return row;
}

function squadMoveActions(player) {
  const actions = document.createElement("div");
  actions.className = "squad-move-actions";
  const canSell=canDepart(player,"sale"),canLoan=canDepart(player,"loan");
  if (canSell||canLoan) {
    const actionsList=realisticTransfers()?[["offers","Manage offers"]]:[...(canSell?[["sale","Sell"]]:[]),...(canLoan?[["loan","Loan out"]]:[])];
    for (const [kind, label] of actionsList) {
      const link = document.createElement("a");
      link.className = "button";
      link.href = kind==="offers"?"#offers/"+encodeURIComponent(player.id):"#outgoing/" + kind + "/" + encodeURIComponent(player.id);
      link.textContent = label;
      link.setAttribute("aria-label", label + " " + player.name);
      actions.append(link);
    }
  }
  const restriction=departureRestriction(player);
  if(restriction){const note=document.createElement("small");note.className="source";note.textContent=restriction;actions.append(note);}
  return actions;
}

function bindSquadSort(selector, state, redraw) {
  const buttons = document.querySelectorAll(selector + " [data-squad-sort]");
  function updateHeadings() {
    for (const button of buttons) {
      const column = button.dataset.squadSort;
      const heading = button.closest("th");
      if (column === state.column) heading.setAttribute("aria-sort", state.direction === -1 ? "descending" : "ascending");
      else heading.removeAttribute("aria-sort");
    }
  }
  updateHeadings();
  for (const button of buttons) {
    button.addEventListener("click", () => {
      const column = button.dataset.squadSort;
      state.direction = column === state.column ? -state.direction : -1;
      state.column = column;
      updateHeadings();
      redraw();
    });
  }
}

function compareSquadValues(a, b, state) {
  const name = () => a.player.name.localeCompare(b.player.name, "en-GB");
  if (!state.column) return name();
  const first = a[state.column];
  const second = b[state.column];
  if (first == null || second == null) return (first == null ? 1 : 0) - (second == null ? 1 : 0) || name();
  return state.direction * (first - second) || name();
}

const financialSquadSort = {column:null, direction:-1};
bindSquadSort("#squad-financial", financialSquadSort, renderSquadFinancial);

function renderSquadFinancial() {
  document.querySelector("#squad-financial-note").hidden = !activeTransferWindow();
  const financials = managedPlayers().map(player => {
    const profile = squadProfilePlayer(encodeURIComponent(player.id));
    const waiting = !profile.promoted && !profile.transfermarktId
      && (marketValueState === "idle" || marketValueState === "loading");
    const contract = playerContractEnd(profile);
    const weekly = playerWeeklyWage(profile, waiting);
    return {
      player, profile, waiting, contract,
      value:playerMarketValueEur(profile) || null,
      wage:incomingLoanWage(player,weekly.pounds), wageSource:weekly.source, wageAgreed:weekly.agreed,
      expiry:contract ? Date.parse(contractExpiryForOffers(contract)) : null,
    };
  }).sort((a, b) => compareSquadValues(a, b, financialSquadSort));
  const loanCommitment=outgoingLoanPayroll();
  const payroll = financials.reduce((sum, player) => sum + (player.wage ?? 0), loanCommitment);
  document.querySelector("#squad-payroll").textContent = financials.some(player => player.wage === null)
    ? "Loading weekly squad wages…" : "Squad wages · " + weeklyWageText(payroll) + " per week"+(loanCommitment?" · Includes "+weeklyWageText(loanCommitment)+" retained loan wages":"");
  const expiryNote = document.querySelector("#squad-expiries");
  const expiring = seasonYear < finalSeasonYear && atEnd ? expiringManagedPlayers(nextSeasonKickoff) : [];
  expiryNote.hidden = !expiring.length;
  if (expiring.length) expiryNote.textContent = "Contracts ending before next season · " + expiring.map(player => player.name).join(", ");
  const rows = financials.map(({player, profile, waiting, contract, wage, wageSource, wageAgreed}) => {
    const row = document.createElement("tr");
    const name = document.createElement("th");
    name.scope = "row";
    name.append(squadPlayerLink(player, "financial"));
    row.append(name);
    setCells(row, [
      marketValueText(profile),
      wage === null ? "Loading…" : weeklyWageText(wage),
      waiting && contract?.[1]!=="career" ? "Loading…" : contract ? contractDateText(contract[0]) : "Unavailable",
    ]);
    if (wage !== null) {
      const label = document.createElement("small");
      label.className = "source squad-wage-source";
      label.textContent = activeIncomingLoanForPlayer(player) ? "Loan wage contribution" : wageAgreed ? "Agreed in this save" : wageSource ? "Capology" : "Game estimate";
      row.cells[2].append(label);
    }
    return row;
  });
  document.querySelector("#squad-financial-rows").replaceChildren(...rows);
}

function saleFeeInMillions(player) {
  const record = {...player,club:managedClub};
  const euroValue = playerMarketValueEur(record);
  const pounds = euroValue ? euroValue * poundsPerEuro : estimateWeeklyWageGbp(record) * 52 * 3;
  const rounding = pounds >= 1e6 ? 1e6 : 1e3;
  return Math.round(pounds / rounding) * rounding / 1e6;
}

async function renderOutgoing(kind, id) {
  if(realisticTransfers()){location.hash="#offers/"+encodeURIComponent(id??"");return;}
  const request = ++outgoingRequest;
  const player = snapshot.players.find(entry => entry.id === id);
  const window = activeTransferWindow();
  outgoingSelection = null;
  outgoingForm.hidden = true;
  const title = document.querySelector("#outgoing-title");
  const status = document.querySelector("#outgoing-status");
  title.textContent = player ? (kind === "sale" ? "Sell " : "Loan out ") + player.name : "Outgoing transfer";
  if (!window || !["sale","loan"].includes(kind) || !canDepart(player,kind)) {
    status.textContent = !window ? "The transfer window is closed."
      : kind==="sale"&&signedInCurrentWindow(player) ? "This player joined this window and cannot be sold until the next transfer window."
      : "This player is unavailable for a move, or the squad would be left without a full XI or goalkeeper.";
    return;
  }

  if (kind === "sale") {
    status.textContent = "Checking the guaranteed sale fee…";
    await loadMarketValues();
    if (request !== outgoingRequest || location.hash.split("/")[0] !== "#outgoing") return;
  }

  const fee = kind === "sale" ? saleFeeInMillions(player) : 0;
  outgoingSelection = {player, kind, window, fee};
  outgoingLeague.value = careerLeagueName;
  updateOutgoingDestinations();
  outgoingConfirm.textContent = kind === "sale" ? "Confirm sale" : "Confirm loan";
  status.textContent = kind === "sale"
    ? (fee >= 1 ? budgetLabel(fee) : careerCurrencySymbol + Math.round(careerMoney(fee) * 1000) + "k") + " will be credited to your transfer budget immediately."
    : "The player will join the selected club on loan. Your transfer budget stays the same.";
  outgoingForm.hidden = false;
}

function renderOutgoingLog() { renderManagedDealSummaries(); }

outgoingForm.addEventListener("submit", event => {
  event.preventDefault();
  if (!outgoingSelection||realisticTransfers()) return;
  completeOutgoingTransfer({...outgoingSelection,club:outgoingDestination.value});
});
async function completeOutgoingTransfer({player,kind,window,fee,club,wageShare=null,loanTerms=null,offerId=null}) {
  if(realisticTransfers()&&!offerId)return false;
  if(!expansionRouteAllowed(player,managedClub,club,kind)||!receivingWindowOpen(club))return false;
  const premierClub = Object.hasOwn(leagueRosters, club) || Object.hasOwn(careerRosters, club);
  const overseasClub = europeanClubs.has(club)||marketArchiveClubs.has(marketCanonicalClub(club))||Boolean(europeanClubData[club])||p2OutgoingClubs().includes(marketCanonicalClub(club));
  if ((!premierClub && !overseasClub && !careerWorldMembership.has(marketCanonicalClub(club))) || club === managedClub
    || !["sale","loan"].includes(kind) || window !== activeTransferWindow() || !canDepart(player,kind)) return false;
  const clubId = "outgoing:" + club;
  const roster = careerRosters[club]??marketExternalRoster(club,true);
  const arrival = {id:player.id,name:player.name,position:player.position,
    impact:playerImpact(player, managedClub),marketImpact:marketBasedImpact(player,managedClub),valueEur:careerValuationEur(player,managedClub)??undefined,impactVersion:goalModelVersion,selectionProfile:cpuPlayerProfile(player, managedClub),
    primaryPosition:primaryPosition(player, managedClub),fitnessIdentityKey:fitnessIdentity(player,managedClub),
    ...p2TransferProvenance(player),
    ...(player.fictional?{fictional:true,birthDate:player.birthDate,nationality:player.nationality,academyClub:player.academyClub,academyYear:player.academyYear,academyAbility:player.academyAbility,academyPotential:player.academyPotential,careerContract:player.careerContract,originalClub:player.originalClub}:{} )};
  if(kind==="sale"){
    const profile=squadProfilePlayer(encodeURIComponent(player.id));
    arrival.originalClub=player.originalClub??player.valuationSourceClub??profile?.club??managedClub;
    arrival.transfermarktId=player.transfermarktId??profile?.transfermarktId;
    arrival.birthDate=player.birthDate??profile?.birthDate;
    arrival.careerContract=cpuNewContract(player,managedClub,club,marketToday(),profile?playerWeeklyWage(profile).pounds:null);
  }
  const newClub = !snapshot.clubs.some(entry => entry.id === clubId);
  const previousBudget = budget;
  const previousClubId = player.currentClubId;
  const status = document.querySelector("#outgoing-status");
  if (newClub) snapshot.clubs.push({id:clubId,name:club});
  roster?.push(arrival);
  player.currentClubId = clubId;
  outgoingDeals.push({player,kind,window,fee,club,year:marketWindowYear(),date:marketToday(),sequence:nextTransferDealSequence(),...(wageShare!=null?{wageShare}:{}),...(offerId?{offerId}:{}),...(loanTerms?{loanTerms:structuredClone(loanTerms)}:{})});
  if (kind === "sale") budget = Math.round((budget + fee) * 1e6) / 1e6;
  const previousRequirements=structuredClone(replacementLedger());
  if(kind==="sale"||kind==="loan")refreshReplacementClub(club);
  const rollbackLineup = reconcileSavedLineupForRosterChange();
  if (!await (offerId?storeSeason():autosaveCareerChange())) {
    rollbackLineup();transferMarketState.replacementNeeds=previousRequirements;
    budget = previousBudget;
    player.currentClubId = previousClubId;
    outgoingDeals.pop();
    roster?.pop();
    if (newClub) snapshot.clubs.pop();
    status.textContent = "The move could not be saved. " + seasonSaveError.textContent;
    return false;
  }
  outgoingSelection = null;
  outgoingForm.hidden = true;
  const confirmation = kind === "sale"
    ? "Sale complete. " + budgetLabel(fee) + " added. Remaining budget: " + budgetLabel(budget) + "."
    : "Loan complete. Remaining budget: " + budgetLabel(budget) + ".";
  status.textContent = confirmation + unsavedCareerNote();
  registerDepartedMarketPlayers();
  renderOutgoingLog();
  if(scoutingReady){renderMarket();renderShortlist();}
  renderBudgetSettings();
  render();
  showDate();
  return true;
}

function returnJanuaryLoans() {
  returnWindowLoans("january",seasonYear);
}

function returnWindowLoans(window,year=seasonYear) {
  let returned = false;
  for (const deal of outgoingDeals) {
    if (deal.kind !== "loan" || deal.window !== window || (deal.year??2026)!==year || deal.returned || deal.converted) continue;
    if(settleOutgoingLoanOption(deal))continue;
    const roster = careerRosters[deal.club]??marketExternalRoster(deal.club);
    const index = roster?.findIndex(player => player.id === deal.player.id) ?? -1;
    if (index >= 0){recordForcedReplacementDepartures(deal.club,[roster[index]],"Loan expiry");roster.splice(index,1);}
    deal.player.currentClubId = managedClubId;
    deal.returned = true;
    deal.returnDate=(seasonYear+1)+"-07-01";deal.returnWindow=seasonYear+":summer";deal.returnSequence=nextTransferDealSequence();
    returned = true;
  }
  if (returned) reconcileSavedLineupForRosterChange();
  render();
  renderOutgoingLog();
  renderMarket();
}

// Include the pinned, audited additional market clubs as well as existing
// evidence-backed external European destinations. Anonymous domestic cup cover
// is not an outgoing market destination.
function p2OutgoingClubs(){
  return p2ExternalEnabled?[...new Set([...careerMarketLeagueCatalog.clubs().filter(expansionClubCanReceive),...[...p2ExternalClubIndex].filter(([,rows])=>rows.some(row=>row.kind==="european")).map(([club])=>club)])]:[];
}

function updateOutgoingDestinations() {
  const clubs=[...new Set([...Object.keys(leagueRosters),...Object.keys(careerRosters),...europeanClubs.keys(),...historicalPromotionClubs,...p2OutgoingClubs()].map(marketCanonicalClub))].filter(club=>club!==managedClub&&expansionClubCanReceive(club)&&marketClubLeague(club)===outgoingLeague.value);
  clubs.sort((a, b) => a.localeCompare(b, "en-GB"));
  const open=clubs.filter(club=>receivingWindowOpen(club));
  outgoingDestination.replaceChildren(selectOption("", clubs.length&&!open.length ? "Window closed for these clubs" : "Select a club"), ...open.map(club => selectOption(club)));
  outgoingDestination.value = "";
}

function initializeOutgoingDestinations() {
  const leagues = [...new Set([...domesticLeagues, ...europeanClubs.values(),...p2OutgoingClubs().map(marketClubLeague)].map(entry => entry.league ?? entry))];
  outgoingLeague.replaceChildren(...leagues.map(league => selectOption(league)));
  outgoingLeague.value = careerLeagueName;
}

outgoingLeague.addEventListener("change", updateOutgoingDestinations);

