// Scoped by the selected catalogue, not the global league registry. In A1
// every published profile has empty additional membership; no new players or
// league filters become available merely because a league is registered.
const careerMarketLeagueCatalog=createMarketOpeningCatalog(p2OpeningEnabled?p2OpeningProfile.additionalMarketClubs:{},careerLeagueCatalog);
for(const club of careerMarketLeagueCatalog.clubs())if(!p2ExternalClubIndex.has(club))throw Error("Missing audited market roster: "+club);
const additionalMarketLeagueNames=careerMarketLeagueCatalog.leagueIds().map(id=>leagueDefinition(id).name);
const additionalMarketClubLeague=club=>careerMarketLeagueCatalog.leagueFor(club)?.name;
if(p2ExternalEnabled)document.querySelector("#market-opening-note").textContent="Recruitment uses reviewed senior-player records. Coverage outside the "+worldPlayableLeagues.length+" playable leagues is limited; match-only players cannot be signed.";
else document.querySelector("#market-appearance-week").textContent = typeof marketAppearanceWeek === "number" ? marketAppearanceWeek : 12;
const inactiveYouthKeys = new Set(inactiveMarketU21s.map(entry => JSON.stringify(entry)));
const premierLeagueName = "Premier League";
const championshipName = "Championship";
const promotedClubs = seasonOpening.promoted ?? [];
const relegatedClubs = seasonOpening.relegated ?? [];
const careerSecondTier = worldLeagueDefinition(careerLeagueDefinition.secondTier)?.name??"Other clubs";
const worldClubLeagueName=club=>worldLeagueDefinition(careerWorldMembership.get(worldCanonicalClub(club)))?.name;
const domesticLeague = club => worldClubLeagueName(club)??(relegatedClubs.includes(club)?careerSecondTier:Object.hasOwn(careerRosters,club)?careerLeagueName:premierLeagueName);
const domesticLeagues = [...new Set([careerLeagueName,"Championship","Segunda División","Primera Federación (untracked)",...[...careerWorldMembership.values()].map(id=>worldLeagueDefinition(id).name),...(isLaLigaCareer?[premierLeagueName]:[])])];
const europeanClubs = new Map();
const loanReturns = seasonOpening.loanReturns ??= [];
const replacedByLoanReturn = player => Boolean(realLoanReturnForPlayer(player,player.club));
const expiredRealWorldLoan = player => false; // Opening loans are resolved through the recorded parent-club return.

const premierMarketPlayers = Object.entries(leagueRosters)
  .flatMap(([club, roster]) => roster.map(player => ({...player, club, league:domesticLeague(club)})))
  .map((player, index) => ({...player, marketId:String(index + 1)}))
  .filter(player => !inactiveYouthKeys.has(JSON.stringify([player.club, player.name])) && !replacedByLoanReturn(player));
const backgroundPromotions=[...careerWorld.history,...careerWorld.current].flatMap(w=>[...w.ledger.clubs,...w.relegated]).filter(c=>Object.hasOwn(promotionRosters,c)||Object.hasOwn(laLigaPromotionRosters,c));
const historicalPromotionClubs=[...new Set([...promotedClubs,...(seasonOpening.firstPromoted??[]),...backgroundPromotions])];
const promotedMarketPlayers = [...new Set([...Object.keys(secondTierRosters),...Object.keys(boundaryRosters),...historicalPromotionClubs])].flatMap(club => (secondTierRosters[club]??boundaryRosters[club]??promotionRosters[club]??laLigaPromotionRosters[club]??[])
  .map(player => ({...player, club, league:worldClubLeagueName(club)??(worldBoundaryCandidates.includes(club)||worldReserveClub(club)&&careerWorld.year>2026?"Primera Federación (untracked)":careerLeagueCatalog.leagueFor(club)?.name??(Object.hasOwn(laLigaPromotionRosters,club)?"Segunda División":"Championship")), marketId:player.id}))
  .filter(player => !expiredRealWorldLoan(player) && !replacedByLoanReturn(player)));
const specificPositions = {
  CB:["Centre-back", "DEF"], LB:["Left-back", "DEF"], RB:["Right-back", "DEF"],
  DM:["Defensive midfielder", "MID"], CM:["Central midfielder", "MID"], AM:["Attacking midfielder", "MID"],
  LM:["Left midfielder", "MID"], RM:["Right midfielder", "MID"],
  LW:["Left winger", "FWD"], RW:["Right winger", "FWD"], ST:["Centre-forward", "FWD"], SS:["Second striker", "FWD"],
};

function marketPositionLabel(player) {
  const review=reviewedNaturalRoles(player);
  if(review)return review.primary.map(role=>specificPositions[role][0]).join(" / ");
  return specificPositions[primaryPosition(player)]?.[0] ?? positions[player.position] ?? "Position unavailable";
}

