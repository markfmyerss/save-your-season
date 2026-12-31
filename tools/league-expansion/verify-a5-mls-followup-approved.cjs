#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const D=path.resolve(__dirname,'../../data/league-expansion'),d=f=>path.join(D,f),read=f=>JSON.parse(fs.readFileSync(f));
const out=read(d('mls-depth-followup-approved-a5.json')),review=read(d('mls-depth-followup-a5.json'));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'a5-mls-followup-approved-'));
try{
 const f=path.join(tmp,'out.json');execFileSync(process.execPath,[path.join(__dirname,'build-a5-mls-followup-approved.cjs'),f],{stdio:'ignore'});assert.deepEqual(fs.readFileSync(f),fs.readFileSync(d('mls-depth-followup-approved-a5.json')));
 assert.equal(out.active,false);assert.equal(out.releaseApproved,false);assert.equal(out.rows.length,46);
 assert.deepEqual(out.summary,{baseRated:530,priorApprovedSupplement:31,positionApprovedSupplement:49,newApprovedSupplement:46,combinedApprovedSupplement:126,combinedRawRated:656,registrationHeldApprovedRows:126,pendingOwnerApproval:0,otherEvidenceHolds:52,newlyRegisteredOrRecruitable:0});
 assert.deepEqual(new Set(out.rows.map(r=>r.candidateId)),new Set(review.rows.filter(r=>r.proposedRatings).map(r=>r.candidateId)));
 for(const r of out.rows){const p=review.rows.find(p=>p.candidateId===r.candidateId);assert(p?.proposedRatings);assert.deepEqual(r.proposedRatings,p.proposedRatings);assert.equal(r.position,p.position);assert.equal(r.overall,p.proposedRatings.overall);assert.equal(r.potential,p.proposedRatings.potential);assert.equal(r.valueEur,p.proposedRatings.valuation.eur);assert.equal(r.currentRegistrationVerified,false);assert.equal(r.rightsClub,null);assert.equal(r.contractExpiry,null);assert.equal(r.recruit,false);assert.equal(r.releaseApproved,false);}
 console.log('PASS A5 MLS follow-up approvals: exact 46 approved estimates, 126 pooled inactive approvals, 52 other evidence holds, no admissions or rights claims; byte replay.');
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
