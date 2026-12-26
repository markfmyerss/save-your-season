/** Produce team manifest from pinned opening catalogue. */
import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';
const root=process.argv[2]??'.';
const ctx=vm.createContext({});vm.runInContext('const europeanScouting=[];',ctx);
for(const f of ['second-tier-data.js','continental-league-data.js','scouting/bundesliga.js','scouting/serie-a.js','scouting/ligue-1.js'])
 vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
const d=vm.runInContext('({secondTierClubBranding,secondTierLeagueData,europeanScouting,continentalLeagueData})',ctx);
const codes={'championship':'eng.2','segunda-division':'esp.2','bundesliga':'ger.1','serie-a':'ita.1','ligue-1':'fra.1'};
const teams=[];
// Verified from ESPN's esp.2 league teams list on 2026-12-26. Branding IDs
// represent parent-club crests, not these reserve teams' statistical identities.
const statisticalIdOverride={'RC Celta Fortuna':'131858','Real Sociedad II':'20983'};
const maxPlayed=(league,club,played,data)=>played+data.fixtures.filter(([date,home,away])=>date<='2026-12-26'&&(home===club||away===club)).length;
for(const [league,data] of Object.entries(d.secondTierLeagueData)){
 for(const [club,played,w,drew,l] of data.table){
  const id=statisticalIdOverride[club]??d.secondTierClubBranding[club][3];teams.push({league,club,code:codes[league],id:String(id),played,maxPlayed:maxPlayed(league,club,played,data),record:[w,drew,l].join('-')});
 }
}
for(const l of d.europeanScouting)for(const c of l.clubs){
 const [club,played,w,drew,loss]=d.continentalLeagueData[l.key].table.find(t=>t[0]===c.name);
 teams.push({league:l.key,club,code:codes[l.key],id:String(c.crestId),played,maxPlayed:maxPlayed(l.key,club,played,d.continentalLeagueData[l.key]),record:[w,drew,loss].join('-')});
}
if(teams.length!==102||teams.some(t=>!/^\d+$/.test(t.id)||!t.code)||new Set(teams.map(t=>t.code+':'+t.id)).size!==teams.length)throw Error('Invalid teams');
console.log(JSON.stringify(teams,null,2));
