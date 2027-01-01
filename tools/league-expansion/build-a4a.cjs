#!/usr/bin/env node
'use strict';
// Offline, inactive A4A finance estimates. Do not load this in browser runtime.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const ROOT=path.resolve(__dirname,'../..'),DIR=path.join(ROOT,'data/league-expansion');
const read=f=>fs.readFileSync(f,'utf8'),json=f=>JSON.parse(read(f)),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const file=f=>path.join(DIR,f),root=f=>path.join(ROOT,f);
// Defaults replay A4A; A5 passes a later ratings draft without editing A3.
const A3=process.env.EXPANSION_RATINGS??'ratings-values-a3.json',A2='identity-reconciliation-a2d.json',MLS='mlspa-wage-evidence-a4a.json',EU='european-wage-evidence-a4a.json';
const a3=json(file(A3)),a2=json(file(A2)),mls=json(file(MLS)),eu=json(file(EU));
const {historicalRuntime}=require('./historical-runtime.cjs');
const historicalHashes=json(file('finance-a4a.json')).runtimeEvidence;
assert.equal(a3.asOf,'2026-12-30');for(const x of [a3,a2,mls,eu])assert.equal(x.active,false);
for(const source of [mls,eu])for(const [f,h] of Object.entries(source.inputHashes))assert.equal(sha(file(f)),h,f);
const GBP=0.83490,USD=1.0894; // Same ECB date and GBP rate as market-values.js.
const fx={asOf:'2026-11-30',gbpPerEur:GBP,usdPerEur:USD,gbpPerUsd:GBP/USD,source:'https://www.ecb.europa.eu/stats/exchange/eurofxref/shared/pdf/2026/11/20261130.pdf'};
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n)),round=(n,d=3)=>Number(n.toFixed(d)),sum=a=>a.reduce((n,v)=>n+v,0),median=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?(s[Math.floor((s.length-1)/2)]+s[Math.ceil((s.length-1)/2)])/2:null;};
const roundPrice=n=>{const step=n<100000?10000:n<500000?25000:n<2000000?100000:n<10000000?250000:500000;return Math.max(25000,Math.round(n/step)*step);};
const roundWage=n=>Math.max(500,Math.round(n/500)*500);
const leagueIds=['liga-portugal','eredivisie','mls'];
const {makeContext}=require(root('verify-career-runtime.cjs'));
const ctx=makeContext('Arsenal',true,null,require('./a5-rehearsal.cjs').auditCheckout({active:true}),a3.asOf+'T18:00:00Z');
assert.equal(ctx.run('poundsPerEuro'),GBP);
const existing=JSON.parse(ctx.run(`JSON.stringify(worldActiveLeagues.flatMap(id=>careerLeagueCatalog.clubsFor(id).flatMap(club=>p2PrimaryRoster(club).map(p=>{
 const age=calculatePlayerAge(p.birthDate,'2026-12-30'),overall=p.p2OpeningOverall;
 if(age===null||age>25||!p.valueEur||!Number.isFinite(overall))return null;
 return {key:p.p2OpeningKey,name:p.name,club,leagueId:id,position:p.position,age,overall,potential:Math.round(careerSkillModel.careerPotentialOverall(overall,age,p.position,developmentIdentity(p,club),realPotentialEvidence(p,club))),valueEur:p.valueEur};
}))).filter(Boolean))`));
assert(existing.length>1700&&new Set(existing.map(p=>p.key)).size===existing.length);
const promising=p=>p.age<=23&&(p.potential>=84||p.potential>=80&&p.potential-p.overall>=7)||p.age<=25&&p.potential>=84&&p.potential-p.overall>=3;
function weightedMedian(rows){
 const sorted=[...rows].sort((a,b)=>a.p.valueEur-b.p.valueEur||a.p.key.localeCompare(b.p.key,'en'));
 const half=sum(sorted.map(r=>r.w))/2;let n=0;for(const r of sorted){n+=r.w;if(n>=half)return r.p.valueEur;}return sorted.at(-1).p.valueEur;
}
const audit={};
for(const p of a3.players.filter(promising)){
 const peers=existing.filter(x=>x.key!==p.existingKey&&x.position===p.position&&Math.abs(x.age-p.age)<=3&&Math.abs(x.overall-p.overall)<=4&&Math.abs(x.potential-p.potential)<=4)
  .map(x=>({p:x,w:Math.exp(-Math.abs(x.age-p.age)/2-Math.abs(x.overall-p.overall)/2-Math.abs(x.potential-p.potential)/2)}))
  .sort((a,b)=>b.w-a.w||a.p.key.localeCompare(b.p.key,'en')).slice(0,20);
 const peerMedian=peers.length>=5?weightedMedian(peers):null;
 // Conservatively retain a discount in international buying power, but a
 // high-upside player's underlying value should not disappear just because
 // he starts outside the biggest five leagues. These are design choices.
 const factor=Math.max(.75,p.valuation.marketFactor);
 const peerReference=peerMedian===null?null:peerMedian*factor;
 const threshold=Math.max(p.valuation.modelMedianEur*.5,peerReference===null?0:peerReference*.6);
 const underpriced=p.valuation.eur<threshold&&threshold-p.valuation.eur>=1e6;
 const proposed=underpriced&&peerReference!==null?Math.max(p.valuation.eur,roundPrice(Math.max(threshold,.6*p.valuation.modelMedianEur+.4*peerReference))):null;
 audit[p.personKey]={
  name:p.name,club:p.club,leagueId:p.leagueId,age:p.age,overall:p.overall,potential:p.potential,
  originalA3Eur:p.valuation.eur,datedAnchor:p.evidence.datedValue??null,a3ModelMedianEur:p.valuation.modelMedianEur,
  comparators:peers.map(({p:x,w})=>({...x,weight:round(w,6)})),peerMedianEur:peerMedian,marketFactor:factor,
  adjustedPeerEur:peerReference===null?null:Math.round(peerReference),reviewThresholdEur:Math.round(threshold),
  status:underpriced?(proposed!==null?'proposed-price-correction-review-required':'underpriced-insufficient-peer-review-required'):peers.length<5?'thin-peer-review-required':'no-material-underpricing-flag',
  proposedGameEur:proposed,approved:false
 };
}
const persons=new Map(a2.people.map(p=>[p.personKey,p]));
assert.equal(persons.size,a2.people.length);
const ageBand=p=>p.age<=20?'u21':p.age<=24?'21-24':'25+';
// Use the pre-correction A3 value to model a wage. An appreciation of a
// prospect's game value must not make his existing weekly pay jump.
const rawWage=p=>8000+26000*(p.valuation.eur*GBP/1e7)**.76;
const wageGroup=p=>p.leagueId==='mls'?'all':a3.clubContext[p.club].clubReputation>=1.9||a3.summary.byClub[p.club].top11>=77.5?'higher-stature':'other';
const wageEvidence=p=>{
 if(p.leagueId==='mls'){
  const e=mls.exactMatches[p.personKey];
  return e?{kind:'mlspa-published-2026-base',weekly:e.baseAnnualUsd*GBP/USD/52,sourceAsOf:mls.source.asOf}:null;
 }
 const e=eu.exactMatches[p.personKey];
 return e?{kind:'salarysport-third-party-estimate',weekly:e.weeklyGbpReported,sourceAsOf:eu.sourceAsOf}:null;
};
const calibration={};
for(const id of leagueIds){
 const rows=a3.players.filter(p=>p.leagueId===id&&!p.loan&&wageEvidence(p)).map(p=>({p,ratio:wageEvidence(p).weekly/rawWage(p)}));
 // Keep the existing lower-division fallback scale as a weak prior; nearby
 // age and club reported data determine the calibrated model. Never use a
 // borrower's reported gross salary as a payroll/club wage anchor.
 const prior=.5; // existing Championship fallback ratio; not an observed wage
 const sampleMedian=median(rows.map(r=>r.ratio));
 // Portugal's report sample is concentrated in high-stature clubs. Equal
 // weight to represented club medians prevents those teams determining a
 // smaller club's fallback wages, then shrink the stature/age subgroups.
 const clubMedians=Object.keys(a3.clubContext).map(club=>median(rows.filter(r=>r.p.club===club).map(r=>r.ratio))).filter(Number.isFinite);
 const clubMedianRatio=median(clubMedians),leagueWeight=clubMedians.length/(clubMedians.length+4);
 const leagueFactor=clamp((1-leagueWeight)*prior+leagueWeight*clubMedianRatio,.12,1.25);
 const groups={};
 for(const g of id==='mls'?['all']:['higher-stature','other']){
  const sample=rows.filter(r=>wageGroup(r.p)===g),m=median(sample.map(r=>r.ratio)),w=sample.length/(sample.length+12);
  const groupFactor=clamp(w*(m??leagueFactor)+(1-w)*leagueFactor,.12,1.25),bands={};
  for(const b of ['u21','21-24','25+']){
   const subset=sample.filter(r=>ageBand(r.p)===b).map(r=>r.ratio),weight=subset.length/(subset.length+12),med=median(subset);
   bands[b]={count:subset.length,medianRatio:med===null?null:round(med,6),factor:round(clamp(weight*(med??groupFactor)+(1-weight)*groupFactor,.1,1.25),6)};
  }
  groups[g]={count:sample.length,medianRatio:m===null?null:round(m,6),factor:round(groupFactor,6),bands};
 }
 const clubs={};
 for(const [club,c] of Object.entries(a3.clubContext).filter(([,c])=>c.leagueId===id)){
  const g=wageGroup({club,leagueId:id}),sample=rows.filter(r=>r.p.club===club).map(r=>r.ratio/groups[g].bands[ageBand(r.p)].factor);
  const m=median(sample),w=sample.length/(sample.length+8);
  clubs[club]={group:g,count:sample.length,medianResidual:m===null?null:round(m,6),factor:round(clamp(1-w+w*(m??1),.55,1.55),6)};
 }
 calibration[id]={count:rows.length,representedClubs:clubMedians.length,prior,sampleMedianRatio:round(sampleMedian,6),clubMedianRatio:round(clubMedianRatio,6),leagueFactor:round(leagueFactor,6),groups,clubs};
}
const rows=[];
for(const p of a3.players){
 const owner=persons.get(p.personKey);assert(owner&&p.recruit===false);
 const proposed=audit[p.personKey]?.proposedGameEur??null;
 const gameValueEur=proposed??p.valuation.eur,gameValueGbp=Math.round(gameValueEur*GBP);
 const league=calibration[p.leagueId],factor=clamp(league.groups[wageGroup(p)].bands[ageBand(p)].factor*league.clubs[p.club].factor,.10,1.35);
 const modelWage=roundWage(rawWage(p)*factor),e=wageEvidence(p);
 let wageGbp=modelWage,kind='model-only-game-wage',conflict=false;
 if(e?.kind==='mlspa-published-2026-base'){
  wageGbp=Math.round(e.weekly);kind='mlspa-historical-base-reference';
 }else if(e?.kind==='salarysport-third-party-estimate'){
  // Do not convert the report into a verified fact; large disagreements
  // remain a separate review and use the conservative calibrated fallback.
  conflict=Math.max(modelWage/e.weekly,e.weekly/modelWage)>3;
  if(!conflict){wageGbp=roundWage(.7*e.weekly+.3*modelWage);kind='third-party-estimate-blend';}
  else kind='model-wage-report-conflict-review';
 }
 const reasons=[...p.marketHoldReasons];
 if(audit[p.personKey]&&audit[p.personKey].status!=='no-material-underpricing-flag')reasons.push('A4A-prospect-price-review');
 if(conflict)reasons.push('A4A-wage-report-conflict-review');
 if(!e)reasons.push('A4A-model-only-wage');
 if(p.leagueId==='mls')reasons.push('A4B-mls-roster-rights-finance-policy');
 const fee=p.loan?null:ctx.run(`sellerTerms({marketValue:${gameValueGbp},age:${p.age},playingShare:null,daysRemaining:null}).minimum`);
 rows.push({
  personKey:p.personKey,existingKey:p.existingKey,leagueId:p.leagueId,club:p.club,age:p.age,position:p.position,overall:p.overall,potential:p.potential,
  a3ValueEur:p.valuation.eur,proposedValueEur:proposed,gameValueEur,gameValueGbp,neutralNonLoanFeeReferenceGbp:fee,
  wage:{weeklyGbpReference:wageGbp,modelWeeklyGbp:modelWage,modelFactor:round(factor,6),kind,sourceEvidenceKey:e?p.personKey:null,
    sourceAsOf:e?.sourceAsOf??null,reportedWeeklyGbp:e?Math.round(e.weekly):null,currentWageVerified:false,capChargeGbp:null,wagePayer:null},
  loanRestricted:!!p.loan,rightsClub:p.rightsClub,ownershipState:p.ownershipState,contract:{...p.contract},ordinarySaleEligible:false,recruit:false,
  marketHoldReasons:[...new Set(reasons)]
 });
}
const byKey=new Map(rows.map(r=>[r.personKey,r]));assert.equal(byKey.size,a3.players.length);
const clubs={};
for(const [club,c] of Object.entries(a3.clubContext)){
 const players=rows.filter(p=>p.club===club),notKnownBorrowed=players.filter(p=>!p.loanRestricted);
 const draftValue=sum(players.map(p=>p.gameValueEur)),baseValue=sum(players.map(p=>p.a3ValueEur));
 // Not owned assets or cash: sum of non-loan *rated registered* estimates
 // only, with other rights still unresolved, no invented missing players.
 const valueGbpMillions=sum(notKnownBorrowed.map(p=>p.gameValueEur))*GBP/1e6;
 const generic={
  januaryGbpMillions:round(Math.max(2,Math.min(60,valueGbpMillions*.075))),
  summerGbpMillions:round(Math.max(5,Math.min(150,valueGbpMillions*.18)))
 };
 const lower={januaryGbpMillions:Math.max(.5,valueGbpMillions*.025),summerGbpMillions:Math.max(1,valueGbpMillions*.08)};
 const strength=a3.summary.byClub[club].top11,blend=clamp((strength-73)/7,0,1);
 const transferBudgetDraft=c.leagueId==='mls'?null:{
  januaryGbpMillions:round(lower.januaryGbpMillions*(1-blend)+generic.januaryGbpMillions*blend),
  summerGbpMillions:round(lower.summerGbpMillions*(1-blend)+generic.summerGbpMillions*blend),
  topFlightBlend:round(blend,6),basis:'existing CPU top-flight and second-tier formulas, blended by current top-eleven OVR; model only'
 };
 const grossWageReference=sum(players.map(p=>p.wage.weeklyGbpReference)),nonLoanWageReference=sum(notKnownBorrowed.map(p=>p.wage.weeklyGbpReference));
 const wageCap=Math.max(12000,...notKnownBorrowed.map(p=>p.wage.weeklyGbpReference))*1.2;
 const wageRoom=Math.max(wageCap*.5,nonLoanWageReference*.12);
 const money=c.leagueId==='mls'?'USD':'EUR';
 const toDisplay=money==='USD'?USD/GBP:1/GBP;
 const snap=mls.clubSnapshotTotals[club]??null;
 const budgetHolds=a3.summary.byClub[club].coverageHolds;
 clubs[club]={
  club,leagueId:c.leagueId,displayCurrency:money,clubEspnId:c.espnId,season:c.season,top11Overall:strength,ratedRegisteredCount:players.length,
  coverageHolds:budgetHolds,loanRestrictedCount:players.length-notKnownBorrowed.length,rightsUnverifiedCount:players.filter(p=>!['documented-club-rights','documented-loan'].includes(p.ownershipState)).length,
  valuation:{originalA3RatedRegistrationSumEur:baseValue,proposedRatedRegistrationSumEur:draftValue,nonLoanRatedRegistrationReferenceGbpMillions:round(valueGbpMillions,6),
   nonLoanRatedRegistrationReferenceDisplayMillions:round(valueGbpMillions*toDisplay,6),ownedSquadAssetValue:null,fullSquadCovered:false},
  transfer:{historicalJanuaryFees:null,observedSummerBalance:null,actualCash:null,genericTopFlightReference:generic,proposedCpuBudget:transferBudgetDraft,openingWallet:null,releaseReady:false},
  wages:{ratedRosterGrossWeeklyReferenceGbp:grossWageReference,nonLoanRatedWeeklyReferenceGbp:nonLoanWageReference,nonLoanRatedAnnualReferenceDisplay:Math.round(nonLoanWageReference*52*toDisplay),
   sourceMatches:players.filter(p=>p.wage.sourceEvidenceKey).length,modelFallbacks:players.filter(p=>p.wage.kind.startsWith('model')).length,
   wageConflictHolds:players.filter(p=>p.wage.kind==='model-wage-report-conflict-review').length,actualClubPayroll:null,mlspaOctoberSnapshot:snap,
   proposedRecruitmentWageCapGbp:c.leagueId==='mls'?null:Math.round(wageCap),
   proposedRecruitmentWageRoomGbp:c.leagueId==='mls'?null:Math.round(wageRoom),
   capCharges:null},
  releaseReady:false,releaseHolds:[...budgetHolds.map(p=>'roster-coverage-'+p),'inactive-draft','partial-registration-and-ownership','A4C-market-and-contract-integration','A5-live-source-review',...(c.leagueId==='mls'?['A4B-mls-finance-and-rights-policy']:[])]
 };
}
const summary={players:rows.length,clubs:Object.keys(clubs).length,highPotentialAudited:Object.keys(audit).length,
 proposedPriceCorrections:Object.values(audit).filter(x=>x.proposedGameEur!==null).length,
 insufficientPeerReview:Object.values(audit).filter(x=>x.status.includes('thin-peer')||x.status.includes('insufficient-peer')).length,
 mlsHistoricalWageMatches:rows.filter(p=>p.wage.kind==='mlspa-historical-base-reference').length,
 europeanWageReports:rows.filter(p=>p.wage.sourceAsOf===eu.sourceAsOf&&p.leagueId!=='mls').length,
 wageReportConflicts:rows.filter(p=>p.wage.kind==='model-wage-report-conflict-review').length,
 loanRestricted:rows.filter(p=>p.loanRestricted).length,releaseReady:false,byLeague:{}};
