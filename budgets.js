const budgetForm = document.querySelector("#budget-form");
const budgetMode = document.querySelector("#budget-mode");
const januaryInput = document.querySelector("#custom-january");
const summerInput = document.querySelector("#custom-summer");
const budgetMessage = document.querySelector("#budget-message");
const budgetFormat = new Intl.NumberFormat("en-GB", {maximumFractionDigits:2});
const budgetLabel = amount => careerCurrencySymbol + budgetFormat.format(careerMoney(amount)) + "m";

const averageSpending = amounts => amounts.reduce((total, amount) => total + amount, 0) / amounts.length;
const promotedJanuaryAverage = isSecondTierCareer?.5:isContinentalCareer?3*poundsPerEuro:isLaLigaCareer
  ? averageSpending(laLigaCareerData.promotedJanuaryEurMillions) * poundsPerEuro
  : averageSpending(promotedJanuarySpending);
// Portugal and the Netherlands (Phase C1): the approved opening figures. Later
// seasons scale them by finish and by how the squad's value has changed, without
// the larger leagues' £5m January floor.
function pinnedClubBudget(history,position,summerBalance,simulated,leagueId,squadValue){
  const clamp=(n,low,high)=>Math.min(high,Math.max(low,n)),round=n=>Math.round(n*100)/100;
  const finish=simulated?1.15-.30*(position-1)/(worldLeagueDefinition(leagueId).clubCount-1):1;
  const growth=simulated&&Number.isFinite(squadValue)?clamp(squadValue/history.openingValueGbpMillions,.6,2.5):1;
  const january=history.approved.january*finish*growth,summer=history.approved.summer*finish*growth;
  return {
    january:simulated?round(Math.max(.25,clamp(january+.1*summerBalance,.5*january,1.25*january))):january,
    summer:simulated?round(Math.max(.75,summer)):summer,
    summerBalance,
    ...(simulated?{position}:{}),
  };
}
function clubBudget(history, position = history.priorPosition, summerBalance = history.summerBalanceEurMillions * poundsPerEuro, simulated = false, leagueId=careerLeagueId, squadValue=null) {
  if(history.approved)return pinnedClubBudget(history,position,summerBalance,simulated,leagueId,squadValue);
  const definition=worldLeagueDefinition(leagueId),lower=worldSecondTier(leagueId);
  const januaryFloor=lower?.5:leagueId==="la-liga"?averageSpending(laLigaCareerData.promotedJanuaryEurMillions)*poundsPerEuro:leagueId==="premier-league"?averageSpending(promotedJanuarySpending):3*poundsPerEuro;
  const fcSummer = Math.round(history.summerEurMillions * poundsPerEuro);
  const januaryAverage = history.january.length ? averageSpending(history.january) : januaryFloor;
  const historicalJanuary = Math.round(Math.max(januaryFloor, 0.7 * januaryAverage + 0.06 * fcSummer));
  const trialAnnual = 0.12 * history.squadValueGbpMillions;
  const summerFinishFactor = simulated ? 1.15 - 0.30 * (position - 1) / (definition.clubCount-1) : 1;
  const trialSummer = 0.75 * trialAnnual * summerFinishFactor;
  const trialJanuary = 0.25 * trialAnnual * (position <= 3 || position >= definition.clubCount-3 ? 1.25 : 0.75);
  const januaryBase = 0.7 * historicalJanuary + 0.3 * trialJanuary;
  // Net spend reduces January room. Keep the lower bound playable and
  // limit how much of a summer sales surplus carries into January.
  const adjusted = Math.max(januaryBase * 0.5, Math.min(januaryBase * 1.25, januaryBase + 0.1 * summerBalance));
  return {
    january:Math.round(Math.max(lower?.5:5, adjusted)),
    summer:Math.round(0.75 * fcSummer + 0.25 * trialSummer),
    summerBalance,
    ...(simulated ? {position} : {}),
  };
}

const clubBudgets = new Map(Object.entries(careerBudgetHistory).map(([club, history]) => [club, (()=>{const b=clubBudget(history);return {...b,january:Math.max(0,b.january+liveSquadBudgetDelta(club))};})()]));

