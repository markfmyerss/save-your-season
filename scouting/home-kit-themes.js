// Original card patterns using the 2026/27 home shirts in these reference galleries:
// https://www.footylogos.com/football-kits/laliga-2026-27
// https://www.footylogos.com/football-kits/serie-a-2026-27
// https://www.footylogos.com/football-kits/bundesliga-2026-27
// https://www.footylogos.com/football-kits/ligue-1-2026-27
// https://www.footballkitarchive.com/championship-kits-2026-27-l61/
// https://www.footballkitarchive.com/la-liga-2-kits-2026-27-l151/
// Second-tier patterns also draw on club and manufacturer home-kit launch descriptions.
const overseasHomeKitThemes = (() => {
  const kit = (base, trim, motif, opacity = 0.52) => ({base, trim, motif, opacity});
  const stripe = (ink, width, period, angle = 90) =>
    `repeating-linear-gradient(${angle}deg, ${ink} 0 ${width}px, transparent ${width}px ${period}px)`;
  const edge = (ink, second = ink) =>
    `linear-gradient(118deg, transparent 0 43%, ${ink} 43% 48%, transparent 48% 54%, ${second} 54% 57%, transparent 57%)`;
  const band = (ink, angle = 0) =>
    `linear-gradient(${angle}deg, transparent 0 36%, ${ink} 36% 66%, transparent 66%)`;
  const checks = (ink, size) =>
    `repeating-conic-gradient(from 90deg, ${ink} 0 25%, transparent 0 50%) 0 0 / ${size}px ${size}px`;

  return {
    // La Liga
    "Athletic Bilbao": kit("#b41432", "#f5f2f0", stripe("#f5f2f0", 9, 19), 0.42),
    "Atlético de Madrid": kit("#b80d2d", "#233568", stripe("#fff9f7", 11, 23), 0.42),
    "CA Osasuna": kit("#ba1426", "#203761", stripe("#70152b", 1, 9, 130) + ", " + edge("#233663"), 0.49),
    "Celta de Vigo": kit("#94c9ec", "#a52643", edge("#edf5fc", "#aa3550")),
    "Deportivo A Coruña": kit("#16588c", "#f6f8f9", stripe("#ecf6fc", 15, 31), 0.39),
    "Deportivo Alavés": kit("#114c9a", "#f9fafb", stripe("#f9fafb", 8, 20), 0.39),
    "Elche CF": kit("#eff8f5", "#146447", band("#146447"), 0.45),
    "FC Barcelona": kit("#14255a", "#bf973b", stripe("#a21847", 13, 25) + ", " + stripe("#244b9e", 2, 25), 0.73),
    "Getafe CF": kit("#123d95", "#eef6ff", stripe("#4d73bc", 1, 9, 45) + ", " + stripe("#224e9e", 2, 13, 135), 0.55),
    "Levante UD": kit("#242b43", "#872830", stripe("#8e2639", 11, 22), 0.78),
    "Málaga CF": kit("#d7e8f8", "#183f70", stripe("#76a1cc", 11, 23) + ", " + stripe("#f8fdff", 2, 8), 0.57),
    "RCD Espanyol Barcelona": kit("#175485", "#f6f8fa", stripe("#f6f8fa", 13, 26), 0.39),
    "Racing Santander": kit("#f0f5ec", "#166745", edge("#136447", "#287f4a")),
    "Rayo Vallecano": kit("#f6f2e7", "#a41a29", "linear-gradient(133deg, transparent 0 36%, #b51d2f 36% 42%, transparent 42% 47%, #b51d2f 47% 56%, transparent 56% 62%, #b51d2f 62% 66%, transparent 66%)", 0.59),
    "Real Betis Balompié": kit("#126a49", "#ebf3ea", stripe("#f0f5ef", 13, 27) + ", " + stripe("#46a66e", 2, 12, 38), 0.39),
    "Real Madrid": kit("#f5f5f3", "#235052", edge("#235052", "#aa4e5b"), 0.63),
    "Real Sociedad": kit("#263f8a", "#f7f7f7", stripe("#f8f9f7", 12, 25), 0.40),
    "Sevilla FC": kit("#f9f6f3", "#b82931", edge("#d33243", "#f6b7b8"), 0.56),
    "Valencia CF": kit("#f5f4ee", "#8f1c2c", edge("#8f1c2c", "#e97327"), 0.58),
    "Villarreal CF": kit("#ffe32d", "#182c57", edge("#182c57"), 0.57),

    // Serie A
    "AC Milan": kit("#211820", "#c62b42", stripe("#c7233e", 14, 28), 0.76),
    "AC Monza": kit("#c31832", "#f7f1f0", edge("#fbf5f4", "#ef8c96"), 0.43),
    "ACF Fiorentina": kit("#4e287e", "#efe5f3", stripe("#8558aa", 2, 12, 45) + ", " + stripe("#62418b", 2, 12, 135), 0.54),
    "AS Roma": kit("#80192c", "#eca33e", edge("#efaa46", "#c67832"), 0.64),
    "Atalanta BC": kit("#151e38", "#2374ce", stripe("#2474cc", 10, 22) + ", " + stripe("#7ab3e6", 1, 7), 0.62),
    "Bologna FC 1909": kit("#162441", "#b72c40", stripe("#c82d3f", 16, 32), 0.66),
    "Cagliari Calcio": kit("#192942", "#9d3042", "linear-gradient(90deg, #a12e3c 0 47%, transparent 47%), " + checks("#8192ab", 15), 0.61),
    "Como 1907": kit("#16476b", "#f6f4ef", stripe("#76a7c5", 1, 9) + ", " + edge("#eee9df", "#bb5f52"), 0.39),
    "Frosinone Calcio": kit("#ecc777", "#244a80", stripe("#b78c40", 1, 10, 132) + ", " + edge("#244a80"), 0.52),
    "Genoa CFC": kit("#13283a", "#b82136", "linear-gradient(90deg, #b92336 0 52%, transparent 52% 88%, #b92336 88%)", 0.69),
    "Inter Milan": kit("#151c32", "#d2a649", stripe("#2257b5", 12, 23), 0.73),
    "Juventus FC": kit("#f3f3ed", "#897444", stripe("#141821", 13, 26), 0.61),
    "Parma Calcio 1913": kit("#eae4ce", "#302a23", band("#302a23", 90) + ", " + band("#302a23"), 0.47),
    "SS Lazio": kit("#9dc9ef", "#f3f7fc", edge("#fbfdff", "#6dace0"), 0.69),
    "SSC Napoli": kit("#256b9c", "#edce99", stripe("#69a3c7", 1, 12, 90) + ", " + edge("#dabe91"), 0.37),
    "Torino FC": kit("#741c33", "#f6ebee", checks("#9f475c", 16) + ", " + edge("#cb929c"), 0.53),
    "US Lecce": kit("#f3d13c", "#ac2736", stripe("#b92334", 10, 22), 0.57),
    "US Sassuolo": kit("#106040", "#15221f", stripe("#141d1b", 12, 25) + ", " + checks("#407f58", 14), 0.66),
    "Udinese Calcio": kit("#eeeeea", "#212422", stripe("#292b29", 13, 25), 0.57),
    "Venezia FC": kit("#202426", "#bb8050", "linear-gradient(0deg, transparent 37%, #103d37 38% 53%, #bb572e 53% 63%, transparent 64%)", 0.72),

    // Bundesliga
    "1.FC Köln": kit("#f4f4f2", "#af2436", edge("#ba2e3d"), 0.56),
    "1.FC Union Berlin": kit("#b92b22", "#f7ece1", checks("#f66c4c", 24) + ", " + edge("#f5b3a4"), 0.40),
    "1.FSV Mainz 05": kit("#b92329", "#f4f3ed", checks("#e94548", 14), 0.61),
    "Bayer 04 Leverkusen": kit("#1c2022", "#b72d3e", stripe("#b82c3b", 15, 28) + ", " + stripe("#e35b5c", 1, 8, 45), 0.64),
    "Borussia Dortmund": kit("#ffda26", "#272626", edge("#252523", "#62542b"), 0.61),
    "Borussia Mönchengladbach": kit("#eff4ef", "#176148", stripe("#90c5a5", 3, 15, 115) + ", " + edge("#3f8259"), 0.54),
    "Eintracht Frankfurt": kit("#212327", "#aa2734", stripe("#bb303f", 2, 6) + ", " + stripe("#8a222f", 13, 22), 0.67),
    "FC Augsburg": kit("#ece4d2", "#8d2436", stripe("#b7a884", 1, 13, 130) + ", " + edge("#8d2436", "#2e5943"), 0.55),
    "FC Bayern Munich": kit("#b00b2c", "#f9eeec", stripe("#ed4351", 1, 7) + ", " + edge("#fbece8"), 0.42),
    "FC Schalke 04": kit("#172e62", "#bacdeb", checks("#4263a4", 26), 0.66),
    "Hamburger SV": kit("#f3f5f5", "#27476f", edge("#294471", "#92a7c4"), 0.51),
    "RB Leipzig": kit("#f0eef0", "#bc2839", stripe("#bf3149", 1, 15), 0.45),
    "SC Freiburg": kit("#b9192e", "#f7f2ef", stripe("#f5eeed", 5, 13), 0.42),
    "SC Paderborn 07": kit("#181e23", "#2875bb", edge("#2678bb", "#4c91cb"), 0.58),
    "SV 07 Elversberg": kit("#f0f0ea", "#32312c", "conic-gradient(at 55% 47%, transparent 0 25%, #252725 25% 50%, transparent 50% 75%, #252725 75%)", 0.52),
    "SV Werder Bremen": kit("#106643", "#f4f3ed", stripe("#ebf2eb", 14, 29), 0.37),
    "TSG 1899 Hoffenheim": kit("#174a8b", "#f5f5f2", stripe("#4279b5", 2, 10) + ", " + edge("#f4f6f9"), 0.39),
    "VfB Stuttgart": kit("#f5f5f0", "#b8232d", band("#be2032"), 0.55),

    // Ligue 1
    "AJ Auxerre": kit("#f3f5f0", "#1d4284", edge("#20468b", "#8b9ec3"), 0.57),
    "AS Monaco": kit("#f7f3ef", "#b91632", "linear-gradient(57deg, transparent 0 34%, #ce1e3e 34% 62%, transparent 62%)", 0.54),
    "Angers SCO": kit("#222524", "#c6a46d", stripe("#f2f2ec", 12, 25), 0.36),
    "ESTAC Troyes": kit("#173b81", "#e9eef4", checks("#305da7", 18) + ", " + edge("#b0c7e2"), 0.42),
    "FC Lorient": kit("#f87024", "#242221", "repeating-conic-gradient(from 34deg at 55% 50%, #ffae57 0 13%, transparent 13% 25%) 0 0 / 42px 48px", 0.55),
    "FC Toulouse": kit("#342263", "#eee9f8", stripe("#ded3f1", 2, 21), 0.49),
    "LOSC Lille": kit("#b71936", "#f3ecf1", "linear-gradient(152deg, transparent 35%, #263961 35% 46%, #f4f0f0 46% 51%, transparent 51%)", 0.44),
    "Le Havre AC": kit("#1a3150", "#75b4d4", "linear-gradient(90deg, #4e97c4 0 46%, transparent 46%), " + stripe("#8ec3db", 2, 9), 0.64),
    "Le Mans FC": kit("#932237", "#f1c751", stripe("#eab737", 15, 30), 0.46),
    "OGC Nice": kit("#20221f", "#bc3b35", stripe("#bd362f", 8, 17), 0.70),
    "Olympique Lyon": kit("#f2f3ef", "#21417c", "linear-gradient(90deg, transparent 20%, #234783 20% 41%, #ab2838 41% 61%, transparent 61%)", 0.51),
    "Olympique Marseille": kit("#f3f7f5", "#4296bf", edge("#5aaacb", "#91b29a"), 0.59),
    "Paris FC": kit("#243a5b", "#8ec3dd", edge("#7fb5d7", "#d3e4eb"), 0.45),
    "Paris Saint-Germain": kit("#163772", "#f2f4fa", "linear-gradient(90deg, transparent 22%, #f6f6f8 22% 27%, #c62445 27% 65%, #f6f6f8 65% 70%, transparent 70%)", 0.51),
    "RC Lens": kit("#ffd440", "#c33331", edge("#c33331", "#ef6c3e"), 0.62),
    "RC Strasbourg Alsace": kit("#133778", "#edf3f9", edge("#f1f6fb", "#4e76ba"), 0.36),
    "Stade Brestois 29": kit("#aa1825", "#f5efe8", stripe("#d94b4c", 2, 12) + ", " + edge("#f8ece3"), 0.43),
    "Stade Rennais FC": kit("#b6202e", "#26252a", checks("#e44d55", 22) + ", " + edge("#25252b"), 0.55),

    // Championship. Original abstract patterns inspired by the home strips.
    "Birmingham City": kit("#1645a4", "#f1f5fe", checks("#3469cf", 26) + ", " + stripe("#3972d0", 2, 15, 135), 0.40),
    "Blackburn Rovers": kit("#164a9b", "#e7edf5", "linear-gradient(90deg, transparent 0 50%, #f5f5f3 50% 91%, #c92b3c 91% 94%, #f5f5f3 94%)", 0.65),
    "Bolton Wanderers": kit("#f7f6f4", "#192a48", edge("#192a48", "#bc2538"), 0.55),
    "Bristol City": kit("#b71928", "#f6f2ec", checks("#d83e47", 15) + ", " + edge("#f6f2ec"), 0.43),
    "Burnley": kit("#641b40", "#92c8ea", "linear-gradient(90deg, transparent 0 79%, #94c9e9 79% 87%, #fbf4f2 87% 91%, #94c9e9 91%)", 0.60),
    "Cardiff City": kit("#1554ad", "#f4f8fc", "linear-gradient(130deg, transparent 0 50%, #e9f0f7 50% 61%, transparent 61% 86%, #e9f0f7 86%)", 0.47),
    "Charlton Athletic": kit("#bf1934", "#f4efea", stripe("#d64b5b", 1, 10, 132) + ", " + edge("#f4efea", "#202329"), 0.50),
    "Derby County": kit("#f5f5f1", "#202124", stripe("#798086", 1, 9) + ", " + stripe("#24252a", 2, 27), 0.47),
    "Lincoln City": kit("#b61d31", "#181b20", "repeating-linear-gradient(90deg, #f4f3ee 0 10px, #252525 10px 12px, transparent 12px 27px, #252525 27px 29px)", 0.50),
    "Middlesbrough": kit("#bd2032", "#cba552", checks("#db4350", 18) + ", " + edge("#d1ae63"), 0.45),
    "Millwall": kit("#142b50", "#f0f4fa", stripe("#2c5f9e", 13, 26) + ", " + stripe("#accee7", 1, 13), 0.63),
    "Norwich City": kit("#f4d930", "#147244", "radial-gradient(ellipse at 75% 25%, #76af54 0%, transparent 38%), radial-gradient(ellipse at 100% 80%, #16814a 0%, transparent 52%), " + stripe("#dcbe31", 2, 14, 125), 0.55),
    "Portsmouth": kit("#163e9b", "#cfaa57", "linear-gradient(90deg, transparent 0 70%, #f2f4f6 70% 85%, #c9a658 85% 88%, #f2f4f6 88%)", 0.50),
    "Preston North End": kit("#f7f7f2", "#1b3150", checks("#d7dde0", 18) + ", " + edge("#1c3151", "#bfa94e"), 0.44),
    "Queens Park Rangers": kit("#17428d", "#cba455", stripe("#f7f8fb", 12, 25, 0), 0.53),
    "Sheffield United": kit("#b51e2b", "#f6f6ef", "repeating-linear-gradient(90deg, #f6f5ef 0 10px, #252323 10px 12px, transparent 12px 28px, #252323 28px 30px)", 0.53),
    "Southampton": kit("#b51d36", "#f5f4ef", stripe("#f6f4ee", 17, 33) + ", " + stripe("#bcbdbe", 1, 17), 0.49),
    "Stoke City": kit("#bf1e30", "#f7f6f2", stripe("#f6f4f0", 13, 28), 0.55),
    "Swansea City": kit("#f8f7f3", "#a97148", "repeating-linear-gradient(90deg, #262522 0 1px, transparent 1px 8px, #ac744c 8px 9px, transparent 9px 20px)", 0.46),
    "Watford": kit("#f1d039", "#24201d", "linear-gradient(125deg, transparent 0 60%, #2a2926 60% 66%, #bf2835 66% 70%, transparent 70% 85%, #24201d 85% 90%, #bf2835 90% 94%, transparent 94%)", 0.57),
    "West Bromwich Albion": kit("#182d50", "#b51a34", stripe("#f5f5f1", 12, 25) + ", " + edge("#b51a34"), 0.53),
    "West Ham United": kit("#641e3b", "#89c5e9", "linear-gradient(90deg, transparent 0 56%, #8cc8e8 56% 88%, #e8f0f4 88% 91%, #8cc8e8 91%)", 0.53),
    "Wolverhampton Wanderers": kit("#d5a039", "#242120", checks("#be8730", 20) + ", " + edge("#282321"), 0.40),
    "Wrexham": kit("#b91d32", "#f6f4ef", stripe("#d44a55", 2, 14, 45) + ", " + edge("#f6f4ef"), 0.47),

    // Segunda División / La Liga 2.
    "Albacete": kit("#f7f6f2", "#78243d", edge("#78243d") + ", " + stripe("#a04d60", 1, 16, 135), 0.43),
    "Almería": kit("#bd2035", "#f8f5ef", stripe("#f6f3ee", 13, 27) + ", " + stripe("#e06561", 2, 9, 132), 0.50),
    "Burgos": kit("#f6f6f2", "#252526", "linear-gradient(90deg, transparent 0 80%, #252526 80% 87%, transparent 87% 92%, #252526 92%)", 0.40),
    "Cádiz": kit("#f5d832", "#194ba1", edge("#194ba1") + ", " + stripe("#e0bb2e", 2, 18, 42), 0.49),
    "Castellón": kit("#252526", "#f0ede9", stripe("#f0ede9", 10, 23) + ", " + stripe("#7a7a78", 2, 10, 135), 0.53),
    "CD Sabadell": kit("#1d4e91", "#f7f7f4", checks("#f2f3f1", 42), 0.58),
    "Ceuta": kit("#f5f5f3", "#292a2c", checks("#d2d3d1", 13) + ", " + edge("#292a2c", "#b92636"), 0.31),
    "Córdoba": kit("#15734e", "#f6f5f0", stripe("#f5f6f1", 14, 29), 0.55),
    "Eibar": kit("#1c3165", "#a82c42", stripe("#ab263d", 13, 26) + ", " + stripe("#425c98", 2, 26), 0.64),
    "Eldense": kit("#253666", "#992947", "linear-gradient(90deg, transparent 0 50%, #a72b43 50%), " + stripe("#6277aa", 1, 13, 135), 0.64),
    "FC Andorra": kit("#162d56", "#e8c230", "linear-gradient(90deg, transparent 0 76%, #f1cd38 76% 84%, #bf263a 84% 88%, #f1cd38 88% 93%, transparent 93%)", 0.68),
    "Girona": kit("#bc2034", "#235494", stripe("#f6f5ef", 12, 24), 0.54),
    "Granada": kit("#b61e32", "#234d9d", stripe("#f6f4ee", 19, 38, 0), 0.52),
    "Las Palmas": kit("#f2d43c", "#1d4b9b", band("#24579e", 0), 0.63),
    "Leganés": kit("#f6f7f2", "#1e4b94", "linear-gradient(90deg, transparent 0 38%, #1c55a5 38% 78%, #c5a157 78% 81%, transparent 81%)", 0.54),
    "Mallorca": kit("#bc2334", "#222427", checks("#d23d46", 20) + ", " + edge("#222427"), 0.48),
    "RC Celta Fortuna": kit("#96c9e9", "#a92b42", edge("#eef4f7", "#9f2942"), 0.46),
    "Real Oviedo": kit("#1649a2", "#f6f7f0", stripe("#3679c3", 2, 12, 45) + ", " + edge("#f4f5f1"), 0.40),
    "Real Sociedad II": kit("#1a4f9c", "#f5f5f0", stripe("#f5f5f0", 12, 27), 0.48),
    "Real Valladolid": kit("#674095", "#f7f5f2", stripe("#f7f5f2", 15, 30) + ", " + stripe("#b6a0cf", 1, 15, 132), 0.54),
    "Sporting Gijón": kit("#bd2537", "#f5f3ef", stripe("#f5f3ef", 15, 31) + ", " + checks("#d7616c", 12), 0.53),
    "Tenerife": kit("#20538e", "#f2f6f8", "radial-gradient(ellipse at 70% 5%, #f4f7f7 0%, transparent 53%), radial-gradient(ellipse at 95% 80%, #ebf6fa 0%, transparent 48%), " + stripe("#80b3d7", 3, 17, 84), 0.68),
  };
})();
