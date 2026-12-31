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
const {isoDate,mlsWindowStatus,assessDeal}=require('../../market-expansion-policy.js');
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
module.exports = {historical2026, isoDate, mlsWindowStatus, historicalCharge2026,
  usdToGbp, gbpToUsd, historicalSaleShare2026, assessDeal};
