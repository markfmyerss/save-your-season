// Reproducible December 2026 source snapshot. Only real played scores are imported.
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import {fileURLToPath} from "node:url";
const root=path.dirname(fileURLToPath(import.meta.url));
const source=process.argv[2]??path.join(root,"../source");
const read=f=>fs.readFileSync(path.join(root,f),"utf8");
const raw=f=>fs.readFileSync(path.join(source,f),"utf8");
const ctx=vm.createContext({});vm.runInContext("const europeanScouting=[]",ctx);
for(const f of ["league-rosters.js","promotion-rosters.js","la-liga-promotion-rosters.js","domestic-cup-data.js",...["la-liga","bundesliga","serie-a","ligue-1"].map(id=>"scouting/"+id+".js")])vm.runInContext(read(f),ctx);
const {leagueRosters,promotionRosters,laLigaPromotionRosters,domesticCupData,europeanScouting}=vm.runInContext("({leagueRosters,promotionRosters,laLigaPromotionRosters,domesticCupData,europeanScouting})",ctx);
const nameKey=s=>s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const csv=file=>raw(file).trim().split(/\r?\n/).slice(1).map(line=>line.split(","));
const totals=Object.fromEntries(`Wolverhampton Wanderers|267.2
West Ham United|253.6
Burnley|214.6
Stoke City|138.5
Southampton|127.8
Middlesbrough|124.9
Sheffield United|116.6
Birmingham City|114.6
Derby County|110
Watford|108.7
Norwich City|102.1
Swansea City|95
Charlton Athletic|81.4
Queens Park Rangers|80.5
Blackburn Rovers|76.4
Wrexham|76
Portsmouth|75.1
Millwall|73.7
West Bromwich Albion|72.5
Preston North End|63.1
Bristol City|60.6
Bolton Wanderers|54.4
Cardiff City|53.7
Lincoln City|46.7
Mallorca|71.3
Girona|59.9
Almería|54.1
Leganés|41.9
Las Palmas|40.2
Real Valladolid|34.3
Real Oviedo|33.6
Sporting Gijón|30.9
Cádiz|29.4
Castellón|24.2
Eibar|24.1
Granada|23.9
Burgos|22.3
Albacete|22.1
Tenerife|17.1
Córdoba|15.8
FC Andorra|15
Eldense|13.2
RC Celta Fortuna|12.8
CD Sabadell|12.8
Ceuta|11.8
Real Sociedad II|11.1`.split("\n").map(s=>{const [name,value]=s.split("|");return [name,+value]}));
const finalRound=`Albacete|Cádiz
Almería|Mallorca
Ceuta|Burgos
Córdoba|Sporting Gijón
Eibar|Girona
Granada|Eldense
Leganés|Real Sociedad II
Real Oviedo|FC Andorra
CD Sabadell|Castellón
Tenerife|RC Celta Fortuna
Real Valladolid|Las Palmas`.split("\n").map(s=>["2027-06-06",...s.split("|")]);
const data={},rosters={},branding={},audit=[];
const aliases={"Real Oviedo":["Real Oviedo"],"Mallorca":["Mallorca","RCD Mallorca"],"RC Celta Fortuna":["Celta de Vigo"],"Real Sociedad II":["Real Sociedad"],"Ceuta":["Ceuta","AD Ceuta"],"CD Sabadell":["CD Sabadell","Sabadell"],"FC Andorra":["FC Andorra","Andorra"],"Sporting Gijón":["Sporting Gijón","Sporting de Gijón"],"Eldense":["Eldense","CD Eldense"],"Castellón":["Castellón","CD Castellón"],"Córdoba":["Córdoba","Córdoba CF"],"Burgos":["Burgos","Burgos CF"],"Albacete":["Albacete","Albacete Balompié"]};
const reserves=Object.fromEntries(raw("reserves.txt").trim().split(/\n\s*\n/).map(group=>{const [club,...rows]=group.split("\n");return [club,rows.map(r=>{const [name,position,birthDate]=r.split("|");return {id:"reserve-"+nameKey(club)+"-"+birthDate+"-"+nameKey(name),name,position,birthDate}})]}));
const owner=new Map(),byId=new Map();
function register(p,club){const key=nameKey(p.name);if(!owner.has(key))owner.set(key,[]);owner.get(key).push({club,birthDate:p.birthDate});for(const id of [p.id,p.transfermarktId&&"tm-"+p.transfermarktId].filter(Boolean))byId.set(id,club);}
for(const [club,players] of Object.entries(leagueRosters))for(const p of players)register(p,club);
for(const l of europeanScouting)for(const c of l.clubs)for(const [tid,name,position,birthDate] of c.players)register({transfermarktId:tid,name,birthDate},c.name);
for(const [id,dir,count] of [["championship","ENG_2_championship",24],["segunda-division","ESP_2_segunda-division",22]]){
  const realResults=csv(dir+"-results.csv").map(r=>[r[1],r[3],r[4],+r[5],+r[6]]);
  const fixtures=csv(dir+"-fixtures.csv").map(r=>[r[1],r[3],r[4]]);
  const pairs=new Set([...realResults,...fixtures].map(r=>JSON.stringify(r.slice(1,3))));
  if(id==="segunda-division")for(const row of finalRound)if(!pairs.has(JSON.stringify(row.slice(1,3))))fixtures.push(row);
  const all=[...realResults,...fixtures],clubs=[...new Set(all.flatMap(r=>r.slice(1,3)))].sort((a,b)=>a.localeCompare(b,"en"));
  if(clubs.length!==count||all.length!==count*(count-1)||new Set(all.map(r=>JSON.stringify(r.slice(1,3)))).size!==all.length||all.some(r=>r[1]===r[2]||!/^\d{4}-\d{2}-\d{2}$/.test(r[0]))||realResults.some(r=>!r.slice(3).every(n=>Number.isInteger(n)&&n>=0)))throw Error("Bad fixtures "+id);
  const table=clubs.map(c=>[c,0,0,0,0,0,0,0]),map=new Map(table.map(r=>[r[0],r]));
  for(const [,h,a,hg,ag] of realResults)for(const [c,gf,ga] of [[h,hg,ag],[a,ag,hg]]){const r=map.get(c);r[1]++;r[gf>ga?2:gf===ga?3:4]++;r[5]+=gf;r[6]+=ga;r[7]+=gf>ga?3:gf===ga?1:0;}
  fixtures.sort((a,b)=>a[0].localeCompare(b[0]));
  data[id]={table,fixtures,realResults};
  const cups=id==="championship"?["fa","carabao"]:["copa"];
  for(const club of clubs){
    const names=aliases[club]??[club],candidates=cups.flatMap(k=>Object.values(domesticCupData[k].clubs)).filter(c=>names.some(n=>nameKey(n)===nameKey(c.name)));
    const match=candidates.find(c=>c.players?.length)??candidates[0];
    const existing=promotionRosters[club]??laLigaPromotionRosters[club];
    let players=existing??reserves[club]??match?.players?.map(([id,name,position,birthDate])=>({id:"espn-"+id,name,position,birthDate}));
    if(!players?.length||!totals[club])throw Error("Missing source "+club+" matched "+JSON.stringify(candidates.map(c=>[c.name,c.players?.length])));
    if(!match&&reserves[club]){const parent=europeanScouting[0].clubs.find(c=>names.includes(c.name));if(parent)branding[club]=[club==="RC Celta Fortuna"?"CFO":"RSB",parent.color,parent.accent,parent.crestId];}
    else if(match)branding[club]=[match.code,match.color,match.accent,match.id];
    if(!branding[club])throw Error("Missing brand "+club);
    if(reserves[club])branding[club][0]=club==="RC Celta Fortuna"?"CFO":"RSB";
    players=players.filter(p=>{
      const matches=owner.get(nameKey(p.name))??[];
      const previous=byId.get(p.id)??byId.get(p.transfermarktId&&"tm-"+p.transfermarktId)??matches.find(o=>o.birthDate===p.birthDate||(!o.birthDate||!p.birthDate)&&!(club==="Bolton Wanderers"&&p.name==="Ben Davies"))?.club;
      if(previous){audit.push({club,name:p.name,keptAt:previous});return false;}register(p,club);return true;
    }).map(p=>({...p,archiveKey:id}));
    const known=players.reduce((n,p)=>n+(p.valueEur??0),0);
    const weight=p=>{let hash=0;for(const c of p.id)hash=(hash*31+c.charCodeAt(0))>>>0;const age=2026-Number(p.birthDate?.slice(0,4)||2001);return (age<20?.45:age>32?.65:1)*(0.55+(hash%100)/100);};
    const unknown=players.filter(p=>!(p.valueEur>0)),sum=unknown.reduce((n,p)=>n+weight(p),0);
    const budget=Math.max(totals[club]*1e6-known,totals[club]*1e6*.12);
    for(const p of unknown){p.valueEur=Math.max(50000,Math.round(budget*weight(p)/sum/50000)*50000);p.modeledValue=true;}
    if(players.length<15||["GK","DEF","MID","FWD"].some(pos=>!players.some(p=>p.position===pos)))throw Error("Incomplete roster "+club+" "+players.length);
    rosters[club]=players;
  }
}
fs.writeFileSync(path.join(root,"second-tier-data.js"),"// Generated by build-second-tier-data.mjs; player values flagged when modeled.\n"+Object.entries({secondTierLeagueData:data,secondTierRosters:rosters,secondTierClubBranding:branding,secondTierSquadValues:totals}).map(([k,v])=>"const "+k+" = "+JSON.stringify(v)+";").join("\n")+"\n");
fs.writeFileSync(path.join(source,"roster-reconciliation.json"),JSON.stringify(audit,null,2)+"\n");
console.log(Object.entries(data).map(([k,v])=>[k,v.realResults.length,v.fixtures.length]),"players",Object.values(rosters).flat().length,"reconciled",audit.length);