function matchesMarketPosition(player, filter) {
  const primary = primaryPosition(player);
  const review=reviewedNaturalRoles(player);
  return !filter || player.position === filter || primary === filter || specificPositions[primary]?.[1] === filter || Boolean(review?.primary.some(role=>role===filter||specificPositions[role]?.[1]===filter));
}

const legacyOpeningMarket=[...premierMarketPlayers,...promotedMarketPlayers];
const marketPlayers = p2OpeningEnabled?[...p2PrimaryMarketPlayers(c=>worldClubLeagueName(c)??careerLeagueCatalog.leagueFor(c)?.name??additionalMarketClubLeague(c)??"Other clubs"),...p2ExternalMarketPlayers(additionalMarketClubLeague)].filter(p=>!replacedByLoanReturn(p)):legacyOpeningMarket;
const marketQuery = document.querySelector("#market-query");
const marketClub = document.querySelector("#market-club");
const marketLeague = document.querySelector("#market-league");
const marketPosition = document.querySelector("#market-position");
const marketSort = document.querySelector("#market-sort");
let marketSortLoading=false;
const marketPrevious = document.querySelector("#market-prev");
const marketNext = document.querySelector("#market-next");
const marketPageSize = 24;
let marketPage = 0;

const marketKey = player => JSON.stringify([player.club, player.name]);
function loadShortlist(){return new Set(careerInitialRecord?.shortlist??[]);}
const shortlist = loadShortlist();
let shortlistFeedbackTimer, shortlistFeedbackPersistent=false;
function clearShortlistFeedback(){
  if(shortlistFeedbackPersistent)return;
  clearTimeout(shortlistFeedbackTimer);
  document.querySelector("#shortlist-feedback").textContent="";
}
function showShortlistFeedback(message,persistent=false){
  clearTimeout(shortlistFeedbackTimer);
  shortlistFeedbackPersistent=persistent;
  document.querySelector("#shortlist-feedback").textContent=message;
  if(!persistent)shortlistFeedbackTimer=setTimeout(clearShortlistFeedback,4000);
}

function restoreReturnedLoanShortlistEntries() {
  if (!loanReturns.length || !shortlist.size) return;
  const loanClubs = [...Object.keys(laLigaCareerData.facts), ...Object.keys(laLigaPromotionContracts)];
  let changed = false;
  for (const player of loanReturns) {
    for (const club of loanClubs) {
      if (club === player.club || !laLigaCapology({...player, club})?.loanExpiry) continue;
      if (!shortlist.delete(marketKey({...player, club}))) continue;
      shortlist.add(marketKey(player));
      changed = true;
    }
  }
  if (!changed) return;
  // Derived changes are included in the next career commit.

}
restoreReturnedLoanShortlistEntries();

function shortlistButton(player) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "shortlist-star";
  button.dataset.shortlist = marketKey(player);
  button.setAttribute("aria-label", "Shortlist " + player.name);
  updateShortlistButton(button);
  button.addEventListener("click", async () => {
    const key = marketKey(player);
    const saved = !shortlist.delete(key);
    if (saved) shortlist.add(key);
    const persisted=await storeSeason();
    if(!persisted){if(saved)shortlist.delete(key);else shortlist.add(key);}
    const storageMessage=persisted?"":" This shortlist change could not be saved.";
    for (const control of document.querySelectorAll("[data-shortlist]")) updateShortlistButton(control);
    const onShortlist = location.hash === "#shortlist";
    renderShortlist();
    if (onShortlist) document.querySelector("#shortlist-title").focus();
    showShortlistFeedback(persisted?player.name+(saved?" added to your shortlist.":" removed from your shortlist."):storageMessage,!persisted);
  });
  return button;
}

function updateShortlistButton(button) {
  const saved = shortlist.has(button.dataset.shortlist);
  button.setAttribute("aria-pressed", String(saved));
  button.title = saved ? "Remove from shortlist" : "Add to shortlist";
  button.textContent = saved ? "★" : "☆";
}

function careerMarketPlayer(player) {
  const loan=activeCareerLoanForMarketPlayer(player);if(loan)return snapshot.players.find(p=>p.id===loan.playerId);
  if (player.careerPlayerId) return snapshot.players.find(entry => entry.id === player.careerPlayerId);
  if(player.realLoanReturned&&player.club===managedClub){
    // Loan returns remain the original market identity after a player leaves
    // the managed club. The saved roster record also tracks sales and releases.
    const records=snapshot.players.filter(p=>sameLoanPlayer(p,player));
    return records.find(p=>p.id==="career-"+valuationKey(player.name))??
      records.find(p=>p.currentClubId===managedClubId)??records[0]??null;
  }
  const deal=marketSigningForIdentity(player);
  if(deal)return snapshot.players.find(entry=>entry.id===(deal.signedPlayerId??"market-signing-"+deal.player.marketId));
  return player.club === managedClub ? snapshot.players[marketRosterPlayerIndex(snapshot.players,player)]??null : null;
}

