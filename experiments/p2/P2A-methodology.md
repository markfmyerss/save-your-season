# P2A — Opening rating recalibration (offline methodology checkpoint)

**Status:** Diagnostic candidate reproduced and tested. **Not a release or production rating table.** P2B (evidence expansion/canonical index), P2C (rating calibration), P2D (downstream validation), and P2E (release) remain pending.

**Audited revision:** `ebc18c611d46addc4f4d44d54f2bf2e9ac8f0aa9` (December 26, 2026 masthead release); December 26, 2026 age reference. The audit uses the same 4,096 opening catalogue records as the December 22 investigation. It does not count every row in the live managed-club registration, alternate CPU squads, loan-return, external, generated and boundary roster paths; those are integration checks.

## Verified root causes

- `independentOpeningEstimate` starts elite clubs at 82, strong clubs at 79, other major-tier clubs at 74 and other clubs at 71. This is a direct club-name bonus; spelling/alias changes can also alter the bonus.
- `calendar.js` initializes `seasonOpening.cpuSelection` from the **managed** league only; `team-sheet.js` reads `seasonCpuProfiles`. An imported player has a different estimate when their own league is managed compared with a different league. The CPU selection sources are the last five matches (recency-weighted starts/minutes), not long-window ability ratings. Zero selection may mean injury, suspension, new arrival, role or missing source match, not low skill.
- `marketTalent(null)` returns a neutral .85 for simulation; the opening OVR then remains artificially close to club class. This is a missing data prior masquerading as evidence.
- `build-second-tier-data.mjs` allocates the club's modeled squad valuation to individual records using age and an ID-derived weight when individually sourced price is absent. It tags those records `modeledValue:true`. These are useful bookkeeping estimates for the market, but not independently observed player ability.
- Existing source-specific editorial opening assessments (17 matched rows) and optional local custom ratings are distinct from automatic estimates. No private/commercial game ratings are copied.
- Market/roster views lazily initialize ability through **two** paths (`developmentEntry` and `marketRatingFacts`), so both must resolve the same immutable opening evidence. Club transfers and season rollover must not trigger new opening ratings.

### Coverage

| League | Players | Missing recent selection | Missing birth date | Missing value | Modeled value | Old rating changes with league |
|---|---:|---:|---:|---:|---:|---:|
| Premier League | 576 | 31 | 32 | 46 | 0 | 511 |
| La Liga | 515 | 1 | 0 | 1 | 0 | 481 |
| Bundesliga | 505 | 505 | 0 | 2 | 0 | 0 |
| Serie A | 578 | 578 | 0 | 0 | 0 | 0 |
| Ligue 1 | 478 | 478 | 0 | 12 | 0 | 0 |
| Championship | 734 | 734 | 40 | 0 | 666 | 0 |
| Segunda División | 710 | 710 | 64 | 0 | 659 | 0 |
| Total | 4,096 | 3,037 | 136 | 61 | 1,325 | 992 |

Both available recent selection snapshots are dated December 21, 2026. A recorded share of zero is distinct from unknown; source match coverage and availability still need verification. The audit found no duplicate normalized club/name keys in this catalogue (not proof of person-level uniqueness across loans/providers).

## Methodology for P2B (direction agreed earlier; implementation details proposed)

A rating should mean the same current ability at any club, irrespective of which league is selected or whether a player is seen in a squad, scouting, market or match report. Match history and team context may still have their own effects outside OVR.

1. Use one canonical **individual opening evidence index** covering all seven league catalogues, then reconcile registered squads, published CPU squads, promotion/boundary players and loan identities. Prefer source IDs and DOB where available; disallow ambiguous fuzzy matches. Track source, evidence dates, opportunity/coverage, observed vs modeled vs missing and conflict decisions for each field. Correct known club aliases for identity only.
2. Use a reasonably long individual evidence window (current season plus prior season when available); actual league minutes/starts per team opportunity, per-position performance and match coverage. Use shrinkage toward a role/competition prior for small samples, account for availability/truncated tenure, do not interpret zero minutes as poor performance. Raw goals and assists are not universal ability measures. A position-specific metric is only used if the source has comparable coverage; do not penalize missing metrics.
3. Use contextualized observed euro valuation as a capped, secondary proxy. It reflects resale potential, league market dynamics, position and contract economics as well as skill; reverse modest age/role biases and flag high-value youngsters and low-fee established veterans for review. Do **not** train on club reputation, wage models, simulated prices, club-budget-imputed individual values, team standings, or private external game ratings. Do not change valuation, potential or development logic just to force a distribution.
4. With no trustworthy individual evidence, use a clearly provisional conservative prior based on broad competition tier/age only, not a fixed big-club floor. Display low confidence if surfaced and prioritize enrichment; this is not suitable for leveling every second-tier squad. Independently reviewed individual assessments can correct specific outliers, with record identity, reason, source/date and review. Retain existing 17 anchors during the *diagnostic* only, then review on the same scale as the rest.
5. Keep current ability separate from potential. Young players may have high potential without an inflated present-day OVR. No automatic boost for simply being a starter. Reserve 86+ for supported individual evidence, not a hard production rating cap; the audit's 85 ceiling merely identifies players awaiting top-end calibration.

