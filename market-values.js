const marketValueSource = "https://raw.githubusercontent.com/oladeeayo/pl-catalogue/main/data/2026-27/players.csv";
// ECB reference rate for 30 November 2026, in GBP per EUR.
const poundsPerEuro = 0.83490;
// The same 30 November 2026 ECB cross-rate already used by the MLS expansion.
const poundsPerUsd = 0.7663851661465026;
function legacyClubCurrency(){return typeof careerDisplayCurrency==="undefined"||!careerDisplayCurrency;}
const marketValues = new Map();
const marketPlayerIds = new Map();
const marketContractDates = new Map();
const marketNegotiationFacts = new Map();
let marketValueState = "idle";

function valuationKey(value) {
  return normalize(value).replace(/[øłđ]/g, letter => ({ø:"o", ł:"l", đ:"d"})[letter])
    .replace(/ß/g, "ss").replace(/[^a-z0-9]/g, "");
}

function valuationClub(name) {
  const key = valuationKey(name);
  return ({
    bournemouth:"afcbournemouth", brighton:"brightonhovealbion", manutd:"manchesterunited",
    mancity:"manchestercity", nottmforest:"nottinghamforest", newcastle:"newcastleunited",
    spurs:"tottenhamhotspur", coventry:"coventrycity", ipswich:"ipswichtown",
    leeds:"leedsunited", hull:"hullcity", tot:"tottenhamhotspur",
  })[key] ?? key;
}

function indexValuations(rows) {
  marketPlayerIds.clear();
  marketContractDates.clear();
  marketNegotiationFacts.clear();
  const index = new Map();
  for (const row of rows) {
    const amount = Number(row.market_value_eur);
    if (!row.team) continue;
    const weeks = Number(row.gws_played);
    const minutes = Number(row.season_minutes);
    const facts = {birthDate:row.date_of_birth, playingShare:weeks > 0 && row.season_minutes && minutes >= 0 ? Math.min(1, minutes / (90 * weeks)) : null};
    for (const name of [row.full_name, row.known_name, row.tm_name, row.web_name, row.first_name + " " + row.second_name]) {
      const cleanName = valuationKey(name);
      if (!cleanName) continue;
      const key = valuationClub(row.team) + ":" + cleanName;
      marketNegotiationFacts.set(key, marketNegotiationFacts.has(key) && marketNegotiationFacts.get(key) !== facts ? null : facts);
      if (/^\d+(?:\.0+)?$/.test(row.tm_id)) {
        const id = String(Number(row.tm_id));
        marketPlayerIds.set(key, marketPlayerIds.has(key) && marketPlayerIds.get(key) !== id ? null : id);
      }
      const date = row.contract_until;
      if (validContractDate(date)) {
        marketContractDates.set(key, marketContractDates.has(key) && marketContractDates.get(key) !== date ? null : date);
      }
      if (!Number.isFinite(amount) || amount <= 0) continue;
      const previous = index.get(key);
      index.set(key, index.has(key) && previous !== amount ? null : amount);
    }
  }
  return index;
}

function marketCsvRows(csv, required) {
  const [header, ...lines] = csv.trim().split(/\r?\n/);
  const split = line => [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)]
    .map(match => (match[1] ?? match[2]).replaceAll('""', '"'));
  const columns = split(header);
  if (!required.every(column => columns.includes(column))) throw new Error("Market data columns missing.");
  return lines.map(line => {
    const fields = split(line);
    if (fields.length !== columns.length) throw new Error("Unexpected valuation row.");
    return Object.fromEntries(columns.map((name, index) => [name, fields[index]]));
  });
}

const valuationAliases = {
  "afcbournemouth:elijuniorkroupi":"Junior Kroupi",
  "afcbournemouth:juanlu":"Juanlu Sánchez",
  "brentford:yehoryarmolyuk":"Yegor Yarmolyuk",
  "chelsea:emanuelemegha":"Emmanuel Emegha",
  "coventrycity:kainekesler":"Kaine Kesler-Hayden",
  "everton:carlosalcaraz":"Charly Alcaraz",
  "fulham:joshuaking":"Josh King",
  "ipswichtown:florentinoluis":"Florentino",
  "leedsunited:ilijagruev":"Ilia Gruev",
};

function lookupPlayerMarketData(player, index) {
  const club = valuationClub(player.club);
  const name = valuationKey(player.name);
  const key = club + ":" + name;
  const alias = valuationAliases[key];
  return index.has(key) ? index.get(key) : alias ? index.get(club + ":" + valuationKey(alias)) : null;
}