function currentMarketClub(player) {
  if(generationRetired(player,player.club))return retiredClub.name;
  const record = careerMarketPlayer(player);
  return marketCanonicalClub(snapshot.clubs.find(club => club.id === record?.currentClubId)?.name ?? cpuCurrentMarketClub(player) ?? realLoanReturnForPlayer(player,player.club)?.club ?? player.club);
}

// Use the actual career roster record when it exists, so the card, profile
// and match-day rating all refer to the same developed player identity.
function reconcileMarketDevelopmentIdentity(player,record,club){
  if(!player||!record||player===record||player.fictional||record.fictional||!sameLoanPlayer(record,player))return false;
  if(!/[ıİ]/.test(player.name)&&!/[ıİ]/.test(record.name))return false;
  const id=transfermarktIdentity(player),other=transfermarktIdentity(record);
  const birthMatch=validContractDate(player.birthDate)&&player.birthDate===record.birthDate;
  if(!(id&&other&&id===other)&&!birthMatch)return false;
  const marketKey=fitnessIdentity(player,club),rosterKey=fitnessIdentity(record,club);
  if(resolveDevelopmentIdentity(marketKey)===resolveDevelopmentIdentity(rosterKey))return false;
  // Restrict migration to verified versions of the same source-club name.
  // This also covers a player signed after the ownership fix, whose saved
  // fitness key is still ASCII even though the managed name is Turkish.
  const origins=[player.originalClub,player.valuationSourceClub,player.club,record.originalClub,record.valuationSourceClub,club].filter(Boolean);
  const allowed=new Set();
  for(const origin of origins)for(const name of [player.name,record.name,player.name.replace(/[ıİ]/g,"i"),record.name.replace(/[ıİ]/g,"i")]){
    allowed.add(statsIdentity(origin,name));allowed.add(statsIdentity(marketCanonicalClub(origin),name));
  }
  if(!allowed.has(marketKey)||!allowed.has(rosterKey)||marketKey.split(":")[0]!==rosterKey.split(":")[0])return false;
  // A manager may have seen the old card without saving afterwards.
  // If its exact source valuation and date are available, reproduce the
  // previous card's existing estimate path instead of guessing an OVR.
  if(!careerDevelopmentState.players[resolveDevelopmentIdentity(marketKey)]&&
     Number.isFinite(player.valueEur)&&player.valueEur>0&&validContractDate(player.birthDate))developmentEntry(player,club);
  return mergeLegacyDevelopmentAlias(marketKey,rosterKey);
}
function marketAbilityRecord(player,club,rosterCache=null){
  if(!player)return null;
  const owned=careerMarketPlayer(player);
  if(owned){if(!rosterCache)reconcileMarketDevelopmentIdentity(player,owned,club);return owned;}
  let roster=rosterCache?.get(club);
  if(!roster){
    roster=standings.has(club)?simulationSquad(club):marketCpuRoster(club);
    rosterCache?.set(club,roster);
  }
  const index=marketRosterPlayerIndex(roster,player),record=index>=0?roster[index]:player;
  if(!rosterCache)reconcileMarketDevelopmentIdentity(player,record,club);
  return record;
}
// Reconcile only known name variants, before market rendering or a CPU round.
// The static overseas archive is available even before the market page loads.
function reconcileMarketDevelopmentRatings(){
  const candidates=marketPlayers.filter(p=>/[ıİ]/.test(p.name));
  const known=new Set(candidates.map(p=>p.marketId));
  for(const [club,archive] of marketArchiveClubs)for(const [transfermarktId,name,position,birthDate,valueEur] of archive.players){
    const marketId="tm-"+transfermarktId;
    if(!/[ıİ]/.test(name)||known.has(marketId)||p2HasPrimaryClub(club))continue;
    candidates.push({club,name,position,birthDate,valueEur,transfermarktId,marketId});known.add(marketId);
  }
  const cache=new Map();let changed=false;
  for(const p of candidates){
    const club=currentMarketClub(p);
    if(club===retiredClub.name||club===freeAgentClub.name)continue;
    const record=marketAbilityRecord(p,club,cache);
    if(reconcileMarketDevelopmentIdentity(p,record,club))changed=true;
  }
  return changed;
}

