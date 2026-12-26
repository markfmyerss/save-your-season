/** Offline overlay on the frozen evidence. Existing production roster remains untouched. */
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';
import {estimateOpeningV2} from './opening-rating-v2-candidate.mjs';
import {assessOpeningEvidence} from '../opening-evidence-policy.mjs';
import {validDate} from '../opening-evidence-index.mjs';
const [input,decisionsFile,auditFile,manifestFile,cache,output,anchorsFile,anchorsOut]=process.argv.slice(2);
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const source=read(input),decisions=read(decisionsFile),audit=read(auditFile),manifest=read(manifestFile),anchors=read(anchorsFile);
const date=source.meta.asOf;assert.equal(date,'2026-12-26');assert.equal(source.meta.version,'opening-evidence-p2b2');assert.equal(hash(manifestFile),audit.meta.manifestSHA256);
const originalHolds=source.rows.filter(r=>estimateOpeningV2(r,date).releaseHold);assert.equal(originalHolds.length,40);
assert.equal(new Set(decisions.map(d=>d.key)).size,originalHolds.length);assert.deepEqual(decisions.map(d=>d.key).sort(),originalHolds.map(r=>r.key).sort());
const decisionsMap=new Map(decisions.map(d=>[d.key,d]));const outputLog=[];
const espnOwners=new Map(source.rows.filter(r=>r.seasonRosterIdentity?.espnId).map(r=>[r.seasonRosterIdentity.espnId,r.key]));
const positionMap={G:'GK',D:'DEF',M:'MID',F:'FWD'};
function recoveredUsage(r,d){
 if(!d.candidateEspnId)return null;
 const t=manifest.find(t=>t.club===r.club&&t.league===r.league);assert.ok(t,r.key);
 const a=audit.teams.find(a=>a.id===t.id&&a.club===t.club&&a.league===t.league);assert.equal(a.status,'verified');
 const file=path.join(cache,t.code+'-'+t.id+'.json');assert.equal(hash(file),a.sha256);
 const j=read(file);assert.equal(j.timestamp.slice(0,10),date);assert.equal(String(j.team.id),t.id);assert.equal(j.season.year,2026);
 const matched=j.athletes.filter(a=>String(a.id)===d.candidateEspnId);assert.equal(matched.length,1);
 const p=matched[0];assert.equal(p.dateOfBirth?.slice(0,10),d.birth);
 // Only re-admit when position, team, competition, season and provider ID all agree.
 if(positionMap[p.position?.abbreviation]!==d.position)return null;
 const context=p.defaultTeam?.$ref?.includes('/teams/'+t.id+'?') && p.defaultLeague?.$ref?.includes('/leagues/'+t.code+'?') && p.seasons?.$ref?.includes('/leagues/'+t.code+'/athletes/'+p.id+'/seasons');
 if(!context||espnOwners.has(d.candidateEspnId)&&espnOwners.get(d.candidateEspnId)!==r.key)return null;
 const stats=p.statistics?.splits;if(stats?.type!=='total')return null;
 const counts=stats.categories.flatMap(c=>c.stats??[]);
 function num(key){const x=counts.filter(x=>x.name===key);return x.length===1&&Number.isInteger(x[0].value)&&x[0].value>=0?x[0].value:null;}
 const apps=num('appearances'),subs=num('subIns');if(apps===null||subs===null||subs>apps||apps>a.played)return null;
 espnOwners.set(d.candidateEspnId,r.key);
 return {source:'espn-season-roster',match:'club-name-birth',windowStart:'2026-08-01',windowEnd:null,asOf:date,minutes:null,appearances:apps,subIns:subs,starts:apps-subs,reportedClubFixtures:a.played,coverage:'Verified team, league, provider ID and independently reconciled DOB/position; season totals may include prior club'};
}
const rows=source.rows.map(r=>{
 const d=decisionsMap.get(r.key);if(!d)return r;
 assert.equal(d.oldBirth,r.birth);assert.equal(d.oldPosition,r.position);assert.equal(d.name,r.name);assert.ok(d.sources.length&&d.note&&d.reviewedAsOf===date);
 if(d.status==='hold'){outputLog.push({key:r.key,status:'hold',reason:d.note});return r;}
 if(d.status==='excluded'){
  assert.equal(d.decisionAuthority,'user');assert.equal(d.birth,null);assert.equal(d.position,null);
  assert.ok(!anchors.some(a=>a.key===r.key),'Cannot silently exclude an editorial anchor');
  outputLog.push({key:r.key,name:r.name,club:r.club,league:r.league,oldPosition:r.position,oldBirth:r.birth,status:'excluded',authority:d.decisionAuthority,reason:d.note});
  return null; // Explicit exact-key exclusion, not a fabricated replacement rating.
 }
 assert.equal(d.status,'reconciled');assert.ok(validDate(d.birth)&&d.birth<=date&&Object.values(positionMap).includes(d.position));
 const q=structuredClone(r);q.originalPosition=r.position;q.originalBirth=r.birth;q.birth=d.birth;q.position=d.position;
 // Archive evidence is NOT reconstructed or reattached after a DOB change.
 if(r.birth!==d.birth||r.historicalMatch==='conflicting-birth'){q.history=null;q.historicalMatch='reviewed-archive-excluded';}
 if(q.history&&d.priorArchiveBirth&&d.priorArchiveBirth!==d.birth){q.history=null;q.historicalMatch='reviewed-archive-excluded';}
 let recovered=null;
 if(r.seasonRosterMatch==='conflicting-birth'){
  q.espnId=null;q.seasonRosterMatch='reviewed-source-rejected';q.currentUsage=null;delete q.seasonRosterIdentity;delete q.seasonPerformance;
  recovered=recoveredUsage(r,d);
  if(recovered){q.currentUsage=recovered;q.espnId=d.candidateEspnId;q.seasonRosterMatch='club-name-birth';q.seasonRosterIdentity={espnId:d.candidateEspnId,match:'club-name-birth',date};}
 }
 q.birthEvidence=d.decisionAuthority==='user'?{source:'user-directed resolution',corroboration:d.sources,date,match:'user-approved-dob'}:{source:d.sources[0],corroboration:d.sources.slice(1),date,match:'reviewed-club-profile'};
 q.evidence=assessOpeningEvidence(q,date);
 assert.equal(estimateOpeningV2(q,date).releaseHold,false);
 outputLog.push({key:r.key,status:'reconciled',...(d.decisionAuthority?{authority:d.decisionAuthority}:{}),oldBirth:r.birth,birth:q.birth,oldPosition:r.position,position:q.position,archiveExcluded:!!r.history&&!q.history,seasonUsageRecovered:!!recovered,starts:recovered?.starts??null});
 return q;
}).filter(r=>r!==null);
assert.equal(rows.length,source.rows.length-outputLog.filter(x=>x.status==='excluded').length);
const overlayAnchors=anchors.map(a=>{const d=decisionsMap.get(a.key);if(!d||d.status==='hold')return a;assert.notEqual(d.status,'excluded');assert.equal(a.birth,d.oldBirth);assert.equal(a.position,d.oldPosition);return {...a,birth:d.birth,position:d.position};});
assert.deepEqual(anchors.map(a=>[a.key,a.overall]),overlayAnchors.map(a=>[a.key,a.overall]));
fs.writeFileSync(output,JSON.stringify({...source,meta:{...source.meta,version:'opening-evidence-p2c2',identityOverlay:{originalSHA256:hash(input),decisionsSHA256:hash(decisionsFile),auditSHA256:hash(auditFile),reviewedAsOf:date,decisions:outputLog}},rows},null,2)+'\n');
fs.writeFileSync(anchorsOut,JSON.stringify(overlayAnchors,null,2)+'\n');console.log(JSON.stringify(outputLog,null,2));
