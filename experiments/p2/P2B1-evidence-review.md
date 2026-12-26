# P2B1 — individual evidence and canonical identity

**Status:** read-only prototype checkpoint; not production ratings. The seven-league reference catalogue is pinned to main revision `ebc18c611d46addc4f4d44d54f2bf2e9ac8f0aa9`, as audited in P2A; evidence cutoff 2026-12-26. No changes to live or saved careers, market values, player ratings, or game rules.

## Results

| Opening catalogue | Players | 2026/27 minutes reported | Historical dated valuation | Historical positive league minutes | Modeled price | Modeled + historical evidence |
|---|---:|---:|---:|---:|---:|---:|
| Premier League | 576 | 545 | 481 | 428 | 0 | 0 |
| La Liga | 515 | 456 | 421 | 396 | 0 | 0 |
| Bundesliga | 505 | 0 | 396 | 340 | 0 | 0 |
| Serie A | 578 | 0 | 477 | 424 | 0 | 0 |
| Ligue 1 | 478 | 0 | 364 | 327 | 0 | 0 |
| Championship | 734 | 0 | 307 | 147 | 666 | 258 |
| Segunda División | 710 | 0 | 152 | 104 | 659 | 137 |
| **Total** | **4,096** | **1,001** | **2,598** | **2,166** | **1,325** | **395** |

Columns overlap; do not add them as distinct players. Of the 1,325 modeled individual prices, 369 now have dated historical valuations, 182 have historical minutes, and 395 have either. **930 still have neither**: a release blocker, not a reason for an indiscriminate downward revision. Past values are not new current prices. 87 reported current zero-minute records are distinct from unknown; zero is not evidence of poor ability. 119 second-tier non-modeled bundled amounts have no explicit valuation date in this catalogue and are tagged undated rather than promoted to dated evidence. 135 dates of birth remain unknown. Historical identity: 3,228 (2,536 source ID, 692 exact normalized name plus DOB); 16 rejected source conflicts/duplicate opening-person matches. Results and SHA-256 provenance in P2B1-results.json.

## Sources audited

