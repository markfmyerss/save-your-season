# A2B — Eredivisie source acquisition and audit

**Staged December 30, 2026; 2026/27 season.** Evidence-only, inactive, not a runtime roster release.

## Coverage and controls

- Official Eredivisie directory, ESPN team directory and 2026/27 standings agree on 18 clubs. All 18 official club pages, all 18 ESPN squads and all 565 official player-profile pages have archived URLs and SHA-256 hashes. The official profiles provide DOB, name and broad position; the club cards provide shirt numbers. Official and ESPN feeds may share upstream data; agreement is corroboration rather than independent proof of ownership.
- Six existing European opponent clubs keep their canonical keys: Ajax Amsterdam, AZ Alkmaar, FC Twente, Feyenoord Rotterdam, NEC Nijmegen, PSV Eindhoven. 149 observations map to existing same-club P2 player keys; 146 are ready for rating review. Dutch candidate IDs use scoped player-profile slugs only as staging IDs, not permanent canonical identifiers.
- The A2A identity and senior-appearance gate is reused. Exact name/DOB or mutually unique same-club DOB/shirt match is required; official DOB can fill missing ESPN DOB only with matching name, number and position. Positive league appearances or historical competitive senior minutes are required; youth registration is insufficient.
- The prior Portuguese cohort and P2 catalogue are checked for duplicated identities by matched Transfermarkt ID or name/DOB. No cross-cohort or cross-catalogue club conflicts were found in this snapshot. 14 ESPN default-team discrepancies stay held; no ownership is inferred from these feeds.
- An official league announcement dated August 4 identifies Marc-André ter Stegen as a season-long Barcelona loan to Ajax; his existing Ajax key is preserved but his record is held for A2D ownership/loan reconciliation. The same announcement documents Julian Brandt's agreement through June 2029; contract details will be reconciled in A2D, not applied now. The announcement and its hash are retained.
- Historical Phase 2 archive values and contract hints are dated proxies, not current verified wages, values or ownership. The new cohort has 387 eligible observations with dated valuation evidence. No ratings, potential, recruitment, contracts, transfer funds or market flags have been activated.

## Audit by club

| Club | Official registrations | ESPN entries | Rating-review candidates | Candidates GK | Held observations |
|---|---:|---:|---:|---:|---:|
| ADO Den Haag | 30 | 30 | 24 | 2 | 6 |
| Ajax Amsterdam | 34 | 34 | 30 | 1 | 4 |
| AZ Alkmaar | 39 | 39 | 30 | 4 | 10 |
| SC Cambuur | 36 | 36 | 25 | 2 | 14 |
| Excelsior | 27 | 27 | 23 | 3 | 6 |
| FC Groningen | 31 | 31 | 27 | 4 | 5 |
| Feyenoord Rotterdam | 34 | 34 | 29 | 2 | 6 |
| Fortuna Sittard | 28 | 28 | 24 | 2 | 4 |
| Go Ahead Eagles | 31 | 31 | 26 | 3 | 6 |
| Heerenveen | 28 | 28 | 23 | 2 | 6 |
| NEC Nijmegen | 33 | 33 | 29 | 2 | 6 |
| PEC Zwolle | 31 | 31 | 27 | 3 | 4 |
| PSV Eindhoven | 31 | 31 | 27 | 1 | 4 |
| Sparta Rotterdam | 27 | 27 | 24 | 2 | 4 |
| Telstar | 27 | 27 | 24 | 2 | 5 |
| FC Twente | 30 | 30 | 28 | 3 | 2 |
| FC Utrecht | 34 | 34 | 25 | 2 | 9 |
| Willem II | 34 | 35 | 31 | 4 | 4 |

565 official registrations; 566 ESPN entries; 550 merged. 581 staged observations (not unique verified players); 476 pass rating-review and 105 are held. 91 observations lack confirmed senior appearances; holds may overlap. Ajax and PSV lack two eligible goalkeepers: Ajax's loaned ter Stegen is held and PSV's Nick Olij has a default-team discrepancy. Do not invent depth or treat these clubs as market-ready until A2D resolves the evidence.

## Verification and reproduction

`python tools/league-expansion/audit-eredivisie.py INPUT_DIR HISTORICAL_DIR data/league-expansion/eredivisie-a2b.json`

`node tools/league-expansion/verify-eredivisie-a2b.cjs`

The shared Portugal audit compiler was parameterized, then replayed byte-for-byte against the A2A saved source inputs. The A1 regression verifies all seven existing career openings, pending-league gates and existing save round-trip. Raw source snapshots and manifests are in the private checkpoint. The historical files are in the original P2 evidence cache, with hashes and extracted records in the draft.

Next: A2C MLS, then A2D cross-league identity and ownership. No publication.
