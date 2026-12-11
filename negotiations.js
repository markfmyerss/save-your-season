const negotiatedSignings = new Map();
const negotiationTitle = document.querySelector("#negotiation-title");
const negotiationContext = document.querySelector("#negotiation-context");
const offerPreset = document.querySelector("#offer-preset");
const customFee = document.querySelector("#fee");
const counterButton = document.querySelector("#use-counter");
const negotiationLog = document.querySelector("#incoming-log");
const personalTerms = document.querySelector("#personal-terms");
const personalYears = document.querySelector("#personal-contract-years");
const personalWage = document.querySelector("#personal-weekly-wage");
const personalWageDemand = document.querySelector("#personal-wage-demand");
const personalPreview = document.querySelector("#personal-contract-preview");
let negotiation;
let negotiationRequest = 0;
let sellerCounter = 0;
const feeLabel = pounds => new Intl.NumberFormat("en-GB",{
  style:"currency",currency:careerCurrency,maximumFractionDigits:0,
}).format(careerMoney(pounds));

function signedMarketPlayer(player) {
  return negotiatedSignings.has(player.marketId);
}

function updateNegotiationControls() {
  const isCustom = offerPreset.value === "custom";
  document.querySelector("#custom-fee").hidden = !isCustom;
  customFee.disabled = !isCustom;
}

offerPreset.addEventListener("change", updateNegotiationControls);
counterButton.addEventListener("click", () => {
  if (!sellerCounter) return;
  offerPreset.value = "custom";
  customFee.value = (careerMoney(sellerCounter) / 1e6).toFixed(6);
  updateNegotiationControls();
  customFee.focus();
});

function calculatePlayerAge(birthDate, today) {
  if (!validContractDate(birthDate)) return null;
  const age = Number(today.slice(0,4)) - Number(birthDate.slice(0,4));
  return age - Number(today.slice(5) < birthDate.slice(5));
}

function negotiationDate(window) {
  // The summer phase follows the final match, so use July for contract urgency.
  return window === "summer" ? (seasonYear + 1) + "-07-01" : iso(simulationDate);
}

async function openNegotiation(id) {
  const request = ++negotiationRequest;
  negotiation = null;
  sellerCounter = 0;
  offer.hidden = true;
  personalTerms.hidden = true;
  counterButton.hidden = true;
  negotiationContext.textContent = "";
  outcome.textContent = "";
  const player = marketPlayers.find(entry => entry.marketId === id);
  negotiationTitle.textContent = player ? "Negotiate for " + player.name : "Negotiate a transfer";
  const window = activeTransferWindow();
  const availability = player && marketTransferAvailability(player);
  if (!availability || availability.reason) {
    outcome.textContent = availability?.reason || "This player is unavailable. Return to Transfers to choose another.";
    return;
  }

  outcome.textContent = "Preparing offer options…";
  if (!player.promoted && !player.transfermarktId) await loadMarketValues();
  if (request !== negotiationRequest || location.hash !== "#negotiate/" + id) return;
  if (availability.freeAgent) {
    negotiation = {player, window, sellerClub:availability.club};
    negotiationContext.textContent = "Free agent · No transfer fee";
    showPersonalTerms(0, availability);
    return;
  }
  const euroValue = playerMarketValueEur(player);
  const marketValue = transferOfferFee(euroValue ? euroValue * poundsPerEuro : estimateWeeklyWageGbp(player) * 52 * 3, 1);
  const today = negotiationDate(window);
  const facts = player.promoted || player.transfermarktId ? {birthDate:player.birthDate} : lookupPlayerMarketData(player, marketNegotiationFacts);
  const contract = playerContractEnd(availability.buyback?.careerContract ? {...player, careerContract:availability.buyback.careerContract} : player);
  const contractEnd = contractExpiryForOffers(contract);
  const daysRemaining = contractEnd && (!player.promoted || contractEnd >= today)
    ? (Date.parse(contractEnd) - Date.parse(today)) / 86400000 : null;
  const terms = sellerTerms({
    marketValue,daysRemaining,age:calculatePlayerAge(facts?.birthDate,today),
    playingShare:facts?.playingShare ?? null, rivalry:transferRivalry(managedClub,availability.club),
  });
  const fees = {
    market:marketValue,
    below:transferOfferFee(marketValue,0.775),
    above:transferOfferFee(marketValue,1.225),
  };
  negotiation = {player,window,terms,fees,sellerClub:availability.club};
  negotiationContext.textContent = availability.club + " · " + (euroValue ? (player.promoted ? "July 2026 market value" : "Market value") : "Estimated fee baseline")
    + " " + feeLabel(marketValue)
    + (contract ? " · Contract ends " + contractDateText(contract[0]) : " · Contract end unavailable")
    + (terms.rivalry!=="none"?" · "+(terms.rivalry==="major"?"Major rival":"Regional rival")+" · tougher negotiations":"");
  for (const [preset,label] of Object.entries({market:"Market value", below:"Below market (−22.5%)", above:"Above market (+22.5%)"})) {
    document.querySelector("#offer-" + preset).textContent = label + " · " + feeLabel(fees[preset]);
  }
  offerPreset.value = "market";
  customFee.value = "";
  outcome.textContent = "";
  updateNegotiationControls();
  offer.hidden = false;
}

