#!/usr/bin/env node
'use strict';
// A5 MLS depth review only: no runtime/candidate changes. Reviewed source facts
// remain distinct from low-confidence proposed game ratings/values.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const DIR=path.resolve(__dirname,'../../data/league-expansion'),output=path.resolve(process.argv[2]??path.join(DIR,'mls-depth-review-a5.json'));
const {anchors,secondary,model,clamp,round,monthsBack,age}=require('./a5-model.cjs');
const read=f=>JSON.parse(fs.readFileSync(f)),d=f=>path.join(DIR,f),t=f=>path.join(__dirname,f);
const paths=[d('mls-a2c.json'),d('identity-reconciliation-a2d.json'),d('ratings-values-a3.json'),d('ratings-values-a5-terms.json'),d('mls-retained-hints-a5.json'),t('a5-mls-depth-performance.json'),d('mls-depth-wages-a5.json')];
const [cohort,a2d,a3,current,hints,evidence,wages]=paths.map(read);
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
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

const currentMls=current.players.filter(p=>p.leagueId==='mls'),rated=new Set(current.players.map(p=>p.personKey));
const observations=new Map(a2d.observations.filter(x=>x.leagueId==='mls').map(o=>[o.candidateId,o]));
const people=new Map(a2d.people.map(p=>[p.personKey,p]));
const sourceRows=new Map(cohort.players.map(p=>[p.candidateId,p]));
const clubNames=Object.keys(a3.clubContext).filter(c=>a3.clubContext[c].leagueId==='mls').sort();
assert.equal(clubNames.length,30);assert.equal(currentMls.length,530);assert.equal(hints.active,false);assert.equal(evidence.active,false);
assert.deepEqual(hints.clubs.map(c=>c.club).sort(),clubNames);
const positive=new Map();for(const c of hints.clubs){assert(c.url.startsWith('https://'));for(const h of c.positiveListMatches){const r=sourceRows.get(h.candidateId);assert(r?.official);assert.equal(r.name,h.name);assert.equal(r.club,c.club);assert(!positive.has(h.candidateId));assert(!rated.has(observations.get(r.candidateId).personKey));positive.set(h.candidateId,c.url);}}
for(const [key,url] of Object.entries(evidence.extraRetentionSources)){assert(sourceRows.has(key));assert(url.startsWith('https://'));positive.set(key,url);}
const acceptable=new Set(['no-confirmed-senior-appearance','official-only-no-current-espn-corroboration','mls-unclassified-roster-slot']);
const normalize=s=>s.normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const wageClubAliases={'Houston Dynamo FC':'Houston Dynamo','Inter Miami CF':'Inter Miami','Minnesota United FC':'Minnesota United','Atlanta United FC':'Atlanta United','Red Bull New York':'New York Red Bulls'};
assert.equal(wages.active,false);assert.equal(wages.asOf,'2026-10-09');
const wageMap=new Map();for(const w of wages.matches){assert(!wageMap.has(w.candidateId));const r=sourceRows.get(w.candidateId);assert(r);assert.equal(normalize(w.reportedName),normalize(r.name));assert.equal(w.reportedClub,wageClubAliases[r.club]??r.club);
 const broad=w.reportedPosition==='Goalkeeper'?'GK':/back/i.test(w.reportedPosition)?'DEF':/midfield/i.test(w.reportedPosition)?'MID':/wing|forward|striker/i.test(w.reportedPosition)?'FWD':null;
 assert.equal(broad,r.position);assert(Number.isFinite(w.baseAnnualUsd)&&w.baseAnnualUsd>0&&w.guaranteedAnnualUsd>=w.baseAnnualUsd);wageMap.set(w.candidateId,w);}
