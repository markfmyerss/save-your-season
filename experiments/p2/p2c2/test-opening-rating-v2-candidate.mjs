import assert from 'node:assert/strict';
import {estimateOpeningV2 as rate,priceSignal} from './opening-rating-v2-candidate.mjs';
const date='2026-12-26';
const missing={status:'unknown',confidence:0};
const positive={status:'positive',date:'2026-12-21',confidence:.85,starts:16};
const zero={status:'reported-zero',confidence:0,date:'2026-12-21'};
const valued={eur:30000000,date:'2026-12-21',confidence:.89,kind:'dated-catalogue-price'};
const base={key:'a:player',name:'Player',club:'A',league:'premier-league',position:'MID',birth:'2000-01-01',modeledValue:false,undatedValue:false,
 evidence:{valuation:valued,current:positive,historical:missing,participationConfidence:.85}};
const withEvidence=(r,e)=>({...r,evidence:{...r.evidence,...e}});
for(const p of ['GK','DEF','MID','FWD'])for(const age of [17,20,26,31,36]){
 const prices=[50000,100000,250000,500000,1000000,3000000,10000000,30000000,80000000,220000000,500000000];
 const signals=prices.map(v=>priceSignal(v,age,p).signal);
 assert.ok(signals.every((v,i)=>i===0||v>=signals[i-1]),'not monotonic');
}
assert.ok(priceSignal(30000000,19,'MID').signal<priceSignal(30000000,26,'MID').signal);
assert.ok(priceSignal(6000000,34,'MID').signal>priceSignal(6000000,26,'MID').signal);
assert.ok(priceSignal(30000000,27,'GK').signal>priceSignal(30000000,27,'MID').signal);
assert.ok(priceSignal(400000000,26,'MID').signal>85);
assert.equal(priceSignal(-1,26,'MID'),null);
assert.deepEqual(rate({...base,club:'Real Madrid',managedLeague:'segunda-division'},date),rate({...base,club:'Mallorca',managedLeague:'premier-league'},date));
assert.equal(rate({...base,league:'segunda-division'},date).overall,rate(base,date).overall);
assert.equal(rate({...base,old:94,marketValue:1e12},date).overall,rate(base,date).overall);
assert.equal(rate(withEvidence(base,{current:zero,participationConfidence:0}),date).overall,rate(base,date).overall);
assert.equal(rate(withEvidence(base,{current:missing,participationConfidence:0}),date).overall,rate(base,date).overall);
const noPrice=withEvidence({...base,modeledValue:true,bundledValue:1e9,league:'championship'},{valuation:null});
assert.deepEqual(rate({...noPrice,bundledValue:1},date),rate(noPrice,date));
assert.equal(rate({...base,modeledValue:true,bundledValue:1e9},date).normalizedEur,null);
assert.equal(rate({...base,undatedValue:true},date).normalizedEur,null);
assert.equal(rate(withEvidence(base,{valuation:{...valued,date:'2026-12-27'}}),date).normalizedEur,null);
assert.equal(rate(withEvidence({...base,modeledValue:true},{valuation:{...valued,kind:'dated-historical-price'}}),date).normalizedEur!==null,true);
const unknown=withEvidence(noPrice,{current:missing,participationConfidence:0});
assert.equal(rate(withEvidence(noPrice,{current:zero,participationConfidence:0}),date).overall,rate(unknown,date).overall);
assert.equal(rate(withEvidence(noPrice,{current:{...positive,date:'2026-12-27'}}),date).overall,rate(unknown,date).overall);
assert.ok(rate(noPrice,date).overall>rate(unknown,date).overall);
assert.ok(rate({...noPrice,birth:'2009-01-01'},date).overall<rate(noPrice,date).overall);
const priorTop=withEvidence(unknown,{historical:{status:'positive',date:'2026-05-10',confidence:.55,competition:'ES1'}});
assert.ok(rate(priorTop,date).overall>rate(unknown,date).overall);
const low=withEvidence(base,{valuation:{...valued,eur:50000}});
const conflict=rate(low,date);assert.equal(conflict.priceConflict,true);assert.ok(conflict.overall>conflict.proxy);assert.equal(conflict.confidence,'price-exposure-conflict');
const held=rate({...base,historicalMatch:'conflicting-birth'},date);assert.equal(held.releaseHold,true);assert.equal(held.age,null);assert.equal(held.normalizedEur,null);
assert.equal(rate({...base,birth:'1952-01-01'},date).releaseHold,true);
const anchor={key:base.key,name:base.name,position:base.position,birth:base.birth,overall:89,reviewedAsOf:date,reason:'test'};
assert.equal(rate(base,date,anchor).overall,89);
assert.equal(rate({...base,historicalMatch:'conflicting-birth'},date,anchor).releaseHold,true);
assert.throws(()=>rate(base,date,{...anchor,key:'wrong'}));
assert.throws(()=>rate(base,date,{...anchor,reviewedAsOf:'2026-12-27'}));
assert.throws(()=>rate(base,date,{...anchor,overall:99}));
console.log('P2C candidate tests passed: price monotonicity, role/age, no club boost, expiry, missingness, price conflict, identity hold, editorial precedence.');
// Adult reserve correction is deliberately narrow and monotone.
const lowGK=withEvidence({...base,position:'GK',birth:'1993-01-04'},{
 valuation:{...valued,eur:50000},current:zero,historical:missing,participationConfidence:0});
const adult=rate(lowGK,date);
assert.equal(adult.method,'provisional adult goalkeeper low-price prior');
assert.ok(adult.overall>=63&&adult.overall<=67);
assert.deepEqual(rate({...lowGK,club:'Unrelated club',league:'segunda-division'},date),adult);
assert.equal(rate({...lowGK,birth:'2007-01-01'},date).review.some(s=>s.includes('adult GK low fee')),false);
const highGK=withEvidence(lowGK,{valuation:{...valued,eur:40000000}});
assert.equal(rate(highGK,date).review.some(s=>s.includes('adult GK low fee')),false);
for(let value=50000;value<=1200000;value+=10000){
 const left=rate(withEvidence(lowGK,{valuation:{...valued,eur:value}}),date);
 const right=rate(withEvidence(lowGK,{valuation:{...valued,eur:value+10000}}),date);
 assert.ok(left.overall<=right.overall);
}
console.log('P2C2 tests passed: adult low-price GK prior bounded and monotone, no club or tier boost, youth/high-price excluded.');
