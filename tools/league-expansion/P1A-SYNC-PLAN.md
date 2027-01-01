# P1A — January sync for Portuguese and Dutch clubs: dry run and plan

**1 January 2027, Claude. Investigation only.** Nothing is switched on. No runtime, ledger, workflow or schedule change. Base: main `d34cd6c`, branch `58d86fe`. Dry-run copies, captured squads and scripts stayed in `/tmp` and are not committed.

## Where things stand

- Production reads 142 of 208 clubs. Runs 53086093453 (manual) and 53102958920 (the only scheduled run so far on 1 January) passed. The five confirmed moves were all reviewed by the owner. No move has yet been confirmed automatically, in any league.
- Scheduled runs are fewer than the planned four a day: two on 31 December, one on 1 January by 18:02 UTC.
- The transfer archive was last updated on 5 September 2026, so API-Football is the only practical source of dates and types. Its key works only in the scheduled main workflow. Its real replies for these clubs are therefore untested.

## Findings

1. **An owner-approved move can stop the whole sync.** `refresh-live-squads.mjs` checks events against the older player list. It holds 236 of the 938 Portuguese and Dutch players in the live game. Adding an approved move for any of the other 702 to `live-squad-reviewed.json` made the script exit 1 (`Unverified identity or stale origin`), for every league, until the entry is removed. Not triggered today. **Until fixed, do not add such a move.** The game itself loads these moves correctly.
2. **MLS uses up the extra lookups.** Each scheduled run has two lookups for the new leagues. Today both go to Columbus and New England, whose moves are always held. In rehearsal a PSV to Benfica move was never checked.
3. **Two namesakes look like transfers.** ESPN lists the Lorient Mohamed Bamba (born 2001-12-10) and the Lecce Mohamed Kaba (born 2001-10-27) at Gil Vicente as well. Public profiles give Gil Vicente's own players different birth dates: Bamba 2004-10-08, Kaba 2002-09-07. `A2D-RECONCILIATION.md` reached the same conclusion. If the Lorient player left and the source showed a matching route, the tools would accept it.
4. **The sync does not detect these players moving**, in either direction, from squad changes. Only the stale archive route could.
5. **New arrivals from untracked clubs** are noticed only against a saved earlier scan. The workflow does not keep one between runs.

## Real scan, 1 January 2027

208 of 208 squads read, 34 items, no API-Football requests: 31 involve MLS. The other three are Bamba and Kaba (namesakes, above) and Anisse Saidi (Benfica B loan already recorded in the release). **No real Portuguese or Dutch January move found.**

## Rehearsal: real captured squads, invented moves

| Case | Result |
| --- | --- |
| Arsenal to Ajax; Ajax to Everton (permanent) | Confirmable |
| PSV to Benfica (free) | Not checked today; confirmable with the prototype |
| Loan; return of an opening loan | Held for the owner |
| Old club still lists him; no birth date; no source row; conflicting type; future date | Held |
| Move to MLS | Held |
| Departure to an untracked club | Held; destination shown with the prototype |
| Unknown arrival, with a saved earlier scan | Reported |
| Same move, three more runs | One event, no repeat alert |
| Gil Vicente squad unavailable | No false move; run completed |

**Careers, with the prototype and three invented moves:** new careers at Arsenal, Everton, Birmingham, Ajax, PSV and Benfica opened with each player registered once, the same after save and reload. A career opened on 3 January did not get moves dated 6 January. A career saved earlier kept its own five events. All four released expansion profiles accepted the list. Node VM only, no browser.

**Checks:** all 11 January verifiers passed on the branch. On the prototype the ten January and live-squad verifiers passed; `verify-live-sync.mjs` was not rerun because nothing it covers changed. The full `run-checks.sh` was not run.

## Proposed change (not applied)

1. Check events against the released player list (`live-squad-rosters.mjs`, `refresh-live-squads.mjs`). The prototype turned a loud failure on an invalid owner entry into a hold; the real change must keep it loud. Add a regression test for finding 1.
2. Put Portuguese and Dutch lookups before MLS ones (`january-transfer-evidence.mjs`). MLS lookups stay, last in the queue.
3. Record Bamba and Kaba to Gil Vicente as rejected, and make the new-league tools read `live-squad-review-decisions.json`. Mark Saidi as known.
4. Run the Portuguese and Dutch scan inside the existing workflow after the original leagues, with the same request limits and no new schedule. Write its held items as the existing `LIVE_SQUAD_REVIEW` lines. Keep MLS items in the run's report only, without alerts.
5. Keep the last good scan between runs so new arrivals are noticed once.
6. Publish to the existing `live-squad-data.js`. The separate expansion ledger is tied to one game version, so it would need a game release; this does not.

## Owner decisions

1. **How moves are confirmed.** Recommended: start in watch mode. Everything found goes to the owner, and nothing is added without his approval. After several real moves have matched, consider automatic confirmation of permanent and free transfers. Loans and returns stay with the owner.
2. **Rejecting the two namesakes** (Bamba, Kaba at Gil Vicente).
3. **Building items 1 to 6 on this branch.** Publishing to main is a separate approval afterwards.

## Limits

- Real API-Football replies for these 36 clubs can only be seen after release, in the main workflow.
- Receiving-club window dates are P1B and are not checked here.
- Players who leave for untracked clubs stay in new careers until the owner approves their departure.
