// Independent opening ratings, using public in-game roster/selection context.
// No external game's ratings, no private comparison table, no historical attribute records.
const eliteRatingClubs=new Set(['Real Madrid','FC Barcelona','Manchester City','Liverpool','Arsenal','FC Bayern Munich','Paris Saint-Germain','Inter Milan'].map(ratingInputFold));
const strongRatingClubs=new Set(['Manchester United','Chelsea','Tottenham Hotspur','Newcastle United','Aston Villa','Atlético Madrid','Atletico Madrid','Borussia Dortmund','Bayer Leverkusen','RB Leipzig','Juventus','AC Milan','Napoli','AS Roma','Sporting CP','SL Benfica','FC Porto','Villarreal CF','Athletic Bilbao'].map(ratingInputFold));
const independentBound=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function independentOpeningEstimate({club,league,old,share,age,position}){
 const key=ratingInputFold(club),major=['Premier League','La Liga','Bundesliga','Serie A','Ligue 1'].includes(league);
 const base=eliteRatingClubs.has(key)?82:strongRatingClubs.has(key)?79:major?74:71;
 const regular=share==null?0:independentBound((share-.45)*8,-4,4.5);
 // Market-based prior is merely a bounded secondary signal. No young-player premium.
 const secondary=independentBound((old-base)*.36,-7,5);
 const experience=age==null?0:age<20?(share!=null&&share>.65?0:-2):age<=22?-1:age>=26&&age<=35?1.5:.5;
 return Math.round(independentBound(base+regular+secondary+experience,52,91));
}
// Small independently authored scouting assessments for widely established players.
// These are design judgments for the opening season, not copied reference rows.
const editorialOpeningRatings=new Map([
 ['real madrid:jude bellingham',89],['real madrid:thibaut courtois',89],
 ['real madrid:kylian mbappe',91],['manchester city:erling haaland',91],
 ['fc barcelona:lamine yamal',90],['fc bayern munich:harry kane',90],
 ['manchester united:bruno fernandes',89],['liverpool:virgil van dijk',87],
 ['ac milan:luka modric',83],['fc barcelona:rodri',89],['arsenal:declan rice',88],
 ['chelsea:cole palmer',86],['chelsea:morgan rogers',84],
 ['manchester united:bryan mbeumo',83],['manchester united:matheus cunha',84],
 ['manchester united:benjamin sesko',82],['manchester united:senne lammens',80],
].map(([k,v])=>[ratingInputFold(k),v]));
let customOpeningIndex;
function readOpeningRatingDraft(){
 if(restoredSeason||!canStartCareer)return [];
 try{const raw=sessionStorage.getItem(customRatingKey(careerId));return raw?validateCustomRatings(JSON.parse(raw)):[];}catch{return [];}
}
function clearOpeningRatingDraft(){try{sessionStorage.removeItem(customRatingKey(careerId));}catch{}}
function openingRatingForPlayer(player,club,ability,age){
 const mode=careerDevelopmentState.openingRatingMode;
 if(player.fictional||mode==="preserve"||careerDevelopmentState.legacyBaseline)return {ability,source:"Existing career estimate"};
 const originalClub=player.originalClub??player.valuationSourceClub??club;
 if(!customOpeningIndex){customOpeningIndex=new Map();for(const p of careerDevelopmentState.customRatings??[]){const key=statsIdentity(p.club,p.name)+"|"+p.birthDate+"|"+p.position;customOpeningIndex.set(key,customOpeningIndex.has(key)?null:p.overall);}}
 const birth=valuationBirthDate(player,club),custom=customOpeningIndex.get(developmentIdentity(player,club)+"|"+birth+"|"+player.position);
 const audited=p2InitialOverall(player);
 if(Number.isInteger(audited)){const rating=Number.isInteger(custom)?custom:audited;return {ability:developmentRound(careerSkillModel.interpolateCurve(rating,trialDevelopmentCurve(player.position),true)),source:Number.isInteger(custom)?"Local custom rating":player.p2ExternalKey?"P2E6 provisional external estimate":"P2D4 audited opening estimate"};}
 const editorial=editorialOpeningRatings.get(ratingInputFold(originalClub+":"+player.name));
 const old=developmentDisplay(ability,player.position),share=cpuPlayerProfile(player,originalClub)?.[0]??null;
 const league=marketClubLeague(originalClub),estimate=independentOpeningEstimate({club:originalClub,league,old,share,age,position:player.position});
 const rating=Number.isInteger(custom)?custom:Number.isInteger(editorial)?editorial:estimate;
 return {ability:developmentRound(careerSkillModel.interpolateCurve(rating,trialDevelopmentCurve(player.position),true)),source:Number.isInteger(custom)?"Local custom rating":Number.isInteger(editorial)?"Independent scouting assessment":"Independent estimate"};
}
