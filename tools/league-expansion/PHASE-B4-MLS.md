# Phase B4: MLS as a background league

<<<<<<< HEAD
Status: **built on `codex/league-expansion`, not published.** Owner approved the [proposal](PHASE-B4-PROPOSAL.md) on 1 January 2027, and asked for the fixture runs to be fixed.
=======
Status: **published to main on 1 January 2027 with the owner's approval.** Owner approved the [proposal](PHASE-B4-PROPOSAL.md) on 1 January 2027, and asked for the fixture runs to be fixed.
>>>>>>> origin/main

## What new careers get

- **2027 Sprint Season:** the 210 real fixtures, East and West tables, a 16-club playoff and MLS Cup on 29 May.
- **2027/28 onward:** 34 matches, one table, five divisions, and playoffs for five division winners plus 11 others.
- **World pages:** table menu, stage, fixtures, playoff rounds, club history and news. Nobody can manage an MLS club.
- **Saves:** version 9, world version 7. Careers on seven or nine leagues never gain MLS.

## How it is built

- `mls-competition.js`: a separate record, calendar, tables, bracket and save form. The European ledger and the guard in `createLeagueDefinition` are unchanged.
- Saves hold matches, results and playoff dates. Pairings and hosts are worked out again on load, so a save cannot hold an impossible bracket.
- `mls-data.js`, from `refresh-mls.mjs` (ESPN, US Eastern dates). The refresh stops on a missing match, wrong host, unknown club or changed final.
- **Fixture runs:** `build-mls-schedule.cjs` made five schedules used in turn. The longest run of home or away matches is three, down from six. Hosts of single meetings swap each year.
- **Scoring:** `fit-mls-scoring.cjs`, from three real seasons (`mls-scoring-evidence.json`). Target 1.74 home and 1.39 away goals. Strength exponent 4.5 gives a points spread of 12.1 against 11.8 in the real 30-club seasons. Draws are 22% against a real 25%.

## Assumptions to recheck before release

- Level playoff ties: extra time, then penalties. Higher seed hosts second legs.
- Table ties: MLS's 2026 order without the card step. Division ties use the same order on divisional matches.
- Sprint pairings 1 v 8, 4 v 5, 2 v 7, 3 v 6, and all playoff dates.
- 2027/28 dates are weekly Saturdays from mid-July to mid-December and February to late April. International breaks are not modelled.

## Known limits

- Real playoff results are not read. ESPN lists no playoff fixtures yet. A career started after 8 May 2027 would simulate them, so add this before then.
- Rounds already past when such a career starts use equal club strengths.
- MLS transfer windows and salary-cap values stay unverified and withheld.

## Checks

- `verify-mls.cjs`: data guards, 13 generated seasons, tie-breaks, 120 playoff brackets, damaged saves, reopening in every stage.
- Against main `46db040`: two nine-league careers were identical after a full season and summer. With MLS added, the rest of a new career's save was also identical.
- Seven-league careers were identical against `0bcd2ce`.
- Four seasons with realistic transfers completed, with MLS squads of 20 to 31 players. A fifth was cut off by the test's time limit, not by an error.
- `verify-mls-browser.py` and `verify-background-leagues-browser.py` passed in Chrome at 1280, 390 and 320 pixels. 65 other scripts passed.

<<<<<<< HEAD
## Release (needs separate owner approval)

- Publishing turns on the MLS step in `refresh-background-leagues.yml`.
- Live main refuses version 9 saves. A full rollback would lock those careers until the code returned.
- **Switch-off:** remove `"mls-data.js?v=1"` from the script list in `career.html`. New careers then start on nine leagues and version 8, and existing MLS careers still open. Keep `mls-competition.js`.
=======
## Release

- Publishing turns on the MLS step in `refresh-background-leagues.yml`.
- Live main refuses version 9 saves. A full rollback would lock those careers until the code returned.
- **Switch-off (tested):** remove `"mls-data.js?v=1"` from the script list in `career.html`. New careers then start on nine leagues and version 8, and existing MLS careers still open. Keep `mls-competition.js`.
>>>>>>> origin/main
