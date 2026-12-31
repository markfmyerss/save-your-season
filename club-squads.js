// Read-only roster viewer. Use career-owned rosters rather than the baseline
// market catalogue, so purchases, sales, loans and promoted clubs stay current.
let inspectedClub=null;
function otherSquadClubs(){
  return [...new Set([...standings.keys(),...Object.keys(careerRosters),...Object.keys(leagueRosters),
    ...Object.keys(secondTierRosters),...Object.keys(boundaryRosters),...careerWorldMembership.keys(),...historicalPromotionClubs,...Object.keys(europeanClubData),...europeanClubs.keys(),
    ...careerMarketLeagueCatalog.clubs(),...Object.keys(transferMarketState.externalRosters)].map(marketCanonicalClub))]
    .filter(club=>club!==managedClub&&marketCpuRoster(club).length)
    .sort((a,b)=>a.localeCompare(b,"en-GB"));
}
function otherSquadLeague(club){
  const membership=worldClubLeagueName(club);if(membership)return membership;
  if(standings.has(club))return careerLeagueName;
  if(relegatedClubs.includes(club))return careerSecondTier;
  if(Object.hasOwn(leagueRosters,club))return premierLeagueName;
  return europeanClubs.get(club)?.league??marketClubLeague(club);
}
function otherSquadRoster(club){
  const roster=marketCpuRoster(club);
  const unique=new Map();
  for(const p of roster){
    if(!p?.name)continue;
    const key=fitnessIdentity(p,club);
    if(!unique.has(key))unique.set(key,p);
  }
  return [...unique.values()];
}
function otherSquadRoute(club){return "#squad/clubs/"+encodeURIComponent(club);}
function otherSquadProfileRecords(club){
  const profiles=new Map();
  for(const player of marketPlayers){
    if(currentMarketClub(player)!==club)continue;
    const key=transferNameKey(player.name);
    if(!player.fictional)profiles.set(key,profiles.has(key)?null:player);
    if(player.fictional&&player.fitnessIdentityKey)profiles.set("academy:"+player.fitnessIdentityKey,player);
    if(player.transfermarktId)profiles.set("tm:"+player.transfermarktId,player);
  }
  return profiles;
}
function otherSquadProfile(player,profiles){
  if(player.fictional)return profiles.get("academy:"+player.fitnessIdentityKey);
  const record=(transfermarktIdentity(player)&&profiles.get("tm:"+transfermarktIdentity(player)))??profiles.get(transferNameKey(player.name));
  return record&&sameLoanPlayer(player,record)?record:null;
}
function renderOtherSquads(requested,origin=null){
  const clubs=otherSquadClubs(),select=document.querySelector("#other-squad-club");
  const club=clubs.includes(requested)?requested:clubs.includes(inspectedClub)?inspectedClub:clubs.find(c=>standings.has(c))??clubs[0];
  inspectedClub=club??null;
  document.querySelector("#squad-player-count").textContent=clubs.length+" other clubs";
  const leagueGroups=new Map();for(const team of clubs){const league=otherSquadLeague(team);if(!leagueGroups.has(league))leagueGroups.set(league,[]);leagueGroups.get(league).push(team);}
  select.replaceChildren(...[...leagueGroups.entries()].sort(([a],[b])=>a===careerLeagueName?-1:b===careerLeagueName?1:a.localeCompare(b)).map(([league,teams])=>{
    const group=document.createElement("optgroup");group.label=league;
    group.append(...teams.map(team=>selectOption(team)));return group;
  }));
  select.disabled=!club;select.value=club??"";
  const heading=document.querySelector("#other-squad-identity"),body=document.querySelector("#other-squad-rows"),status=document.querySelector("#other-squad-status");
  heading.hidden=!club;if(!club){body.replaceChildren();status.textContent="No other club rosters are available.";return;}
  const actual=careerWorldMembership.get(club),back=document.querySelector("#other-squad-world-back"),leagueLink=document.querySelector("#other-squad-league-link");
  back.href=worldReturnPath(origin)??"#table/background";leagueLink.hidden=!actual;if(actual)leagueLink.href=worldPath(actual,seasonYear);
  const history=worldClubHistory(club),historySection=document.querySelector("#other-squad-history");historySection.hidden=!history.length;
  document.querySelector("#other-squad-history-list").replaceChildren(...history.map(h=>{const li=document.createElement("li"),a=worldBrowseLink(careerSeasonLabel(h.year)+" · "+worldLeagueDefinition(h.id).name,worldPath(h.id,h.year));li.append(a,document.createTextNode(" #"+h.rank+" · "+h.points+" pts"+(h.current?" · current":" · final")));return li;}));
  const roster=otherSquadRoster(club),profiles=otherSquadProfileRecords(club);
  heading.removeAttribute("style");tlClubStyle(heading,club,"--other-kit");
  heading.replaceChildren(tlCrest(club),tlElement("div","other-squad-name"));
  heading.lastElementChild.append(tlElement("small","",otherSquadLeague(club)),tlElement("strong","",club));
  const date=activeTransferWindow()==="summer"?marketToday():iso(simulationDate);
  const rows=roster.map(player=>{
    const profile=otherSquadProfile(player,profiles);
    return {player,profile,ovr:developmentDisplay(playerImpact(player,club),player.position),age:calculatePlayerAge(valuationBirthDate(player,club),date),
      value:careerValuationEur(player,club)??(profile?careerValuationEur(profile,club):null)};
  });
  const average=rows.length?Math.round(rows.reduce((n,p)=>n+p.ovr,0)/rows.length):0;
  status.textContent=roster.length+" players · "+(average?"Average OVR "+average+" · ":"")+"Current career roster";
  const rank={GK:0,DEF:1,MID:2,FWD:3};
  rows.sort((a,b)=>(rank[a.player.position]??4)-(rank[b.player.position]??4)||b.ovr-a.ovr||a.player.name.localeCompare(b.player.name));
  const number=new Intl.NumberFormat("en-GB",{style:"currency",currency:careerCurrency, currencyDisplay:"narrowSymbol",notation:"compact",maximumFractionDigits:1});
  let group=null;
  const nodes=[];
  for(const {player,profile,ovr,age,value} of rows){
    if(group!==player.position){
      group=player.position;
      const head=document.createElement("tr");head.className="other-squad-group";
      const cell=document.createElement("th");cell.colSpan=5;cell.scope="rowgroup";cell.textContent=({GK:"Goalkeepers",DEF:"Defenders",MID:"Midfielders",FWD:"Forwards"})[group]??"Other";head.append(cell);nodes.push(head);
    }
    const row=document.createElement("tr");
    const name=document.createElement("th");name.scope="row";
    if(profile){const link=document.createElement("a");link.href="#player/"+profile.marketId+"/clubs/"+encodeURIComponent(club)+(worldReturnPath(origin)?"/"+encodeURIComponent(origin):"");link.textContent=player.name;name.append(link);}else name.textContent=player.name;
    row.append(name);
    for(const text of [(reviewedNaturalRoles(player)?marketPositionLabel({...player,club}):specificPositions[primaryPosition(player,club)]?.[0]??positions[player.position]??"—"),age??"—",ovr,value?number.format(careerMoney(value*poundsPerEuro)):"—"]){
      const cell=row.insertCell();cell.textContent=text;
    }
    nodes.push(row);
  }
  body.replaceChildren(...nodes);
}
document.querySelector("#other-squad-club").addEventListener("change",event=>{location.hash=otherSquadRoute(event.target.value)+(worldReturnPath(worldDecode(location.hash.split("/")[3]))?"/"+location.hash.split("/")[3]:"");});