// Match the card/profile rating without initializing thousands of development
// entries merely because a manager sorts the market.
function marketRatingFacts(player,club,rosterCache){
  const record=marketAbilityRecord(player,club,rosterCache);
  const key=developmentIdentity(record,club);
  const entry=careerDevelopmentState.players[key];
  const birth=valuationBirthDate(record,club);
  const age=calculatePlayerAge(birth,activeTransferWindow()==="summer"?marketToday():iso(simulationDate));
  const openingAge=calculatePlayerAge(birth,seasonOpening.startDate);
  let ability=entry?.[0];
  if(!Number.isFinite(ability)){
    const initial=initialDevelopmentAbility(marketBasedImpact(record,club),openingAge,record.position,careerDevelopmentState.legacyBaseline);
    ability=openingRatingForPlayer(record,club,initial,openingAge).ability;
  }
  const potential=marketDevelopmentPotential(record,club,entry,ability,openingAge,age,key);
  const overall=developmentDisplay(ability,record.position);
  return {overall,potential:age!=null&&Number.isFinite(potential)
    ?(developmentAge(age,record.position)>=29?overall:developmentDisplay(Math.max(ability,potential),record.position)):null};
}
function marketSortRows(rows,mode){
  if(!mode)return rows;
  const [kind,direction]=mode.split("-"),sign=direction==="asc"?1:-1;
  const cache=new Map();
  for(const row of rows){
    if(kind==="value")row.number=playerMarketValueEur(row.player);
    else{
      row.facts=marketRatingFacts(row.player,row.club,cache);
      row.number=row.facts[kind];
    }
  }
  return rows.sort((a,b)=>{
    const ka=Number.isFinite(a.number),kb=Number.isFinite(b.number);
    if(ka!==kb)return ka?-1:1; // Missing estimates last in either direction.
    return (ka?sign*(a.number-b.number):0)
      ||a.player.name.localeCompare(b.player.name)
      ||a.club.localeCompare(b.club)
      ||String(a.player.marketId).localeCompare(String(b.player.marketId));
  });
}

function marketTransferAvailability(player) {
  const window = activeTransferWindow();
  const club = currentMarketClub(player);
  if(!p2TransferCandidate(player))return {club,reason:"External opening registration has not completed the P2 senior-player audit."};
  if(club===retiredClub.name)return {club,reason:"This player has retired."};
  const expansion=expansionRouteStatus(player,club,managedClub,club===freeAgentClub.name?"free":"sale");
  if(!expansion.allowed)return {club,reason:expansion.reason};
  const careerLoan=activeCareerLoanForMarketPlayer(player);if(careerLoan)return {club,reason:"On loan from "+careerLoan.parentClub+" until "+contractDateText(careerLoan.expiry)+"."};
  if(protectedLoanOption(player,club))return {club,reason:"Purchase option available in Loan agreements."};
  const realLoan=realWorldLoanInfo(player,club);
  if(realLoan)return {club,reason:"On loan"+(realLoan.parent?" from "+realLoan.parent:"")+(realLoan.expiry?" until "+contractDateText(realLoan.expiry):" · return date unverified")+"."};
  if (club === managedClub) return {club, reason:"Already at " + managedClub + "."};
  if (club === freeAgentClub.name) return {club, buyback:careerMarketPlayer(player), freeAgent:true,
    reason:window ? "" : "Free agent · Offers open during the next transfer window."};
  const record = careerMarketPlayer(player);
  const departure = record && outgoingDeals.findLast(deal => deal.player.id === record.id);
  if (departure?.kind === "loan" && !departure.returned) {
    return {club, reason:"On loan from " + managedClub + "."};
  }
  if (departure?.kind === "sale" && (departure.year ?? 2026) === marketWindowYear() && departure.window === window) {
    return {club, reason:"Sold to " + club + " this window. You can make an offer from the next transfer window."};
  }
  if (cpuPlayerMovedThisWindow(player)) return {club, reason:"Signed by " + club + " this window. Available again from the next transfer window."};
  const buyback=departure?.kind==="sale"?record:null;
  const roster=marketCpuRoster(club);
  if((Object.hasOwn(careerRosters,club)||roster.length>=11)&&marketRosterPlayerIndex(roster,player,buyback)<0)
    return {club,reason:"The player's ownership could not be confirmed in "+club+"'s current career squad. No offer can be made until the roster record is resolved."};
  return {club, buyback,
    reason:window ? "" : "Offers open during the next transfer window."};
}

function registerDepartedMarketPlayers() {
  const departed = new Set([...outgoingDeals.map(deal => deal.player),
    ...snapshot.players.filter(player => player.currentClubId === freeAgentClub.id)]);
  for (const player of departed) {
    if(!p2TransferCandidate(player))continue;
    const marketId = "career-outgoing-" + encodeURIComponent(player.id);
    if (marketPlayers.some(entry => entry.marketId === marketId || careerMarketPlayer(entry)?.id === player.id)) continue;
    marketPlayers.push({
      ...player, club:managedClub, league:careerLeagueName, marketId, careerPlayerId:player.id,
    });
  }
  marketPlayers.sort((a, b) => a.name.localeCompare(b.name));
}

function currentMarketLeague(player, club) {
  if(club===freeAgentClub.name)return freeAgentClub.name;
  return worldClubLeagueName(club)??(club === marketCanonicalClub(player.club) ? player.league : marketClubLeague(club));
}

