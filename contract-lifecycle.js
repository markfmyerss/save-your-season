const nextSeasonKickoff = projectedSeasonDate("2027-08-14",seasonYear-2026,seasonYear+1);
const freeAgentClub = {id:"free-agent", name:"Free agents"};

function expiringManagedPlayers(cutoff) {
  return managedPlayers().filter(player => {
    if(activeIncomingLoanForPlayer(player)||realWorldLoanInfo(player,managedClub))return false;
    const profile = squadProfilePlayer(encodeURIComponent(player.id));
    const expiry = contractExpiryForOffers(playerContractEnd(profile))
      ?? (profile?lookupPlayerMarketData(profile,valuationContractDates):null);
    return expiry && expiry < cutoff;
  });
}

function newSigningExpiry(window, years) {
  const today = negotiationDate(window);
  const seasonEndYear = Number(today.slice(0, 4)) + Number(today.slice(5) > "06-30");
  return (seasonEndYear + years - Number(window === "summer")) + "-06-30";
}
