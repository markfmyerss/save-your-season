# Phase B3 proposal: European places for Portugal and the Netherlands (Claude, 1 January 2027)

**Approved by the owner on 1 January 2027 and implemented: see [PHASE-B3-EUROPE.md](PHASE-B3-EUROPE.md).** Applies only to new careers (save version 8). Existing careers keep today's five-country rules.

## Today

Portuguese and Dutch clubs are fixed entrants: the same 11 clubs return every season whatever their league results. That includes Torreense, a second-tier club that qualified by winning the Portuguese cup.

## Real rules for 2027/28

| Finish | Portugal (ranked 6th) | Netherlands (ranked 7th) |
| --- | --- | --- |
| 1st | Champions League | Champions League |
| 2nd | Champions League | Champions League qualifying |
| 3rd | Champions League qualifying | Europa League qualifying |
| Cup winner | Europa League | Europa League |
| Next places | 4th: Europa League qualifying; 5th: Conference League qualifying | 4th to 7th: play-off for Conference League qualifying |

On this route, a club beaten in Champions League qualifying still gets a Europa League place, so that outcome is guaranteed. Losers in the Europa League play-off round go to the Conference League.

Clubs in the three main phases (Champions / Europa / Conference League), from ESPN tables:

| | 2024/25 | 2025/26 | 2026/27 |
| --- | --- | --- | --- |
| Portugal | 2 / 2 / 1 | 2 / 2 / 0 | 2 / 2 / 1 |
| Netherlands | 2 / 3 / 0 | 2 / 3 / 1 | 2 / 2 / 2 |

## Proposal

**1. Places by league position.** The game has no qualifying rounds, so a qualifying place counts one competition lower, as France's 4th place already does. The cup place goes to the next league position, as approved on 31 December.

| | Champions League | Europa League | Conference League |
| --- | --- | --- | --- |
| Portugal | 1st, 2nd | 3rd, 4th | 5th |
| Netherlands | 1st | 2nd, 3rd | 4th |

Remaining open places use the game's existing rule: the best-placed clubs not yet in, across all seven countries. This often lifts the Dutch runner-up into the Champions League and adds a sixth Portuguese club, as qualifying often does in reality.

**2. Extra Champions League places (performance spots).** Rank seven countries instead of five. Count Torreense for Portugal this season. Real 2025/26 figures break ties: Portugal 20.500, Netherlands 9.979.

**3. Same quotas every season**, as the five big leagues have now. UEFA recalculates them yearly from five seasons of results, which the game does not model.

This season's real European fields and results stay as they are. Other countries' fixed entrants stay, except that Torreense no longer returns automatically.

## Model results

`node tools/league-expansion/model-european-access.cjs`: the game's own allocator and draw, 250 simulated sets of final tables.

- All three 36-club fields filled, no club twice, no same-country league-phase match in 750 draws.
- Most common: Portugal 2 / 2 / 2 (45%) and 2 / 3 / 1 (30%); Netherlands 1 / 3 / 2 (27%), 1 / 3 / 1 (25%) and 2 / 2 / 2 (16%).
- The Dutch get fewer Champions League clubs than in the last three seasons, mainly because they fell to 7th. The game may be slightly harsh, since their runner-up would have a real chance in qualifying.
- Performance spots: in 12 simulated seasons neither country reached the top two. Portugal's best was 5th of 7; the Netherlands' best was 6th. In reality Portugal finished 4th last season and was 2nd in early December, so the game may underrate them. Review in B5 and do not add a bonus.

## Considered and not recommended

Simulated qualifying ties for the open places. It filled the fields too, but it invents extra results and gave odd splits, such as three Portuguese clubs in the Conference League.

## If approved

Change `european-qualification.js`, `european-performance.js`, `calendar.js` and their text, all tied to the pinned league list. Prove existing careers unchanged against live main, then test full seasons, titleholder clashes, ties and the browser pages.

## Sources

- UEFA Champions League regulations 2026/27, article 3: [RFEF copy](https://rfef.es/sites/default/files/uefa_ucl_2627.pdf). UEFA has not published 2027/28 regulations that I could find. The 2027/28 ranks come from [Wikipedia](https://en.wikipedia.org/wiki/2027%E2%80%9328_UEFA_Champions_League), which cites the 2026/27 rules. Recheck before release.
- [Europa League qualifying 2026-27](https://football.fandom.com/wiki/2026%E2%80%9327_UEFA_Europa_League_qualifying) for where beaten clubs go (secondary source).
- [KNVB rules](https://www.knvb.nl/downloads/bestand/30196/reglement-play-off-europees-ticket-seizoen-2026-27) for the Netherlands; [Flashscore](https://www.flashscore.pt/noticias/liga-portugal-formato-e-criterios-de-classificacao/YasGteoI/) and [Público](https://www.publico.pt/2026/03/12/desporto/noticia/portugal-garante-tres-equipas-liga-campeoes-202728-2167744) for Portugal.
- Country coefficients: [kassiesa.net](https://kassiesa.net/uefa/data/method5/crank2027.html), read from search results only.
