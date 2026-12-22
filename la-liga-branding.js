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
