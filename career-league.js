const careerLeagueDefinition = worldLeagueDefinition(restoredSeason?.world?.primaryLeagueId)
  ?? careerStartLeague(managedClub) ?? worldLeagueDefinition("premier-league");
const careerLeagueId = careerLeagueDefinition.id;
const isLaLigaCareer = careerLeagueId === "la-liga"; // Compatibility flag for existing country rules.
const careerLeagueName = careerLeagueDefinition.name;
const isContinentalCareer=worldContinentalLeague(careerLeagueId);
// Phase C1. A new career can manage the pinned leagues only when its catalogue
// holds their reviewed squads and MLS is available; a save says so itself.
const careerManagesPinned=restoredSeason?restoredSeason.world?.version===8
  :pinnedCareersOpen&&p2OpeningEnabled&&typeof mlsOpeningData!=="undefined"
    &&["mls",...Object.keys(worldScopedDefinitions)].every(id=>p2OpeningProfile.additionalMarketClubs[id]);
const isPinnedCareer=worldLeagueIsPinned(careerLeagueId);
if(isPinnedCareer&&!careerManagesPinned)throw Error("This club needs the current opening squads");
const isSecondTierCareer=worldSecondTier(careerLeagueId);
const isSpanishCareer=worldTopFlight(careerLeagueId)==="la-liga";
const isPremierCareer=careerLeagueId==="premier-league";
// Opening providers adapt published sources to the same interface. They are
// lazy: no foreign roster is materialized or assigned a second ownership store.
function continentalRosters(id){
  return Object.fromEntries(europeanScouting.find(league=>league.key===id).clubs.map(club=>[club.name,club.players.map(([transfermarktId,name,position,birthDate,valueEur])=>({id:"tm-"+transfermarktId,transfermarktId,name,position,birthDate,valueEur,archiveKey:id}))]));
}
function continentalBudgetInputs(id){
  const rosters=continentalRosters(id);
  return Object.fromEntries(Object.entries(rosters).map(([club,players])=>{
    const value=players.reduce((n,p)=>n+(p.valueEur??0),0)/1e6;
    return [club,{summerEurMillions:Math.max(5,.09*value),summerBalanceEurMillions:0,january:[Math.max(2,.035*value)*poundsPerEuro],squadValueGbpMillions:value*poundsPerEuro,priorPosition:Math.ceil(Object.keys(rosters).length/2)}];
  }));
}
function secondTierBudgetInputs(id){
  const clubs=secondTierLeagueData[id].table.map(r=>r[0]);
  return Object.fromEntries(clubs.map(club=>{
    const value=secondTierSquadValues[club];
    return [club,{summerEurMillions:Math.max(1,.08*value),summerBalanceEurMillions:0,january:[Math.max(.5,.025*value)*poundsPerEuro],squadValueGbpMillions:value*poundsPerEuro,priorPosition:Math.ceil(clubs.length/2)}];
  }));
}
// The released squads and approved recruitment budgets, with no second copy.
function pinnedLeagueRosters(id){
  return Object.fromEntries(worldScopedClubs[id].map(club=>[club,p2ExternalRoster(club)]));
}
function pinnedBudgetInputs(id){
  return Object.fromEntries(worldScopedClubs[id].map((club,i)=>{
    const finance=activeMarketExpansion.clubs.get(club);
    return [club,{approved:finance.approvedBudgetGbpMillions,openingValueGbpMillions:finance.nonLoanRatedValueGbpMillions,priorPosition:Math.ceil(worldScopedClubs[id].length/2),summerBalanceEurMillions:0}];
  }));
}
const runtimeLeagueProviders = Object.freeze({
  ...(isPinnedCareer?Object.fromEntries([careerLeagueId].map(id=>[id,Object.freeze({
    openingData:()=>backgroundLeagueData[id],rosters:()=>pinnedLeagueRosters(id),budgetHistory:()=>pinnedBudgetInputs(id),
    cpuSelection:()=>null,publishedCpuRosters:()=>null,
  })])):{}),
  ...Object.fromEntries(Object.keys(secondTierLeagueData).map(id=>[id,Object.freeze({
    openingData:()=>secondTierLeagueData[id],rosters:()=>Object.fromEntries(secondTierLeagueData[id].table.map(([club])=>[club,secondTierRosters[club].map(p=>({...p}))])),
    budgetHistory:()=>secondTierBudgetInputs(id),cpuSelection:()=>null,publishedCpuRosters:()=>null,
  })])),
  ...Object.fromEntries(Object.keys(continentalLeagueData).map(id=>[id,Object.freeze({
    openingData:()=>continentalLeagueData[id],rosters:()=>continentalRosters(id),budgetHistory:()=>continentalBudgetInputs(id),
    cpuSelection:()=>null,publishedCpuRosters:()=>null,
  })])),
  "premier-league":Object.freeze({
    openingData:()=>({table:startingTable,fixtures:leagueFixtures,realResults:realLeagueResults}),
    rosters:()=>Object.fromEntries(Object.entries(leagueRosters).map(([club,roster])=>[club,roster.map(p=>({...p}))])),
    budgetHistory:()=>clubSpendingHistory,
    cpuSelection:()=>cpuSelectionSnapshot,
    publishedCpuRosters:()=>simulationRosterSnapshot,
  }),
  "la-liga":Object.freeze({
    openingData:()=>laLigaData,
    rosters:()=>Object.fromEntries(europeanScouting.find(league=>league.key==="la-liga").clubs.map(club=>[club.name,club.players.map(
      ([transfermarktId,name,position,birthDate,valueEur])=>({
        id:"tm-"+transfermarktId,transfermarktId,name,position,birthDate,valueEur,archiveKey:"la-liga",
      }))])),
    budgetHistory:()=>Object.fromEntries(Object.entries(laLigaCareerData.budgetInputs).map(([club,row])=>[club,{
      ...row,january:row.januaryEurMillions.map(amount=>amount*poundsPerEuro),squadValueGbpMillions:row.squadValueEurMillions*poundsPerEuro,
    }])),
    cpuSelection:()=>laLigaCareerData.selection,
    publishedCpuRosters:()=>null,
  }),
});
const careerLeagueProvider=runtimeLeagueProviders[careerLeagueId];
if(!careerLeagueProvider)throw Error("Missing managed league opening provider");
const careerLeagueData=careerLeagueProvider.openingData();
const careerRosters=isPinnedCareer?careerLeagueProvider.rosters():p2PrimaryLeagueRosters(careerLeagueProvider.rosters());
const careerBudgetHistory=careerLeagueProvider.budgetHistory();

