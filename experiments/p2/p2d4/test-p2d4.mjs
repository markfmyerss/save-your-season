import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';
import {createPrimaryProjection,PRIMARY_PROJECTION_VERSION} from '../p2d2/primary-roster-projection.mjs';
const root=process.argv[2]??'p2-work',prior=root+'/p2d3',dir=root+'/p2d4';
const read=p=>JSON.parse(fs.readFileSync(p));const load=f=>read(dir+'/'+f+'.json'),before=f=>read(prior+'/'+f+'.json');
const c=load('P2D4-opening-candidate'),e=load('P2D4-evidence'),g=load('senior-debut-eligibility'),s=load('primary-summary'),old=before('P2D3-opening-candidate'),oldE=before('P2D3-evidence'),oldG=before('senior-debut-eligibility');
assert.equal(c.rows.length,4141);assert.equal(g.admittedCount,4072);assert.equal(g.pendingCount,69);assert.equal(g.evidenceSHA256,crypto.createHash('sha256').update(fs.readFileSync(dir+'/P2D4-evidence.json')).digest('hex'));assert.deepEqual(g.pendingKeys,oldG.pendingKeys);assert.deepEqual(g.previouslyExcludedKeys,oldG.previouslyExcludedKeys);
const changes=load('rating-review-results');assert.equal(changes.length,5);const modified=new Set(changes.map(r=>r.key));assert.equal(modified.size,5);
for(let i=0;i<4140;i++){assert.equal(c.rows[i].key,old.rows[i].key);assert.equal(e.rows[i].key,oldE.rows[i].key);if(!modified.has(c.rows[i].key)){assert.deepEqual(c.rows[i],old.rows[i]);assert.deepEqual(e.rows[i],oldE.rows[i]);}}
assert.deepEqual(changes.map(r=>r.after),[63,65,64,63,64]);assert(changes.every(r=>r.confidence==='participation-only'));
for(const [name,overall] of [['Bukayo Saka',89],['Federico Valverde',89],['Elliot Anderson',87]])assert.equal(c.rows.find(r=>r.name===name).overall,overall);
const p=createPrimaryProjection({candidate:c,registry:g,evidence:e});let n=0;
for(const club of new Set(c.rows.map(r=>r.club))){const old=[{id:'legacy'}];assert.strictEqual(p.project(club,old,'legacy'),old);const roster=p.project(club,old,PRIMARY_PROJECTION_VERSION);assert(roster.length>=11&&roster.filter(r=>r.position==='GK').length>=2);assert(roster.every(r=>r.verifiedSenior));n+=roster.length;}
assert.equal(n,4072);assert.equal(s.clubs,142);assert.equal(Object.keys(s.byLeague).length,7);
assert(!p.project('Manchester United',[],PRIMARY_PROJECTION_VERSION).some(r=>['Dan Armer','Daniel Armer','Jaydan Kamason','Tynan Thompson'].includes(r.name)));
assert(!c.rows.some(x=>x.key==='rcceltafortuna:hugolopez'));
const ledger=load('registration-ledger').rows,ratings=load('registration-ratings'),byId=new Map(ratings.map(r=>[r.personId,r])),ep=load('external-positive-proofs'),raw=read(root+'/p2d/external-audit-input.json').rows,proofSet=new Set(ep.map(r=>r.key));
assert.equal(ledger.length,6);assert.equal(new Set(ledger.map(r=>r.personId)).size,6);
for(const r of ledger){
 assert(r.seniorEligible&&!r.allowRuntimeIntake&&byId.has(r.personId)&&byId.get(r.personId).ratingContextLeague==='external');
 const primary=c.rows.filter(x=>x.key===r.rosterKey||x.name===r.name||x.key===r.alternateKey);
 if(r.activeLoan){
  assert(!r.parentSelectionAvailable&&!r.marketCandidate&&primary.length===0);
  if(r.borrowerSelectionCandidate){assert(raw.some(x=>x.key===r.rosterKey&&x.club===r.currentClub));assert(proofSet.has(r.rosterKey));}
  else assert.equal(r.rosterKey,null);
 }else if(r.kind==='recalled'){
  assert.equal(primary.length,1);assert.equal(primary[0].club,'Tottenham Hotspur');assert.equal(primary[0].overall,66);assert.equal(r.end,'2026-10-22');assert(r.parentSelectionAvailable&&r.marketCandidate&&!r.borrowerSelectionCandidate);assert.equal(primary[0].ratingContextLeague,'external');
 }else assert(primary.length===0&&!r.parentSelectionAvailable&&!r.marketCandidate);
}
assert.equal(ledger.filter(r=>r.activeLoan).length,4);
assert.equal(ledger.find(r=>r.name==='Shumaira Mheuka').rosterKey,'celtic:shimmheuka');
const ex=load('external-proof-summary');assert.equal(ex.positiveEvidence,1929);assert.equal(ex.unverified,3959);assert.equal(ex.addedPositive,57);assert.equal(ex.addedGK,50);assert.equal(ex.clubsBelow11Or2GK,117);assert.equal(ex.europeanBelowAfter,0);assert.equal(ex.europeanClubLabels,70);assert.equal(Object.keys(ex.repairedClubs).length,31);
assert.equal(proofSet.size,ep.length);assert.equal(ep.length,1929);assert.deepEqual(ep.slice(0,1872),before('external-positive-proofs'));
const er=load('external-review');assert(er.every(r=>r.allowRuntimeIntake===false&&r.espnId===null));assert.equal(er.find(r=>r.name==='Saku Savolainen').position,'DEF');assert(er.find(r=>r.name==='Sherkhan Kalmurza').note.includes('disputed'));assert.equal(er.filter(r=>r.note.includes('not automatically first-team')).length,3);
assert.equal(load('alternate-summary').remainingUnresolved,223);assert(load('alternate-key-decisions').every(r=>r.allowAlternateIntake===false));
console.log('P2D4 pass: identity, unchanged rows, 7 leagues, 142 club minimums, 69 holds, legacy, 6 ownership cases, 57 new external proofs, 70/70 UEFA proof threshold.');
