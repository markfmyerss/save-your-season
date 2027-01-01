# Phase B2: Liga Portugal and Eredivisie in the background (Claude, 2026-12-31)

On `codex/league-expansion` only. Not published.

## What changed

- **New careers** simulate nine leagues, score-only for the two new ones, and show them in World: tables, fixtures, results, past seasons, club links and news. Still 142 playable clubs; neither league can be chosen or managed.
- **Existing careers** keep seven leagues and save version 7.

## Save format (owner approved version 8, 2026-12-31)

| | Existing careers | New careers |
| --- | --- | --- |
| Save version | 7 | 8 |
| World version | 5 | 6, with `world.leagues` listing all nine leagues |

- `worldPinnedLeagues` in `league-world.js` reads the list. Only the exact known list is valid. Missing, shortened, extended or mismatched lists are refused.
- `worldActiveLeagues` still means the original seven, so the January sync, score checker, UEFA rules and older tests are unaffected. The registry still marks both leagues recruitment-only; only a save that pins them simulates them.
- Live main refuses version 8 and leaves the stored save untouched. Once new careers exist, rolling back production would lock them until the new code returns. Plan releases with that in mind.

## Rules

- Same 18 clubs every season. Official tie-breaks as in the B0 audit. Lots and disciplinary points are not tracked, so an exact tie in the top 12 uses the game's existing labelled decider.
- Future seasons: 34 rounds with one winter weekend off in Portugal and two in the Netherlands. This is a model, not an official calendar.
- European places are unchanged: Portuguese and Dutch clubs are still fixed entrants until B3. No cups.
- Their fixtures make way for UEFA matches, as in the other background leagues.

## Evidence

- Two existing careers from live main (Arsenal with transfers on, Real Valladolid) played through a full season and summer: saves identical to live main apart from the save time.
- Same seed, new career: every result and date in the original seven leagues, including managed matches, is identical with and without the added leagues.
- Six seasons to July 2032 with transfers off; two with transfers on: 20 to 35 players and at least two keepers at all 36 clubs, and no player at two clubs. Contract expiry was off for the unattended club, which otherwise runs out of players in 2028 on live main too.
- Real Chrome: existing save opens byte-identical; tables at 1280, 390 and 320 pixels without sideways scrolling; play to 20 January; reload; live main's refusal; backup import.
- Cost against live main, two seasons with transfers on: save 1,513,178 characters against 1,497,389 (about 1%); second season 124s against 122s (Node VM).

## Known limits

- League winners finish on fewer points in later seasons: 67 to 78 from the third season, against 85 and 81.5 in the real seasons. Review in B5 against the other leagues before tuning anything.
- No scheduled refresh yet for `background-league-data.js`. Without one, new careers would start from ageing results, so it must ship with the release. Needs owner approval.
- Not tested: Safari, Firefox, a real phone, a full run to 2039/40.

Tests: `verify-background-leagues.cjs [main checkout] [--seasons=N] [--realistic]` and `verify-background-leagues-browser.py MAIN SITE`. Both run on every branch push.
