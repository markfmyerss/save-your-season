import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';
const dir=process.argv[2]??'p2-work/p2d';
const read=s=>JSON.parse(fs.readFileSync(dir+'/'+s+'.json','utf8'));
const input=read('external-audit-input'),a=read('external-archive-debut-audit'),proofs=read('external-goal-proofs'),s=read('external-audit-summary'),inventory=read('intake-inventory-summary'),cpu=read('cpu-alternate-summary');
assert.equal(a.meta.sourceSHA256,crypto.createHash('sha256').update(fs.readFileSync(dir+'/external-audit-input.json')).digest('hex'));
const keys=new Set(input.rows.map(r=>r.key));assert.equal(keys.size,5888);assert.equal(inventory.activeOutsideRows,5888);assert.equal(inventory.activeOutsideClubs,194);
const positive=new Set(a.confirmed.map(r=>r.key));for(const x of proofs){assert(keys.has(x.key)&&!positive.has(x.key));assert(x.date<=a.meta.asOf&&x.espnId&&['scorer','assist'].includes(x.role));positive.add(x.key);}
assert.equal(s.positiveCombined,positive.size);const pending=read('external-unverified');assert.equal(pending.length,s.unverified);assert.equal(positive.size+pending.length,keys.size);for(const x of pending)assert(keys.has(x.key)&&!positive.has(x.key));
assert.equal(s.clubsBelow11Or2GK,s.coverage.filter(c=>c.confirmed<11||c.keepers<2).length);
assert.equal(input.rows.filter(x=>x.baseKey==='shakhtardonetsk:pedrinho').length,2);
assert.equal(cpu.rawAlternates,37);assert.equal(cpu.seniorEligibilityEstablished,21);assert.equal(cpu.unverified,14);assert.equal(cpu.knownPreDebutAlias,1);assert.equal(cpu.registrationConflict,1);assert(!cpu.confirmed.some(x=>x.key==='fulham:dancasey'||x.key==='manchesterunited:danielarmer'));assert(cpu.pending.some(x=>x.key==='fulham:dancasey'&&x.birth==='2007-08-30'));
const alias=read('cpu-alternate-resolution').find(x=>x.key==='manchesterunited:danielarmer');assert.equal(alias.existingCandidateKey,'manchesterunited:danarmer');assert.equal(alias.status,'confirmed-pre-debut-alias');
console.log('P2D1 intake tests pass: exact source digests, separate same-name identities, positive/pending partition, confirmed held alias, namesake proof revoked; runtime release blocked.');
