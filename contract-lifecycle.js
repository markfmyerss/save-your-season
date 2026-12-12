const nextSeasonKickoff = seasonYear === 2026 ? "2027-08-14" : (seasonYear + 1) + "-08-12";
const freeAgentClub = {id:"free-agent", name:"Free agents"};

function expiringManagedPlayers(cutoff) {
  return managedPlayers().filter(player => {
    const profile = squadProfilePlayer(encodeURIComponent(player.id));
    const expiry = contractExpiryForOffers(playerContractEnd(profile));
    return expiry && expiry < cutoff;
  });
}

function newSigningExpiry(window, years) {
  const today = negotiationDate(window);
  const seasonEndYear = Number(today.slice(0, 4)) + Number(today.slice(5) > "06-30");
  return (seasonEndYear + years - Number(window === "summer")) + "-06-30";
}
