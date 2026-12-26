import assert from 'node:assert/strict';
import fs from 'node:fs';
import {eligibleRealPlayer} from '../debut-review/senior-debut-eligibility.mjs';
const root=new URL('.',import.meta.url);
const read=p=>JSON.parse(fs.readFileSync(new URL(p,root),'utf8'));
const c=read('P2C4-opening-candidate.json'),old=read('../p2c2/P2C2-opening-candidate.json'),d=read('identity-corrections.json'),log=read('P2C4-correction-log.json'),reg=read('senior-debut-eligibility.json'),prev=read('../debut-review/senior-debut-eligibility.json'),summary=read('senior-debut-summary.json');
const corrected=new Map(d.rows.map(x=>[x.key,x]));
assert.equal(c.rows.length,4095);assert.equal(log.length,6);
assert.equal(reg.admittedCount,4026);assert.equal(reg.pendingCount,69);
assert.equal(prev.admittedCount,4020);assert.equal(prev.pendingCount,75);
assert.equal(summary.clubs,142);assert.deepEqual(summary.clubsUnder11,[]);assert.deepEqual(summary.clubsUnder2GK,[]);
for(const [i,r] of c.rows.entries()){
 const before=old.rows[i];assert.equal(before.key,r.key);
 const x=corrected.get(r.key);
 if(!x){assert.deepEqual(before,r);assert.equal(eligibleRealPlayer(r.key,prev),eligibleRealPlayer(r.key,reg));continue;}
 assert.equal(r.birth,x.birth);assert.equal(r.position,x.position);assert.equal(r.name,x.name);
 assert.equal(r.valuationEur,null);assert.equal(r.normalizedEur,null);assert.ok(!r.releaseHold);
 assert.equal(eligibleRealPlayer(r.key,prev),false);assert.equal(eligibleRealPlayer(r.key,reg),true);
}
for(const key of ['rcceltafortuna:hugolopez','manchesterunited:danarmer','manchesterunited:jaydankamason','manchesterunited:tynanthompson'])assert.equal(eligibleRealPlayer(key,reg),false);
for(const [key,ovr] of [['arsenal:bukayosaka',90],['realmadrid:federicovalverde',89],['nottinghamforest:elliotanderson',87]]) {
 const a=old.rows.find(r=>r.key===key);if(a){assert.equal(c.rows.find(r=>r.key===key).overall,a.overall);if(key.includes('anderson'))assert.equal(a.overall,ovr);}
}
console.log('P2C4 tests pass: 6 corrected and admitted, 4,089 other rows unchanged, 69 holds, previous exclusions intact.');
