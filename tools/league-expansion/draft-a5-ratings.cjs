#!/usr/bin/env node
'use strict';
// A5 rating PROPOSAL only. Reads the immutable A3 draft and writes a separate
// proposal file; it never edits A3, the A4C candidate or any runtime catalogue.
// Problem: regular starters without a dated price keep the whole exposure bonus,
// while priced regulars are pulled back by the price signal.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const ROOT=path.resolve(__dirname,'../..'),DIR=path.join(ROOT,'data/league-expansion'),BASE_DATE='2026-12-30';
const output=path.resolve(process.argv[2]??path.join(DIR,'rating-proposals-a5.json'));
const {historicalRuntime}=require('./historical-runtime.cjs');
const a3raw=fs.readFileSync(path.join(DIR,'ratings-values-a3.json')),a3=JSON.parse(a3raw),recovered=JSON.parse(fs.readFileSync(path.join(__dirname,'a5-recovered-prices.json'),'utf8'));
const pinned=f=>historicalRuntime(f,a3.sources.catalogue[f]).toString('utf8');
const asset=f=>{const s=pinned(f);return JSON.parse(s.slice(s.indexOf('=')+1,s.lastIndexOf(';')));};
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),round=(x,d=3)=>Number(x.toFixed(d)),mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const age=b=>+BASE_DATE.slice(0,4)-+b.slice(0,4)-(BASE_DATE.slice(5)<b.slice(5));
const monthsBack=s=>Math.max(0,(Date.parse(BASE_DATE)-Date.parse(s))/31557600000)*12;
// --- Same anchors and price proxy as build-a3.cjs (checked against A3 below).
const cat=pinned('p2-opening-catalogue.js'),dev=pinned('player-development.js'),p2=asset('p2-opening-data.js');
const reviews=vm.runInNewContext(cat.slice(cat.indexOf('const p2ForwardReviewVersion'),cat.indexOf('function makeP2CatalogueProfile'))+'\n({p2ForwardReview,p2PositionReview})');
const model=vm.runInNewContext(dev.slice(0,dev.indexOf('function trialDevelopmentCurve'))+'\n({careerSkillModel})').careerSkillModel;
const {makeContext}=require(path.join(ROOT,'verify-career-runtime.cjs'));
const membership=JSON.parse(makeContext('Arsenal',true,null,ROOT,BASE_DATE+'T18:00:00Z').run('JSON.stringify(Object.fromEntries(worldActiveLeagues.map(id=>[id,careerLeagueCatalog.clubsFor(id)])))'));
const leagueFor=new Map(Object.entries(membership).flatMap(([id,clubs])=>clubs.map(c=>[c,id])));
const anchors=Object.entries(p2.clubs).flatMap(([club,rows])=>rows.map(r=>({key:r[0],position:r[2],birth:r[3],overall:reviews.p2PositionReview.get(r[0])?.[2]??reviews.p2ForwardReview.get(r[0])?.[1]??r[6],valueEur:r[7],leagueId:leagueFor.get(club)}))).filter(p=>p.leagueId&&p.birth&&Number.isFinite(p.valueEur)&&p.valueEur>0&&Number.isInteger(p.overall)).map(p=>({...p,age:age(p.birth),log:Math.log(p.valueEur)}));
const secondary=new Set(['championship','segunda-division']);
function priceProxy(value,a,position,ctx){
 const desired=ctx.leagueId==='mls'?.25:clamp(.20+ctx.clubReputation*.16,.20,.84);
 const rows=anchors.filter(x=>x.position===position).map(x=>({key:x.key,x:x.overall,w:(secondary.has(x.leagueId)?1-desired:desired)*Math.exp(-Math.abs(x.age-a)/3.2-Math.abs(x.log-Math.log(value))/.65)})).sort((p,q)=>q.w-p.w||p.key.localeCompare(q.key,'en')).slice(0,60).sort((p,q)=>p.x-q.x||p.key.localeCompare(q.key,'en'));
 const total=rows.reduce((s,r)=>s+r.w,0);let c=0;for(const r of rows){c+=r.w;if(c>=total*.5)return round(r.x);}return round(rows.at(-1).x);
}
const freshness=v=>v<=12?.35:v<=20?.22:v<=30?.10:0;
const parts=r=>r.evidence.components,base=r=>r.evidence.clubBase+parts(r).exposure+parts(r).age+parts(r).performance+parts(r).sparsePenalty;
const locked=r=>['retained-reviewed-rating','proposed-editorial-rating'].includes(r.overallConfidence);
let checked=0;
for(const r of a3.players)if(parts(r).valuePrior!==null){assert.equal(priceProxy(r.evidence.datedValue.eur,r.age,r.position,a3.clubContext[r.club]),parts(r).valuePrior,r.personKey);checked++;}
assert(checked>900);
// Final overall with a replaced price adjustment; same order and caps as A3.
function overallWith(r,adjustment,dated){
 const before=base(r),old=r.evidence.old,u=r.evidence.usage,sparse=u.share===null||u.share<.15;
 const useOld=old&&!old.reviewSource&&old.position===r.position;
 const prior=useOld?clamp((old.overall-(before+adjustment))*(sparse?.45:.24),sparse?-4:-2,sparse?4:2):0;
 let o=Math.round(clamp(before+adjustment+prior,55,dated?84:79));
 if(useOld&&sparse)o=clamp(o,Math.max(55,old.overall-3),Math.min(84,old.overall+3));
 return o;
}
let replayed=0;
for(const r of a3.players)if(!locked(r)){assert.equal(overallWith(r,parts(r).valueAdjustment,r.evidence.datedValue),r.evidence.modelOverall,r.personKey);replayed++;}
// --- Expected price adjustment, fitted per league on priced regulars.
const features=r=>[1,base(r)-r.evidence.clubBase,r.age];
function ols(rows){
 const n=3,A=Array.from({length:n},()=>Array(n+1).fill(0));
 for(const r of rows){const f=features(r),y=parts(r).valueAdjustment;for(let i=0;i<n;i++){for(let j=0;j<n;j++)A[i][j]+=f[i]*f[j];A[i][n]+=f[i]*y;}}
 for(let i=0;i<n;i++){let p=i;for(let k=i+1;k<n;k++)if(Math.abs(A[k][i])>Math.abs(A[p][i]))p=k;[A[i],A[p]]=[A[p],A[i]];for(let k=0;k<n;k++)if(k!==i){const m=A[k][i]/A[i][i];for(let j=i;j<=n;j++)A[k][j]-=m*A[i][j];}}
 return A.map((r,i)=>r[n]/r[i]);
}
const predict=(b,r)=>features(r).reduce((s,x,i)=>s+x*b[i],0);
const fits={};
for(const id of ['liga-portugal','eredivisie','mls']){
 const rows=a3.players.filter(r=>r.leagueId===id&&!locked(r)&&parts(r).valuePrior!==null&&parts(r).exposure>0),b=ols(rows);
 // Ten deterministic folds: how well held-out known prices are predicted.
 const err=rows.map((r,i)=>parts(r).valueAdjustment-predict(ols(rows.filter((_,j)=>j%10!==i%10)),r));
 fits[id]={sample:rows.length,coefficients:b.map(x=>round(x,5)),features:['intercept','ability above club base','age'],meanKnownAdjustment:round(mean(rows.map(r=>parts(r).valueAdjustment)),2),heldOutMeanError:round(mean(err.map(Math.abs)),2),errorIfIgnored:round(mean(rows.map(r=>Math.abs(parts(r).valueAdjustment))),2)};
 fits[id].b=b;
}
const prices=new Map(recovered.rows.map(r=>[r.personKey,r]));
const proposals=[];
let scope=0;
for(const r of a3.players){
 if(locked(r)||parts(r).valuePrior!==null||!(parts(r).exposure>0))continue;
 scope++;
 const found=prices.get(r.personKey);let adjustment,basis,evidence=null;
 if(found){
  assert.equal(found.birthDate,r.birthDate);assert.equal(found.club,r.club);
  const months=monthsBack(found.date),proxy=priceProxy(found.eur,r.age,r.position,a3.clubContext[r.club]);
  adjustment=clamp((proxy-base(r))*freshness(months),-3.6,3.6);basis='recovered-dated-price';
  evidence={...found,ageMonths:round(months,1),priceProxy:proxy};
 }else{
  // Never raises a player and never removes more than the exposure bonus.
  adjustment=clamp(predict(fits[r.leagueId].b,r),-Math.min(3.6,parts(r).exposure),0);
  // Under half a point is rounding noise, not a rating argument.
  if(adjustment>-.5)adjustment=0;
  basis='expected-price-pull';
 }
 const overall=adjustment===0?r.overall:overallWith(r,adjustment,found??r.evidence.datedValue),u=r.evidence.usage;
 const potential=Math.round(model.careerPotentialOverall(overall,r.age,r.position,r.personKey,u.share!==null?{seniorShare:u.share}:{}));
 assert.equal(r.potentialSource,'existing-age-ability-model',r.personKey);
 proposals.push({personKey:r.personKey,name:r.name,leagueId:r.leagueId,club:r.club,position:r.position,age:r.age,share:u.share,goals:u.goals,assists:u.assists,currentOverall:r.overall,proposedOverall:overall,change:overall-r.overall,currentPotential:r.potential,proposedPotential:potential,basis,adjustment:round(adjustment),evidence});
}
assert.equal(proposals.filter(p=>p.evidence).length,recovered.rows.length);
const next=new Map(proposals.map(p=>[p.personKey,p.proposedOverall])),clubs={};
for(const club of Object.keys(a3.clubContext)){
 const top=f=>round(mean(a3.players.filter(r=>r.club===club).map(f).sort((a,b)=>b-a).slice(0,11)),2);
 clubs[club]={leagueId:a3.clubContext[club].leagueId,before:top(r=>r.overall),after:top(r=>next.get(r.personKey)??r.overall)};
}
for(const f of Object.values(fits))delete f.b;
proposals.sort((a,b)=>a.leagueId.localeCompare(b.leagueId,'en')||a.club.localeCompare(b.club,'en')||a.personKey.localeCompare(b.personKey,'en'));
const out={schema:1,phase:'A5',status:'PROPOSED-NOT-APPLIED',active:false,asOf:BASE_DATE,a3Sha256:crypto.createHash('sha256').update(a3raw).digest('hex'),recoveredPricesSha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,'a5-recovered-prices.json'))).digest('hex'),priceProxyReplayed:checked,overallReplayed:replayed,scope:'Regular participants (exposure bonus above zero) with no usable dated price; reviewed and editorial ratings excluded',playersInScope:scope,playersChanged:proposals.filter(p=>p.change).length,fits,clubTop11:clubs,proposals};
fs.writeFileSync(output,JSON.stringify(out,null,1)+'\n');
const show=p=>`${p.club} | ${p.name} | ${p.position} ${p.age} | ${p.currentOverall}->${p.proposedOverall} | POT ${p.currentPotential}->${p.proposedPotential} | ${p.basis} ${p.adjustment}`;
console.log(proposals.map(show).join('\n'));console.log(JSON.stringify({checked,scope,changed:out.playersChanged,fits},null,1));
for(const id of Object.keys(fits))console.log(id,Object.entries(clubs).filter(([,c])=>c.leagueId===id).sort((a,b)=>b[1].after-a[1].after).slice(0,99).map(([c,v],i)=>`${i+1} ${c} ${v.before}->${v.after}`).join('; '));