function numericMarketValue(value){return Number.isFinite(value)&&value>0?value:null;}
// Preserve the underlying euro valuation when a player joins a club. The paid fee and match rating
// are separate quantities. Older career players recover their source club from the saved deal.
function careerValuationEur(player,club=player.club){
  const adjusted=dynamicValuationEur(player,club);
  if(adjusted)return adjusted;
  const direct=numericMarketValue(player.valueEur);
  if(direct)return direct;
  const deal=player.currentClubId&&player.id?signedDealForCareerPlayer(player):null;
  const source=player.valuationSourceClub??deal?.player?.club??player.originalClub??club??managedClub;
  const stored=numericMarketValue(deal?.valuationEur)??numericMarketValue(deal?.player?.valueEur);
  if(stored)return stored;
  const record={name:player.name,club:source};
  return numericMarketValue(lookupPlayerMarketData(record,seasonPlayerValues))
    ??numericMarketValue(lookupPlayerMarketData(record,marketValues));
}
function playerMarketValueEur(player) {
  const adjusted=dynamicValuationEur(player,player.club);
  if(adjusted)return adjusted;
  const direct=numericMarketValue(player.valueEur);
  if(direct)return direct;
  if(player.currentClubId&&player.id)return careerValuationEur(player,player.club);
  return player.promoted || player.transfermarktId ? null : numericMarketValue(lookupPlayerMarketData(player, marketValues));
}

function validContractDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? "")) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value;
}

function estimateWeeklyWageGbp(player) {
  const club = valuationClub(player.club);
  const multiplier = ({
    arsenal:1.25, chelsea:1.27, liverpool:1.25, manchestercity:1.4,
    manchesterunited:1.32, tottenhamhotspur:1.15, astonvilla:1.1, newcastleunited:1.1,
    coventrycity:0.72, hullcity:0.72, ipswichtown:0.72,
  })[club] ?? 1;
  const euroValue = playerMarketValueEur(player);
  const baseline = euroValue
    ? 8000 + 26000 * (euroValue * poundsPerEuro / 1e7) ** 0.76
    : ({GK:16000,DEF:23000,MID:25000,FWD:26000})[player.position] ?? 23000;
  const tier=typeof careerWorldMembership!=="undefined"?careerWorldMembership.get(player.club??managedClub):null;
  const factor=tier==="championship"?.50:tier==="segunda-division"?.32:1;
  return Math.max(500,Math.round(baseline * multiplier * factor / 500) * 500);
}

function weeklyWageText(pounds) {
  return new Intl.NumberFormat("en-GB", {style:"currency", currency:careerCurrency, currencyDisplay:"narrowSymbol", maximumFractionDigits:0})
    .format(careerMoney(pounds));
}

function laLigaCapology(player) {
  const club = player.club ?? managedClub;
  return laLigaCareerData.facts[club]?.[player.transfermarktId]
    ?? laLigaPromotionContracts[club]?.[player.id];
}

function playerWeeklyWage(player, waiting = false) {
  const contract=cpuContractFromRoster(player);
  if(contract)return {pounds:contract.weeklyGbp,source:null,agreed:true};
  return sourcePlayerWeeklyWage(player?.marketId?{...player,careerContract:undefined}:player,waiting);
}
function sourcePlayerWeeklyWage(player, waiting = false) {
  if (player.careerContract) return {pounds:player.careerContract.weeklyGbp, source:null, agreed:true};
  const expansion=typeof expansionPlayerRecord==="function"?expansionPlayerRecord(player):null;
  if(expansion)return {pounds:expansion.expansion.weeklyGbpReference,source:null,expansionReference:expansion.expansion.wageReferenceKind};
  const published = laLigaCapology(player);
  if (published?.weekly != null) return {pounds:published.weekly * poundsPerEuro, source:"https://capology.com/es/la-liga/salaries",
    verification:published.verification};
  const club = valuationClub(player.club);
  const name = valuationKey(player.name);
  const key = club + ":" + name;
  const alias = key === "manchesterunited:amad" ? "amaddiallo" : valuationKey(valuationAliases[key]);
  const source = capologyWageSnapshot.clubs[club];
  const pounds = source?.wages[name] ?? source?.wages[alias];
  if (pounds != null) return {pounds, source:source.source};
  return {pounds:waiting ? null : estimateWeeklyWageGbp(player), source:null};
}

