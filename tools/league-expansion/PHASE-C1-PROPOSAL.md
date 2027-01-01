# Phase C1 proposal: playable Liga Portugal and Eredivisie (Claude, 1 January 2027)

**Awaiting the owner's approval. Nothing is built.** MLS stays background-only (C3). Applies to new careers only.

Baseline: main `269c1aa`, branch `a63f42e`, branch checks green.

## Fix first: a fault that is already live

Of the 935 Portuguese and Dutch players, 934 carry only a broad position (GK, DEF, MID, FWD); one has a detailed role. The match engine expects CB, LB, CM, ST and so on, and treats an outfield player with only a broad position as out of position everywhere, at 80% of his ability.

Measured with the live selection code (`cpuMatchPlan`, Node VM, new Arsenal career, 1 January):

| Club | Out of position | Playing in another line | Attack against in-position |
| --- | --- | --- | --- |
| FC Porto | 10 of 11 | 8 | 0.80 |
| PSV | 10 of 11 | 8 | 0.80 |
| Benfica | 9 of 11 | 3 | 0.83 |
| Bayern Munich (control) | 0 | 0 | 1.00 |

Example: Porto select Samu Aghehowa, a forward, at left wing-back. It affects these clubs as opponents in detailed European matches. A Porto defender tested at Arsenal as a centre-back also graded out of position, so signings are affected. MLS rows use the same broad labels (not measured in a match). Score-only league results use club strength, not line-ups.

It has to be fixed before these clubs are playable. Whether to correct existing careers too is an owner decision, because it changes their future results.

## What the code assumes about playable leagues

| Area | Today | Needed |
| --- | --- | --- |
| `league-world.js` | "Playable" and "in every career" are one setting | Separate the two. **Tested in a temporary copy:** relabelling both leagues playable makes a ten-league save fail with `Unsupported career league list`, and drops the league list from new careers |
| `career-clubs.js`, `index.html` | Club list built from seven leagues; 142 clubs in the text | Add 36 clubs: 178 |
| `career-league.js` | Each playable league supplies results, squads, budgets | Two new suppliers, from `background-league-data.js` and the released squads |
| `p2-opening-catalogue.js` | A managed squad must come from the main player data | Let a managed club use the released Portuguese and Dutch squads, one copy of each player |
| `market-expansion-policy.js` | Every new loan to or from these clubs is refused | Allow ordinary game loans in new careers |
| `la-liga-rules.js`, `transfer-offers.js` | January window from 1 or 2 January (Italy 28 December); summer closes 1 September everywhere | Country dates |
| `budgets.js` | Managed clubs get at least £5m in January | See Budgets |
| `domestic-cups.js`, `european-qualification.js` | No cup for these leagues; cup place goes to the next league position | Two cups |
| `career-availability.js`, `matchday-model.js` | Card and foul rates fitted for seven leagues | Fit from real data, or use the default and say so |
| `continental-rules.js`, European rankings | Tables, tie-breaks, calendars and ranking already done in Phase B | None |

## Proposal

**1. Clubs and squads.** All 36 selectable, 21 to 31 players each, using the released ratings, values and potentials. Two are short of the project's minimum of 2 GK, 5 DEF, 5 MID, 4 FWD: Moreirense (1 goalkeeper) and Rio Ave (3 midfielders). I would bring named real players for approval; until then those two stay unselectable. No invented players. Seventy players are borrowed and stay unsellable.

**2. Budgets.** Use the figures already approved for these clubs as computer buyers, so choosing a club does not change its money. The formula used for Germany, Italy and France does not fit:

| January / summer, £m | Approved figures | Existing formula |
| --- | --- | --- |
| Benfica | 15 / 55 | 8 / 28 |
| PSV | 9 / 31 | 7 / 23 |
| Telstar | 0.25 / 0.75 | 5 / 3 |

Eleven clubs have 0.25 / 0.75, so they would live on loans and free transfers. Custom budgets still work. Later seasons need the same scale without the £5m floor.

**3. Wages and contracts.** Keep the released estimates, labelled. 810 of 935 wages are modelled. No contract end date is verified: 513 players have an estimated month and 422 have nothing, so they would use the game's existing estimate.

**4. Windows.** January: Portugal 4 January to 1 February; Netherlands 4 January to 2 February. Summer 2026 closed on 4 September and 2 September. Later seasons reuse these dates as an assumption.

**5. Cups.** Add the Taça de Portugal and KNVB Cup to every new career, managed or not, from the real last 16.

| | Taça de Portugal | KNVB Cup |
| --- | --- | --- |
| Last 16 | six played, two on 3 January | 12 to 14 January |
| Quarter-finals | 2 to 4 February, drawn | 2 to 4 February |
| Semi-finals | 22 and 23 May, single match, neutral ground, drawn | 2 to 4 March |
| Final | 30 May | 18 April |

Lower-division clubs appear only as cup opponents, as in the German, Italian and French cups. Later seasons use a simplified 64-club draw. No Taça da Liga or super cups.

**6. Cup winners in Europe.** The winner takes one of the country's existing Europa League places, so totals stay Portugal 2 / 2 / 1 and Netherlands 1 / 2 / 1. If the winner is already in the Champions League, or takes a Europa League place by league position, the place passes down the table. A lower-division winner qualifies, as Torreense did. UEFA's 2026/27 rules work this way.

