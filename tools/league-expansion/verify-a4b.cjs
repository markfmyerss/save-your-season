'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../../data/league-expansion');
const read=f=>JSON.parse(fs.readFileSync(path.join(root,f)));
const policy=read('mls-policy-a4b.json'), gam=read('mls-gam-evidence-a4b.json'),
  a3=read('ratings-values-a3.json'), a4a=read('finance-a4a.json'), a2c=read('mls-a2c.json'),
  a2d=read('identity-reconciliation-a2d.json');
const {historical2026:h, mlsWindowStatus:windowStatus, historicalCharge2026:charge,
  usdToGbp,gbpToUsd,historicalSaleShare2026:saleShare,assessDeal}=require('./mls-policy-a4b.cjs');
assert.equal(policy.active,false); assert.equal(gam.active,false);
assert.equal(policy.transition2027.registrationRule,null);
assert.equal(policy.transition2027.salaryBudgetUsd,null);
assert.equal(policy.transition2027.fixtureActivation,false);
assert.deepEqual(policy.historical2026,h);
assert.deepEqual(policy.currency.referenceFx,a4a.currency);
assert.equal(Object.keys(policy.clubs).length,30);
assert.equal(policy.summary.historicalGamTotalUsd,47918170);
assert.equal(gam.clubs['Red Bull New York'],0);assert.equal(gam.clubs['Philadelphia Union'],4665679);
assert.equal(gam.clubs.LAFC,480389);assert.equal(gam.clubs['Vancouver Whitecaps'],758412);
assert.equal(policy.summary.observedRosterEntries,820);
for (const [club,c] of Object.entries(policy.clubs)) {
  assert.equal(c.historicalGam2026Usd,gam.clubs[club]);
  assert.equal(c.historicalGamAsOf,'2026-09-15');
  for(const [k,v] of Object.entries(c)) if(k.startsWith('current'))assert.equal(v,null);
  assert.equal(c.recruit,false);
  assert.equal(c.registeredSnapshotCount,a2c.players.filter(p=>p.club===club&&p.official).length);
}
const a3Players=a3.players.filter(p=>p.leagueId==='mls'), people=new Map(a2d.people.map(p=>[p.personKey,p])),
  bySource=new Map(a2c.players.map(p=>[p.candidateId,p]));