function playerContractEnd(player) {
  if(!player)return null;
  const contract=cpuContractFromRoster(player);
  if(contract)return [contract.expiry,"career"];
  if(player.marketId&&currentMarketClub(player)===freeAgentClub.name)return null;
  return sourcePlayerContractEnd(player.marketId?{...player,careerContract:undefined}:player);
}
function sourcePlayerContractEnd(player) {
  if (!player) return null;
  if (player.careerContract) return [player.careerContract.expiry, "career"];
  const live=typeof liveSquadEdit==="function"?liveSquadEdit(player):null;
  if(live?.expiry)return [live.expiry,"confirmed winter update"];
  if(live?.event.contractExpiryMonth)return [live.event.contractExpiryMonth,"month"];
  // A confirmed parent term known only to the year is not an exact expiry.
  if(live?.loan&&live.event.parentContractYear)return null;
  if(live?.registrationChanged&&!live.loan)return null;
  if(p2ExternalEnabled&&player.p2ExternalKey){const e=p2ExternalRecord(player);return e?.contractExpiry?[e.contractExpiry,"p2-external"]:null;}
  const published = laLigaCapology(player);
  if (published?.expiry) return [published.expiry, "capology"];
  if (player.promoted) return player.promotedContract ?? null;
  if (player.transfermarktId) return typeof overseasContracts!=="undefined"?(overseasContracts[player.transfermarktId]??null):null;
  const date = lookupPlayerMarketData(player, marketContractDates)
    ?? (typeof publishedPremierExpiries!=="undefined"?lookupPlayerMarketData(player, publishedPremierExpiries):null);
  return validContractDate(date) ? [date, "pl-catalogue"] : null;
}

function contractDateText(period) {
  const monthOnly = period.length === 7;
  const date = monthOnly ? period + "-01" : period;
  const fields = monthOnly ? {} : {day:"numeric"};
  return new Intl.DateTimeFormat("en-GB", {...fields, month:"long", year:"numeric", timeZone:"UTC"})
    .format(new Date(date + "T00:00:00Z"));
}

// Opening references are display-only: do not return them from
// sourcePlayerContractEnd/playerContractEnd, or invent an expiry day.
function expansionContractMonthLabel(player){
  if(!player||typeof expansionPlayerRecord!=="function")return null;
  const row=expansionPlayerRecord(player),ref=row?.expansion.contractMonthDisplay;
  if(!ref||row.expansion.loanRestricted||liveSquadEdit(player)?.registrationChanged)return null;
  const club=player.marketId?currentMarketClub(player):player.club??managedClub;
  if(worldCanonicalClub(club)!==row.club||activeCareerLoanForMarketPlayer(player)||realWorldLoanInfo(player,club))return null;
  return contractDateText(ref.month)+(ref.kind==="estimated-month-archive"?" (estimated archive month)":" (published month only)");
}
function contractDisplayText(player,contract=playerContractEnd(player)){
  const year=typeof liveSquadEdit==="function"?liveSquadEdit(player)?.event.parentContractYear:null;
  return contract?contractDateText(contract[0]):year?year+" (parent contract, year only)":expansionContractMonthLabel(player);
}

function contractExpiryForOffers(contract) {
  if (!contract) return null;
  const [period, source] = contract;
  if (source !== "month") return period;
  const [year, month] = period.split("-").map(Number);
  // When a source gives only the month, use its last day so we don't assume an earlier expiry.
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
}

