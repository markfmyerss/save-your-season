# P2C2 — targeted quality control (v0.3)

**Offline experimental candidate, not published.** Input: the frozen P2B2 evidence (December 26, 2026), pinned main revision `ebc18c611d46addc4f4d44d54f2bf2e9ac8f0aa9`, and P2C v0.2 after the user-approved Anderson adjustment. P2C remains reproducible in its original directory. This phase lives under `experiments/p2/p2c2/`.

## Final user resolution (December 26, 2026)

The user has closed the two outstanding identity cases: **Daniel Jebbison** — use August 13, 2003 (user decision, acknowledging Canada Soccer's conflicting date), retain the original opening key, use the eligible frozen current evidence and do not reattach unverified historical records; candidate overall becomes 75 rather than the quarantined placeholder 70. **Hugo López** — explicitly exclude exact key `rcceltafortuna:hugolopez` from the new-career senior opening pool based on the user's assessment of his U19 status and lack of senior appearances. Retain the frozen source record and audit trail. Never treat exclusion as a low rating or omit a similarly named different player. Existing saves remain untouched.

Final active candidate: **4,095 players, zero identity holds, 72.69 mean OVR, 51 at 85+, 45 at 86+, 113 individual assessments**. 39 identities reconciled (including Jebbison by user direction), 1 explicitly excluded. All retained rows except Jebbison are exactly unchanged from the preceding P2C2 candidate; 28,665 manager-context checks and 20,664 cross-source-league price-proxy checks pass. Sensitivity: 2,952 tested, all within two points and 2,927 within one. The audit scripts support both the original 4,096-row run and the updated explicit exclusion in the identity overlay. The updated checkpoint and `P2C2-review-results.json` are the definitive P2D inputs. The initial quality-control metrics below describe the earlier run unless updated by this addendum.

## Initial identity audit (before user resolution)

Reviewed all 40 previously quarantined records against current/past official club, league and federation profiles where available, and independent player-profile sources otherwise. Exact sources and individual reasoning are recorded in `P2C2-identity-decisions.json`.

- 38 reconciled in the offline evidence overlay; two held. Seven role corrections (Josh Cullen DEF→MID; Adam Davies FWD→GK; Ben Gibson FWD→DEF; Iker Garcia MID→GK; George Hemmings FWD→MID; Elias Romero MID→FWD; Aldrine Kibet MID→FWD).
- Manuel Ángel's age was incorrectly based on 1952, not 2004; Fulham and the Premier League agree on March 15, 2004. Manchester City's Allan is the 2004-born Allan Elias, not the 1991 DOB in the catalogue; the club identifies him primarily as a winger so FWD is retained. Formose Mendy's 1993 namesake is a different player, confirmed by Lorient and the French federation.
- Nine current-season participation records recovered using exact reviewed DOB, provider ID, position, team, league, date and cached source SHA-256. Mismatched archive and ESPN data are excluded rather than reassigned. Known direct catalogue valuation/usage remains pinned to its existing opening registration; the process does not refresh market valuations or manufacture missing prior statistics.
- Two unresolved exact identities/DOBs: Daniel Jebbison (Canada Soccer July 11, 2003 vs archived August 13, 2003); Hugo López (Celta Fortuna registration confirmed but conflicting namesake/date not pinned). Hold both for release; no misattributed stats or inferred DOB. Neither enters its club's projected XI. An experimental runtime can keep the original legacy fallback for these rows, with explicit metadata; a final release needs a resolution or approved fallback.
- These corrections are **not** yet edits to production roster data. P2D must map the original immutable opening key to the corrected row, migrate corrected birth/position only in versioned new-career data, and avoid modifying existing saves. Role labels of versatile players are not automatically overwritten by another provider.

## Ratings and distributions

| Measure | Current v1 | P2C after Anderson | P2C2 |
|---|---:|---:|---:|
| Overall mean | 73.05 | 72.63 | 72.68 |
| 85+ | 100 | 51 | 51 |
| 86+ | 72 | 45 | 45 |
| Goalkeeper mean | 72.93 | 70.95 | 71.05 |
| 10+ point drops vs v1 | — | 107 | 92 |
| Identity holds | — | 40 | 2 |
| Provisional individual assessments | — | 100 | 113 |

Goalkeeper population changes from 442 to 444 after resolving two incorrectly classified outfield players. All 100 P2C editorial values are unchanged, including Anderson 87, Saka 89, Valverde 89 and Gvardiol 86. Across all 4,096 players, 71 candidate ratings change.

### Goalkeeper calibration

V0.3 adds a continuous partial reconciliation for abnormally low priced mature keepers (adult weight rises between age 22 and 27 to a maximum 0.55; pull toward the low end of a global age/role prior, not a club or league floor). A very low fee for an adult reserve is not evidence of equally poor shot-stopping. Forty records trigger the new review rule; because ratings are integer rounded and assessments have priority, not all change OVR. Illustrative movements: Alex Cairns 59→64, Tom King 61→65, Mark Gillespie 63→66, Matthias Köbbing 61→65. Youth and well-priced keepers are unaffected by the new low-price rule. Existing keeper anchors, including Mee 65, are unchanged. The weighting is a design hypothesis, not statistically fitted keeper performance, and the remaining 25 ≥10-point GK drops need uncertainty retained.

### Targeted individual assessments

| Player | P2C after identity overlay or prior | P2C2 |
|---|---:|---:|
| Max Kilman | 73 | 77 |
| Valentín Castellanos | 73 | 78 |
| Toti Gomes | 73 | 76 |
| Sergio Arribas (Almería) | 72 | 76 |
| Radek Vítek | 68 | 73 |
| Michael Cooper | 72 | 75 |
| Josh Cullen | 72 | 75 |
| Jhon Solis | 70 | 74 |
| Rayan Mandengue | 60 | 65 |
| Alexandre Phliponeau | 63 | 67 |
| Bandiougou Fadiga | 59 | 65 |
| Nyamekye Awortwie-Grant | 63 | 67 |
| William Harhouz | 63 | 66 |

The 13 new assessments have cited player career/participation evidence and explicit uncertainty of 4–5 OVR points. The proposed number is an original editorial game-design decision, not measured objective ability. Other players remain on the evidence-driven model.

## Review queue and limitations

All 107 original 10+ point drops were triaged in the private 890-row review CSV. There are 92 remaining 10+ drops after targeted changes (79 age ≤21, 25 GK, overlapping categories, **zero** with participation confidence ≥.35). These are plausible low-confidence estimates for youth/fringe/reserve players, not independent individual scouting approval. No blanket preservation of old club-inflated ratings or blanket floor is used. Maintain uncertainty and review flags. 362 unanchored regulars without eligible price remain: 169 Championship, 193 Segunda, 27 goalkeepers. 250 of these sit at 72–73; the generic experience prior is reasonable as a starting point but cannot infer fine-grained ability without additional evidence. Model/metadata review is complete, not an individual performance audit of every record.

## Representative fixed 4-3-3 XI (not actual match simulation)

| Club | Current | P2C2 |
|---|---:|---:|
| Arsenal | 87.45 | 86.00 |
| Man City | 88.45 | 85.73 |
| Man United | 83.00 | 82.36 |
| Real Madrid | 87.73 | 86.27 |
| West Ham | 73.91 | 78.36 |
| Birmingham City | 72.36 | 73.91 |
| Burnley | 72.82 | 75.73 |

Zero selected XIs contain an identity hold, down from four. A few relegated clubs have strong projected squads; gameplay, promotion, scouting, salary and match balance tests are still necessary.

## Reproducibility and next stage

The saved private checkpoint contains the corrected derived evidence snapshot, full candidate and review queue. This avoids re-fetching the frozen provider caches. From repo root, with the private P2B2 weighted evidence, baseline CSV, original audit/roster cache and P2C v0.2 after Anderson:

```sh
node experiments/p2/p2c2/test-opening-rating-v2-candidate.mjs
node experiments/p2/p2c2/apply-p2c2-identity.mjs /tmp/P2B2-weighted-evidence.json experiments/p2/p2c2/P2C2-identity-decisions.json experiments/p2/P2B2-source-audit.json /tmp/teams.json /tmp/rosters /tmp/P2C2-evidence.json experiments/p2/P2C-individual-assessments.json /tmp/reconciled-original-anchors.json
node experiments/p2/p2c2/audit-opening-v2-candidate.mjs /tmp/P2C2-evidence.json /tmp/P2A-opening-rating-candidates.csv experiments/p2/p2c2/P2C2-individual-assessments.json /tmp/P2C2-opening-candidate
node experiments/p2/p2c2/audit-p2c-sensitivity.mjs /tmp/P2C2-evidence.json experiments/p2/p2c2/P2C2-individual-assessments.json > /tmp/P2C2-sensitivity.json
node experiments/p2/p2c2/review-p2c2.mjs /tmp/P2C-opening-candidate.json /tmp/P2C2-opening-candidate.json experiments/p2/p2c2/P2C2-individual-assessments.json experiments/p2/p2c2/P2C2-identity-decisions.json /tmp/P2C2-sensitivity.json /tmp/P2C2-review
```

Identity overlay and candidate regenerate byte-for-byte; prior anchor values preserved exactly. 28,672 manager-context equality checks, 20,657 source-league price-proxy checks; price perturbation ±20% for 2,951 unanchored priced rows all ≤2 points, 2,926 ≤1. Full report stats and input hashes in `P2C2-review-results.json`. New adult GK tests prove bounded monotonic behavior and no club/tier boost. No browser, runtime, or active career tests have been run.

**Next: P2D versioned immutable opening map and isolated integration.** Implement original identity key persistence, exact-key Hugo López exclusion for new careers (no existing save deletion), Jebbison DOB correction in new-career data, unchanged custom rating precedence, seven-league context transfer checks, new-career and existing-save compatibility, and simulation balance tests. Do not publish or silently migrate old saves. No unresolved identity holds remain; low-confidence groups remain reviewable before production release.
