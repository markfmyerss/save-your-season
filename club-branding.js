// Original text tiles with 2026/27 club colors. Palette: https://tightknit.ai/team-colors/premier-league/
// Brentford, Ipswich and Sunderland use published approximations. Hull uses amber as the tile fill.
const clubBranding = {
  "AFC Bournemouth": ["BOU","#DA291C","#000000"],
  Arsenal: ["ARS","#EF0107","#FFFFFF"],
  "Aston Villa": ["AVL","#670E36","#95BFE5"],
  Brentford: ["BRE","#E30613","#FFFFFF"],
  "Brighton & Hove Albion": ["BHA","#0057B8","#FFCD00"],
  Chelsea: ["CHE","#034694","#FFFFFF"],
  "Coventry City": ["COV","#059DD9","#FFFFFF"],
  "Crystal Palace": ["CRY","#1B458F","#C4122E"],
  Everton: ["EVE","#003399","#FFFFFF"],
  Fulham: ["FUL","#000000","#FFFFFF"],
  "Hull City": ["HUL","#F18A01","#000000"],
  "Ipswich Town": ["IPS","#0033A0","#FFFFFF"],
  "Leeds United": ["LEE","#1D428A","#FFCD00"],
  Liverpool: ["LIV","#C8102E","#FFFFFF"],
  "Manchester City": ["MCI","#6CABDD","#1C2C5B"],
  "Manchester United": ["MUN","#DA291C","#FBE122"],
  "Newcastle United": ["NEW","#241F20","#FFFFFF"],
  "Nottingham Forest": ["NFO","#DD0000","#FFFFFF"],
  Sunderland: ["SUN","#EB172B","#FFFFFF"],
  "Tottenham Hotspur": ["TOT","#132257","#FFFFFF"],
};

function clubColorRgb(hex) {
  return [1,3,5].map(index => parseInt(hex.slice(index,index + 2),16));
}
function clubColorLuminance(hex) {
  const rgb = clubColorRgb(hex).map(channel => channel / 255)
    .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}
function clubTileInk(hex) {
  return clubColorLuminance(hex) > 0.179 ? "#000000" : "#FFFFFF";
}