function removeSignedShortlistTargets() {
  let changed = false;
  for (const {player} of negotiatedSignings.values()) {
    if (currentMarketClub(player) === managedClub && shortlist.delete(marketKey(player))) changed = true;
  }
  if (!changed) return;
  // Derived changes are included in the next career commit.

}

function marketCard(player,sortFacts=null) {
  const card = document.createElement("article");
  card.className = "target-card";
  const link = document.createElement("a");
  link.className = "button market-player-link";
  link.href = "#player/" + player.marketId;
  const name = document.createElement("strong");
  name.className = "market-player-name";
  name.textContent = player.name;
  const meta = document.createElement("small");
  const displayedClub = currentMarketClub(player);
  const overseas = europeanClubs.get(displayedClub);
  const palette = overseas
    ? [overseas.abbreviation, overseas.color, overseas.accent]
    : clubBranding[displayedClub];
  const [,clubColor,clubAccent] = palette ?? ["","#263956","#FFFFFF"];
  const kit = homeKitThemes[displayedClub] ?? overseasHomeKitThemes[displayedClub];
  if (displayedClub === "Liverpool") card.dataset.crestOutline = "light";
  if (displayedClub === "Nottingham Forest") card.dataset.crestOutline = "badge";
  const background = kit?.base ?? clubColor;
  card.style.setProperty("--card-club-bg",background);
  card.style.setProperty("--card-club-accent",kit?.trim ?? clubAccent);
  card.style.setProperty("--card-club-ink",clubBrandText(displayedClub, background));
  if (kit) {
    card.style.setProperty("--card-kit-pattern",kit.motif);
    card.style.setProperty("--card-kit-opacity",kit.opacity);
  }
  meta.className = "market-card-club";
  const age=marketPlayerAge(player),ageLabel=age==null?"Age —":"Age "+age;
  meta.textContent = displayedClub + (overseas ? " · " + overseas.league : "")
    + " · " + marketPositionLabel(player) + " · " + ageLabel;
  if(age==null)meta.title="Age unavailable";
  const value = document.createElement("small");
  value.className = "market-card-value";
  value.dataset.marketValue = player.marketId;
  value.dataset.marketValueCompact = "true";
  value.textContent = marketValueText(player, false);
  const copy = document.createElement("span");
  copy.className = "market-player-copy";
  const facts=document.createElement("span");
  facts.className="market-card-facts";
  facts.append(value,playerAbilityBadge(marketAbilityRecord(player,displayedClub),displayedClub));
  if(sortFacts){
    const badge=document.createElement("span");badge.className="ability-badge market-potential-badge";
    badge.title=sortFacts.potential==null?"Potential estimate unavailable":"Estimated potential ceiling: "+sortFacts.potential+" / 99";
    badge.setAttribute("aria-label",badge.title);
    const label=document.createElement("small");label.textContent="POT";
    const number=document.createElement("span");number.textContent=sortFacts.potential??"—";
    badge.append(label,number);facts.append(badge);
  }
  copy.append(name,meta,facts);
  const trend=dynamicValuationDescription(player,player.club);
  if(trend){const change=document.createElement("small");change.className="market-value-trend";change.textContent=trend;copy.append(change);}
  const crest = overseas
    ? crestImage("https://a.espncdn.com/i/teamlogos/soccer/500/" + overseas.crestId + ".png",
      clubTile(displayedClub, palette), "crest-market")
    : clubCrest(displayedClub, "crest-market");
  link.append(crest,copy);
  card.append(link);
  if (displayedClub !== managedClub) card.append(shortlistButton(player));
  return card;
}

function renderShortlist() {
  removeSignedShortlistTargets();
  const targets = marketPlayers.filter(player => !generationRetired(player,player.club)&&shortlist.has(marketKey(player)));
  document.querySelector("#shortlist-count").textContent = targets.length
    ? targets.length + (targets.length === 1 ? " target" : " targets")
    : "Your shortlist is empty. Add targets from player search.";
  document.querySelector("#shortlist-results").replaceChildren(...targets.map(player=>marketCard(player)));
}


function selectOption(value, label = value) {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = label;
  return option;
}

function setupFilterMenu(select, key, onChange) {
  const menu = document.querySelector("#market-" + key + "-menu");
  const options = document.querySelector("#market-" + key + "-options");
  const current = document.querySelector("#market-" + key + "-current");
  const close = () => {
    menu.open = false;
    menu.querySelector("summary").focus();
  };
  const refresh = () => {
    for (const option of options.children) {
      const active = option.dataset.value === select.value;
      option.setAttribute("aria-pressed", String(active));
      if (active) current.textContent = option.textContent;
    }
  };
  menu.addEventListener("toggle", () => {
    if (menu.open) options.scrollTop = 0;
  });
  menu.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !menu.open) return;
    event.preventDefault();
    close();
  });
  window.addEventListener("click", event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });

  return items => {
    const selected = select.value;
    select.replaceChildren(...items.map(([value, label]) => selectOption(value, label)));
    select.value = items.some(([value]) => value === selected) ? selected : "";
    options.replaceChildren(...items.map(([value, label]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.value = value;
      button.textContent = label;
      button.addEventListener("click", () => {
        select.value = value;
        refresh();
        close();
        onChange?.();
        marketPage = 0;
        renderMarket();
      });
      return button;
    }));
    refresh();
  };
}