### Agreed calibration scale (December 26, 2026)

| OVR | Current ability |
|---|---|
| 92–94 | Generational talent |
| 89–91 | Among the world's very best |
| 86–88 | Established world-class player |
| 83–85 | Excellent top-flight player |
| 80–82 | Good top-flight starter |
| 76–79 | Solid top-flight player |
| 72–75 | Rotation or lower-end top-flight player |
| 65–71 | Typical second-tier player |
| 60–64 | Inexperienced or developing senior |
| Below 60 | Academy or inexperienced fringe |

These are original design calibration bands, not copied external ratings. 95+ remains exceptional rather than a target opening distribution. No universal 85 ceiling in production. The user specifically noted that Bukayo Saka (candidate 84) and Federico Valverde (candidate 85) are underrated; provisional review ranges are 88–89 for each. Other initial calibration checks: Vinícius Júnior 89–90, Bruno Fernandes 88–89, Julián Álvarez 85–87, Diogo Dalot 79–81. All ranges are review hypotheses, not approved individual final ratings or an instruction to bulk-boost their clubs. P2C must include a dedicated individual elite-player review grounded in long-window evidence.

## Offline candidate v0.1 — deliberately not ready for release

The candidate uses only observed valuation on a log-interpolated 54–88 reference curve, modest position-price factors (GK 1.6, DEF 1.1, MID 1.0, FWD .95), role-adjusted age corrections (-3.5 to +2.5), and a maximum +/- .75 OVR recent-selection signal. Individual observed values do not use tier or club identity. Missing/model-derived prices use the low-confidence tier/age prior instead. The curve and coefficients are design hypotheses, not fitted to validated objective performance. Existing editorial anchors take precedence in this experiment. No importing or replacing player records in the application.

| Metric | Old (source selection included) | Candidate |
|---|---:|---:|
| Mean OVR | 73.05 | 69.49 |
| 85+ | 100 | 36 |
| 90+ | 16 | 4 |
| Players with change depending on managed league (static harness) | 992 | 0 |
| OVR drops by at least 5 | — | 1,914 |
| OVR rises by at least 5 | — | 63 |

The difference from the December 22 trial's 1,453 large decreases is chiefly the stricter decision to **exclude** synthetic second-tier price allocations rather than treat them as observations. Do not treat the resulting 36 world-class players as a production target.

