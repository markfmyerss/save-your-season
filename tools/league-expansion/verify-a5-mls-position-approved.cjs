#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const D=path.resolve(__dirname,'../../data/league-expansion'),d=f=>path.join(D,f),read=f=>JSON.parse(fs.readFileSync(f));
const out=read(d('mls-depth-position-approved-a5.json')),review=read(d('mls-depth-position-review-a5.json'));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'a5-mls-position-approved-'));
try{
 const f=path.join(tmp,'out.json');execFileSync(process.execPath,[path.join(__dirname,'build-a5-mls-position-approved.cjs'),f],{stdio:'ignore'});assert.deepEqual(fs.readFileSync(f),fs.readFileSync(d('mls-depth-position-approved-a5.json')));
 assert.equal(out.active,false);assert.equal(out.releaseApproved,false);assert.equal(out.rows.length,49);
 assert.deepEqual(out.summary,{baseRated:530,priorApprovedSupplement:31,newApprovedSupplement:49,combinedApprovedSupplement:80,combinedRawRated:610,registrationHeldApprovedRows:80,pendingOwnerApproval:46,otherEvidenceHolds:52,possibleRawRatedIfPendingApprovedAndAdmitted:656,newlyRegisteredOrRecruitable:0});
 for(const r of out.rows){const p=review.rows.find(p=>p.candidateId===r.candidateId);assert(p?.proposedRatings);assert.deepEqual(r.proposedRatings,p.proposedRatings);assert.equal(r.position,p.positionResolution.proposedPosition);assert.equal(r.overall,p.proposedRatings.overall);assert.equal(r.potential,p.proposedRatings.potential);assert.equal(r.valueEur,p.proposedRatings.valuation.eur);assert.equal(r.currentRegistrationVerified,false);assert.equal(r.rightsClub,null);assert.equal(r.contractExpiry,null);assert.equal(r.recruit,false);assert.equal(r.releaseApproved,false);}
 console.log('PASS A5 MLS position approvals: exact 49 approved estimates, 80 pooled inactive approvals, 46 still pending, no admissions or rights claims; byte replay.');
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