const rows=[],seen=new Set();
for(const [candidateId,overall,competition,playedFor,season,appearances,minutes,source,note] of evidence.rows){
 const r=sourceRows.get(candidateId),o=observations.get(candidateId),p=people.get(o.personKey);
 assert(r.official&&r.birthDate&&r.name&&p);assert.equal(r.birthDate,p.birthDate);assert.equal(p.identityState,'exact-source-identity');assert(!p.existingKeys.length&&!p.possibleNameOnlyKeys.length);assert.equal(p.candidateIds.length,1);assert(!rated.has(p.personKey)&&!seen.has(p.personKey));seen.add(p.personKey);
 assert(positive.has(candidateId),'missing positive club evidence: '+r.name);assert(source.startsWith('https://'));assert(Number.isInteger(appearances)&&appearances>0);assert(minutes===null||Number.isInteger(minutes)&&minutes>0);assert(Number.isInteger(overall)&&overall>=55&&overall<=75);
 const rightsReview=evidence.separateRightsReview[candidateId]??null;
 if(!rightsReview){assert.equal(p.registeredClub,r.club);assert(!p.loan&&!r.official.onLoan&&!r.official.playerStatuses.includes('Loaned Out'));assert(o.ratingFlags.every(f=>acceptable.has(f)),r.name+' unresolved identity/position/rights issue');}
 const a=age(r.birthDate),position=r.position,identity={personKey:p.personKey,leagueId:'mls',club:r.club,position,age:a,overall};
 const dated=r.datedValuation?{date:r.datedValuation.date,eur:Number(r.datedValuation.market_value_in_eur)}:null;
 // No seniorShare from reserve minutes or historical different-club appearances.
 const potential=Math.round(model.careerPotentialOverall(overall,a,position,p.personKey,{}));
 const v=valuation(identity,dated);
 rows.push({...identity,candidateId,name:r.name,birthDate:r.birthDate,tmId:r.tmId??null,proposedPotential:potential,proposedValue:v,datedValue:dated,
  status:rightsReview?'rights-review-before-intake':'proposed-rating-not-applied',rightsReview,retentionSource:positive.get(candidateId),identitySource:r.official.url,priorFlags:o.ratingFlags,priorOwnershipState:p.ownershipState,rosterCategory:r.official.rosterCategory||null,
  performance:{competition,playedFor,season,appearances,minutes,source,note},overallConfidence:'editorial-review-required',historicalWageReference:wageMap.has(candidateId)?{...wageMap.get(candidateId),source:wages.source,asOf:wages.asOf,currentWage:false,capCharge:false}:null,contractExpiry:null,recruit:false});
}
assert(wages.matches.every(w=>rows.some(r=>r.candidateId===w.candidateId)));
const clubs={};for(const club of clubNames){
 const currentRows=currentMls.filter(r=>r.club===club),proposed=rows.filter(r=>r.club===club&&!r.rightsReview),held=rows.filter(r=>r.club===club&&r.rightsReview),otherHints=[];
 for(const [id,url] of positive){const r=sourceRows.get(id),o=observations.get(id),p=people.get(o.personKey);if(r.club!==club||seen.has(p.personKey))continue;
  // Exact name match is not enough to override existing identity/loan/position holds.
  otherHints.push({candidateId:id,personKey:p.personKey,name:r.name,position:r.position,flags:o.ratingFlags,ownershipState:p.ownershipState,source:url,status:'needs-individual-performance-and-rights-review'});
 }
 clubs[club]={rated:currentRows.length,ratedGK:currentRows.filter(r=>r.position==='GK').length,proposed:proposed.length,proposedGK:proposed.filter(r=>r.position==='GK').length,conditionalRights:held.length,otherHints};
}
const proposed=rows.filter(r=>!r.rightsReview),gks=proposed.filter(r=>r.position==='GK');
const summary={rated:currentMls.length,officialRetainedNameHints:positive.size,performanceRows:rows.length,proposed:proposed.length,proposedGK:gks.length,conditionalRights:rows.length-proposed.length,publishedSalaryMatches:rows.filter(r=>r.historicalWageReference).length,proposedSalaryMatches:proposed.filter(r=>r.historicalWageReference).length,afterProposals:currentMls.length+proposed.length,
 underTwoGKBefore:Object.values(clubs).filter(c=>c.ratedGK<2).length,underTwoGKIfApproved:Object.values(clubs).filter(c=>c.ratedGK+c.proposedGK<2).length,
 over20Before:Object.values(clubs).filter(c=>c.rated>20).length,over20IfApproved:Object.values(clubs).filter(c=>c.rated+c.proposed>20).length,otherHints:Object.values(clubs).reduce((a,c)=>a+c.otherHints.length,0)};
const out={schema:1,phase:'A5',active:false,status:'PROPOSED-NOT-APPLIED',asOf:'2026-12-31',inputs:Object.fromEntries(paths.map(f=>[path.basename(f),sha(f)])),
 scope:'Current inactive MLS ratings unchanged; positive 2027 official name hints and individual verified professional participation for first batch. Estimates require owner approval, roster eligibility and rights adjudication; no automatic signing. All future contract expiries remain unknown unless separately established. Value uses exact existing A5 valuation model with dated anchor where available; official youth participation is never MLS seniorShare.',
 summary,clubs,rows,additionalPriorityCases:evidence.additionalPriorityCases};
fs.writeFileSync(output,JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(summary));for(const r of rows)console.log(r.club,r.name,r.position,r.overall,r.proposedPotential,r.proposedValue.eur,r.status);