**7. Relegation.** In reality 17th and 18th go down and 16th plays off, in both countries. Recommended: the club stays up, the same as a managed Bundesliga, Serie A or Ligue 1 club today. The end-of-season page says plainly that it finished in a relegation place and that the game does not simulate the division below. The board target is missed and the lower finish already reduces the next budget. Alternatives:

- Build the real second divisions: about 38 more squads to source and rate, reserve-team rules and play-offs. A separate phase.
- End the career on relegation. Not recommended.

**8. Squad registration.** The game enforces no registration rules in any league, only a limit of about 34 players. Recommended: the same here, stated in the league notes.

- Portugal's real limits: up to 30 seniors plus youth allowances, at least 8 or 10 locally trained players (with or without a B team), and limits on loans between clubs in the same division.
- Netherlands: at most six players loaned out to and six borrowed from Dutch clubs, with under-21 exceptions. No squad cap found in the parts of the KNVB rules I could read.
- We hold no verified training history, so locally trained rules could not be applied honestly.

**9. Save format.** New careers use save version 10, world version 8. It records the ten leagues, which of them can be managed, and the two cups. Versions 1 to 9 load and behave as now: no new cups, clubs or rules. The older live code will refuse version 10, so a switch-off is needed instead of a full rollback, as with versions 8 and 9.

## Missing or unverified

- Detailed positions: 827 of 935 players have a Transfermarkt ID to look up; 108 need checking by hand. ESPN gives only broad positions.
- Goalkeeper cover at Moreirense and midfield cover at Rio Ave.
- UEFA's own 2027/28 regulations. The country ranks (Portugal 6th, Netherlands 7th) still come from secondary sources.
- KNVB Cup dates and the Portuguese window come from news reports, not the official documents. Whether level KNVB Cup ties have extra time: ESPN shows several going to penalties and none to extra time. Check the cup rules.
- Dutch rules on squad lists, non-EU players and bench size. Portugal's top-division match-sheet rule and non-EU rules.
- Card and foul rates for both leagues.

## Build order

1. Detailed positions and the two short squads, for approval, as a new player-data version.
2. Save version 10 and the separate "can be managed" setting, proving careers on seven, nine and ten leagues unchanged.
3. Club selection, opening squads, real results and windows.
4. Budgets, contracts, loans, settings and labels.
5. Both cups and the European places. C2 on the checklist, moved up because adding cups later would need another save version.
6. Full seasons at large and small clubs in both leagues, old saves, Chrome at phone widths, then a release report. Publishing needs separate approval.

## Owner decisions

1. Position fault: correct it for new careers only, or also for existing ones?
2. Relegation: stay up with a clear notice?
3. Budgets: the approved figures, including the very small ones?
4. Cups: both included in this release?
5. Save version 10 for new careers?

## Sources

- [Liga Portugal rules 2026/27](https://www.ligaportugal.pt/backoffice/assets/20260701_RC_2026_27_f53785bcd4.pdf): articles 22, 31, 87 to 91
- [KNVB promotion and relegation 2026/27](https://www.knvb.nl/downloads/bestand/30190/promotie--en-degradatieregeling-betaald-voetbal-seizoen-2026-27) and [KNVB professional rules, July 2026](https://www.knvb.nl/downloads/bestand/29888/reglementen-betaald-voetbal): article 54
- Windows: [KNVB](https://www.knvb.nl/assist-wedstrijdsecretarissen/veldvoetbal/overschrijvingen/internationale-overschrijvingen); Portugal from [O Jogo](https://www.ojogo.pt/futebol/artigo/liga-portugal-alarga-periodo-de-inscricoes-ate-4-de-setembro/18101490), reporting the league's notice
- Cups: [A Bola](https://www.abola.pt/liveblog/sorteio-da-taca-de-portugal-siga-aqui-em-direto), [Bekervoetbal](https://bekervoetbal.com/programma/), ESPN feeds `por.taca.portugal` and `ned.cup`
- [UEFA Europa League rules 2026/27, copy](https://rankinguefa.pl/wp-content/uploads/2026/05/20260522_Regulations_2027_UEL_EN.pdf)

## Other checks, 1 January 2027

- **Background refresh:** no run on its own schedule yet at 14:37 UTC; only the two manual runs (12:34 and 14:14 UTC), both passed. The workflow was added that day, and the similar European job last ran at 03:50 and 12:53 UTC, so this is not yet a fault.
- **MLS Sprint playoffs:** ESPN lists nothing after the last regular-season matches (8 May, US time).
- **Level two-leg ties:** not confirmed by MLS. Its format page is silent. [ESPN](https://www.espn.com/soccer/story/_/id/50595745/mls-playoff-format-new-2027-2028-change-owners) reports extra time then penalties, but says that could change; [Fox](https://www.foxsports.com/stories/soccer/mls-adopt-single-table-16-team-playoffs-align-european-calendar-2027-28) reports it is undecided and that the higher seed may choose which leg to host.
- This affects 2027/28 only. [MLS's Sprint FAQ](https://www.mlssoccer.com/2027mlssprintseason/faq) says Sprint playoffs are single matches hosted by the club higher in the Supporters' Shield table. It gives no dates, pairings or extra-time rule.
