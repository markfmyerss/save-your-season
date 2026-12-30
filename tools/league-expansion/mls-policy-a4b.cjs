'use strict';
// Offline transfer-only policy prototype. Nothing in the browser imports this module.
// Reference quantities describe only the published 2026 rules. Do not roll forward.
const historical2026 = Object.freeze({
  year: 2026, effectiveDate: '2026-02-03', currency: 'USD',
  registrationWindows: Object.freeze([Object.freeze(['2026-01-26','2026-03-26']),Object.freeze(['2026-07-13','2026-09-02'])]),
  complianceDate: '2026-02-20', freezeDate: '2026-10-09',
  salaryBudgetUsd: 6425000, maximumBudgetChargeUsd: 803125,
  seniorMinimumUsd: 113400, reserveMinimumUsd: 88025,
  seniorSlotsMax: 20, seniorSlotsWithoutImputedCharge: 18,
  supplementalSlots: '21-30; conditional lower-tier loan slot 31',
  internationalSlotsLeagueWide: 241, canadianDomesticMinimum: 3,
  rosterModels: Object.freeze({
    threeDp: Object.freeze({dp:3,u22:3,additionalGamUsd:0}),
    fourU22: Object.freeze({dp:2,u22:4,additionalGamUsd:2000000})
  }),
  saleResidualClubShare: 0.95, annualRevenueGamConversionMaximumUsd: 3000000,
  dpGamBuydownMinimumChargeUsd: 150000,
  u22SaleConversionSchedule: Object.freeze([[2500000,3000000],[3000000,2400000],
    [3500000,1800000],[4000000,1200000],[4500000,600000],[5000000,0]].map(Object.freeze))
});
function isoDate(s) {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s;
}
// Null = unknown or inconsistent; false = known closed. Never use a historical
// season's window for another season, or derive a window from fixtures.
function mlsWindowStatus(date, rule) {
  if (!isoDate(date) || !rule || rule.verified !== true ||
      !isoDate(rule.effectiveFrom) || !isoDate(rule.effectiveThrough) ||
      date < rule.effectiveFrom || date > rule.effectiveThrough ||
      typeof rule.source !== 'string' || !rule.source.startsWith('https://') ||
      !Array.isArray(rule.windows) || !rule.windows.length ||
      rule.windows.some(w => !Array.isArray(w) || w.length !== 2 ||
        !isoDate(w[0]) || !isoDate(w[1]) || w[0] > w[1] ||
        w[0] < rule.effectiveFrom || w[1] > rule.effectiveThrough)) return null;
  return rule.windows.some(([lo,hi]) => lo <= date && date <= hi);
}
function historicalCharge2026({year, category, birthYear, afterSecondaryWindowOpening, classificationVerified} = {}) {
  if (year !== 2026 || classificationVerified !== true || !Number.isInteger(birthYear)) return null;
  const age = 2026 - birthYear; // League-year age, not age on signing date.
  if (age < 0 || age > 65) return null;
  if (category === 'DP') {
    if (typeof afterSecondaryWindowOpening !== 'boolean') return null;
    if (age >= 24) return afterSecondaryWindowOpening ? 401562.50 : 803125;
    return afterSecondaryWindowOpening || age <= 20 ? 150000 : 200000;
  }
  if (category === 'U22') return age <= 20 ? 150000 : age <= 25 ? 200000 : null;
  // No ordinary charge, paid salary, or supplemental eligibility inferred.
  return null;
}
function usdToGbp(usd, fx) {
  if (!Number.isFinite(usd) || usd < 0 || !Number.isFinite(fx?.gbpPerUsd) || fx.gbpPerUsd <= 0) return null;
  const converted = Math.round(usd * fx.gbpPerUsd);
  return Number.isSafeInteger(converted) ? converted : null;
}
function gbpToUsd(gbp, fx) {
  if (!Number.isFinite(gbp) || gbp < 0 || !Number.isFinite(fx?.gbpPerUsd) || fx.gbpPerUsd <= 0) return null;
  const converted = Math.round(gbp / fx.gbpPerUsd * 100);
  return Number.isSafeInteger(converted) ? converted / 100 : null;
}
// A historical reference only. No automatic club wallet credit, GAM conversion,
// or assumption that a quoted fee = net revenue. Recoupment must be provided.
function historicalSaleShare2026({year, grossReceivedUsd, verifiedRecoupableUsd} = {}) {
  if (year !== 2026 || ![grossReceivedUsd,verifiedRecoupableUsd].every(x=>Number.isFinite(x)&&x>=0)) return null;
  const recouped = Math.min(grossReceivedUsd, verifiedRecoupableUsd);
  const residual = grossReceivedUsd - recouped;
  return {recoupedUsd:recouped, residualUsd:residual,
    clubResidualShareUsd:Math.round(residual*95)/100,
    gamCreditedUsd:null, cashCreditedUsd:null};
}
// Every confirmation must apply to this specific proposed deal and date, not
// merely originate from an archived roster/compensation/transfer report.
// "policyEligible" indicates the supplied conditions, not release permission.
function assessDeal(deal = {}) {
  const d = deal || {}, p = d.player || {}, m = d.mlsReceiver || {}, loan = d.loan || {};
  const reasons = [];
  const require = (condition, code) => { if (!condition) reasons.push(code); };
  const outbound = d.fromLeague === 'mls' && d.toLeague !== 'mls';
  const inbound = d.fromLeague !== 'mls' && d.toLeague === 'mls';
  const intra = d.fromLeague === 'mls' && d.toLeague === 'mls';
  require(outbound || inbound || intra,'not-mls-route');
  require(typeof d.fromLeague === 'string' && d.fromLeague.length>0 &&
    typeof d.toLeague === 'string' && d.toLeague.length>0 &&
    typeof d.sellerClub === 'string' && d.sellerClub.length>0 &&
    typeof d.buyerClub === 'string' && d.buyerClub.length>0 &&
    d.sellerClub !== d.buyerClub,'invalid-route');
  require(['sale','loan','free','trade'].includes(d.kind),'unsupported-mechanism');
  require(intra ? ['trade','loan','free'].includes(d.kind) : d.kind !== 'trade',
    'intra-mls-requires-authorized-mechanism');
  require(isoDate(d.date),'invalid-deal-date');
  require(p.confirmedOn === d.date && isoDate(p.confirmedOn),'current-player-evidence-unverified');
  require(p.identityVerified === true,'identity-unverified');
  require(p.activeLoan === false,'active-or-unverified-loan');
  require(p.offseasonAndPriorityRightsResolved === true,'outstanding-option-waiver-discovery-or-priority-rights');
  if (d.kind === 'free') {
    require(p.releasedWithoutTransferClaim === true && p.currentContractVerified === false &&
      p.rightsClub === null,'free-status-unverified');
  } else {
    require(p.rightsClub === d.sellerClub && p.sellerRightsVerified === true,'seller-rights-unverified');
    require(p.currentContractVerified === true,'signed-contract-unverified');
    if (outbound || intra) require(d.sellerCoverConfirmed === true,'seller-roster-cover-unverified');
  }
  require(d.playerConsent === true,'player-consent-unverified');
  require(d.mlsLeagueApproval === true,'mls-approval-unverified');
  require(d.receiverRegistrationAllowed === true,'receiving-registration-unverified-or-closed');
  require(d.dealTermsVerified === true,'fee-and-wage-terms-unverified');
  if (inbound || intra) {
    // Shorthand proof fields must come from dated current MLS and federation
    // evidence; no caller may derive them from historical base wages or GAM.
    const window = mlsWindowStatus(d.date, m.registrationRule);
    if (window !== true) reasons.push(window === null ? 'mls-window-unknown' : 'mls-window-closed');
    require(m.confirmedOn === d.date && m.rosterRulesVerified === true,'mls-current-roster-rules-unverified');
    require(m.acquisitionMechanismCleared === true,'mls-mechanism-unverified');
    require(m.rosterSlotConfirmed === true,'mls-roster-slot-unverified');
    require(m.domesticOrInternationalEligibilityConfirmed === true,'mls-international-eligibility-unverified');
    require(m.dpU22AndConstructionModelConfirmed === true,'mls-dp-u22-model-unverified');
    require(m.salaryBudgetChargeAndRoomConfirmed === true,'mls-cap-charge-or-room-unverified');
    require(m.cashAndAllocationBudgetConfirmed === true,'mls-separate-cash-and-allocation-unverified');
  }
  if (d.kind === 'loan') {
    require(isoDate(loan.endExact) && isoDate(p.contractExpiryExact) &&
      loan.endExact > d.date && loan.endExact <= p.contractExpiryExact,'loan-or-parent-exact-term-unverified');
    require(loan.wageSplitConfirmed === true && loan.wagePayerConfirmed === true,'loan-wage-payer-unverified');
    require(loan.mlsRosterAndSalaryReliefConfirmed === true,'loan-roster-or-cap-relief-unverified');
    require(loan.recallAndOptionTermsConfirmed === true,'loan-recall-option-terms-unverified');
  }
  return {route:outbound?'mls-outbound':inbound?'mls-inbound':intra?'mls-intra':'unsupported',
    policyEligible:reasons.length===0, releaseEligible:false, reasons};
}
module.exports = {historical2026, isoDate, mlsWindowStatus, historicalCharge2026,
  usdToGbp, gbpToUsd, historicalSaleShare2026, assessDeal};
