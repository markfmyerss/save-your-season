#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const D=path.resolve(__dirname,'../../data/league-expansion'),d=f=>path.join(D,f),read=f=>JSON.parse(fs.readFileSync(f)),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const files=[d('mls-depth-position-review-a5.json'),path.join(__dirname,'a5-mls-position-decision.json'),d('mls-depth-approved-a5.json'),d('mls-depth-followup-a5.json'),path.resolve(D,'../market-candidates/expansion-a5-candidate.json')];
const [review,decision,prior,followup,candidate]=files.map(read);
assert.equal(decision.proposalSha256,sha(files[0]));assert.equal(review.active,false);assert.equal(candidate.releaseApproved,false);assert.equal(prior.active,false);assert.equal(prior.rows.length,31);assert.equal(followup.rows.filter(r=>r.proposedRatings).length,46);
const base=Object.values(candidate.externalPatch.clubs).flat(),keys=new Set(base.map(r=>r.key)),tm=new Set(base.filter(r=>r.tm).map(r=>String(r.tm)));
const distinct=r=>{assert(!keys.has(r.personKey),r.name);assert(!r.tmId||!tm.has(String(r.tmId)),r.name);keys.add(r.personKey);if(r.tmId)tm.add(String(r.tmId));};
for(const r of [...prior.rows,...followup.rows.filter(r=>r.proposedRatings)])distinct(r);
const proposed=review.rows.filter(r=>r.proposedRatings);
assert.equal(proposed.length,49);assert.equal(decision.approved.length,49);
const rows=proposed.map((r,i)=>{
 const a=decision.approved[i],p=r.proposedRatings;
 assert.deepEqual(a,{personKey:r.personKey,candidateId:r.candidateId,name:r.name,club:r.club,position:r.positionResolution.proposedPosition,overall:p.overall,potential:p.potential,valueEur:p.valuation.eur});
 assert.equal(r.currentRegistrationVerified,false);assert.equal(r.recruit,false);assert.equal(r.releaseApproved,false);assert.equal(r.priorLoan,null);distinct(r);
 return {...r,originalPosition:r.position,position:a.position,overall:a.overall,potential:a.potential,valueEur:a.valueEur,status:'owner-approved-rated-supplement-registration-held',statusNote:'Owner approved exact proposed role, rating, potential and valuation; independent registration/rights checks are still required.',approval:decision.decidedOn,overallConfidence:'owner-approved-editorial-estimate',contractExpiry:null,rightsClub:null,currentRegistrationVerified:false,recruit:false,releaseApproved:false};
});
const baseMls=base.filter(r=>r.expansion.leagueId==='mls').length;
assert.equal(baseMls,530);
const summary={baseRated:baseMls,priorApprovedSupplement:31,newApprovedSupplement:49,combinedApprovedSupplement:80,combinedRawRated:610,registrationHeldApprovedRows:80,pendingOwnerApproval:46,otherEvidenceHolds:52,possibleRawRatedIfPendingApprovedAndAdmitted:656,newlyRegisteredOrRecruitable:0};
const out={schema:1,active:false,releaseApproved:false,status:'APPROVED-POSITION-RATINGS-INACTIVE-SUPPLEMENT',inputs:Object.fromEntries(files.map(f=>[path.basename(f),sha(f)])),summary,rows};
fs.writeFileSync(process.argv[2]??d('mls-depth-position-approved-a5.json'),JSON.stringify(out,null,2)+'\n');console.log(summary);
