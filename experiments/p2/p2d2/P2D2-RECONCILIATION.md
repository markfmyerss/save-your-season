# P2D2 — secondary registration reconciliation and primary projection
2026-12-26. All seven playable leagues retained (including Championship and
Segunda). Production remains pinned at ebc18c611d46addc4f4d44d54f2bf2e9ac8f0aa9.
Nothing in this stage is loaded by the game.

## Premier League CPU reconciliation
All 37 alternate CPU snapshot keys have a disposition:
- 16 missing, verified senior eligible and registered profiles added to a new
  offline primary candidate. Correct positions for Oriola, Drakes-Thomas,
  Zepa and Tutierov (FWD). Official club and league evidence recorded.
- 4 on loan away (Burrowes/Wigan, Mheuka/Celtic, Gunter/Boreham Wood,
  McCarthy/Kilmarnock). Do not duplicate them on parent playing rosters.
  Burrowes already in Wigan fallback; three borrowers missing corresponding
  source rows, so verify/materialize their external records before release.
- 2 stale registrations: Coppola permanently at Paris FC (already present);
  Richards permanently at Aris (external registration addition needed).
- 1 confirmed pre-debut alias: Daniel Armer = Dan Armer.
- 14 remain unverified, including corrected Dan Casey. Leave as source only.

## Primary candidate
The existing 4,095 P2C4 ratings and rows are unchanged. Append 16 new players
via the same independent v2 evidence model, not old club boosts. Piero Hincapié
83; Jonah Kusi-Asare 70; Bendito Mantato 58; other new values in
new-player-ratings.json. These are provisional estimates; low-evidence
prospects especially require scouting review.

4,111 rows, 4,042 eligible, 69 pending, Hugo López separately excluded.
All 142 clubs have at least 11 eligible players and 2 GK. Existing user
anchors Saka 89, Valverde 89, Anderson 87 unchanged. Championship and Segunda
counts unchanged. The 16 added profiles are *separate* from the 69 existing
holds. The P2C4 candidate, source records and previous checkpoint stay frozen.

## Secondary source decisions
Inventory all 9,182 raw source rows across CPU, boundary, promotion, UEFA and
domestic cup snapshots. 18 same-key DOB conflicts (including previously fixed
P2C4 identity issues), 57 position-only conflicts after new additions/holds.
No secondary provider fields overwrite canonical DOB, position or rating.
34 alternate spelling/full-name identity mappings explicitly reviewed
(same club and exact unique DOB with a name relationship, source corroboration
for less obvious cases); one is a held alias. No generic DOB-only join.

Of 320 previously unmatched unique covered-club keys: 16 now match appended
profiles, 34 map to preexisting aliases, 9 same-person parent/reserve
registration leads (leave parent/reserve registration separate), 6 confirmed
loan/transfer registration corrections, 1 user-confirmed pre-debut alias,
254 unresolved secondary-source-only keys (14 CPU + 240 UEFA/cup).
Among the 240 non-CPU keys, the frozen senior archives and checked-in final
match reports produce evidence leads for 31. They need identity, current club
or reserve registration, loan and rating review before being added; 209 no
positive proof yet. Genuinely missing senior players must not be permanently
excluded just because canonical roster currently lacks them.

## External namesake corrections
Five material collision records reviewed. The Shakhtar and Salzburg Lassina
Traoré players are distinct (2001 forward and 2007 defender); discard shared
ESPN ID for both until independently verified. Same-name wrongly inherited
DOBs found at Exeter (Jack Taylor), Stockport (Alfie Jones), Real Ávila
(Mamadou Sarr). All three had incorrect senior archive proof revoked; separate
positive proof for Exeter and Real Ávila, no verified senior proof for the
17-year-old Stockport academy player. Original outside raw roster remains
frozen; exact correction overlay and positive evidence records in P2D2.

Outside effective raw records: 5,888 at 194 club labels; 1,857 positive leads,
4,031 unresolved; 150 clubs still below 11 positive players or 2 GK. These
numbers are not confirmed pre-debut counts and not production-ready.
The four supplementary external borrower/destination missing entries
(Mheuka, Gunter, McCarthy, Richards) are not yet in this denominator.

## Testing and next stage
A pure primary-roster projection builds all 142 complete opening rosters
from admitted canonical rows only, refuses unknown external clubs and
leaves legacy input unchanged in mock tests. This is an **offline prototype**
not browser/runtime integration, and not a full old-save regression test.
The actual runtime must carry stable original keys through transfer, loan,
promotion, save/load and weekly refresh; independently sourced contract/role/
financial metadata must be incorporated without reintroducing stale sources.
The release blocker remains broad external coverage and genuinely missing
senior entries. Prioritize verified senior registration of the 31 covered-club
leads plus external goalkeepers and regulars; then integrate and regression
test per P2D1 plan. Never activate a blanket strict gate while evidence coverage
would remove 150 clubs' eligible squad depth. No publication.

## Reproduction
From workspace root:
```sh
node p2-work/p2d2/inventory-all-intakes.mjs
python p2-work/p2d2/build-cpu-additions-input.py
node p2-work/p2d2/build-cpu-additions.mjs
node p2-work/p2d2/reconcile-intakes.mjs
python p2-work/p2d2/prepare-remaining-covered-audit.py
python p2-work/debut-review/audit-senior-debuts.py p2-work/p2d2/remaining-covered/external-audit-input.json p2-work/evidence-cache p2-work/p2b2-cache p2-work/p2d2/remaining-covered/external-archive-debut-audit.json
node p2-work/p2d/supplement-external-goal-proofs.mjs p2-source p2-work/p2d2/remaining-covered
node p2-work/p2d2/review-external-collisions.mjs
node p2-work/p2d2/test-p2d2.mjs
```
