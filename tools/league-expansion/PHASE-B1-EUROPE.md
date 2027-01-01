# Phase B1: Liga Portugal and Eredivisie (Claude, 2026-12-31)

Inactive. No page loads the data, no workflow runs the script, and both leagues are still recruitment only.

## Owner decisions (approved 2026-12-31)

1. Each league keeps the same 18 clubs every season, like Germany, Italy and France. No second tier is simulated.
2. No Taça de Portugal or KNVB Cup in Phase B. The cup winner's European place goes to the next league position, labelled as an approximation.
3. Existing careers keep their seven leagues for good. Only new careers get the added leagues.

The exact European places in the game (B3) still need approval.

## Opening data

`node refresh-background-leagues.mjs` writes `background-league-data.js`: 18 clubs and 306 fixtures each.

- **Sources:** open-matchday for fixtures and finals; ESPN for missing finals and confirmed kickoff dates.
- **Agreement on 1 January 2027 UTC:** all 292 finals match in both sources (141 Portuguese, 151 Dutch), and all 306 Dutch dates. 67 future Portuguese dates differed: 63 are placeholders in both sources, and four are January matches where ESPN had the times Liga Portugal announced on 30 December.
- **Date rule:** a future fixture takes ESPN's date only when ESPN shows a confirmed kickoff for the same home and away IDs, within four days. Otherwise open-matchday's date stands.
- **Stops without writing** on an unknown club, bad or future result, duplicate, missing fixture, two matches for a club on one day, or a confirmed result that changes or disappears.
- **Limit:** Portuguese dates from 31 January are weekend placeholders until the league announces them.

`fixture-refresh.mjs` has one optional setting so this script can name its ESPN league. The existing guard still rejects an unreleased league that is not named. Original-league refreshes gave unchanged data.

## Goal rates

`node tools/league-expansion/fit-background-scoring.cjs` (add `--fetch` to rebuild the evidence).

- **Measured:** regular-season finals, 2024-25, 2025-26 and 2026-27 to 30 December, pooled by match. Play-offs excluded.
- **Unchanged tuning:** the game's existing strength exponent and limits. No reputation bonus.
- **Control:** the same method returns the seven published leagues' bases to within 0.0035.

| | Matches | Real goals, home / away | Bases for B2 | Champion points, real / simulated | Last place, real / simulated |
| --- | --- | --- | --- | --- | --- |
| Liga Portugal | 753 | 1.442 / 1.219 | 1.33888 / 1.13176 | 85 / 84.5 | 22.5 / 26.8 |
| Eredivisie | 763 | 1.750 / 1.443 | 1.65019 / 1.36094 | 81.5 / 84 | 20.5 / 26.8 |

Simulated figures are 300 full seasons with opening squads. Real figures cover only two seasons. Bottom clubs do somewhat better in the game than in reality. Nothing was tuned to hide that.

## Rules for B2 and B3

Tie-breaks and relegation: [PHASE-B0-AUDIT.md](PHASE-B0-AUDIT.md). Places for 2027/28:

| Entry | Liga Portugal | Eredivisie |
| --- | --- | --- |
| Champions League, direct | 1st, 2nd | 1st |
| Champions League qualifying | 3rd | 2nd |
| Europa League, direct | cup winner | cup winner |
| Europa League qualifying | 4th | 3rd |
| Conference League qualifying | 5th | winner of a 4th to 7th play-off |

Sources: KNVB play-off rules (Dutch column); [Público](https://www.publico.pt/2026/03/12/desporto/noticia/portugal-garante-tres-equipas-liga-campeoes-202728-2167744), [Flashscore](https://www.flashscore.pt/noticias/liga-portugal-formato-e-criterios-de-classificacao/YasGteoI/) and Wikipedia's 2027-28 access lists (Portuguese column). UEFA's 2027/28 regulations were not found, so confirm before B3. [UEFA's 2026/27 Europa League rules](https://documents.uefa.com/r/Regulations-of-the-UEFA-Europa-League-2026/27/Article-6-Duties-of-the-clubs-Online) pass a cup place down when the cup winner reaches the Champions League.

Test: `node tools/league-expansion/verify-background-openings.mjs`.