function calculateFollowOnBudgets(finalTable, includeLegacySales = false, promoted = [], relegated = [], sourceYear=seasonYear) {
  if(seasonOpening?.destinationPriorTable)return calculateMembershipBudgets(seasonTable.map(r=>r[0]),careerLeagueId,seasonOpening.destinationPriorTable,sourceYear);
  const ranked = finalTable.filter(([club]) => !relegated.includes(club));
  if (isPremierCareer) ranked.sort((a, b) =>
    b[7] - a[7] || (b[5] - b[6]) - (a[5] - a[6]) || b[5] - a[5] || a[0].localeCompare(b[0]));
  const clubs = [...ranked.map(([club]) => club), ...promoted];
  const balances = new Map(clubs.map(club => [club, 0]));
  const record = (buyer, seller, fee) => {
    if (balances.has(buyer)) balances.set(buyer, balances.get(buyer) - fee);
    if (balances.has(seller)) balances.set(seller, balances.get(seller) + fee);
  };
  for (const {player, fee, window, year, sellerClub} of negotiatedSignings.values()) {
    if (window === "summer" && year === sourceYear) record(managedClub, sellerClub ?? player.club, fee / 1e6);
  }
  for (const {club, kind, fee, window, year} of outgoingDeals) {
    if (kind === "sale" && window === "summer" && (year === sourceYear || (sourceYear===2026&&includeLegacySales && year == null))) {
      record(club, managedClub, fee);
    }
  }
  for (const move of transferMarketState.cpuMoves) if(move.windowKey===sourceYear+":summer") record(move.to,move.from,move.fee);
  return clubs.map((club, index) => [
    club, clubBudget(careerBudgetHistory[club] ?? (isLaLigaCareer ? laLigaPromotionBudgetHistory[club] : promotionSpendingHistory[club]), index + 1, balances.get(club), true),
  ]);
}

// The upcoming division sets the next club allocation. The current live
// summer wallet stays unchanged until the deadline, with deals carried once.
function calculateMembershipBudgets(clubs,id,priorRows,sourceYear){
  const def=worldLeagueDefinition(id),lower=worldSecondTier(id),original=runtimeLeagueProviders[id]?.budgetHistory()??pinnedBudgetInputs(id);
  const balances=new Map(clubs.map(c=>[c,0]));
  const record=(buyer,seller,fee)=>{if(balances.has(buyer))balances.set(buyer,balances.get(buyer)-fee);if(balances.has(seller))balances.set(seller,balances.get(seller)+fee);};
  for(const d of negotiatedSignings.values())if(d.window==="summer"&&d.year===sourceYear)record(managedClub,d.sellerClub??d.player.club,d.fee/1e6);
  for(const d of outgoingDeals)if(d.kind==="sale"&&d.window==="summer"&&(d.year===sourceYear||sourceYear===2026&&d.year==null))record(d.club,managedClub,d.fee);
  for(const move of transferMarketState.cpuMoves)if(move.windowKey===sourceYear+":summer")record(move.to,move.from,move.fee);
  return clubs.map(club=>{
    const prior=priorRows.findIndex(r=>r[0]===club),position=prior>=0?Math.min(def.clubCount,prior+1):lower?3:def.clubCount-3;
    const existing=original[club];
    let inputs=existing;
    if(!inputs){
      const players=club===managedClub?managedPlayers():marketCpuRoster(club);
      const value=Math.max(lower?3:12,players.reduce((n,p)=>n+marketValueMillions(p,club),0));
      inputs={summerEurMillions:Math.max(lower?1:5,value*(lower?.08:.11)/poundsPerEuro),summerBalanceEurMillions:0,january:[Math.max(lower?.5:3,value*(lower?.025:.035))],squadValueGbpMillions:value,priorPosition:position};
    }
    const squadValue=inputs.approved?(club===managedClub?managedPlayers():marketCpuRoster(club)).filter(p=>!realWorldLoanInfo(p,club)&&!activeIncomingLoanForPlayer(p)).reduce((n,p)=>n+marketValueMillions(p,club),0):null;
    return [club,clubBudget(inputs,position,balances.get(club),true,id,squadValue)];
  });
}

