#!/usr/bin/env node
'use strict';
// A3 offline rating and valuation review. No runtime file/profile mutation.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const ROOT=path.resolve(__dirname,'../..'),DIR=path.join(ROOT,'data/league-expansion');
const BASE_DATE='2026-12-30';
const input=path.resolve(process.argv[2]??'../a2d-checkpoint/sources');
const output=path.resolve(process.argv[3]??path.join(DIR,'ratings-values-a3.json'));
const read=(s)=>fs.readFileSync(s,'utf8'),json=(s)=>JSON.parse(read(s)),sha=(s)=>crypto.createHash('sha256').update(fs.readFileSync(s)).digest('hex');
const rootFile=f=>path.join(ROOT,f),draftFile=f=>path.join(DIR,f);
const manifest=json(draftFile('ratings-values-a3.json')).sources.catalogue;
const {historicalRuntime}=require('./historical-runtime.cjs');
const readRoot=f=>historicalRuntime(f,manifest[f]).toString('utf8');
const jsAsset=f=>{const s=readRoot(f);return JSON.parse(s.slice(s.indexOf('=')+1,s.lastIndexOf(';')));};
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),round=(x,d=3)=>Number(x.toFixed(d)),mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const quantile=(a,q)=>{const x=[...a].sort((a,b)=>a-b),i=(x.length-1)*q,j=Math.floor(i);return x.length?round(x[j]+(x[Math.min(j+1,x.length-1)]-x[j])*(i-j),2):null;};
const fold=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[øłđ]/g,l=>({ø:'o',ł:'l',đ:'d'})[l]).replace(/ß/g,'ss').replace(/[^a-z0-9]/g,'');
function age(b){assert(/^\d{4}-\d{2}-\d{2}$/.test(b));return +BASE_DATE.slice(0,4)-+b.slice(0,4)-(BASE_DATE.slice(5)<b.slice(5));}
const yearsBack=s=>Math.max(0,(Date.parse(BASE_DATE)-Date.parse(s))/31557600000);
const monthsBack=s=>yearsBack(s)*12;
const p2=jsAsset('p2-opening-data.js'),ext=jsAsset('p2-external-data.js');
const cat=readRoot('p2-opening-catalogue.js');
const reviews=vm.runInNewContext(cat.slice(cat.indexOf('const p2ForwardReviewVersion'),cat.indexOf('function makeP2CatalogueProfile'))+'\n({p2ForwardReview,p2PositionReview})');
const development=readRoot('player-development.js');
const model=vm.runInNewContext(development.slice(0,development.indexOf('function trialDevelopmentCurve'))+'\n'+development.slice(development.indexOf('const reviewedRealPotential='),development.indexOf('function realPotentialEvidence'))+'\n({careerSkillModel,reviewedRealPotential})');
const reviewed=(key,position,overall)=>{
 const p=reviews.p2PositionReview.get(key),f=reviews.p2ForwardReview.get(key);
 if(p){assert.equal(position,p[0],key);assert.equal(overall,p[1],key);return {overall:p[2],source:'existing-user-positional-review'};}
 if(f){assert.equal(position,'FWD',key);assert.equal(overall,f[0],key);return {overall:f[1],source:'existing-user-forward-review'};}
 return {overall,source:null};
};
// Read the actual seven-league membership from the real offline runtime.
const {makeContext}=require(rootFile('verify-career-runtime.cjs'));
const runtime=makeContext('Arsenal',true,null,ROOT,BASE_DATE+'T18:00:00Z');
const membership=JSON.parse(runtime.run('JSON.stringify(Object.fromEntries(worldActiveLeagues.map(id=>[id,careerLeagueCatalog.clubsFor(id)])))'));
const leagueFor=new Map(Object.entries(membership).flatMap(([id,clubs])=>clubs.map(club=>[club,id])));
const prior=new Map();
for(const [club,rows] of Object.entries(p2.clubs))for(const r of rows){
 const [key,name,position,birth,tm,aliases,overall,valueEur,priceSource,confidence]=r,review=reviewed(key,position,overall);
 prior.set(key,{key,name,club,position,birth,tm,aliases,overall:review.overall,rawOverall:overall,valueEur,confidence,reviewSource:review.source??(confidence==='editorial-review'?'existing-editorial-review':null),kind:'primary',leagueId:leagueFor.get(club)});
}
for(const rows of Object.values(ext.clubs))for(const r of rows){
 const review=reviewed(r.key,r.position,r.overall);
 prior.set(r.key,{...r,rawOverall:r.overall,overall:review.overall,reviewSource:review.source??(r.confidence==='editorial-review'?'existing-editorial-review':null),kind:'external',leagueId:'external'});
}
const a2d=json(draftFile('identity-reconciliation-a2d.json')),editorial=json(path.join(__dirname,'a3-editorial.json'));
assert.equal(a2d.active,false);assert.equal(a2d.asOf,BASE_DATE);assert.equal(editorial.asOf,BASE_DATE);
const configs=[
 {file:'liga-portugal-a2a.json',dir:'portugal',id:'liga-portugal',base:71.5,tier:'portugal',big:{'FC Porto':4,'Benfica':4,'Sporting CP':3.7,'Braga':2,'Vitória Guimarães':.9}},
 {file:'eredivisie-a2b.json',dir:'eredivisie',id:'eredivisie',base:71.5,tier:'eredivisie',big:{'PSV Eindhoven':3.7,'Ajax Amsterdam':3.4,'Feyenoord Rotterdam':3.5,'AZ Alkmaar':1.9,'FC Twente':1.3,'FC Utrecht':.7}},
 {file:'mls-a2c.json',dir:'mls',id:'mls',base:69.6,tier:'mls',big:{}}
];
const bykey=new Map(a2d.people.map(p=>[p.personKey,p]));
const held=new Set(a2d.people.filter(p=>p.ratingStatus!=='ready-for-rating-review').map(p=>p.personKey));
const obsByPerson=new Map();for(const o of a2d.observations){const arr=obsByPerson.get(o.personKey)??[];arr.push(o);obsByPerson.set(o.personKey,arr);}
const candidates=new Map(),clubContext=new Map(),sourceHashes={},rawCohort=new Map();
for(const cfg of configs){
 const data=json(draftFile(cfg.file));assert.equal(data.leagueId,cfg.id);assert.equal(data.active,false);
 const file=path.join(input,cfg.dir,'standings.json'),standings=json(file),hash=sha(file);
 assert.equal(data.sources['standings.json'].sha256,hash);
 sourceHashes[cfg.dir+'/standings.json']={url:data.sources['standings.json'].url,sha256:hash};
 const teams=new Map(standings.children.flatMap(ch=>ch.standings.entries.map(e=>[String(e.team.id),Object.fromEntries(e.stats.map(s=>[s.name,s.value]))])));
 assert.equal(teams.size,Object.keys(data.clubs).length);
 const ppgMedian=quantile([...teams.values()].map(t=>t.points/t.gamesPlayed),.5);
 for(const [club,c] of Object.entries(data.clubs)){
  const t=teams.get(String(c.espnId));assert(t,club);assert(t.gamesPlayed>0&&Number.isFinite(t.points));
  // ESPN MLS roster totals include playoff appearances; use effective denominator,
  // not a fictional season share based on a 34-game regular-season table.
  const totals=data.players.filter(r=>r.club===club&&r.espn?.defaultTeamId===String(c.espnId)).map(r=>r.espn.appearances).filter(Number.isFinite);
  const sample=Math.max(t.gamesPlayed,...totals);
  const reputation=cfg.big[club]??0;
  const form=clamp(((t.points/t.gamesPlayed)-ppgMedian)*1.5,-1.65,1.8);
  clubContext.set(club,{leagueId:cfg.id,espnId:String(c.espnId),club,leagueBase:cfg.base,clubReputation:reputation,formAdjustment:round(form),base:round(cfg.base+reputation+form),gamesPlayed:t.gamesPlayed,effectiveDenominator:sample,points:t.points,goalDifference:t.pointDifferential,ppg:round(t.points/t.gamesPlayed),standingsSource:cfg.dir+'/standings.json',season:data.season});
 }
 for(const r of data.players){assert(!candidates.has(r.candidateId),r.candidateId);candidates.set(r.candidateId,{...r,leagueId:cfg.id});}
 rawCohort.set(cfg.id,data);
}
const anchors=[...prior.values()].filter(p=>p.kind==='primary'&&p.leagueId&&p.birth&&Number.isFinite(p.valueEur)&&p.valueEur>0&&Number.isInteger(p.overall)).map(p=>({...p,age:age(p.birth),log:Math.log(p.valueEur)}));
assert(anchors.length>2500);
const secondary=new Set(['championship','segunda-division']);
const weightedQuantile=(rows,q)=>{
 const sorted=[...rows].sort((a,b)=>a.x-b.x||a.key.localeCompare(b.key,'en'));
 const total=sorted.reduce((s,r)=>s+r.w,0);let c=0;for(const r of sorted){c+=r.w;if(c>=total*q)return r.x;}return sorted.at(-1).x;
};
const compPosition=(a,b)=>a===b?1:0;
function tierWeight(anchor,ctx){
 // Strength/price mix is a design choice, not a sourced league coefficient.
 // Elite European clubs compare predominantly with top-flight squads; lower
 // clubs and MLS compare primarily with the two existing second tiers.
 const desired=ctx.leagueId==='mls'?.25:clamp(.20+ctx.clubReputation*.16,.20,.84);
 return secondary.has(anchor.leagueId)?(1-desired):desired;
}
function priceRatingProxy(value,playerAge,position,ctx){
 if(!value)return null;
 const rows=anchors.filter(a=>compPosition(a.position,position)).map(a=>({key:a.key,x:a.overall,w:tierWeight(a,ctx)*Math.exp(-Math.abs(a.age-playerAge)/3.2-Math.abs(a.log-Math.log(value))/.65)})).sort((a,b)=>b.w-a.w||a.key.localeCompare(b.key,'en')).slice(0,60);
 return round(weightedQuantile(rows,.5));
}
function priceComparables(overall,playerAge,position,ctx){
 const rows=anchors.filter(a=>a.position===position).map(a=>({key:a.key,x:a.valueEur,w:tierWeight(a,ctx)*Math.exp(-Math.abs(a.age-playerAge)/2.8-Math.abs(a.overall-overall)/1.8)})).sort((a,b)=>b.w-a.w||a.key.localeCompare(b.key,'en')).slice(0,45);
 // Explicit discounts avoid treating MLS/Portuguese/Dutch clubs as having
 // identical purchasing power to England. These are internal economy priors.
 const factor=ctx.leagueId==='mls'?.69:clamp(.67+ctx.clubReputation*.052,.67,.90);
 return {median:weightedQuantile(rows,.5)*factor,low:weightedQuantile(rows,.25)*factor,high:weightedQuantile(rows,.75)*factor,n:rows.length,factor,comparatorKeys:rows.slice(0,5).map(r=>r.key)};
}
const roundedValue=v=>{const step=v<100000?10000:v<500000?25000:v<2000000?100000:v<10000000?250000:500000;return Math.max(25000,Math.round(v/step)*step);};
const exposureMap=new Map();
function observedExposure(person,r,o,extra=false){
 // For three December trades, certified earlier club evidence must stay in
 // that club context. Reserve-team statistics are not first-team appearance shares.
 let source=r,former=false;
 const moved=o.evidence?.find(e=>e.type==='prior-competitive-appearance');
 if(moved?.candidateId){const formerRow=candidates.get(moved.candidateId);assert(formerRow,person.personKey);source=formerRow;former=true;}
 const e=source.espn,ctx=clubContext.get(source.club);
 if(!e||!ctx||e.defaultTeamId!==ctx.espnId||!Number.isFinite(e.appearances)||!Number.isFinite(e.subIns)||e.appearances<e.subIns||e.subIns<0)
  return {app:null,starts:null,subIns:null,goals:null,assists:null,share:null,club:null,denominator:null,source:null,formerClub:former};
 const apps=e.appearances,starts=apps-e.subIns,denom=ctx.effectiveDenominator,share=clamp((starts+.32*e.subIns)/denom,0,1);
 return {app:apps,starts,subIns:e.subIns,goals:Number.isFinite(e.goals)?e.goals:null,assists:Number.isFinite(e.assists)?e.assists:null,share:round(share),club:source.club,denominator:denom,source:rawCohort.get(source.leagueId).clubs[source.club].espnSource,espnId:e.espnId,formerClub:former};
}
const intake=[];
for(const p of a2d.people){
 const supplemental=editorial.positionReviews[p.personKey],ready=p.ratingStatus==='ready-for-rating-review';
 if(!ready&&!supplemental)continue;
 let o;
 if(ready){assert(!supplemental,p.personKey);const canonical=obsByPerson.get(p.personKey).filter(o=>o.canonicalCurrent&&o.ratingStatus==='ready-for-rating-review');assert.equal(canonical.length,1,p.personKey);o=canonical[0];}
 else {const options=obsByPerson.get(p.personKey).filter(o=>o.observedClub===p.registeredClub&&o.ratingFlags.length===1&&o.ratingFlags[0]==='position-disagreement');assert.equal(options.length,1,p.personKey);assert.equal(p.identityState,'exact-source-identity');o=options[0];}
 const r=candidates.get(o.candidateId);assert(r,p.personKey);assert(p.birthDate&&p.registeredClub===o.observedClub,p.personKey);
 const previousKeys=p.existingKeys.map(k=>k.key);assert(previousKeys.length<=1,p.personKey);
 const previous=previousKeys.length?prior.get(previousKeys[0]):null;
 if(previousKeys.length)assert(previous,p.personKey);
 const ctx=clubContext.get(p.registeredClub);assert(ctx&&ctx.leagueId===o.leagueId,p.personKey);
 const a=age(p.birthDate),position=supplemental?.position??o.position;
 assert(a>=16&&a<=50,p.personKey);assert(['GK','DEF','MID','FWD'].includes(position),p.personKey);
 // Non-GK broad position conflict remains held unless explicit position adjudication.
 const usage=observedExposure(p,r,o,!!supplemental);exposureMap.set(p.personKey,usage);
 intake.push({p,o,r,ctx,previous,position,role:supplemental?.role??position,supplemental,age:a,usage});
}
assert.equal(intake.filter(r=>!r.supplemental).length,1457);assert.equal(intake.filter(r=>r.supplemental).length,Object.keys(editorial.positionReviews).length);
// Compare only actual appearances within current league and broad position;
// contributions per appearance are not per-90 and aren't used as defending or GK evidence.
const rates=new Map();
for(const x of intake){const u=x.usage;if(u.app>=5&&u.goals!==null&&u.assists!==null&&(x.position==='MID'||x.position==='FWD')){
 const key=x.ctx.leagueId+':'+x.position,rows=rates.get(key)??[];
 rows.push((u.goals+u.assists*(x.position==='MID'?1:.8))/u.app);rates.set(key,rows);
}}
const rows=[],comparablesByKey=new Map();
for(const {p,o,r,ctx,previous,position,role,supplemental,age:a,usage:u} of intake){
 const key=p.personKey,notes=[],priorReview=previous?.reviewSource??null;
 let dated=r.datedValuation?{date:r.datedValuation.date,eur:Number(r.datedValuation.market_value_in_eur),source:rawCohort.get(o.leagueId).historicalSources['player_valuations.csv.gz'].source}:null;
 if(dated&&(!Number.isFinite(dated.eur)||dated.eur<=0||Date.parse(dated.date)>Date.parse(BASE_DATE)))dated=null;
 const vintage=dated?monthsBack(dated.date):null;
 // Same model concept as independentOpeningEstimate: club, bounded senior
 // usage, age, secondary price prior; no valuation-only player rating.
 const keeper=position==='GK',effectiveAge=a-(keeper?2:0);
 const ageAdj=effectiveAge<21?(-2.2+clamp((u.share??.25)*1.8,0,1.5)):effectiveAge<=23?-.5:effectiveAge<=30?.8:effectiveAge<=34?-.1:effectiveAge<=37?-1.35:-2.4;
 const shareAdj=u.share===null?-1.2:clamp((u.share-.40)*9,-4,5.2);
 let performance=0,rate=null,medianRate=null,upperRate=null;
 if(u.app>=5&&u.goals!==null&&u.assists!==null&&(position==='MID'||position==='FWD')){
  rate=(u.goals+u.assists*(position==='MID'?1:.8))/u.app;
  const group=rates.get(ctx.leagueId+':'+position),med=quantile(group,.5),upper=quantile(group,.9);
  medianRate=med;upperRate=upper;
  performance=clamp((rate-med)/Math.max(.18,upper-med)*1.6,-.7,2.6)*clamp(u.app/(ctx.leagueId==='mls'?18:9),0,1);
 }else if(u.app>=5&&position==='DEF'&&u.assists!==null){performance=clamp(u.assists/u.app*2,0,.65);}
 // No use of attacking output for keeper or defensive deductions.
 const sparsePenalty=effectiveAge<=21&&(u.app===null||u.app<3)?-1.75:0;
 const abilityWithoutPrice=ctx.base+shareAdj+ageAdj+performance+sparsePenalty;
 const valuePrior=dated&&vintage<=30?priceRatingProxy(dated.eur,a,position,ctx):null;
 const priceFreshness=vintage===null?0:vintage<=12?.35:vintage<=20?.22:vintage<=30?.10:0;
 // This is deliberately a capped secondary signal; old price is not a current rating.
 const priceAdjustment=valuePrior===null?0:clamp((valuePrior-abilityWithoutPrice)*priceFreshness,-3.6,3.6);
 const sparse=u.share===null||u.share<.15;
 const priorAdjustment=previous&&!priorReview&&previous.position===position?clamp((previous.overall-(abilityWithoutPrice+priceAdjustment))*(sparse?.45:.24),sparse?-4:-2,sparse?4:2):0;
 let modelOverall=Math.round(clamp(abilityWithoutPrice+priceAdjustment+priorAdjustment,55,dated?84:79));
 if(previous&&!priorReview&&previous.position===position&&sparse)modelOverall=clamp(modelOverall,Math.max(55,previous.overall-3),Math.min(84,previous.overall+3));
 const edit=editorial.ratingReviews[key],locked=priorReview&&previous.position===position;
 assert(!priorReview||locked,'User-reviewed position mismatch '+key);
 const overall=locked?previous.overall:edit?.overall??modelOverall;
 if(locked)notes.push(priorReview);if(edit&&!locked)notes.push('new-proposed-editorial-rating');
 if(edit&&locked)notes.push('existing-review-wins');
 if(supplemental)notes.push('position-adjudication-only');
 if(u.share===null||u.app<5)notes.push('limited-current-first-team-usage');
 if(!dated)notes.push('no-dated-value');else if(vintage>12)notes.push('stale-valuation');
 if(p.loan||supplemental?.loan)notes.push('loan-restricted');
 assert(Number.isInteger(overall)&&overall>=52&&overall<=94,key);
 const reviewedCeiling=model.reviewedRealPotential.get(fold(p.name)+'|'+p.birthDate);
 const draftedCeiling=reviewedCeiling??edit?.potential??null;
 const potentialSource=reviewedCeiling!==undefined?'existing-user-potential-review':edit?.potential!==undefined?'proposed-editorial-potential':'existing-age-ability-model';
 // Use the existing career model; no arbitrary variety multiplier or value-based potential.
 const rawPotential=model.careerSkillModel.careerPotentialOverall(overall,a,position,key,{...(draftedCeiling!==null?{reviewedCeiling:draftedCeiling}:{}),...(u.share!==null?{seniorShare:u.share}:{})});
 const potential=Math.round(rawPotential);
 assert(Number.isInteger(potential)&&potential>=overall&&potential<=94,key);
 const cmp=priceComparables(overall,a,position,ctx);comparablesByKey.set(key,cmp);
 // Historical quote is carried unmodified as provenance only. Recent quotes
 // have most weight; stale records decay; no invented present-day quote.
 const weight=dated?(vintage<=12?.78:vintage<=18?.55:vintage<=24?.32:vintage<=30?.12:0):0;
 const blended=weight>0?Math.exp(Math.log(dated.eur)*weight+Math.log(cmp.median)*(1-weight)):cmp.median;
 const val=roundedValue(blended);
 const disagreement=dated&&weight>0?Math.abs(Math.log(dated.eur/cmp.median)):null;
 const lower=roundedValue(Math.min(val*.74,cmp.low,weight>0?dated.eur*.82:Infinity));
 const upper=roundedValue(Math.max(val*1.32,cmp.high,weight>0?dated.eur*1.18:0));
 const confidence=locked?'retained-reviewed-rating':edit?'proposed-editorial-rating':u.share===null||u.app<5?'limited-senior-evidence':dated&&vintage<=12?'corroborated-estimate':'participation-estimate';
 const valuationConfidence=weight===0?'model-only-review-required':weight<.55?'stale-anchor-review-required':disagreement>Math.log(3)?'price-model-conflict-review-required':'dated-anchor-estimate';
 if(valuationConfidence.endsWith('review-required'))notes.push(valuationConfidence);
 const loan=supplemental?.loan?{...supplemental.loan,status:'documented-A3-supplement',source:supplemental.source}:p.loan;
 const identity= {personKey:key,candidateId:o.candidateId,name:p.name,birthDate:p.birthDate,tmId:p.tmId,leagueId:o.leagueId,club:p.registeredClub,position,role,existingKey:previous?.key??null,sourceIdentityState:p.identityState,ratingInput:supplemental?'A3-position-review':'A2D-canonical'};
 const old=previous?{key:previous.key,club:previous.club,position:previous.position,overall:previous.overall,valueEur:previous.valueEur,confidence:previous.confidence,reviewSource:priorReview}:null;
 const evidence={usage:u,datedValue:dated,old,clubBase:ctx.base,components:{age:round(ageAdj),exposure:round(shareAdj),sparsePenalty,performance:round(performance),rate:rate===null?null:round(rate),medianRate,upperRate,valuePrior,valueAdjustment:round(priceAdjustment),valueWeight:priceFreshness,priorAdjustment:round(priorAdjustment)},modelOverall,editorial:edit??null,positionReview:supplemental??null,historicalSenior:r.historicalSeniorEvidence??null};
 const valInfo={eur:val,lowEur:lower,highEur:upper,confidence:valuationConfidence,asOf:BASE_DATE,datedAnchorWeight:weight,datedValueAgeMonths:vintage===null?null:round(vintage,1),baselineModelMedianEur:roundedValue(cmp.median),modelMedianEur:roundedValue(cmp.median),marketFactor:round(cmp.factor),comparatorCount:cmp.n,comparatorKeys:cmp.comparatorKeys,observedCurrentQuote:false};
 const marketHoldReasons=[...new Set([...p.marketHoldReasons.filter(s=>s!=='A3-ratings-and-values'),...(supplemental?['A3-position-adjudication-review']:[]),...(loan?['loan-no-ordinary-sale']:[]),...(valuationConfidence.endsWith('review-required')?['valuation-review-required']:[]),'A3-calibration-draft-not-released'])];
 rows.push({...identity,age:a,overall,overallConfidence:confidence,potential,potentialRaw:round(rawPotential),potentialSource,proposedPotentialCeiling:edit?.potential??null,existingPotentialCeiling:reviewedCeiling??null,valuation:valInfo,evidence,loan,ownershipState:p.ownershipState,rightsClub:loan?.owner??p.rightsClub,contract:p.contract,recruit:false,marketHoldReasons,reviewFlags:notes});
}
// Cross-fitted price calibration: use other recent dated anchors in the same
// league at similar ages/ability. Never fit the target against its own quote.
// Shrink estimates toward the existing-catalogue prior to avoid a noisy
// cohort's differing prices becoming a universal league-wide multiplier.
const recent=rows.filter(r=>r.evidence.datedValue&&r.valuation.datedValueAgeMonths<=12);
for(const r of rows){
 const ctx=clubContext.get(r.club),cmp=comparablesByKey.get(r.personKey),v=r.valuation,d=r.evidence.datedValue;
 const peer=recent.filter(x=>x.leagueId===r.leagueId&&x.personKey!==r.personKey).map(x=>{
  const c=clubContext.get(x.club),other=comparablesByKey.get(x.personKey);
  return {key:x.personKey,x:Math.log(x.evidence.datedValue.eur/other.median),
   w:Math.exp(-Math.abs(x.age-r.age)/4-Math.abs(x.overall-r.overall)/3-Math.abs(c.clubReputation-ctx.clubReputation)/2)*(x.position===r.position?1:.38)};
 }).sort((a,b)=>b.w-a.w||a.key.localeCompare(b.key,'en')).slice(0,55);
 assert(peer.length>=20,r.personKey);const multiplier=clamp(Math.exp(weightedQuantile(peer,.5)*.65),.48,1.65);
 const calibrated=cmp.median*multiplier,weight=v.datedAnchorWeight;
 const blended=weight>0?Math.exp(Math.log(d.eur)*weight+Math.log(calibrated)*(1-weight)):calibrated;
 v.eur=roundedValue(blended);v.lowEur=roundedValue(Math.min(v.eur*.74,cmp.low*multiplier,weight>0?d.eur*.82:Infinity));
 v.highEur=roundedValue(Math.max(v.eur*1.32,cmp.high*multiplier,weight>0?d.eur*1.18:0));
 v.modelMedianEur=roundedValue(calibrated);v.localMarketCalibration=round(multiplier);v.localCalibrationPeers=peer.length;
 v.localCalibrationKeys=peer.slice(0,5).map(p=>p.key);
 const conflict=weight>0&&Math.abs(Math.log(d.eur/calibrated))>Math.log(3);
 v.confidence=weight===0?'model-only-review-required':weight<.55?'stale-anchor-review-required':conflict?'price-model-conflict-review-required':'dated-anchor-estimate';
 r.reviewFlags=r.reviewFlags.filter(f=>!['model-only-review-required','stale-anchor-review-required','price-model-conflict-review-required'].includes(f));
 r.marketHoldReasons=r.marketHoldReasons.filter(f=>f!=='valuation-review-required');
 if(v.confidence.endsWith('review-required')){r.reviewFlags.push(v.confidence);r.marketHoldReasons.push('valuation-review-required');}
 if(r.evidence.old&&!r.evidence.old.reviewSource&&Math.abs(r.overall-r.evidence.old.overall)>=5)r.reviewFlags.push('large-provisional-rating-change-review');
}
rows.sort((a,b)=>a.leagueId.localeCompare(b.leagueId,'en')||a.club.localeCompare(b.club,'en')||a.personKey.localeCompare(b.personKey,'en'));
assert.equal(new Set(rows.map(r=>r.personKey)).size,rows.length);
const distribution=rs=>({count:rs.length,mean:round(mean(rs.map(x=>x.overall)),2),p10:quantile(rs.map(x=>x.overall),.1),median:quantile(rs.map(x=>x.overall),.5),p90:quantile(rs.map(x=>x.overall),.9),top:Math.max(...rs.map(x=>x.overall)),over80:rs.filter(x=>x.overall>=80).length,over85:rs.filter(x=>x.overall>=85).length,potential85:rs.filter(x=>x.potential>=85).length,byPosition:Object.fromEntries(['GK','DEF','MID','FWD'].map(p=>{const a=rs.filter(x=>x.position===p);return [p,{count:a.length,mean:a.length?round(mean(a.map(x=>x.overall)),2):null,median:quantile(a.map(x=>x.overall),.5)}]}))});
const summary={total:rows.length,a2dInput:1457,supplemental:rows.filter(r=>r.ratingInput==='A3-position-review').length,stillHeld:a2d.people.length-rows.length,retainedReviewed:rows.filter(r=>r.overallConfidence==='retained-reviewed-rating').length,newEditorial:rows.filter(r=>r.overallConfidence==='proposed-editorial-rating').length,existingKeyCount:rows.filter(r=>r.existingKey).length,potentialReviews:rows.filter(r=>r.potentialSource!=='existing-age-ability-model').length,valuationConfidence:{},ratingConfidence:{},byLeague:{},benchmarks:{},byClub:{},marketActivated:false};
for(const r of rows){summary.valuationConfidence[r.valuation.confidence]=(summary.valuationConfidence[r.valuation.confidence]??0)+1;summary.ratingConfidence[r.overallConfidence]=(summary.ratingConfidence[r.overallConfidence]??0)+1;}
for(const cfg of configs)summary.byLeague[cfg.id]=distribution(rows.filter(r=>r.leagueId===cfg.id));
for(const id of Object.keys(membership)){
 const rs=[...prior.values()].filter(r=>r.kind==='primary'&&r.leagueId===id);
 // Benchmark is actual reviewed opening catalogue, not a claim of external overall ratings.
 const clubTop=membership[id].map(club=>mean(rs.filter(r=>r.club===club).map(r=>r.overall).sort((a,b)=>b-a).slice(0,11)));
 summary.benchmarks[id]={count:rs.length,meanTop11:round(mean(clubTop),2),mean:round(mean(rs.map(r=>r.overall)),2),median:quantile(rs.map(r=>r.overall),.5),p90:quantile(rs.map(r=>r.overall),.9),top:Math.max(...rs.map(r=>r.overall)),over80:rs.filter(r=>r.overall>=80).length,over85:rs.filter(r=>r.overall>=85).length};
}
for(const [club,c] of clubContext){
 const rs=rows.filter(r=>r.club===club);assert(rs.length>0,club);
 const ordered=[...rs].sort((a,b)=>b.overall-a.overall);
 const min={GK:2,DEF:5,MID:5,FWD:4};
 summary.byClub[club]={leagueId:c.leagueId,count:rs.length,mean:round(mean(rs.map(r=>r.overall)),2),top11:round(mean(ordered.slice(0,11).map(r=>r.overall)),2),top:ordered[0].overall,highest:ordered.slice(0,3).map(r=>[r.name,r.overall]),keepers:rs.filter(r=>r.position==='GK').length,coverageHolds:Object.entries(min).filter(([k,v])=>rs.filter(r=>r.position===k).length<v).map(([k])=>k),aggregateValuationEur:rs.reduce((s,r)=>s+r.valuation.eur,0)};
}
for(const cfg of configs)summary.byLeague[cfg.id].meanTop11=round(mean(Object.values(summary.byClub).filter(c=>c.leagueId===cfg.id).map(c=>c.top11)),2);
const out={schema:1,phase:'A3',active:false,asOf:BASE_DATE,methodVersion:'cross-league-v1',sources:{a2d:sha(draftFile('identity-reconciliation-a2d.json')),cohorts:Object.fromEntries(configs.map(c=>[c.file,sha(draftFile(c.file))])),catalogue:Object.fromEntries(['p2-opening-data.js','p2-external-data.js','p2-opening-catalogue.js','player-development.js','verify-career-runtime.cjs'].map(f=>[f,crypto.createHash('sha256').update(historicalRuntime(f,manifest[f])).digest('hex')])),editorial:sha(path.join(__dirname,'a3-editorial.json')),raw:sourceHashes},assumptions:{valuation:'game estimate, not live quotes or transfer fees; ownership and contracts unchanged',potential:'existing careerPotentialOverall with stable person key, opening reference date; proposed ceilings require review',usage:'starts inferred from appearance minus sub-ins; sub-in weighted .32; MLS season totals may include playoffs',market:'all recruits false until approved A4/A5/A6 gates; position-only supplemental rows cannot bypass release gates'},clubContext:Object.fromEntries(clubContext),summary,players:rows};
fs.writeFileSync(output,JSON.stringify(out,null,2)+'\n');
console.log(JSON.stringify({...summary,byClub:undefined},null,2));
