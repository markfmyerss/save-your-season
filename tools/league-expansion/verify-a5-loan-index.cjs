'use strict';
// Compare the indexed lookup to its former linear predicate, with genuine
// runtime normalization and adversarial legacy identity/club combinations.
const assert=require('node:assert/strict'),path=require('node:path');
const {makeContext}=require('../../verify-career-runtime.cjs');
const root=path.resolve(__dirname,'../..');
const {run}=makeContext('Arsenal',true,null,root,'2026-12-30T18:00:00Z');
const result=run(`(()=>{
 const rows=[
  {name:'Álex Test',club:'Arsenal',birthDate:'2000-01-01'},
  {name:'Alex Test',club:'Chelsea',transfermarktId:11,birthDate:'1999-01-01',expansionLoanKey:'a'},
  {name:'Different',club:'Chelsea',id:'tm-11'},
  {name:'Other',fitnessIdentityKey:'same',club:'Arsenal'},
  {name:'Alex Test',fitnessIdentityKey:'same',fictional:true,club:'Chelsea'},
  {name:'Alex Test',fictional:true,fitnessIdentityKey:'other',club:'Arsenal'},
  {name:'!!!',club:'Arsenal'},
  {name:'Alex Test',club:'Arsenal',transfermarktId:22,birthDate:'2000-01-01'},
  {name:'Return elsewhere',club:'Chelsea',realLoanBorrower:'Arsenal'},
 ];
 const probes=[...rows,{name:'Alex Test'},{name:'Alex Test',id:'tm-11',birthDate:'2000-01-01'},
  {name:'Alex Test',id:'tm-22',fitnessIdentityKey:'same'},{name:'Alex Test',birthDate:'1995-01-01'},
  {name:'New',fictional:true,fitnessIdentityKey:'same'},{name:'??'},{name:''},null];
 const clubs=[undefined,'Arsenal','Chelsea','Other club'];
 const linear=(p,c=p?.club)=>{const id=p?.transfermarktId??(String(p?.id??'').startsWith('tm-')?String(p.id).slice(3):null);
  return seasonOpening.loanReturns.find(r=>sameLoanPlayer(p,r)&&(id&&r.transfermarktId||!c||[r.club,r.realLoanBorrower].some(n=>n&&moveClub(n)===moveClub(c))))??null};
 let checks=0;
 const compare=()=>{for(const p of probes)for(const c of clubs){
  if(linear(p,c)!==realLoanReturnForPlayer(p,c))throw Error('Return parity: '+JSON.stringify([p,c]));checks++;
 }};
 seasonOpening.loanReturns=rows;compare();
 if(realLoanReturnForExpansionKey('a')!==rows[1])throw Error('Expansion index');
 rows.push({name:'New addition',club:'Arsenal',expansionLoanKey:'b'});probes.push(rows.at(-1));compare();
 if(realLoanReturnForExpansionKey('b')!==rows.at(-1))throw Error('Append invalidation');
 rows[0].realLoanBorrower='Chelsea';compare();
 seasonOpening.loanReturns=rows.slice().reverse();compare();
 const registry=startingLoanRegistry();
 for(const p of [...probes,...registry,...registry.map(l=>l.player)])for(const c of [undefined,...new Set(registry.map(l=>l.borrower))]){
  const old=registry.find(l=>sameLoanPlayer(p,l)&&moveClub(l.borrower)===moveClub(c))??null;
  if(startingRealLoanForPlayer(p,c)!==old)throw Error('Starting loan parity');checks++;
 }
 return checks;
})()`);
assert(result>100);
console.log('PASS A5 loan index: '+result+' exact first-match comparisons, append/restore, legacy names, ID/fitness/DOB and club parity.');
