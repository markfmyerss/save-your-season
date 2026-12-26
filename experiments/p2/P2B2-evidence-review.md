# P2B2 — current participation expansion and confidence policy

**Completed offline checkpoint.** Opening catalogue remains pinned to main `ebc18c611d46addc4f4d44d54f2bf2e9ac8f0aa9`; evidence cutoff 2026-12-26. No OVRs changed, no production dependency added, no live or saved-career change. P2C is next, not publication.

## Coverage

P2B1 recovered historical individual price or positive prior minutes for 395 of 1,325 synthetic-price records. P2B2 recovered positive current participation or historical support for **1,060 of 1,325** (80.0%), up by **665**; **265** are still unsupported by either type. The substantive price gap remains: 956 modeled-price rows have no eligible dated individual valuation. Of those, 351 already have at least eight current league starts — clear evidence that a low unknown-price rating floor is not adequate.

| League | Catalogue | Current participation before | Current participation now | Positive participation | Explicit zero | Modeled supported | Modeled still unsupported |
|---|---:|---:|---:|---:|---:|---:|---:|
| Premier League | 576 | 545 | 545 | 459 | 86 | 0 | 0 |
| La Liga | 515 | 456 | 456 | 455 | 1 | 0 | 0 |
| Bundesliga | 505 | 0 | 393 | 371 | 22 | 0 | 0 |
| Serie A | 578 | 0 | 527 | 464 | 63 | 0 | 0 |
| Ligue 1 | 478 | 0 | 410 | 378 | 32 | 0 | 0 |
| Championship | 734 | 0 | 673 | 594 | 79 | 558 | 108 |
| Segunda División | 710 | 0 | 586 | 526 | 60 | 502 | 157 |
| **Total** | **4,096** | **1,001** | **3,590** | **3,247** | **343** | **1,060** | **265** |

Of 4,096 players, 3,590 (87.6%) have season-volume records, 1,001 have actual reported minutes (P2B1), and 2,589 additional players have source-reported appearances, substitute appearances and inferred starts (appearances minus substitute appearances). These are not invented minutes. The new feed also supplies explicitly reported goals, assists, shots, shots on target and (keeper-only) saves/goals conceded for review, not a quality formula. Retain null if a statistic is missing or contradictory. The 265 unsupported modeled rows include 112 explicit zero-participation records, 153 with unknown current participation, and 80 missing DOB. Across all leagues 135 birthdays remain unknown.

## Source and identity validation

Public ESPN roster endpoint already used for squad acquisition by this project: `https://site.api.espn.com/apis/site/v2/sports/soccer/{league}/teams/{id}/roster?season=2026`. Sample actual payload dated Dec 26 contained league-season appearances and subIns; the separate team statistics endpoint had empty results. Cached privately, no raw source files checked in, no private APIs or rate-limit circumvention. A maximum three concurrent requests; stop on access/rate limits. All 102 requested teams passed ID, competition, season, timestamp, and record validation. Four Championship clubs have one additional completed fixture relative to the pinned results; the dates and increments fit the opening schedule as of Dec 26. The PL and La Liga existing minute snapshots remain through Dec 21. Snapshot days are explicit, never quietly conflated.

The source club ID for RC Celta Fortuna and Real Sociedad II is respectively **131858 and 20983**, verified against the ESPN Segunda league teams response (Dec 26). Parent-club branding IDs 85 and 89 return empty parent roster results for this competition. Use distinct statistical IDs in the experiment only; no changes to production branding yet.

