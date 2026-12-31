#!/usr/bin/env node
'use strict';
// The A5.9 contract and loan proposal must match the current draft and stay unapplied.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const D=path.resolve(__dirname,'../../data/league-expansion'),read=f=>JSON.parse(fs.readFileSync(path.join(D,f),'utf8'));
const p=read('contract-loan-proposals-a5.json'),rows=new Map(read('ratings-values-a5-rights.json').players.map(r=>[r.personKey,r]));
assert.equal(p.status,'PROPOSED-NOT-APPLIED');assert.equal(p.active,false);
const loans=[...p.loans,...p.special,...p.heldLoans],terms=[...p.contracts.published,...p.contracts.corrections,...p.contracts.archiveMonths],keys=[...loans,...terms].map(x=>x.personKey);
assert.equal(new Set(keys).size,keys.length);
for(const x of [...loans,...terms]){const r=rows.get(x.personKey);assert(r,x.name);assert.equal(r.name,x.name);assert.equal(r.club,x.club);assert(!r.loan,x.name);}
for(const x of loans){assert(x.owner);assert.notEqual(x.owner,x.club);}
for(const x of p.loans){assert.equal(x.proposedEnd,'2027-06-30');assert.equal(x.evidence,x.sources.length>1?'two-sources':'one-source');assert(x.sources.length);}
for(const x of terms)assert.match(x.proposedMonth,/^20(2[7-9]|3\d)-(0[1-9]|1[0-2])$/);
for(const x of [...p.contracts.published,...p.contracts.archiveMonths])assert.equal(rows.get(x.personKey).contract.expiryMonth??null,null);
for(const x of p.contracts.corrections)assert.equal(rows.get(x.personKey).contract.expiryMonth,x.currentMonth);
for(const x of p.contracts.published)assert.match(x.source,/^https:\/\//);
console.log(`PASS A5.9 contract/loan proposal: ${p.loans.length} loans, ${p.special.length} loan-to-buy, ${p.heldLoans.length} held; ${p.contracts.published.length} published terms, ${p.contracts.corrections.length} corrections, ${p.contracts.archiveMonths.length} estimated months; not applied.`);
