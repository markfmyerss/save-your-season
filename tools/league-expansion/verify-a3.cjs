#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm'),crypto=require('node:crypto');
const ROOT=path.resolve(__dirname,'../..'),DIR=path.join(ROOT,'data/league-expansion'),read=f=>fs.readFileSync(f,'utf8'),json=f=>JSON.parse(read(f)),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),root=f=>path.join(ROOT,f),draft=f=>path.join(DIR,f);
const a2=json(draft('identity-reconciliation-a2d.json')),a3=json(draft('ratings-values-a3.json')),e=json(path.join(__dirname,'a3-editorial.json')),sources=process.argv[2]?path.resolve(process.argv[2]):null;
assert.equal(a3.active,false);assert.equal(a3.asOf,a2.asOf);assert.equal(a3.sources.a2d,sha(draft('identity-reconciliation-a2d.json')));
for(const [f,h] of Object.entries(a3.sources.cohorts))assert.equal(sha(draft(f)),h,f);
const {historicalRuntime}=require('./historical-runtime.cjs');
const historical=f=>historicalRuntime(f,a3.sources.catalogue[f]).toString('utf8');
for(const [f,h] of Object.entries(a3.sources.catalogue))historicalRuntime(f,h);
assert.equal(sha(path.join(__dirname,'a3-editorial.json')),a3.sources.editorial);
if(sources)for(const [f,obj] of Object.entries(a3.sources.raw))assert.equal(sha(path.join(sources,f)),obj.sha256,f);
const persons=new Map(a2.people.map(p=>[p.personKey,p])),obs=new Map();
for(const o of a2.observations){const arr=obs.get(o.personKey)??[];arr.push(o);obs.set(o.personKey,arr);}
const bykey=new Map(a3.players.map(p=>[p.personKey,p]));
assert.equal(a3.players.length,1465);assert.equal(bykey.size,a3.players.length);
assert.equal(new Set(a3.players.map(p=>p.candidateId)).size,a3.players.length);
const ids=a3.players.map(p=>p.tmId).filter(Boolean);assert.equal(new Set(ids).size,ids.length);
const reused=a3.players.map(p=>p.existingKey).filter(Boolean);assert.equal(new Set(reused).size,reused.length);
for(const p of a2.people){if(p.ratingStatus==='ready-for-rating-review')assert(bykey.has(p.personKey),p.personKey);else assert.equal(bykey.has(p.personKey),Object.hasOwn(e.positionReviews,p.personKey),p.personKey);}
const asset=f=>{const s=historical(f);return JSON.parse(s.slice(s.indexOf('=')+1,s.lastIndexOf(';')));};
const primary=asset('p2-opening-data.js'),external=asset('p2-external-data.js'),priors=new Map();
for(const [club,rs] of Object.entries(primary.clubs))for(const r of rs)priors.set(r[0],{key:r[0],club,name:r[1],position:r[2],birth:r[3],overall:r[6],valueEur:r[7],confidence:r[9],kind:'primary'});
for(const rs of Object.values(external.clubs))for(const r of rs)priors.set(r.key,{...r,kind:'external'});
const source=historical('p2-opening-catalogue.js'),reviews=vm.runInNewContext(source.slice(source.indexOf('const p2ForwardReviewVersion'),source.indexOf('function makeP2CatalogueProfile'))+'\n({p2ForwardReview,p2PositionReview})');
const ds=historical('player-development.js'),model=vm.runInNewContext(ds.slice(0,ds.indexOf('function trialDevelopmentCurve'))+'\n'+ds.slice(ds.indexOf('const reviewedRealPotential='),ds.indexOf('function realPotentialEvidence'))+'\n({careerSkillModel,reviewedRealPotential})');
const fold=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[øłđ]/g,l=>({ø:'o',ł:'l',đ:'d'})[l]).replace(/ß/g,'ss').replace(/[^a-z0-9]/g,'');
const close=(a,b)=>Math.abs(a-b)<.0011;
let locks=0,editorial=0,loans=0,supplemental=0,potentialOverrides=0,priceHolds=0,limited=0;
for(const r of a3.players){
 const p=persons.get(r.personKey),o=obs.get(r.personKey).find(o=>o.candidateId===r.candidateId);assert(p&&o,r.personKey);
 assert.equal(r.club,p.registeredClub);assert.equal(r.leagueId,o.leagueId);assert.equal(r.birthDate,p.birthDate);assert.equal(r.tmId,p.tmId);
 assert.equal(r.existingKey,p.existingKeys[0]?.key??null);
 if(r.ratingInput==='A3-position-review'){
  const edit=e.positionReviews[r.personKey];assert(edit&&o.ratingFlags.length===1&&o.ratingFlags[0]==='position-disagreement');assert.equal(p.identityState,'exact-source-identity');assert.equal(r.position,edit.position);assert.equal(r.role,edit.role);assert.equal(r.evidence.positionReview.source,edit.source);assert(r.marketHoldReasons.includes('A3-position-adjudication-review'));supplemental++;
 }else{assert(o.canonicalCurrent&&o.ratingStatus==='ready-for-rating-review');assert.equal(r.position,o.position);}
 assert.equal(r.recruit,false);assert(r.marketHoldReasons.includes('not-activated'));assert(r.marketHoldReasons.includes('A4-transfer-and-contract-policy'));assert(r.marketHoldReasons.includes('A5-live-source-verification'));assert(r.marketHoldReasons.includes('A3-calibration-draft-not-released'));
 assert.deepEqual(r.contract,p.contract,r.personKey);assert.equal(r.ownershipState,p.ownershipState);
 if(r.loan){assert.equal(r.loan.ordinaryTransferBlocked,true);assert(r.marketHoldReasons.includes('loan-no-ordinary-sale'));assert.equal(r.rightsClub,r.loan.owner);loans++;}
 else assert.equal(r.rightsClub,p.rightsClub);
 if(p.loan)assert.deepEqual(r.loan,p.loan);
 const prior=priors.get(r.existingKey),pr=prior&&reviews.p2PositionReview.get(prior.key),fw=prior&&reviews.p2ForwardReview.get(prior.key);
 if(pr||fw||prior?.confidence==='editorial-review'){
  assert.equal(r.overall,pr?.[2]??fw?.[1]??prior.overall,r.personKey);assert.equal(r.position,prior.position,r.personKey);assert.equal(r.overallConfidence,'retained-reviewed-rating');locks++;
 }else if(e.ratingReviews[r.personKey]){assert.equal(r.overall,e.ratingReviews[r.personKey].overall);assert.equal(r.overallConfidence,'proposed-editorial-rating');editorial++;}
 else {assert.equal(r.overall,r.evidence.modelOverall);assert(r.overall<=84);}
 if(r.overallConfidence==='limited-senior-evidence')limited++;
 assert(Number.isInteger(r.overall)&&r.overall>=52&&r.overall<=94);
 assert(Number.isInteger(r.potential)&&r.potential>=r.overall&&r.potential<=94);
 assert(r.age>=16&&r.age<=50);
 const ceiling=model.reviewedRealPotential.get(fold(r.name)+'|'+r.birthDate)??e.ratingReviews[r.personKey]?.potential;
 const expected=model.careerSkillModel.careerPotentialOverall(r.overall,r.age,r.position,r.personKey,{...(ceiling!==undefined?{reviewedCeiling:ceiling}:{}),...(r.evidence.usage.share!==null?{seniorShare:r.evidence.usage.share}:{})});
 assert(close(r.potentialRaw,expected),r.personKey);assert.equal(r.potential,Math.round(expected),r.personKey);
 if(r.potentialSource!=='existing-age-ability-model')potentialOverrides++;
 // Existing skill profile generator can materialize the exact proposed OVR;
 // broad roles are deliberate, not claims of exact positions.
 const state=model.careerSkillModel.initialSkillPath({identity:r.personKey,role:r.role,position:r.position,age:r.age,overall:r.overall,potential:expected});
 assert(Math.abs(model.careerSkillModel.continuousSkillOverall(state.attributes,state.role)-r.overall)<.05,r.personKey);
 if(r.age-(r.position==='GK'?2:0)>=29)assert.equal(r.potential,r.overall,r.personKey);
 const u=r.evidence.usage;if(u.share!==null){assert(u.share>=0&&u.share<=1);assert.equal(u.starts,u.app-u.subIns);assert(u.denominator>=u.app||u.formerClub);}
 else assert.equal(u.starts,null);
 const v=r.valuation;assert(v.eur>0&&v.lowEur<=v.eur&&v.eur<=v.highEur);assert.equal(v.observedCurrentQuote,false);assert.equal(v.asOf,a3.asOf);
 assert.equal(v.comparatorCount,45);for(const k of v.comparatorKeys)assert.equal(priors.get(k).kind,'primary');
 assert(v.localMarketCalibration>=.48&&v.localMarketCalibration<=1.65);assert.equal(v.localCalibrationPeers,55);
 for(const key of v.localCalibrationKeys){assert.notEqual(key,r.personKey);const other=bykey.get(key);assert(other&&other.leagueId===r.leagueId&&other.valuation.datedValueAgeMonths<=12&&other.evidence.datedValue);}
 if(v.datedAnchorWeight===0)assert.equal(v.confidence,'model-only-review-required');
 if(v.confidence.endsWith('review-required')){assert(r.marketHoldReasons.includes('valuation-review-required'));priceHolds++;}
 if(!r.evidence.datedValue)assert.equal(v.datedAnchorWeight,0);
}
assert.equal(locks,23);assert.equal(editorial,35);assert.equal(supplemental,8);assert.equal(loans,20);assert.equal(potentialOverrides,7);assert.equal(priceHolds,474);assert.equal(limited,287);
assert.equal(bykey.get('benfica:claudioecheverri').rightsClub,'Manchester City');assert.equal(bykey.get('benfica:claudioecheverri').loan.endExact,null);
assert.equal(bykey.get('exp:tm:1009732').potential,89);assert.equal(bykey.get('fcporto:diogocosta').overall,86);assert.equal(bykey.get('benfica:vangelispavlidis').overall,83);
assert.equal(bykey.get('exp:tm:28003').overall,88);assert.equal(bykey.get('exp:tm:38253').overall,84);
const summary=a3.summary,leagueCounts={'liga-portugal':451,eredivisie:484,mls:530};
for(const [l,n] of Object.entries(leagueCounts)){assert.equal(a3.players.filter(r=>r.leagueId===l).length,n);assert.equal(summary.byLeague[l].count,n);}
assert(summary.byLeague.mls.meanTop11<summary.benchmarks.championship.meanTop11&&summary.byLeague.mls.meanTop11>summary.benchmarks['segunda-division'].meanTop11);
for(const l of ['liga-portugal','eredivisie'])assert(summary.byLeague[l].meanTop11>summary.benchmarks.championship.meanTop11&&summary.byLeague[l].meanTop11<summary.benchmarks['ligue-1'].meanTop11);
assert.equal(Object.values(summary.byClub).filter(r=>r.coverageHolds.includes('GK')).length,13);
assert.equal(Object.values(summary.byClub).reduce((s,r)=>s+r.count,0),1465);assert.equal(Object.keys(summary.byClub).length,66);
assert.equal(summary.marketActivated,false);assert.equal(summary.stillHeld,1078);
console.log(JSON.stringify({ratingDrafts:a3.players.length,canonicalA2D:1457,supplemental,existingKeys:reused.length,lockedReviewedRatings:locks,proposedEditorialRatings:editorial,proposedPotentialCeilings:potentialOverrides,limitedRatingEvidence:limited,priceHolds,loanRestrictions:loans,keeperGateHolds:13,coverageGateHolds:Object.values(summary.byClub).filter(r=>r.coverageHolds.length).length,leagueCounts,meanTop11:Object.fromEntries(Object.entries(summary.byLeague).map(([k,v])=>[k,v.meanTop11])),marketActivated:false},null,2));
