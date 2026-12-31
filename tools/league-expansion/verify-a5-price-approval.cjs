'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {root,rehearsal,checkout}=require('./a5-rehearsal.cjs');
// This checks the 1,465-row price step, before the MLS additions.
const draft=require('../../data/market-candidates/expansion-a5-candidate.json');
const {makeContext}=require('../../verify-career-runtime.cjs');
const decision=require('./a5-price-decision.json');
const finance=require('../../data/league-expansion/finance-a5-terms.json');
const choices=new Map(decision.approved.map(r=>[r.personKey,r]));
assert.equal(choices.size,9);assert.equal(draft.summary.pendingPriceProposals,0);
assert.equal(draft.releaseApproved,false);assert.equal(draft.selectable,false);assert.equal(draft.summary.recruitable,0);
const oldDir=fs.mkdtempSync(path.join(os.tmpdir(),'sys-price-'));
try{
 const oldFile=path.join(oldDir,'pre-price.json');
 const env={...process.env,EXPANSION_CONTRACT_MONTHS:'approved',EXPANSION_RATINGS:'ratings-values-a5-terms.json',EXPANSION_FINANCE:'finance-a5-terms.json',EXPANSION_LOANS:'a5-loan-terms-full.json',EXPANSION_CANDIDATE:'p2-market-expansion-a5-candidate'};
 delete env.EXPANSION_PRICE_DECISIONS;
 execFileSync(process.execPath,[path.join(__dirname,'build-a4c.cjs'),oldFile],{env,cwd:root,stdio:'ignore'});
 const before=JSON.parse(fs.readFileSync(oldFile)),prior=new Map(Object.values(before.externalPatch.clubs).flat().map(r=>[r.key,r]));
 const money=(r)=>({...r,expansion:{...r.expansion,holdProfile:undefined}});
 const hold=(r,d)=>d.holdProfiles[r.expansion.holdProfile];
 let changed=0;const affected=new Set();
 for(const row of Object.values(draft.externalPatch.clubs).flat()){
  const old=prior.get(row.key),p=choices.get(row.key);assert(old);
  if(!p){assert.deepEqual(money(row),money(old),row.name);assert.deepEqual(hold(row,draft),hold(old,before));continue;}
  changed++;affected.add(row.club);
  assert.equal(row.name,p.name);assert.equal(row.overall,p.overall);assert.equal(row.expansion.potential,p.potential);
  assert.equal(old.valueEur,p.previousEur);assert.equal(row.valueEur,p.approvedEur);assert.equal(row.expansion.valueGbpReference,Math.round(p.approvedEur*draft.currency.gbpPerEur));
  assert.equal(row.expansion.priceProposalPending,false);assert.equal(old.expansion.priceProposalPending,true);
  assert.deepEqual(row.expansion.priceReview,{status:'owner-approved-gameplay-estimate',previousEur:p.previousEur});
  assert.deepEqual(hold(row,draft),hold(old,before).filter(x=>x!=='A4A-prospect-price-review'));
  const normalized=money(row);normalized.valueEur=old.valueEur;normalized.expansion.valueGbpReference=old.expansion.valueGbpReference;normalized.expansion.priceProposalPending=true;delete normalized.expansion.priceReview;
  assert.deepEqual(normalized,money(old),row.name);
 }
 assert.equal(changed,9);
 const budgetChanges=[];
 for(const [club,c] of Object.entries(draft.clubFinance)){
  const old=before.clubFinance[club],f=finance.clubs[club];
  if(!affected.has(club)){assert.deepEqual(c,old,club);continue;}
  const normalized={...c,nonLoanRatedValueGbpMillions:old.nonLoanRatedValueGbpMillions,unapprovedBudgetReference:old.unapprovedBudgetReference};assert.deepEqual(normalized,old,club);
  if(c.leagueId==='mls')assert.equal(c.unapprovedBudgetReference,null);
  else{const b=f.transfer.proposedCpuBudget;assert.deepEqual(c.unapprovedBudgetReference,{januaryGbpMillions:b.januaryGbpMillions,summerGbpMillions:b.summerGbpMillions});budgetChanges.push([club,old.unapprovedBudgetReference,c.unapprovedBudgetReference]);}
 }
 console.log('Budget-reference changes:',JSON.stringify(budgetChanges));
 const x=makeContext('Arsenal',true,null,checkout(rehearsal('labeled-estimate',draft)),'2026-12-30T18:00:00Z');
 x.run('initializeManagedSquad();initializeBudgets();');
 const actual=JSON.parse(x.run(`JSON.stringify(marketPlayers.filter(p=>activeMarketExpansion.records.get(p.p2ExternalKey)?.expansion.priceReview).map(p=>({key:p.p2ExternalKey,value:playerMarketValueEur(p),wage:playerWeeklyWage(p).pounds})))`));
 assert.equal(actual.length,9);
 for(const a of actual){const expected=choices.get(a.key),f=finance.players.find(p=>p.personKey===a.key);assert.equal(a.value,expected.approvedEur,expected.name);assert.equal(a.wage,f.wage.weeklyGbpReference,expected.name);}
 console.log('PASS A5 owner price overlay: nine exact values, unchanged other rows/wages/ratings/loans; six budget references recalculated; MLS wallet still null; inactive.');
}finally{fs.rmSync(oldDir,{recursive:true,force:true});}
