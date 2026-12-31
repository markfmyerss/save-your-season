# A5 CPU recruitment diagnosis — 2026-12-31

Offline only. This is an investigation and a proposal for owner review, not a release, change to gameplay, or approval to balance the public game.

## Reproduction and scope

From repository root:

```sh
node tools/league-expansion/audit-a5-cpu-recruitment.cjs --before-prices
node tools/league-expansion/audit-a5-cpu-recruitment.cjs --before-prices --scout
node tools/league-expansion/audit-a5-cpu-recruitment.cjs
node tools/league-expansion/audit-a5-cpu-recruitment.cjs --close-value
```

The first two commands pin the pre-price draft at 5531892; the latter two use the current nine approved price estimates. Each runs actual market functions inside temporary synthetic release checkouts with three managed clubs (Arsenal, Barcelona, Birmingham City), fixed random seeds and two eligible January and two July 2027 dates each. It settles due bids, returns opening loans and performs year-end youth replenishment/contract review. It does **not** advance the entire match calendar, table or player valuation/development before summer. Counts are diagnostic samples, not projected season totals. Instrumentation counts repeated bid attempts, not unique players. The unchanged-runtime diagnostic compares observed and uninstrumented market outputs for the first sampled date. No real data calls, permissions, workflows or saves are involved.

## Findings

Original sample: 12 market dates, 138 moves (12 January, 126 July), including free agency but excluding releases. New leagues received 28 players (14 permanent purchases into Portugal, 12 into the Netherlands, two Portuguese free signings); one outbound, Kaique (Sporting CP to Sevilla, £1.85m); zero MLS moves. All expansion examples were in July. Not all destinations are playable leagues.

| Seller cohort | Bid attempts | Fully eligible | Wider seller pool eligible |
| --- | ---: | ---: | ---: |
| Liga Portugal | 8,823 | 20 | 35 |
| Eredivisie | 18,855 | 14 | 28 |
| MLS | 11,360 | 1 | 1 |
| Original seven | 182,817 | 2,318 | 2,318 |

The optional scouting variant adds up to four omitted size-eligible sellers from each catalogue cohort per global round; buyers, round counts and deal checks are unchanged. Eligible expansion attempts nearly doubled (35 to 64), but the identical 29 expansion-involving moves and aggregate route totals resulted. This does not establish identical individual non-expansion deals. Random-interest gate rejects most attempts; formation/screen rejects another 1,388 Portuguese, 2,914 Dutch, 1,527 MLS attempts in the baseline. MLS has a distinct structural problem: 29/30 rated squads have at most 20 players in January, versus the existing >20 seller floor (12 have at most one GK); after loan and youth processing 16/30 still have at most 20, but none have at most one GK in this sample. Do not solve this by permitting thin squads to sell or pretending missing players/contracts exist.

Global selected expansion clubs per sampled pool: 5–8 in January (2–5 size-eligible sellers, 0–1 size/budget-eligible buyers), 12–18 in July (10–15 sellers, 5–9 buyers). The price-approved baseline has the same 138 aggregate moves, expansion route totals and 35 eligible outward attempts. Its 21 recorded shortlists with at least one eligible expansion seller commonly compare different needs or materially different fit/quality. Ewerton to Sevilla is a rare comparable alternative: same first-team GK replacement need, role quality 76 vs 77, £1.95m vs £2.45m, score gap .060576.

## Test-only targeted proposal

Only for global CPU permanent recruitment in a future approved expansion catalogue, consider a same-need value comparison **after all existing bid gates**: compare the leading candidate with alternatives with identical recruitment strategy, position and replacement ID; at most .07 lower final score, no more than one point lower role quality, and at least 15% lower fee. Choose the highest-scoring such alternative; otherwise retain the original winner. Apply equally to all seller leagues, never an expansion quota. Keep the normal quality minima, budget, salary, player consent, competitive bid, ownership, loan, seller cover, and commit/revalidation rules. No MLS purchasing, new sale permissions or squad floor changes. Existing seven-league catalogue profiles are not affected; no AI offers to the user's club change. This is a proposal with exploratory thresholds, not yet a recommendation to ship. Do not implement until reviewed and owner approves a scope.

