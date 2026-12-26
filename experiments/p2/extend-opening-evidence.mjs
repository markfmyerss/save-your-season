/** P2B2: verified current-season appearance evidence from public ESPN team roster feed.
 * Offline reducer. The manifest ties IDs to original source clubs. Raw feed not committed.
 * node extend-opening-evidence.mjs P2B1-evidence.json teams.json roster-cache output.json
 */
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import crypto from 'node:crypto';
import {fold,validDate,providerId} from './opening-evidence-index.mjs';
const [input,manifest,cache,output]=process.argv.slice(2);
assert.ok(input&&manifest&&cache&&output,'Need evidence, manifest, cache, output');
const original=JSON.parse(fs.readFileSync(input,'utf8'));
assert.equal(original.meta.version,'opening-evidence-p2b1');
const rows=structuredClone(original.rows),date=original.meta.asOf;
assert.ok(validDate(date));assert.equal(date,'2026-12-26','Team manifest is dated 2026-12-26');
const teams=JSON.parse(fs.readFileSync(manifest,'utf8'));
assert.equal(teams.length,102);
const names={'eng.2':'2026-27 English League Championship','esp.2':'2026-27 Spanish LALIGA 2',
 'ger.1':'2026-27 German Bundesliga','ita.1':'2026-27 Italian Serie A','fra.1':'2026-27 French Ligue 1'};
