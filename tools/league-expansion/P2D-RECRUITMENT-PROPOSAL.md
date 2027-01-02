# P2D — Computer recruitment across all leagues: findings and proposal

**1 January 2027, Claude. Measurement only.** No game file changed. Trial code ran in `/tmp`. Base: main `f5de892`.

## Method

- **Live version:** four careers of four seasons (Arsenal, Bayern, Ajax, Real Madrid) through the game's own clock. Every squad and every completed deal was recorded at the opening, each season end, 1 July and the end of each summer window.
- **Real life:** ESPN league tables, 2011/12 to 2025/26 (45 promoted clubs per league), and press figures for summer 2026 spending.
- **Trial:** the same starting seeds in a copy of the game.
- **Discarded:** two trial careers that were recorded twice by an overlapping run. One early trial stopped on a name clash.
- "Best eleven" means the average rating of a club's eleven best players.

## What works already

- **The 45 summer step-up ceiling holds:** 44 or 45 in every full summer.
- **MLS imports** are mostly from Portugal, the Netherlands, the Championship and Segunda, average age about 26, rarely from the top five leagues.
- **No club lost its last goalkeeper.** Squads under 20 players are rare.
- Big-five leagues keep their strength for four seasons.

## 1. Promoted clubs hardly strengthen

| | Live game | Real life |
| --- | --- | --- |
| Premier League: relegated at once | 24 of 36 (67%) | 21 of 45 (47%) |
| La Liga: relegated at once | 27 of 36 (75%) | 13 of 45 (29%) |
| Summer spending, promoted to the Premier League | £12m on average | £126m to £190m each in 2026 ([City AM](https://www.cityam.com/?p=2454424), [SI](https://www.si.com/soccer/premier-league-transfers-total-money-spent-2026-summer-window)) |

A promoted club's best eleven is about 4.5 rating points below the middle Premier League club on 1 July, and **still 4.5 below** when the window shuts.

Three things block them, in this order:

1. **Full squads.** Second-tier squads hold about 30 players, and a computer club cannot buy at 31.
2. **Wage limits** based on their own second-tier wages: £30,000 to £45,000 a week, against £120,000 to £150,000 at the smaller Premier League clubs.
3. **Small budgets:** £8m to £25m (Premier League), £1m to £11m (La Liga).

## 2. Portugal and the Netherlands slowly weaken

- Best eleven after four seasons: Portugal 75.1 to 74.3, the Netherlands 74.9 to 74.0. Over the same time Ligue 1 gains 0.8.
- **Why:** each club loses 3 to 3.6 of its best 14 players a year and replaces only 2 to 2.6 of them.
- **Money is not the cause.** They sell for about £265m and £219m a summer and spend £197m and £122m. Ordinary transfer rounds only look at a random part of the market, so sale money often stays unspent.

## 3. Every league gets older

| All tracked clubs | Opening | After four seasons |
| --- | --- | --- |
| Players aged 21 to 24 | 1,840 | 722 |
| Players aged 30 or more | 989 | 1,485 |
| Under-24s rated 75 or more | 465 | 140 |
| All players | 5,686 | 4,798 |

Computer clubs only bring through a youngster when someone retires or a position is short. League strength holds for now because today's young players are still improving. It will not hold for a career to 2039/40.

A trial with up to three academy players a club each year stopped the shrinking but overshot: top prospects (under 23, potential 82 or more) went from 235 to 580. This needs its own tuning over a full career, which is what P4B is for.

## Trial of fixes 1 and 2

| | Live game | Trial | Real life or opening |
| --- | --- | --- | --- |
| Promoted to the Premier League: gap to the middle club, 1 July to window end | 4.5 to 4.5 | 4.3 to 2.9 | |
| Promoted to the Premier League: summer spending | £12m | £100m | £126m to £190m |
| Promoted to the Premier League: relegated at once | 67% (24 of 36) | 61% (33 of 54) | 47% |
| Promoted to La Liga: relegated at once | 75% (27 of 36) | 44% (24 of 54) | 29% |
| Portugal, best eleven after four seasons | 74.3 | 74.8 | 75.1 at the opening |
| Netherlands, best eleven after four seasons | 74.0 | 74.8 | 74.9 at the opening |
| Summer step-ups to the big five leagues | 44 to 45 | 44 to 45 | limit 45 |

- Premier League, Bundesliga, Serie A and Ligue 1 ended within about 0.4 of the live version.
- Promotion rows combine two careers with these fixes alone and four that also had larger academies. Two of those four reuse the same starting seeds, so the 54 clubs are not fully independent. The Portuguese and Dutch rows use only the two careers with these fixes alone.
- **Relegation from the Premier League improves only a little.** The gap shrinks by about a third, but 61% still go down. The build should try a larger budget share (up to 100% of the middle club) and keep the lowest one that reaches 60% or less.
- **Speed:** July and August took 88 seconds to simulate instead of 58 in the test setup, about 50% longer. The build must bring that down.

## Proposal

1. **Promoted clubs' first summer** (Premier League and La Liga, computer clubs only):
   - budget of at least 75% of the middle established club in their new league (to be tuned between 75% and 100%);
   - wage limit at least that of the lower-quarter club;
   - room for up to 36 players until the window shuts, then the normal limits;
   - one targeted search of the market each time the transfer market runs, up to seven signings. No signing is forced: price, wages, player consent, seller cover and rivalry rules all still apply.
2. **Portuguese and Dutch clubs reinvest.** A club that has sold more players than it has bought this summer gets the same targeted search, with its existing money. Up to six clubs each time the market runs.
3. **Kept as they are:** the 45 and 12 step-up ceilings, MLS rules, January business, loans, the manager's own club and offers to him.
4. **Existing careers:** from their next summer. Completed deals, open bids and wallets already set are not changed. Saved with the season; no save version change.
5. **Not in this step:** the ageing problem. Recommended as the first part of P4B, before the other P4 work.

**Acceptance** (at least six careers of four seasons): promoted clubs relegated at once 40% to 60% in the Premier League and 25% to 50% in La Liga; their best eleven gains at least 1 point in the first summer; Portugal and the Netherlands within 0.5 of their opening strength after four seasons; big-five leagues within 0.4 of the live version; 45 ceiling kept; no club without a goalkeeper; no budget overspent; time to simulate a summer no more than 25% longer; first season identical for the same seed.

## Owner decisions

1. **Stronger first summer for promoted clubs?** Recommended: yes.
2. **Portuguese and Dutch clubs reinvest their sale money?** Recommended: yes.
3. **Ageing squads:** tune academies as the next step after P2 (start of P4B)? Recommended: yes. It matters most for long careers, and the tuning notes could be handled alongside it.

## Build on the branch, 2 January 2027

The owner approved decisions 1, 2 and 3. Built: `nextPromotionSupport`, `cpuSquadLimit` and `recruitPriorityClubs` in `transfer-offers.js`, saved as `opening.recruitmentRules` and `opening.promotionSupport`. New test: `verify-recruitment.cjs`.

**Chosen values:** promoted clubs get 100% of the middle club's budget (the 75% trial left 61% relegated). Reinvestment covers up to four clubs each time the market runs.

| Six careers of four seasons | Result | Target |
| --- | --- | --- |
| Promoted to the Premier League, relegated at once | 28 of 54 (52%) | 40% to 60% |
| Promoted to La Liga, relegated at once | 23 of 54 (43%) | 25% to 50% |
| Gap to the middle club, first summer | 3.9 to 2.2 (PL), 3.4 to 1.8 (LL) | gain of 1 point |
| Portugal, the Netherlands after four seasons | 74.8, 74.9 (opened 75.1, 74.9) | within 0.5 |
| Big-five leagues against the live version, same four careers | within 0.3 | within 0.4 |
| July and August, time to simulate | 12% to 15% longer | no more than 25% |
| Clubs without a goalkeeper | none | none |

**Problem found, since fixed by the cap below: Portuguese and Dutch budgets drift up.** Budgets follow squad value (the P2C rule), and reinvesting raises squad value. Summer totals reached 212 to 263 in Portugal (approved 188) and 178 to 199 in the Netherlands (approved 144) by 2030. `verify-expansion-finances.cjs` fails at 20.2% against its 20% limit. The test has not been changed.

- **Gentler reinvestment** (only when two or more players down) did not cure it: up to 241 and 200.
- **A cap of 15% above each league's approved total** did, in four trial careers: 216 and 165. Strength after four seasons stayed at 74.8 in both leagues. Relegation was 18 of 36 (Premier League) and 16 of 36 (La Liga).
- The cap changes a budget rule the owner approved, so he was asked first. It does not cover the league the manager is in, which uses the managed budget rule (up to 189 in the Ajax career).

**Step-up ceiling:** my count showed 46 in two of 16 capped summers. In each, a club bought on 1 July and was then relegated, and the game stops counting buyers outside the top five leagues. The published game counts the same way.

**Checks at that point:** quick 79 of 80 passed; the budget test above failed.

## Cap approved and added, 2 January 2027

The owner approved the 15% cap. `nextExpansionFinances` now keeps each league's January and summer totals within 115% of the approved totals. Every club keeps its minimum (£0.25m January, £0.75m summer); only the money above the minimum shrinks. The first version broke those minimums and the budget test caught it. That test now requires the exact 15% limit instead of 20%.

| Four careers of four seasons, final build | Result |
| --- | --- |
| Summer totals, 2028 to 2030 | Portugal 208 to 216 (limit 216), Netherlands 165 (limit 165). When managing Ajax: Dutch 167 to 189, on the managed rule |
| Portugal and the Netherlands after four seasons | 74.8 and 74.8 |
| Relegated at once | Premier League 19 of 36 (53%), La Liga 17 of 36 (47%) |
| Big-five leagues against the live version | within 0.4 |

**Checks:** quick 80 of 80, long 3 of 3, browser 4 of 4. The long and browser comparisons first failed because older comparison copies borrow today's `competitive-bids.js`; `overlay-position-fix.cjs` now gives them the ordinary limit of 31.
