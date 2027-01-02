# P2B — Cards, fouls and injuries in Portugal and the Netherlands: findings, decisions and build

> **Built on the branch on 1 January 2027, not published.** The owner approved items 1, 2 and 4 and left injuries as they are.

**1 January 2027, Claude.** The measurement stage changed no game file; trial code ran in `/tmp`. Base: main `7a63c92`.

## As built

- **Cards:** two more entries in `realisticDisciplineProfiles` (`career-availability.js`), values as proposed.
- **Portuguese fouls:** `fouls:1.16` in the same entry, so it follows the same limits: Realistic mode, league matches, created after this release. Portuguese shots and corners are untouched.
- **Suspensions:** `suspensionRuleVersions` in `world-season.js`, version 1, stored as `opening.suspensionRules`. New careers and every new season open on it. A season without it keeps the old rules. No save version change. An unknown number is refused.
- **UEFA wipe:** semi-finals and finals start a new count. A ban earned in the quarter-final is still served.
- **Second yellow:** under the new rules, yellows from a match that ended in a second-yellow red do not also count towards a later ban. UEFA and the KNVB say so. For Portugal this is an assumption.
- **Domestic cup yellows** are still counted with league yellows.

### Results on the built version

2,448 matches per league:

| | Yellows | Reds | Fouls |
| --- | --- | --- | --- |
| Liga Portugal | 4.69 | 0.28 | 26.3 |
| Eredivisie | 3.08 | 0.14 | 21.8 |

All inside the bands. The seven other leagues in Realistic, and Balanced and Off, gave identical matches to the live version for the same seed, cups included. Goals over 4,590 matches each: Portugal 2.87 before and after, the Netherlands 3.73 before and 3.72 after.

**Tests:** `verify-discipline.cjs` is new. `verify-league-balance.cjs` also checks that a season in progress keeps its old ban rules and the next one gets the new ones.

## Method

- **Real life:** ESPN match records, 2023/24 to 31 December 2026, nine leagues. Portugal 1,059 matches, the Netherlands 1,069. Matches without foul data are left out of the foul averages. A second yellow counts as one yellow and one red, as in the game.
- **Cross-check:** Liga Portugal's own figures after 11 rounds of 2026/27, [reported by Flashscore](https://www.flashscore.pt/noticias/liga-portugal-reducao-de-faltas-acompanha-crescimento-no-tempo-util-de-jogo/UX1IyXup/): 4.38 yellows, 0.24 reds and 25.77 fouls a match. ESPN to 31 December gives 4.62, 0.24 and 26.1.
- **Game:** six full round-robins per league (1,836 matches each) through the game's own match code, injuries reset before each match.

## Results, per match (both teams)

| | Yellows | Straight red | Second-yellow red | Fouls |
| --- | --- | --- | --- | --- |
| **Portugal**, real 2023/24 to 2025/26 | 5.04 | 0.17 | 0.14 | 27.5 |
| Portugal, real 2026/27 | 4.62 | 0.13 | 0.11 | 26.1 |
| Portugal, game Realistic now | 3.97 | 0.06 | 0.08 | 22.6 |
| Portugal, trial | 4.70 | 0.15 | 0.14 | 26.3 |
| **Netherlands**, real 2023/24 to 2025/26 | 3.14 | 0.10 | 0.07 | 20.7 |
| Netherlands, real 2026/27 | 3.09 | 0.05 | 0.07 | 21.8 |
| Netherlands, game Realistic now | 3.94 | 0.07 | 0.08 | 22.7 |
| Netherlands, trial | 3.12 | 0.09 | 0.06 | 21.8 |

Both leagues use one generic profile today, so they come out the same. In real life Portugal has about 50% more yellows than the Netherlands. The seven established leagues already have their own profiles and are close to this season's rates (for example, Premier League 4.08 against 4.28, Segunda 5.13 against 5.51). They need no change.

Real matches vary more than simulated ones: 25% of Portuguese matches had seven or more yellows, against 16% in the trial and 8% now. That is the same in every league and is not proposed here.

Shots, shots on target and corners are already close in both leagues. Joining the other leagues' full statistics model would push Dutch shots to 31.6 a match against a real 28 to 29. So only Portuguese fouls need a factor, not the shot model.