const populateClubMenu = setupFilterMenu(marketClub, "club");
const populateLeagueMenu = setupFilterMenu(marketLeague, "league", renderMarketClubFilter);
const populatePositionMenu = setupFilterMenu(marketPosition, "position");
const populateSortMenu=setupFilterMenu(marketSort,"sort");
populateSortMenu([["","Name (A–Z)"],["overall-desc","Overall · highest"],["overall-asc","Overall · lowest"],
  ["value-desc","Market value · highest"],["value-asc","Market value · lowest"],
  ["potential-desc","Potential · highest"],["potential-asc","Potential · lowest"]]);
const scoutingSources = []; // Contract sources are loaded at career startup.
const scoutingScripts = new Map();
let scoutingReady = false;
let scoutingRequest;

function loadScoutingScript(source) {
  if (scoutingScripts.has(source)) return scoutingScripts.get(source);
  const request = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = source;
    script.onload = resolve;
    script.onerror = () => {
      scoutingScripts.delete(source);
      script.remove();
      reject(new Error("Scouting data failed to load."));
    };
    document.head.append(script);
  });
  scoutingScripts.set(source, request);
  return request;
}

function loadScoutingData() {
  return scoutingRequest ??= Promise.all(scoutingSources.map(loadScoutingScript)).then(async () => {
    const scoutingOrder = ["La Liga", "Serie A", "Bundesliga", "Ligue 1"];
    europeanScouting.sort((a, b) => scoutingOrder.indexOf(a.league) - scoutingOrder.indexOf(b.league));
    for (const {league, clubs} of europeanScouting) {
      for (const club of clubs) europeanClubs.set(club.name, {...club, league});
    }
    const overseasMarketPlayers = europeanScouting.flatMap(({league, key, clubs}) =>
      clubs.flatMap(club => club.players.map(([transfermarktId, name, position, birthDate, valueEur]) => ({
        club:club.name, league:worldClubLeagueName(club.name)??league, archiveKey:key, transfermarktId, name, position, birthDate, valueEur,
        marketId:"tm-" + transfermarktId,
      })))
    ).filter(player => !p2OpeningEnabled && !expiredRealWorldLoan(player) && !replacedByLoanReturn(player));
    marketPlayers.push(...overseasMarketPlayers);
    syncRealLoanMarketRecords();
    syncCpuMarketRecords();
    const returnedMarketPlayers=marketPlayers.filter(p=>p.realLoanReturned);
    registerDepartedMarketPlayers();
    syncGenerationMarket();
    if(reconcileMarketDevelopmentRatings()&&lastStoredSeason!==null){
      if(careerWriteInFlight)await careerWriteInFlight;
      if(!careerSaveFailed)await storeSeason();
    }
    populateLeagueMenu([["", "All leagues"], ...[...new Set([...domesticLeagues, ...additionalMarketLeagueNames, freeAgentClub.name, ...europeanScouting.map(entry => entry.league), ...(p2ExternalEnabled?["Other clubs"]:[]), ...returnedMarketPlayers.map(player => player.league), ...marketPlayers.filter(p=>p.cpuOrigin).map(p=>p.league), ...transferMarketState.cpuMoves.map(m=>marketClubLeague(m.to))])]
      .filter(league => league !== "Primera Federación (untracked)")
      .map(league => [league, league])]);
    populatePositionMenu([["", "All positions"], ...Object.entries(positions),
      ...Object.entries(specificPositions).map(([code, [label]]) => [code, label])]);
    renderMarketClubFilter();
    initializeOutgoingDestinations();
    scoutingReady = true;
  }).catch(error => {
    scoutingRequest = null;
    throw error;
  });
}

