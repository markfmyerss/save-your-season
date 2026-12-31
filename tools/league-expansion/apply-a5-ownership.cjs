#!/usr/bin/env node
'use strict';
// Apply the owner-approved A5.9 ownership proposal on top of the A5 ratings.
// Ratings, potential, prices and earlier files are untouched.
// Usage: apply-a5-ownership.cjs [ratings-output.json] [loan-terms-output.json]
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const DIR=path.resolve(__dirname,'../../data/league-expansion');
const files={a5Ratings:path.join(DIR,'ratings-values-a5.json'),a5Ownership:path.join(DIR,'ownership-proposals-a5.json'),a5OwnershipDecision:path.join(__dirname,'a5-ownership-decision.json'),a5LoanTerms:path.join(__dirname,'a5-loan-terms.json')};
const raw=Object.fromEntries(Object.entries(files).map(([k,f])=>[k,fs.readFileSync(f)])),read=k=>JSON.parse(raw[k]);
const a5=read('a5Ratings'),plan=read('a5Ownership'),decision=read('a5OwnershipDecision'),terms=read('a5LoanTerms');
for(const k of ['permanent','trades','loanTerms'])assert.equal(plan[k].length,decision[k]);
const round=x=>Number(x.toFixed(2)),mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const minimum={GK:2,DEF:5,MID:5,FWD:4};
function clubSummary(players,club,old){
 const rs=players.filter(r=>r.club===club),o=[...rs].sort((a,b)=>b.overall-a.overall);
 return {...old,count:rs.length,mean:round(mean(rs.map(r=>r.overall))),top11:round(mean(o.slice(0,11).map(r=>r.overall))),top:o[0].overall,highest:o.slice(0,3).map(r=>[r.name,r.overall]),keepers:rs.filter(r=>r.position==='GK').length,
  coverageHolds:Object.entries(minimum).filter(([p,n])=>rs.filter(r=>r.position===p).length<n).map(([p])=>p),aggregateValuationEur:rs.reduce((n,r)=>n+r.valuation.eur,0)};
}
for(const [club,s] of Object.entries(a5.summary.byClub))assert.deepEqual(clubSummary(a5.players,club,s),s,'summary replay '+club);
const permanent=new Map(plan.permanent.map(x=>[x.personKey,x])),trades=new Map(plan.trades.map(x=>[x.personKey,x])),loans=new Map(plan.loanTerms.map(x=>[x.personKey,x]));
const players=a5.players.map(old=>{
 const p=permanent.get(old.personKey),t=trades.get(old.personKey),l=loans.get(old.personKey);if(!p&&!t&&!l)return old;
 const r=structuredClone(old);
 if(l){
  assert(r.loan);r.loan={...r.loan,term:l.published,endExact:l.proposedEstimated?null:l.proposedEnd,source:l.source};
  r.evidence.a5Ownership={kind:'loan-term'};return r;
 }
 const move=p??t,club=p?p.proposedOwner:t.proposedClub;
 r.evidence.a5Ownership={kind:p?'loan-made-permanent':'trade',previousClub:old.club,previousRightsClub:old.rightsClub,sources:move.sources};
 r.club=club;r.rightsClub=club;r.loan=null;r.ownershipState='documented-club-rights';
 r.contract={...r.contract,status:move.contractTerm?'official-announced-term':'official-move-term-unverified',announcedTerm:move.contractTerm??'permanent option exercised'};
 const drop=['ownership-or-registration-review','loan-no-ordinary-sale',...(move.contractTerm?['contract-not-established']:[])];
 r.marketHoldReasons=r.marketHoldReasons.filter(x=>!drop.includes(x));r.reviewFlags=r.reviewFlags.filter(x=>x!=='loan-restricted');
 return r;
});
const summary=structuredClone(a5.summary);for(const club of Object.keys(summary.byClub))summary.byClub[club]=clubSummary(players,club,summary.byClub[club]);
for(const id of Object.keys(summary.byLeague))summary.byLeague[id].meanTop11=round(mean(Object.values(summary.byClub).filter(c=>c.leagueId===id).map(c=>c.top11)));
const hashes=Object.fromEntries(Object.entries(raw).map(([k,b])=>[k,crypto.createHash('sha256').update(b).digest('hex')]));
fs.writeFileSync(path.resolve(process.argv[2]??path.join(DIR,'ratings-values-a5-rights.json')),JSON.stringify({...a5,methodVersion:a5.methodVersion+'+ownership-1',sources:{...a5.sources,...hashes},summary,players},null,2)+'\n');
const rows=terms.rows.filter(x=>!permanent.has(x.personKey)).map(x=>{const l=loans.get(x.personKey);return l?{...x,end:l.proposedEnd,estimated:l.proposedEstimated,basis:l.proposedEstimated?'published: '+l.published+'; day estimated':'published exact date',source:l.source}:x;});
assert.equal(rows.length,16);
fs.writeFileSync(path.resolve(process.argv[3]??path.join(__dirname,'a5-loan-terms-rights.json')),JSON.stringify({schema:1,approvedOn:decision.decidedOn,approval:decision.decision,rows},null,1)+'\n');
console.log(JSON.stringify({permanent:permanent.size,trades:trades.size,loanTerms:loans.size,loansRemaining:rows.length}));
