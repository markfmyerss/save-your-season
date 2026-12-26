/** Re-rate exact candidate rows, not original live roster or unrelated players. */
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {assessOpeningEvidence} from '../opening-evidence-policy.mjs';
import {estimateOpeningV2} from '../p2c2/opening-rating-v2-candidate.mjs';
import {validDate} from '../opening-evidence-index.mjs';
const [candidateFile, evidenceFile, reviewedFile, decisionsFile, outDir]=process.argv.slice(2);
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const write=(f,v)=>fs.writeFileSync(outDir+'/'+f,JSON.stringify(v,null,2)+'\n');
const [c,e,reviewed,d]=[candidateFile,evidenceFile,reviewedFile,decisionsFile].map(read);
const {asOf,rows:decisions}=d;assert.equal(asOf,c.meta.cutoff);assert.equal(asOf,e.meta.asOf);
const by=new Map(decisions.map(r=>[r.key,r]));assert.equal(by.size,6);
const target=new Map(e.rows.map(r=>[r.key,r]));const log=[];
const priorAdmitted=new Set(reviewed.map(r=>r.key));
const rows=c.rows.map(r=>{
 const x=by.get(r.key);if(!x)return r;
 assert.equal(r.name,x.oldName);assert.equal(r.birth,x.oldBirth);assert.equal(r.position,x.oldPosition);
 assert.ok(!r.anchorReason&&!priorAdmitted.has(r.key)&&x.birth!==r.birth&&validDate(x.birth)&&x.birth<asOf);
 assert.ok(x.identitySources.every(u=>u.startsWith('https://'))&&x.seniorProof.source.startsWith('https://')&&x.seniorProof.evidence);
 const old=target.get(r.key);assert.ok(old);assert.equal(old.birth,x.oldBirth);assert.equal(old.position,x.oldPosition);
 const q={...structuredClone(old),name:x.name,position:x.position,birth:x.birth,fullName:x.fullName,
  originalPosition:r.position,originalBirth:r.birth,originalName:r.name,
  // Clear provider-derived identity facts, especially mismatched prices and history.
  bundledValue:null,modeledValue:true,undatedValue:false,sourceValue:null,history:null,
  historicalMatch:'reviewed-old-archive-rejected',espnId:null,tmId:x.verifiedTransfermarktId??null,
  seasonRosterMatch:'reviewed-club-profile',recentSelection:null,currentUsage:null,aliases:[],
  birthEvidence:{source:x.identitySources[0],corroboration:x.identitySources.slice(1),date:asOf,match:'reviewed-club-profile'}};
 delete q.seasonRosterIdentity;delete q.seasonPerformance;
 const u=x.currentLeague;
 assert.ok(u&&u.source.startsWith('https://')&&[u.appearances,u.starts,u.minutes].every(n=>Number.isInteger(n)&&n>=0)&&u.starts<=u.appearances&&u.minutes<=u.appearances*90);
 q.currentUsage={source:u.source,match:'reviewed-club-profile',windowStart:'2026-08-01',windowEnd:null,asOf,minutes:u.minutes,appearances:u.appearances,starts:u.starts,coverage:'Published current-league total observed at review cutoff; no cup or reserve minutes mixed in.'};
 q.evidence=assessOpeningEvidence(q,asOf);
 const estimate=estimateOpeningV2(q,asOf);
 assert.equal(estimate.releaseHold,false);assert.equal(estimate.normalizedEur,null);
 const output={...r,name:x.name,position:x.position,birth:x.birth,...estimate,delta:estimate.overall-r.old,modeledValue:true,valuationEur:null,valuationDate:null,
  currentStarts:u.starts,currentMinutes:u.minutes,currentAppearances:u.appearances,priorMinutes:null,participationConfidence:q.evidence.participationConfidence,sourceEvidenceBand:q.evidence.band,identityMatch:q.seasonRosterMatch};
 log.push({key:r.key,original:{name:r.name,birth:r.birth,position:r.position,overall:r.overall,espnId:old.espnId,archiveTmId:old.history?.tmId??null,valuationEur:r.valuationEur},
  corrected:{name:x.name,fullName:x.fullName,birth:x.birth,position:x.position,overall:estimate.overall,age:estimate.age,confidence:estimate.confidence,uncertainty:estimate.uncertainty,verifiedTransfermarktId:x.verifiedTransfermarktId??null},
  evidence:q.evidence,seniorProof:x.seniorProof,identitySources:x.identitySources,notes:x.notes});
 target.set(r.key,q);reviewed.push({key:r.key,name:x.name,club:r.club,status:'verified-debut',source:x.seniorProof.source,evidence:x.seniorProof.evidence,verifiedAsOf:asOf,identity:{birth:x.birth,position:x.position,fullName:x.fullName},identityCorrection:true});
 return output;
});
assert.equal(log.length,6);assert.equal(rows.length,4095);assert.equal(new Set(rows.map(r=>r.key)).size,4095);
for(let i=0;i<rows.length;i++)if(!by.has(rows[i].key))assert.deepEqual(rows[i],c.rows[i]);
const provenance={candidateSHA256:hash(candidateFile),evidenceSHA256:hash(evidenceFile),priorReviewSHA256:hash(reviewedFile),decisionsSHA256:hash(decisionsFile),reviewedAsOf:asOf};
write('P2C4-opening-candidate.json',{meta:{...c.meta,scope:'offline P2C4 corrected identity candidate, not production',identityCorrectionOverlay:provenance},rows});
write('P2C4-evidence.json',{meta:{...e.meta,version:'opening-evidence-p2c4',furtherIdentityOverlay:provenance},rows:e.rows.map(r=>target.get(r.key))});
write('P2C4-reviewed-debuts.json',reviewed);
write('P2C4-correction-log.json',log);
console.log(JSON.stringify(log.map(x=>({key:x.key,birth:x.corrected.birth,position:x.corrected.position,old:x.original.overall,new:x.corrected.overall,confidence:x.corrected.confidence})),null,2));
