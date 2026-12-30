# A2A — Liga Portugal source acquisition and audit

**Staged:** December 30, 2026. Season: 2026/27. This is an evidence ledger for A2D/A3, not a runtime roster release. A1 market readiness remains false.

## Source coverage

- ESPN por.1 team directory and competition standings independently agree on all 18 clubs; 18 league-season roster responses, checked against club ID and season.
- Official Liga Portugal player cards and underlying squad data for the same 18 clubs, with provider club/player IDs, legal and shirt names, dates of birth, broad positions and shirt numbers. These registration lists include youth and reserve players.
- Prior P2 historical Transfermarkt archive: exact identity by name and DOB, historical competitive senior minutes, date-stamped valuation and contract hints. Source hashes are retained; the archive cannot establish current ownership or price.
- The existing November 2026 valuation CSV was tested and covers only the initial big five, not Portugal. It was excluded from the cohort. Current values and wage/contract/loan confirmation are not fabricated.

## Results

| Club | Official registrations | ESPN entries | Rating-review candidates | Candidates GK | Held observations |
|---|---:|---:|---:|---:|---:|
| Académico de Viseu | 45 | 32 | 23 | 2 | 22 |
| Alverca | 36 | 32 | 26 | 3 | 13 |
| Arouca | 31 | 28 | 22 | 2 | 13 |
| Benfica | 66 | 32 | 23 | 2 | 44 |
| Braga | 68 | 32 | 27 | 3 | 41 |
| CD Nacional | 31 | 31 | 28 | 2 | 3 |
| Casa Pia | 32 | 29 | 25 | 4 | 9 |
| Estoril | 41 | 33 | 25 | 2 | 17 |
| Estrela Amadora | 37 | 31 | 23 | 3 | 15 |
| FC Famalicão | 45 | 27 | 25 | 2 | 20 |
| FC Porto | 74 | 35 | 28 | 4 | 46 |
| Gil Vicente | 40 | 33 | 24 | 2 | 20 |
| Marítimo | 49 | 28 | 21 | 3 | 30 |
| Moreirense | 35 | 34 | 24 | 1 | 13 |
| Rio Ave | 45 | 33 | 23 | 4 | 28 |
| Santa Clara | 62 | 30 | 24 | 2 | 41 |
| Sporting CP | 82 | 35 | 27 | 3 | 56 |
| Vitória Guimarães | 65 | 32 | 28 | 3 | 37 |

884 official registrations; 567 ESPN entries; 537 reconciled in both feeds. The 914 total staged records are a union of observations, not 914 verified senior players. 446 pass the conservative rating-review gate, 468 remain held. 95 exact same-club existing external keys are recorded for reuse rather than duplication; two existing primary-club conflicts, Mohamed Bamba (Lorient/Gil Vicente) and Mohamed Kaba (Lecce/Gil Vicente), are held for ownership review.

## Identity and intake rules

- Match exact club/name/DOB, or same-club date of birth and exact shirt number where official shirt/legal and ESPN display names differ; both directions must identify only one row. A missing ESPN birth date may be supplied by an exact official name, shirt number and position match. Unmerged sources remain separate held observations.
- Positive recorded 2026/27 Portuguese league appearances or verified historical senior competitive minutes are required. An official registration alone or unused bench does not prove senior debut.
- Cross-catalogue ownership conflicts, conflicting goalkeeper/position tags, ESPN default-team mismatches, ambiguous identities, and missing evidence are held. Historical player ID and price data are retained only as evidence, not assumed present-day facts.
- All candidates have recruit=false; no ratings, potentials, runtime flags, career selections, transfers or live sync were changed. A2D must reconcile ownership and contracts, A3 must assign current ratings/values, and A4/A5/A6 must validate behavior before release.
- Moreirense has only one goalkeeper with adequate senior evidence. Both sources register additional keepers, but none has independently proven senior minutes in this audit; retain the group as pending, rather than allowing fictional cover to become recruitable. Gil Vicente reached two with historical evidence for Samuel Portugal.

## Reproduction

`python tools/league-expansion/audit-portugal.py INPUT_DIR HISTORICAL_DIR data/league-expansion/liga-portugal-a2a.json`

INPUT_DIR contains saved raw official and ESPN source responses and JSON manifests (private checkpoint); HISTORICAL_DIR contains the previously retained P2 players.csv.gz, competitions.csv.gz, appearances.csv.gz, and player_valuations.csv.gz. The compiled draft includes their SHA-256s and matched match/valuation evidence.

`node tools/league-expansion/verify-portugal-a2a.cjs` verifies all 18 club mappings, row counts, proof gates, pending identity groups, stable existing keys, eligible-ID uniqueness and no world activation.

Next: acquire the Eredivisie cohort at A2B; keep the Portuguese held queue open through A2D.