assert.equal(policy.players.length,530);assert.equal(new Set(policy.players.map(p=>p.personKey)).size,530);
assert.deepEqual(policy.players.map(p=>p.personKey),a3Players.map(p=>p.personKey));
for(const p of policy.players){
  const id=people.get(p.personKey),source=bySource.get(p.candidateId);
  assert.equal(p.knownRightsClub,id.rightsClub);assert.equal(p.expiryExact,id.contract.expiryExact);
  assert.equal(p.expiryMonth,id.contract.expiryMonth);assert.equal(p.announcedContractTerm,id.contract.announcedTerm);
  assert.deepEqual(p.observedDesignations,source.official.playerCategories);
  assert.deepEqual(p.offseasonDecisions,source.offseasonEvidence.map(e=>e.decision));
  assert.deepEqual(p.offseasonMechanisms,source.offseasonMechanismEvidence.map(e=>e.mechanism));
  if(id.loan){assert.equal(p.knownLoan.owner,id.loan.owner);assert.equal(p.knownLoan.endExact,id.loan.endExact);}
  else assert.equal(p.knownLoan,null);
  assert.equal(p.currentCapChargeUsd,null);assert.equal(p.currentWagePayer,null);
  assert.equal(p.currentRightsVerified,false);assert.equal(p.currentContractVerified,false);
  assert.equal(p.ordinarySaleEligible,false);assert.equal(p.recruit,false);
}
assert.equal(policy.summary.knownLoans,17);assert.equal(policy.summary.documentedClubRights,8);
assert.equal(policy.summary.exactContractExpiries,0);
const historicalRule={verified:true,source:policy.sources.rosterRules.url,effectiveFrom:'2026-01-01',effectiveThrough:'2026-12-31',windows:h.registrationWindows};
assert.equal(windowStatus('2026-01-26',historicalRule),true);
assert.equal(windowStatus('2026-03-26',historicalRule),true);
assert.equal(windowStatus('2026-03-27',historicalRule),false);
assert.equal(windowStatus('2026-07-13',historicalRule),true);
assert.equal(windowStatus('2026-09-02',historicalRule),true);
assert.equal(windowStatus('2026-09-03',historicalRule),false);
assert.equal(windowStatus('2027-01-26',historicalRule),null);
assert.equal(windowStatus('2027-02-30',historicalRule),null);
assert.equal(windowStatus('2027-02-19',policy.transition2027.registrationRule),null);
assert.equal(windowStatus('2026-02-01',{...historicalRule,verified:false}),null);
assert.equal(windowStatus('2026-02-01',{...historicalRule,windows:[['2026-03-10','2026-01-01']]}),null);
const dp=(birthYear,afterSecondaryWindowOpening,year=2026)=>charge({year,category:'DP',birthYear,afterSecondaryWindowOpening,classificationVerified:true});
assert.equal(dp(1995,false),803125);assert.equal(dp(1995,true),401562.5);
assert.equal(dp(2006,false),150000);assert.equal(dp(2005,false),200000);
assert.equal(dp(2003,true),150000);assert.equal(dp(2002,false),803125);
assert.equal(dp(2002,false,2027),null);assert.equal(dp(2001,undefined),null);
const u22=birthYear=>charge({year:2026,category:'U22',birthYear,classificationVerified:true});
assert.equal(u22(2006),150000);assert.equal(u22(2001),200000);assert.equal(u22(2000),null);
assert.equal(charge({year:2026,category:'Senior',birthYear:2000,classificationVerified:true}),null);
assert.equal(charge({year:2026,category:'U22',birthYear:2006}),null);
assert.equal(usdToGbp(1000000,a4a.currency),766385);assert.equal(gbpToUsd(766385,a4a.currency),999999.78);
assert.equal(usdToGbp(-1,a4a.currency),null);assert.equal(usdToGbp(12,null),null);
assert.deepEqual(saleShare({year:2026,grossReceivedUsd:10000000,verifiedRecoupableUsd:2000000}),
  {recoupedUsd:2000000,residualUsd:8000000,clubResidualShareUsd:7600000,gamCreditedUsd:null,cashCreditedUsd:null});
assert.equal(saleShare({year:2027,grossReceivedUsd:10000000,verifiedRecoupableUsd:0}),null);
assert.equal(saleShare({year:2026,grossReceivedUsd:10000000}),null);
// Fictional clubs/deals only, never actual A3 players. Outbound recipient rules
// are independent of the unknown MLS 2027 incoming registration window.
const outbound={fromLeague:'mls',toLeague:'eredivisie',sellerClub:'Example MLS',buyerClub:'Example Netherlands',kind:'sale',date:'2027-01-15',
  player:{confirmedOn:'2027-01-15',identityVerified:true,activeLoan:false,offseasonAndPriorityRightsResolved:true,
    rightsClub:'Example MLS',sellerRightsVerified:true,currentContractVerified:true},
  playerConsent:true,sellerCoverConfirmed:true,mlsLeagueApproval:true,receiverRegistrationAllowed:true,dealTermsVerified:true};
assert.deepEqual(assessDeal(outbound),{route:'mls-outbound',policyEligible:true,releaseEligible:false,reasons:[]});
for (const [key,value] of [['receiverRegistrationAllowed',false],['sellerCoverConfirmed',false],['mlsLeagueApproval',false],['playerConsent',false],['dealTermsVerified',false]]) {
  assert.equal(assessDeal({...outbound,[key]:value}).policyEligible,false,key);
}
for (const [key,value] of [['confirmedOn','2026-09-15'],['rightsClub','Example Other'],['activeLoan',true],
    ['activeLoan',null],['currentContractVerified',false],['offseasonAndPriorityRightsResolved',false]]) {
  assert.equal(assessDeal({...outbound,player:{...outbound.player,[key]:value}}).policyEligible,false,key);
}
const loan={...outbound,kind:'loan',player:{...outbound.player,contractExpiryExact:'2028-12-31'},
  loan:{endExact:'2027-12-31',wageSplitConfirmed:true,wagePayerConfirmed:true,mlsRosterAndSalaryReliefConfirmed:true,recallAndOptionTermsConfirmed:true}};
