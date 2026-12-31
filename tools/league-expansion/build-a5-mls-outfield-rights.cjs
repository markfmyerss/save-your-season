#!/usr/bin/env node
'use strict';
// Records public retention evidence for approved outfield additions. Admits nobody.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const D=path.resolve(__dirname,'../../data/league-expansion'),d=f=>path.join(D,f),read=f=>JSON.parse(fs.readFileSync(f)),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const files=[d('mls-depth-approved-a5.json'),d('mls-depth-position-approved-a5.json'),d('mls-depth-followup-approved-a5.json'),d('mls-a2c.json'),d('identity-reconciliation-a2d.json'),path.join(__dirname,'a5-mls-outfield-rights-evidence.json')];
const [initial,position,follow,cohort,reconciliation,evidence]=files.map(read);
const approved=[...initial.rows,...position.rows,...follow.rows].filter(r=>r.position!=='GK');assert.equal(approved.length,103);
const observations=new Map(cohort.players.map(r=>[r.candidateId,r])),people=new Map(reconciliation.people.map(r=>[r.personKey,r])),reviewed=new Map();
const allowed=['named-under-contract-2027','option-exercised','named-on-2027-roster','current-roster-list-only'];
for(const c of evidence.clubs){
 assert(c.source.startsWith('https://')&&(c.sourceDate===null||/^2026-1[12]-\d\d$/.test(c.sourceDate)));
 for(const e of c.players){
  const m=approved.filter(r=>r.name===e.name&&r.club===c.club);assert.equal(m.length,1,e.name);assert(allowed.includes(e.status)&&!reviewed.has(m[0].personKey));
  const a=m[0],p=observations.get(a.candidateId),identity=people.get(a.personKey);
  assert.equal(a.birthDate,p.birthDate);assert.equal(identity.registeredClub,a.club);assert(!identity.loan&&!p.official?.onLoan);assert.equal(a.currentRegistrationVerified,false);
  reviewed.set(a.personKey,{personKey:a.personKey,candidateId:a.candidateId,name:a.name,club:a.club,birthDate:a.birthDate,position:a.position,historicalRosterCategory:p.official?.rosterCategory||null,source:c.source,sourceDate:c.sourceDate,publicStatus:e.status,...(e.note?{note:e.note}:{}),loanStatementFound:false,currentRegistrationVerified:false,rightsClub:null,contractExpiry:null,recruit:false,releaseApproved:false});
 }
}
const rows=[...reviewed.values()],pending=approved.filter(r=>!reviewed.has(r.personKey)).map(r=>({personKey:r.personKey,name:r.name,club:r.club,source:r.retentionSource??r.source}));
const count=s=>rows.filter(r=>r.publicStatus===s).length;
const summary={approvedOutfield:103,reviewed:rows.length,pending:pending.length,namedUnderContract:count(allowed[0]),optionExercised:count(allowed[1]),named2027Roster:count(allowed[2]),currentRosterListOnly:count(allowed[3]),loanConflicts:0,actualSprintRegistrationVerified:0,newlyAdmitted:0};
const out={schema:1,active:false,releaseApproved:false,asOf:evidence.reviewedOn,status:'OUTFIELD-RETENTION-RESEARCH-PARTIAL-NOT-ADMITTED',scope:evidence.scope,inputs:Object.fromEntries(files.map(f=>[path.basename(f),sha(f)])),summary,rows,pending};
fs.writeFileSync(process.argv[2]??d('mls-depth-outfield-rights-a5.json'),JSON.stringify(out,null,2)+'\n');console.log(summary);