- 2,750 unambiguous player matches for five new leagues; 2,589 have usable appearance/starts data (1,237 direct ESPN-ID matches, 1,341 exact same-club name+DOB, 11 exact unique same-club name). 161 matched without usable stats. 25 identity conflicts, 106 mismatched default-team/league contexts and 124 not reported were withheld; missing remains unknown. No name-only join across clubs. Default-team context is intentionally conservative for reserve/loan players.
- Team records must equal or be schedule-consistent increments over pinned win/draw/loss counts. All date, competition and season checks are mandatory. No fixture denominator in the participation score: player totals may include prior clubs or reflect availability, not ability.
- Role stats are descriptive only. No estimated per-90 rates, no keeper rank based solely on saves, no forward/defender ability comparison from raw goals.
- The independently discovered [11footy archive](https://github.com/fm-devlab/11footy-dataset) has exact historical lower-tier match minutes but is CC BY-NC 4.0 (credit 11footy). A **separate private noncommercial coverage probe** using its Nov 10 release found only four Championship and five Segunda players with prior-season positive minutes among the 265 residual, plus zero and two respectively with current-season positive minutes through the release. Those records were **not imported** into the project or confidence policy; production licensing/attribution compatibility remains unconfirmed. No raw data from either source is committed.

## Provisional confidence policy (not ability scores)

`opening-evidence-policy.mjs` decides the quality/recency of facts, never assigns OVR.

- Dated individual valuation: choose the newest qualifying price, not an average of multiple reports of the same market proxy. Price half-life 365 days, maximum eligible age 540 days. Historical source discount 0.85 multiplied by identity confidence, capture-date-only discount 0.90. Dates in the future, contradictory birth/identity, modeled or undated current prices are ineligible. Historical prices remain labeled historical. Parameters are initial explicit choices, not measured estimates of ability or approved final model.
- Participation: current positive minutes, starts, and appearances are treated as separate tiers of evidence. Sample confidence saturates at 720 minutes, eight starts or 16 appearances, with starts/appearances discounted relative to minutes. Age-of-evidence half-life 300 days, maximum 540. Prior positive league minutes saturate at 900 and are downweighted (0.80 before identity/recency). Take strongest supporting participation instead of adding overlapping records. No club name, manager league, club stature, playing share or brand boost. Competition remains a categorical observation for later calibrated review.
- Unknown participation and reported zero are **not** negative scores. Zero does not erase prior evidence. Unknown price is never silently replaced by a synthetic fee or a default current-ability point. Missing date and keepers trigger explicit review; potential/age/quality are distinct from amount of football played. All 442 keepers require keeper-specific calibration.
- 1,985 records currently have price and corroborating playing evidence; 1,006 have price with limited corroboration, 66 have weak/old price, 716 have participation only, 323 lack eligible individual evidence. Within the synthetic cohort 266 lack eligible evidence (one additional raw historical observation expires under the recency weighting). 466 prior prices selected; 956 modeled records still lack an eligible price. These are evidence-quality bands, **not** ratings, and they should not translate into blanket OVR cuts.

## Illustrative cases

- Martin Valjent: 16 starts in 19 current matches, 3,309 prior La Liga minutes, €3m reported in June. This requires an individual calibrated assessment, not a generic Segunda rating floor.
- Ryan Allsop: six appearances, four starts, 19 saves reported. No dated price; participation-only, keeper review.
- Stefan Bajčetić: reserve-team statistical ID resolved; prior individual price from June retained, current participation corroborates. No club-based penalty.
- Saka and Valverde retain strong individual evidence; their approved provisional elite targets remain **88–89 pending P2C**. No 85 ceiling. Dermot Mee still needs actual ability/role evidence even though his DOB is verified.

## Testing and reproduction

```sh
node experiments/p2/export-evidence-teams.mjs . > /tmp/p2/teams.json
# Use the original dated, verified cache for exact reproducibility.
# Optional acquisition for the specified date only; do not relabel later data.
python experiments/p2/fetch-season-roster-evidence.py /tmp/p2/teams.json /tmp/p2/rosters
node experiments/p2/extend-opening-evidence.mjs /tmp/p2/P2B1-evidence.json /tmp/p2/teams.json /tmp/p2/rosters /tmp/p2/P2B2-evidence.json
node experiments/p2/test-season-roster-evidence.mjs /tmp/p2/P2B1-evidence.json /tmp/p2/teams.json /tmp/p2/rosters
node experiments/p2/test-evidence-policy.mjs
node experiments/p2/audit-evidence-policy.mjs /tmp/p2/P2B2-evidence.json /tmp/p2/P2B2-weighted-evidence.json
```

P2B2 integration tests mutate dated source fixtures to check wrong date, wrong club, wrong season, invalid record, duplicate athlete ID, conflicting birth, wrong team and impossible substitute totals; verify exact counts, starts, null minutes, and modeled-value preservation. The policy tests exercise modeled/undated and future prices, stale evidence, age-of-evidence monotonicity, source precedence, identity weight, zero neutrality, prior preservation, and name-independent context. 28,672 seven-manager-choice confidence invariance checks pass across all 4,096 opening rows. This does not test game-runtime market or roster integration. Full original market values, historical records and P2B1 current minutes are unchanged.

## Next checkpoint — P2C calibration

1. Start with high-quality evidence and the agreed elite hierarchy (86–88 established world class, 89–91 among world's best, 92–94 exceptional). Review Saka, Valverde and other elite outliers individually; no OVR ceiling at 85.
2. Calibrate representative squads from all seven leagues, separately addressing actual role, availability, position, keeper quality, young players and veteran performance. Prioritize the 351 modeled no-price regular starters and 265 unsupported modeled records in the private review queue. 135 missing DOBs and 106 uncertain source contexts remain review issues.
3. Model missing-evidence priors carefully: preserve credible existing ability pending review rather than mass downrating; separate a usable estimate from confidence, no club reputation floor. Assess all-player distribution, cross-league comparisons, extremes and large movements. Model version/save/market/simulation acceptance in P2D; publish only on approval after verification.
