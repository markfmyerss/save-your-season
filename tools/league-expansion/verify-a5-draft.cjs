#!/usr/bin/env node
'use strict';
// The A5 draft = A3 plus exactly the owner-approved corrections, rebuilt
// byte-identically through finance and candidate, and still inactive.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const ROOT=path.resolve(__dirname,'../..'),DIR=path.join(ROOT,'data/league-expansion'),MARKET=path.join(ROOT,'data/market-candidates');
const read=f=>JSON.parse(fs.readFileSync(f)),d=f=>path.join(DIR,f);
const a3=read(d('ratings-values-a3.json')),a5=read(d('ratings-values-a5.json')),fin=read(d('finance-a5.json')),fin4=read(d('finance-a4a.json')),prop=read(d('rating-proposals-a5.json')),decision=read(path.join(__dirname,'a5-owner-decision.json'));
const cand=read(path.join(MARKET,'expansion-a5-candidate.json'));
const old=new Map(a3.players.map(r=>[r.personKey,r])),proposal=new Map(prop.proposals.map(r=>[r.personKey,r])),held=new Set(decision.held.map(h=>h.personKey));
let changed=0;assert.equal(a5.players.length,1465);assert.equal(a5.active,false);
for(const r of a5.players){
 const o=old.get(r.personKey);
 if(!r.evidence.a5Correction){assert.deepEqual(r,o,r.personKey);continue;}
 changed++;const p=proposal.get(r.personKey);assert(p&&!held.has(r.personKey));
 assert.equal(r.overall,p.proposedOverall);assert.equal(r.potential,p.proposedPotential);assert(r.overall<o.overall);
 assert(p.evidence||r.valuation.eur<=o.valuation.eur,r.name);
 for(const k of ['name','club','birthDate','position','existingKey','loan','contract','rightsClub','recruit'])assert.deepEqual(r[k],o[k]);
}
assert.equal(changed,77);assert.equal(held.size,8);
for(const h of decision.held)assert.equal(a5.players.find(r=>r.personKey===h.personKey).overall,h.keptOverall);
const pending=f=>Object.fromEntries(Object.entries(f.prospectAudit).filter(([,v])=>v.proposedGameEur!==null).map(([k,v])=>[k,v.proposedGameEur]));
assert.deepEqual(pending(fin),pending(fin4),'the nine owner price decisions must not move');
assert.equal(cand.releaseApproved,false);assert.equal(cand.selectable,false);assert.equal(cand.summary.recruitable,0);
const rights=read(d('ratings-values-a5-terms.json'));
const byKey=new Map(rights.players.map(r=>[r.personKey,r]));
const priceDecision=read(path.join(__dirname,'a5-price-decision.json')),priceMap=new Map(priceDecision.approved.map(r=>[r.personKey,r]));assert.equal(priceMap.size,9);assert.equal(cand.summary.pendingPriceProposals,0);
for(const r of Object.values(cand.externalPatch.clubs).flat()){const p=byKey.get(r.key);assert.equal(r.overall,p.overall);assert.equal(r.expansion.potential,p.potential);assert.equal(r.valueEur,priceMap.get(r.key)?.approvedEur??p.valuation.eur);assert.equal(r.expansion.priceProposalPending,false);assert.equal(r.recruit,false);assert.equal(r.club,p.club);assert.equal(r.expansion.rightsClub,p.rightsClub);}
assert.deepEqual(pending(read(d('finance-a5-rights.json'))),pending(fin4),'ownership moves must not change price decisions');
assert.deepEqual(pending(read(d('finance-a5-terms.json'))),pending(fin4),'loans and contract months must not change price decisions');
{const before=new Map(read(d('ratings-values-a5-rights.json')).players.map(r=>[r.personKey,r]));
 for(const r of rights.players){const o=before.get(r.personKey);if(!r.evidence.a5Terms){assert.deepEqual(r,o);continue;}for(const k of ['name','club','birthDate','position','overall','potential','valuation','existingKey','recruit'])assert.deepEqual(r[k],o[k]);}
 assert.equal(rights.players.filter(r=>r.evidence.a5Terms).length,691);}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'a5d-'));
try{
 const go=(script,file,env={})=>{const out=path.join(tmp,path.basename(file));execFileSync(process.execPath,[path.join(__dirname,script),out],{cwd:ROOT,stdio:'ignore',env:{...process.env,...env}});assert(fs.readFileSync(out).equals(fs.readFileSync(file)),'replay '+path.basename(file));};
 go('apply-a5-ratings.cjs',d('ratings-values-a5.json'));
 go('build-a4a.cjs',d('finance-a5.json'),{EXPANSION_RATINGS:'ratings-values-a5.json'});
 {const a=path.join(tmp,'r.json'),b=path.join(tmp,'t.json');execFileSync(process.execPath,[path.join(__dirname,'apply-a5-ownership.cjs'),a,b],{cwd:ROOT,stdio:'ignore'});assert(fs.readFileSync(a).equals(fs.readFileSync(d('ratings-values-a5-rights.json'))));assert(fs.readFileSync(b).equals(fs.readFileSync(path.join(__dirname,'a5-loan-terms-rights.json'))));}
 go('build-a4a.cjs',d('finance-a5-rights.json'),{EXPANSION_RATINGS:'ratings-values-a5-rights.json'});
 {const a=path.join(tmp,'r2.json'),b=path.join(tmp,'t2.json');execFileSync(process.execPath,[path.join(__dirname,'apply-a5-terms.cjs'),a,b],{cwd:ROOT,stdio:'ignore'});assert(fs.readFileSync(a).equals(fs.readFileSync(d('ratings-values-a5-terms.json'))));assert(fs.readFileSync(b).equals(fs.readFileSync(path.join(__dirname,'a5-loan-terms-full.json'))));}
 go('build-a4a.cjs',d('finance-a5-terms.json'),{EXPANSION_RATINGS:'ratings-values-a5-terms.json'});
 go('build-a4c.cjs',path.join(MARKET,'expansion-a5-candidate.json'),{EXPANSION_RATINGS:'ratings-values-a5-terms.json',EXPANSION_FINANCE:'finance-a5-terms.json',EXPANSION_CANDIDATE:'p2-market-expansion-a5-candidate',EXPANSION_LOANS:'a5-loan-terms-full.json',EXPANSION_CONTRACT_MONTHS:'approved',EXPANSION_PRICE_DECISIONS:'a5-price-decision.json'});
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
for(const f of ['index.html','career.html','p2-opening-catalogue.js'])assert(!/expansion-a5-candidate|ratings-values-a5/.test(fs.readFileSync(path.join(ROOT,f),'utf8')),f);
console.log('PASS A5 draft: 77 corrections applied, 8 held, 1,388 rows identical to A3; nine approved gameplay prices overlaid on immutable historical proposals; byte-identical replay; inactive.');