Representative results (old includes player's source-league selection where available, not an active career):

| Player | Old | Candidate | Assessment |
|---|---:|---:|---|
| Diogo Dalot | 84 | 81 | Plausible hypothesis; no United floor |
| Dermot Mee | 78 | 64 | Low-confidence prior, both age and valuation missing; verify before approval |
| Luke Shaw | 82 | 77 | Veteran/availability review |
| Harry Maguire | 82 | 77 | Veteran review |
| Manuel Ugarte | 75 | 77 | Less sensitivity to recent selection |
| Kobbie Mainoo | 82 | 82 | Current vs potential review |
| Bruno Fernandes | 89 | 89 | Existing editorial anchor |
| Jack Fletcher | 71 | 62 | Missing individual valuation |
| Tom Heaton | 73 | 57 | Low-fee veteran keeper; evidence/review needed |
| Bukayo Saka | 83 | 84 | Top-end assessment required |
| Vinicius Junior | 90 | 85 | Deliberately provisional ceiling; review |
| Federico Valverde | 91 | 85 | Deliberately provisional ceiling; review |
| Julián Álvarez | 79 | 85 | Removed name-based club disadvantage; review |
| Nathan Collins | 73 | 79 | Individual-price signal without club penalty |
| André (Wolves) | 74 | 79 | Observed value; no second-tier blanket cap |
| Martin Valjent (Mallorca) | 72 | 66 | Modeled source, low confidence; not suitable for release |
| Stefan Bajčetić (RC Celta Fortuna) | 68 | 64 | Modeled source; identity, selection and price need evidence |

**Release blocker:** 1,386 low-confidence records (61 missing valuations + 1,325 modeled valuations), including 1,325 of 1,444 second-tier players. The candidate compresses established second-tier squad strength into broad age/tier priors: Championship mean 70.51 → 64.94, Segunda 69.74 → 64.03. Many elite players are also compressed by the provisional ceiling, and the low-fee keeper examples expose a real limitation of valuation proxies. Do not ship a simplistic global rating nerf. Enrich first.

## Reproducibility and checks

From the repository root:
```
node experiments/p2/audit-opening-ratings.mjs --date 2026-12-26 --csv /tmp/P2A-opening-rating-candidates.csv
```

Uses committed roster snapshots and the current v1 pure formula/market and position curves for the baseline. This is a static audit at a fixed date; the candidate is not executing in career runtime, so the 28,672 same-input/managed-league equality checks verify the candidate's purity, not complete production source resolution. Tests also cover club-name independence, observed values independent of league tier, ignored modeled price, unknown fallback, anchor precedence, bounded selection, youth adjustment and monotonic valuations by role. No runtime scripts include these files.

## P2B implementation/acceptance checklist

- [ ] Survey available authorized individual public data across all seven leagues; report coverage by league, field, sample window and join confidence. Extend the existing roster/selection ingestion, or explicitly document source limitations. Avoid private rating tables.
- [ ] Prioritize second-tier observed evidence (1,325 synthetic values) and top-flight missing birth dates/values; distinguish no data vs verified zero vs incomplete coverage. Compare 2025/26 and current-season long-window availability, not only the recent CPU five-game snapshot.
- [ ] Build and test canonical opening evidence resolution (source club, canonical player, position, date) independent of primary manager league and market/squad access order; preserve original-source identity across transfers/promotions, reject ambiguous identities, don't accidentally overwrite active loan/career state.
- [ ] Define versioned `independent-v2` opening rating mode; no automatic migration of existing `independent-v1`, legacy or custom saves. New career only. Preserve custom override precedence and store fallback model version for custom imports. Pin a compact opening snapshot or immutable rating map at career creation (including data revision and date). Test storage budget/backup/version validation; no late browser network or dynamic valuation reshuffles.
- [ ] Keep future evidence out of the opening snapshot for its declared date; ensure July/live start interpretation is explicit and consistent with the chosen roster snapshot. Retain prior version lazily initialized players in existing careers; do not overwrite developed attributes, generated players, ratings, archived reports or potentials.
- [ ] Conduct a dedicated elite-player review, including Saka and Valverde, with the agreed rating hierarchy and no universal 85 cap.
- [ ] Calibrate representative squads across each of seven leagues (starters, backups, reserves, injured, loan players, youngsters, veterans, keepers, high-price/low-minutes). Audit all rating bands, positional distributions, team and league differences; review evidence for top-tier and large movements individually. No release until missing-data priors and top-end calibration are acceptable.
- [ ] P2D: deterministic tests comparing identical player OVRs in new careers of each league, including market/squad/profile/lineup before and after lazy loads/reloads, save imports and transfers. Test CPU XI selection, match goal means/xG/results, relative league strengths, recruitment and wage/fee decisions, potential/progression and three-season stability. Preserve archived reports and active saves; fix imbalance without restoring club boosts.

**P2B1 checkpoint completed:** [Evidence and canonical identity review](P2B1-evidence-review.md). Offline resolver, dated prior-season/current-season observations, source coverage and ambiguity tests are recorded. Of 1,325 modeled prices, 395 have historical individual evidence; 930 still lack it. Runtime canonical source preservation and all version/save work remain open.

**P2B2 checkpoint completed:** [Current participation expansion and confidence policy](P2B2-evidence-review.md). Verified 102 additional team rosters, 3,590/4,096 current participation records, and 1,060/1,325 modeled-price records with current positive or historical individual evidence. 265 raw-evidence gaps and 956 modeled-price rows without eligible individual prices remain for review; no new ratings assigned.

**P2C first candidate completed:** [Calibration review](P2C-calibration-review.md). All 4,096 candidates, 100 provisional individual assessments, 44 players rated 86+, 72.63 mean vs 73.05 current, smooth low-price/exposure reconciliation, invariant context checks and price sensitivity tests. Forty identity holds, keeper/large-drop and missing-price role reviews remain before release.

**Next checkpoint:** P2C2 — reconcile identity holds (20 birth differences ≥1 year), review largest drops and representative no-price regulars/keeper cases, validate squad distributions. Only then move to P2D versioned immutable opening map and gameplay/save integration tests. No default rating switch or publication before validation and approval.