// FC 27 opening budgets for the selected Segunda clubs, in EUR millions.
const laLigaPromotionBudgetHistory = Object.fromEntries(Object.entries({Almería:7.42, Granada:4.25, Girona:6.19})
  .map(([club, summerEurMillions]) => [club, {
    summerEurMillions, summerBalanceEurMillions:0,
    january:laLigaCareerData.promotionJanuaryHistory[club].map(amount => amount * poundsPerEuro),
    squadValueGbpMillions:laLigaPromotionRosters[club].reduce((sum, player) => sum + (player.valueEur ?? 0), 0)
      * poundsPerEuro / 1e6,
  }]));

// The optional saved selection is authoritative for every money display/input.
// Legacy saves retain league-local display (including the MLS profile exception).
const careerDisplayCurrency = restoredSeason?.displayCurrency ?? initialCareerSettings?.currency ?? null;
const careerCurrency = careerDisplayCurrency ?? careerLeagueDefinition.currency;
const careerCurrencySymbol = careerCurrencySymbols[careerCurrency];
const careerGbpPerDisplayUnit = careerCurrency === "EUR" ? poundsPerEuro : careerCurrency === "USD" ? poundsPerUsd : 1;
const careerMoney = pounds => pounds / careerGbpPerDisplayUnit;
const fromCareerMoney = amount => amount * careerGbpPerDisplayUnit;
const careerPounds = amount => Number.isSafeInteger(amount) ? Math.round(fromCareerMoney(amount)) : NaN;
