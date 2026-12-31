#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const D=path.resolve(__dirname,'../../data/league-expansion'),d=f=>path.join(D,f),read=f=>JSON.parse(fs.readFileSync(f));
const out=read(d('mls-depth-position-review-a5.json')),prior=read(d('mls-depth-followup-a5.json')),approved=read(d('mls-depth-approved-a5.json')),base=read(path.resolve(D,'../market-candidates/expansion-a5-candidate.json'));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'a5-mls-position-'));
try{
 const f=path.join(tmp,'out.json');execFileSync(process.execPath,[path.join(__dirname,'build-a5-mls-position-review.cjs'),f],{stdio:'ignore'});
 assert.deepEqual(fs.readFileSync(f),fs.readFileSync(d('mls-depth-position-review-a5.json')));
 assert.equal(out.active,false);assert.equal(out.releaseApproved,false);
 assert.deepEqual(out.summary,{reviewed:54,positionAndRatingProposals:49,positionStillHeld:5,additionalCompetitiveEvidence:3,priorPendingProposals:46,totalPendingProposals:95,otherOutstandingHolds:47,totalOutstandingHolds:52,approvedInactiveRawRated:561,possibleRawRatedIfApprovedAndAdmitted:656});
 const originals=prior.rows.filter(r=>r.status==='position-review');assert.equal(out.rows.length,originals.length);assert.deepEqual(new Set(out.rows.map(r=>r.candidateId)),new Set(originals.map(r=>r.candidateId)));
 const keys=new Set(Object.values(base.externalPatch.clubs).flat().map(r=>r.key));
 for(const r of [...approved.rows,...prior.rows.filter(r=>r.proposedRatings)]){assert(!keys.has(r.personKey));keys.add(r.personKey);}
 for(const r of out.rows){
  const p=originals.find(p=>p.candidateId===r.candidateId);
  for(const k of ['personKey','birthDate','tmId','club','positionSources','espnEvidence','newPerformanceEvidence','flags','identityState'])assert.deepEqual(r[k],p[k]);
  assert.equal(r.recruit,false);assert.equal(r.releaseApproved,false);assert.equal(r.currentRegistrationVerified,false);assert.equal(r.contractExpiry,null);assert.equal(r.rightsClub,null);
  if(r.proposedRatings){assert(!keys.has(r.personKey));keys.add(r.personKey);assert(r.espnEvidence||r.newPerformanceEvidence||r.additionalPerformance);assert.equal(r.status,'proposed-position-rating-not-applied');assert(r.proposedRatings.potential>=r.proposedRatings.overall);assert(r.proposedRatings.valuation.eur>0);assert.equal(r.proposedRatings.confidence,'editorial-review-required');}
  else{assert.equal(r.status,'position-still-held');assert.equal(r.positionResolution.proposedPosition,null);}
 }
 assert.equal(keys.size,1591);
 assert.deepEqual(out.rows.filter(r=>!r.proposedRatings).map(r=>r.name),['Josh-Duc Nteziryayo','Johan Gómez','Oscar Avilez','Tiago','Hassani Dotson']);
 console.log('PASS A5 MLS position review: all 54 roles, 49 unapproved proposals, five holds, no identity overlap or admission, byte replay.');
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
