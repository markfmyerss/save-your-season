// League identity, audited recruitment coverage and simulation scope are
// intentionally independent. Registering a league does not activate its data.
// Integration levels: market (recruitment only), background (score simulation),
// playable (managed career). A new catalogue must explicitly opt into any
// audited market clubs; pending clubs never reach either runtime catalogue.
const leagueIntegrationLevels=Object.freeze({market:1,background:2,playable:3});
const leagueCanRecruit=definition=>Boolean(definition?.marketReady&&Object.hasOwn(leagueIntegrationLevels,definition.integrationLevel));
const leagueCanSimulate=definition=>leagueCanRecruit(definition)&&leagueIntegrationLevels[definition.integrationLevel]>=leagueIntegrationLevels.background;
const leagueCanManage=definition=>leagueCanSimulate(definition)&&definition.integrationLevel==="playable";

function createLeagueDefinition({id,name,country,tier,clubCount,currency,currencySymbol,timeZone,secondTier=null,selectionKey=null,
  confederation="UEFA",integrationLevel,marketReady,fixtureFormat="double-round-robin",
  seasonCalendar="split-year",espnCode,continentalAdapter=false}){
  if(!Object.hasOwn(leagueIntegrationLevels,integrationLevel)||typeof marketReady!=="boolean"||!Number.isInteger(clubCount)||clubCount<2)throw Error("Invalid league integration definition: "+id);
  const definition={id,name,country,tier,clubCount,currency,currencySymbol,timeZone,secondTier,selectionKey,
    confederation,integrationLevel,marketReady,fixtureFormat,seasonCalendar,espnCode,continentalAdapter};
  // No MLS-style format may use the current pair-index ledger by accident.
  if(leagueCanSimulate(definition)&&fixtureFormat!=="double-round-robin")throw Error("Missing league fixture format adapter: "+id);
  if(leagueCanManage(definition)!==Boolean(selectionKey))throw Error("Invalid league selection eligibility: "+id);
  return Object.freeze({...definition,enabled:leagueCanSimulate(definition),
    fixtureCount:fixtureFormat==="double-round-robin"?clubCount*(clubCount-1):null});
}
const leagueRegistry=Object.freeze(Object.fromEntries([
  ["premier-league","Premier League","ENG",1,20,"GBP","£","Europe/London","championship","premier","eng.1","playable",true],
  ["la-liga","La Liga","ESP",1,20,"EUR","€","Europe/Madrid","segunda-division","laliga","esp.1","playable",true],
  ["bundesliga","Bundesliga","GER",1,18,"EUR","€","Europe/Berlin",null,"bundesliga","ger.1","playable",true],
  ["serie-a","Serie A","ITA",1,20,"EUR","€","Europe/Rome",null,"serie-a","ita.1","playable",true],
  ["ligue-1","Ligue 1","FRA",1,18,"EUR","€","Europe/Paris",null,"ligue-1","fra.1","playable",true],
  ["championship","Championship","ENG",2,24,"GBP","£","Europe/London",null,"championship","eng.2","playable",true],
  ["segunda-division","Segunda División","ESP",2,22,"EUR","€","Europe/Madrid",null,"segunda-division","esp.2","playable",true],
  // A1: registration metadata only. No club names, player data, providers or
  // live feed activation until the relevant audit/adapter phases are complete.
  ["liga-portugal","Liga Portugal","POR",1,18,"EUR","€","Europe/Lisbon",null,null,"por.1","market",true],
  ["eredivisie","Eredivisie","NED",1,18,"EUR","€","Europe/Amsterdam",null,null,"ned.1","market",true],
  ["mls","MLS","USA/CAN",1,30,"USD","$",null,null,null,"usa.1","market",true],
].map(([id,name,country,tier,clubCount,currency,currencySymbol,timeZone,secondTier,selectionKey,espnCode,integrationLevel,marketReady])=>
  [id,createLeagueDefinition({id,name,country,tier,clubCount,currency,currencySymbol,timeZone,secondTier,selectionKey,espnCode,
    integrationLevel,marketReady,
    ...(id==="mls"?{confederation:"CONCACAF",fixtureFormat:"mls-transition",seasonCalendar:"mls-2027-transition"}:{}),
    continentalAdapter:["bundesliga","serie-a","ligue-1"].includes(id)})])));
