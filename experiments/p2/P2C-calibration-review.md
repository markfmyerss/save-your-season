# P2C — first calibrated opening-rating candidate (v0.2)

**Status: offline calibration candidate, not a production rating map.** P2B2's frozen December 26, 2026 evidence and the 4,096-row P2A baseline from main revision `ebc18c611d46addc4f4d44d54f2bf2e9ac8f0aa9` are the inputs (hashes in P2C-results.json). All 100 individual assessments are provisional original design judgments, not copied commercial-game ratings. New ratings have not been applied to the live game or existing careers. P2C follow-up must reconcile identity holds and review uncertainty before a P2D runtime prototype.

## Whole catalogue

| League | Current v1 source-context mean | P2A diagnostic | P2C v0.2 |
|---|---:|---:|---:|
| Premier League | 76.85 | 75.68 | 77.62 |
| La Liga | 74.44 | 71.78 | 74.26 |
| Bundesliga | 74.10 | 71.08 | 73.18 |
| Serie A | 74.26 | 72.00 | 73.93 |
| Ligue 1 | 73.24 | 69.96 | 72.14 |
| Championship | 70.51 | 64.94 | 70.33 |
| Segunda División | 69.74 | 64.03 | 68.69 |
| **Total** | **73.05** | **69.49** | **72.63** |

OVR 86+ (world class): 72 → 45. 85+: 100 → 51. 92–94: 0 → 2. 5+ point decreases: 1,914 in P2A → 432 in P2C; 210 increases by 5 or more. 107 decreases by at least 10 (79 are age 21 or under; 32 are keepers; categories overlap; three have corroborating positive participation confidence ≥.35). They're explicitly on the review queue, not individually approved. 523 unchanged. No target mean/ranking was enforced; the numbers follow the experimental heuristics.

| Band | Current | P2C |
|---|---:|---:|
| 92–94 generational | 0 | 2 |
| 89–91 among world's very best | 26 | 13 |
| 86–88 established world class | 46 | 30 |
| 83–85 excellent top-flight | 93 | 74 |
| 80–82 good top-flight starter | 185 | 309 |
| 76–79 solid top-flight | 545 | 828 |
| 72–75 rotation/lower-end top-flight | 1,546 | 1,249 |
| 65–71 typical second-tier | 1,652 | 1,224 |
| 60–64 developing/inexperienced senior | 3 | 275 |
| <60 academy/inexperienced fringe | 0 | 92 |

## Player review

All 45 candidate 86+ players received an explicit individual assessment. Existing 17 editorial anchors have been retained or reviewed as individual judgments. Examples, including non-elite and keeper cases:

| Player | v1 | P2A | P2C |
|---|---:|---:|---:|
| Erling Haaland | 91 | 91 | 92 |
| Kylian Mbappé | 91 | 91 | 92 |
| Bukayo Saka | 83 | 84 | 89 |
| Federico Valverde | 91 | 85 | 89 |
| Bruno Fernandes | 89 | 89 | 89 |
| Julián Álvarez | 79 | 85 | 87 |
| Elliot Anderson | 91 | 85 | 87 |
| Marc Guehi | 90 | 85 | 83 |
| Diogo Dalot | 84 | 81 | 80 |
| Dermot Mee | 78 | 64 | 65 |
| Tom Heaton | 73 | 57 | 69 |
| Jarrod Bowen | 76 | 81 | 83 |
| Martin Valjent | 72 | 66 | 75 |
| Adam Smith | 78 | 63 | 74 |

Anderson was explicitly revised from 83 to 87 at the user’s request (26 Dec 2026); this is an individual editorial assessment, not a change to the formula. Marc Guehi illustrates why big-club/selection inflation matters; Bowen and Valjent show why relegation should not itself downgrade a player's current ability. Mee is deliberately low-confidence (59–71 review band) because public roster identity/age evidence is not quality evidence; no precise new rating is claimed as objectively established.

All ranges/assessments remain provisional, including the user-agreed elite target range of 88–89 for Saka and Valverde. Haaland/Mbappé 92 and the other manually chosen values are new design choices offered for review. No claim of independent statistical scouting accuracy. Current-season participation and history are used as corroboration or experience context, not a direct measured quality metric. 29 keeper-specific judgments are included, but the keeper population still needs review (mean 72.93 → 70.95; 32 of 107 large drops).

## Representative squad check

Fixed highest-rated 4-3-3 XI (1 GK, 4 DEF, 3 MID, 3 FWD); **not** simulated lineup selection or match outcomes. Full 142-club comparison is in P2C-results.json; these are illustrative:

| League | Club | Old XI mean | Candidate XI mean |
|---|---|---:|---:|
| Premier League | Manchester City | 88.45 | 85.73 |
| Premier League | Manchester United | 83.00 | 82.36 |
| Premier League | Nottingham Forest | 79.91 | 80.91 |
| La Liga | Real Madrid | 87.73 | 86.27 |
| La Liga | FC Barcelona | 88.36 | 85.45 |
| La Liga | CA Osasuna | 77.36 | 74.91 |
| Bundesliga | FC Bayern Munich | 85.09 | 84.36 |
| Bundesliga | Bayer Leverkusen | 76.91 | 80.00 |
| Serie A | Inter Milan | 83.82 | 82.55 |
| Serie A | Como 1907 | 76.82 | 80.18 |
| Ligue 1 | Paris Saint-Germain | 85.27 | 85.45 |
| Ligue 1 | Le Havre AC | 73.45 | 73.36 |
| Championship | West Ham United | 73.91 | 78.00 |
| Championship | Birmingham City | 72.36 | 73.73 |
| Segunda | Mallorca | 71.64 | 73.09 |
| Segunda | Girona | 71.82 | 74.27 |

