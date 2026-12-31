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
  style:"currency",currency:careerCurrency, currencyDisplay:"narrowSymbol",maximumFractionDigits:0,
}).format(careerMoney(pounds));

function marketSigningForIdentity(player){
  const direct=negotiatedSignings.get(player.marketId);
  if(direct)return direct;
  // Legacy alternate source records can share a person but not marketId.
  // Don't match unrelated players with the same name across source clubs.
  if(!player.cpuOrigin&&!player.realLoanReturned&&!/[ıİ]/.test(player.name??"")&&(!player.transfermarktId||player.marketId==="tm-"+player.transfermarktId))return null;
  const id=transfermarktIdentity(player),source=marketCanonicalClub(player.originalClub??player.club);
  return [...negotiatedSignings.values()].findLast(deal=>{
    const original=deal.player;
    if(!original||!sameLoanPlayer(player,original))return false;
    const otherId=transfermarktIdentity(original);
    return (id&&otherId&&id===otherId)||marketCanonicalClub(original.originalClub??original.club)===source;
  })??null;
}
function signedMarketPlayer(player) {
  return Boolean(marketSigningForIdentity(player));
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
  return window === "summer" ? marketToday() : iso(simulationDate);
}

async function openNegotiation(id) {
  const request = ++negotiationRequest;
  negotiation = null;
  sellerCounter = 0;
  offer.hidden = true;
  personalTerms.hidden = true;
  counterButton.hidden = true;
  negotiationContext.textContent = "";
  renderNegotiationCompetition(null,null);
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
  renderNegotiationCompetition(player,availability.club);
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
  const competition=cpuBidFloor(player,availability.club);renderNegotiationCompetition(player,availability.club);
  if(amount<competition){sellerCounter=Math.max(sellerCounter,competition);negotiation.bestOffer=Math.max(negotiation.bestOffer??0,amount);counterButton.hidden=false;outcome.textContent=availability.club+" has a competing offer of "+feeLabel(competition)+". Match or improve it to keep negotiating.";return;}
  const replacement=managedReplacementAssessment(player,availability.club,true,{fee:amount,marketValue:fees.market});
  if(!replacement.allowed&&!replacement.requiredFee){counterButton.hidden=true;outcome.textContent=replacementRefusalMessage(availability.club,replacement);return;}
  const minimum=Math.max(terms.minimum,replacement.requiredFee??0);
  if(sellerCounter&&replacement.requiredFee)sellerCounter=Math.max(sellerCounter,minimum);
  const previousCounter = sellerCounter;
  const response = respondToTransferOffer(amount, minimum, sellerCounter, negotiation.bestOffer,terms.guarded);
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
      + (!previousCounter ? (replacement.requiredFee?"The fee must give the club room to recruit a credible replacement.":(terms.reasons[0] ?? "They want a fee closer to the player’s market value.")) + " " : "")
      + (sellerCounter > Math.round(budget * 1e6) ? "Their counter is above your budget. " : "")
      + "You can make another offer.";
    return;
  }

  // Rounding/previous counters must never bypass the new replacement floor.
  if(!replacement.allowed){sellerCounter=Math.max(minimum,sellerCounter);counterButton.hidden=false;outcome.textContent=availability.club+" requires "+feeLabel(sellerCounter)+" to finance a replacement.";return;}
  showPersonalTerms(amount, availability,replacement);
});

function showPersonalTerms(amount, availability,replacement=null) {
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
  outcome.textContent = amount ? "Transfer fee agreed at " + feeLabel(amount) + ". "+(replacement?.fundedSale?"The selling club plans to reinvest in a replacement. ":"")+"Agree personal terms to complete the signing."
    : "Agree personal terms to complete the free transfer.";
  showSigningExpiry();renderPersonalPreference();
  personalYears.focus();
}

function showSigningExpiry() {
  if (negotiation) personalPreview.textContent = "Contract ends · "
    + contractDateText(newSigningExpiry(negotiation.window, Number(personalYears.value)));
}