// P2C: Portuguese and Dutch clubs outside the managed league follow the same
// yearly rule as a managed one. Every season these clubs also get new wage
// limits from the rule behind their opening ones. Both are stored with the
// season; a season without them keeps the approved opening figures.
function expansionFinancesOpen(){return true;}
function nextExpansionFinances(standings,sourceYear){
  if(!expansionFinancesOpen()||!standings.length)return undefined;
  const round=n=>Math.round(n*100)/100;
  const budgets=standings.filter(([id])=>id!==careerLeagueId).flatMap(([id,clubs])=>calculateMembershipBudgets(clubs,id,clubs.map(club=>[club]),sourceYear))
    .map(([club,{january,summer}])=>[worldCanonicalClub(club),round(january),round(summer)]);
  // Each league's total stays within 15% of its approved total. Every club keeps
  // its minimum budget; only the money above it shrinks.
  for(const [,clubs] of standings){
    const rows=budgets.filter(r=>clubs.some(c=>worldCanonicalClub(c)===r[0]));
    for(const [i,key,least] of [[1,"january",.25],[2,"summer",.75]]){
      const limit=1.15*rows.reduce((n,r)=>n+activeMarketExpansion.clubs.get(r[0]).approvedBudgetGbpMillions[key],0),total=rows.reduce((n,r)=>n+r[i],0),base=rows.length*least;
      if(total>limit&&limit>base)for(const r of rows)r[i]=Math.floor((least+(r[i]-least)*(limit-base)/(total-base))*100+1e-6)/100;
    }
  }
  const wages=standings.flatMap(([,clubs])=>clubs).filter(club=>club!==managedClub).map(club=>{
    const paid=marketCpuRoster(club).map(p=>marketWage(p,club)),cap=Math.max(12000,...paid)*1.2;
    return [worldCanonicalClub(club),Math.round(cap),Math.round(Math.max(cap*.5,paid.reduce((a,b)=>a+b,0)*.12))];
  });
  return {standings,budgets,wages};
}
// Final tables of the Portuguese and Dutch leagues in this career, best first.
function expansionFinalTables(managedRanking){
  return Object.keys(worldScopedClubs).filter(worldLeagueIsPinned).flatMap(id=>{
    const record=careerWorld.current.find(r=>r.ledger.leagueId===id);
    const clubs=id===careerLeagueId?managedRanking:record&&worldRank(record.ledger,record.deciders).map(row=>row.club);
    return clubs&&clubs.every(club=>expansionClubPolicy(club)?.cpuRecruit===true)?[[id,clubs]]:[];
  });
}

function currentClubBudgets() {
  return seasonOpening.followOnBudgets ? new Map(seasonOpening.followOnBudgets) : clubBudgets;
}

function realisticPlan(budgets = currentClubBudgets()) {
  return {...budgets.get(managedClub), mode:"realistic"};
}
let budgetPlan = initialCareerSettings?.budget
  ? {january:fromCareerMoney(initialCareerSettings.budget.january),summer:fromCareerMoney(initialCareerSettings.budget.summer),mode:"custom"}
  : {...clubBudgets.get(managedClub), mode:"realistic"};

function renderBudgetSettings() {
  const custom = budgetMode.value === "custom";
  const locked = careerComplete() || (!atEnd&&activeTransferWindow()==="summer") || signed || outgoingDeals.length > 0;
  document.querySelector("#custom-budgets").hidden = !custom;
  januaryInput.disabled = !custom || locked;
  summerInput.disabled = seasonYear >= finalSeasonYear || !custom || locked;
  budgetMode.disabled = locked;
  document.querySelector("#save-budget").disabled = locked;
  document.querySelector("#active-budget-plan").textContent =
    (budgetPlan.mode === "realistic" ? "Realistic" : "Custom") + " starting budgets";
  document.querySelector("#settings-budget-current").textContent=(budgetPlan.mode==="custom"?"Custom":"Realistic")+" · January "+budgetLabel(budgetPlan.january)+(seasonYear<finalSeasonYear?" · Summer "+budgetLabel(budgetPlan.summer):"");
  document.querySelector("#united-january-budget").textContent = budgetLabel(budgetPlan.january);
  document.querySelector("#united-summer-budget").textContent = budgetLabel(budgetPlan.summer);
  if (locked) budgetMessage.textContent = careerComplete() ? "Budget settings are closed for this career."
    : !atEnd&&activeTransferWindow()==="summer"?"Budget settings are locked until the ongoing summer window closes.":"Budget settings are locked after your first completed deal.";
}

budgetMode.addEventListener("change", renderBudgetSettings);
budgetForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (careerComplete() || (!atEnd&&activeTransferWindow()==="summer") || signed || outgoingDeals.length > 0) return;
  if (budgetMode.value === "custom") {
    const january = fromCareerMoney(januaryInput.valueAsNumber);
    const summer = seasonYear >= finalSeasonYear ? budgetPlan.summer : fromCareerMoney(summerInput.valueAsNumber);
    if (![january,summer].every(amount => Number.isFinite(amount) && amount >= 0
      && Number.isSafeInteger(Math.round(amount * 1e6)))) {
      budgetMessage.textContent = "Enter a non-negative amount for each window.";
      return;
    }
    budgetPlan = {january,summer,mode:"custom"};
  } else {
    budgetPlan = realisticPlan();
  }
  budget = budgetPlan[atEnd ? "summer" : "january"];
  const saved=await autosaveCareerChange();
  showDate();
  renderBudgetSettings();
  budgetMessage.textContent = saved?"Budget settings applied.":"Budget settings applied for this tab; career not saved.";
});