function renderMarketClubFilter() {
  const allClubs = [
    ...[...new Set([...Object.keys(leagueRosters), ...Object.keys(careerRosters), ...Object.keys(secondTierRosters), ...Object.keys(boundaryRosters), ...historicalPromotionClubs])].map(club => [club, marketClubLeague(club)]),
    ...[...europeanClubs].filter(([club]) => !Object.hasOwn(careerRosters, club)).map(([club, record]) => [club, worldClubLeagueName(club)??record.league]),
    ...careerMarketLeagueCatalog.clubs().map(club=>[club,marketClubLeague(club)]),
    ...transferMarketState.cpuMoves.map(move=>[marketCanonicalClub(move.to),marketClubLeague(move.to)]),
    ...marketPlayers.filter(player => player.league === "Other clubs"||player.cpuOrigin).map(player => {const club=currentMarketClub(player);return [club,marketClubLeague(club)];}),
    [freeAgentClub.name, freeAgentClub.name],
  ];
  const clubs = [...new Set(allClubs.filter(([, league]) => !marketLeague.value || league === marketLeague.value)
    .map(([club]) => club))].sort((a, b) => a.localeCompare(b));
  populateClubMenu([["", "All clubs"], ...clubs.map(club => [club, club])]);
}
function renderMarket() {
  if (!scoutingReady || document.querySelector("#view-transfers").hidden) return;
  const terms = normalize(marketQuery.value).trim().split(/\s+/).filter(Boolean);
  const mode=marketSort.value,byPotential=mode.startsWith("potential"),byValue=mode.startsWith("value");
  const waitingForValues=byValue&&(marketValueState==="idle"||marketValueState==="loading");
  const note=document.querySelector("#market-sort-note");
  note.hidden=!(byPotential||waitingForValues);
  note.textContent=byPotential?"POT is the estimated achievable overall; not a guaranteed future rating. Unknown estimates appear last."
    :waitingForValues?"Loading market valuations. Results will reorder when the remaining estimates arrive.":"";
  if(waitingForValues&&!marketSortLoading){
    marketSortLoading=true;
    loadMarketValues().finally(()=>{
      marketSortLoading=false;
      if(marketSort.value.startsWith("value")&&!document.querySelector("#view-transfers").hidden){marketPage=0;renderMarket();}
    });
  }
  const matches=[];
  for(const player of marketPlayers){
    const club=currentMarketClub(player);
    if(club!==retiredClub.name && !(signedMarketPlayer(player) && club===managedClub)
      && (!marketLeague.value || currentMarketLeague(player,club)===marketLeague.value)
      && (!marketClub.value || club===marketClub.value)
      && matchesMarketPosition(player,marketPosition.value)
      && terms.every(term=>normalize(player.name+" "+club+(p2OpeningEnabled?" "+(player.p2Aliases??[]).join(" "):"")).includes(term)))matches.push({player,club});
  }
  marketSortRows(matches,mode);
  marketPage=Math.min(marketPage,Math.max(0,Math.ceil(matches.length/marketPageSize)-1));
  const first = marketPage * marketPageSize;
  const visible = matches.slice(first, first + marketPageSize);
  document.querySelector("#market-count").textContent = matches.length
    ? (first + 1) + "–" + (first + visible.length) + " of " + matches.length + " players"
    : "No players match these filters.";
  marketPrevious.disabled = marketPage === 0;
  marketNext.disabled = first + visible.length >= matches.length;
  document.querySelector("#market-results").replaceChildren(...visible.map(row=>marketCard(row.player,byPotential?row.facts:null)));
}

function managedPlayerByProfileId(id) {
  return managedPlayers().find(player => encodeURIComponent(player.id) === id);
}

function squadProfilePlayer(id) {
  const record = managedPlayerByProfileId(id);
  if (!record) return null;
  const borrowed=activeIncomingLoanForPlayer(record);if(borrowed)return {...borrowed.marketPlayer,careerPlayerId:record.id,careerLoanId:borrowed.id,careerContract:record.careerContract};
  const signing = signedDealForCareerPlayer(record);
  // P2's managed starting squad is authoritative. Do not substitute the old
  // Premier League archive record, which can discard the reviewed date of
  // birth, provenance, market identity and position when opening a profile.
  if(p2ExternalEnabled&&!signing&&(record.p2OpeningKey||record.p2ReviewedPersonId||record.p2ExternalKey)){
    const marketRecord=marketPlayers.find(p=>["p2OpeningKey","p2ReviewedPersonId","p2ExternalKey"].some(key=>record[key]&&p[key]===record[key]));
    return {...marketRecord,...record,club:managedClub,league:careerLeagueName,
      marketId:marketRecord?.marketId??"squad-"+id,careerPlayerId:record.id};
  }
  const marketRecord = signing?.player ?? premierMarketPlayers.find(player =>
    player.club === managedClub && sameLoanPlayer(record,player));
  const savedValue=signing?careerValuationEur(record,managedClub):null;
  return marketRecord ? {...marketRecord, ...(savedValue?{valueEur:savedValue}:{}),careerContract:record.careerContract}
    : {...record, club:managedClub, league:careerLeagueName, marketId:"squad-" + id};
}

function marketPlayerById(id) {
  return id?.startsWith("squad-") ? squadProfilePlayer(id.slice(6)) : marketPlayers.find(player => player.marketId === id);
}

