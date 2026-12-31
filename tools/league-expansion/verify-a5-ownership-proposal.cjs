#!/usr/bin/env node
'use strict';
// The A5.9 ownership proposal must match the current draft and stay unapplied.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const D=path.resolve(__dirname,'../../data/league-expansion'),read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const p=read(path.join(D,'ownership-proposals-a5.json')),rows=new Map(read(path.join(D,'ratings-values-a5.json')).players.map(r=>[r.personKey,r])),terms=new Map(read(path.join(__dirname,'a5-loan-terms.json')).rows.map(r=>[r.personKey,r]));
assert.equal(p.status,'PROPOSED-NOT-APPLIED');assert.equal(p.active,false);
const clubs=new Set([...rows.values()].map(r=>r.club)),keys=[...p.permanent,...p.trades,...p.loanTerms].map(x=>x.personKey);
assert.equal(new Set(keys).size,keys.length);
for(const x of p.permanent){const r=rows.get(x.personKey);assert(r.loan);assert.equal(r.club,x.club);assert.equal(r.rightsClub,x.currentOwner);assert.equal(x.proposedOwner,r.club);}
for(const x of p.trades){const r=rows.get(x.personKey);assert(!r.loan);assert.equal(r.club,x.currentClub);assert(clubs.has(x.proposedClub));assert.notEqual(x.proposedClub,r.club);}
for(const x of p.loanTerms){const t=terms.get(x.personKey);assert.equal(t.end,x.currentEnd);assert.equal(t.estimated,x.currentEstimated);assert.match(x.proposedEnd,/^2027-\d\d-\d\d$/);}
for(const x of [...p.permanent,...p.trades])assert(x.sources.length&&x.sources.every(u=>u.startsWith('https://')));
console.log('PASS A5.9 proposal: '+p.permanent.length+' permanent, '+p.trades.length+' trades, '+p.loanTerms.length+' loan terms; not applied.');
