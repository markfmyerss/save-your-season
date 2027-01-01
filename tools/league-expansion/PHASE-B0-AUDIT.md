# Phase B0 audit (Claude, 2026-12-31)

Read only. No gameplay, save, schedule, ledger or production change. Nothing here activates a league.

## Baseline

| Item | Value |
| --- | --- |
| Branch / main at start | `f0efbc9` / `393011b`; main is an ancestor, branch 22 commits ahead |
| Verifiers | 66 standalone scripts and the weekly-debut test pass (`verify-expansion-branding.cjs` needs a baseline folder argument). `verify-live-data.mjs` not usable here: the sandbox cannot reach the live site |
| New career (Arsenal, 30 December) | 7 leagues, 142 playable clubs, 2,386 background fixtures, loads in about 0.25s (Node VM) |
| Save after one season, released version | 979,719 characters, parse 0.42s; `world` section 46,326 |
| Save after one season, pre-expansion main `716a60c` | 801,852 characters, parse 0.32s; `world` section 46,322 |
| One season and rollover | about 32s (`verify-phase34-season.cjs`, Node VM, two runs in parallel) |
| Ledger cost of an 18-club league | about 5,000 characters uncompressed |

Portugal and the Netherlands add 612 fixtures, 26% more background matches. Saves are not committed; recreate them with `P4_QA_OUTPUT=/tmp/save.json node verify-phase34-season.cjs` (also in a worktree at `716a60c`), then run `node tools/league-expansion/probe-phase-b-activation.cjs /tmp/save.json`.

## Main finding: relabelling a league breaks existing careers

The probe changes Liga Portugal and Eredivisie from `market` to `background` in a temporary copy.

- **Existing careers past their first summer do not open**, released or pre-expansion: `Missing current world league`. The same saves open with the unchanged registry.
- **New careers do not load** either: no opening data provider exists.

Cause: the active league list is one global constant, and saves do not record which leagues they contain. B2 therefore needs a league scope pinned in each save, read before any validation, before either league is switched on.

## Dependency matrix

"Tested" means the probe showed it. The rest is from reading the code.

| Where | Assumption today | Needed for B |
| --- | --- | --- |
| `promotion-world.js` `worldValidateKnownMembers`, `validateMovementSave` | Every active league must be in a rolled-over save | Per-save scope. **Tested: rejects old saves** |
| `career-league.js` `runtimeLeagueProviders` | Each active league has an opening provider | Two providers. **Tested: new career fails** |
| `world-season.js` `worldNextSeason`, `promotion-playoffs.js` `currentMovementPlan` | Uses the global list at rollover and fills missing leagues from opening data | Per-save scope, or a first-season career would gain leagues without asking |
| `world-season.js` `worldRestoreV3` | Background leagues and archives checked against the global list | Per-save scope |
| `transfer-market.js` / `createMarketOpeningCatalog` | A recruitment club cannot also be a world club (throws) | Let one club be both, with one roster |
| `live-start.js` via `calendar.js` | Start date is the earliest unconfirmed match in any league | New leagues can move a new career's start date; only for new-scope careers |
| `european-qualification.js`, `european-performance.js` | Five associations in `europeanAccessProfile` and `epsAssociations`; Portuguese and Dutch clubs are fixed outsiders | B3, owner decision |
| `domestic-cups.js` `worldCupLeagueKeys` | Every top league has a cup entry; a missing one throws | Cup decision, or a safe "no cup" path |
| `continental-rules.js` `worldDomesticRank`, `worldRoundDate`, `worldRelegationCount` | New leagues fall through to generic order, calendar and three relegated | Rules below, plus winter breaks |
| `world-season.js` `worldLeagueScoringProfiles` | Missing leagues use cup scoring bases | Fitted bases (B1) |
| `world-league-ledger.js` | One double round robin, July to June | Fits Portugal and the Netherlands. Not MLS |
| `world-browser.js` | Lists the global leagues; "Not tracked" for missing seasons; `2*(n-1)` matches | Per-save list. MLS needs its own view |
| `fixture-refresh.mjs`, `live-squad-rosters.mjs` | Scripts read `worldActiveLeagues` as "the original leagues" | Keep the January sync on the original 142 clubs |
| `index.html`, `career.html` text | "142 clubs", "seven leagues" | Unchanged in B: still 142 playable |

## Opening data is ready for B1 (ESPN, read 1 January 2027 UTC)

| | Liga Portugal | Eredivisie |
| --- | --- | --- |
| Fixtures | 306, no duplicates, 17 home and 17 away each | same |
| Finished / scheduled | 141 / 165 | 151 / 155 |
| Standings games match finished matches | yes, 18 of 18 | yes, 18 of 18 |
| ESPN club IDs match the released clubs | 18 of 18 | 18 of 18 |
| Overdue matches, same-day clashes | none | none |
| Dates | 7 Aug 2026 to 16 May 2027 | 7 Aug 2026 to 23 May 2027 |
| Goals per match so far, home / away | 1.411 / 1.404 | 1.755 / 1.887 |

These goal rates are part of one season, not a fitted model. MLS Sprint Season: 210 matches, 30 clubs, 14 each, 20 February to 9 May 2027 UTC; no playoff fixtures listed.

## Rules found

| | Liga Portugal | Eredivisie |
| --- | --- | --- |
| Level on points | head-to-head points, head-to-head goal difference, goal difference, wins, goals | goal difference, goals, head-to-head, disciplinary points, lot |
| Relegation | 17th and 18th; 16th plays off with a second-tier club | 17th and 18th; 16th enters a play-off |
| 2027/28 Champions League | 1st and 2nd direct, 3rd in qualifying | 1st direct, 2nd in qualifying |
| Other 2027/28 places | see [PHASE-B1-EUROPE.md](PHASE-B1-EUROPE.md) | 3rd: Europa League qualifying; cup winner: Europa League direct; 4th to 7th play off for Conference League qualifying |

Sources: [Liga Portugal competition rules 2026/27](https://www.ligaportugal.pt/backoffice/assets/20260701_RC_2026_27_f53785bcd4.pdf) (articles 18, 22, 31), [KNVB European play-off rules 2026/27](https://www.knvb.nl/downloads/bestand/30196/reglement-play-off-europees-ticket-seizoen-2026-27), [2027-28 Champions League](https://en.wikipedia.org/wiki/2027%E2%80%9328_UEFA_Champions_League) for the Portuguese places and [2026-27 Eredivisie](https://nl.wikipedia.org/wiki/Eredivisie_2026/27_(mannenvoetbal)) for Dutch relegation. The last two are secondary: confirm with UEFA and KNVB. One article puts 2nd in Portugal in qualifying; later checks against several Portuguese outlets contradict it.

The game does not record disciplinary points for background leagues, so a Dutch tie at that step needs a labelled fallback.

## Owner decisions (all three recommendations approved, 2026-12-31)

1. **Relegation.** Recommended: keep the same 18 clubs every season, as Germany, Italy and France do now. The alternative is a separately sourced second-tier boundary.
2. **Cups.** Recommended: no Taça de Portugal or KNVB Cup in B; give the cup winner's European place to the next league position, labelled as an approximation.
3. **Existing careers.** Recommended: they keep their seven leagues for good; only new careers get the added ones.

The European places (B3) and the MLS timeline (B4) are separate decisions later.
