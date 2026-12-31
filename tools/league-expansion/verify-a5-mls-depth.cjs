#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=path.resolve(__dirname,'../../data/league-expansion'),report=path.join(dir,'mls-depth-review-a5.json'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'mls-depth-'));
try{
 const out=path.join(tmp,'review.json');execFileSync(process.execPath,[path.join(__dirname,'draft-a5-mls-depth.cjs'),out]);assert.deepEqual(fs.readFileSync(out),fs.readFileSync(report));
 const d=JSON.parse(fs.readFileSync(report)),current=JSON.parse(fs.readFileSync(path.join(dir,'ratings-values-a5-terms.json'))),keys=new Set(current.players.map(p=>p.personKey));
 assert.equal(d.active,false);assert.equal(d.status,'PROPOSED-NOT-APPLIED');assert.equal(Object.keys(d.clubs).length,30);
 assert.deepEqual(d.summary,{rated:530,officialRetainedNameHints:180,performanceRows:33,proposed:31,proposedGK:23,conditionalRights:2,publishedSalaryMatches:31,proposedSalaryMatches:29,afterProposals:561,underTwoGKBefore:12,underTwoGKIfApproved:2,over20Before:1,over20IfApproved:4,otherHints:147});
 assert.deepEqual(d.rows.filter(r=>r.rightsReview).map(r=>r.name).sort(),['Paul Walters','Stanislav Lapkes']);
 assert.equal(new Set(d.rows.map(r=>r.personKey)).size,33);
 for(const r of d.rows){assert(!keys.has(r.personKey));assert.equal(r.recruit,false);assert.equal(r.contractExpiry,null);assert.equal(r.overallConfidence,'editorial-review-required');assert(r.retentionSource.startsWith('https://'));assert(r.performance.source.startsWith('https://'));if(r.historicalWageReference){assert.equal(r.historicalWageReference.currentWage,false);assert.equal(r.historicalWageReference.capCharge,false);assert.equal(r.historicalWageReference.asOf,'2026-10-09');}}
 assert.deepEqual(Object.entries(d.clubs).filter(([,c])=>c.ratedGK+c.proposedGK<2).map(([club])=>club).sort(),['D.C. United','LAFC']);
 assert.equal(d.additionalPriorityCases.length,2);
 console.log('A5 MLS depth review: byte replay, provenance, rights holds, inactive proposals and coverage verified.');
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
