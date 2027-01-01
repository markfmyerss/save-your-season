# Phase C1: playable Liga Portugal and Eredivisie (Claude, 1 January 2027)

**Built on `codex/league-expansion`, not published.** The owner approved the [proposal](PHASE-C1-PROPOSAL.md), and the position fix for existing careers, on 1 January 2027. Publishing needs separate approval.

## New careers

- All 36 clubs can be managed: real results, released squads, approved budgets. New careers use squad version `p2-market-expansion-v4-pinned`, which adds three players the owner approved on 1 January 2027: Georgios Liavas (71 / 72) and Tamás Nikitscher (71 / 71) at Rio Ave, Aranha (64 / 70) at Moreirense. Older careers stay on their squad version.
- January window from 4 January to 1 February (Portugal) or 2 February (Netherlands). Summer closes 4 or 2 September.
- Ordinary loans to and from Portuguese and Dutch clubs. MLS loans stay blocked.
- Taça de Portugal and KNVB Cup in every new career, from the real last 16. The Portuguese quarter-finals and semi-finals follow the real draw. The winner takes one of the country's Europa League places.
- A club finishing 16th to 18th stays up, with a plain notice.
- Save version 10, world version 8. Portuguese academy players get Portuguese names; older careers keep the old naming.

## Existing careers

They keep their leagues, cups, clubs and save version. Two approved-fix effects reach them:

1. **Positions.** 1,339 of 1,448 Portuguese, Dutch and MLS outfield players now have an exact role: 1,216 from Transfermarkt by ID, 33 from a neighbouring Transfermarkt role, 90 from starting line-ups. The other 109 play as cover (96%) in their own line, not at 80% everywhere. On known players the line-up method gave the right or an equally natural role 91% of the time.
2. **Transfer limit.** Correct positions made ordinary moves from these leagues to the big five more common: 52 in the test summer, 32 before. The approved test allows 45, so all computer-club routes together now stop at 45 a summer and 12 in January. The limit is a game rule, not a real quota.

## Evidence

- `verify-pinned-careers.cjs`: 36 clubs open with a full team; damaged saves refused; real draws; cup winners in Europe (mid-table, lower-division, already qualified); sale, loan out, loan in and summer return; relegation notice; switch-off; full seasons at Benfica, Telstar and Arsenal (two each before the three players were added, one each after).
- With the position fix and transfer limit added to the comparison copy, careers on seven, nine and ten leagues gave saves identical to earlier main after a full season and summer, apart from the save time.
- `verify-pinned-browser.py` and the three older browser tests passed in Chrome. The new one covers 1280, 390 and 320 pixels, play to February, reload, import, and main refusing a version 10 save.
- Tests updated for approved changes: 178 known clubs, version 10, cache keys, cup opponents, ordinary loans, sourced roles. No limit was loosened.

## Known limits

- Managed Portuguese and Dutch tables are flatter than real ones: simulated champions average about 71 to 77 points, against 85 and 82 in reality. Managed Bundesliga and Premier League tables show the same pattern (75). Not tuned.
- Card and foul rates use the game's defaults; they are not fitted for these leagues.
- 810 of 935 wages are modelled. No contract end date is verified.
- Automatic January confirmation does not cover these clubs, so a new career can miss a real move until it is reviewed.
- Later seasons: windows repeat this year's dates; cups use a simplified 64-club draw.
- UEFA's 2027/28 regulations were not found. Country ranks come from secondary sources.
- Not tested: Safari, Firefox, a real phone, a run to 2039/40 at a managed Portuguese or Dutch club, the cup step running on GitHub.

## Owner decisions

- The three players above: approved 1 January 2027.
- Transfer limit: stays at 45 a summer. It started as a test check, not a number the owner chose.
- Rollback: use the switch-off. The owner believes there are no active saves, but browser saves cannot be counted, so the protection stays.
- Open: 109 players without an exact role. 86 started fewer than three matches. Most of the rest play outside their listed line, so fixing them changes the line and maybe the rating. List: `lineup-position-evidence.json`.

## Publishing plan

1. Merge main, run `refresh-background-leagues.mjs`, `refresh-mls.mjs` and `refresh-pinned-cups.mjs`, rerun the checks.
2. Put on main the changed runtime files, `scouting/expansion-positions.js`, `pinned-squad-additions.js`, `live-squad-rosters.mjs`, `pinned-cup-data.js`, `refresh-pinned-cups.mjs`, `refresh-background-leagues.yml`, `README.md`, `ROSTERS.md`, and the C1 tests and reports. Leave off the older January tools, as before.
3. Check Pages, run the refresh once, open an old career and a new one.

**Switch-off (tested):** set `pinnedCareersOpen` to `false` in `league-world.js`. New careers return to version 9 and the original 142 clubs; version 10 careers still open. Do not roll back the whole release: older code refuses version 10.
