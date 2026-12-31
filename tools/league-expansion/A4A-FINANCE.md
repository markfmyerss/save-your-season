# A4A — financial profile and prospect-value audit

**Inactive draft, 2026-12-30.** No modifications to the A1–A3 ledgers, current catalogue, existing saves, runtime budget/wage functions, simulation, eligibility, or live refresh. The 66 clubs have draft financial references, not funded wallets. MLS deliberately has no proposed spendable CPU budget, recruitment wage limit or cap charge until A4B.

## Result

| Cohort | Rated registrations | Prospect price proposals | Dated wage evidence matches | Median proposed January / summer CPU budget (GBP m) |
| --- | ---: | ---: | ---: | ---: |
| Liga Portugal | 451 | 1 | 60 third-party estimates | 1.063 / 3.063 |
| Eredivisie | 484 | 7 | 65 third-party estimates | 0.998 / 2.894 |
| MLS | 530 | 1 | 470 association disclosures | pending A4B |
| Total | 1,465 | 9 | 595 | — |

66 club profiles: 18 Portugal, 18 Netherlands, 30 MLS. All 1,465 identity keys, ratings, potential, rights/contract evidence and original holds are preserved. Twenty loan-restricted players have no ordinary-sale fee reference. No transfer is made eligible, no contract date fabricated. Twenty-four club coverage holds and all 1,078 rating-withheld groups remain; 474 original price holds and 287 limited rating-evidence cases remain. Twelve prospective wages have a separate report/model disagreement review.

## Prospect-value release issue

The owner flagged Cavan Sullivan's €6.25m A3 estimate despite 77 OVR / 89 POT. A3 blended a €4.5m historical June 2, 2026 source with a €22m model median. That source quote stays intact. A4A audits the upper youth/upside tail (29 players: age ≤23 with POT ≥84 or POT ≥80 and ≥7 gap; also age ≤25 with POT ≥84 and ≥3 gap). Use the actual frozen seven-league primary roster values, positional review OVRs and current potential model (including approved ceilings and available senior evidence). Match broad position, age within 3, OVR and POT within 4; select the closest 20 by exponential distance, ignoring the target's reused key. Require ≥5 for a weighted peer median. Apply the A3 league market factor with a .75 floor for this upside audit, a gameplay judgment. Flag below the greater of 50% of A3 model median and 60% of adjusted peer median by at least €1m. Propose 60% A3 model / 40% adjusted peer (at least the review threshold), rounded using A3 increments. Do not inflate every youth player. This is a calibrated **game-economy proposal**, not a statement of new market quotes or a promise of a transfer. All nine require owner review before forming a release asset.

| Player | OVR / POT | Original A3 (EUR m) | Proposed (EUR m) |
| --- | --- | ---: | ---: |
| Cavan Sullivan | 77 / 89 | 6.25 | 25 |
| Aaron Bouwman | 75 / 86 | 4.25 | 13.5 |
| Ruud Nijstad | 75 / 86 | 8.75 | 11.5 |
| Gianluca Prestianni | 80 / 87 | 22.5 | 38.5 |
| Gjivai Zechiël | 79 / 85 | 12 | 25.5 |
| Oscar Gloukh | 79 / 84 | 14.5 | 24.5 |
| Ruben Van Bommel | 79 / 84 | 12 | 25.5 |
| Jorthy Mokio | 75 / 83 | 8.75 | 13.5 |
| Elijah Dijkstra | 76 / 83 | 7 | 12.5 |

These proposals flow only through the **A4A hypothetical** fee and budget references; the immutable A3 rows and all release holds are untouched. Sullivan's adjusted peer median is €30m; his proposed value is €25m, not an inferred release clause, actual probable sale price, wage or present ownership. Revisit the nine and any owner-directed changes when compiling the approved market profile.

## Currency and evidence

