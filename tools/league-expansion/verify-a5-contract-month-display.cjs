'use strict';
const assert=require('node:assert/strict');
const {root,draft,base,policy,rehearsal,checkout}=require('./a5-rehearsal.cjs');
const {makeContext}=require('../../verify-career-runtime.cjs');
const rows=Object.values(draft.externalPatch.clubs).flat();
const kinds=['estimated-month-archive','published-month-proxy','published-term-month'];
const shown=rows.filter(r=>r.expansion.contractMonthDisplay);
const count=Object.fromEntries(kinds.map(k=>[k,shown.filter(r=>r.expansion.contractMonthDisplay.kind===k).length]));
assert.deepEqual(count,{'estimated-month-archive':618,'published-month-proxy':232,'published-term-month':6});
assert.equal(shown.length,856);
assert.equal(rows.filter(r=>r.expansion.loanRestricted).length,83);
assert(rows.every(r=>r.contractExpiry===null&&r.expansion.currentContractVerified!==true));
for(const r of rows){
 const x=r.expansion,expected=!x.loanRestricted&&kinds.includes(x.contractStatus)&&Boolean(x.contractExpiryMonthReference);
 assert.equal(Boolean(x.contractMonthDisplay),expected,r.name);
 if(expected)assert.deepEqual(x.contractMonthDisplay,{month:x.contractExpiryMonthReference,kind:x.contractStatus});
}
const manifest=rehearsal('labeled-estimate');
assert.doesNotThrow(()=>policy.prepareRelease(base,manifest));
for(const mutate of [
 r=>r.expansion.contractMonthDisplay.month='2027-13',
 r=>r.expansion.contractMonthDisplay.kind='verified',
 r=>r.expansion.currentContractVerified=true,
 r=>r.contractExpiry='2027-06-30',
]){
 const bad=structuredClone(manifest),r=Object.values(bad.externalPatch.clubs).flat().find(r=>r.expansion.contractMonthDisplay);
 mutate(r);assert.throws(()=>policy.prepareRelease(base,bad),/contract (expiry|month)/);
}
const loanBad=structuredClone(manifest),loan=Object.values(loanBad.externalPatch.clubs).flat().find(r=>r.expansion.loanRestricted&&r.expansion.contractExpiryMonthReference);
loan.expansion.contractMonthDisplay={month:loan.expansion.contractExpiryMonthReference,kind:loan.expansion.contractStatus};
assert.throws(()=>policy.prepareRelease(base,loanBad),/contract month/);
const now='2026-12-30T18:00:00Z',x=makeContext('Arsenal',true,null,checkout(manifest),now),json=e=>JSON.parse(x.run('JSON.stringify('+e+')'));
x.run('initializeManagedSquad();initializeBudgets();');
const actual=json(`[...activeMarketExpansion.records.values()].map(r=>{
 const p={...p2ExternalPlayer(r),club:r.club};
 return {key:r.key,label:contractDisplayText(p),source:sourcePlayerContractEnd(p),expiry:cpuOpeningContractExpiry(p,r.club)};
})`);
for(const a of actual){
 const r=rows.find(r=>r.key===a.key),ref=r.expansion.contractMonthDisplay;
 assert.equal(a.source,null,r.name);assert.equal(a.expiry,null,r.name);
 if(!ref)assert.equal(a.label,null,r.name);
 else assert(a.label?.endsWith(ref.kind==='estimated-month-archive'?'(estimated archive month)':'(published month only)'),r.name+' '+a.label);
}
const example=json(`(()=>{
 const r=[...activeMarketExpansion.records.values()].find(r=>r.expansion.contractMonthDisplay?.kind==='estimated-month-archive');
 const p={...p2ExternalPlayer(r),club:r.club},m=marketPlayers.find(m=>m.p2ExternalKey===r.key);
 renderContractFacts(m);
 const profile=document.querySelector('#profile-contract-end').textContent;
 const label=contractDisplayText(m);
 const comparison=p3CompareMetrics({player:m,record:p,club:r.club}).at(-1);
 const moved=contractDisplayText({...p,club:'Arsenal'});
 const signed=contractDisplayText({...p,careerContract:{expiry:'2030-06-30',weeklyGbp:10000}});
 const loan=[...activeMarketExpansion.records.values()].find(r=>r.expansion.loanRestricted&&r.expansion.contractExpiryMonthReference),lp={...p2ExternalPlayer(loan),club:loan.club};
 renderContractFacts(lp);
 return {profile,label,comparison,moved,signed,loanLabel:document.querySelector('#profile-contract-end').textContent,loanNote:document.querySelector('#profile-loan-expiry').textContent};
})()`);
assert.equal(example.profile,example.label);
assert.equal(example.comparison,example.label);
assert.equal(example.moved,null);
assert.equal(example.signed,'30 June 2030');
assert.equal(example.loanLabel,'Contract end unavailable');
assert.match(example.loanNote,/Loan ends/);
const old=makeContext('Arsenal',true,null,require("./a5-rehearsal.cjs").inactiveCheckout(),now);
assert.equal(old.run('marketPlayers.filter(p=>expansionContractMonthLabel(p)).length'),0);
console.log('PASS A5 contract month display: 618 estimated + 238 published references; 83 loans withheld, no exact dates or lifecycle entries, profile and comparison labels, moved/renewed and old careers isolated.');
