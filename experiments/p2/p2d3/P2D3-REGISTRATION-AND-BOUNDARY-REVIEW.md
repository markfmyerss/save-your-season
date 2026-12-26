# P2D3 — Senior-player addendum and Spanish promotion boundary
Cutoff 2026-12-26. All seven playable leagues retained; no production/runtime changes.

## Playable clubs
Reviewed all 31 positive remaining alternate leads and discovered Leonardo
Bovio during the distinct Leonardo Bovo identity check. Retain the two as
different Inter players. 29 appended to offline canonical candidate:
28 from the prior leads and Bovio. 24 have individually dated market-value
proxies (from 2025/26; not current December market values); five have only
wide age/exposure priors and require individual calibration before release.
No club-brand boost, no copying old fallback overall. Thompson 70 with
price-versus-exposure reconciliation; Cestero 73, Yáñez 69, Cardozo 67,
Kiala 64, Kporha 65, Kinareykin 63. Full provisional estimates and method
in new-player-ratings.json. For keeper injury only note coverage; not a
new eligibility rule. Official winger position for Cardozo normalized to FWD.
Benzahra retained at MID based on official Monaco profile and attacking
midfield description, despite winger listing elsewhere.

Three reviewed previous leads not imported:
- Francesco Rossi: no longer Atalanta goalkeeper; stale registration.
- Arnau Solà: legitimate competitive senior player, but borrowed from Arouca
  by Atlético Madrileño, not permanent Atlético property. Queue for loan-aware
  intake; do not duplicate him on ownership/squad/market paths.
- Moussa Diarra: former proof actually belonged to a 2000-born defender.
  Lens has a distinct 2007-born Ivorian forward; current club profile, two
  DOB references, and Lens reserve withdrawal from R1 logged. No qualifying
  senior appearance independently verified for the correct person; hold
  outside canonical candidate, not confirmed pre-debut. Youth Challenge
  Espoirs and friendlies do not establish senior eligibility.

When the player is verified senior-eligible and belongs to a club's unmodelled
reserve team, identify that affiliation in offline evidence while assigning
one canonical parent roster key; never duplicate or represent a loan as
owned. This is a provisional projection design, not yet integrated in the
runtime or a claim that every reserve player is in the senior first-team squad.

4,140 canonical candidates, 4,071 senior-eligible, 69 held (unchanged), Hugo
López separately excluded. All 4,111 previous candidate and evidence rows
untouched. Prior anchors and all 142 playable clubs' minimum 11 + 2 GK intact.
223 remaining unresolved alternate keys (222 raw unmatched and corrected
Lens identity); one separate incoming reserve loan queue, one stale record.
No change to the user's competitive senior debut requirement.

## Promotion boundary
15 newly verified external senior records, five goalkeepers. Zaragoza now
15 positive / 30 raw, 3 GK; Cartagena 16 positive / 27 raw, 2 GK. Previously
7/30 & 9/27, both 0 verified GK. Manolache's DOB added and competitive senior
Deportivo Aragón appearance confirmed, not inferred from first-team bench.
Lucho Garcia alias and Jhafets full identity recorded, plus position corrections
for Ruben Diez and Raul Dacosta. Original sources frozen, reviewed overlay
only, provider IDs not automatically trusted. External census positive
1,872 / 5,888; 4,016 remain unverified, not necessarily pre-debut; 148 out
of 194 club labels still below 11 proof records or two keepers. Both Spanish
boundary clubs now clear that proof threshold, but not yet fully verified
current registration, independent ratings, financial contracts or runtime.
Prior positives may include stale registration and remain subject to audit.

## Reproducibility and release gate
Run build-additions-input.py, build-additions.mjs, reconcile-coverage.py,
then both P2D2 and P2D3 tests from checkpoint root. All tests passed.
Source URLs recorded in TSVs/individual JSON. Historical quotes and archive
are one upstream proxy, not two independent votes. Five unpriced new players:
Ife Ibrahim, Iliès Belmokhtar, Safouane Benzahra, Matteo Papaccioli, Leonardo
Bovio. Before integrating: review all low-confidence ratings (including
earlier stages), loan intake and reserve paths, current registration for
external teams, more missing goalkeeper and balanced squad coverage, safe
fallback treatment and all direct transfer/cup/promotion routes, then test
new and legacy saves. Production and existing saves unchanged.
