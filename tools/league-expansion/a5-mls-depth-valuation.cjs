'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {anchors,secondary,clamp,round,monthsBack}=require('./a5-model.cjs');
const a3=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../../data/league-expansion/ratings-values-a3.json')));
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

module.exports={valuation};