personalYears.addEventListener("change",()=>{showSigningExpiry();renderPersonalPreference();});
personalWage.addEventListener("input",()=>renderPersonalPreference());
personalTerms.addEventListener("submit", async event => {
  event.preventDefault();
  if (!negotiation || personalTerms.hidden || negotiation.window !== activeTransferWindow()) return;
  const {player, fee:amount, minimumWage, sellerClub, window} = negotiation;
  const availability = marketTransferAvailability(player);
  if (availability.reason || availability.club !== sellerClub) {
    outcome.textContent = availability.reason || "The player’s club changed. Reopen negotiations.";
    return;
  }
  const competition=cpuBidFloor(player,availability.club);renderNegotiationCompetition(player,availability.club);
  if(!availability.freeAgent&&amount<competition){sellerCounter=Math.max(sellerCounter,competition);personalTerms.hidden=true;offer.hidden=false;counterButton.hidden=false;outcome.textContent="A competing club offered "+feeLabel(competition)+". Revise your transfer offer before agreeing personal terms.";return;}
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
  if(realisticTransfers()){const decision=managedIncomingPreference(player,availability.club,weeklyGbp,years);renderPersonalPreference();if(!decision.willing){outcome.textContent=player.name+" is not willing to agree to this move. "+decision.reason+". You can revise the personal terms or pursue another player.";return;}}
  const replacement=managedReplacementAssessment(player,availability.club,true,{fee:amount,marketValue:negotiation.fees?.market});
  if(!replacement.allowed){
    personalTerms.hidden=true;offer.hidden=false;counterButton.hidden=!replacement.requiredFee;
    if(replacement.requiredFee){sellerCounter=Math.max(replacement.requiredFee,negotiation.terms?.minimum??0);outcome.textContent=availability.club+" now requires "+feeLabel(sellerCounter)+" to fund a replacement.";}
    else outcome.textContent=replacementRefusalMessage(availability.club,replacement);
    return;
  }
  const careerContract = {expiry:newSigningExpiry(window, years), weeklyGbp};
  const {buyback, club:currentSeller} = availability;
  const seller = careerRosters[currentSeller]??marketExternalRoster(currentSeller,true);
  const needsDomesticRoster = Boolean(careerRosters[currentSeller]) || Boolean(seller?.length>=11);
  const sellerIndex=marketRosterPlayerIndex(seller,player,buyback);
  if (needsDomesticRoster && sellerIndex < 0) {
    personalTerms.hidden=true;offer.hidden=true;counterButton.hidden=true;
    outcome.textContent = "The player’s current roster record could not be confirmed at "+currentSeller+". No transfer fee has been charged.";
    return;
  }

  const previousBudget = budget;
  const previouslySigned = signed;
  const valuationEur=playerMarketValueEur(player)??careerValuationEur(player,currentSeller);
  const signing = buyback ?? {
    id:"market-signing-" + player.marketId,name:player.name,position:player.position,
    currentClubId:managedClubId,valuationSourceClub:player.club,...(player.birthDate?{birthDate:player.birthDate}:{}),...(player.modeledValue?{modeledValue:true}:{}),fitnessIdentityKey:fitnessIdentity(seller?.[sellerIndex]??player,currentSeller), ...(valuationEur?{valueEur:valuationEur}:{}),impact:playerImpact(seller?.[sellerIndex]??player,currentSeller),marketImpact:valuationEur?marketTalent(valuationEur):marketBasedImpact(seller?.[sellerIndex]??player,currentSeller),
    impactVersion:goalModelVersion,
    selectionProfile:cpuPlayerProfile(player, player.club), primaryPosition:primaryPosition(player), registration:{category:"pending",homegrown:null},
    ...(player.transfermarktId ? {transfermarktId:player.transfermarktId} : {}),
    ...p2TransferProvenance(seller?.[sellerIndex]??player),
    ...(player.fictional?{fictional:true,birthDate:player.birthDate,nationality:player.nationality,academyClub:player.academyClub,academyYear:player.academyYear,academyAbility:player.academyAbility,academyPotential:player.academyPotential,originalClub:player.originalClub}:{}),
  };
  const rollbackBidRace=finishManagedBidRace(player,currentSeller);
  const rollbackReplacement=managedReplacementDeparture(replacement);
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
    player, signedPlayerId:signing.id, valuationEur, fee:amount, window:negotiation.window, year:marketWindowYear(), date:marketToday(), sequence:nextTransferDealSequence(), sellerClub:currentSeller,
    ...(buyback ? {buyback:true} : {}),
  });
  if(replacement.ctx)refreshReplacementClub(currentSeller);
  const rollbackLineup = reconcileSavedLineupForRosterChange();
  if (!await autosaveCareerChange()) {
    rollbackLineup();rollbackBidRace();rollbackReplacement();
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
  expireMarketOffers();
  renderMarketOfferNotice();
  renderIncomingLog();
  negotiation = null;renderNegotiationCompetition(null,null);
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

function renderDealTotals() { renderManagedDealSummaries(); }
function renderIncomingLog() { renderManagedDealSummaries(); }

function routeNegotiation() {
  const [page,id] = location.hash.slice(1).split("/");
  if (page === "negotiate") openNegotiation(id);
}