const statMap=a=>{
 const s=a.statistics?.splits;
 if(s?.type!=='total')return null;
 const stats=s.categories?.flatMap(c=>c.stats??[])??[];
 const counts=new Map();
 for(const field of ['appearances','subIns']){
  const entries=stats.filter(x=>x.name===field);
  if(entries.length!==1||!Number.isInteger(entries[0].value)||entries[0].value<0)return null;
  counts.set(field,entries[0].value);
 }
 const appearances=counts.get('appearances'),subIns=counts.get('subIns');
 return subIns<=appearances?{appearances,subIns,starts:appearances-subIns}:null;
};
// Small set of directly reported role-relevant counts. Keep them outside
// participation confidence; no fabricated rates from appearances, no added match ability.
function performanceMap(a,position){
 const categories=a.statistics?.splits?.categories??[];
 const stats=categories.flatMap(c=>c.stats??[]);
 const fields={goals:'totalGoals',assists:'goalAssists',shots:'totalShots',shotsOnTarget:'shotsOnTarget',
  ...(position==='GK'?{saves:'saves',goalsConceded:'goalsConceded'}:{})};
 const result={};
 for(const [key,source] of Object.entries(fields)){
  const found=stats.filter(x=>x.name===source);
  result[key]=found.length===1&&Number.isInteger(found[0].value)&&found[0].value>=0?found[0].value:null;
 }
 if(result.shots!==null&&result.shotsOnTarget!==null&&result.shotsOnTarget>result.shots)result.shotsOnTarget=null;
 return result;
}
const dateOfBirth=a=>{const v=a.dateOfBirth?.slice(0,10);return validDate(v)?v:null};
const teamRef=(ref,id)=>typeof ref==='string'&&new RegExp('/teams/'+id+'(?:\\?|$)').test(ref);
const leagueRef=(ref,code)=>typeof ref==='string'&&ref.includes('/leagues/'+code+'?');
const seasonRef=(ref,code,id)=>typeof ref==='string'&&ref.includes('/leagues/'+code+'/athletes/'+id+'/seasons');
function rosterMatch(r,athletes){
 const id=r.espnId?String(r.espnId):null;
 const birth=r.birth;
 // If a trusted provider id exists, do not quietly replace it when absent.
 const candidate=id?athletes.filter(a=>String(a.id)===id):athletes.filter(a=>{
  const aliases=[a.displayName,a.fullName,a.firstName+' '+a.lastName].map(fold).filter(Boolean);
  const ourNames=[r.name,...(r.aliases??[])].map(fold);
  return ourNames.some(x=>aliases.includes(x));
 });
 if(!candidate.length)return {status:'not-reported',record:null};
 const compatible=candidate.filter(a=>!birth||!dateOfBirth(a)||birth===dateOfBirth(a));
 if(!compatible.length)return {status:'conflicting-birth',record:null};
 if(!id&&birth){
  const exact=compatible.filter(a=>dateOfBirth(a)===birth);
  if(exact.length===1)return {status:'club-name-birth',record:exact[0]};
  if(exact.length>1)return {status:'ambiguous',record:null};
 }
 if(compatible.length!==1)return {status:'ambiguous',record:null};
 return {status:id?'provider-id':'club-name',record:compatible[0]};
}
const audit=[],proposed=new Map();
for(const team of teams){
 const entry={league:team.league,club:team.club,id:team.id,expectedRecord:team.record};
 const file=path.join(cache,team.code+'-'+team.id+'.json');
 const roster=rows.filter(r=>r.league===team.league&&r.club===team.club);
 assert.ok(roster.length>=11,team.club);
 if(!fs.existsSync(file)){audit.push({...entry,status:'cache-unavailable'});continue;}
 const raw=fs.readFileSync(file,'utf8'),j=JSON.parse(raw);
 const day=j.timestamp?.slice(0,10),record=j.team?.recordSummary;
 const statsRecord=String(record??'').match(/^(\d+)-(\d+)-(\d+)$/)?.slice(1).map(Number);
 const earlier=team.record.split('-').map(Number);
 const total=statsRecord?.reduce((a,b)=>a+b,0);
 Object.assign(entry,{reportedRecord:record,day,timestamp:j.timestamp,sha256:crypto.createHash('sha256').update(raw).digest('hex')});
 if(j.status!=='success'||!validDate(day)||day>date||day!=='2026-12-26'||
 String(j.team?.id)!==team.id||j.season?.year!==2026||j.season?.displayName!==names[team.code]||
 ![names[team.code],'Regular Season','2026-27 Ligue 1'].includes(j.season?.name)||!Array.isArray(j.athletes)||!statsRecord||
 statsRecord.some((v,i)=>v<earlier[i])||total<team.played||total>team.maxPlayed){
  audit.push({...entry,status:'unverified-team-season-or-record'});continue;
 }
 const athletes=j.athletes;
 if(new Set(athletes.map(a=>String(a.id))).size!==athletes.length){
  audit.push({...entry,status:'duplicate-source-ids'});continue;
 }
 Object.assign(entry,{status:'verified',sourceRows:athletes.length,played:total,matched:0,withUsage:0,explicitZero:0,recoveredBirth:0,rejected:0,notReported:0,withoutStats:0,sourceContextMismatch:0});
 for(const r of roster){
  const m=rosterMatch(r,athletes);r.seasonRosterMatch=m.status;
  if(!m.record){
   if(m.status==='not-reported')entry.notReported++;else entry.rejected++;
   continue;
  }
  const a=m.record;
  if(!providerId(a.id,'espn')){entry.rejected++;r.seasonRosterMatch='invalid-provider-id';continue;}
  if(!teamRef(a.defaultTeam?.$ref,team.id)||!leagueRef(a.defaultLeague?.$ref,team.code)||!seasonRef(a.seasons?.$ref,team.code,a.id)){
   entry.sourceContextMismatch++;r.seasonRosterMatch='source-context-mismatch';continue;
  }
  const counts=statMap(a);
  const eligible=counts&&counts.appearances<=total&&counts.starts<=total;
  proposed.set(r.key,{r,a,status:m.status,counts:eligible?counts:null,team,entry,day,total});
 }
 audit.push(entry);
}
// A provider id can represent only one opening registration. Reject every
// conflicting proposed match rather than choosing based on traversal order.
const idIndex=new Map();
for(const candidate of proposed.values()){
 const list=idIndex.get(String(candidate.a.id))??[];list.push(candidate);idIndex.set(String(candidate.a.id),list);
}
for(const p of proposed.values()){
 const {r,a,status,counts,team,entry,day,total}=p;
 if(idIndex.get(String(a.id)).length>1){entry.rejected++;r.seasonRosterMatch='duplicate-opening-provider-id';continue;}
 entry.matched++;
 // Birth information from exact source id or an exact unambiguous same-club
 // full/display name, but current usage remains labeled according to match quality.
 if(!r.birth&&dateOfBirth(a)){
  r.birth=dateOfBirth(a);r.birthEvidence={source:'espn-season-roster',match:status,date:day};entry.recoveredBirth++;
 }
 r.seasonRosterIdentity={espnId:String(a.id),match:status,date:day};
 if(!counts){entry.withoutStats++;continue;}
 assert.ok(r.currentUsage===null,'Do not overwrite existing PL/La Liga minutes');
 r.currentUsage={source:'espn-season-roster',match:status,windowStart:'2026-08-01',windowEnd:null,asOf:day,
  minutes:null,...counts,reportedClubFixtures:total,
  coverage:'league season totals at retrieval; may include prior club; starts=appearances-subIns; not an availability rate'};
 r.seasonPerformance={source:'espn-season-roster',match:status,asOf:day,
  ...performanceMap(a,r.position),coverage:'source counts only; no estimated per-90 or defensive quality; same league season window as appearances'};
 entry.withUsage++;entry.explicitZero+=Number(counts.appearances===0);
}
const stat=(a,p)=>a.filter(p).length;
function summarize(a){
 const modeled=a.filter(r=>r.modeledValue);
 const historical=r=>!!(r.history?.priorValue||r.history?.priorUsage.length);
 // Positive participation in current season counts as individual evidence;
 // zero indicates a verified record, not positive evidence of ability.
 const positive=r=>r.currentUsage?.minutes>0||r.currentUsage?.appearances>0||r.currentUsage?.starts>0;
 return {players:a.length,withCurrentParticipation:stat(a,r=>!!r.currentUsage),positiveCurrentParticipation:stat(a,positive),
 currentReportedMinutes:stat(a,r=>Number.isInteger(r.currentUsage?.minutes)),currentReportedStarts:stat(a,r=>Number.isInteger(r.currentUsage?.starts)),
 currentExplicitZero:stat(a,r=>!!r.currentUsage&&(r.currentUsage.appearances===0||r.currentUsage.minutes===0)),
 currentESPN:stat(a,r=>r.currentUsage?.source==='espn-season-roster'),roleCountsReported:stat(a,r=>!!r.seasonPerformance),birthKnown:stat(a,r=>!!r.birth),
 recoveredBirthESPN:stat(a,r=>r.birthEvidence?.source==='espn-season-roster'),modeled:modeled.length,
 modeledWithHistorical:stat(modeled,historical),modeledWithPositiveCurrent:stat(modeled,positive),
 modeledWithAnyEvidence:stat(modeled,r=>historical(r)||positive(r)),modeledStillWithoutEvidence:stat(modeled,r=>!historical(r)&&!positive(r))};
}
const leagueIds=[...new Set(rows.map(r=>r.league))];
const summary={...Object.fromEntries(leagueIds.map(l=>[l,summarize(rows.filter(r=>r.league===l))])),total:summarize(rows)};
const summaryAudit={teams:teams.length,verified:stat(audit,r=>r.status==='verified'),
 matched:audit.reduce((n,r)=>n+(r.matched??0),0),withUsage:audit.reduce((n,r)=>n+(r.withUsage??0),0),
 teamsWithoutSource:audit.filter(r=>r.status!=='verified').map(r=>({club:r.club,league:r.league,status:r.status})),
 rejected:audit.reduce((n,r)=>n+(r.rejected??0),0),sourceContextMismatch:audit.reduce((n,r)=>n+(r.sourceContextMismatch??0),0),
 notReported:audit.reduce((n,r)=>n+(r.notReported??0),0),withoutStats:audit.reduce((n,r)=>n+(r.withoutStats??0),0)};
for(const r of rows){
 const prev=original.rows.find(o=>o.key===r.key);
 assert.ok(prev);assert.equal(r.modeledValue,prev.modeledValue);assert.equal(r.bundledValue,prev.bundledValue);
 assert.deepEqual(r.sourceValue,prev.sourceValue);assert.deepEqual(r.history,prev.history);
 if(prev.currentUsage)assert.deepEqual(r.currentUsage,prev.currentUsage);
}
const meta={...original.meta,version:'opening-evidence-p2b2',espn:{retrieved:date,manifestSHA256:crypto.createHash('sha256').update(fs.readFileSync(manifest)).digest('hex'),...summaryAudit}};
fs.writeFileSync(output,JSON.stringify({meta,summary,audit,rows},null,2));
console.log(JSON.stringify({meta:meta.espn,summary,examples:rows.filter(r=>['Ryan Allsop','Martin Valjent','Stefan Bajčetić','Bukayo Saka','Federico Valverde','Dermot Mee'].includes(r.name)).map(r=>({name:r.name,club:r.club,usage:r.currentUsage,match:r.seasonRosterMatch??null}))},null,2));