- [Existing PL catalogue](https://github.com/oladeeayo/pl-catalogue): actual season minutes and starts, with source player IDs and names. Downloaded players.csv and fixtures.csv on 2026-12-26; the 160 finished fixtures match all committed result tuples through Dec 21. Current sums can include earlier-club minutes; do not divide by current club fixtures as a measure of ability/availability. 141 source player rows did not resolve to the opening PL catalogue. Source rows may include names outside opening roster. No raw upstream files committed.
- Committed `la-liga-match-details.json`: all 172 matches from Aug 15 through Dec 21 have both 11-player starting lists and reported minutes. 344 eligible club reports; 198 unmatched individual match-report rows (not unique people), zero conflicting same-club identity keys. Existing reviewed ESPN aliases were used 280 times. These sums are observed at the opening club, not assumed full careers. A player absent from reports is unknown, never automatically zero. A named row reported with zero minutes is explicit zero only for that report.
- [dcaribou historical archive](https://github.com/dcaribou/transfermarkt-datasets), [freeze notice](https://github.com/dcaribou/transfermarkt-datasets/discussions/383), [CC0 licence for the repository](https://github.com/dcaribou/transfermarkt-datasets/blob/master/LICENSE). Public compressed exports acquired from the source already used in ROSTERS.md. Window 2025-07-01–2026-07-06; domestic league fixtures with season 2025 and scored results only, verified competition/date/club linkage, 7,052 games; 50,149 profiles, 19,280 dated valuation identities and 6,738 with positive league minutes. Calendar-year competitions are partial in this window. Archive does not cover second-tier domestic leagues: prior top-tier appearances/valuations help some promoted/relegated players, but missing records cannot be interpreted as no minutes. Valuations are estimates reported by the source, not transfer fees or ability ratings. Repository licencing does not establish rights to every upstream input; only derived factual aggregates used, do not commit raw datasets.
- [November 2026 scouting archive](https://huggingface.co/datasets/minmaxxxer/transfermarkt-player-market-values-2026-11) covers only the major five leagues and is already used in the repository; it cannot resolve the second-tier shortfall. Its published per-player valuation date is retained when available. 
- Existing ESPN statistics team endpoint sampled for Championship Birmingham City and Segunda Mallorca returned season/club metadata with empty results, not individual statistics. The bundled second-tier rosters provide useful ESPN identifiers/biographical evidence, but not current individual playing time. **Next:** test permitted match-level or season aggregate source for all five remaining leagues; prioritize second tiers. Avoid indiscriminate scraping and never replace missing data with club strength.
- [Manchester United official profile](https://www.manutd.com/en/teams/mens-team/dermot-mee) and [UEFA profile](https://www.uefa.com/uefanationsleague/teams/players/250128702--dermot-mee/) confirm Dermot Mee (2002-11-20). Explicit reviewed fact as of Dec 26, enough to match historical ID 620362, but no dated individual valuation/positive senior domestic minutes in the archive. No new OVR from this fact alone.

## Examples (not ratings)

| Player | Current recorded minutes / starts | Historical league minutes / appearances | Latest dated prior valuation |
|---|---:|---:|---:|
| Bukayo Saka | 596 / 7 | 2,226 / 31 | €110m (2026-06-03) |
| Federico Valverde | 1,374 / 16 | 2,747 / 33 | €90m (2026-06-05) |
| Diogo Dalot | 1,173 / 13 | 2,616 / 34 | €30m (2026-06-03) |
| Dermot Mee | Unknown | Unknown | Unknown |
| Martin Valjent | Unknown | 3,309 / 37 (La Liga) | €3m (2026-06-05) |

Valjent exemplifies why reducing second-tier starters to the modeled roster's cap would be a mistake. Saka illustrates why partial-season usage should not overwhelm sustained performance. The approved elite rating scale is still the calibration target (86–88 world class, 89–91 among the world's best, 92–94 exceptional/generational); no 85 ceiling in the later production design.

## Implementation and verification

`opening-evidence-index.mjs` is a pure resolver keyed to the catalogue's original club and normalized full name; exact provider IDs are namespaced, exact name+DOB matches must be unique, and conflicting DOBs, duplicated IDs or multiple opening registrations are rejected. It never uses the current club, user-managed league or access order to choose evidence. A new/unknown source key returns null; frozen clones prevent accidental caller mutation. Historical values and usage remain separately labeled and dated. Current evidence distinguishes source-reported values, undated values, modeled prices, historical fallback, explicit zero, and missingness. The original roster value stays untouched for market bookkeeping.

This is a fixed December catalogue, not a reconstruction of a historical July registration list. Tests of earlier evidence cutoff verify exclusion of later facts but do not authorize earlier roster reconstruction. Runtime integration, permanent source IDs on transferred/loaned/generated players outside the catalogue, save-size testing and version pinning at career creation remain unresolved. The 57,344 access checks confirm the pure index is invariant across seven manager-league choices and both market/squad caller contexts for every catalogue row; they do not verify the browser integration. Unit tests cover alias folding, provider namespaces, exact ID/DOB, ambiguous records, date rejection, explicit zero, immutable entries and source-key preservation. The July 5 cutoff run yielded zero historical/current-minute/current-selection/dated-valuation/reviewed-birth facts, as expected. No tests were conducted on the live site because no live change was made.

### Reproduction (local, no production write)

```sh
# Use published cached files with matching SHA-256 digests from P2B1-results.json.
# archive cache: https://pub-e682421888d945d684bcae8890b0ec20.r2.dev/data/
# players.csv.gz, competitions.csv.gz, games.csv.gz, appearances.csv.gz, player_valuations.csv.gz
# pl-players.csv and pl-fixtures.csv: pl-catalogue data/2026-27; dated snapshot only
python experiments/p2/reduce-historical-evidence.py /tmp/p2 /tmp/p2/historical.json
node experiments/p2/test-opening-evidence.mjs
node experiments/p2/build-opening-evidence.mjs --source . --cache /tmp/p2 --pl-retrieved 2026-12-26 --output /tmp/p2/evidence.json
```

If the exact PL cache is unavailable, omit `--pl-retrieved` and report current PL coverage unknown, never misdate a newer file. Raw archives are not committed; a private derived-index checkpoint preserves the results from this date.

## Next checkpoint: P2B2

1. Expand current-season individual evidence, focusing on the 930 unsupported modeled records; document coverage and source limitations. Review all remaining high-impact missingness, including keeper-specific evidence, age/role/availability and injury context.
2. Define and test confidence weighting/age of historical information. Separate ability, selection, potential, price, and position. Missing data cannot replace genuine evidence or grant a brand boost.
3. P2C: calibrate across the approved scale, rank representative squads, verify Saka and Valverde and other elite players, and individually review large changes. P2D: wire immutable new-career versioned evidence with old save/override precedence and run full match/transfer/progression tests. No release yet.