offer.addEventListener("submit", event => {
  event.preventDefault();
  if (!negotiation || activeTransferWindow() !== negotiation.window) return;
  const {player,terms,fees,sellerClub} = negotiation;
  const availability = marketTransferAvailability(player);
  if (availability.reason || (sellerClub && sellerClub !== availability.club)) {
    outcome.textContent = availability.reason || "The player's club changed. Reopen negotiations to make a new offer.";
    return;
  }
  const amount = offerPreset.value === "custom"
    ? Math.round(fromCareerMoney(customFee.valueAsNumber) * 1e6) : fees[offerPreset.value];
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    outcome.textContent = "Enter a fee greater than zero.";
    return;
  }
  if (amount > Math.round(budget * 1e6)) {
    outcome.textContent = "That offer exceeds your remaining transfer budget.";
    return;
  }
  const previousCounter = sellerCounter;
  const response = respondToTransferOffer(amount, terms.minimum, sellerCounter, negotiation.bestOffer,terms.guarded);
  if(response.refused){
    negotiation.bestOffer=response.bestOffer;counterButton.hidden=true;
    outcome.textContent=availability.club+" rejected the bid without a counter. They are reluctant to sell a key player to a major rival; a substantially stronger offer may reopen talks.";
    return;
  }
  if (!response.accepted) {
    sellerCounter = response.counter;
    negotiation.bestOffer = response.bestOffer;
    counterButton.hidden = false;
    const decision = !previousCounter ? " countered at "
      : sellerCounter < previousCounter ? " lowered their counter to " : " held their counter at ";
    outcome.textContent = availability.club + decision + feeLabel(sellerCounter) + ". "
      + (!previousCounter ? (terms.reasons[0] ?? "They want a fee closer to the player’s market value.") + " " : "")
      + (sellerCounter > Math.round(budget * 1e6) ? "Their counter is above your budget. " : "")
      + "You can make another offer.";
    return;
  }

  showPersonalTerms(amount, availability);
});

function showPersonalTerms(amount, availability) {
  const {player} = negotiation;
  const profile = availability.buyback?.careerContract
    ? {...player, careerContract:availability.buyback.careerContract} : player;
  const wage = playerWeeklyWage(profile);
  negotiation.fee = amount;
  negotiation.minimumWage = wage.pounds;
  personalYears.value = "3";
  personalWage.value = String(Math.ceil(careerMoney(wage.pounds)));
  personalWageDemand.textContent = "Minimum gross weekly wage · " + weeklyWageText(wage.pounds)
    + (wage.source ? " · Capology estimate" : wage.agreed ? " · Previous terms" : " · Game estimate");
  offer.hidden = true;
  counterButton.hidden = true;
  personalTerms.hidden = false;
  outcome.textContent = amount ? "Transfer fee agreed at " + feeLabel(amount) + ". Agree personal terms to complete the signing."
    : "Agree personal terms to complete the free transfer.";
  showSigningExpiry();
  personalYears.focus();
}

function showSigningExpiry() {
  if (negotiation) personalPreview.textContent = "Contract ends · "
    + contractDateText(newSigningExpiry(negotiation.window, Number(personalYears.value)));
}