function marketPlayerAge(player){
  return calculatePlayerAge(valuationBirthDate(player,player.club??managedClub),activeTransferWindow()==="summer"?marketToday():iso(simulationDate));
}
function renderProfileAge(player){
  const node=document.querySelector("#profile-age");
  if(!player){node.hidden=true;return;}
  const age=marketPlayerAge(player);
  node.hidden=false;node.textContent=age==null?" · Age unavailable":" · Age "+age;
}
function renderMarketProfile() {
  const [view, id, fromView, fromClub, fromWorld] = location.hash.slice(1).split("/");
  if (["transfers", "shortlist"].includes(view)) loadMarketValues();
  if (view === "shortlist") renderShortlist();
  const fromSquad = view === "squad-player";
  if (view !== "player" && !fromSquad) return;
  const back = document.querySelector("#player-back");
  back.href = fromSquad ? (squadView(fromView) === "roster" ? "#squad" : "#squad/" + squadView(fromView)) : "#transfers";
  back.textContent = fromSquad ? "Back to squad" : "Back to player search";
  if(!fromSquad&&fromView==="clubs"&&fromClub){back.href="#squad/clubs/"+fromClub+(worldReturnPath(worldDecode(fromWorld))?"/"+fromWorld:"");back.textContent="Back to club squad";}
  const player = fromSquad ? squadProfilePlayer(id) : marketPlayerById(id);
  if (player && !player.transfermarktId) loadMarketValues();
  document.querySelector("#player-title").textContent = player?.name ?? "Player unavailable";
  const club = player && currentMarketClub(player);
  document.querySelector("#player-profile-description").textContent = player
    ? club + (club===freeAgentClub.name||club===retiredClub.name ? "" : " · " + currentMarketLeague(player, club)) + " · " + marketPositionLabel(player)+(player.fictional?" · Fictional academy graduate":"") : "";
  tlProfile(club);
  renderProfileAge(player);
  const review=reviewedNaturalRoles(player);
  const secondary = player && (review?review.secondary.map(role=>specificPositions[role][0]).join(" / "):specificPositions[secondaryPosition(player)]?.[0]);
  const secondaryDetails = document.querySelector("#profile-secondary-position");
  secondaryDetails.hidden = !secondary;
  secondaryDetails.textContent = secondary ? "Secondary position · " + secondary : "";
  renderTransferHistory(player);
  const value = document.querySelector("#profile-market-value");
  value.dataset.marketValue = player?.marketId ?? "";
  value.textContent = player ? marketValueText(player) : "Unavailable";
  const valueDate = document.querySelector("#profile-market-value-date");
  const trend=player&&dynamicValuationDescription(player,player.club);
  valueDate.hidden = !trend&&(!player?.promoted||!player.valueEur);
  valueDate.textContent=trend||"Transfermarkt · July 2026";
  renderContractFacts(player);
  const moveActions = document.querySelector("#profile-squad-moves");
  const ownedPlayer = fromSquad ? managedPlayerByProfileId(id) : null;
  renderFitnessProfile(ownedPlayer??player,club??managedClub);
  renderProfilePerformance(ownedPlayer);
  const playerAvailability=ownedPlayer&&availabilityCondition(ownedPlayer,managedClub,nextAvailabilityCompetition());
  const availabilityNode=document.querySelector("#profile-availability");
  availabilityNode.hidden=!playerAvailability;availabilityNode.textContent=playerAvailability?playerAvailability.label+" · "+playerAvailability.detail:"";
  const profilePlayer=ownedPlayer??marketAbilityRecord(player,club??managedClub);
  renderDevelopmentProfile(profilePlayer,club??managedClub);
  renderScoutingPanel(profilePlayer,club??managedClub);
  trainingRenderProfile(ownedPlayer);
  const canMove = ownedPlayer && activeTransferWindow();
  moveActions.hidden = !canMove;
  moveActions.replaceChildren(...(canMove ? [squadMoveActions(ownedPlayer)] : []));
  resetContractExtension(ownedPlayer);
  const actions = document.querySelector("#profile-shortlist");
  actions.replaceChildren(...(player && club !== managedClub && club!==retiredClub.name ? [shortlistButton(player)] : []));
  const availability = player && marketTransferAvailability(player);
  const negotiate = document.querySelector("#player-negotiate");
  negotiate.hidden = !availability || Boolean(availability.reason);
  if (!negotiate.hidden) {
    negotiate.href = "#negotiate/" + player.marketId;
    negotiate.textContent = availability.freeAgent ? "Negotiate contract" : "Make an offer";
  }
  renderLoanRequest(player,availability);
  document.querySelector("#player-market-status").textContent = availability?.reason ??
    (player ? "This player is unavailable." : "");
}

for (const control of [marketQuery, marketLeague, marketClub, marketPosition, marketSort]) {
  control.addEventListener(control === marketQuery ? "input" : "change", () => {
    marketPage = 0;
    if (control === marketLeague) renderMarketClubFilter();
    renderMarket();
  });
}
marketPrevious.addEventListener("click", () => { if (marketPage > 0) { marketPage--; renderMarket(); } });
marketNext.addEventListener("click", () => { if (!marketNext.disabled) { marketPage++; renderMarket(); } });
