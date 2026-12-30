# A2C — MLS source acquisition and audit

**Staged December 30, 2026.** Registration snapshot during the offseason; ESPN senior proof is from completed calendar-year 2026 MLS, not an invented 2026/27 campaign. The next competition is 2027 MLS Sprint Season (14 intra-conference regular-season games per club), followed by 2027/28. Format adaptation is postponed; no MLS matches are generated.

## Coverage and audit gates

- Official MLS directory, ESPN team directory and 2026 standings agree on all 30 clubs, divided 15/15 by conference. Stable Opta and Sportec club identifiers plus roster-page slugs and ESPN IDs are retained. 30 official roster-composition payloads and 30 ESPN season squads are archived. Orlando's page has incorrect page-not-found metadata despite HTTP 200 and a complete official roster payload; its canonical URL, club slug, club ID, season ID and individual player profiles were checked.
- 820 unique official Opta player IDs, 954 ESPN observations, 722 mutually unique reconciliations. 818 of 820 profile requests completed; Salvatore Mazzaferro and Andrew Privett failed with HTTP 504 and are held rather than inferred. Official player profiles supply DOB; profile and roster identities, broad positions, club identifiers and official names/shirts are verified under the unchanged A2A/B match gate. Feeds may share upstream data; agreement is not proof of ownership.
- Official roster categories, Homegrown, international, Designated Player, U22 Initiative, Generation adidas, and player availability indicators are preserved, not implemented as financial rules. 49 Loaned Out statuses plus one onLoan indicator are retained as holds; 69 blank roster slots remain unresolved. The 11 season-ending injury markers are 2026 snapshot evidence rather than a prediction of 2027 availability.
- All 30 official year-end club announcements and offseason free-agency/waiver/re-entry eligibility lists were captured. 362 decision observations (348 structured list entries and 14 verified explicit prose loan/option notes), and 186 mechanism entries are stored. Exact name matching only; 304 decision records and 135 mechanism records are linked to cohort observations. Decisions may have been superseded; they are review evidence and do not imply an uncontracted player is freely signable. The Columbus Crew announcement labels one section as one player but lists two; both actual listed names are preserved with declared and observed counts.
- The existing P2 and both expansion cohorts are checked for identity conflicts. Emmanuel Latte Lath (Atlanta/Union Berlin) and Hugo Picard (Columbus/Troyes) are held due to existing club/loan conflicts. Anisse Saidi (San Diego/Benfica) is held for cross-expansion overlap; three duplicate identity groups (Matthew Corcoran, Alex Harris, Malachi Jones) are held. No fuzzy alias guesses are used.
- Confirmed prose loan notes include Matt Turner's Lyon loan extension at New England and Santiago Moreno's Fluminense loan extension at FC Dallas. Other loan/option notes are retained. A2D must establish current rights, reconcile current roster decisions and verify owner/borrower before recruitment. No salaries, rights, ratings, valuation or financial rule is invented.

## Club results

| Club | Official registrations | ESPN entries | Rating-review candidates | Candidates GK | Held observations |
|---|---:|---:|---:|---:|---:|
| Atlanta United FC | 27 | 30 | 18 | 2 | 17 |
| Austin FC | 22 | 28 | 17 | 2 | 13 |
| CF Montréal | 28 | 29 | 18 | 2 | 13 |
| Charlotte FC | 26 | 23 | 18 | 2 | 9 |
| Chicago Fire FC | 30 | 30 | 19 | 2 | 15 |
| Colorado Rapids | 26 | 33 | 18 | 2 | 18 |
| Columbus Crew | 31 | 32 | 19 | 1 | 18 |
| D.C. United | 24 | 27 | 16 | 1 | 15 |
| FC Cincinnati | 31 | 31 | 19 | 2 | 18 |
| FC Dallas | 30 | 35 | 19 | 2 | 17 |
| Houston Dynamo FC | 20 | 23 | 14 | 2 | 12 |
| Inter Miami CF | 32 | 34 | 18 | 2 | 20 |
| LA Galaxy | 22 | 32 | 16 | 1 | 18 |
| LAFC | 25 | 32 | 18 | 0 | 17 |
| Minnesota United FC | 31 | 30 | 18 | 1 | 17 |
| Nashville SC | 26 | 29 | 15 | 1 | 18 |
| New England Revolution | 26 | 39 | 16 | 0 | 26 |
| New York City FC | 28 | 36 | 17 | 2 | 22 |
| Orlando City SC | 27 | 31 | 15 | 2 | 18 |
| Philadelphia Union | 29 | 31 | 20 | 2 | 13 |
| Portland Timbers | 23 | 29 | 17 | 0 | 13 |
| Real Salt Lake | 37 | 42 | 18 | 1 | 26 |
| Red Bull New York | 29 | 33 | 16 | 1 | 26 |
| San Diego FC | 25 | 31 | 17 | 3 | 17 |
| San Jose Earthquakes | 30 | 34 | 18 | 2 | 20 |
| Seattle Sounders FC | 23 | 33 | 14 | 1 | 20 |
| Sporting Kansas City | 25 | 32 | 17 | 1 | 20 |
| St. Louis CITY SC | 34 | 35 | 20 | 2 | 17 |
| Toronto FC | 24 | 37 | 15 | 2 | 23 |
| Vancouver Whitecaps | 29 | 33 | 19 | 2 | 17 |

The 1,052 staged observations are not 1,052 unique verified players. 519 pass the conservative rating-review gate; 533 observations remain held; 470 eligible players have dated historical valuation evidence. 258 observations lack confirmed senior appearances, 72 have position discrepancies, 168 have year-end decision holds, 135 have offseason rights holds; categories overlap. 12 clubs lack two eligible goalkeepers; LAFC, New England and Portland have zero under the current gate. This is a data quality/ownership hold, not a claim that these clubs have no goalkeepers.

## Verification

`python tools/league-expansion/audit-mls.py INPUT_DIR HISTORICAL_DIR data/league-expansion/mls-a2c.json`

`node tools/league-expansion/verify-mls-a2c.cjs`

Portugal and Eredivisie replayed byte-for-byte; A1 registry, all seven existing career openings and prior save round-trip passed. Raw source snapshots, source hashes, manifest errors, reports and cumulative patch are included in the checkpoint. The original P2 archive remains in the prior historical cache and is identified by hashes in each cohort. MLS stays inactive; no game behavior, ratings, transfer finance, simulation or published site changed.

Next: A2D identity and ownership reconciliation across all three expansion leagues; do not activate until downstream gates are complete.
