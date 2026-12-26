# P2C4 — six material holds resolved (2026-12-26)

| Club / player | Original birth / position | Corrected birth / position | P2C3 provisional OVR | Corrected candidate OVR |
|---|---|---|---:|---:|
| Almería / Kassoum Koné | 1996-12-22 MID | 2007-01-07 MID | 70 | 62 |
| Castellón / Axel Pérez | 2002-02-18 MID | 2007-01-15 MID | 69 | 62 |
| Ceuta / Alejandro Camacho | 2008-07-24 FWD | 1998-01-31 FWD | 60 | 73 |
| Córdoba / Víctor Sánchez | 2004-01-17 DEF | 2002-05-21 FWD | 67 | 70 |
| Las Palmas / Jorge Cruz | 2000-01-24 DEF | 2009-10-24 FWD | 62 | 58 |
| Tenerife / Víctor Moreno | 1994-10-23 DEF | 2005-03-20 FWD | 68 | 68 |

Official club/league sources identify all six and corroborated senior
participation establishes eligibility. The Spanish club and league
sources sometimes classify wide players differently; choose FWD because
the game groups LW/RW with forwards. Exact names, sources and competition
proof are in identity-corrections.json. All six ratings are **provisional**
because no eligible individual dated value was established; use the
previously calibrated independent model, not a guessed replacement rating.
Reserve-pyramid and cup appearances are admission proof; not mislabelled
as second-tier league minutes. The three current second-tier players
use the retrieved official league totals. Discard unrelated player
prices, provider IDs and historical appearances; retain verified
Transfermarkt IDs for Camacho and Sánchez only. Original source records
and evidence are frozen; correction overlay holds the authoritative
new-career identities.

4,026 / 4,095 eligible, 69 held (98.32% coverage); separately excluded
Hugo López stays excluded. The three Man United names remain user-confirmed
pre-debut. All 142 clubs meet 11 players and 2 GK. Remaining holds are
reviewed without positive proof, not all definitively pre-debut. 4,089
other candidate rows are identical to P2C2, and all user-approved anchors
are preserved. Eight previously noted *admitted* alias/DOB/position
discrepancies are a separate QA task; their eligibility was established.

Do not publish. Runtime integration must use corrected identity
fields, avoid importing incorrect provider metadata or market price,
and preserve all old saves. P2C3 and P2C4 are independent checkpoints.

Reproduce:
```sh
node p2-work/p2c4/apply-p2c4-corrections.mjs p2-work/p2c2/P2C2-opening-candidate.json p2-work/p2c2/P2C2-evidence-resolved.json p2-work/debut-review/reviewed-debuts.json p2-work/p2c4/identity-corrections.json p2-work/p2c4
node p2-work/debut-review/build-senior-debut-candidate.mjs p2-work/p2c4/P2C4-opening-candidate.json p2-work/debut-review/debut-audit.json p2-work/p2c4/P2C4-reviewed-debuts.json p2-work/p2c4
mv p2-work/p2c4/P2C3-senior-opening-candidate.json p2-work/p2c4/P2C4-senior-opening-candidate.json
node p2-work/p2c4/test-p2c4-corrections.mjs
```