personalYears.addEventListener("change", showSigningExpiry);
personalTerms.addEventListener("submit", event => {
  event.preventDefault();
  if (!negotiation || personalTerms.hidden || negotiation.window !== activeTransferWindow()) return;
  const {player, fee:amount, minimumWage, sellerClub, window} = negotiation;
  const availability = marketTransferAvailability(player);
  if (availability.reason || availability.club !== sellerClub) {
    outcome.textContent = availability.reason || "The player’s club changed. Reopen negotiations.";
    return;
  }
  const years = Number(personalYears.value);
  const weeklyGbp = careerPounds(Number(personalWage.value));
  if (![1, 2, 3, 4, 5].includes(years) || !Number.isSafeInteger(weeklyGbp) || weeklyGbp < Math.round(minimumWage)) {
    outcome.textContent = "The player is asking for at least " + weeklyWageText(minimumWage) + " per week.";
    return;
  }
  if (amount > Math.round(budget * 1e6)) {
    outcome.textContent = "The agreed fee exceeds your remaining transfer budget.";
    return;
  }
  const careerContract = {expiry:newSigningExpiry(window, years), weeklyGbp};
  const {buyback, club:currentSeller} = availability;
  const seller = careerRosters[currentSeller]??transferMarketState.externalRosters[currentSeller];
  const needsDomesticRoster = Boolean(seller);
  const sellerIndex = needsDomesticRoster ? seller?.findIndex(entry =>
    buyback ? entry.id === buyback.id : player.transfermarktId ? entry.transfermarktId === player.transfermarktId || entry.name === player.name : entry.name === player.name) ?? -1 : -1;
  if (needsDomesticRoster && sellerIndex < 0) {
    outcome.textContent = "This player is no longer available from that club.";
    return;
  }

  const previousBudget = budget;
  const previouslySigned = signed;
  const signing = buyback ?? {
    id:"market-signing-" + player.marketId,name:player.name,position:player.position,
    currentClubId:managedClubId,impact:playerMarketValueEur(player) ? marketTalent(playerMarketValueEur(player)) : playerImpact(player, player.club),
    impactVersion:goalModelVersion,
    selectionProfile:cpuPlayerProfile(player, player.club), primaryPosition:primaryPosition(player), registration:{category:"pending",homegrown:null},
    ...(player.transfermarktId ? {transfermarktId:player.transfermarktId, valueEur:player.valueEur} : {}),
  };
  const sellerPlayer = sellerIndex >= 0 ? seller.splice(sellerIndex, 1)[0] : null;
  const previousClubId = buyback?.currentClubId;
  const previousContract = signing.careerContract;
  signing.careerContract = careerContract;
  const purchaseId = buyback ? "buyback:" + player.marketId + ":" + negotiatedSignings.size : player.marketId;
  signed = true;
  budget = (Math.round(budget * 1e6) - amount) / 1e6;
  if (buyback) buyback.currentClubId = managedClubId;
  else snapshot.players.push(signing);
  negotiatedSignings.set(purchaseId, {
    player, fee:amount, window:negotiation.window, year:seasonYear, date:iso(simulationDate),
    ...(buyback ? {sellerClub:currentSeller, buyback:true} : {}),
  });
  const rollbackLineup = reconcileSavedLineupForRosterChange();
  if (!autosaveCareerChange()) {
    rollbackLineup();
    negotiatedSignings.delete(purchaseId);
    if (buyback) {
      buyback.currentClubId = previousClubId;
      if (previousContract) buyback.careerContract = previousContract;
      else delete buyback.careerContract;
    } else snapshot.players.pop();
    if (sellerPlayer) seller.splice(sellerIndex, 0, sellerPlayer);
    budget = previousBudget;
    signed = previouslySigned;
    outcome.textContent = "The signing could not be saved. " + seasonSaveError.textContent;
    return;
  }
  renderIncomingLog();
  negotiation = null;
  outcome.textContent = player.name + " joins " + managedClub + (amount ? " for " + feeLabel(amount) : " on a free transfer")
    + " at " + weeklyWageText(weeklyGbp) + " per week." + unsavedCareerNote();
  personalTerms.hidden = true;
  counterButton.hidden = true;
  offer.hidden = true;
  renderBudgetSettings();
  renderMarket();
  renderShortlist();
  render();
  showDate();
});

function renderDealTotals() {
  const sales = outgoingDeals.reduce((total, deal) =>
    total + (deal.kind === "sale" ? Math.round(deal.fee * 1e6) : 0), 0);
  const purchases = [...negotiatedSignings.values()].reduce((total, deal) => total + deal.fee, 0);
  document.querySelector("#deal-total-sales").textContent = feeLabel(sales);
  document.querySelector("#deal-total-purchases").textContent = feeLabel(purchases);
  document.querySelector("#deal-net-spend").textContent = feeLabel(purchases - sales);
}

function renderIncomingLog() {
  negotiationLog.replaceChildren(...[...negotiatedSignings.values()].sort((a, b) => b.fee - a.fee).map(({player, fee, sellerClub}) => {
    const item = document.createElement("li");
    item.textContent = player.name + (fee ? " · Signed from " + (sellerClub ?? player.club) + " · " + feeLabel(fee)
      : " · Free transfer");
    return item;
  }));
  renderDealTotals();
}

function routeNegotiation() {
  const [page,id] = location.hash.slice(1).split("/");
  if (page === "negotiate") openNegotiation(id);
}

