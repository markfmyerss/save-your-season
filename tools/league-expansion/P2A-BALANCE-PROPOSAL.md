# P2A — Competitive balance: findings, decisions and build

> **Built on the branch on 1 January 2027, not published.** The owner answered yes to all three decisions. Read "As built" first: the final values differ from the trial column.

**1 January 2027, Claude.** The measurement stage changed no game file; trial code ran in `/tmp`. Base: main `80256a9`.

## As built

- **Values** (`leagueBalanceVersions` in `world-season.js`, version 1). The shared setting is 1.8.

| League | Strength |
| --- | --- |
| Premier League | 2.8 |
| La Liga | 1.8 (unchanged) |
| Bundesliga | 2.6 |
| Serie A | 3.0 |
| Ligue 1 | 2.4 |
| Championship | 2.0 |
| Segunda | 2.2 |
| Liga Portugal | 3.4 |
| Eredivisie | 3.4 |

- **Background leagues:** Premier League exponent 3.6 and Serie A 3.4 (both 2.7 before), with goal bases lowered to hold goals. This starts with the second season. The opening background season is left alone: it uses market values, a wider scale, and was already close.
- **Goals:** `createMatchModel` works out one scale per season so the league's expected goals match the shared setting.
- **League matches only:** cups, Europe and promotion play-offs use the shared setting, in the match and its forecast.
- **Saves:** one optional number, `opening.balanceVersion`, also on each new background record. No save version change. A season without it plays as before. Every rollover and new career sets it. An unknown number is refused. To retune, add version 2; never edit version 1.
- **Tests:** `verify-league-balance.cjs` is new. Comparisons with older game versions switch the new opening version off, so they still require identical saves. `measure-league-balance.cjs` repeats the career measurement.

### Results on the final values

Later season of full careers, champion / fourth / last / spread. Small samples; single seasons vary by 10 points or more.

| League | Real | Built | Careers |
| --- | --- | --- | --- |
| Premier League | 88 / 69 / 19 / 18.0 | 83 / 68 / 18 / 16.6 | 5 |
| Bundesliga | 82 / 61 / 23 / 17.4 | 72 / 64 / 22 / 16.7 | 2 |
| Serie A | 88 / 70 / 20 / 18.1 | 85 / 71 / 28 / 16.4 | 2 |
| Ligue 1 | 81 / 63 / 21 / 16.8 | 84 / 59 / 28 / 16.8 | 2 |
| Championship | 97 / 80 / 33 / 12.4 | 105 / 79 / 44 / 12.3 | 1 |
| Segunda | 78 / 72 / 32 / 11.6 | 93 / 66 / 32 / 12.2 | 1 |
| Liga Portugal | 88 / 66 / 23 / 21.1 | 87 / 56 / 28 / 19.8 | 2 |
| Eredivisie | 84 / 64 / 21 / 19.3 | 82 / 67 / 19 / 19.6 | 2 |
| Background Premier League (3.6) | 88 / 69 / 19 / 18.0 | 86 / 70 / 18 / 17.4 | 14 |
| Background Serie A (3.4) | 88 / 70 / 20 / 18.1 | 84 / 74 / 22 / 19.3 | 15 |

The background rows repeat much of the same random draw, so they are worth less than their counts suggest.

**What does not meet the bands:**

- **Premier League champions** averaged 5.6 points low against a band of 5. A stronger value (3.4) fixed that average (88) but left newly promoted clubs on 4, 10 and 11 points. At 2.8 the lowest of five was 12. Bottom clubs were judged the worse fault.
- **Bundesliga champions** finished on 71 and 72 in two careers. The model built from later squads gives about 80, so this looks like chance, but two careers cannot prove it.
- **Championship and Segunda** champions can run high when a strong relegated club is in the league. One Championship career reached 104 points at the old 1.8 too. Both values were lowered for this reason.
- **Opening squads with no real results** (round-robins, 30 seasons) stay flatter than real life in the Premier League. Players do not meet this case, because the first season opens on real results.
- The 30-seed check ran on the first set of values. The four leagues changed afterwards (Premier League, Championship, Segunda, Portugal) were rechecked with full careers only.

**Separate finding, not changed:** newly promoted Premier League clubs are rated about 20% below the league average in attack and do not strengthen enough in summer. That belongs with P2D (computer recruitment), not this setting.

## Method

- **Real life:** final tables from ESPN standings, five seasons, 2021/22 to 2025/26, points recalculated from wins and draws (so without deductions). Ligue 1 2025/26 is one game short for some clubs.
- **Detailed engine** (the league you manage): 20 full round-robins per league with the game's own match code, opening squads, injuries reset before each match.
- **Full careers:** the game's own clock with real opening results, fatigue, injuries, cups, computer transfers and a rollover, two seasons each, strong, middle and small clubs. The same clubs and seeds were run with the trial.
- **Background engine:** 400 to 1,500 seasons per league from its own formula.
- **Discarded:** a first batch where injuries piled up because the test clock did not move (4.3 goals a game). It was a test fault, not a game fault.
- **Spread** is the standard deviation of points, scaled to 38 games.

## Results

Champion / fourth / last / spread.

