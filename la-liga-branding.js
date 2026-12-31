const laLigaClubNames = new Set(europeanScouting[0].clubs.map(club => club.name));
for (const {name, abbreviation, color, accent, crestId} of europeanScouting.flatMap(l=>l.clubs)) {
  clubBranding[name] = [abbreviation, color, accent];
  clubCrestUrls[name] = "https://a.espncdn.com/i/teamlogos/soccer/500/" + crestId + ".png";
}

Object.assign(homeKitThemes, overseasHomeKitThemes);

const laLigaPromotionBranding = {
  "Almería": ["ALM", "#C8142F", "#FFFFFF", "6832"],
  "Granada": ["GRA", "#C8142F", "#FFFFFF", "3747"],
  "Girona": ["GIR", "#C60000", "#FFFFFF", "9812"],
};
for (const [club, [code, color, accent, id]] of Object.entries(laLigaPromotionBranding)) {
  clubBranding[club] = [code, color, accent];
  clubCrestUrls[club] = "https://a.espncdn.com/i/teamlogos/soccer/500/" + id + ".png";
}

for(const [club,[code,color,accent,id]] of Object.entries(secondTierClubBranding)){
  const kit=homeKitThemes[club];
  clubBranding[club]=[code,kit?.base??color,kit?.trim??accent];
  clubCrestUrls[club]="https://a.espncdn.com/i/teamlogos/soccer/500/"+id+".png";
}

// Expansion fallback tile abbreviations and crest IDs from the verified A2 league snapshots.
// Keep this lightweight: the offline audit data is never published.
const expansionClubBranding = {
  // liga-portugal-a2a
  "Académico de Viseu": ["ACV", "21607"],
  "Alverca": ["ALV", "21613"],
  "Arouca": ["FCA", "15784"],
  "Benfica": ["SLB", "1929"],
  "Braga": ["SCB", "2994"],
  "CD Nacional": ["CDN", "3472"],
  "Casa Pia": ["CPAC", "21581"],
  "Estoril": ["EPF", "12216"],
  "Estrela Amadora": ["EST", "21610"],
  "FC Famalicão": ["FCF", "12698"],
  "FC Porto": ["FCP", "437"],
  "Gil Vicente": ["GVFC", "3699"],
  "Marítimo": ["MAR", "552"],
  "Moreirense": ["MFC", "3696"],
  "Rio Ave": ["RAFC", "3822"],
  "Santa Clara": ["CDSC", "12215"],
  "Sporting CP": ["SCP", "2250"],
  "Vitória Guimarães": ["VSC", "5309"],
  // eredivisie-a2b
  "ADO Den Haag": ["ADO", "2726"],
  "AZ Alkmaar": ["AZ", "140"],
  "Ajax Amsterdam": ["AJA", "139"],
  "Excelsior": ["EXC", "2566"],
  "FC Groningen": ["GRO", "145"],
  "FC Twente": ["TWE", "152"],
  "FC Utrecht": ["UTR", "153"],
  "Feyenoord Rotterdam": ["FEY", "142"],
  "Fortuna Sittard": ["FOR", "143"],
  "Go Ahead Eagles": ["GAE", "3706"],
  "Heerenveen": ["HEE", "146"],
  "NEC Nijmegen": ["NEC", "147"],
  "PEC Zwolle": ["PEC", "2565"],
  "PSV Eindhoven": ["PSV", "148"],
  "SC Cambuur": ["CAM", "3736"],
  "Sparta Rotterdam": ["SPA", "151"],
  "Telstar": ["TEL", "3735"],
  "Willem II": ["WIL", "156"],
  // mls-a2c
  "Atlanta United FC": ["ATL", "18418"],
  "Austin FC": ["ATX", "20906"],
  "CF Montréal": ["MTL", "9720"],
  "Charlotte FC": ["CLT", "21300"],
  "Chicago Fire FC": ["CHI", "182"],
  "Colorado Rapids": ["COL", "184"],
  "Columbus Crew": ["CLB", "183"],
  "D.C. United": ["DC", "193"],
  "FC Cincinnati": ["CIN", "18267"],
  "FC Dallas": ["DAL", "185"],
  "Houston Dynamo FC": ["HOU", "6077"],
  "Inter Miami CF": ["MIA", "20232"],
  "LA Galaxy": ["LA", "187"],
  "LAFC": ["LAFC", "18966"],
  "Minnesota United FC": ["MIN", "17362"],
  "Nashville SC": ["NSH", "18986"],
  "New England Revolution": ["NE", "189"],
  "New York City FC": ["NYC", "17606"],
  "Orlando City SC": ["ORL", "12011"],
  "Philadelphia Union": ["PHI", "10739"],
  "Portland Timbers": ["POR", "9723"],
  "Real Salt Lake": ["RSL", "4771"],
  "Red Bull New York": ["RBNY", "190"],
  "San Diego FC": ["SD", "22529"],
  "San Jose Earthquakes": ["SJ", "191"],
  "Seattle Sounders FC": ["SEA", "9726"],
  "Sporting Kansas City": ["SKC", "186"],
  "St. Louis CITY SC": ["STL", "21812"],
  "Toronto FC": ["TOR", "7318"],
  "Vancouver Whitecaps": ["VAN", "9727"],
};
for (const [club, [code, id]] of Object.entries(expansionClubBranding)) {
  const kit = overseasHomeKitThemes[club];
  if (clubBranding[club] || !kit) continue; // Never override an existing club.
  clubBranding[club] = [code, kit.base, kit.trim];
  clubCrestUrls[club] = "https://a.espncdn.com/i/teamlogos/soccer/500/" + id + ".png";
}
