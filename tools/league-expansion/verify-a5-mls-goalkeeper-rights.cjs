#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const D=path.resolve(__dirname,'../../data/league-expansion'),d=f=>path.join(D,f),read=f=>JSON.parse(fs.readFileSync(f));
const out=read(d('mls-depth-goalkeeper-rights-a5.json')),approved=read(d('mls-depth-approved-a5.json'));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'a5-mls-gk-rights-'));
try{
 const f=path.join(tmp,'out.json');execFileSync(process.execPath,[path.join(__dirname,'build-a5-mls-goalkeeper-rights.cjs'),f],{stdio:'ignore'});assert.deepEqual(fs.readFileSync(f),fs.readFileSync(d('mls-depth-goalkeeper-rights-a5.json')));
 assert.equal(out.active,false);assert.equal(out.releaseApproved,false);
 assert.deepEqual(out.summary,{approvedAdditions:126,approvedKeepersReviewed:23,publicContractCorroborated:23,historicalClassifiedSlots:18,unclassifiedHistoricalSlots:5,actualSprintRegistrationVerified:0,otherApprovedAdditionsPending:103,additionalSpecialCases:4,loanReturnsCorroboratedAwaitingRatingApproval:2,aliasProposal:1,futureEffective:1,newlyAdmitted:0});
 assert.deepEqual(new Set(out.rows.map(r=>r.personKey)),new Set(approved.rows.filter(r=>r.position==='GK').map(r=>r.personKey)));
 for(const r of out.rows){const p=approved.rows.find(p=>p.personKey===r.personKey);assert.deepEqual([r.overall,r.potential,r.valueEur,r.club,r.birthDate],[p.overall,p.proposedPotential,p.proposedValue.eur,p.club,p.birthDate]);assert.equal(r.contractClubPubliclyCorroborated,p.club);}
 for(const r of [...out.rows,...out.extra]){assert.equal(r.currentRegistrationVerified,false);assert.equal(r.contractExpiry,null);assert.equal(r.recruit,false);assert.equal(r.releaseApproved,false);}
 assert.deepEqual(out.rows.filter(r=>!r.observedOfficialRosterCategory).map(r=>r.name),['Connor Dale','Kayne Rizvanovich','Tobias Szewczyk','Pierce Holbrook','Sebastian Conlon']);
 assert.equal(out.extra.find(r=>r.name==='Ethan Scally').effectiveDate,'2027-01-01');assert.equal(out.extra.find(r=>r.name==='Will Mackay').personKeys.length,2);assert(out.extra.every(r=>r.approved===false));
 console.log('PASS A5 keeper rights: all 23 approved keepers, 18 historical slots, five unclassified, two loan-return holds, alias and effective-date hold; no admission, byte replay.');
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
