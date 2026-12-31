# A3 — rating, potential and valuation calibration

As of December 30, 2026. Staged review only. No runtime data, release catalogue, or existing career state changed.

## Baseline and continuity

The published branch advanced from `71592fd2c088020bc5a6faa6de0b52f52744a2a8` to `d8ca62f8068d56e9eae8fcdf8a0a1e1d0de77f53` (README and two test-harness repairs). Imported the official commit diff onto the exact prior snapshot; verified all three modified Git blob hashes against GitHub at d8ca62f. Replayed A1–A2D without conflict. The cumulative A3 checkpoint patch targets d8ca62f; it does not overwrite Claude's changes. The earlier failing transfer replacement harness and career fitness harness now pass with Claude's repairs.

## Result

| Cohort | A2D rating candidates | Additional position-only reviews | A3 rating drafts | Mean OVR | Mean of each club's top 11 | Peak |
|---|---:|---:|---:|---:|---:|---:|
| Portugal | 448 | 3 | 451 | 72.47 | 75.35 | 86 |
| Netherlands | 484 | 0 | 484 | 71.85 | 75.14 | 81 |
| MLS | 525 | 5 | 530 | 70.88 | 72.91 | 88 |
| Total | 1,457 | 8 | 1,465 | | | |

Existing seven-league benchmark top-eleven means: Premier League 81.64, Serie A 78.34, La Liga 77.85, Bundesliga 77.46, Ligue 1 76.72, Championship 73.87, Segunda 72.18. Values come from current reviewed **game** catalogue (not external ratings). Top eleven is a distribution diagnostic, not a legal lineup or squad completion proof. Cohorts exclude unresolved athletes, so full-squad means and roster distributions will change on subsequent approved intake.

- 236 existing catalogue identities reused; 23 previously reviewed overall ratings kept exactly.
- 35 new individual editorial rating proposals; seven separately proposed potential ceilings. An existing manual rating always wins over a proposed review (e.g. Brandt 81, Ter Stegen 80, Kees Smit 79; the hypothetical proposed values are preserved only for audit). No approved rating or ceiling has been changed.
- 911 corroborated, 209 participation-based and 287 limited senior-evidence OVR estimates in addition to the 58 reviewed/proposed OVRs.
- 1,078 other identity groups remain withheld. These are not inferred players or rated recruits.
- 20 loan-restricted rating drafts; 13 clubs still below the two-GK criterion, 24 below at least one broad position-coverage floor (GK 2, DEF 5, MID 5, FWD 4). No artificial depth entries.
- All 1,465 valuations are explicitly *game estimates*, not current verified market quotes or seller prices: 991 dated-anchor estimates; 282 model-only; 191 price/model conflicts; 1 stale-anchor review. The latter 474 are explicit additional price release holds. An estimate alone cannot grant any transfer eligibility.

## Data and calibration

Authoritative intake is A2D `personKey` and the unique canonical current rating-eligible observation. Added a narrow supplementary review for eight *sole position-disagreement* holds with verified identity, current registration and explicit first-party positional evidence. No broad automatic promotion. Source links, original flags and new role are retained in `a3-editorial.json` and in each row: Rafa Silva (FWD), Sudakov (MID), Echeverri (AM/MID), Cavan Sullivan (AM/MID), Hany Mukhtar (AM/MID), Guilherme Augusto (MID), Thomas Müller (MID), Anders Dreyer (wide forward/FWD). Echeverri's official Benfica loan announcement explicitly identifies Manchester City as owner, and the loan term/option do not prove an exact date; preserve normal-sale block and queue the rights correction for A4/A5. Prior A2D ledger remains immutable. Five position-only additions are MLS; three are Portuguese. No MLS postseason totals are described as league-only regular-season figures.

OVR framework follows the project's independent opening-rating logic: club context, current senior participation, age and a bounded price prior. Use the preserved ESPN standings evidence by verified team ID, bounded per-game standings adjustment (not a team-to-player deterministic rating), plus conservative league bases and club reputation offsets (game design judgments). Exposure = starts inferred from appearances minus substitute appearances, plus .32 × substitute appearances, divided by source-snapshot effective team games. In MLS the effective denominator is at least regular-season games and can include playoff appearances; it is not a percentage of actual minutes. Former-club appearances for the three verified December trades remain at that former club, not their new squads. Reserve-team usage is not attributed to the first team. Missing participation data stays unknown. Attacking contributions per appearance can give a small positive/negative adjustment for MID/FWD; no deductions based on a defender/GK's goals, and no fake save%, per-90 or exact skill measures. Sparse young-player evidence and unreviewed price proxies have conservative bounds. Unreviewed prior external OVR is weak evidence, and sparse records are limited to +/-3; larger provisional changes are flagged. The 23 existing editorial/approved ratings are locked.

