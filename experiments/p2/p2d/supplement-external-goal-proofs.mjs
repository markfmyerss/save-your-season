/** Positive-only supplement from already checked-in verified senior UEFA reports. */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {fold,validDate} from '../opening-evidence-index.mjs';
const [source='p2-source',dir='p2-work/p2d']=process.argv.slice(2);
const read=n=>JSON.parse(fs.readFileSync(dir+'/'+n+'.json','utf8'));
const write=(n,v)=>fs.writeFileSync(dir+'/'+n+'.json',JSON.stringify(v,null,2)+'\n');
const input=read('external-audit-input'),audit=read('external-archive-debut-audit');
const rows=input.rows,cutoff=audit.meta.asOf;
const canonical=vm.runInNewContext(fs.readFileSync(source+'/league-world.js','utf8')+'\nworldCanonicalClub');
const index=new Map(), byKey=new Map(rows.map(r=>[r.key,r]));
assert.equal(byKey.size,rows.length);
for(const r of rows){
 if(!r.espnId)continue;
 const key=[fold(canonical(r.club)),r.espnId,fold(r.name)].join(':');
 if(!index.has(key))index.set(key,[]);index.get(key).push(r);
}
const existing=new Set(audit.confirmed.map(r=>r.key)),pending=new Set(audit.pending.map(r=>r.key));
assert.equal(existing.size+pending.size,rows.length);
let finals=0,reports=0;
const proofs=new Map();
for(const [file,variable,competition] of [['champions-data.js','championsData','UEFA Champions League'],['europa-data.js','europaData','UEFA Europa League'],['conference-data.js','conferenceData','UEFA Conference League']]){
 const d=vm.runInNewContext(fs.readFileSync(source+'/'+file,'utf8')+'\n'+variable);
 for(const [date,home,away,id,hg,ag] of d.real){
  if(!validDate(date)||date>cutoff||!Number.isInteger(hg)||!Number.isInteger(ag)||hg<0||ag<0)continue;
  finals++;const report=d.reports?.[id];if(!Array.isArray(report)||report.length>hg+ag)continue;
  reports++;
  for(const [club,...credited] of report){
   if(![home,away].some(n=>fold(canonical(n))===fold(canonical(club))))continue;
   for(const [i,person] of credited.entries()){
    if(!person?.[0]||!person?.[1]||i>1)continue;
    const match=index.get([fold(canonical(club)),String(person[0]),fold(person[1])].join(':'))??[];
    if(match.length!==1)continue;
    const r=match[0];if(!pending.has(r.key))continue;
    const old=proofs.get(r.key);
    if(old&&old.date<=date)continue;
    proofs.set(r.key,{key:r.key,name:r.name,club:r.club,source:'checked-in ESPN senior UEFA final match report',competition,date,gameId:String(id),espnId:String(person[0]),role:i===0?'scorer':'assist',sourceUrl:'https://www.espn.com/soccer/match/_/gameId/'+id,method:'exact ESPN ID, name and same participating club; final score; goal or assist credit'});
   }
  }
 }
}
// Domestic cup snapshot has separately structured goal/assist rows. Match by
// exact source team ID -> canonical club, completed competitive match and player ID.
const cupContext=vm.createContext({});
vm.runInContext('const europeanScouting=[];',cupContext);
for(const file of ['league-world.js','club-branding.js','domestic-cup-data.js'])vm.runInContext(fs.readFileSync(source+'/'+file,'utf8'),cupContext);
const cup=vm.runInContext('({domesticCupData,clubCrestUrls,worldCanonicalClub,worldReserveClub})',cupContext);
const cupClubIds=new Map();
for(const [name,url] of Object.entries(cup.clubCrestUrls)){
 if(cup.worldReserveClub(name))continue;
 const id=/\/(\d+)\.png$/.exec(url)?.[1];if(id)cupClubIds.set(id,name);
}
for(const data of Object.values(cup.domesticCupData))for(const club of Object.values(data.clubs))cupClubIds.set(String(club.id),cup.worldCanonicalClub(cupClubIds.get(String(club.id))??club.name));
let cupFinals=0,cupReports=0;
const euroProofs=proofs.size;
for(const [kind,data] of Object.entries(cup.domesticCupData))for(const match of Object.values(data.rounds).flat()){
 const {id,date,home,away,hg,ag,events}=match;
 if(!validDate(date)||date>cutoff||!Number.isInteger(hg)||!Number.isInteger(ag)||hg<0||ag<0)continue;
 cupFinals++;
 if(!Array.isArray(events)||events.length>hg+ag)continue;
 cupReports++;
 for(const event of events){
  if(![home,away].map(String).includes(String(event.team)))continue;
  const club=cupClubIds.get(String(event.team));if(!club)continue;
  for(const [role,person] of [['scorer',event.scorer],['assist',event.assist]]){
   if(!person?.[0]||!person?.[1])continue;
   const hits=index.get([fold(canonical(club)),String(person[0]),fold(person[1])].join(':'))??[];
   if(hits.length!==1)continue;
   const r=hits[0];if(!pending.has(r.key)||proofs.has(r.key))continue;
   proofs.set(r.key,{key:r.key,name:r.name,club:r.club,source:'checked-in ESPN senior domestic cup final match report',competition:kind,date,gameId:String(id),espnId:String(person[0]),role,sourceUrl:'https://www.espn.com/soccer/match/_/gameId/'+id,method:'exact ESPN ID, name and same participating club; final score; goal or assist credit'});
  }
 }
}
const all=new Set([...existing,...proofs.keys()]);const remaining=audit.pending.filter(r=>!all.has(r.key));
const byClub=new Map(),bySource={};
for(const r of rows){
 const club=byClub.get(r.club)??{club:r.club,source:r.source,rows:0,confirmed:0,keepers:0};club.rows++;if(all.has(r.key)){club.confirmed++;if(r.position==='GK')club.keepers++;}byClub.set(r.club,club);
 const s=bySource[r.source]??={rows:0,archiveConfirmed:0,additionalGoalProof:0,unverified:0};s.rows++;if(existing.has(r.key))s.archiveConfirmed++;else if(proofs.has(r.key))s.additionalGoalProof++;else s.unverified++;
}
const summary={asOf:cutoff,rawRows:rows.length,clubs:byClub.size,archiveConfirmed:existing.size,UEFAVerifiedFinals:finals,UEFAReports:reports,newUEFAProofs:euroProofs,domesticCupFinals:cupFinals,domesticCupReports:cupReports,newCupProofs:proofs.size-euroProofs,newPositiveProofs:proofs.size,positiveCombined:all.size,unverified:remaining.length,clubsBelow11Or2GK:[...byClub.values()].filter(x=>x.confirmed<11||x.keepers<2).length,bySource,coverage:[...byClub.values()],note:'Positive data only. The unresolved rows are not confirmed pre-debut; eligibility gate not ready for outside clubs.'};
assert.equal(all.size+remaining.length,rows.length);
write('external-goal-proofs',[...proofs.values()].sort((a,b)=>a.key.localeCompare(b.key)));
write('external-audit-summary',summary);
write('external-unverified',remaining);
console.log(JSON.stringify({...summary,coverage:undefined},null,2));