const budgetColumns = [...document.querySelectorAll("[data-budget-sort]")];
let budgetSort = {key:"club", direction:1};

function renderClubBudgets() {
  const {key, direction} = budgetSort;
  const budgets = currentClubBudgets();
  const january = seasonYear + 1;
  document.querySelector("#budget-january-heading").textContent = "January " + january;
  document.querySelector("#budget-summer-heading").textContent = "Summer " + january;
  document.querySelector("#budget-balance-heading").textContent =
    "Summer " + seasonYear + (seasonYear === 2026 ? " balance" : " in-game balance");
  document.querySelector("#follow-on-budget-note").hidden = seasonYear === 2026;
  document.querySelector("#follow-on-budget-note").textContent=careerSeasonLabel(seasonYear-1)+" simulated finishes adjust the squad-value component. Recorded summer "+seasonYear+" fees inform January "+january+". A zero balance means no fees were recorded in this save.";
  const budgetMaximum = Object.fromEntries(["january", "summer"].map(window =>
    [window, Math.max(...[...budgets.values()].map(plan => plan[window]))]));
  const entries = [...budgets].sort(([clubA, planA], [clubB, planB]) => {
    const byName = clubA.localeCompare(clubB, "en-GB");
    if (key === "club") return direction * byName;
    return direction * (planA[key] - planB[key]) || byName;
  });

  document.querySelector("#club-budgets").replaceChildren(...entries.map(([club, plan]) => {
    const row = document.createElement("tr");
    if (club === managedClub) row.className = "united";
    const name = document.createElement("th");
    name.scope = "row";
    name.append(labeledClub(club));
    if (plan.position) {
      const finish = document.createElement("small");
      finish.className = "budget-finish source";
      finish.textContent = careerSeasonLabel(seasonYear-1)+" finish · #" + plan.position;
      name.append(finish);
    }
    row.append(name);

    for (const window of seasonYear >= finalSeasonYear ? ["january"] : ["january", "summer"]) {
      const cell = row.insertCell();
      cell.className = "budget-window " + window;
      const amount = document.createElement("strong");
      amount.textContent = budgetLabel(plan[window]);
      const track = document.createElement("span");
      track.className = "budget-track";
      track.setAttribute("aria-hidden", "true");
      const bar = document.createElement("span");
      bar.style.width = (plan[window] / budgetMaximum[window] * 100) + "%";
      track.append(bar);
      cell.append(amount, track);
    }

    const balance = row.insertCell();
    const amount = Math.round(Math.abs(plan.summerBalance));
    const spent = plan.summerBalance < 0;
    balance.className = "budget-balance " + (amount === 0 ? "" : spent ? "spent" : "sales");
    balance.textContent = amount === 0 ? careerCurrencySymbol + "0m net" : budgetLabel(amount) + (spent ? " net spent" : " net sales");
    return row;
  }));

  for (const header of budgetColumns) {
    if (header.dataset.budgetSort === key) {
      header.setAttribute("aria-sort", direction === 1 ? "ascending" : "descending");
    } else {
      header.removeAttribute("aria-sort");
    }
  }
}

for (const header of budgetColumns) {
  header.querySelector("button").addEventListener("click", () => {
    const key = header.dataset.budgetSort;
    const direction = key === budgetSort.key ? -budgetSort.direction : key === "club" ? 1 : -1;
    budgetSort = {key, direction};
    renderClubBudgets();
  });
}

function initializeBudgets() {
  for (const element of document.querySelectorAll("[data-summer-budget]")) element.hidden = seasonYear >= finalSeasonYear;
  document.querySelector("#managed-budget-heading").textContent = managedClub;
  document.querySelector(".budget-overview").setAttribute("aria-label", managedClub + " starting budgets");
  // Upgrade saves already in 2027/28 while preserving the money in the active window.
  if (seasonYear === 2027 && !seasonOpening.followOnBudgets) {
    seasonOpening.followOnBudgets = calculateFollowOnBudgets(seasonOpening.ratingTable, false, seasonOpening.promoted, seasonOpening.relegated, seasonYear-1);
    if (budgetPlan.mode === "realistic") {
      budgetPlan = realisticPlan();
      if (!atEnd && iso(simulationDate) < januaryOpening) budget = budgetPlan.january;
    }
  }
  budget ??= budgetPlan.january;
  budgetMode.value = budgetPlan.mode;
  januaryInput.value = careerMoney(budgetPlan.january).toFixed(2);
  summerInput.value = careerMoney(budgetPlan.summer).toFixed(2);
  renderClubBudgets();
  renderBudgetSettings();
}
