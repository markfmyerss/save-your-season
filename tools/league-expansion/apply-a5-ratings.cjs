#!/usr/bin/env node
'use strict';
// Apply the owner-approved A5 rating corrections to a NEW inactive draft.
// A3 is never edited. Usage: apply-a5-ratings.cjs [output.json]
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const DIR=path.resolve(__dirname,'../../data/league-expansion'),output=path.resolve(process.argv[2]??path.join(DIR,'ratings-values-a5.json'));
const {anchors,secondary,model,clamp,round,monthsBack}=require('./a5-model.cjs');
const raw={a3:fs.readFileSync(path.join(DIR,'ratings-values-a3.json')),proposal:fs.readFileSync(path.join(DIR,'rating-proposals-a5.json')),decision:fs.readFileSync(path.join(__dirname,'a5-owner-decision.json'))};
const a3=JSON.parse(raw.a3),proposal=JSON.parse(raw.proposal),decision=JSON.parse(raw.decision),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
assert.equal(proposal.a3Sha256,sha(raw.a3));
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const quantile=(a,q)=>{const x=[...a].sort((a,b)=>a-b),i=(x.length-1)*q,j=Math.floor(i);return round(x[j]+(x[Math.min(j+1,x.length-1)]-x[j])*(i-j),2);};
const weightedQuantile=(rows,q)=>{const s=[...rows].sort((a,b)=>a.x-b.x||a.key.localeCompare(b.key,'en')),t=s.reduce((n,r)=>n+r.w,0);let c=0;for(const r of s){c+=r.w;if(c>=t*q)return r.x;}return s.at(-1).x;};
const roundedValue=v=>{const step=v<100000?10000:v<500000?25000:v<2000000?100000:v<10000000?250000:500000;return Math.max(25000,Math.round(v/step)*step);};
// --- Valuation formula from build-a3.cjs.
function comparables(r){
 const ctx=a3.clubContext[r.club],desired=ctx.leagueId==='mls'?.25:clamp(.20+ctx.clubReputation*.16,.20,.84);
 const rows=anchors.filter(a=>a.position===r.position).map(a=>({key:a.key,x:a.valueEur,w:(secondary.has(a.leagueId)?1-desired:desired)*Math.exp(-Math.abs(a.age-r.age)/2.8-Math.abs(a.overall-r.overall)/1.8)})).sort((a,b)=>b.w-a.w||a.key.localeCompare(b.key,'en')).slice(0,45);
 const factor=ctx.leagueId==='mls'?.69:clamp(.67+ctx.clubReputation*.052,.67,.90);
 return {median:weightedQuantile(rows,.5)*factor,low:weightedQuantile(rows,.25)*factor,high:weightedQuantile(rows,.75)*factor,n:rows.length,factor,keys:rows.slice(0,5).map(x=>x.key)};
}
const cmp=new Map(a3.players.map(r=>[r.personKey,comparables(r)]));
const recent=a3.players.filter(r=>r.evidence.datedValue&&r.valuation.datedValueAgeMonths<=12);
function valuation(r,dated){
 const c=comparables(r),ctx=a3.clubContext[r.club],vintage=dated?monthsBack(dated.date):null;
 const weight=dated?(vintage<=12?.78:vintage<=18?.55:vintage<=24?.32:vintage<=30?.12:0):0;
 const peers=recent.filter(x=>x.leagueId===r.leagueId&&x.personKey!==r.personKey).map(x=>({key:x.personKey,x:Math.log(x.evidence.datedValue.eur/cmp.get(x.personKey).median),w:Math.exp(-Math.abs(x.age-r.age)/4-Math.abs(x.overall-r.overall)/3-Math.abs(a3.clubContext[x.club].clubReputation-ctx.clubReputation)/2)*(x.position===r.position?1:.38)})).sort((a,b)=>b.w-a.w||a.key.localeCompare(b.key,'en')).slice(0,55);
 const multiplier=clamp(Math.exp(weightedQuantile(peers,.5)*.65),.48,1.65),calibrated=c.median*multiplier;
 const eur=roundedValue(weight>0?Math.exp(Math.log(dated.eur)*weight+Math.log(calibrated)*(1-weight)):calibrated);
 const conflict=weight>0&&Math.abs(Math.log(dated.eur/calibrated))>Math.log(3);
 return {eur,lowEur:roundedValue(Math.min(eur*.74,c.low*multiplier,weight>0?dated.eur*.82:Infinity)),highEur:roundedValue(Math.max(eur*1.32,c.high*multiplier,weight>0?dated.eur*1.18:0)),
  confidence:weight===0?'model-only-review-required':weight<.55?'stale-anchor-review-required':conflict?'price-model-conflict-review-required':'dated-anchor-estimate',asOf:a3.asOf,datedAnchorWeight:weight,datedValueAgeMonths:vintage===null?null:round(vintage,1),
  baselineModelMedianEur:roundedValue(c.median),modelMedianEur:roundedValue(calibrated),marketFactor:round(c.factor),comparatorCount:c.n,comparatorKeys:c.keys,observedCurrentQuote:false,localMarketCalibration:round(multiplier),localCalibrationPeers:peers.length,localCalibrationKeys:peers.slice(0,5).map(p=>p.key)};
}
for(const r of a3.players)assert.deepEqual(valuation(r,r.evidence.datedValue),r.valuation,'A3 valuation replay '+r.personKey);
// --- Summary formula from build-a3.cjs.
const distribution=rs=>{const o=rs.map(x=>x.overall);return {count:rs.length,mean:round(mean(o),2),p10:quantile(o,.1),median:quantile(o,.5),p90:quantile(o,.9),top:Math.max(...o),over80:o.filter(x=>x>=80).length,over85:o.filter(x=>x>=85).length,potential85:rs.filter(x=>x.potential>=85).length,byPosition:Object.fromEntries(['GK','DEF','MID','FWD'].map(p=>{const a=rs.filter(x=>x.position===p).map(x=>x.overall);return [p,{count:a.length,mean:round(mean(a),2),median:quantile(a,.5)}];}))};};
function summarise(players){
 const s=structuredClone(a3.summary);s.valuationConfidence={};s.ratingConfidence={};
 for(const r of players){s.valuationConfidence[r.valuation.confidence]=(s.valuationConfidence[r.valuation.confidence]??0)+1;s.ratingConfidence[r.overallConfidence]=(s.ratingConfidence[r.overallConfidence]??0)+1;}
 for(const [club,c] of Object.entries(s.byClub)){const rs=players.filter(r=>r.club===club),o=[...rs].sort((a,b)=>b.overall-a.overall);Object.assign(c,{mean:round(mean(rs.map(r=>r.overall)),2),top11:round(mean(o.slice(0,11).map(r=>r.overall)),2),top:o[0].overall,highest:o.slice(0,3).map(r=>[r.name,r.overall]),aggregateValuationEur:rs.reduce((n,r)=>n+r.valuation.eur,0)});}
 for(const id of Object.keys(s.byLeague))s.byLeague[id]={...distribution(players.filter(r=>r.leagueId===id)),meanTop11:round(mean(Object.values(s.byClub).filter(c=>c.leagueId===id).map(c=>c.top11)),2)};
 return s;
}
assert.deepEqual(summarise(a3.players),a3.summary,'A3 summary replay');
// --- Apply only the approved rows.
const held=new Map(decision.held.map(h=>[h.personKey,h])),approved=new Map(proposal.proposals.filter(p=>p.change&&!held.has(p.personKey)).map(p=>[p.personKey,p]));
assert.equal(held.size,8);assert.equal(approved.size,decision.approvedCount);
for(const h of held.values())assert.equal(proposal.proposals.find(p=>p.personKey===h.personKey).currentOverall,h.keptOverall);
const priceFlags=['model-only-review-required','stale-anchor-review-required','price-model-conflict-review-required'];
const players=a3.players.map(old=>{
 const p=approved.get(old.personKey);if(!p)return old;
 const r=structuredClone(old),u=r.evidence.usage;assert.equal(r.overall,p.currentOverall);
 r.overall=p.proposedOverall;
 const pot=model.careerPotentialOverall(r.overall,r.age,r.position,r.personKey,u.share!==null?{seniorShare:u.share}:{});
 r.potentialRaw=round(pot);r.potential=Math.round(pot);assert.equal(r.potential,p.proposedPotential);
 if(p.evidence){
  r.evidence.datedValue={date:p.evidence.date,eur:p.evidence.eur,source:'https://pub-e682421888d945d684bcae8890b0ec20.r2.dev/data/player_valuations.csv.gz'};
  r.evidence.components.valuePrior=p.evidence.priceProxy;r.overallConfidence='corroborated-estimate';
  r.reviewFlags=r.reviewFlags.filter(f=>f!=='no-dated-value'&&f!=='stale-valuation');
 }
 r.evidence.modelOverall=r.overall;
 r.evidence.a5Correction={basis:p.basis,adjustment:p.adjustment,previousOverall:old.overall,previousPotential:old.potential,previousValuationEur:old.valuation.eur};
 r.valuation=valuation(r,r.evidence.datedValue);
 // A lower rating alone must not raise a price; keep A3's when peer noise would.
 if(!p.evidence&&r.valuation.eur>old.valuation.eur){r.valuation=structuredClone(old.valuation);r.evidence.a5Correction.valuationKept=true;}
 r.reviewFlags=[...r.reviewFlags.filter(f=>!priceFlags.includes(f)),'A5-unpriced-starter-correction'];
 r.marketHoldReasons=r.marketHoldReasons.filter(f=>f!=='valuation-review-required');
 if(r.valuation.confidence.endsWith('review-required')){r.reviewFlags.push(r.valuation.confidence);r.marketHoldReasons.push('valuation-review-required');}
 return r;
});
const out={...a3,phase:'A5',methodVersion:'cross-league-v1+a5-unpriced-starters',sources:{...a3.sources,a3:sha(raw.a3),a5Proposal:sha(raw.proposal),a5Decision:sha(raw.decision)},summary:summarise(players),players};
fs.writeFileSync(output,JSON.stringify(out,null,2)+'\n');
const changed=players.filter(r=>r.evidence.a5Correction);
console.log(JSON.stringify({changed:changed.length,held:held.size,valueBeforeEurM:round(changed.reduce((n,r)=>n+r.evidence.a5Correction.previousValuationEur,0)/1e6,1),valueAfterEurM:round(changed.reduce((n,r)=>n+r.valuation.eur,0)/1e6,1),valuationConfidence:out.summary.valuationConfidence}));
