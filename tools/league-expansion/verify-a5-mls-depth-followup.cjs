#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const D=path.resolve(__dirname,'../../data/league-expansion'),read=f=>JSON.parse(fs.readFileSync(f)),d=f=>path.join(D,f);
const a=read(d('mls-depth-approved-a5.json')),b=read(d('mls-depth-followup-a5.json')),prior=read(d('mls-depth-review-a5.json')),candidate=read(path.resolve(D,'../market-candidates/expansion-a5-candidate.json'));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'a5-mls-depth-next-'));
try{
 const p=path.join(tmp,'a.json'),q=path.join(tmp,'b.json');execFileSync(process.execPath,[path.join(__dirname,'build-a5-mls-depth-followup.cjs'),p,q],{stdio:'ignore'});
 assert.deepEqual(fs.readFileSync(p),fs.readFileSync(d('mls-depth-approved-a5.json')));assert.deepEqual(fs.readFileSync(q),fs.readFileSync(d('mls-depth-followup-a5.json')));
 assert.equal(a.active,false);assert.equal(a.releaseApproved,false);assert.equal(a.rows.length,31);assert.equal(b.active,false);assert.equal(b.rows.length,147);
 const base=Object.values(candidate.externalPatch.clubs).flat(),keys=new Set(base.map(r=>r.key)),tm=new Set(base.filter(r=>r.tm).map(r=>String(r.tm)));
 assert.equal(base.length,1465);
 for(const r of a.rows){assert(!keys.has(r.personKey));assert(!r.tmId||!tm.has(String(r.tmId)));keys.add(r.personKey);if(r.tmId)tm.add(String(r.tmId));assert.equal(r.recruit,false);assert.equal(r.releaseApproved,false);assert.equal(r.currentRegistrationVerified,false);assert.equal(r.contractExpiry,null);assert.equal(r.rightsClub,null);const old=prior.rows.find(p=>p.personKey===r.personKey);assert(old&&!old.rightsReview);for(const k of ['overall','proposedPotential','proposedValue','historicalWageReference','performance'])assert.deepEqual(r[k],old[k]);}
 assert.equal(keys.size,1496);assert.equal(base.filter(r=>r.expansion.leagueId==='mls').length+a.rows.length,561);
 assert.deepEqual(b.summary.counts,{'performance-evidence-ready-for-rating-review':46,'position-review':54,'rights-registration-review':38,'identity-review':5,'specific-evidence-hold':4});
 assert.equal(b.summary.anyPositivePerformanceEvidence,107);assert.equal(b.summary.newIndividualPerformanceEvidence,54);assert.equal(b.summary.archivedEspnAppearanceEvidence,59);assert.equal(b.summary.preliminaryOverall,46);
 assert.deepEqual(new Set(b.rows.map(r=>r.candidateId)),new Set(Object.values(prior.clubs).flatMap(c=>c.otherHints.map(r=>r.candidateId))));
 const proposals=b.rows.filter(r=>r.proposedRatings);assert.equal(proposals.length,46);
 for(const r of b.rows){assert.equal(r.recruit,false);assert.equal(r.contractExpiry,null);assert.equal(r.currentRegistrationVerified,false);if(r.proposedRatings){assert.equal(r.status,'performance-evidence-ready-for-rating-review');assert(!keys.has(r.personKey));assert(!r.tmId||!tm.has(String(r.tmId)));keys.add(r.personKey);if(r.tmId)tm.add(String(r.tmId));assert(r.newPerformanceEvidence||r.espnEvidence);assert(r.proposedRatings.potential>=r.proposedRatings.overall);assert(r.proposedRatings.valuation.eur>0);assert.equal(r.proposedRatings.confidence,'editorial-review-required');}else assert.equal(r.preliminaryOverall,null);}
 assert.equal(keys.size,1542);
 assert.equal(b.rows.find(r=>r.name==='David Mimbang').status,'rights-registration-review');assert.equal(b.rows.find(r=>r.name==='Rubén Ramos Jr.').status,'rights-registration-review');
 assert(!b.rows.find(r=>r.name==='Hugo Picard').proposedRatings);assert(!b.rows.find(r=>r.name==='Grant Leveille').proposedRatings);
 console.log('PASS A5 MLS follow-up: exact 147 leads, 31 approved inactive supplement, 46 new proposals, collisions/holds/contracts/recruitment and byte replay.');
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