| League | Real | Detailed engine now | Trial value | Detailed engine, trial |
| --- | --- | --- | --- | --- |
| Premier League | 88 / 69 / 19 / 18.0 | 75 / 63 / 30 / 11.6 | 4.6 | 87 / 66 / 29 / 14.9 |
| La Liga | 90 / 71 / 24 / 16.7 | 95 / 68 / 29 / 16.9 | 1.8 (same) | no change |
| Bundesliga | 82 / 61 / 23 / 17.4 | 73 / 58 / 26 / 14.1 | 2.4 | 75 / 62 / 24 / 16.4 |
| Serie A | 88 / 70 / 20 / 18.1 | 82 / 69 / 29 / 15.3 | 3.0 | 84 / 74 / 25 / 18.0 |
| Ligue 1 | 81 / 63 / 21 / 16.8 | 76 / 58 / 25 / 15.2 | 2.2 | 82 / 59 / 23 / 16.3 |
| Championship | 97 / 80 / 33 / 12.4 | 93 / 78 / 40 / 11.0 | 2.4 | 98 / 81 / 38 / 12.2 |
| Segunda | 78 / 72 / 32 / 11.6 | 79 / 70 / 35 / 10.3 | 2.6 | 81 / 72 / 33 / 11.2 |
| Liga Portugal | 88 / 66 / 23 / 21.1 | 78 / 60 / 26 / 15.6 | 4.2 | 87 / 62 / 23 / 20.1 |
| Eredivisie | 84 / 64 / 21 / 19.3 | 73 / 61 / 23 / 15.3 | 4.0 | 83 / 67 / 21 / 19.4 |

Trial rows are ten seasons each. The Bundesliga needs a little more; 2.8 was used in the full careers.

**Full careers, average gap to real life** (champion, fourth, last, spread; eight matched careers):

| | Now | Trial |
| --- | --- | --- |
| First season (half real results) | -5.5, -2.4, +2.6, -2.8 | -1.9, -2.1, +1.4, -1.4 |
| Second season | -10.9, -4.6, +5.6, -4.5 | +2.4, +2.8, -1.6, +1.2 |

Second-season champions ranged from 66 to 84 points now, and from 79 to 99 in the trial.

**The Premier League trial value (4.6) is too strong by the second season.** Its two trial careers finished 90 / 75 / 7 / 22 and 99 / 75 / 12 / 22 against a real 88 / 69 / 19 / 18. The same careers now give 81 / 67 / 25 / 16 and 84 / 65 / 21 / 13. Opening squads alone suggested 4.6, but squads drift apart after a summer. The final value should sit between 1.8 and 4.6 and has not been found yet. Two careers are a small sample.

**Goals** per match moved from 3.17 to 3.18 in first seasons and from 3.27 to 3.35 (+2.4%) in second seasons. Single careers moved by up to 0.3. They follow each league's real scoring this season.

## Cause

`matchQualityPower` (1.8) turns squad quality into goals with the same strength in every league. Squads in the Premier League, Portugal and the Netherlands are rated closer together than their results suggest, so the setting is too weak there. La Liga, where two squads stand far above the rest, is right or slightly steep. Raising one shared value would push La Liga champions past 98 points.

Removing the adjustment for real opening results makes tables flatter still, so it is not the cause. Home advantage was not isolated.

**Background engine:** seven leagues are within about 5 points of real champions. The Premier League (79 against 88) and Serie A (81 against 88) are too flat. Exponents of 4.2 and 3.6 would give about 87 and 85. The background engine already uses its own value for Portugal and the Netherlands, so this follows an approved pattern.

## Proposal

1. **One strength value per league** in the detailed engine, with the trial column as a starting point, except the Premier League, which must be lower. Final values are fitted on first and second seasons together, with more seeds.
2. **Hold total goals steady** with a scale worked out once a season.
3. **League matches only.** The trial applied it to cups and Europe too. Those should keep 1.8, or Portuguese and Dutch clubs would do worse against richer ones.
4. **Background engine:** change the Premier League and Serie A only, with goals held.
5. **No change** to ratings, potential, budgets, transfers, home advantage or any club bonus.
6. **Saves:** store the value with the season (one optional number). Seasons under way and finished games keep 1.8.

**Acceptance bands**, on 30 seeds per league plus full careers over several seasons: champion within 5 points of the five-year average, fourth within 6, last within 8 (Premier League 11), spread within 2.5 (Premier League 3.5), goals within 3% of now, and no bottom club under 10 points in more than 1 season in 20. Kick-off forecasts must use the same value.

**What the player would notice:** strong clubs win more often and weak clubs struggle more. Winning the league with a small club gets harder, as in real life.

## Owner decisions

**Answered 1 January 2027: yes to all three.**

1. **Build items 1 to 6 on the branch?** Recommended: yes.
2. **Existing careers:** from their next season. Recommended: yes. The alternative is new careers only.
3. **Background Premier League and Serie A** as well? Recommended: yes, so a league behaves the same whether you manage in it or not.

## Limits

One test squad per league for the round-robins. Full careers covered four leagues so far in matched pairs. Later seasons beyond the second are P4. Ratings come from one opening catalogue, so the values need checking again if ratings change a lot.