**Balanced** (the default) is deliberately mild: about 3.1 yellows in every league. The Dutch real rate happens to match it. No change proposed.

## Injuries

| | |
| --- | --- |
| Game, Realistic | 0.65 a match, about 18 per 1,000 match hours, 9 days each on average |
| [Dutch top division, 2009/10](https://pmc.ncbi.nlm.nih.gov/articles/PMC4495432) | 32.8 per 1,000 match hours, 8 clubs |
| [Review of 44 studies](https://pmc.ncbi.nlm.nih.gov/articles/PMC9929604) | 36 per 1,000 match hours |
| [One Portuguese club, 2019 to 2022](https://pubmed.ncbi.nlm.nih.gov/36231882/) | 16.6 days missed per injury |

The evidence does not show that either league differs from others enough to justify its own rate: the Dutch figure is old and close to the general one, and the Portuguese study covers one club. The game has fewer and shorter injuries than real life in **every** league. That is a global setting, so it is noted for the owner and not proposed here.

## Suspension rules (found while checking)

| Competition | Real rule | Game |
| --- | --- | --- |
| Champions, Europa and Conference League | New for 2026/27: [4th yellow, then 6th, 8th and so on](https://www.uefa.com/uefachampionsleague/news/0295-1cd661bbe9cd-ded5a1c8b04d-1000--champions-league-europa-league-conference-league-yellow/). Yellows are wiped after the quarter-finals | 3rd, 6th, 9th, never wiped |
| Eredivisie | 5th, 10th, then every one from the 11th ([KNVB rules](https://www.knvb.nl/downloads/bestand/29888/reglementen-betaald-voetbal-seizoen-2025-26versie-januari-2026), disciplinary regulation art. 29) | 5th, 10th, 15th |
| Liga Portugal | 5th, 9th, 12th, 14th (art. 164, [described by A Bola](https://www.abola.pt/opinioes/noticias/amarelos-que-se-apagam-2025050416350693537), May 2025) | 5th, 10th, 15th |

- The UEFA rule affects every club in Europe, in all nine leagues. It makes bans less frequent than now.
- The domestic differences are small: about 10 more bans a season across the Portuguese league and about 6 to 15 across the Dutch one, on real card counts.
- **Assumption:** the 2026/27 Portuguese regulation could not be opened. 5, 9, 12, 14 is from press coverage of the earlier text. One Dutch betting site lists 5, 7, 9; the KNVB text is used instead.
- The game counts domestic league and cup yellows together. The Dutch rules count them separately. That applies to other countries too and is left alone.

## Proposal

1. **Cards, Realistic mode, league matches only.** Portugal: yellow .0268, red .00078, second yellow .28. Netherlands: yellow .0168, red .00046, second yellow .28. Same method as the other seven leagues.
2. **Portuguese fouls** raised by a factor of 1.16, without the shot model. In the trial this was measured together with the shot model; it must be measured again on its own.
3. **Injuries unchanged.**
4. **Suspension thresholds** corrected as in the table, including the UEFA wipe after the quarter-finals.
5. **Balanced, Off, cups and saved matches in progress unchanged.** The settings text is already right once both leagues are calibrated.

**Acceptance bands** over at least 1,800 matches per league: yellows within 5% of 4.7 (Portugal) and 3.1 (Netherlands); all reds 0.24 to 0.32 and 0.12 to 0.18; fouls within 5% of 26.3 and 21.8; three reds for one team in fewer than 1 match in 1,000; the other seven leagues and Balanced unchanged for the same seed; goals within 1%.

## Owner decisions

**Answered 1 January 2027:** 1 yes, 2 yes, 3 leave injuries alone.

1. **Cards and Portuguese fouls (1 and 2)?** Recommended: yes. Existing careers get them from their next match, as with earlier card tuning.
2. **Suspension rules (4)?** Recommended: yes, for new careers now and existing careers from their next season, so nobody is banned twice under two sets of rules.
3. **Injuries:** leave as they are? Recommended: yes for P2B. Making injuries more frequent or longer would be a separate change for all leagues.
