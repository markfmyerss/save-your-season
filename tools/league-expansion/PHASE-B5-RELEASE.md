# Phase B5: release candidate for Liga Portugal and Eredivisie (Claude, 1 January 2027)

<<<<<<< HEAD
**Not published. Needs the owner's explicit approval.** MLS (B4) is not included and stays recruitment-only.
=======
**Published to main with the owner's approval on 1 January 2027.** MLS (B4) is not included and stays recruitment-only.
>>>>>>> origin/main

## What players get

New careers simulate Liga Portugal and the Eredivisie, show them in World, and give their clubs European places from the league table. Still 142 playable clubs. Existing careers keep their seven leagues. Late seasons run faster for everyone.

## Changes made in B5

1. **Club strength in the two new leagues.** In the first season, background clubs in the original leagues are rated by market value, which has a floor, and later by reviewed ratings. That narrowed the gaps, so Portuguese and Dutch champions fell to about 72 to 76 points from season two. The two new leagues now use reviewed ratings from day one with a strength exponent of 4.5 (2.7 elsewhere), and refitted goal rates. No club gets a bonus. **The original seven leagues are unchanged.**
2. **Faster transfer rounds** (`transfer-offers.js`, all careers). Academy players were compared with every earlier academy transfer. With 8,952 past transfers, three weeks of summer 2036 took 23s instead of 85s (Node VM), with an identical save.
3. **Hourly results refresh** for the two leagues: `.github/workflows/refresh-background-leagues.yml`, at minute 49. It starts only once it is on main. Same safeguards as the other league refreshes.
4. **Two older tests** (`verify-expansion-branding.cjs`, `verify-a5-january-career.cjs`) assumed an empty January list and failed on main too. They now allow only the reviewed moves.

## Results

| | Champion points | Fourth | Last | European score |
| --- | --- | --- | --- | --- |
| Portugal, 14 seasons of one career | 81 | 63 | 24 | 14.0 |
| Portugal, real | 85 | 63 | 23 | about 15 |
| Netherlands, 14 seasons of one career | 79 | 61 | 24 | 10.9 |
| Netherlands, real | 82 | 61 | 21 | about 12 |

Real tables: 2024/25 and 2025/26. Real European scores: 2022/23 to 2025/26, including qualifying, which the game leaves out.

- **Careers:** Arsenal to the end of 2039/40, Real Madrid six seasons, Wrexham five. Contract expiry was off because nobody managed the club; the Arsenal test squad got placeholder players from 2037. Arsenal resumed from its save after a restart, and the transfer speed fix applied from 2036.
- **Squads:** 19 to 39 players and at least two keepers at every background club at each season's end.
- **Save size:** 1.1 million characters after one season, 2.6 after five, 5.9 at the end of 2039/40. Limit: 96 MiB. Opening the last save took about 4s in Node VM.
- **Against live main `0bcd2ce`:** two existing careers give identical saves after a full season and summer. The original seven leagues and managed matches are identical in a new career's first season.
- **Chrome:** old and new careers, phone widths, play, reload, second tab, full storage, import, and live main refusing a version 8 save without changing it.
- 68 test scripts pass.

## Not tested

Safari, Firefox, a real phone, and the new refresh workflow running on GitHub (its script was run here). UEFA's 2027/28 regulations were not found.

## Known, not changed

- The market-value scale in the original leagues' first season also exists on live main. Champions there average about 81 points in the Premier League (real 85) and 76 in the Bundesliga (real 86). Changing that alters published calibration and needs its own decision.
- European places are approximated: no Portuguese or Dutch cup and no qualifying rounds.

## Publishing plan

1. Fetch main, merge any new commits, refresh `background-league-data.js`, rerun the checks.
2. Put only these files on main:
   - Runtime: `background-league-data.js`, `calendar.js`, `career-clubs.js`, `career-records.js`, `career.html`, `champions-league.js`, `continental-rules.js`, `european-performance.js`, `european-qualification.js`, `index.html`, `league-world.js`, `promotion-playoffs.js`, `promotion-world.js`, `season-save.js`, `transfer-offers.js`, `world-browser.js`, `world-season.js`
   - Refresh: `refresh-background-leagues.mjs`, `fixture-refresh.mjs`, `.github/workflows/refresh-background-leagues.yml`
   - Tests and docs: `verify-phase4-acceptance.cjs`, `README.md`, and the changed Phase B tests and reports in `tools/league-expansion/`
3. Check Pages, run the refresh once, open a new career and an old one.

**Switching off:** in `calendar.js`, give new careers `worldActiveLeagues` instead of `worldExpandedLeagues`. Tested: new careers return to seven leagues and version 7, and version 8 careers still open. **Do not roll back the whole release once players have version 8 careers.** The older code refuses them, though their saves stay intact.
