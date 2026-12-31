#!/usr/bin/env node
'use strict';
// Shared offline A5 maths: the A3 price anchors and proxy, reproduced from the
// pinned historical sources used by build-a3.cjs. No runtime file is modified.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const ROOT=path.resolve(__dirname,'../..'),DIR=path.join(ROOT,'data/league-expansion'),BASE_DATE='2026-12-30';
const {historicalRuntime}=require('./historical-runtime.cjs');
const a3=JSON.parse(fs.readFileSync(path.join(DIR,'ratings-values-a3.json')));
const pinned=f=>historicalRuntime(f,a3.sources.catalogue[f]).toString('utf8');
const asset=f=>{const s=pinned(f);return JSON.parse(s.slice(s.indexOf('=')+1,s.lastIndexOf(';')));};
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),round=(x,d=3)=>Number(x.toFixed(d));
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
module.exports={anchors,secondary,model,priceProxy,clamp,round,age,monthsBack,BASE_DATE};