function renderContractFacts(player) {
  if(player&&currentMarketClub(player)===freeAgentClub.name){
    document.querySelector("#profile-weekly-wage").textContent="No active wage";
    document.querySelector("#profile-contract-end").textContent="No active contract";
    for(const id of ["profile-wage-source","profile-wage-fallback","profile-wage-agreed","profile-loan-expiry","profile-contract-source","profile-contract-agreed"])document.getElementById(id).hidden=true;
    return;
  }
  const waiting = player && !player.promoted && !player.transfermarktId && (marketValueState === "idle" || marketValueState === "loading");
  const contract = playerContractEnd(player);
  const wage = player && playerWeeklyWage(player, waiting);
  const profileUsd=wage&&legacyClubCurrency()&&typeof expansionLocalUsd==="function"?expansionLocalUsd(player,wage.pounds):null;
  document.querySelector("#profile-weekly-wage").textContent = !wage ? "Unavailable" : wage.pounds === null ? "Loading…"
    : profileUsd!==null
      ? new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0}).format(profileUsd)+" / week"
      : weeklyWageText(wage.pounds) + " / week";
  const wageSource = document.querySelector("#profile-wage-source");
  const wageFallback = document.querySelector("#profile-wage-fallback");
  wageSource.hidden = !wage?.source;
  if (wage?.source) {
    wageSource.href = wage.source;
    wageSource.textContent = wage.verification === "verified" ? "Capology · verified estimate" : "Capology estimate";
  }
  wageFallback.hidden = !wage || wage.pounds === null || Boolean(wage.source) || Boolean(wage.agreed);
  wageFallback.textContent=wage?.expansionReference==="mlspa-historical-base-reference"?"Historical MLS base compensation reference":wage?.expansionReference==="third-party-estimate-blend"?"Modelled from reported estimate":"Game estimate";
  document.querySelector("#profile-wage-agreed").hidden = !wage?.agreed;
  const monthLabel=contract?null:expansionContractMonthLabel(player);
  document.querySelector("#profile-contract-end").textContent = monthLabel ?? (waiting && contract?.[1]!=="career" ? "Loading…"
    : contract ? contractDateText(contract[0]) : "Contract end unavailable");
  const careerLoan=player&&activeCareerLoanForMarketPlayer(player);
  const loanInfo=careerLoan?{parent:careerLoan.parentClub,expiry:careerLoan.expiry}:player&&realWorldLoanInfo(player,player.club??managedClub);
  const loan=loanInfo?.expiry;
  const loanNote = document.querySelector("#profile-loan-expiry");
  loanNote.hidden = !loanInfo;
  if(loanInfo&&!loan)loanNote.textContent=(loanInfo.parent?"On loan from "+loanInfo.parent+" · ":"On loan · ")+"Return date unverified";
  if (loan) loanNote.textContent = (loanInfo.parent?"On loan from "+loanInfo.parent+" · ":"")+"Loan ends "+contractDateText(loan)+(loanInfo.estimatedExpiry?(loan.endsWith("-06-30")?" (season-end assumption)":" (estimated day)"):"");
  const sourceLink = document.querySelector("#profile-contract-source");
  document.querySelector("#profile-contract-agreed").hidden = contract?.[1] !== "career";
  sourceLink.hidden = !contract || contract[1] === "career" || (!player?.transfermarktId && contract[1] !== "capology");
  if (sourceLink.hidden) return;
  if(contract[1]==="p2-external"){sourceLink.href=p2ExternalRecord(player).contractSource;sourceLink.textContent="Reviewed club contract report";} else if (contract[1] === "capology") {
    if (player.promoted) {
      sourceLink.removeAttribute("href");
      sourceLink.textContent = "Capology · supplied screenshot";
    } else {
      sourceLink.href = "https://capology.com/es/la-liga/salaries";
      sourceLink.textContent = "Capology";
    }
  } else if (contract[1] === "month") {
    sourceLink.href = "https://salarysport.com/football/contracts-expiring-" + contract[0].slice(0, 4) + "/";
    sourceLink.textContent = "Salary Sport · month reported";
  } else {
    sourceLink.href = "https://github.com/dcaribou/transfermarkt-datasets/discussions/383";
    sourceLink.textContent = "Transfermarkt archive · July 2026";
  }
}

function marketValueText(player, showEstimate = true) {
  if (!dynamicValuationEur(player,player.club) && !numericMarketValue(player.valueEur) && !player.promoted && !player.transfermarktId && (marketValueState === "idle" || marketValueState === "loading")) return "Loading market value…";
  const eur = playerMarketValueEur(player);
  if (!eur) return "Market value unavailable";
  const estimateLabel = showEstimate && player.modeledValue ? " (estimate)" : "";
  const dollars=legacyClubCurrency()&&typeof expansionLocalUsd==="function"?expansionLocalUsd(player,eur*poundsPerEuro):null;
  if(dollars!==null)return new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",notation:"compact",maximumFractionDigits:0}).format(dollars)+estimateLabel;
  return new Intl.NumberFormat("en-GB", {
    style:"currency", currency:careerCurrency, currencyDisplay:"narrowSymbol", notation:"compact", maximumFractionDigits:0,
  }).format(careerMoney(eur * poundsPerEuro))+estimateLabel;
}

let marketValueRequest;
function loadMarketValues() {
  return marketValueRequest ??= fetchMarketValues();
}

async function fetchMarketValues() {
  marketValueState = "loading";
  try {
    const response = await fetch(marketValueSource, { signal:AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error("Valuation data unavailable.");
    for (const entry of indexValuations(marketCsvRows(await response.text(), ["market_value_eur", "team", "tm_id"]))) marketValues.set(...entry);
    marketValueState = "ready";
  } catch {
    marketValueState = "unavailable";
    const note = document.querySelector("#valuation-status");
    note.textContent = "Premier League market values couldn’t load. Reload to try again.";
    note.hidden = false;
  }
  for (const element of document.querySelectorAll("[data-market-value]")) {
    const player = marketPlayerById(element.dataset.marketValue);
    if (player) element.textContent = marketValueText(player, element.dataset.marketValueCompact !== "true");
    if (element.id === "profile-market-value") {renderContractFacts(player);renderProfileAge(player);}
  }
}