Four selected highest-rated XIs contain one identity-hold player each; they cannot be interpreted as validated lineups. The gap between major-league clubs and strong relegated squads needs actual match/recruitment/progression testing. Do not infer cross-league competitive balance from XI averages.

## Method and limitations

- The pure candidate removes all club-name coefficients. Individual eligible prices use log interpolation and a modest confidence pull toward a **global** age prior. The age/resale heuristic reduces the premium on young prospects and compensates for veteran resale discounts (piecewise factor, 1 at ages 25–27, 1.60 at 31, 3.8 at 35); GK time profile shifts earlier by two years in the age factor, allowing later peak years. Position-price factors GK 2.2 / DEF 1.12 / MID 1 / FWD .92. These are calibration hypotheses, not fitted quality estimates.
- Dated price proxy is identical across source competition contexts before a provisional missing-evidence correction. If the price is contradicted by strong senior exposure, continuous bounded reconciliation toward the lower end of the broad experience prior replaces inappropriate precision, with a wider review band. No automatic increase for starts in otherwise well-supported priced cases. Missing prices use broad age/competition tier experience priors, not synthetic fees or club reputation. Current zero and unknown participation are neutral; age/separate historical exposure are not potential points. A fixed neutral broad prior is not proof of ability.
- The first threshold experiment made some prices unstable (±20% yielded up to six points). v0.2 implements continuous monotone reconciliation; 2,933 non-anchored, unquarantined price-based estimates were perturbed ±20%, including reconciliation cases. **2,905 remained within one point and all 2,933 within two points.** 185 cases cross reconciliation review status, not an abrupt OVR cliff. This measures sensitivity, not accuracy.
- The 313 pricing/exposure conflict records remain provisional; 1,063 no-price prior records (957 with modeled catalogue prices), including 373 with ≥8 current starts, need calibration/sampling rather than a blanket downgrade. The 1,960-row private review queue includes these and the individual/extreme cases. Review uncertainty bands are design bounds, not statistical confidence intervals.
- No underlying market values, potential, positional labels, age, roster records, active saves, or archived match events changed. Opening source league must stay pinned on transfers; the manager's league and the active club never enter the points formula. Full v2 opening version, custom override precedence, lazy-load paths and game runtime/storage are still P2D work.

## Newly found identity blockers

Forty catalogue records have contradictory DOB matches, 20 differing by at least one year and 20 within a year. These are source conflicts, not demonstrated player ability changes. Price/age adjustments/participation are withheld for that candidate, and the original canonical row is held for review. An editorial anchor cannot clear the hold. The private identity-hold CSV includes compared source IDs/DOBs/position and suggested manual review, no automatic substitutions.

Examples from the cached original sources:
- Allan (Man City): roster DOB 1991-01-08, matching historical TM ID 1082631 and PL source's TM DOB 2004-04-19. The latter two are not independent providers; primary-position conflict (catalogue FWD vs PL source MID) also needs review. The initial age-compensated estimate was spuriously elite.
- Manuel Ángel (Fulham): roster DOB 1952-11-03, linked historical and PL-TM record 2004-03-15.
- Josh Cullen (Burnley): catalogue DOB 2008-03-30 vs ESPN source 1996-04-07. Exact player identity/position must be checked, not silently edited.
- Ben Gibson (Stoke): catalogue DOB 2003-07-14 and FWD, compared ESPN source DOB 1993-01-15; may reflect a namesake or erroneous input.

These comparisons show the need to reconcile data before release rather than assume the newest/different DOB is correct.

## Reproduction

```sh
node experiments/p2/test-opening-rating-v2-candidate.mjs
node experiments/p2/audit-opening-v2-candidate.mjs /tmp/p2/P2B2-weighted-evidence.json /tmp/P2A-opening-rating-candidates.csv experiments/p2/P2C-individual-assessments.json /tmp/P2C-opening-candidate
node experiments/p2/audit-p2c-sensitivity.mjs /tmp/p2/P2B2-weighted-evidence.json experiments/p2/P2C-individual-assessments.json
# optional private triage (requires exact prior caches)
python experiments/p2/triage-p2c-identity-holds.py /tmp/p2/P2B2-weighted-evidence.json /tmp/P2C-opening-candidate.json /tmp/p2 /tmp/p2/teams.json /tmp/p2/rosters /tmp/P2C-identity-holds.csv
```

P2A baseline CSV can be reconstructed using P2A's audit script with the pinned main revision. Exact P2B2 checkpoint inputs and output hashes are recorded in P2C-results.json. 28,672 manager-context equality checks and 20,531 price-proxy cross-source-league checks passed; unit tests verify monotonic age/position market signal, missingness/zero, dated eligibility, synthetic-price exclusion, editorial identity matching, identity hold, and review-range bounds. Price-sensitivity runner verifies monotonic perturbations. This is not a browser or gameplay test.

**Next checkpoint:** P2C2 — reconcile 40 hold records, prioritize the 107 largest drops and no-price regulars/keeper samples for independent calibration review, validate club and league strengths. Once acceptable, build versioned immutable opening map in P2D and run full seven-context gameplay and save compatibility tests. No production publication yet.