for(const id of leagueIds){
 const list=Object.values(clubs).filter(c=>c.leagueId===id),players=rows.filter(p=>p.leagueId===id);
 summary.byLeague[id]={clubs:list.length,ratedPlayers:players.length,priceCorrections:players.filter(p=>p.proposedValueEur!==null).length,
  valueEur:sum(list.map(c=>c.valuation.proposedRatedRegistrationSumEur)),
  nonLoanRatedAnnualWageReferenceDisplay:sum(list.map(c=>c.wages.nonLoanRatedAnnualReferenceDisplay)),displayCurrency:list[0].displayCurrency,
  medianProposedJanuaryGbpMillions:id==='mls'?null:round(median(list.map(c=>c.transfer.proposedCpuBudget.januaryGbpMillions)),3),
  medianProposedSummerGbpMillions:id==='mls'?null:round(median(list.map(c=>c.transfer.proposedCpuBudget.summerGbpMillions)),3),
  sourceMatches:sum(list.map(c=>c.wages.sourceMatches)),clubsWithCoverageHolds:list.filter(c=>c.coverageHolds.length).length};
}
const output={
 schema:1,phase:'A4A',active:false,asOf:a3.asOf,methodVersion:'a4a-finance-draft-v1',
 inputs:Object.fromEntries([A3,A2,MLS,EU].map(f=>[f,sha(file(f))])),
 runtimeEvidence:Object.fromEntries(['market-values.js','transfer-offers.js','budgets.js','budget-history.js','negotiation-model.js','p2-opening-data.js','p2-opening-catalogue.js','player-development.js'].map(f=>[f,crypto.createHash('sha256').update(historicalRuntime(f,historicalHashes[f])).digest('hex')])),
 currency:fx,financeContext:{uefaFy2024:{source:'https://ecfil.uefa.com/',report:'The European Club Finance and Investment Landscape 2025, chapter 6 KPI appendix, FY2024 country pages for Netherlands and Portugal',
  definition:'Reported whole-club wage costs, all staff; contextual comparison only, not current player salary or payroll targets',ligaPortugalAggregateEurMillions:471,eredivisieAggregateEurMillions:523}},
 assumptions:{priceReview:'age <=23 and POT >=84 or POT >=80 with gap >=7; age <=25 and POT >=84 with gap >=3. Same broad position, age ±3, OVR/POT ±4; nearest 20, >=5 for median. Weighted by exp(-sum(abs differences)/2). Underpriced if below max(half A3 model median, 60% adjusted peer median) by >= EUR1m; 60% A3 model + 40% adjusted peer (minimum threshold) for review only.',
  salary:'Exact historical MLS annual base USD -> GBP/52; European unverified estimates blended 70/30 with calibrated model unless >3x disagreement. Fallback raw existing value-wage curve by pre-correction A3 value, equal-weight represented club medians, European stature/age band and club shrinkage; no current wages or payroll obligations claimed.',
  budget:'Only rated registration values excluding known loans; unknown ownership is not property. Existing CPU floor/cap formulas, top-flight vs second-tier interpolation by top11 OVR. MLS generic comparator only; A4B policy required; no usable wallets.',
  seller:'Neutral existing sellerTerms reference, age only, unknown minutes/contract, no rivalry; not seller intent or eligible fee; loan rows have no ordinary sale reference.',
  scope:'No new market entrants, ratings/ceiling approval, borrower wage payer, contract expiry, or cap charge asserted. Draft only.'},
 salaryCalibration:calibration,prospectAudit:audit,clubs,players:rows,summary
};
const out=path.resolve(process.argv[2]??file('finance-a4a.json'));
fs.writeFileSync(out,JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify(summary,null,2));
