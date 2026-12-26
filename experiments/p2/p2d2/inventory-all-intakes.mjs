/** Inventory the real-player paths outside the already audited domestic catalogue.
 * Pinned source files in p2-source, no production mutation. */
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
import {fold} from '../opening-evidence-index.mjs';
const [source='p2-source',candidate='p2-work/p2c4/P2C4-opening-candidate.json',out='p2-work/p2d2']=process.argv.slice(2);
const ctx=vm.createContext({});vm.runInContext('const europeanScouting=[];',ctx);
for(const name of ['league-world.js','league-rosters.js','league-data.js','la-liga-data.js','continental-league-data.js','second-tier-data.js','scouting/la-liga.js','scouting/bundesliga.js','scouting/serie-a.js','scouting/ligue-1.js','club-branding.js','boundary-rosters.js','promotion-rosters.js','la-liga-promotion-rosters.js','simulation-values.js','champions-data.js','europa-data.js','conference-data.js','domestic-cup-data.js','continental-cup-data.js']){
 vm.runInContext(fs.readFileSync(source+'/'+name,'utf8'),ctx,{filename:name});
}
const d=vm.runInContext('({leagueRosters,europeanScouting,secondTierRosters,worldCanonicalClub,worldReserveClub,clubCrestUrls,boundaryRosters,promotionRosters,laLigaPromotionRosters,simulationRosterSnapshot,championsData,europaData,conferenceData,domesticCupData})',ctx);
const key=(club,name)=>fold(d.worldCanonicalClub(club))+':'+fold(name);
const c=JSON.parse(fs.readFileSync(candidate,'utf8'));
const domestic=new Map(c.rows.map(r=>[r.key,r]));assert.equal(domestic.size,4095);
const clubs=new Set(c.rows.map(r=>r.club));assert.equal(clubs.size,142);
const excluded=new Set(c.meta.excludedOpeningPlayers.map(r=>r.key));
const tuple=p=>({id:'espn-'+p[0],name:p[1],position:p[2],birthDate:p[3]});
const euro=Object.fromEntries(Object.entries(Object.assign({},d.championsData.clubs,d.europaData.clubs,d.conferenceData.clubs)).map(([club,data])=>[d.worldCanonicalClub(club),data.players??[]]));
// Exact runtime cup club ID mapping (including crests assigned by European club snapshot).
const aliases=new Map();
for(const [name,url] of Object.entries(d.clubCrestUrls)){
 if(d.worldReserveClub(name))continue;const id=/\/(\d+)\.png$/.exec(url)?.[1];if(id)aliases.set(id,name);
}
for(const [name,sp] of Object.entries(Object.assign({},d.championsData.clubs,d.europaData.clubs,d.conferenceData.clubs))){
 if(!aliases.has(String(sp.id)))aliases.set(String(sp.id),d.worldCanonicalClub(name));
}
const cupMap=new Map();
for(const co of Object.values(d.domesticCupData))for(const club of Object.values(co.clubs)){
 const name=d.worldCanonicalClub(aliases.get(club.id)??club.name);aliases.set(club.id,name);
 if(!cupMap.has(name)||club.players?.length)cupMap.set(name,(club.players??[]).map(tuple));
}
const cup=Object.fromEntries(cupMap);
const paths={'cpu-snapshot':d.simulationRosterSnapshot.squads,'boundary':d.boundaryRosters,'promotion-eng':d.promotionRosters,'promotion-esp':d.laLigaPromotionRosters,'european-fallback':euro,'domestic-cup-fallback':cup};
const perPath={},alternates=[],rawUnknown=[],all=[];
const compile=(cl,p,source)=>({key:key(cl,p.name),club:d.worldCanonicalClub(cl),name:p.name,position:p.position,birth:p.birthDate||null,source,id:p.id??null,tmId:p.transfermarktId??(String(p.id??'').startsWith('tm-')?String(p.id).slice(3):null),espnId:String(p.id??'').startsWith('espn-')?String(p.id).slice(5):null,aliases:[],evidence:{current:{status:'unknown'},historical:{status:'unknown'}}});
for(const [kind,rosters] of Object.entries(paths)){
 let n=0,matched=0,explicitlyExcluded=0,coveredUnknown=0,outside=0;
 for(const [club,players] of Object.entries(rosters))for(const p of players){
  if(!p.name)continue;n++;
  const x=compile(club,p,kind),r=domestic.get(x.key);all.push({...x,rawClub:club});
  if(r){matched++;continue;}
  if(excluded.has(x.key)){explicitlyExcluded++;continue;}
  if(clubs.has(x.club)){coveredUnknown++;alternates.push(x);}else{outside++;rawUnknown.push(x);}
 }
 perPath[kind]={clubs:Object.keys(rosters).length,rows:n,matched,explicitlyExcluded,coveredClubUnknown:coveredUnknown,outsideClub:outside};
}
// Effective outside-club paths in marketExternalRoster or cupRosterFor;
// choose same priority as runtime. Some competition aliases are intentionally
// ambiguous and remain distinct here until reconciled by exact identity.
const active=new Map();
for(const [kind,rosters] of Object.entries({'boundary':d.boundaryRosters,'promotion-eng':d.promotionRosters,'promotion-esp':d.laLigaPromotionRosters,'european-fallback':euro,'domestic-cup-fallback':cup})){
 for(const [club,ps] of Object.entries(rosters)){
  const name=d.worldCanonicalClub(club);
  if(clubs.has(name)||active.has(name)||!ps.length)continue;
  active.set(name,ps.map(p=>compile(name,p,kind)));
 }
}
const outsideRows=[...active.values()].flat();
const duplicates=[...outsideRows.reduce((m,r)=>(m.set(r.key,(m.get(r.key)??0)+1),m),new Map())].filter(([k,n])=>n>1);
const altUnique=[...new Map(alternates.slice().reverse().map(r=>[r.key,r])).values()];
const allAltBySource=Object.fromEntries(Object.keys(paths).map(s=>[s,alternates.filter(r=>r.source===s)]));
const summary={asOf:c.meta.cutoff,coveredDomesticClubs:clubs.size,coveredDomesticRows:domestic.size,perPath,
 activeOutsideClubs:active.size,activeOutsideRows:outsideRows.length,activeOutsideUniqueKeys:new Set(outsideRows.map(r=>r.key)).size,
 outsideDuplicateKeys:duplicates,alternateCoveredClubUnknownUnique:altUnique.length,activeOutsideBySource:Object.fromEntries([...new Set(outsideRows.map(r=>r.source))].map(s=>[s,{clubs:new Set(outsideRows.filter(r=>r.source===s).map(r=>r.club)).size,rows:outsideRows.filter(r=>r.source===s).length}])),
 activeOutsideCoverage:[...active].map(([club,rows])=>({club,source:rows[0].source,rows:rows.length,keepers:rows.filter(r=>r.position==='GK').length})).sort((a,b)=>a.rows-b.rows),
 note:'Inventory source rows, not verified new players. Alias and duplicate identities require resolution.'};
fs.writeFileSync(out+'/intake-inventory-summary.json',JSON.stringify(summary,null,2)+'\n');
fs.writeFileSync(out+'/external-source-rows.json',JSON.stringify({meta:{asOf:c.meta.cutoff,scope:'effective outside-club raw source identities'},rows:outsideRows},null,2)+'\n');
fs.writeFileSync(out+'/alternate-covered-club-rows.json',JSON.stringify(altUnique,null,2)+'\n');
fs.writeFileSync(out+'/alternate-covered-club-by-source.json',JSON.stringify(allAltBySource,null,2)+'\n');
fs.writeFileSync(out+'/all-intake-source-rows.json',JSON.stringify({meta:{asOf:c.meta.cutoff},rows:all},null,2)+'\n'); console.log(JSON.stringify(summary.perPath,null,2));