assert.equal(assessDeal(loan).policyEligible,true);
assert.equal(assessDeal({...loan,loan:{...loan.loan,endExact:null}}).policyEligible,false);
assert.equal(assessDeal({...loan,loan:{...loan.loan,endExact:'2029-01-01'}}).policyEligible,false);
assert.equal(assessDeal({...loan,player:{...loan.player,contractExpiryExact:null}}).policyEligible,false);
assert.equal(assessDeal({...loan,loan:{...loan.loan,mlsRosterAndSalaryReliefConfirmed:false}}).policyEligible,false);
const free={...outbound,kind:'free',player:{...outbound.player,currentContractVerified:false,rightsClub:null,releasedWithoutTransferClaim:true}};
assert.equal(assessDeal(free).policyEligible,true);
assert.equal(assessDeal({...free,player:{...free.player,releasedWithoutTransferClaim:false}}).policyEligible,false);
const receiver={confirmedOn:outbound.date,rosterRulesVerified:true,acquisitionMechanismCleared:true,rosterSlotConfirmed:true,
  domesticOrInternationalEligibilityConfirmed:true,dpU22AndConstructionModelConfirmed:true,
  salaryBudgetChargeAndRoomConfirmed:true,cashAndAllocationBudgetConfirmed:true,registrationRule:null};
const inbound={...outbound,fromLeague:'eredivisie',toLeague:'mls',mlsReceiver:receiver};
assert(assessDeal(inbound).reasons.includes('mls-window-unknown'));
assert(assessDeal({...inbound,mlsReceiver:{...receiver,registrationRule:historicalRule}}).reasons.includes('mls-window-unknown'));
// Synthetic, deliberately fake rules — NOT a real 2027 registration window.
const fake={verified:true,source:'https://example.invalid/fictional',effectiveFrom:'2027-01-01',effectiveThrough:'2027-02-28',windows:[['2027-01-01','2027-01-31']]};
const inboundSynthetic={...inbound,mlsReceiver:{...receiver,registrationRule:fake}};
assert.equal(assessDeal(inboundSynthetic).policyEligible,true);
for(const key of ['rosterRulesVerified','acquisitionMechanismCleared','rosterSlotConfirmed','domesticOrInternationalEligibilityConfirmed',
  'dpU22AndConstructionModelConfirmed','salaryBudgetChargeAndRoomConfirmed','cashAndAllocationBudgetConfirmed']) {
  assert.equal(assessDeal({...inboundSynthetic,mlsReceiver:{...inboundSynthetic.mlsReceiver,[key]:false}}).policyEligible,false,key);
}
const intra={...inboundSynthetic,fromLeague:'mls',kind:'trade'};
assert.equal(assessDeal(intra).policyEligible,true);
assert.equal(assessDeal({...intra,kind:'sale'}).policyEligible,false);
assert.equal(assessDeal({...intra,mlsReceiver:{...intra.mlsReceiver,acquisitionMechanismCleared:false}}).policyEligible,false);
assert.equal(assessDeal({}).policyEligible,false);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'sys-a4b-'));
try {
  execFileSync(process.execPath,[path.join(__dirname,'build-a4b.cjs'),path.join(tmp,'policy.json')]);
  assert(fs.readFileSync(path.join(root,'mls-policy-a4b.json')).equals(fs.readFileSync(path.join(tmp,'policy.json'))),'byte-identical replay');
} finally {fs.rmSync(tmp,{recursive:true,force:true});}
console.log('PASS A4B: all 30 historical GAM rows; 820 observed registrations, 530 unchanged draft identities; rights/loan/contract holds; 2026-only rules and currency; synthetic directional registration, roster/rights, loan, trade and free-agent gates; byte-identical rebuild.');
