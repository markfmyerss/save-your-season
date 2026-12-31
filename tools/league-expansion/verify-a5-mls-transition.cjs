'use strict';
// Verify dated reference evidence remains separate from active deal/budget rules.
const assert=require('node:assert/strict');
const d=require('../../data/league-expansion/mls-transition-a5.json');
const previous=require('../../data/league-expansion/mls-policy-a4b.json');
const candidate=require('../../data/market-candidates/expansion-a5-candidate.json');
const policy=require('../../market-expansion-policy.js');
assert.equal(d.active,false);assert.equal(d.currency,'USD');assert.equal(d.asOf,'2026-12-31');
assert(Object.values(d.gates).every(x=>x===false));
for(const s of Object.values(d.sources))assert(s.url.startsWith('https://'));
assert.equal(d.cba2027Reference.usableForDeal,false);
assert.deepEqual([d.cba2027Reference.salaryBudgetUsd,d.cba2027Reference.maximumBudgetChargeUsd,d.cba2027Reference.gamUsd,d.cba2027Reference.tamUsd,d.cba2027Reference.seniorMinimumUsd,d.cba2027Reference.reserveMinimumUsd],[7068000,883438,3921000,2025000,125875,97700]);
assert.equal(d.cba2027Reference.componentSumUsd,d.cba2027Reference.salaryBudgetUsd+d.cba2027Reference.gamUsd+d.cba2027Reference.tamUsd);
assert.equal(d.cba2027Reference.componentSumUsd-d.cba2027Reference.reportedAvailableSpendUsd,1000);
assert.equal(d.seasons['sprint-2027'].matchesPerClub,14);
assert.equal(d.seasons['full-2027-28'].matchesPerClub,34);
for(const [id,s] of Object.entries(d.seasons)){
 assert.equal(s.allocationPeriod,id);
 for(const key of ['registrationRule','usFederationRegistrationWindows','canadianFederationRegistrationWindows','salaryBudgetUsd','maximumBudgetChargeUsd','gamAllocationUsd','tamAllocationUsd','rosterModels','internationalSlots','rosterComplianceDate','rosterFreezeDate','transitionContractRules','gamConversionRules'])assert.equal(s[key],null,id+' '+key);
 assert.equal(policy.mlsWindowStatus('2027-01-15',s.registrationRule),null);
}
assert.equal(previous.transition2027.registrationRule,null);
assert.equal(previous.transition2027.salaryBudgetUsd,null);
assert.equal(d.offseason2026ToSprint.tradeOpens,'2026-12-20T13:00:00-05:00');
assert.equal(d.offseason2026ToSprint.freeAgencyOpens,'2026-12-22T13:00:00-05:00');
assert.equal(d.offseason2026ToSprint.reentryStage2,'2026-12-30T17:00:00-05:00');
assert.equal(d.offseason2026ToSprint.inboundRegistrationWindows,null);
assert.equal(d.offseason2026ToSprint.tradeCloses,null);
assert.equal(d.offseason2026ToSprint.freeAgency.minServiceYears,4);
assert.equal(d.offseason2026ToSprint.reentry.stage2OfferWithinDays,7);
const clubs=candidate.additionalMarketClubs.mls;
assert.equal(d.espnSeasonAudit.rows.length,30);
assert.deepEqual(d.espnSeasonAudit.rows.map(r=>r.club).sort(),clubs.slice().sort());
assert.equal(new Set(d.espnSeasonAudit.rows.map(r=>r.espnId)).size,30);
for(const r of d.espnSeasonAudit.rows){
 for(const year of [2026,2027]){
  const a=r.observations[year];assert.equal(a.reportedSeason,year);
  assert.equal(a.seasonName,year===2027?'Sprint Season':'MLS Cup');
  assert.equal(a.teamMatch,true);assert(a.count>=11);assert.equal(a.uniqueIds,a.count);
  assert(a.withDOB<=a.count);
 }
 assert.equal(r.observations[2027].count,r.observations[2026].count+r.added-r.removed);
}
assert.equal(d.espnSeasonAudit.rows.reduce((n,r)=>n+r.observations[2026].count,0),954);
assert.equal(d.espnSeasonAudit.rows.reduce((n,r)=>n+r.observations[2027].count,0),840);
assert.equal(d.espnSeasonAudit.rows.reduce((n,r)=>n+r.removed,0),114);
assert.equal(d.espnSeasonAudit.rows.reduce((n,r)=>n+r.added,0),0);
assert.equal(d.espnSeasonAudit.autoApprove,false);
for(const t of d.confirmedTransactionExamples){
 assert.equal(t.sprintGamUsd+t.fullSeasonGamUsd,t.guaranteedGamUsd);
 assert.equal(t.transferCashUsd,null);assert(t.sourceRosterStillAtOrigin&&t.destinationRosterDoesNotList);
 assert(d.sources[t.source]);assert(clubs.includes(t.fromClub)&&clubs.includes(t.toClub));
}
assert.equal(d.otherMechanismExamples[0].gamUsd,null);
assert.equal(d.otherMechanismExamples[1].currentVacancies,null);
assert(d.contractExamples.every(x=>x.exactExpiry===null));
assert(!candidate.releaseApproved&&!candidate.selectable&&!candidate.liveSquads);
for(const club of clubs){
 const c=candidate.clubFinance[club];assert.equal(c.cpuRecruit,false);assert.equal(c.releaseApproved,false);
 for(const key of ['openingWalletGbpMillions','wageRoomGbp','wageCapGbp','currentCashUsd','currentGamUsd','currentSalaryBudgetRoomUsd'])assert.equal(c[key],null,club+' '+key);
 assert(candidate.externalPatch.clubs[club].every(p=>!p.recruit&&!p.expansion.releaseApproved));
}
console.log('PASS A5.8 transition evidence: two distinct 2027 periods, CBA reference only, dated offseason mechanisms, 30 paired ESPN season checks, separate GAM/cash/slots, all MLS activation and budget gates held');
