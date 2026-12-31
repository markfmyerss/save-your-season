#!/usr/bin/env node
'use strict';
// An independent, inactive proposal overlay. Never alters earlier approvals or the candidate.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const D=path.resolve(__dirname,'../../data/league-expansion'),d=f=>path.join(D,f),read=f=>JSON.parse(fs.readFileSync(f)),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const files=[d('mls-depth-followup-a5.json'),d('mls-depth-approved-a5.json'),d('mls-a2c.json'),d('identity-reconciliation-a2d.json'),path.resolve(D,'../market-candidates/expansion-a5-candidate.json'),path.join(__dirname,'a5-mls-position-evidence.json')];
const [prior,approved,cohort,reconciliation,candidate,evidence]=files.map(read);
const {model,age}=require('./a5-model.cjs'),{valuation}=require('./a5-mls-depth-valuation.cjs');
assert.equal(candidate.releaseApproved,false);assert.equal(approved.active,false);
const held=prior.rows.filter(r=>r.status==='position-review'),byName=new Map(held.map(r=>[r.name,r]));
assert.equal(held.length,54);assert.equal(byName.size,54);assert.equal(evidence.rows.length,54);
const originals=new Map(cohort.players.map(r=>[r.candidateId,r])),people=new Map(reconciliation.people.map(r=>[r.personKey,r]));
const base=Object.values(candidate.externalPatch.clubs).flat();
const keys=new Set(base.map(r=>r.key)),tm=new Set(base.filter(r=>r.tm).map(r=>String(r.tm)));
function distinct(r){assert(!keys.has(r.personKey),r.name);assert(!r.tmId||!tm.has(String(r.tmId)),r.name);keys.add(r.personKey);if(r.tmId)tm.add(String(r.tmId));}
for(const r of [...approved.rows,...prior.rows.filter(r=>r.proposedRatings)])distinct(r);
const seen=new Set();
const rows=evidence.rows.map(e=>{
 const p=byName.get(e.name);assert(p,e.name);assert(!seen.has(p.candidateId));seen.add(p.candidateId);
 const o=originals.get(p.candidateId),person=people.get(p.personKey);assert(o&&person);
 assert.equal(o.name,p.name);assert.equal(o.birthDate,p.birthDate);assert.equal(o.club,p.club);assert.equal(person.registeredClub,p.club);assert.equal(person.identityState,'exact-source-identity');
 assert(!person.loan&&!p.priorLoan&&!o.official.onLoan&&!o.official.playerStatuses.includes('Loaned Out'));assert(!person.existingKeys.length&&!person.possibleNameOnlyKeys.length);
 assert(e.source.startsWith('https://'));assert(e.note.length>10);
 const extra=e.additionalPerformance??null;
 if(extra){assert(extra.source.startsWith('https://')&&Number.isInteger(extra.appearances)&&extra.appearances>0&&extra.minutes>0);}
 let proposedRatings=null;
 if(e.position!==null){
  assert(['DEF','MID','FWD'].includes(e.position));assert(Number.isInteger(e.overall)&&e.overall>=55&&e.overall<=80);
  assert(p.espnEvidence||p.newPerformanceEvidence||extra,'No competitive evidence: '+e.name);
  distinct(p);
  const identity={personKey:p.personKey,leagueId:'mls',club:p.club,position:e.position,age:age(p.birthDate),overall:e.overall};
  const dated=o.datedValuation?{date:o.datedValuation.date,eur:Number(o.datedValuation.market_value_in_eur)}:null;
  proposedRatings={overall:e.overall,potential:Math.round(model.careerPotentialOverall(e.overall,identity.age,e.position,p.personKey,{})),valuation:valuation(identity,dated),datedValue:dated,confidence:'editorial-review-required'};
 }else assert.equal(e.overall,null);
 return {...p,originalStatus:p.status,positionResolution:{proposedPosition:e.position,source:e.source,note:e.note},additionalPerformance:extra,proposedRatings,preliminaryOverall:e.overall,status:proposedRatings?'proposed-position-rating-not-applied':'position-still-held',statusNote:proposedRatings?'Provisional broad role and editorial estimates; owner approval and independent current registration/rights evidence still required.':'Conflicting role or missing participation; no rating proposed.',currentRegistrationVerified:false,contractExpiry:null,rightsClub:null,recruit:false,releaseApproved:false};
});
assert.equal(seen.size,held.length);
const proposed=rows.filter(r=>r.proposedRatings).length;
const summary={reviewed:rows.length,positionAndRatingProposals:proposed,positionStillHeld:rows.length-proposed,additionalCompetitiveEvidence:rows.filter(r=>r.additionalPerformance).length,priorPendingProposals:46,totalPendingProposals:46+proposed,otherOutstandingHolds:47,totalOutstandingHolds:47+rows.length-proposed,approvedInactiveRawRated:561,possibleRawRatedIfApprovedAndAdmitted:561+46+proposed};
const out={schema:1,active:false,releaseApproved:false,asOf:evidence.reviewedOn,status:'POSITION-REVIEW-PROPOSALS-NOT-ADMITTED',inputs:Object.fromEntries(files.map(f=>[path.basename(f),sha(f)])),summary,rows};
fs.writeFileSync(process.argv[2]??d('mls-depth-position-review-a5.json'),JSON.stringify(out,null,2)+'\n');console.log(summary);
