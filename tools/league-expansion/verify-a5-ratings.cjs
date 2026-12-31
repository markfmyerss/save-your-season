#!/usr/bin/env node
'use strict';
// Checks the A5 rating proposal is reproducible, bounded and NOT applied anywhere.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const ROOT=path.resolve(__dirname,'../..'),DIR=path.join(ROOT,'data/league-expansion');
const file=path.join(DIR,'rating-proposals-a5.json'),raw=fs.readFileSync(file),p=JSON.parse(raw),a3raw=fs.readFileSync(path.join(DIR,'ratings-values-a3.json')),a3=JSON.parse(a3raw);
const tmp=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'a5-')),'out.json');
execFileSync(process.execPath,[path.join(__dirname,'draft-a5-ratings.cjs'),tmp],{cwd:ROOT,stdio:'ignore'});
assert(raw.equals(fs.readFileSync(tmp)),'proposal must replay byte-identically');
assert.equal(p.status,'PROPOSED-NOT-APPLIED');assert.equal(p.active,false);
assert.equal(p.a3Sha256,crypto.createHash('sha256').update(a3raw).digest('hex'));
const rows=new Map(a3.players.map(r=>[r.personKey,r]));
for(const x of p.proposals){
 const r=rows.get(x.personKey);assert(r,x.personKey);
 assert.equal(r.overall,x.currentOverall,'A3 must still hold the old rating');
 assert(!['retained-reviewed-rating','proposed-editorial-rating'].includes(r.overallConfidence),x.personKey);
 assert.equal(r.evidence.components.valuePrior,null);assert(r.evidence.components.exposure>0);
 assert(x.change<=0&&x.change>=-3,x.name);assert.equal(x.proposedOverall-x.currentOverall,x.change);
 assert(x.proposedPotential>=x.proposedOverall&&x.proposedPotential<=x.currentPotential,x.name);
 if(x.basis==='recovered-dated-price'){assert.equal(x.evidence.birthDate,r.birthDate);assert.equal(x.evidence.club,r.club);assert(x.evidence.ageMonths<=12);}
}
for(const f of Object.values(p.fits))assert(f.heldOutMeanError<f.errorIfIgnored*.6);
const candidate=fs.readFileSync(path.join(ROOT,'data/market-candidates/expansion-a4c-candidate.json'),'utf8');
assert(!candidate.includes('rating-proposals-a5'));
for(const f of ['index.html','career.html','p2-opening-catalogue.js'])assert(!fs.readFileSync(path.join(ROOT,f),'utf8').includes('rating-proposals-a5'),f);
console.log(JSON.stringify({inScope:p.playersInScope,changed:p.playersChanged,applied:false,fits:p.fits},null,1));
