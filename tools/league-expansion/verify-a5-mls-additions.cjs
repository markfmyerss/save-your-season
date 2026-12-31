#!/usr/bin/env node
'use strict';
// The current draft = the 1,465-row A5 draft plus exactly the 149 approved MLS
// players, replayed byte-identically and still inactive.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const ROOT=path.resolve(__dirname,'../..'),DIR=path.join(ROOT,'data/league-expansion'),MARKET=path.join(ROOT,'data/market-candidates');
const read=f=>JSON.parse(fs.readFileSync(f)),d=f=>path.join(DIR,f),policy=require(path.join(ROOT,'market-expansion-policy.js'));
const before=read(path.join(MARKET,'expansion-a5-candidate.json')),after=read(path.join(MARKET,'expansion-a5-mls-candidate.json'));
const rows=m=>new Map(Object.values(m.externalPatch.clubs).flat().map(r=>[r.key,r]));
const plain=(m,r)=>{const {holdProfile,...expansion}=r.expansion;return {...r,expansion,holds:m.holdProfiles[holdProfile]};};
const a=rows(before),b=rows(after);assert.equal(a.size,1465);assert.equal(b.size,1614);
for(const [k,r] of a)assert.deepEqual(plain(after,b.get(k)),plain(before,r),k);
const approved=new Map(['','-position','-followup'].flatMap(x=>read(d(`mls-depth${x}-approved-a5.json`)).rows).map(r=>[r.personKey,r]));
for(const c of read(path.join(__dirname,'a5-mls-loan-return-decision.json')).approved)approved.set(c.personKey,{...c,proposedValue:{eur:c.valueEur}});
for(const c of read(path.join(__dirname,'a5-mls-recheck-decision.json')).approved)approved.set(c.personKey,{...c,proposedValue:{eur:c.valueEur}});
let ready=0;
for(const [k,r] of b){if(a.has(k))continue;const p=approved.get(k);assert(p,k);
 assert.equal(r.name,p.name);assert.equal(r.club,p.club);assert.equal(r.overall,p.overall);
 assert.equal(r.expansion.potential,p.potential??p.proposedPotential);assert.equal(r.valueEur,(p.proposedRatings?.valuation??p.proposedValue).eur);
 assert.equal(r.expansion.releaseApproved,false);assert.equal(r.recruit,false);assert.equal(r.expansion.registrationVerified,undefined);
 // Once approved, the club announcement is enough; strict mode still needs the rest.
 const open=structuredClone(r);open.expansion.releaseApproved=true;
 assert.equal(policy.saleReady(open,'labeled-estimate'),true,r.name);assert.equal(policy.saleReady(open,'verified-only'),false);ready++;
}
assert.equal(ready,149);assert.equal(after.releaseApproved,false);assert.equal(after.selectable,false);
for(const k of Object.keys(before.clubFinance)){const x={...before.clubFinance[k]},y={...after.clubFinance[k]};
 for(const f of ['ratedCount','nonLoanRatedValueGbpMillions']){delete x[f];delete y[f];}assert.deepEqual(y,x,k);}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'a5m-'));
try{
 const go=(script,file,env={})=>{const out=path.join(tmp,path.basename(file));execFileSync(process.execPath,[path.join(__dirname,script),out],{cwd:ROOT,stdio:'ignore',env:{...process.env,...env}});assert(fs.readFileSync(out).equals(fs.readFileSync(file)),'replay '+path.basename(file));};
 go('apply-a5-mls-additions.cjs',d('ratings-values-a5-mls.json'));
 go('build-a4a.cjs',d('finance-a5-mls.json'),{EXPANSION_RATINGS:'ratings-values-a5-mls.json'});
 go('build-a4c.cjs',path.join(MARKET,'expansion-a5-mls-candidate.json'),{EXPANSION_RATINGS:'ratings-values-a5-mls.json',EXPANSION_FINANCE:'finance-a5-mls.json',EXPANSION_CANDIDATE:'p2-market-expansion-a5-mls-candidate',EXPANSION_LOANS:'a5-loan-terms-full.json',EXPANSION_CONTRACT_MONTHS:'approved',EXPANSION_PRICE_DECISIONS:'a5-price-decision.json'});
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
for(const f of ['index.html','career.html','p2-opening-catalogue.js'])assert(!/expansion-a5-mls|ratings-values-a5/.test(fs.readFileSync(path.join(ROOT,f),'utf8')),f);
console.log('PASS A5 MLS additions: 149 approved players added, 1,465 earlier rows and all budgets unchanged, byte replay, inactive.');