Evaluate over full actual seasons, several additional seeds and summer windows (including two seasons for youth/loan effects), with an exact original-profile regression, before considering implementation. Measure outbound volume by league, role and quality, inbound/total transfers, spending and seller cover; record any missed funded replacement, duplicate, or blocked route. Reject if the effect remains marginal, distorts realistic transfer choices, reduces quality, or introduces unintended effects on classic careers. If it fails, investigate targeted role/need scouting before random-interest sampling rather than weakening quality/cover thresholds or forcing league quotas. MLS roster completeness and rules remain independent release holds.

## Counterfactual result and recommendation

| Priced draft | Current | Same-need value comparison |
| --- | ---: | ---: |
| Total moves | 138 | 137 |
| Expansion outbound | 1 | 2 |
| Expansion inbound | 28 | 30 |
| MLS moves | 0 | 0 |

34 provisional CPU choices changed (including choices that were later contested or withdrawn; not 34 guaranteed completed deals). Ewerton joined Sevilla in the Arsenal scenario and Kaique still joined Sevilla in Barcelona. No Netherlands/MLS outward movement. The rule shows that same-need price comparison can make an otherwise realistic expansion sale happen, but the effect is modest and other choices change; **do not ship this as the expansion solution yet**. A better targeted next experiment is a bounded, role-first scouting pass: take only genuinely unmet formation roles at under-served buyers, query a small rotating shortlist across all size-eligible seller cohorts ranked by role quality/floor, then apply the existing random interest, consent, wage, fee, and replacement/cover gates unchanged. Keep actual bid counts and normal rounds fixed (replace part of the shortlist, not add forced transfers). Compare to this baseline and counterfactual in full simulated seasons; keep it expansion-profile-only if ever approved. No artificial transfer or league quotas, no changed protected-loan/MLS conditions. Owner review requested before any runtime changes.

## Implemented: transfer pathways (2026-12-31, owner asked for it)

Owner: computer clubs should buy from the new leagues, not for its own sake; MLS buys from lower
European leagues, and the best young players of all three leagues move on to the top five.
Gameplay rules in `market-expansion-policy.js` (`pathways`), used by `recruitExpansionPathways` in
`transfer-offers.js`. They are estimates, not real budgets or quotas; squad, fee, wage, consent and
seller-cover checks still apply. Active only when a release sets `transferPathways: true` (needs the
labeled-estimate standard). The rehearsal sets it; **the real release manifest must set it too**.

- Step up: players 25 or under with high potential may be pursued by top-five clubs that have room
  in that position. Ceilings: 30 a summer, 8 in January.
- MLS may now buy (cash trades inside MLS included). Under 30, only from outside the top five.
  Spending allowance: 13% of squad value in summer, 7% in January (£1m–£30m). Wage limits follow the
  squad. MLS can also bid for the user's players. MLS loans stay blocked.

Offline result, two managed clubs, one season each: January 8 moves from the new leagues to the top
five and about 15 MLS imports; summer 15–22 and about 60–65. Real-world volume to the top five is
probably higher; raise `interest` or the ceilings if the owner wants more.

### Tuning, 2026-12-31: the best prospects now move

Owner asked how often the best young players leave. Measured on one January and
summer (two managed clubs): 1 of the best 10 and 4-5 of the best 25 (age 23 or
under, by potential) joined a top-five club, almost none a leading one. Owner
approved aiming for about a third of the best 25.

Changes, all behind `transferPathways`:

- Top-five clubs buy a top prospect even when the position is full
  (`Step-up prospect`, `Step-up squad place`).
- Players with potential 84+ are offered to the 20 strongest clubs as well as a
  random shortlist.
- A much stronger top-five buyer can take a player without ready cover
  (`expansionStepSale`), if the seller keeps more than 22 players and enough in
  that position.
- Potential 83+ is pursued less often in January (.10) than summer (.40).
- No pathway move before age 18.

Result: 5 of the best 10 and 7-8 of the best 25 moved. All went to top-five
clubs, mostly leading ones. Test season totals: 8 January, 31 summer step-ups.
Only one season measured; multi-season rates are unknown.
