#!/usr/bin/env node
'use strict';
// Apply the owner-approved A5.9 contract and loan proposal after the ownership
// step. Ratings, potential, prices, clubs and earlier files are untouched.
// Usage: apply-a5-terms.cjs [ratings-output.json] [loan-terms-output.json]
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const ROOT=path.resolve(__dirname,'../..'),DIR=path.join(ROOT,'data/league-expansion');
const files={a5Rights:path.join(DIR,'ratings-values-a5-rights.json'),a5Terms:path.join(DIR,'contract-loan-proposals-a5.json'),a5TermsDecision:path.join(__dirname,'a5-terms-decision.json'),a5RightsLoanTerms:path.join(__dirname,'a5-loan-terms-rights.json')};
const raw=Object.fromEntries(Object.entries(files).map(([k,f])=>[k,fs.readFileSync(f)])),read=k=>JSON.parse(raw[k]);
const a5=read('a5Rights'),plan=read('a5Terms'),decision=read('a5TermsDecision'),clocks=read('a5RightsLoanTerms');
assert.equal(plan.loans.length,decision.loans);assert.equal(plan.special.length,decision.special);
const {published,corrections,archiveMonths}=plan.contracts;
assert.equal(published.length+corrections.length+archiveMonths.length,decision.contracts);
// Source spellings to the exact names used by the game. An owner that is not
// one of the 208 modelled clubs keeps his source name and gets no squad.
const NAMES={'1899 Hoffenheim':'TSG 1899 Hoffenheim',Angers:'Angers SCO',Cagliari:'Cagliari Calcio','Club America':'Club América',Estrela:'Estrela Amadora','FSV Mainz 05':'1.FSV Mainz 05','Ferencvarosi TC':'Ferencváros',Feyenoord:'Feyenoord Rotterdam','Inter Miami':'Inter Miami CF',Lille:'LOSC Lille',Newcastle:'Newcastle United',Norwich:'Norwich City','Olympiakos Piraeus':'Olympiacos',Almeria:'Almería',Parma:'Parma Calcio 1913',Rennes:'Stade Rennais FC',Rotherham:'Rotherham United','SV Elversberg':'SV 07 Elversberg','Talleres Cordoba':'Talleres',Utrecht:'FC Utrecht',Venezia:'Venezia FC'};
const primary=vm.runInNewContext(fs.readFileSync(path.join(ROOT,'p2-opening-data.js'),'utf8')+'\nObject.keys(p2OpeningData.clubs)');
const modelled=new Set([...primary,...a5.players.map(p=>p.club)]);assert.equal(modelled.size,208);
const loans=new Map(plan.loans.map(x=>[x.personKey,x])),special=new Map(plan.special.map(x=>[x.personKey,x]));
const month=new Map([...published.map(x=>[x.personKey,{...x,status:'published-term-month'}]),
 ...corrections.map(x=>[x.personKey,{...x,status:x.source==='archive'?'estimated-month-archive':'published-term-month'}]),
 ...archiveMonths.map(x=>[x.personKey,{...x,source:'archive',status:'estimated-month-archive'}])]);
const added=[];let applied=0;
const players=a5.players.map(old=>{
 const l=loans.get(old.personKey),s=special.get(old.personKey),m=month.get(old.personKey);if(!l&&!s&&!m)return old;
 applied++;const r=structuredClone(old);assert.equal(r.loan,null);assert.equal(r.club,(l??s??m).club);
 if(l){
  const owner=NAMES[l.owner]??l.owner;assert.notEqual(owner,r.club);
  const source=l.sources.find(u=>u.startsWith('https://'))??'API-Football transfer record, checked '+plan.reviewedOn;
  r.loan={owner,borrower:r.club,endExact:l.estimated?null:l.proposedEnd,term:l.estimated?'end not published; season-long assumed':'exact date',source,status:'reported-'+l.evidence,ordinaryTransferBlocked:true};
  r.ownershipState='reported-loan-in';r.rightsClub=owner;
  // Any month already held is the owner's contract, so it stays as a reference.
  r.contract={...r.contract,status:'loan-term-separate-owner-contract-unverified'};
  r.marketHoldReasons=[...new Set([...r.marketHoldReasons,'loan-no-ordinary-sale','contract-not-established'])];
  r.reviewFlags=[...new Set([...r.reviewFlags,'loan-restricted'])];
  r.evidence.a5Terms={kind:'loan',evidence:l.evidence,loanDate:l.loanDate};
  added.push({personKey:r.personKey,name:r.name,borrower:r.club,publishedOwner:owner,owner,ownerTracked:modelled.has(owner),end:l.proposedEnd,estimated:l.estimated,basis:l.estimated?'end date not published; season-long loan assumed':'published exact date',source});
  return r;
 }
 if(s){
  // The loan turns into his own Benfica contract, so there is nothing to return.
  r.rightsClub=r.club;r.ownershipState='documented-club-rights';
  r.contract={...r.contract,status:'published-term-month',expiryMonth:'2029-06'};
  r.evidence.a5Terms={kind:'loan-becomes-permanent',previousOwner:s.owner,source:s.source};
 }else{
  if(m.currentMonth)assert.equal(r.contract.expiryMonth,m.currentMonth);else assert.equal(r.contract.expiryMonth,null);
  r.contract={...r.contract,status:m.status,expiryMonth:m.proposedMonth};
  r.evidence.a5Terms={kind:'contract-month',estimated:m.status==='estimated-month-archive',source:m.source,...(m.note?{note:m.note}:{})};
 }
 r.marketHoldReasons=r.marketHoldReasons.filter(x=>x!=='contract-not-established');
 return r;
});
assert.equal(applied,decision.loans+decision.special+decision.contracts);
const hashes=Object.fromEntries(Object.entries(raw).map(([k,b])=>[k,crypto.createHash('sha256').update(b).digest('hex')]));
fs.writeFileSync(path.resolve(process.argv[2]??path.join(DIR,'ratings-values-a5-terms.json')),JSON.stringify({...a5,methodVersion:a5.methodVersion+'+terms-1',sources:{...a5.sources,...hashes},players},null,2)+'\n');
const rows=[...clocks.rows,...added];assert.equal(new Set(rows.map(r=>r.personKey)).size,83);
fs.writeFileSync(path.resolve(process.argv[3]??path.join(__dirname,'a5-loan-terms-full.json')),JSON.stringify({schema:1,approvedOn:decision.decidedOn,approval:decision.decision,rows},null,1)+'\n');
console.log(JSON.stringify({loans:added.length,special:special.size,contracts:month.size,totalLoans:rows.length,untracked:added.filter(r=>!r.ownerTracked).map(r=>r.owner)}));