function leagueDefinition(id){
  return Object.hasOwn(leagueRegistry,id)?leagueRegistry[id]:null;
}
const worldLeagueDefinitions=Object.freeze(Object.fromEntries(Object.entries(leagueRegistry).filter(([,d])=>leagueCanSimulate(d))));
// The original seven leagues. Every career without a pinned list uses exactly these.
const worldActiveLeagues=Object.freeze(Object.keys(worldLeagueDefinitions));
// Phase B2: leagues simulated only in careers whose save lists them (world
// version 6 and later). Elsewhere they stay recruitment-only.
// Phase C1: world version 8 careers can also manage their clubs.
const worldScopedDefinitions=Object.freeze(Object.fromEntries(["liga-portugal","eredivisie"]
  .filter(id=>leagueCanRecruit(leagueRegistry[id])&&!Object.hasOwn(worldLeagueDefinitions,id))
  .map(id=>[id,createLeagueDefinition({...leagueRegistry[id],integrationLevel:"playable",selectionKey:id})])));
const worldExpandedLeagues=Object.freeze([...worldActiveLeagues,...Object.keys(worldScopedDefinitions)]);
// Owner decision, 31 December 2026: the same 18 clubs every season, no second tier.
const worldScopedClubs=Object.freeze({
  "liga-portugal":Object.freeze(["Académico de Viseu","CD Nacional","Casa Pia","Estoril","Estrela Amadora","Alverca","Arouca","FC Famalicão","FC Porto",
    "Gil Vicente","Marítimo","Moreirense","Rio Ave","Braga","Benfica","Santa Clara","Sporting CP","Vitória Guimarães"]),
  eredivisie:Object.freeze(["ADO Den Haag","AZ Alkmaar","Ajax Amsterdam","Excelsior","FC Groningen","FC Twente","FC Utrecht","Feyenoord Rotterdam","Fortuna Sittard",
    "Go Ahead Eagles","NEC Nijmegen","PEC Zwolle","PSV Eindhoven","SC Cambuur","Sparta Rotterdam","Telstar","Willem II","Heerenveen"]),
});
// The league list a career was created with. Only an exact known list is valid;
// older world versions have no list and always mean the original seven.
// World version 7 adds MLS. It is never part of this list: it has its own record,
// because these leagues all share the double round-robin ledger and UEFA rules.
const worldMlsLeagueList=Object.freeze([...worldExpandedLeagues,"mls"]);
// World version 8 (Phase C1) also records which leagues can be managed and the
// two added cups, so neither can appear in a career that started without them.
const worldManagedLeagueList=Object.freeze([...worldActiveLeagues,...Object.keys(worldScopedDefinitions)]);
const worldPinnedCups=Object.freeze({"liga-portugal":"taca",eredivisie:"knvb"});
// Switch-off: false gives new careers save version 9 and the original 142 clubs.
// Existing version 10 careers still open.
const pinnedCareersOpen=true;
const worldLeagueIsPinned=id=>Object.hasOwn(worldScopedDefinitions,id);
function worldPinnedLeagues(world){
  if(![6,7,8].includes(world?.version))return worldActiveLeagues;
  const expected=world.version>=7?worldMlsLeagueList:worldExpandedLeagues;
  if(world.version===8&&(JSON.stringify(world.managed)!==JSON.stringify(worldManagedLeagueList)||JSON.stringify(world.cups)!==JSON.stringify(Object.values(worldPinnedCups))))throw Error("Unsupported career league list");
  if(worldExpandedLeagues.length===worldActiveLeagues.length||JSON.stringify(world.leagues)!==JSON.stringify(expected))throw Error("Unsupported career league list");
  return worldExpandedLeagues;
}
const worldPlayableLeagues=Object.freeze(worldActiveLeagues.filter(id=>leagueCanManage(worldLeagueDefinitions[id])));
const worldSecondTier=id=>worldLeagueDefinitions[id]?.tier===2;
const worldTopLeagues=Object.freeze(worldActiveLeagues.filter(id=>!worldSecondTier(id)));
const worldUefaTopLeagues=Object.freeze(worldTopLeagues.filter(id=>worldLeagueDefinitions[id].confederation==="UEFA"));
const worldTopFlight=id=>Object.values(worldLeagueDefinitions).find(d=>d.secondTier===id&&id!=null)?.id??id;
const worldReserveClub=club=>["RC Celta Fortuna","Real Sociedad II"].includes(club);
const worldBackgroundLeagues=(primary,scope=worldActiveLeagues)=>scope.filter(id=>id!==primary);
const worldContinentalLeague=id=>Boolean(worldLeagueDefinitions[id]?.continentalAdapter);
function worldLeagueDefinition(id){
  return Object.hasOwn(worldLeagueDefinitions,id)?worldLeagueDefinitions[id]:Object.hasOwn(worldScopedDefinitions,id)?worldScopedDefinitions[id]:null;
}
const worldLeagueIsPlayable=id=>leagueCanManage(worldLeagueDefinition(id));
// Preserve the existing market canonical names and all source/player IDs.
const worldClubAliases=Object.freeze({
  "Juventus":"Juventus FC","Atalanta":"Atalanta BC","Bayer Leverkusen":"Bayer 04 Leverkusen",
  "Lyon":"Olympique Lyon","Marseille":"Olympique Marseille","Stade Rennais":"Stade Rennais FC",
  "TSG Hoffenheim":"TSG 1899 Hoffenheim",
});
const worldCanonicalClub=club=>Object.hasOwn(worldClubAliases,club)?worldClubAliases[club]:club;
function worldClubList(clubs){
  if(!Array.isArray(clubs)||clubs.some(c=>typeof c!=="string"||!c.trim()))throw Error("Invalid league clubs");
  const canonical=clubs.map(worldCanonicalClub);
  if(new Set(canonical).size!==canonical.length)throw Error("Duplicate club in league");
  return canonical;
}
// Membership comes from each season's actual opening clubs (not a current public
// roster refresh). No rosters, cash, contracts or player IDs are copied here.
// A club may be in several cups but exactly one domestic league per season.
function buildLeagueMembership(seasons,accept){
  const membership=new Map(),leagues=new Set();
  for(const {leagueId,clubs} of seasons){
    if(!accept(leagueId)||leagues.has(leagueId))throw Error("Invalid domestic league membership");
    leagues.add(leagueId);
    for(const club of worldClubList(clubs)){
      if(membership.has(club))throw Error("Club in multiple domestic leagues: "+club);
      membership.set(club,leagueId);
    }
  }
  return membership;
}
function buildWorldMembership(seasons){return buildLeagueMembership(seasons,worldLeagueDefinition);}
function createWorldOpeningCatalog(providers){
  const seasons=Object.entries(providers).map(([leagueId,clubs])=>{
    const def=worldLeagueDefinition(leagueId);
    if(!def?.enabled||clubs.length!==def.clubCount)throw Error("Invalid opening provider: "+leagueId);
    return {leagueId,clubs:worldClubList(clubs)};
  });
  const membership=buildWorldMembership(seasons);
  return Object.freeze({
    clubs:()=>[...membership.keys()].sort((a,b)=>a.localeCompare(b,"en-GB")),
    playableClubs:()=>[...membership].filter(([,id])=>worldLeagueIsPlayable(id)).map(([club])=>club).sort((a,b)=>a.localeCompare(b,"en-GB")),
    leagueFor:club=>worldLeagueDefinition(membership.get(worldCanonicalClub(club))),
    clubsFor:id=>[...membership].filter(([,leagueId])=>leagueId===id).map(([club])=>club).sort((a,b)=>a.localeCompare(b,"en-GB")),
    bySelection:key=>seasons.map(s=>worldLeagueDefinition(s.leagueId)).find(d=>worldLeagueIsPlayable(d.id)&&d.selectionKey===key)??null,
  });
}
// Additional market membership is supplied by the save-pinned opening catalogue,
// never derived from the current registry, UEFA opponent data or live feeds.
// Existing primary club membership takes precedence and cannot be duplicated.
function createMarketOpeningCatalog(providers,primaryCatalog){
  const seasons=Object.entries(providers).map(([leagueId,clubs])=>{
    const def=leagueDefinition(leagueId);
    if(!leagueCanRecruit(def)||!Array.isArray(clubs)||clubs.length!==def.clubCount)throw Error("Unaudited market opening provider: "+leagueId);
    return {leagueId,clubs:worldClubList(clubs)};
  });
  const membership=buildLeagueMembership(seasons,id=>leagueCanRecruit(leagueDefinition(id)));
  for(const club of membership.keys())if(primaryCatalog?.leagueFor(club))throw Error("Market club duplicates world membership: "+club);
  return Object.freeze({
    leagueIds:()=>seasons.map(s=>s.leagueId),
    clubs:()=>[...membership.keys()].sort((a,b)=>a.localeCompare(b,"en-GB")),
    leagueFor:club=>leagueDefinition(membership.get(worldCanonicalClub(club))),
    clubsFor:id=>[...membership].filter(([,leagueId])=>leagueId===id).map(([club])=>club).sort((a,b)=>a.localeCompare(b,"en-GB")),
  });
}
function worldSeasonYear(year){
  if(!Number.isInteger(year)||year<2026||year>2039)throw Error("Invalid world season year");
  return year;
}
// Stable fixture identity independent of date, order, rescheduling or display code.
function worldFixtureKey(leagueId,year,home,away){
  if(!worldLeagueDefinition(leagueId))throw Error("Unknown fixture league");
  const clubs=worldClubList([home,away]);
  return JSON.stringify([leagueId,worldSeasonYear(year),...clubs]);
}
// Version 1 deliberately stores only the primary-league identity. The detailed
// primary competition remains authoritative in opening/league and clock.
function careerWorldMetadata(leagueId,opening){
  if(!worldLeagueIsPlayable(leagueId))throw Error("Unsupported managed league");
  return {version:1,primaryLeagueId:leagueId,year:worldSeasonYear(opening.year??2026)};
}
function restoreCareerWorld(save,catalog){
  const managed=save.managedClub??"Manchester United";
  const def=catalog.leagueFor(managed);
  if(!def)throw Error("Unknown managed league");
  const expected=careerWorldMetadata(def.id,save.opening);
  if(Object.hasOwn(save,"world")){
    const field=save.world;
    if(!field||typeof field!=="object"||Array.isArray(field)
      ||Object.keys(field).length!==3||field.version!==expected.version
      ||field.primaryLeagueId!==expected.primaryLeagueId||field.year!==expected.year)
      throw Error("Unsupported or inconsistent career world");
  }
  return expected;
}
// Compatibility adapter for the existing promotion shortcut. Only the managed
// top flight is active; last season's relegated clubs are labelled as second
// tier. These are not simulated or counted as a second-division season.
function managedWorldMembership(leagueId,opening){
  const def=worldLeagueDefinition(leagueId);
  const primary={leagueId,clubs:opening.table.map(row=>row[0])};
  const relegated=opening.relegated??[];
  return buildWorldMembership([primary,...(def.secondTier&&relegated.length?[{leagueId:def.secondTier,clubs:relegated}]:[])]);
}
// Pure double round-robin (one draw per league). Inject randomness and a date
// resolver; a 46-round league will need a different calendar, not a 38-week copy.
// Preserve the legacy shuffle/rotation and number/order of RNG calls.
function worldRoundRobin(clubs,random,roundDate){
  worldClubList(clubs);
  if(clubs.length<2||clubs.length%2!==0)throw Error("Expected an even club count");
  const rotation=clubs.slice();
  for(let index=rotation.length-1;index>0;index--){
    const other=Math.floor(random()*(index+1));
    [rotation[index],rotation[other]]=[rotation[other],rotation[index]];
  }
  const firstLeg=[];
  for(let round=0;round<rotation.length-1;round++){
    firstLeg.push(Array.from({length:rotation.length/2},(_,index)=>{
      const pair=[rotation[index],rotation[rotation.length-1-index]];
      return (index===0?round%2:index%2)?pair.reverse():pair;
    }));
    rotation.splice(1,0,rotation.pop());
  }
  return [...firstLeg,...firstLeg.map(round=>round.map(([home,away])=>[away,home]))]
    .flatMap((round,index)=>{
      const date=roundDate(index);
      return round.map(([home,away])=>[date,home,away]);
    });
}
function worldOpeningStandings(table){
  return new Map(table.map(([club,played,wins,draws,losses,gf,ga,points])=>
    [club,{club,played,wins,draws,losses,gf,ga,points}]));
}
