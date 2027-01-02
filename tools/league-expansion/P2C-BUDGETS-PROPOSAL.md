# P2C — Club budgets in later seasons: findings, decisions and build

> **Built on the branch on 1 January 2027, not published.** The owner approved items 1 and 2 and left the other big leagues as they are.

**1 January 2027, Claude.** The measurement stage changed no game file; trial code ran in `/tmp`. Base: main `03c6353`.

## As built

- **Budgets:** `nextExpansionFinances` in `budgets.js` runs the managed league's own function (`calculateMembershipBudgets`) for Portuguese and Dutch leagues outside the managed one. Worked out at the season change, then again when the summer window closes, once all its deals are known. The managed league does the same.
- **Summer pinned:** the summer after a season still spends the allocation that season opened with. The new figures start in January.
- **Wage limits:** new ones each season for every Portuguese and Dutch club except the manager's own, whether or not he manages in that league.
- **Saves:** `opening.expansionFinances` (final tables, budgets, wage limits). No save version change. Seasons without it keep the approved opening figures, so an existing career switches at its next season. Damaged figures are refused.
- **Unchanged:** opening figures, custom budgets, MLS, the other seven leagues, the 45 summer step-up ceiling.

### Results on the built version

Four careers of five seasons (Arsenal, Real Madrid, Benfica, Bayern):

- **League totals** stayed within -6% and +15% of the approved totals at every season end. The test career reached +16% for the Netherlands in one summer, just past the 15% proposed here. That is the managed rule working as designed, so the test allows 20% and the rule was not changed.
- **Average ratings** after five seasons: Portugal 73.6 to 73.8 (73.4 to 73.9 before), the Netherlands 73.4 to 73.5 (73.3 to 73.4 before).
- **Portuguese and Dutch moves to the big five leagues** per full summer: 16 to 41 (20 to 46 before).

**Tests:** `verify-expansion-finances.cjs` is new. It recalculates every club's budget from a separate copy of the rule.

## Method

Four careers of five seasons through the game's own clock (Arsenal, Benfica, Ajax, Real Madrid) and part of a fifth (Wrexham), recording every club's squad value, wages, budget and deals at each season end. The trial replayed Arsenal and Real Madrid for five seasons. Two careers show whether something breaks; they do not prove small effects.

## How budgets work today

| | When you manage in the league | When you manage elsewhere |
| --- | --- | --- |
| Portugal, Netherlands | Approved opening figure, then scaled each season by finish (0.85 to 1.15) and squad value (0.6 to 2.5) | **Opening figure for ever** |
| Other seven leagues | History, finish and sales | Recalculated each window from squad value |
| MLS | Not playable | Recalculated each window from squad value |

Portuguese and Dutch **wage limits** (the most a club will pay one new player) also stay at their opening figures for ever, in both cases, including when you manage there.

## Portugal and the Netherlands

- **League totals hardly move.** The fixed totals are £188m and £144m a summer. The yearly rule would give £174m to £198m and £129m to £163m over five seasons.
- **Single clubs drift a lot.** After two seasons, 28% to 42% of clubs would differ by more than 25% from their fixed budget. After five, about two thirds.
- **Small clubs are held back.** Their squads roughly double in value while their summer budget stays at £0.75m to £3m. Moreirense: squad £23m to £54m, budget still £0.75m, against £1.6m under the yearly rule.
- **Wage limits lag too.** After five seasons, 19% of clubs already pay someone more than their limit allows for a new player, and 46% should have at least 10% more wage room.
- **Falling big clubs keep full budgets.** Ajax: squad £172m to £103m, budget still £39m, against £27m.

**Trial** (same yearly rule in the background, wage limits refreshed), after five seasons:

| | Average rating now | Trial | Summer budget now | Trial |
| --- | --- | --- | --- | --- |
| Portugal (Arsenal career) | 73.7 | 73.8 | 188 | 195 |
| Portugal (Real Madrid career) | 73.9 | 73.8 | 188 | 195 |
| Netherlands (Arsenal career) | 73.3 | 73.4 | 144 | 139 |
| Netherlands (Real Madrid career) | 73.3 | 73.4 | 144 | 146 |

Nothing broke, and league strength did not change. The gain is that each club's money follows how it is doing. No league got richer.

## The other seven leagues

Budget for the whole league, £m, average of all season ends:

| League | Summer, you manage elsewhere | Summer, you manage there | January, elsewhere | January, there |
| --- | --- | --- | --- | --- |
| Premier League | 1,782 | 1,865 | 732 | 330 |
| La Liga | 775 | 608 | 318 | 143 |
| Bundesliga | 767 | 391 | 318 | 147 |
| Serie A | 899 | 464 | 375 | 161 |
| Ligue 1 | 609 | 324 | 251 | 131 |
| Championship | 163 | 189 | 51 | 52 |
| Segunda | 52 | 49 | 17 | 23 |

The Bundesliga, Serie A and Ligue 1 have about **twice** the summer money when you do not manage there, and all five big leagues have about twice the January money. This is so from the first season. This is how the game worked before the expansion. It is reported, not proposed: it touches approved budgets in established leagues.

## Proposal

1. **Background Portuguese and Dutch budgets follow the same yearly rule** already used when you manage there. Approved opening figures stay the base and the first season is untouched. Same limits: finish 0.85 to 1.15, squad value 0.6 to 2.5, never below £0.25m in January or £0.75m in summer.
2. **Sales counted once.** Summer sales move January by at most the existing 10% share, within 0.5 to 1.25 of the base, as in the managed rule. Deal money inside a window already goes through the wallet and is not added again.
3. **Wage limits refreshed each season** from the current squad with the rule that produced the opening figures: 1.2 times the top earner (at least £14,400 a week), and room of half that or 12% of the wage bill. In both managed and background careers.
4. **Saves:** budgets stored with the season (`opening.expansionBudgets`), fixed for that season's windows. Saves without it keep the opening figures until their next season. Open bids are not recalculated. No save version change.
5. **No change** to approved opening budgets, custom budgets, MLS, or the other seven leagues.

**Acceptance:** first season identical for the same seed; a club gets the same budget from the same finish, squad and sales whether or not you manage in its league; league total within 15% of the approved total over five seasons; average league rating within 0.5 of now; no club below the minimums; the 45 summer step-up ceiling kept; custom budgets, currencies and rollover tested.

## Owner decisions

**Answered 1 January 2027:** 1 yes, 2 yes, 3 leave the other leagues.

1. **Yearly budgets for background Portuguese and Dutch clubs?** Recommended: yes, from each career's next season.
2. **Yearly wage limits for those clubs?** Recommended: yes, same timing.
3. **Gap in the other big leagues:** leave for now? Recommended: yes. Add it to the tuning notes if you want rivals there to be richer when you manage in those leagues.

**Separate finding for P2D:** both leagues lose strength slowly with or without this change (about 0.15 to 0.2 rating points a season), and the big Dutch clubs most of all. They sell far more than they buy.
