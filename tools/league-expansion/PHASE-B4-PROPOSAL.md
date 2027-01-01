# Phase B4 proposal: MLS as a background league

Status: **approved by the owner on 1 January 2027; result in [PHASE-B4-MLS.md](PHASE-B4-MLS.md).** Researched 1 January 2027.

## What is official

| Stage | Format | Source |
|---|---|---|
| Sprint Season, 19 Feb to 8 May 2027 | East and West, 15 clubs each. 14 matches: each conference opponent once, 7 home and 7 away | [MLS schedule](https://www.mlssoccer.com/news/major-league-soccer-announces-2027-sprint-season-schedule) |
| Sprint playoffs, May 2027 | Top eight per conference, single matches, higher Supporters' Shield finisher hosts. MLS Cup on Memorial Day weekend (29 to 31 May) | [MLS FAQ](https://www.mlssoccer.com/2027mlssprintseason/faq) |
| 2027/28 regular season, mid-July to April | Conferences end. One 30-club table and five divisions of six. 34 matches: division rivals twice, the other 24 clubs once. Last five matchdays are divisional. Break from mid-December, no January matches, resumes in February | [FC Cincinnati](https://www.fccincinnati.com/schedule/mls/2027-regular-season-competition-format), [ESPN](https://www.espn.com/soccer/story/_/id/50677120/mls-new-format-lineup-five-divisions-2027-28-season), MLS FAQ |
| 2027/28 playoffs, May 2028 | Five division winners plus the next 11 clubs, seeded by the single table. First two rounds over two legs on aggregate, no away goals. Semi-finals and MLS Cup are single matches at the higher seed | Same |

Division winners are decided on the ten divisional matches only. A division winner outside the top 16 still qualifies and displaces the lowest other club.

Divisions:

- **Northeast:** Montréal, New England, New York City, Philadelphia, Red Bull New York, Toronto
- **Southeast:** Atlanta, Charlotte, D.C. United, Inter Miami, Nashville, Orlando
- **Central:** Chicago, Cincinnati, Columbus, Kansas City, Minnesota, St. Louis
- **Northwest:** Colorado, Portland, Salt Lake, Seattle, San Jose, Vancouver
- **Southwest:** Austin, Dallas, Houston, LAFC, LA Galaxy, San Diego

## Real schedule check (ESPN)

All 210 Sprint matches are published. Every club has 7 home and 7 away, each conference pair meets once, and there are no matches between conferences. Two kick-off times are unconfirmed. ESPN's dates are UTC, so the game must use US Eastern dates; otherwise the last day shows as 9 May instead of 8 May. ESPN lists no playoff fixtures yet.

## Proposed timeline

1. **January to 18 February 2027:** World shows MLS as "Sprint Season starts 19 February", with both conference tables at zero. The finished 2026 season is not replayed.
2. **19 February to 8 May:** the real 210 fixtures, real results where already played, simulated scores otherwise. East and West tables with the top eight marked.
3. **May:** conference brackets, then MLS Cup by 31 May. The game's 2026/27 season ends on 5 June with the Champions League final, so MLS finishes inside it and does not move the season end or the summer window.
4. **Career season 2027/28 onward:** the single table, a divisions view and the 16-club playoff. Labelled "2027/28", separately from the "2027 Sprint" record.
5. **Later seasons:** the same format with generated fixtures. Hosts of the single meetings swap each year.

MLS starts in mid-July, before the game's next season opens in August. Those early matches are settled when the new season opens. There are no extra summer days, aging, academy intakes or budget resets.

A first feasibility model proved a generated season works: 34 rounds, 510 matches, 17 home and 17 away each, division rivals twice, all others once, and hosts swapping yearly. It is a feasibility check only. It still gives some clubs six home or away matches in a row, which must be improved before use.

## Not published yet, and what the game would do

| Unknown | Proposed rule, labelled as an assumption |
|---|---|
| Tied playoff matches and series. Extra time or straight to penalties is undecided for 2027/28; the official Sprint FAQ does not say | Extra time, then penalties |
| Who hosts the second leg in 2027/28 | The higher seed |
| 2027 table tie-breakers | The [2026 order](https://www.mlssoccer.com/news/tiebreakers-for-2026-mls-regular-season-standings): wins, goal difference, goals scored, then away and home goals. Cards are not simulated, so that step is skipped. A fixed draw comes last |
| Sprint bracket pairings | 1 v 8, 4 v 5, 2 v 7, 3 v 6 in each conference |
| 2027/28 fixture list, and exact playoff dates | Generated dates inside the official months |

An official rule or date published before release replaces the assumption.

## Scope

- Background only: nobody can manage an MLS club.
- No relegation, promotion or new clubs. The 30 clubs stay fixed.
- No Concacaf Champions Cup, Leagues Cup, US Open Cup or Canadian Championship. World says so instead of showing invented qualifiers.
- MLS never enters UEFA places or rankings.
- Transfer rules, roster gates and withheld salary-cap values stay as they are. I found no MLS confirmation of the 2027 windows, and two secondary sources disagree (26 January to 26 March, and 29 January to 25 March), so no window is added.
- Scores are fitted to recent MLS regular seasons: 2024 1.74 home and 1.41 away goals, 2025 1.64 and 1.36, 2026 1.84 and 1.41, with 24 to 26% draws. The 2024 sample holds the 493 matches ESPN returned. The 2026 best, 16th and last clubs had 77, 46 and 26 points.

## Saves

- New careers started after release would track ten leagues and need **save version 9** (world version 7), because conferences, playoffs and an uneven schedule do not fit the present league record.
- Existing careers are unchanged for good: seven-league careers keep seven and nine-league careers keep nine.
- As with the last release, rolling back fully would lock version 9 careers until the code returned, so a tested switch-off is part of the work.

## How it would be built

A separate MLS competition record and calendar. The European ledger and the guard in `createLeagueDefinition` stay untouched. Tests cover the real fixtures, every tie-break, both brackets, save and reload in each phase, rollover without doubled aging or intakes, loans across the change, no UEFA leakage, and identical results for seven- and nine-league careers.

Publishing to main, including adding MLS to the hourly refresh, needs a separate approval after the build is tested.

## Decision for the owner

Approve the timeline, the labelled assumptions, the scope and save version 9 for new careers, or say what to change.
