#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const ROOT=path.resolve(__dirname,'../..'),DIR=path.join(ROOT,'data/league-expansion');
const file=f=>path.join(DIR,f),json=f=>JSON.parse(fs.readFileSync(f,'utf8')),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const a=json(file('ratings-values-a3.json')),d=json(file('identity-reconciliation-a2d.json')),f=json(file('finance-a4a.json')),m=json(file('mlspa-wage-evidence-a4a.json')),e=json(file('european-wage-evidence-a4a.json')),mlsCohort=json(file('mls-a2c.json'));
const {makeContext}=require(path.join(ROOT,'verify-career-runtime.cjs'));
const ctx=makeContext('Arsenal',true,null,require('./a5-rehearsal.cjs').inactiveCheckout(),'2026-12-30T18:00:00Z');
assert.equal(f.active,false);assert.equal(f.asOf,a.asOf);assert.equal(f.summary.releaseReady,false);
for(const [key,h] of Object.entries(f.inputs))assert.equal(sha(file(key)),h,key);
const {historicalRuntime}=require('./historical-runtime.cjs');
for(const [key,h] of Object.entries(f.runtimeEvidence))historicalRuntime(key,h);
for(const src of [m,e])for(const [key,h] of Object.entries(src.inputHashes))assert.equal(sha(file(key)),h,key);
const {gbpPerEur:g,usdPerEur:u,gbpPerUsd:gu}=f.currency;
assert.equal(g,ctx.run('poundsPerEuro'));assert.equal(u,1.0894);assert.equal(gu,g/u);
const pmap=new Map(a.players.map(p=>[p.personKey,p])),person=new Map(d.people.map(p=>[p.personKey,p])),rmap=new Map(f.players.map(p=>[p.personKey,p]));
assert.equal(rmap.size,1465);assert.equal(f.players.length,pmap.size);
const fold=s=>String(s??'').normalize('NFD').toLowerCase().replace(/\p{M}/gu,'').replace(/[øłđ]/g,l=>({ø:'o',ł:'l',đ:'d'})[l]).replace(/ß/g,'ss').replace(/[^a-z0-9]/g,'');
const mlsByCandidate=new Map(mlsCohort.players.map(p=>[p.candidateId,p]));
const aliasMap={'Atlanta United':'Atlanta United FC','CF Montreal':'CF Montréal','Chicago Fire':'Chicago Fire FC','DC United':'D.C. United','Houston Dynamo':'Houston Dynamo FC','Inter Miami':'Inter Miami CF','Minnesota United':'Minnesota United FC','New York Red Bulls':'Red Bull New York','St. Louis City SC':'St. Louis CITY SC'};
const posMap={Goalkeeper:'GK','Center-back':'DEF','Left-back':'DEF','Right-back':'DEF','Central Midfield':'MID','Defensive Midfield':'MID','Attacking Midfield':'MID','Right Midfield':'MID','Left Midfield':'MID','Center Forward':'FWD','Left Wing':'FWD','Right Wing':'FWD'};
const sum=a=>a.reduce((n,x)=>n+x,0),close=(a,b,eps=0.00101)=>assert(Math.abs(a-b)<=eps,`${a} != ${b}`);
assert.equal(m.source.asOf,'2026-10-09');assert.equal(m.sourceRows,970);assert.equal(m.matchedPlayers,470);assert.equal(Object.keys(m.exactMatches).length,470);assert.equal(m.unmatchedA3Players,60);
assert.equal(sum(Object.values(m.sourceRowsNotMatched))+m.matchedPlayers,m.sourceRows);
assert.equal(Object.keys(m.clubSnapshotTotals).length,30);
assert.equal(sum(Object.values(m.clubSnapshotTotals).map(r=>r.rowCount)),963);
let names=new Set();
for(const [key,s] of Object.entries(m.exactMatches)){
 const p=pmap.get(key),q=mlsByCandidate.get(p.candidateId);
 assert(p&&p.leagueId==='mls');assert.equal(aliasMap[s.sourceClub]??s.sourceClub,p.club);
 const aliases=[p.name,q.name,q.official?.name,q.official?.fullName,q.official?.profileName,q.espn?.name,q.espn?.fullName].map(fold);
 assert(aliases.includes(fold(s.sourceName)));assert.equal(posMap[s.sourcePosition],p.position);
 const k=p.club+':'+fold(s.sourceName);assert(!names.has(k));names.add(k);
 assert(s.baseAnnualUsd>0&&s.guaranteedAnnualUsd>=s.baseAnnualUsd);
}
assert.equal(e.matchedPlayers,125);assert.equal(Object.keys(e.exactMatches).length,125);
for(const [key,s] of Object.entries(e.exactMatches)){
 const p=pmap.get(key),p2=person.get(key);assert(['liga-portugal','eredivisie'].includes(p.leagueId));
 assert(p2.contractEvidence.some(c=>c.name===s.sourceName&&c.reportedClub===s.sourceClub&&c.club===p.club&&c.age===s.reportedAge&&c.age===p.age&&c.expiryMonth===s.expiryMonthReported&&c.url===s.url));
 assert(s.weeklyGbpReported>0&&Math.abs(s.annualGbpReported-52*s.weeklyGbpReported)<=52);
}
for(const [source,s] of Object.entries(e.sources))assert.equal(d.sources[source].sha256,s.sha256);
const high=p=>p.age<=23&&(p.potential>=84||p.potential>=80&&p.potential-p.overall>=7)||p.age<=25&&p.potential>=84&&p.potential-p.overall>=3;
assert.deepEqual(Object.keys(f.prospectAudit).sort(),a.players.filter(high).map(p=>p.personKey).sort());
let correctionCount=0;
const existing=JSON.parse(ctx.run(`JSON.stringify(Object.fromEntries(worldActiveLeagues.flatMap(id=>careerLeagueCatalog.clubsFor(id).flatMap(club=>p2PrimaryRoster(club).map(p=>{
 const age=calculatePlayerAge(p.birthDate,'2026-12-30'),overall=p.p2OpeningOverall;
 if(age===null||age>25||!p.valueEur||!Number.isFinite(overall))return null;
 return [p.p2OpeningKey,{key:p.p2OpeningKey,name:p.name,club,leagueId:id,position:p.position,age,overall,potential:Math.round(careerSkillModel.careerPotentialOverall(overall,age,p.position,developmentIdentity(p,club),realPotentialEvidence(p,club))),valueEur:p.valueEur}];
}))).filter(Boolean)))`));
for(const [key,v] of Object.entries(f.prospectAudit)){
 const p=pmap.get(key);assert.equal(v.originalA3Eur,p.valuation.eur);assert.deepEqual(v.datedAnchor,p.evidence.datedValue??null);
 assert.equal(v.approved,false);assert.equal(v.overall,p.overall);assert.equal(v.potential,p.potential);
 assert(v.comparators.length<=20);assert.equal(new Set(v.comparators.map(x=>x.key)).size,v.comparators.length);
 // Verify the comparator set independently from actual frozen primary peers.
 const nearest=Object.values(existing).filter(x=>x.key!==p.existingKey&&x.position===p.position&&Math.abs(x.age-p.age)<=3&&Math.abs(x.overall-p.overall)<=4&&Math.abs(x.potential-p.potential)<=4)
  .map(x=>({...x,weight:Math.exp(-Math.abs(x.age-p.age)/2-Math.abs(x.overall-p.overall)/2-Math.abs(x.potential-p.potential)/2)}))
  .sort((a,b)=>b.weight-a.weight||a.key.localeCompare(b.key,'en')).slice(0,20);
 assert.deepEqual(v.comparators.map(q=>q.key),nearest.map(q=>q.key));
 for(const q of v.comparators){const {weight,...peer}=q;assert.deepEqual(peer,existing[q.key]);}
 const factor=Math.max(.75,p.valuation.marketFactor);assert.equal(v.marketFactor,factor);
 let peer=null;if(nearest.length>=5){
  const sorted=[...nearest].sort((a,b)=>a.valueEur-b.valueEur||a.key.localeCompare(b.key,'en')),half=sum(sorted.map(x=>x.weight))/2;
  let total=0;peer=sorted.find(x=>(total+=x.weight)>=half).valueEur;
 }
 assert.equal(v.peerMedianEur,peer);
 const adj=peer===null?null:peer*factor;
 assert.equal(v.adjustedPeerEur,adj===null?null:Math.round(adj));
 const threshold=Math.max(p.valuation.modelMedianEur*.5,adj===null?0:adj*.6);
 assert.equal(v.reviewThresholdEur,Math.round(threshold));
 const flagged=p.valuation.eur<threshold&&threshold-p.valuation.eur>=1e6;
 if(flagged&&adj!==null){
  const raw=Math.max(threshold,.6*p.valuation.modelMedianEur+.4*adj);
  const step=raw<100000?10000:raw<500000?25000:raw<2000000?100000:raw<10000000?250000:500000;
  assert.equal(v.proposedGameEur,Math.max(p.valuation.eur,Math.max(25000,Math.round(raw/step)*step)));
  assert.equal(v.status,'proposed-price-correction-review-required');correctionCount++;
 }else{assert.equal(v.proposedGameEur,null);}
}
assert.equal(Object.keys(f.prospectAudit).length,29);assert.equal(correctionCount,9);
assert.equal(f.prospectAudit['exp:tm:1009732'].originalA3Eur,6250000);
assert.equal(f.prospectAudit['exp:tm:1009732'].proposedGameEur,25000000);
let reportConflicts=0,loans=0;
for(const r of f.players){
 const p=pmap.get(r.personKey);assert(p);for(const k of ['club','leagueId','existingKey','age','position','overall','potential','rightsClub','ownershipState'])assert.deepEqual(r[k],p[k],r.personKey+':'+k);
 assert.deepEqual(r.contract,p.contract);assert.equal(r.recruit,false);assert.equal(r.ordinarySaleEligible,false);
 assert(p.marketHoldReasons.every(x=>r.marketHoldReasons.includes(x)));
 assert.equal(r.a3ValueEur,p.valuation.eur);assert.equal(r.proposedValueEur,f.prospectAudit[r.personKey]?.proposedGameEur??null);assert.equal(r.gameValueEur,r.proposedValueEur??r.a3ValueEur);
 assert.equal(r.gameValueGbp,Math.round(r.gameValueEur*g));
 if(p.loan){assert.equal(r.loanRestricted,true);assert.equal(r.neutralNonLoanFeeReferenceGbp,null);loans++;}
 else {assert.equal(r.loanRestricted,false);assert.equal(r.neutralNonLoanFeeReferenceGbp,ctx.run(`sellerTerms({marketValue:${r.gameValueGbp},age:${p.age},playingShare:null,daysRemaining:null}).minimum`));}
 const w=r.wage;assert.equal(w.currentWageVerified,false);assert.equal(w.capChargeGbp,null);assert.equal(w.wagePayer,null);assert(Number.isSafeInteger(w.weeklyGbpReference)&&w.weeklyGbpReference>0);
 assert(w.modelFactor>=.1&&w.modelFactor<=1.35);
 const raw=8000+26000*(p.valuation.eur*g/1e7)**.76;
 const cb=f.salaryCalibration[p.leagueId],ageBand=p.age<=20?'u21':p.age<=24?'21-24':'25+';
 const group=p.leagueId==='mls'?'all':a.clubContext[p.club].clubReputation>=1.9||a.summary.byClub[p.club].top11>=77.5?'higher-stature':'other';
 assert.equal(cb.clubs[p.club].group,group);
 const factor=Math.max(.1,Math.min(1.35,cb.groups[group].bands[ageBand].factor*cb.clubs[p.club].factor));
 assert.equal(w.modelFactor,Number(factor.toFixed(6)));
 assert.equal(w.modelWeeklyGbp,Math.max(500,Math.round(raw*factor/500)*500));
 if(m.exactMatches[r.personKey]){
  const s=m.exactMatches[r.personKey];assert.equal(w.kind,'mlspa-historical-base-reference');assert.equal(w.weeklyGbpReference,Math.round(s.baseAnnualUsd*g/u/52));assert.equal(w.sourceAsOf,m.source.asOf);
 }else if(e.exactMatches[r.personKey]){
  const s=e.exactMatches[r.personKey];assert.equal(w.sourceAsOf,e.sourceAsOf);assert.equal(w.reportedWeeklyGbp,s.weeklyGbpReported);
  if(Math.max(w.modelWeeklyGbp/s.weeklyGbpReported,s.weeklyGbpReported/w.modelWeeklyGbp)>3){
   assert.equal(w.kind,'model-wage-report-conflict-review');assert.equal(w.weeklyGbpReference,w.modelWeeklyGbp);reportConflicts++;
  }else{assert.equal(w.kind,'third-party-estimate-blend');assert.equal(w.weeklyGbpReference,Math.max(500,Math.round((.7*s.weeklyGbpReported+.3*w.modelWeeklyGbp)/500)*500));}
 }else{assert.equal(w.kind,'model-only-game-wage');assert.equal(w.reportedWeeklyGbp,null);assert.equal(w.sourceEvidenceKey,null);}
 if(r.leagueId==='mls')assert(r.marketHoldReasons.includes('A4B-mls-roster-rights-finance-policy'));
}
assert.equal(loans,20);assert.equal(reportConflicts,f.summary.wageReportConflicts);
assert.equal(Object.keys(f.clubs).length,66);
for(const [club,c] of Object.entries(f.clubs)){
 const list=f.players.filter(p=>p.club===club),nonLoan=list.filter(p=>!p.loanRestricted),base=sum(nonLoan.map(p=>p.gameValueEur))*g/1e6;
 assert(list.length>0);assert.equal(c.ratedRegisteredCount,list.length);assert.deepEqual(c.coverageHolds,a.summary.byClub[club].coverageHolds);
 assert.equal(c.valuation.proposedRatedRegistrationSumEur,sum(list.map(p=>p.gameValueEur)));assert.equal(c.valuation.originalA3RatedRegistrationSumEur,sum(list.map(p=>p.a3ValueEur)));
 close(c.valuation.nonLoanRatedRegistrationReferenceGbpMillions,base);assert.equal(c.valuation.ownedSquadAssetValue,null);assert.equal(c.valuation.fullSquadCovered,false);
 assert.equal(c.transfer.openingWallet,null);assert.equal(c.transfer.actualCash,null);assert.equal(c.transfer.historicalJanuaryFees,null);assert.equal(c.transfer.observedSummerBalance,null);assert.equal(c.releaseReady,false);
 const jan=Math.max(2,Math.min(60,base*.075)),summer=Math.max(5,Math.min(150,base*.18));close(c.transfer.genericTopFlightReference.januaryGbpMillions,jan);close(c.transfer.genericTopFlightReference.summerGbpMillions,summer);
 const wageTotal=sum(nonLoan.map(p=>p.wage.weeklyGbpReference));assert.equal(c.wages.nonLoanRatedWeeklyReferenceGbp,wageTotal);assert.equal(c.wages.ratedRosterGrossWeeklyReferenceGbp,sum(list.map(p=>p.wage.weeklyGbpReference)));assert.equal(c.wages.actualClubPayroll,null);assert.equal(c.wages.capCharges,null);
 if(c.leagueId==='mls'){
  assert.equal(c.displayCurrency,'USD');assert.equal(c.transfer.proposedCpuBudget,null);assert.equal(c.wages.proposedRecruitmentWageCapGbp,null);assert.equal(c.wages.proposedRecruitmentWageRoomGbp,null);assert.deepEqual(c.wages.mlspaOctoberSnapshot,m.clubSnapshotTotals[club]);
 }else{
  assert.equal(c.displayCurrency,'EUR');const blend=Math.max(0,Math.min(1,(c.top11Overall-73)/7));
  close(c.transfer.proposedCpuBudget.januaryGbpMillions,Math.max(.5,base*.025)*(1-blend)+jan*blend);
  close(c.transfer.proposedCpuBudget.summerGbpMillions,Math.max(1,base*.08)*(1-blend)+summer*blend);
  const cap=Math.max(12000,...nonLoan.map(p=>p.wage.weeklyGbpReference))*1.2;
  assert.equal(c.wages.proposedRecruitmentWageCapGbp,Math.round(cap));assert.equal(c.wages.proposedRecruitmentWageRoomGbp,Math.round(Math.max(cap*.5,wageTotal*.12)));
 }
}
assert.equal(ctx.run('worldActiveLeagues.length'),7);
assert.deepEqual(JSON.parse(ctx.run(`JSON.stringify(['liga-portugal','eredivisie','mls'].map(id=>leagueDefinition(id).marketReady))`)),[false,false,false]);
console.log('PASS A4A: 66 inactive clubs; 1,465 unchanged identities/OVRs/POTs; 29 prospect audits, 9 proposed corrections; 470 MLSPA and 125 unverified European salary matches; 20 active loan sale blocks; MLS no wallet/cap release.');