The market-value-related OVR signal is secondary only (maximum 3.6 OVR points), using actual same-position/age/log-price peers from the seven existing audited primary clubs, with weighting by strength/tier and time since the dated quote. No direct imported commercial game's ratings. The seven-league benchmark uses actual frozen opening data with the approved forward and position reviews applied. First-party player awards and official club records are especially important for unusual talents, aging stars, loans and midseason arrivals; 38 proposed editorial entries include three whose old reviewed OVRs override a new suggestion (35 effective editorial ratings). The role, rating and potential reviews cite their source or refer back to the verified historical/ESPN cohort. No unrestricted ownership assertions are introduced.

Potential uses the exact existing `careerSkillModel.careerPotentialOverall` with December 30 age, stable person key, independently sourced senior-exposure estimate and reviewed ceiling where present. Potential is always at least current OVR. Age-capped mature players have no extra growth; keepers use the existing later aging curve. The seven proposed ceilings (Froholdt 88, Samu 87, Read 87, Smit 86, Bouwman 86, Nijstad 86, Sullivan 89) are separate proposals, not edits to the approved runtime potential map. No new 90+ ceiling assigned automatically. The verifier runs the existing role-skill generator for all 1,465 rows and confirms their proposed OVRs are reproducible.

Valuation is a separate staged EUR game-economy estimate, not an asserted current source price. Use a weighted median of 45 existing same-position, similar-age/OVR primary-catalogue comparables, with bounded league buying-power design priors. Apply robust, shrunk local correction fitted to 55 *other* recent same-league dated anchors; never include the target player's own value in that peer correction. Blend the resulting game estimate with the original unmodified dated value, weighted by freshness (.78 through 12 months, .55 through 18, .32 through 24, .12 through 30, 0 thereafter). Store the unmodified source date and amount, comparison keys, estimated range, weight, confidence and as-of date. The range is indicative, not a statistical prediction interval. Recent quote vs calibrated median >3x in either direction is flagged. Model-only, stale and price conflicts remain disallowed from automatic release. Direct Transfermarkt/Capology access did not yield new usable league-wide valuation data in A2; no current market quote is invented.

## Reproduce and verify

From repo root with cumulative checkpoint's `sources/`:

```sh
node tools/league-expansion/build-a3.cjs /path/to/sources data/league-expansion/ratings-values-a3.json
node tools/league-expansion/verify-a3.cjs /path/to/sources
```

The compiler reads the actual frozen seven-league opening profile via the existing runtime harness, verifies source standings hashes, hashes all inputs, and writes only the inactive draft. Replay was byte-identical. A3 verifier checks identity uniqueness, exact A2D intake + eight individually adjudicated records, no runtime activation, all existing manual ratings, all potential/OVR role-profile materializations, loan restrictions and pricing hold/classification. Existing development, potential, forward/positional review, transfer replacement, fitness, live-squad sync, A2D and A1 seven-career baseline parity regressions pass. Tests are offline VM checks, not a browser or production release.

## A4 handoff

- For any new release profile use A3's canonical unique `personKey`, with prior existing catalogue keys preserved; A2D only as ownership/identity evidence and A3 supplementary reviews explicitly applied. Do not concatenate independent rosters or emit duplicate borrower/owner candidates.
- Carry the proposed OVR and valuation estimate plus confidence with the new version, preserve frozen older profiles/saves. A4/A5 must validate or hold new ratings/prices as appropriate. The new career potential should be computed with the same stable person identity and exposure/approved ceiling against the actual opening date; existing runtime share input is limited to the five major leagues, so A4 must route the new explicit evidence without mutating older saves. Broad role metadata should not invent exact playing positions.
- Roster/loan/contract restrictions and pending membership remain separate. A3 does not auto-admit model valuations, convert a contract month into a day, infer current real wages, assume a club owns an observed player, or allow an active loan's ordinary sale. Handle currency/MLS roster mechanisms, financial rules, CPU roster/development/contract loops, and market release coverage in A4. A5 reviews latest source/transfer events (including the new Echeverri loan evidence); A6 must test the release profile and obtain publication approval.
