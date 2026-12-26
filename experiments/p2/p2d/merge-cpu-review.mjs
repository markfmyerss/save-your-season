import fs from 'node:fs';import assert from 'node:assert/strict';
const dir=process.argv[2]??'p2-work/p2d';
const read=s=>JSON.parse(fs.readFileSync(dir+'/'+s+'.json','utf8'));
const a=read('cpu-alternate-debut-audit'),r=read('cpu-alternate-reviewed'),s=read('cpu-alternate-resolution');
const confirmed=new Map(a.confirmed.map(x=>[x.key,x])),pending=new Map(a.pending.map(x=>[x.key,x]));
for(const x of r.identityCorrections){assert(confirmed.delete(x.key));pending.set(x.key,x);}
for(const x of r.positiveReviews){assert(pending.delete(x.key));confirmed.set(x.key,x);}
const hold=s.filter(x=>x.status==='confirmed-pre-debut-alias'),conflicts=s.filter(x=>x.status==='existing-other-club-reconcile-registration');
assert.equal(confirmed.size+pending.size+hold.length+conflicts.length,s.length);
const summary={asOf:r.asOf,rawAlternates:s.length,seniorEligibilityEstablished:confirmed.size,unverified:pending.size,knownPreDebutAlias:hold.length,registrationConflict:conflicts.length,existingOtherClub:'parisfc:diegocoppola',confirmed:[...confirmed.values()],pending:[...pending.values()],note:'Proof establishes senior eligibility, not necessarily current club registration, exact DOB or opening rating. No new candidate added until those checks.'};
fs.writeFileSync(dir+'/cpu-alternate-summary.json',JSON.stringify(summary,null,2)+'\n');console.log({...summary,confirmed:undefined,pending:undefined});