// Exact colours are for fills; lift dark colours for text and outlines on Touchline surfaces.
function clubAccentPalette(color) {
  const primary = /^#[0-9a-f]{6}$/i.test(color) ? color : "#BCE96D";
  const rgb = clubColorRgb(primary);
  const surface = clubColorLuminance("#233a31");
  let visible = primary;
  for (let step=1; (clubColorLuminance(visible)+.05)/(surface+.05)<4.5 && step<=20; step++) {
    visible = "#"+rgb.map(c=>Math.round(c+(255-c)*step/20).toString(16).padStart(2,"0")).join("");
  }
  return {primary, ink:clubTileInk(primary), visible};
}
function clubPrimaryPalette(club) {
  return clubAccentPalette(clubBranding[club]?.[1]);
}
function clubStatPalettes(home,away) {
  const homePalette=clubPrimaryPalette(home), awayPrimary=clubPrimaryPalette(away);
  const distance=(a,b)=>Math.hypot(...clubColorRgb(a).map((c,i)=>c-clubColorRgb(b)[i]));
  let awayPalette=awayPrimary;
  if(distance(homePalette.primary,awayPrimary.primary)<95) {
    const secondary=clubBranding[away]?.[2];
    if(/^#[0-9a-f]{6}$/i.test(secondary) && distance(homePalette.primary,secondary)>=95)
      awayPalette=clubAccentPalette(secondary);
  }
  return {home:homePalette,away:awayPalette,clash:distance(homePalette.primary,awayPalette.primary)<95};
}

function clubBrandText(club, background) {
  return club === "Arsenal" || club === "Coventry City" ? "#fff" : clubTileInk(background);
}

function clubTile(club, palette = clubBranding[club]) {
  const [code,background,accent] = palette ?? [club.slice(0,3).toUpperCase(),"#263956","#fff"];
  const badge = document.createElement("span");
  badge.className = "club-tile";
  badge.style.setProperty("--tile-bg",background);
  badge.style.setProperty("--tile-accent",accent);
  badge.style.setProperty("--tile-ink",clubBrandText(club, background));
  badge.textContent = code;
  badge.setAttribute("aria-hidden","true");
  return badge;
}

function labeledClub(club) {
  const group = document.createElement("span");
  group.className = "club-label";
  const name = document.createElement("span");
  name.textContent = club;
  group.append(clubCrest(club),name);
  return group;
}

const clubCrestUrls = {
  "AFC Bournemouth": "https://a.espncdn.com/i/teamlogos/soccer/500/349.png",
  "Arsenal": "https://a.espncdn.com/i/teamlogos/soccer/500/359.png",
  "Aston Villa": "https://a.espncdn.com/i/teamlogos/soccer/500/362.png",
  "Brentford": "https://a.espncdn.com/i/teamlogos/soccer/500/337.png",
  "Brighton & Hove Albion": "https://a.espncdn.com/i/teamlogos/soccer/500/331.png",
  "Chelsea": "https://a.espncdn.com/i/teamlogos/soccer/500/363.png",
  "Coventry City": "https://a.espncdn.com/i/teamlogos/soccer/500/388.png",
  "Crystal Palace": "https://a.espncdn.com/i/teamlogos/soccer/500/384.png",
  "Everton": "https://a.espncdn.com/i/teamlogos/soccer/500/368.png",
  "Fulham": "https://a.espncdn.com/i/teamlogos/soccer/500/370.png",
  "Hull City": "https://a.espncdn.com/i/teamlogos/soccer/500/306.png",
  "Ipswich Town": "https://a.espncdn.com/i/teamlogos/soccer/500/373.png",
  "Leeds United": "https://a.espncdn.com/i/teamlogos/soccer/500/357.png",
  "Liverpool": "https://a.espncdn.com/i/teamlogos/soccer/500/364.png",
  "Manchester City": "https://a.espncdn.com/i/teamlogos/soccer/500/382.png",
  "Manchester United": "https://a.espncdn.com/i/teamlogos/soccer/500/360.png",
  "Newcastle United": "https://a.espncdn.com/i/teamlogos/soccer/500/361.png",
  "Nottingham Forest": "https://a.espncdn.com/i/teamlogos/soccer/500/393.png",
  "Sunderland": "https://a.espncdn.com/i/teamlogos/soccer/500/366.png",
  "Tottenham Hotspur": "https://a.espncdn.com/i/teamlogos/soccer/500/367.png"
};
const leagueCrestUrl = "https://a.espncdn.com/i/leaguelogos/soccer/500/23.png";

function crestImage(url, fallback, size) {
  if (!url) return fallback;
  const shell = document.createElement("span");
  shell.className = "crest-box " + size;
  shell.setAttribute("aria-hidden","true");
  const img = document.createElement("img");
  img.alt = "";
  img.decoding = "async";
  img.referrerPolicy = "no-referrer";
  img.hidden = true;
  img.addEventListener("load", () => { fallback.hidden = true; img.hidden = false; });
  img.addEventListener("error", () => { img.hidden = true; fallback.hidden = false; });
  shell.append(fallback,img);
  img.src = url;
  if (img.complete && img.naturalWidth) { fallback.hidden = true; img.hidden = false; }
  return shell;
}

function clubCrest(club, size = "crest-standard") {
  return crestImage(clubCrestUrls[club],clubTile(club),size);
}

function applyHomeKit(element, club, prefix) {
  const [, primary, accent] = clubBranding[club];
  const kit = homeKitThemes[club];
  const background = kit?.base ?? primary;
  element.style.setProperty(prefix + "-base", background);
  element.style.setProperty(prefix + "-ink", clubBrandText(club, background));
  element.style.setProperty(prefix + "-trim", kit?.trim ?? accent);
  if (kit) {
    element.style.setProperty(prefix + "-pattern", kit.motif);
    element.style.setProperty(prefix + "-opacity", kit.opacity);
  }
}

function mountClubBranding() {
  const club = managedClub;
  document.title = club + " · Save Your Season";
  document.querySelector("#managed-club-name").textContent = club;
  const banner = document.querySelector("#club-banner");
  applyHomeKit(banner, club, "--hero-kit");
  const [, primary, accent] = clubBranding[club];
  const palette = clubPrimaryPalette(club);
  const careerSurface = document.querySelector("body");
  careerSurface.style.setProperty("--managed-club-primary", palette.primary);
  careerSurface.style.setProperty("--managed-club-accent", palette.visible);
  const backdrop = document.querySelector(".career-backdrop");
  backdrop.style.setProperty("--career-primary", primary);
  backdrop.style.setProperty("--career-secondary", homeKitThemes[club]?.trim ?? accent);
  const teamSheet = document.querySelector("#view-team-sheet");
  teamSheet.style.setProperty("--kit-primary", primary);
  teamSheet.style.setProperty("--kit-ink", clubTileInk(primary));
  teamSheet.style.setProperty("--kit-light", homeKitThemes[club]?.trim ?? accent);
  document.querySelector("#united-crest").replaceChildren(clubCrest(club, "crest-large"));
  const fallback = document.createElement("span");
  fallback.className = "competition-tag";
  fallback.textContent = careerLeagueDefinition.country+" "+careerLeagueDefinition.tier;
  document.querySelector("#league-crest").replaceChildren(crestImage(isSecondTierCareer?null:isPremierCareer?leagueCrestUrl:"https://a.espncdn.com/i/leaguelogos/soccer/500/"+({"la-liga":15,bundesliga:10,"serie-a":12,"ligue-1":9,"liga-portugal":14,eredivisie:11}[careerLeagueId])+".png",fallback,"crest-league"));
}

// Abstract accents based on the 2026/27 home shirts, used on club banners, player cards, and fixtures.
const homeKitThemes = {
  "AFC Bournemouth": {
    "trim": "#F2C252",
    "motif": "repeating-linear-gradient(90deg,#050505 0 18px,transparent 18px 35px)",
    "opacity": 0.42
  },
  "Arsenal": {
    "trim": "#FFFFFF",
    "motif": "linear-gradient(90deg,transparent 0 53%,#FFFFFF 53% 78%,transparent 78% 83%,#FFFFFF 83%)",
    "opacity": 0.55
  },
  "Aston Villa": {
    "trim": "#95BFE5",
    "motif": "linear-gradient(90deg,transparent 0 55%,#95BFE5 55% 89%,transparent 89% 94%,#95BFE5 94%)",
    "opacity": 0.42
  },
  "Brentford": {
    "trim": "#F6D000",
    "motif": "repeating-linear-gradient(90deg,#FFFFFF 0 9px,transparent 9px 20px)",
    "opacity": 0.44
  },
  "Brighton & Hove Albion": {
    "trim": "#FFFFFF",
    "motif": "repeating-linear-gradient(90deg,#FFFFFF 0 2px,transparent 2px 10px)",
    "opacity": 0.48
  },
  "Chelsea": {
    "trim": "#F5CE43",
    "motif": "radial-gradient(ellipse at 100% 65%,#2C72CF 0 28%,transparent 29%),linear-gradient(120deg,transparent 42%,#2465BC 43% 70%,transparent 71%)",
    "opacity": 0.72
  },
  "Coventry City": {
    "trim": "#FFFFFF",
    "motif": "repeating-linear-gradient(90deg,#FFFFFF 0 3px,#92D8F0 3px 8px,#0276AF 8px 12px,transparent 12px 19px)",
    "opacity": 0.65
  },
  "Crystal Palace": {
    "base": "#FFFFFF",
    "trim": "#1B458F",
    "motif": "linear-gradient(133deg,transparent 35%,#C4122E 35% 47%,#1B458F 47% 59%,transparent 59%)",
    "opacity": 0.66
  },
  "Everton": {
    "trim": "#FFB547",
    "motif": "linear-gradient(90deg,transparent 0 78%,#FFB547 78% 82%,#FFFFFF 82% 87%,transparent 87%)",
    "opacity": 0.78
  },
  "Fulham": {
    "base": "#FFFFFF",
    "trim": "#000000",
    "motif": "linear-gradient(90deg,transparent 0 82%,#111111 82% 89%,#B41F36 89% 92%,transparent 92%)",
    "opacity": 0.56
  },
  "Hull City": {
    "trim": "#FFFFFF",
    "motif": "repeating-linear-gradient(90deg,#000000 0 24px,transparent 24px 49px)",
    "opacity": 0.62
  },
  "Ipswich Town": {
    "trim": "#FFFFFF",
    "motif": "repeating-linear-gradient(45deg,transparent 0 11px,#90A6E0 11px 12px,transparent 12px 22px),repeating-linear-gradient(-45deg,transparent 0 11px,#90A6E0 11px 12px,transparent 12px 22px)",
    "opacity": 0.53
  },
  "Leeds United": {
    "base": "#FFFFFF",
    "trim": "#1D428A",
    "motif": "linear-gradient(90deg,transparent 0 82%,#1D428A 82% 86%,transparent 86% 90%,#1D428A 90% 94%,transparent 94% 98%,#1D428A 98%)",
    "opacity": 0.5
  },
  "Liverpool": {
    "trim": "#FFFFFF",
    "motif": "repeating-linear-gradient(135deg,transparent 0 9px,#F67E92 9px 17px,transparent 17px 25px),repeating-linear-gradient(45deg,transparent 0 14px,#A60A29 14px 22px,transparent 22px 28px)",
    "opacity": 0.42
  },
  "Manchester City": {
    "trim": "#1C2C5B",
    "motif": "linear-gradient(180deg,#2469A8 0%,#8CC9EC 56%,#DBF2FF 100%)",
    "opacity": 0.78
  },
  "Manchester United": {
    "trim": "#FFFFFF",
    "motif": "linear-gradient(90deg,transparent 0 80%,#151515 80% 85%,#FFFFFF 85% 89%,#151515 89% 92%,transparent 92%)",
    "opacity": 0.68
  },
  "Newcastle United": {
    "trim": "#FFFFFF",
    "motif": "repeating-linear-gradient(90deg,#FFFFFF 0 2px,transparent 2px 5px,#C7CBD1 5px 9px,transparent 9px 13px,#FFFFFF 13px 20px,transparent 20px 35px)",
    "opacity": 0.71
  },
  "Nottingham Forest": {
    "trim": "#FFFFFF",
    "motif": "radial-gradient(ellipse at 75% 25%,#FFA2AB 0%,transparent 38%),radial-gradient(ellipse at 95% 80%,#680F1F 0%,transparent 57%),radial-gradient(ellipse at 49% 55%,#FF7585,transparent 46%)",
    "opacity": 0.5
  },
  "Sunderland": {
    "trim": "#FFFFFF",
    "motif": "repeating-linear-gradient(90deg,#FFFFFF 0 15px,transparent 15px 31px)",
    "opacity": 0.55
  },
  "Tottenham Hotspur": {
    "base": "#FFFFFF",
    "trim": "#132257",
    "motif": "repeating-linear-gradient(133deg,transparent 0 14px,#132257 14px 16px,transparent 16px 24px)",
    "opacity": 0.27
  }
};