- Existing game money is GBP; fees are integer pounds, budget ledger amounts GBP millions, weekly wage references integer GBP. Use the ECB **30 Nov 2026** reference rates from the same date as the existing `market-values.js` rate: GBP/EUR 0.83490, USD/EUR 1.0894 ([ECB PDF](https://www.ecb.europa.eu/stats/exchange/eurofxref/shared/pdf/2026/11/20261130.pdf)). EUR display for Portugal and Netherlands, USD for MLS. No currency conversion applied to old saves or current UI; A4B/C must implement and test new-profile routing.
- [MLS Players Association salary guide](https://www.mlsplayers.org/salary-guide), snapshot explicitly dated **October 9, 2026**: 970 rows; 963 assigned to the 30 canonical clubs, six MLS Pool and one Retired excluded from club totals. 470 of the 530 rated MLS registrations match unique exact current-club + official/canonical full name + broad role. Eighteen source rows had broad-role disagreement, 475 lacked an exact unique current-club match to the rated subset (this includes source rows for unadmitted players, not 475 failed A3 players). 60 rated MLS players have no accepted source match. Preserve dated dollar base annual and annualized guaranteed compensation separately; convert **base** / 52 for gross weekly game reference. Guaranteed compensation includes other amounts and is not a cap charge, current salary, contract or proof of payer. December trades are not matched to prior-club wage rows. The source club totals are October snapshot totals, not December club payroll. Source page hash and canonical parsed-table hash retained. Raw HTML (including incidental page fields) stays outside repo.
- Recovered 125 exact A2D already-verified name/club/age/month report matches (60 Portugal, 65 Netherlands) from the six previously captured public Salary Sport expiry tables, whose raw hashes agree with A2D. Extract the published GBP weekly/annual estimates only where 52-week arithmetic and exact match verify. These are unverified third-party estimates **not** official salary, exact expiry, club rights or loan wage share. The extraction preserves source links and report fields. Direct Capology previously failed; no new actual Portuguese/Dutch wages claimed.
- The fallback uses the existing value-based wage curve (8k + 26k × (GBP value/10m)^.76) and £500 rounding, with **pre-correction A3 values**, so a price correction doesn't magically raise an existing player's wage. Calibrate to non-loan matched reports: equal-weight represented club medians with a weak .5 existing Championship fallback prior; shrink European higher-stature/other and age-band ratios, then club-level residuals. Bounds and shrinkage are model choices; avoid concentrating Portuguese estimates in its biggest clubs or using a borrower's gross loan pay to infer the club's wage capacity. MLS matches use the October base salary reference; unmatched players remain modeled. European matches within 3x of model blend 70% report/30% model, larger disagreements use model and keep separate review flags. Actual present weekly wage, payer and payroll remain unverified/null.
- UEFA [European Club Finance and Investment Landscape](https://ecfil.uefa.com/) 2025 report, chapter 6 FY2024 country KPI appendix: Netherlands €523m and Portugal €471m whole-club wage costs, including all staff. Only contextual sanity check, not player-payroll targets or current club-specific wages. Rated non-loan annual references after calibration are €197.8m Netherlands, €281.0m Portugal; MLS $411.4m in the rated non-loan draft. These are incomplete modeled/reference sums, not actual club payroll or comparable full-league wage bills.

## Budget and fee framework

`clubRecruitBudget` currently falls back to market-roster valuation (top flight .075 January with £2m/£60m bounds, .18 summer with £5m/£150m bounds; second tier .025/.08 with £0.5m/£1m floors). For the new European cohorts, keep both endpoints and interpolate by current top-eleven OVR: weight 0 at ≤73, 1 at ≥80. This is a **proposed gameplay calibration**, not measured budgets. Base = sum of the *rated registered* valuations minus known loan values; do not claim all remaining players are owned. No held athlete is added/valued as cover, zero source data is never substituted for observed fees or summer net balance. A partial registration ledger cannot provide true squad asset value or cash. Example draft budgets: Porto £25.507m January/£61.217m summer, Benfica £22.52m/£54.049m, Moreirense £1.03m/£3.002m, PSV £18.121m/£43.893m, Telstar £0.734m/£1.868m. Re-assess the portfolio after roster admission and approved valuations; no historical fee input invented.

Compute gross reference and non-loan reference wage sums, with European recruitment reference screens from existing `recruitmentContext` (max £12k or top non-loan weekly wage ×1.2; room max half wage cap or .12 non-loan total). These are simulated affordability screens, not actual room/cap; no known-loan wage payer assumed. MLS gets only a generic top-flight comparison, all proposed wallets and wage caps/room are null pending distinct A4B rights/roster policy. For nonloan rows use actual `sellerTerms` neutral no-rivalry, age-only/unknown actual minutes and contract duration; fee reference not authorization or guaranteed seller acceptance. Existing realistic/manual transfers, cover, budget reservations, proceeds and loan policies are unchanged.

## Published-site exclusion

Added root `_config.yml` with explicit Jekyll exclusion of `data/league-expansion` for branch-based Pages builds; no publish or change to Pages settings. `verify-expansion-publication.cjs` checks static exclusion, no .nojekyll bypass, and no runtime references to staging artifacts. It also accepts an actual generated artifact directory and rejects the staged directory or copied draft filenames. Tested with both clean and forbidden synthetic artifact fixtures. **A6 release blocker:** run against actual Pages artifact (Jekyll is not installed here; no real build performed), or enforce equivalent exclusion if moving to Actions deployment, verify site runtime and direct staged URLs fail to return draft data after approved publication. The public repository/branch is still public. The released runtime must use explicitly approved compiled assets outside the staged directory, not fetch any draft. Do not merge merely to test.

## Reproduction and verification

From repository root:

```sh
# Optional original source replay (raw snapshots intentionally not committed)
python3 tools/league-expansion/extract-mlspa-a4a.py ORIGINAL_SALARY_GUIDE_HTML OUTPUT_EVIDENCE_JSON
python3 tools/league-expansion/extract-european-wage-a4a.py ORIGINAL_A2D_RECONCILIATION_DIR OUTPUT_EVIDENCE_JSON
# Exact derived finance replay from the shared branch alone:
node tools/league-expansion/build-a4a.cjs OUTPUT_FINANCE_JSON
node tools/league-expansion/verify-a4a.cjs
node tools/league-expansion/verify-expansion-publication.cjs
# A6, actual built site:
node tools/league-expansion/verify-expansion-publication.cjs GENERATED_PAGES_ARTIFACT_DIR
```

All three data files reproduced byte-for-byte; A4A verifies unique identity, unchanged ratings/ceilings/contract/ownership and hold flags, matched wage evidence, exact conversions, all nine proposals, CPU budget formula, MLS null wallet/cap and loan sale blocks. Current-career regression: A1 exact seven-career start/v7 parity; A3 and A2D, transfer replacement, recruitment strategy, potential, player development, fitness, live squad and fixture sync, positional review all pass. No runtime code changed. Claude's independent A3 browser review was reported by owner, not rerun for A4A. Actual A4C transfer/market-profile, A5 refresh and A6 browser/publish tests remain. Preserve the three inactive data files as immutable inputs for downstream compilation. Input/runtime hashes pin the A4A replay to these model versions; if A4C modifies referenced runtime, retain a reproducible snapshot/version or update verifiers to use the pinned checkpoint, not rewrite historic inputs.

## Next: A4B

Use MLSPA October salary evidence for reference only, not cap calculation. Establish a separately sourced MLS 2027 transition calendar, salary-budget / GAM / DP / U22 / senior/supplemental / international / Homegrown / contract/option/trade rights policy as applicable to a transfer-only cohort. USD display via explicit GBP conversion; keep inferred wage distinct from verified rights and charge. Do not use the generic European budget, club wage caps or June 30 loan expiry for MLS; hard-fail or hold unresolved rules/candidates. A4C must wire new version isolated from all old career paths, support loans/ownership, CPU budgets and replacement/contract/development loops, then A5/A6 vet release. Await the owner's review on the price proposals.
