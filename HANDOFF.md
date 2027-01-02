# Save Your Season — league expansion handoff

## START HERE — P3A proposal awaiting the owner (Claude, 2027-01-02)

Main is `a44af45`. Measurement only: no game file changed.

- **Findings and proposal:** [P3A-POSITIONS-PROPOSAL.md](tools/league-expansion/P3A-POSITIONS-PROPOSAL.md). Of 109 players without an exact position: 42 exact roles, 15 wrong broad positions, 52 left as cover.
- **The owner chose P3A before the academy work.** His tuning notes will come later; do not retune P2A before then.

**Exact next step:** get his answers. Change nothing before that.

## Previous START HERE — P2D published, P2 complete (Claude, 2027-01-02)

Main is `a44af45`. The owner approved this release. **No release is waiting.**

- **Live:** first-summer help for promoted Premier League and La Liga clubs; Portuguese and Dutch clubs replace sold players; a 15% cap on those two leagues' yearly budget totals. Details: [P2D-RECRUITMENT-PROPOSAL.md](tools/league-expansion/P2D-RECRUITMENT-PROPOSAL.md).
- **Checked:** quick 80 of 80 and browser 4 of 4 on the release copy; long 3 of 3 on the branch with the same game files. On saveyourseason.com the new files load and a new Arsenal career opens.
- **Known gap:** the cap does not cover the league the manager is in. Dutch totals reached about 31% above approved in the Ajax career.

**Exact next step:** the owner's tuning notes (P2A champions, injuries, big-five money and so on), then the approved academy work (start of P4B): measure, propose, then build on approval. Publishing always needs his separate approval.

## Previous START HERE — P2C published (Claude, 2027-01-01)

Main is `f5de892`, published with explicit owner approval and merged here. Pages run 53237112348 passed. Live check: a career saved before the release reopened; a new Ajax career opened and entered the January window.

- **Built:** Portuguese and Dutch clubs outside the managed league get yearly budgets by the managed rule, and all of them get yearly wage limits, from each career's next season. Details and results: [P2C-BUDGETS-PROPOSAL.md](tools/league-expansion/P2C-BUDGETS-PROPOSAL.md).
- **Saves:** `opening.expansionFinances` (optional, no save version change).
- **Game files:** `budgets.js`, `calendar.js`, `transfer-offers.js`, `p2-opening-catalogue.js`, `world-season.js`, `career-clubs.js`, `career.html`, `index.html` (script versions `p2c`).
- **Checks:** quick 79 of 79 (one script label in a release check updated and rerun), long 3 of 3, browser 4 of 4; quick 79 of 79 and browser 4 of 4 again on the exact release files.
- **For the owner's tuning notes:** big five leagues have about twice the January money when he does not manage there (three of them also in summer). Left alone by his decision.
- **Test note:** a new career draws some random numbers while it loads, before a test sets its seed. Seed `Math.random` first if a test must repeat exactly.
- **The owner will send P2A tuning notes when P2 is finished.** Do not retune P2A before then.

**Exact next step:** P2D (computer recruitment): investigate and propose first, once the owner says go. Two leads are already listed there: weak newly promoted Premier League clubs (from P2A) and the slow slide of the Portuguese and Dutch leagues (from P2C).

## Previous START HERE — P2B published (Claude, 2027-01-01)

Main is `03c6353`, published with explicit owner approval and merged here. Pages run 53225212146 passed. Live check: a new Benfica career in Realistic mode played its first match; a career saved before the release reopened.

- **Built:** Portuguese and Dutch cards and Portuguese fouls in Realistic league matches (from the next match), and corrected yellow-card bans for UEFA, Portugal and the Netherlands (new careers now, existing careers from their next season). Injuries unchanged by owner decision. Details: [P2B-DISCIPLINE-PROPOSAL.md](tools/league-expansion/P2B-DISCIPLINE-PROPOSAL.md).
- **Saves:** `opening.suspensionRules` (optional, no save version change). Retune by adding version 2, never by editing version 1.
- **Game files:** `career-availability.js`, `world-season.js`, `career-clubs.js`, `matchday-model.js`, `calendar.js`, `career.html`, `index.html` (script versions `p2b`).
- **Checks:** quick 78 of 78, long 3 of 3, browser 4 of 4; quick 78 of 78 and browser 4 of 4 again on the exact release files.
- **P1C seen working:** scheduled run on 2 January 00:09 UTC published new results as `130ec8c` without help.
- **To confirm later:** the 2026/27 Portuguese regulation (article 164) could not be opened; 5, 9, 12, 14 is from a 2025 press report.
- **The owner will send P2A tuning notes when P2 is finished.** Do not retune P2A before then. He was told injuries are fewer and shorter than real life in every league and may include that.

**Exact next step:** P2C (follow-on budgets): investigate and propose first, once the owner says go.

## Previous START HERE — P2A published; owner is drafting tuning notes (Claude, 2027-01-01)

Main is `7a63c92`, published with explicit owner approval and merged here. Pages run 53218457596 passed. Live check: a career saved before the release reopened; a new Arsenal career played its next match.

- **Built:** a strength value per league in the managed match engine (league matches only), stronger background Premier League and Serie A from the second season, goals held. Existing careers switch at their next season. Values, results and misses: [P2A-BALANCE-PROPOSAL.md](tools/league-expansion/P2A-BALANCE-PROPOSAL.md).
- **Saves:** `opening.balanceVersion` (optional, no save version change). Retune by adding version 2 in `leagueBalanceVersions`; never edit version 1.
- **Game files:** `match-model.js`, `calendar.js`, `match-management.js`, `world-season.js`, `career-clubs.js`, `career.html`, `index.html` (script versions `p2a`).
- **Checks:** quick 77 of 77 on the final values, long 3 of 3, browser 4 of 4. On the release files: browser 4 of 4, quick 74 of 77. The three others (`verify-a4a`, `verify-a5-draft`, `verify-a5-mls-additions`) fail identically on the previous main, because their updated test files are only on this branch. They pass with those files.
- **Known misses:** Premier League champions average slightly low, kept so that promoted clubs do not collapse. Weak promoted clubs are noted under P2D.
- **P1 follow-ups still open (read only):** see the P1C section below.

**Exact next step:** wait for the owner's tuning notes. Any retune is version 2 and needs his approval. Otherwise propose starting P2B (Portuguese and Dutch cards, fouls and injuries): investigate first.

## Previous START HERE — P1C published; P1 is done apart from follow-up checks (Claude, 2027-01-01)

Main is `80256a9`, published with explicit owner approval and merged here. No known broken checks. Nothing half-built.

- **Built with owner approval:** every scheduled refresh except the weekly player-data job also updates all league results, with retries and one commit. Report, limits, file list: [P1C-REFRESH-PROPOSAL.md](tools/league-expansion/P1C-REFRESH-PROPOSAL.md).
- **Championship results of 1 January** were added by an approved manual run.
- **Checks:** new `verify-refresh-results.mjs`; quick suite 76 of 76. Fixed on the way: the live-site check cancelled its own builds. No game file changed, so no long or browser run.
- **First run on main:** 53194582315, started by hand with owner approval, passed in 19 seconds: nine leagues read, no past fixture without a result, nothing new to publish, live files confirmed.
- **Still to check (read only):** the first run that publishes new results through the shared step; the first scheduled runs; the first weekly player-data retry (due 12:37 UTC, 2 January).

**Exact next step:** P2A, competitive balance. Measure first, across all nine playable leagues, then propose. Change no coefficient without owner approval.

## Previous START HERE — P1B published; next is P1C (Claude, 2027-01-01)

Main is `36ec326`, published with explicit owner approval and merged here. No known broken checks. Nothing half-built.

- **Built with owner approval, existing careers included:** computer clubs bid, buy and borrow only while their own league's window is open. Spain closes on 1 February and the summer label is right. Report, limits, file list: [P1B-WINDOWS-PROPOSAL.md](tools/league-expansion/P1B-WINDOWS-PROPOSAL.md).
- **MLS is not checked** until it publishes its 2027 dates (owner decision). Add them to `transferWindowDates` then. The Monday watch looks for them.
- **Checks:** quick 75 of 75, long 3 of 3, browser 4 of 4; 15 checks again on the exact release files; Pages run 53191632832 passed.
- **P1A first live run read:** scheduled run 53190517359 on `6a45c20` passed: 208 of 208 squads, 0 for review, 31 MLS items in the report only, 10 source requests (2 extra), ledger unchanged. Still unseen: a real Portuguese or Dutch move, and whether the owner's alert watcher picks up the new IDs.
- **Seen for P1C:** still no scheduled run of `refresh-background-leagues.yml` at 19:55 UTC on 1 January.

**Exact next step:** P1C, refresh reliability: find out why `refresh-background-leagues.yml` has had no scheduled run, and check the first weekly retry (due 12:37 UTC, 2 January). Investigate and propose first; start no publishing workflow without approval. Then P2A.

## Previous START HERE — P1A published; read its first run (Claude, 2027-01-01)

Main is `6a45c20`, published with explicit owner approval and merged here with Codex's visual fixes. No known broken checks. Nothing half-built.

- **Live:** the January sync also watches all 36 Portuguese and Dutch squads. Every item goes to the owner; none enters the ledger by itself. Approved moves for these players no longer stop the sync. Report, limits and switch-off (`EXPANSION_WATCH`): [P1A-SYNC-PLAN.md](tools/league-expansion/P1A-SYNC-PLAN.md).
- **Checks:** quick suite 74 of 74 on the combined code; 13 sync checks on the exact release files; Pages run 53186122680 passed and saveyourseason.com opens. No game file changed in this release.
- **Owner decisions:** watch first; consider automatic permanent and free moves only after several real ones have matched; loans and returns stay with him. Bamba and Kaba at Gil Vicente are rejected namesakes.
- **Not yet seen:** a run of the new workflow, real source replies for these clubs, and whether the owner's alert watcher (not in his Claude scheduled tasks) picks up IDs starting `registration:`, `arrival:` or `squad:`.
- **Seen for P1C:** no scheduled run of `refresh-background-leagues.yml` by 19:14 UTC on 1 January; no scheduled January sync since 06:50 UTC.

**Exact next step:** read the first scheduled `refresh-live-squads.yml` run on `6a45c20` or later. Expect a line starting `Portugal and Netherlands watch: 208/208 squads` and no `::warning::`. Then P1B, receiving-club registration windows: investigate and propose first. P1C checks alongside.

## Previous START HERE — Owner-approved consolidation roadmap (Codex, 2027-01-01)

**Active plan:** [CONSOLIDATION_ROADMAP.md](CONSOLIDATION_ROADMAP.md). The owner approved this direction after the strictly read-only post-expansion audit. It takes precedence over older next-step instructions below and the B/C checklist ordering. Claude can implement/test each scoped item; Codex can independently review and audit when requested. All tasks are model-agnostic.

- **Next actionable step: P1A** — read AGENTS.md and the roadmap, fetch current branch/main, inspect current January sync, existing inactive branch tools, real scheduled logs and propose a verified Portuguese/Dutch monitoring/activation plan. Dry-run only; do not activate live monitoring, write real events or change schedules without separate approval. Then P1B receiving-club registration windows and P1C refresh reliability.
- **MLS stays background/recruitment only until at least 19 February 2027**, the Sprint Season opener; waiting is not a guarantee of squad/contract readiness. C3 is deferred until squads, official rules, acceptance and explicit owner approval are in place. Continue research/monitoring earlier, and complete real MLS Sprint playoff ingestion before 8 May as source evidence becomes available even if MLS remains unplayable.
- Consolidate the nine playable leagues: P2 realism and recruitment, P3 data quality, P4 long-term stability/regressions; P5 MLS readiness. See roadmap for code evidence, severity, acceptance criteria and approval gates. Preserve approved ratings/values/budgets, position fix, 45 summer step-up ceiling, fixed Portuguese/Dutch membership, existing visuals and pinned old saves.
- Audit baseline: main `d34cd6c`, branch `eb23247` before this documentation checkpoint; original baseline `d8ca62f`, pre-release `716a60c`. The audit established no critical defect; it did find actionable live-sync, receiver-window, MLS academy and other parity gaps. The roadmap distinguishes direct source/in-memory checks from historical CI and full-career tests not independently rerun. No gameplay changes were made in this documentation checkpoint; no tests were rerun because only Markdown changed.
- Recheck schedule and retry status from the previous handoff below (background refresh schedule and weekly player-data retry). Never dispatch a potentially publishing workflow without approval.
- Branch only; **do not merge/publish to main without explicit approval for that release**. Report and preserve dirty or concurrent work; fetch before pushing, never force-push, and update this handoff at each checkpoint. The approval is for this roadmap/handoff, not implementation or publishing unrelated unfinished work.

## Previous START HERE — Handoff to Codex; nothing half-built (Claude, 2027-01-01)

Main is `d34cd6c`. Phase C1 (`4225d1d`) and the weekly refresh retry (`d34cd6c`) were published with explicit owner approval. Scheduled refreshes may have added data commits since. No known broken checks.

**Differences between the branch and main:** seven older January tool files (left off main on purpose, listed in the next section), three test files (`a5-rehearsal.cjs`, `build-a4a.cjs`, `verify-a4a.cjs`, see below), `run-checks.sh`, and this handoff, `AGENTS.md` and `PHASE_B_C_TODO.md`. None of them changes the game.

**Owner rules still in force**
- Ask for approval before publishing anything to main, every time. Say exactly what will be published.
- Existing careers keep working on seven, nine or ten leagues. Never lower save versions or weaken tests.
- Official sources for league rules. Label assumptions.
- Fetch before pushing, never force-push, check for conflict markers, update this file at each checkpoint.
- Short, plain replies. He is usually on his phone.

**Owner decisions already made (do not reopen)**
- Summer transfer limit stays at 45, for existing careers too.
- The position fix applies to existing careers.
- Relegated Portuguese and Dutch clubs stay up, with a notice.
- If C1 breaks, use the switch-off in [PHASE-C1-RELEASE.md](tools/league-expansion/PHASE-C1-RELEASE.md). Do not roll back the release: older code refuses version 10 saves.

**Next steps, in order**
1. Check that `refresh-background-leagues.yml` has had a run with event `schedule`. By 16:59 UTC on 1 January it had three, all started by hand. GitHub runs this repository's hourly schedules every 5 to 9 hours. If there is none by 2 January, look into it.
2. Check the first daily retry of `refresh-simulation-data.yml` (planned 12:37 UTC, 2 January). The last run passed, so it should say `Refresh due: false` and stop.
3. Ask the owner what to do next. The planned phase is C3, MLS playable: research and a proposal with his decisions first, no build before approval.
4. Before 8 May 2027: read real MLS Sprint playoff results, once ESPN lists them.

**Open, no date**
- January squad sync does not cover Portuguese, Dutch or MLS clubs. The unfinished tools are the seven branch-only files. Switching them on needs owner approval.
- 109 outfield players have only a broad position. List: `tools/league-expansion/lineup-position-evidence.json`.
- Managed Portuguese and Dutch champions finish on about 71 to 77 points, against 82 to 85 in real life. Not tuned.
- Safari, Firefox and a real phone have not been tested.

**Running outside the repository:** a Claude scheduled task, "MLS rules and fixtures watch", runs on Mondays at 09:35 Eastern in the owner's Claude account. It reports to him and changes nothing. Codex cannot see it; he will pass on anything that matters.

**Tests:** `tools/league-expansion/run-checks.sh quick|long|browser|all` sets up the older copies of main it compares with. It needs a full clone, Node 22 and, for `browser`, Playwright with Chromium. Results on 1 January 2027, with that day's refreshed player data: quick 71 of 71, long 3 of 3, browser 4 of 4. The long and browser runs came before the test-only change below.

**Test fix made during this handoff:** the 17:01 UTC player-data refresh moved seven players' potential by one point, as real minutes are meant to. That broke three audit replays (`verify-a4a`, `verify-a5-draft`, `verify-a5-mls-additions`), whose approved figures were made from earlier data. `auditCheckout` in `a5-rehearsal.cjs` now gives those replays the player data from `4225d1d`. All other tests still read today's data. Main has the old test files, so the three fail there; the game is not affected.

## Previous START HERE — Phase C1 published (Claude, 2027-01-01)

Published with explicit owner approval. Main was `269c1aa` before it. No known broken checks.

- **Verified after release:** Pages deployed `4225d1d`; refresh run 53169414057, started by hand, passed with its cup step; on saveyourseason.com a new Rio Ave career opened with its squad and real fixtures. Old careers were checked in Chrome on the exact release files before publishing, not on the live address (no old save was available there).

- **Left off main, as before:** the older January tools and ledger changes that the approval did not cover (`january-release-data.mjs`, `january-transfer-*.mjs`, `monitor-january-rosters.mjs`, two `verify-a5-january-*` tests, the draft ledger).

- **Built, owner approved:** Liga Portugal and Eredivisie playable in new careers, both cups, save version 10. Report, limits, publishing plan and switch-off: [PHASE-C1-RELEASE.md](tools/league-expansion/PHASE-C1-RELEASE.md).
- **Position fix (approved for existing careers too):** `scouting/expansion-positions.js`, read by `team-sheet.js`. It raised step-up transfers from 32 to 52 in the test summer, so `transfer-offers.js` now holds all computer-club routes to the tested limit of 45.
- **Comparison tests** use `overlay-position-fix.cjs` to add that fix and limit to older main copies.
- **Main files:** `league-world.js`, `career-clubs.js`, `world-season.js`, `career-league.js`, `p2-opening-catalogue.js`, `market-expansion-policy.js`, `budgets.js`, `domestic-cups.js`, `pinned-cup-data.js`, `refresh-pinned-cups.mjs`, `calendar.js`, and the `verify-pinned-*` tests.

- **Squads:** all 36 clubs open. `pinned-squad-additions.js` adds three approved players in squad version `p2-market-expansion-v4-pinned`. The January tools and sync guard read it. Background scoring is still fitted to the squads before it, so older careers' rates do not move.
- **Weekly player data, daily retry (published with owner approval):** `refresh-simulation-data.yml` checks again each day after a failed run, until one passes. Test: `python3 tools/verify-weekly-retry.py`. The 29 December run failed because the source's `gw17.csv` was missing; a run by hand on 1 January passed.

**Exact next step:** check that the scheduled background refresh has run, including its cup step. The owner keeps the transfer limit at 45. Open: 109 players without an exact role. Real MLS Sprint playoff results are still needed before 8 May 2027.

## Team sheet jersey colours — isolated UI fix (2027-01-01)

- Published with owner approval on 2027-01-01 at `9a7645a`; scoped release from `fix/team-sheet-club-colors`. Outfield pitch shirts use the exact primary colour from `clubBranding`, with luminance-based black/white role text. Goalkeeper, cover-role (blue), and out-of-role (amber) indicators retain their existing colours. No save or simulation changes.
- Changed `club-branding.js`, `career.html` (including cache suffix), and `verify-team-sheet-colors.cjs`. Node regression passed for all 208 registered club palettes, including 4.5:1 minimum text contrast and status-style checks. Full browser verification not performed: local Chromium executable unavailable.
- Verified on saveyourseason.com: existing Arsenal career opened; the new cache-versioned asset was served, all ten outfield markers computed to #EF0107 with black role text, and the goalkeeper retained yellow. No lineup changes made. Other clubs tested by the Node regression, not individually in the live browser. Expansion work and existing career versions are unchanged.

## Club colour accents — scoped UI candidate (2027-01-01)

- Published to main with owner approval on 2027-01-01 at `90865f4` from `fix/club-color-accents`. Seven changes: managed domestic/world/European table highlights, squad heading, cup bracket outline, selected lineup players, two-club match statistics, scoring-club goal animations and commentary. Existing green navigation, fitness, discipline, results and qualification marks remain unchanged. Primary hex for fills; contrast-adjusted tints for text/outlines; away secondary colour or patterned segment only for similar match-stat colours. No changes to simulation, save fields, club palettes or expansion data.
- Files: `club-branding.js`, `touchline.css`, `touchline-ui.js`, `matchday-ui.js`, `career.html` (cache suffixes), `verify-team-sheet-colors.cjs`, new `verify-club-color-accents.cjs`. Both Node tests passed (208 palettes, contrast, match-stat sides/shares/clashes, goal feed and both scoring sides); changed scripts pass syntax checks. Full live and mobile browser verification still outstanding because local Chromium executable is unavailable. GitHub main verified identical to the release branch and all four cache suffixes confirmed. No Pages workflow run visible yet; browser access to an existing save and the public asset was blocked by browser policy, so live visual/deployment verification remains outstanding.

## Managed league table footer — scoped UI candidate (2027-01-01)

- Published to main with owner approval from `fix/standings-footer` at `6a6eee7` on 2027-01-01. Managed-league standings now appear immediately beneath the title and tabs, followed by the colour key, league rules and season/update note, before latest results. The managed-club legend key uses the existing club accent, matching the highlighted row. No data or logic changes; World view unchanged.
- Changed `career.html`, `touchline.css` and `verify-club-color-accents.cjs` (new cache suffix and legend check). HTML parser confirmed the element order; jersey and club accent Node tests pass for 208 palettes. Browser/mobile visual check outstanding. Main verified: element order and cache suffix correct. Live Pages deployment and mobile appearance not independently verified.

## Standings highlight cleanup — scoped UI candidate (2027-01-01)

- Owner approved publication from `fix/standings-cleanup` on 2027-01-01. Removed the redundant inner managed-club stripe from managed, World and European tables. Kept the club-tinted row and bold text, rank/qualification/relegation indicators, and bold points; removed the separate points-cell background in the managed table. Owner confirmed the preceding footer release is live. No data or logic changes.
- Changed `touchline.css`, `career.html` cache suffix and `verify-club-color-accents.cjs`. Both Node UI regression tests passed for 208 palettes, including stripe removal and transparent points cell. Browser visual check outstanding. Next: verify the live Pages deployment and appearance.

## Standings legend cleanup — scoped UI candidate (2027-01-01)

- Owner approved publication from `fix/standings-legend` on 2027-01-01. Removed the Your club key (the redundant inner stripe was removed in the preceding approved release `d1e58d8`). Qualification and relegation legend entries, club-tinted row, bold text and rank stripes unchanged. Removed unused legend CSS and bumped the cache suffix. Both Node UI regression tests passed for 208 palettes. Live appearance not independently verified; check Pages deployment.

## Latest results spacing — scoped UI candidate (2027-01-01)

- Owner approved publication from `fix/latest-results-spacing` on 2027-01-01. Grouped Latest results, its list and completed-match selector in a compact section with .6rem gap and zero heading margin. Empty result list is hidden with `:empty`, eliminating the extra grid gap; populated results and selector retain existing IDs and behavior. Only `career.html` inline styles/markup changed. HTML parser layout check and both club-colour Node regressions passed. Browser/mobile visual check outstanding; verify after Pages deployment.

## Team sheet ordering and mobile controls — scoped UI candidate (2027-01-01)

- Owner approved publication from `fix/team-sheet-layout` on 2027-01-01. Starting XI is now immediately below the compact formation/lineup controls; role metrics and lineup feedback below the pitch, captaincy, saved setups and tactics below the XI/bench/reserves. Mobile controls form an aligned two-column grid with matching minimum heights and consistent gaps; Save spans both columns if rotation is hidden. Desktop keeps the existing toolbar behavior. All controls and IDs retained; no runtime logic, save, or gameplay changes.
- Only `career.html` inline markup/CSS and this handoff changed. HTML parser verified new element order, control IDs and responsive styles; both club-colour Node regressions passed. Browser/mobile visual check outstanding; verify after Pages deployment.

## Formation control alignment — scoped UI candidate (2027-01-01)

- Owner approved publication from `fix/formation-control-alignment` on 2027-01-01. Owner screenshot showed the native iPhone formation picker shorter than lineup buttons. Mobile toolbar now has equal columns and explicit 2.75rem control heights; native select functionality retained with WebKit appearance reset and a CSS chevron. Formation label remains accessible, visually hidden in the mobile layout (visible on desktop). No gameplay/logic changes.
- Only `career.html` inline CSS and label markup changed. Both club-colour Node regressions and static layout/style checks passed. Actual Safari appearance still requires owner confirmation after Pages deployment.

## World standings and career image controls — scoped UI candidate (2027-01-01)

- Owner approved publication from `fix/world-review-layout` on 2027-01-01. World standings now precede the overview cards, detail links and qualification/relegation rules. League/season filters, data-availability status and the MLS table selector remain above the standings. Career history image-format label, selector and download button use a compact full-width vertical mobile grid; selector retains native functionality with WebKit appearance reset and CSS chevron. Desktop remains flexible. No data, save or export-image logic changes.
- Only `career.html` inline HTML/CSS and this handoff changed. Both club-colour Node regressions and HTML parser ordering/accessibility/control style checks passed. Actual mobile Safari visual verification outstanding after Pages deployment.

## Previous START HERE — Phase C1 proposal awaiting the owner (Claude, 2027-01-01)

Main is unchanged at `269c1aa`. Research and plan only: no runtime file changed.

- **Proposal:** [PHASE-C1-PROPOSAL.md](tools/league-expansion/PHASE-C1-PROPOSAL.md). Liga Portugal and Eredivisie playable in new careers, both cups, save version 10. Five owner decisions at the end.
- **Live fault found, not fixed:** 934 of 935 Portuguese and Dutch players have only a broad position, so the match engine plays every affected outfield player out of position at 80% of his ability. It affects these clubs in detailed European matches, and signings from them. MLS rows use the same labels. Changing existing careers needs the owner's decision.
- **Checked:** no scheduled run of the background refresh yet at 14:37 UTC (two manual runs passed); ESPN lists no Sprint playoff fixtures; MLS has not confirmed level two-leg ties or who hosts the second leg (2027/28 only; Sprint playoffs are single matches).
- **Files:** `PHASE-C1-PROPOSAL.md`, `PHASE_B_C_TODO.md`, `HANDOFF.md`.

**Exact next step:** get the owner's answers. Build nothing before that. Then follow the proposal's build order, starting with detailed positions. Real Sprint playoff results are still needed before 8 May 2027.

## Previous START HERE — MLS PUBLISHED; Phase B leagues are all live (Claude, 2027-01-01)

Main is `269c1aa`, published with explicit owner approval and merged here. No known broken checks.

- **Live:** new careers track ten leagues, including MLS, on save version 9. Existing careers keep seven or nine.
- **Verified on saveyourseason.com:** a nine-league career made before this release opened unchanged without MLS; a new career reopened and showed the MLS page.
- **Refresh:** run 53150221134, started by hand, passed and confirmed both served data files. GitHub runs this repository's hourly schedules only every 5 to 9 hours, so a late first scheduled run is normal. Check that one has happened.
- **Do not roll back the whole release.** Use the tested switch-off in [PHASE-B4-MLS.md](tools/league-expansion/PHASE-B4-MLS.md).
- **January comparison (tested 2027-01-01 09:00 ET, nothing switched on):** live sync runs 53086093453 (six held) and 53102958920 (none held) passed; five owner-reviewed moves are live, none involving a new-league club, and no move was confirmed automatically. The same-day new-league monitor read 208 of 208 squads and flagged 34: no confirmed Portuguese or Dutch move. Mohamed Bamba (Lorient) and Mohamed Kaba (Lecce) are listed at Gil Vicente and still at their old clubs; Anisse Saidi is a known B-team loan; the other 31 are MLS, incomplete until 2027 squads are listed. So confirmation is still untested on a real move. Recheck when one appears; ask the owner before switching it on.
- **Left off main, as before:** the older January tools and ledger changes that the approval did not cover.

**Exact next step:** support real Sprint playoff results before 8 May 2027, once ESPN lists them, and replace any rule MLS confirms. Then ask the owner about Phase C. Open owner decision: first-season strength scale in the original seven leagues.

## Previous START HERE — MLS (B4) built on the branch (Claude, 2027-01-01)

Main is unchanged at `46db040`. No known broken checks.

- **Built:** MLS as a background league for new careers only, save version 9. Report, limits, release notes and switch-off: [PHASE-B4-MLS.md](tools/league-expansion/PHASE-B4-MLS.md).
- **Runtime files:** new `mls-competition.js`, `mls-data.js`; changed `league-world.js`, `world-season.js`, `career-clubs.js`, `calendar.js`, `world-browser.js`, `career-records.js`, `club-squads.js`, `career.html`, `index.html`. Also `refresh-mls.mjs` and both workflows.
- **Tests:** new `verify-mls.cjs`, `verify-mls-browser.py` and shared `background-career-harness.cjs`. Nine-league careers are compared with `46db040`.
- **Refresh:** check whether the hourly Portugal and Netherlands refresh has run on its own schedule.

**Exact next step:** ask the owner to approve publishing MLS. Before that, merge main, run `node refresh-mls.mjs`, recheck MLS's undecided rules and rerun the checks. Real Sprint playoff results must be supported before 8 May 2027.

## Previous START HERE — MLS (B4) proposal (Claude, 2027-01-01)

Main is unchanged at `46db040`. No runtime file changed in this checkpoint and no known broken checks.

- **Proposal:** [PHASE-B4-PROPOSAL.md](tools/league-expansion/PHASE-B4-PROPOSAL.md). Real 2027 Sprint Season and playoffs, then the official 2027/28 format. New careers only, save version 9.
- **Correction:** conferences exist only in the Sprint Season. From 2027/28 MLS uses one table and five divisions.
- **Files:** `PHASE-B4-PROPOSAL.md`, `model-mls-schedule.cjs` (feasibility check, not game code), `PHASE_B_C_TODO.md`, `HANDOFF.md`.
- **Refresh:** no scheduled run of the Portugal and Netherlands refresh had appeared at the last check; only the manual run. Check again.

**Exact next step:** get the owner's answer. Write no adapter and no save version 9 before it. Recheck MLS's undecided rules (tied series, second-leg host, Sprint playoff dates) before building and again before release.

## Previous START HERE — Portugal and Netherlands PUBLISHED (Claude, 2027-01-01)

Main is `46db040`, published with explicit owner approval and merged here. No known broken checks.

- **Live:** new careers simulate Liga Portugal and Eredivisie and use save version 8. Existing careers keep seven leagues and version 7. Transfer rounds are faster in long careers.
- **Verified on saveyourseason.com** in a Chromium cloud browser: new career, reopening it, nine leagues in World, real Eredivisie table. No old career existed in that browser, so the owner should open one.
- **Refresh:** run 53139124622, started by hand, passed and confirmed the served data. It now runs hourly at minute 49; check the first scheduled run.
- **Do not roll back the whole release.** Use the tested switch-off in [PHASE-B5-RELEASE.md](tools/league-expansion/PHASE-B5-RELEASE.md).
- **Left off main because the approval did not cover them:** six older January tools in `tools/league-expansion/` (`january-release-data.mjs`, `january-transfer-evidence.mjs`, `january-transfer-ledger.mjs`, `monitor-january-rosters.mjs`, `verify-a5-january-ledger.mjs`, `verify-a5-january-rosters.mjs`) and `data/market-candidates/expansion-a5-january-ledger.json`.
- **Branch checks** now compare with `0bcd2ce`, the last main before this release, using current live data.

**Exact next step:** B4. Research the MLS Sprint Season, the 2027/28 calendar, conferences, uneven schedules and playoffs from official sources, and give the owner a timeline proposal before writing an adapter. Open owner decision: first-season strength scale in the original seven leagues.

## Previous START HERE — Phase B release candidate ready, NOT published (Claude, 2027-01-01)

Live main is `0bcd2ce` (owner-reviewed January moves) and is merged here. No known broken checks.

- **Ready:** Liga Portugal and Eredivisie background leagues with European places, B1 to B3 and B5. Report, exact file list, publishing plan and switch-off: [PHASE-B5-RELEASE.md](tools/league-expansion/PHASE-B5-RELEASE.md). MLS (B4) is not started.
- **B5 changes:** reviewed-rating strength and exponent 4.5 for the two new leagues only; faster academy transfer lookup for all careers with identical saves; prepared hourly refresh workflow; two January tests corrected.
- **January:** the first scheduled sync (53102958920) passed: 142 squads, five confirmed, none held.
- **CI baseline:** the branch checks compare with the last merged main. After Phase B is published, pin that baseline to the main commit before the release.

**Exact next step:** get the owner's explicit approval to publish, then follow the publishing plan. Without it, change nothing on main. After that, B4 (MLS research and proposal). Separate open decision: first-season strength scale in the original leagues.

## Previous START HERE — Phase B3 complete on the branch, not published (Claude, 2027-01-01)

Production is unchanged at main `393011b`. No known broken checks.

- **B3:** [PHASE-B3-EUROPE.md](tools/league-expansion/PHASE-B3-EUROPE.md). In new careers, Portuguese and Dutch league positions decide European places, and performance spots rank seven countries. Owner approved. Existing careers keep the five-country rules and still match live main exactly after a full season and summer.
- **Files:** `european-qualification.js`, `european-performance.js`, `champions-league.js` (no false "records unavailable" note for leagues without simulated cups), `world-browser.js`, `career.html`, both `verify-background-leagues` tests, `PHASE-B3-EUROPE.md`, `PHASE-B3-PROPOSAL.md`, `PHASE_B_C_TODO.md`, `HANDOFF.md`.
- **For B5:** both countries' European results and later champions' points run below real levels. Do not add a bonus to hide it.
- **Before any release:** a scheduled refresh for `background-league-data.js` (owner approval), UEFA's 2027/28 regulations rechecked, and the rollback limit for version 8 careers.

**Exact next step:** B4, MLS. Research the 2027 Sprint Season, the move to a 2027/28 split-year season, conferences, uneven schedules and playoffs from official sources, then give the owner a timeline proposal before writing any adapter. The alternative is to prepare a separate Portugal and Netherlands release (B5) first; the checklist allows it. Also read the first *scheduled* January sync run.

## Previous START HERE — Phase B3 proposal awaiting the owner (Claude, 2027-01-01)

Production is unchanged at main `393011b`. B2 is complete on the branch (next section). No runtime file changed in this checkpoint and no known broken checks.

- **B3 proposal:** [PHASE-B3-PROPOSAL.md](tools/league-expansion/PHASE-B3-PROPOSAL.md). Three choices: places by league position (Portugal 2/2/1, Netherlands 1/2/1, open places by the existing rule), performance spots ranked over seven countries, and fixed quotas every season. New careers only.
- **Files:** `tools/league-expansion/PHASE-B3-PROPOSAL.md`, `tools/league-expansion/model-european-access.cjs` (read-only model), `PHASE_B_C_TODO.md`, `HANDOFF.md`.
- **January:** the first *scheduled* sync had still not run at 05:22 UTC on 1 January. The approved manual run at 04:05 UTC is the latest.

**Exact next step:** get the owner's answer. If approved, implement B3 behind the pinned league list and prove existing careers unchanged against live main. Do not change `european-qualification.js` or `european-performance.js` before that.

## Previous START HERE — Phase B2 complete on the branch, not published (Claude, 2026-12-31)

Production is unchanged at main `393011b`. No known broken checks.

- **B2:** [PHASE-B2-BACKGROUND.md](tools/league-expansion/PHASE-B2-BACKGROUND.md). New careers simulate Liga Portugal and Eredivisie score-only and show them in World. They use save version 8 with a pinned league list (owner approved). Existing careers stay on version 7 and seven leagues.
- **Proof:** existing careers played through a full season and summer give saves identical to live main; the original seven leagues and managed matches are identical with and without the new leagues; real Chrome acceptance passed.
- **Files:** `league-world.js`, `world-season.js`, `promotion-world.js`, `promotion-playoffs.js`, `continental-rules.js`, `calendar.js`, `career-clubs.js`, `season-save.js`, `world-browser.js`, `career-records.js`, `career.html`, `index.html`, `background-league-data.js`, `refresh-background-leagues.mjs`, `.github/workflows/check-expansion-release.yml`, the two new `verify-background-leagues` tests, and expectation updates in `verify-release.cjs` (definition, cache key), `verify-phase4-acceptance.cjs` (news now covers nine leagues) and `verify-background-openings.mjs`.
- **Before any release:** a scheduled refresh for `background-league-data.js` (owner approval), and note that rolling back after release would lock version 8 careers until the new code returns.

**Exact next step:** B3. Confirm UEFA's own 2027/28 access rules, then give the owner the Portugal and Netherlands access proposal (direct places, how qualifying places are represented, how fixed entrants are displaced, and the European Performance Spot ranking growing from five to seven countries). Change `european-qualification.js` and `european-performance.js` only after approval. Also read the first *scheduled* January run.

## Previous START HERE — Phase B0 and B1 complete, inactive (Claude, 2026-12-31)

Branch only. Production is unchanged at main `393011b`. No known broken checks.

- **January sync checked:** run 53086093453 on main, started by hand with owner approval at 04:05 UTC on 1 January. 142 of 142 squads, 14 transfer-source requests, 0 confirmed, 6 held, nothing published, all checks passed. The same six were held in the rehearsal (names in the next section); the source had no matching move for any of them. New careers dated 1 January start in all seven leagues (Node VM). The first *scheduled* run had not started by then.
- **Comparison with the 208-club dry run:** the live sync confirmed nothing, and its checks cover the original 142 clubs, so the four Portuguese or Dutch review items stay with the owner.
- **Owner decisions:** fixed 18-club membership in both leagues; no Portuguese or Dutch cup in Phase B, with a labelled approximation; existing careers keep their seven leagues.
- **B1:** [PHASE-B1-EUROPE.md](tools/league-expansion/PHASE-B1-EUROPE.md). Verified opening snapshots and refresh script, goal rates from 1,516 real matches, and European places.
- **Files:** `background-league-data.js`, `refresh-background-leagues.mjs` (new, unused by the game), `fixture-refresh.mjs` (one optional setting), `tools/league-expansion/` (`verify-background-openings.mjs`, `fit-background-scoring.cjs`, `background-scoring-evidence.json`, `PHASE-B1-EUROPE.md`, `PHASE-B0-AUDIT.md`), `PHASE_B_C_TODO.md`, `HANDOFF.md`.
- **Checks:** all standalone verifiers passed, including the new one. Bundesliga, Serie A, Ligue 1, Championship and Segunda refreshes gave unchanged data. No local browser test.

**Exact next step:** B2. First pin a league scope in each save and read it before validation, and prove that released and pre-expansion saves open and roll over with exactly seven leagues. Only then connect the two leagues. Propose the save field and version to the owner before writing it, because AGENTS.md requires approval for save format changes. Also read the first scheduled January run.

## Previous START HERE — Phase B0 audited; waiting for the January run and owner decisions (Claude, 2026-12-31)

**UNFINISHED: B0 is not complete and B1 has not begun.** Branch only. Production is unchanged at main `393011b`.

- **January run:** the scheduled run due 00:11 UTC on 1 January had not started at 03:41 UTC. Other scheduled jobs are also hours apart, so GitHub may just be late. It was not started by hand, because in the window it can commit to main.
- **Rehearsal of the same sync** (disconnected copy of main, no API-Football key): 142 of 142 squads, 0 confirmed, 6 held, no failure. Held: Chiedozie Ogbene, Djylian N'Guessan, Marc Domenech, Lorenzo Lucca, Formose Mendy, Hugo López. Three ledger and route verifiers passed, and new careers dated 1 January start in all seven leagues (Node VM, not a browser).
- **Repeat 208-club dry run** dated 1 January: 208 of 208 squads, 35 review items (45 before), no API-Football requests. 31 involve MLS clubs only or an MLS club and an original-league club. The other four are Anisse Saidi, Kevin Paredes (Utrecht, new identity conflict), Mohamed Bamba and Mohamed Kaba. Comparison with the live sync waits for the real run.
- **Audit:** [PHASE-B0-AUDIT.md](tools/league-expansion/PHASE-B0-AUDIT.md) has the baseline, dependency matrix, opening data check, rules and decisions. Main finding: switching on a background league today stops every career past its first summer from opening. Saves need a pinned league scope first.
- **Files:** `tools/league-expansion/PHASE-B0-AUDIT.md`, `tools/league-expansion/probe-phase-b-activation.cjs` (new, read only), `PHASE_B_C_TODO.md`, `HANDOFF.md`.
- **Checks:** 66 standalone verifiers and `tools/phase2/test-weekly-debut.py` passed. Not done: local browser test, live-site check (the sandbox cannot reach it).

**Exact next step:**

1. Read the first scheduled January run. If it failed or a new career does not open, fix that first. Compare its held and confirmed moves with the lists above and take held moves to the owner.
2. Get the owner's three decisions at the end of the audit: relegation, cups, existing careers.
3. Then B1: opening snapshots and refresh scripts for Liga Portugal and Eredivisie, inactive.

## Previous START HERE — Zaragoza and Cartagena squads published (Claude, 2026-12-31)

**PUBLISHED** with explicit owner approval: main `393011b`, Pages run 53058103297; manual pre-window sync run 53058262086 passed. The owner approved the 54 ratings, values, five position fixes and three removals in chat (`boundary-squad-decision.json`, `boundary-squad-proposal.json`).

- **Change:** new careers use immutable version `p2-market-expansion-v3-boundary`; v1, v2 and older versions are untouched and saves stay on theirs. `boundary-squads.js` is generated by `build-boundary-squads.cjs`. The players cannot be bought or sold until their club is in a tracked league. A reviewed real move of one of them replaces his row instead of duplicating him, and the sync guard replays the new version.
- **Files published:** `boundary-squads.js`, `p2-opening-catalogue.js`, `live-squad-model.js`, `live-squad-rosters.mjs`, `career.html`, `.github/workflows/check-expansion-release.yml`, and in `tools/league-expansion/`: `build-boundary-squads.cjs`, `boundary-squad-decision.json`, `verify-boundary-squads.cjs`, `verify-release.cjs`, `verify-release-browser.py`, `a5-rehearsal.cjs`; plus `data/league-expansion/boundary-squad-proposal.json` (input, excluded from Pages).
- **Tested (Node VM):** a 2030 career with Zaragoza promoted, switched to the new version, played a full Segunda season and rollover: 30 to 25 players, no simulated stand-ins. A fresh Real Sociedad career to July 2031: neither club was promoted; both settled at 20 players with two keepers, best elevens 71.6 and 71.0. Saves made on live main reopen to identical state for Arsenal, Real Madrid and AC Milan. Release, January, loans, admission and guard checks and local Chrome acceptance passed.
- **Limits:** eight players have no birth date; Boston Billups may be on loan from Eldense and is treated as Cartagena's.

**Exact next step:**

1. Read the first January sync run (due 00:11 UTC, 1 January 2027). If it failed or a new career does not open, fix that first and do nothing below.
2. **Approved by the owner (testing only, no publishing):** test automatic confirmation for Liga Portugal and Eredivisie on this branch. MLS stays with the owner's review.
   - **DONE:** the tool reads the released data through `january-release-data.mjs` (1,614 players, `p2-market-expansion-v3-boundary`, boundary squads) and refuses to run if the live version changes. The ledger verifier compares it with what a real new career loads. All four January tool verifiers pass.
   - **DONE:** real ESPN dry run dated 31 December: 208 of 208 squads in 6 seconds, 66 review items, no API-Football requests. 48 are MLS. Of 16 Portuguese or Dutch items, 15 are identity conflicts to resolve by hand and one is missing from his club's list. Mohamed Bamba (Lorient) and Mohamed Kaba (Lecce) already appear at Gil Vicente but are still listed at their old clubs.
   - **DONE, owner approved:** the 15 mismatches were ESPN gaps, not game errors. `detectRegistrationChanges` now accepts the reviewed ESPN ID with the exact name when the birth date is blank, and ignores one reviewed ESPN error (Victor Andersson, 334029, 1995-06-24; AIK gives 2004-10-22). Different names or dates still conflict. `exactRegistration` is unchanged, so confirming a move still needs a matching birth date at the new club. Real dry run: 66 review items to 45, and Portuguese/Dutch items 16 to 1 (Anisse Saidi, with Benfica's B team on a loan the release already records). Four January tool verifiers pass.
   - **NEXT:** repeat the dry run after the first January run and compare it with what the live sync confirms and holds.
   - The API-Football key works only in the scheduled main workflow, with two of 24 requests per run set aside for these clubs, so dates and types cannot be tested live from the branch. Report that limit; do not work around it.
   - No main change, live ledger entry, schedule or notification without new approval.


## Phase B / C roadmap — planned (owner requested, 2026-12-31)

New implementation checklist: [PHASE_B_C_TODO.md](PHASE_B_C_TODO.md). Phase B adds background simulation for Liga Portugal, Eredivisie and MLS; Phase C makes those leagues playable after B acceptance. Neither phase is implemented or approved for publication. Before B1, complete B0 and the January acceptance prerequisite in START HERE above. Portugal/Netherlands first; separate MLS calendar/competition adapter; preserve pinned saves and obtain owner rulings on proposed scope changes. This documentation checkpoint changes no gameplay, data, ledger, workflow or production. Next: Claude can pick up B0, then B1. Commit and push checkpoints to `codex/league-expansion` only, with handoff updates and explicit owner approval before publishing each release.

## Long-career speed fix published (Claude, 2026-12-31)

**PUBLISHED** with explicit owner approval: main `82d05ea`, Pages run 53055369469.

- **Multi-season test:** Real Madrid, 2026 to July 2031, computer transfers on, real save and rollover each summer (Node VM, not a browser), on the released expansion and on pre-expansion main `716a60c`. No game crash and no player at two clubs. New-league clubs stayed at 19-31 players with 2+ keepers from summer 2027. Average best-eleven rating, start to end: Portugal 75.1 to 75.0, Netherlands 74.9 to 74.8, MLS 73.2 to 73.5. Save size (raw text) 1.0MB to 2.5MB (0.8 to 2.2 before the expansion). The managed club's contract expiries were switched off for the test; without that, an unmanaged Arsenal ran out of keepers and the game correctly refused to kick off.
- **Slowdown found and fixed:** `cpuMovesFor` re-read the whole career transfer history for every player considered. `transfer-offers.js` now indexes the append-only history; the original predicate still decides. The slowdown predates the expansion.
- **Proof:** same seed and save, old code against new, gave byte-identical saves for the full 2027-28 season (258s to 147s) and for July-August 2030 (570s to 89s). `verify-cpu-move-index.cjs` compares lookups with a full scan. Release, January, loans, admission and publication verifiers and local Chrome acceptance passed.
- **Files published:** `transfer-offers.js`, `career.html` (cache key), `verify-cpu-move-index.cjs`, `.github/workflows/check-expansion-release.yml`.
- **Open bug, not fixed (also before the expansion):** Real Zaragoza and FC Cartagena have empty squads in careers using the reviewed catalogue, because `p2ExternalRoster` returns `[]` and `marketExternalRoster` never reaches `boundaryRosters`. When Real Sociedad or Celta share a division with their reserve side, one replaces the reserves in Segunda with no players and plays with "Simulated" ones. It happened in two of three long expansion runs. Fixing it needs owner-approved ratings for those squads or another agreed approach.

**Exact next step:** read the first January sync run (00:11 UTC, 1 January 2027); then the Zaragoza decision, then automatic confirmation of moves to new-league clubs (not approved).

## January routes with the new leagues: published (Claude, 2026-12-31)

**PUBLISHED** with explicit owner approval: main `94d8076`, Pages run 53042159197 succeeded, and saveyourseason.com serves the new `live-squad-model.js`. Manual sync run 53042326940 passed on the new code and published nothing (pre-window). No live-site browser rerun; Chrome acceptance ran on the same files locally. Lets new careers load confirmed January loans, recalls and MLS moves that the guard (next section) held before this.

- **Now supported:** loans in either direction between playable and Portuguese, Dutch or MLS clubs; permanent moves to and from MLS; recalls of the 83 opening loans to the recorded owner (then a later move); releases. Borrowed players cannot be sold by a recruitment club, go home once through the existing opening-loan return, then trade normally. An undated loan end uses the existing estimated 30 June 2027.
- **Still refused, so the guard holds them:** recall of an opening loan to anyone but its owner, sale of a borrowed player, contract changes at a new-league club, and loans ending after 14 August 2027 (no return clock).
- **Changed:** `live-squad-model.js` (`primaryRouteHeld`), `p2-opening-catalogue.js` (effective record after a move, loan commitments, loan return), `market-expansion-policy.js` (effective row after a confirmed move), `career.html` (three cache keys). The expansion-scoped ledger and its strict rules are unchanged and still empty.
- **Checks passed:** new `verify-january-routes.cjs` (nine routes in one list: one registration, same rating, sale block, save, reload after the public list changes, return, resale; four refusals), also with `--season` through a real rollover; removing any of five code changes makes it fail. Release, live sync, January, loans, admission and publication verifiers passed. Saves made on live main reopen to identical state for Arsenal, Real Madrid and AC Milan. Headless Chrome: full release acceptance, and the Ajax loan that failed before now opens.
- **Limits:** the automatic sync still cannot confirm a move TO a new-league club (no destination roster check), or any MLS player's arrival (not in its player list); those stay in review for the owner. Not tested in Safari or Firefox.
- **Workflows:** the live sync and the branch acceptance workflow now also run `verify-january-routes.cjs`.

**Exact next step:** read the first scheduled January sync run (due 00:11 UTC, 1 January 2027; GitHub may start it late): confirmed moves, held moves and reasons, any failure, and that a new career opens on the published ledger. Bring held moves to the owner; never approve them without him. After that, agree the next scope. Open items: automatic confirmation of moves to new-league clubs (expansion monitoring is not approved), players still held or undated, Safari/Firefox and long multi-season tests.

## January sync guard published (Claude, 2026-12-31)

**PUBLISHED** with explicit owner approval: main `95fc2c2`, exactly the five files below, Pages run 53040391914 succeeded. A manual pre-window sync run (53040618652) on the new code passed and published nothing. The first scheduled run that can act on January moves is 00:11 UTC on 1 January 2027 (GitHub may start it late).

- **Problem it fixes:** a new career replays the confirmed ledger through the released expansion profile. `liveSquadModel.expansionPrefix` throws on loans or recalls between a playable club and a Portuguese, Dutch or MLS club, and on every MLS move. One such event in `live-squad-data.js` stops every NEW career loading. The ledger is empty today, so nothing is broken yet and existing saves are fine. The old checks did not replay the released profile. The archive route can publish arrivals and recalls from Portuguese/Dutch clubs by itself; the opposite direction needs `live-squad-reviewed.json`.
- **Fix:** `loadReleaseReplay` in `live-squad-rosters.mjs` runs the same replay inside `refresh-live-squads.mjs`. A refused move is held in the review output ("New careers cannot load this move yet") and other confirmed moves still publish. `verify-live-squads.cjs` now opens a new career on the real ledger, and new `verify-live-release-replay.mjs` checks the guard against real career loading for nine transfer types; the sync workflow runs both before publishing.
- **Files published (5):** `.github/workflows/refresh-live-squads.yml`, `live-squad-rosters.mjs`, `refresh-live-squads.mjs`, `verify-live-squads.cjs`, `verify-live-release-replay.mjs`. No browser asset, save, rating or ledger change.
- **Checks passed:** both verifiers, live sync, transfer source, request budget and the four January expansion verifiers. The real sync script on invented moves published 3 of 3 before (two would break new careers) and 1 of 3 after. Headless Chrome on main `435a4cc`: full release acceptance passed; a career dated 1 January and one with a safe move open; an Ajax loan event fails to load.
- **Limit:** the guard holds these moves, it does not support them. Showing them needs a runtime change to `expansionPrefix` plus loan-parent and MLS handling, with save tests.

**Superseded:** support for the held routes is now live; see START HERE.

## CODEX: LAUNCH FROM HERE — 2026-12-31 (current authoritative status)

**All five owner-approved expansion releases and the subsequent career settings layout fix are published. No pending publication or unfinished code change from these releases.** Production: https://saveyourseason.com/. Repository: `markfmyerss/save-your-season`. Latest main at this reconciliation: `435a4ccd6c8faa149b2137f8699be4c61fda2a74`. Expansion branch was `147b3f4414c3d33719d066ec680c071d1815486a` before this documentation-only merge; main is now its ancestor. Re-fetch both heads at the next session.

### Published release history (in order)

All six Pages runs below were independently rechecked on 2026-12-31: completed successfully. Full changes, tested commits, checks and verification limits are recorded in the individual sections below.

| Release | Main commit | Branch acceptance CI | Production Pages deployment |
| --- | --- | --- | --- |
| Liga Portugal, Eredivisie and MLS recruitment expansion | `0ac8b8b` | [53024403444](https://github.com/markfmyerss/save-your-season/actions/runs/53024403444) | [53025520936](https://github.com/markfmyerss/save-your-season/actions/runs/53025520936) |
| Home-kit player-card branding for all 66 new clubs | `6a7792e` | [53026605203](https://github.com/markfmyerss/save-your-season/actions/runs/53026605203) | [53027162726](https://github.com/markfmyerss/save-your-season/actions/runs/53027162726) |
| Estimate disclosure in profiles, not Transfer Center search/shortlist | `47213aa` | [53027734520](https://github.com/markfmyerss/save-your-season/actions/runs/53027734520) | [53031393718](https://github.com/markfmyerss/save-your-season/actions/runs/53031393718) |
| Career-wide USD/GBP/EUR display currency at setup | `cca3957` | [53032347844](https://github.com/markfmyerss/save-your-season/actions/runs/53032347844) | [53033090650](https://github.com/markfmyerss/save-your-season/actions/runs/53033090650) |
| Cavan Sullivan primary RM/RW, secondary LM/LW | `59c360b` | [53036061853](https://github.com/markfmyerss/save-your-season/actions/runs/53036061853) | [53036449783](https://github.com/markfmyerss/save-your-season/actions/runs/53036449783) |
| Career settings aligned card heights | `435a4cc` | [53038942288](https://github.com/markfmyerss/save-your-season/actions/runs/53038942288) | [53039163452](https://github.com/markfmyerss/save-your-season/actions/runs/53039163452) |

### Current production rules

- Seven playable leagues / 142 playable clubs; Liga Portugal (18), Eredivisie (18) and MLS (30) are **recruitment-only**, not additional playable careers. 1,614 expansion records, 1,531 recruitable, 83 held; approved transfer pathways and budgets enabled. Draft inputs remain excluded from Pages.
- New careers use **`p2-market-expansion-v2-positions`**; the previous `p2-market-expansion-v1` and earlier catalogues remain immutable for existing saves. Cavan Sullivan's corrected roles apply only to new careers; 77 OVR, 89 POT and €25m valuation remain unchanged.
- Currency is selected once at career launch (GBP/USD/EUR, league default preselected), persisted in optional v7 `displayCurrency`; transfers, values, wages and budgets use the selected denomination. Fixed exchange references and internal GBP calculations are unchanged. Old saves retain legacy currency behavior.
- No estimate suffix on compact search/shortlist player cards; individual player profiles retain disclosure. All 66 new clubs have home-kit-inspired branding and crest fallbacks.
- Original seven-league January live-squad sync remains active, with the held-candidate review path; expansion monitoring/automated transfer intake is **not approved** and the expansion ledger ships empty. Do not treat older test candidates as real: output starting with TEST is synthetic, and the four previously identified test candidates (including unlabeled entries from older runs) are not actionable.

### Published visual polish — career settings

Owner requested aligned card heights. Updated the shared settings grid to stretch cards within each two-column row, with internal content aligned at the top; the single-column mobile layout remains content-sized. Bumped both HTML stylesheet cache keys to v3. No settings controls, defaults, simulation or save behavior changed. Branch acceptance CI 53038942288 passed, including Chromium on the built artifact. Owner explicitly approved publication; main commit 435a4ccd6c8faa149b2137f8699be4c61fda2a74 contains only the three CSS/HTML changes, byte-identical to the tested branch files. Production Pages run 53039163452 succeeded. Direct custom-domain access and local Chrome launch were unavailable in this environment, so the live asset bytes and live visual rendering were not independently verified.

### Exact next step

No feature work is queued for release. For the next owner request, fetch the latest heads, preserve any dirty/unpushed work, use `codex/league-expansion`, read AGENTS.md and this section, implement/test in isolation, and obtain explicit approval before publishing to main. Do **not** re-run the pre-publication launch compiler or activate expansion monitoring just because older notes call it pending. If asked to continue the expansion, agree the next scope first; January expansion monitoring, further held-player verification, Safari/Firefox, real-device and long multi-season follow-up remain separate outstanding tasks. The earlier currency and Sullivan releases passed browser acceptance on the actual built artifacts and production byte comparison; a separate live browser retest was not performed. The settings layout fix passed artifact browser acceptance and Pages deployment, but direct live asset comparison was unavailable. Earlier live browser checks are documented below. Existing save data must remain pinned.

This reconciliation changes **HANDOFF.md only**, keeps all prior release evidence and historical research, and does not deploy or alter production. Older inactive-draft descriptions below are historical, not a reason to repeat publication.

## Cavan Sullivan position correction — 2026-12-31 (published and verified)

Owner specified primary RM/RW and secondary LM/LW, not AM. Added an exact-key
position review (exp:tm:1009732, Philadelphia Union) in the new immutable
p2-market-expansion-v2-positions profile. Previous expansion v1 retains its original
AM data for existing careers. Both primary and secondary role pairs have natural
match fit, with RM/RW preferred for lineup selection. Search matches RM/RW and
player details list both pairs; the squad and signing provenance retain the role
review through the catalogue identity. Rating 77, potential 89, €25m and all other
release data are unchanged. Tests cover new and prior profiles, position fit,
search, signing provenance, save/reload and full release browser acceptance.
**CI passed:** run 53036061853 at d6f2d9db252c54a170116b5576150bdbd5afbd6f. Browser profile verifies both role pairs; all release, built artifact, currency and previous-save checks passed.
Owner explicitly approved publication. Main commit 59c360b048d0079d18f0573482a19da2f94cd321;
Pages deployment run 53036449783 succeeded. All five modified runtime/HTML files
served from saveyourseason.com matched the tested release bytes. Browser profile
acceptance passed on the built artifact; a separate live browser rerun was not performed.

## Career display currency — 2026-12-31 (published and verified)

Owner requested a per-career USD/GBP/EUR display choice at launch. Added the
selector within transfer budget setup, defaulting to the chosen club’s league
currency; custom budgets use the selected denomination. The selected currency
is saved as optional v7 displayCurrency and shown in Career Settings; it is fixed
for that career. Old saves lacking the field retain legacy league/MLS presentation,
including old backup compatibility. The fixed 30 November ECB GBP/EUR and GBP/USD
references match existing expansion finance, and all monetary ledgers remain GBP.
Market values, wages, fees, offers, deals, budgets and custom transfer inputs use
one display denomination; existing estimate labelling rules remain. Runtime setup
checks passed for all three choices, including amount round trips, custom budgets,
profile values, save/reload, conflicting URL parameters and invalid saved code.
Branch CI includes actual browser launch and cross-league value/wage verification.
**CI passed:** run 53032347844 at 6d73832dc1b8f3c84ae35e6f76ed2acac51ae1aa.
All release, Pages artifact, legacy isolation and Chromium acceptance checks passed,
including USD/EUR launch, cross-club market/profile values and wage displays,
custom budget conversion, reload and existing-save compatibility.
Owner explicitly approved publication to main. Main commit cca39570e0efcd51cc7b99942e605a822c5d7043;
Pages deployment run 53033090650 succeeded. All 11 changed runtime/HTML assets
served from saveyourseason.com matched the approved commit bytes. Chromium
acceptance passed on the identical release artifact; a separate live browser
rerun was unavailable because the local Chromium executable was missing.

## Transfer search estimate labels — 2026-12-31 (published and live verified)

Owner requested uncluttered transfer search results while retaining estimate disclosure
in player details. Compact player cards (search and shortlist) show the unchanged
formatted monetary amount without the estimate suffix; full profiles and other
views retain the existing disclosure. The asynchronous valuation refresh respects
the same compact flag. Both career script cache keys bumped; no valuations or
gameplay altered. Targeted runtime tests cover GBP/USD, non-modelled amounts and
async refresh; branch browser acceptance covers the actual search-to-profile flow.
CI run 53027734520 passed the full legacy-save, Pages build and Chromium checks,
including GBP/USD search-to-profile estimate visibility. Owner approved publication.
Main commit 47213aa8b8d10e8e69e2abd182538de17a9db7a9; Pages run 53031393718
passed. Live Chromium verified new script versions and Aaron Long's card showed
$654K while his profile displayed $654K (estimate). No further release required.

## Expansion player-card branding — 2026-12-31 (published and live verified)

Owner requested matching club player-card branding for all 66 new recruitment clubs.
Added original home-colour CSS motifs and verified A2 crest IDs/fallback abbreviations
for 18 Portuguese, 18 Dutch and 30 MLS clubs; the existing renderer also covers
shortlists and transfer deals. Designs are stylized interpretations, not exact shirt
replicas; no roster, finance, transfer or playable-league changes. Bumped both HTML
branding script cache keys. The runtime branding verifier passed all 66 using the
actual card/deal functions, with unchanged prior clubs, market catalogue and domestic
cup identities. Branch CI checks Chromium rendering against the built artifact;
the pre-expansion save baseline is pinned now that main has the expansion.
**CI passed:** run 53026605203 at f46d222833162bea152f527ceccaeb5f332e9ae9.
The actual Pages build, seven-league legacy save comparisons, all 66 browser card
patterns and fallback crest checks, desktop/mobile smoke and save reload passed.
External crest requests are blocked in CI; their source IDs and fallback tiles are
verified, not remote image availability.
**Owner approved publication**; merged to main at 6a7792e83511f4074f8705585cf3934fcfc6f78b.
Pages deployment run 53027162726 completed successfully. Live Chromium checked
new script versions, player-card colours/patterns and successfully loaded crest
images for Ajax, LAFC and Académico de Viseu. No further publication needed.

## Original expansion release — 2026-12-31 (published and live verified)

**PUBLISHED AND LIVE VERIFIED. Owner explicitly approved publication to main (2026-12-31).**
Main merged as `0ac8b8bd1680d3e4c79a5113fb26a20afda69260`; the production
[Pages build/deployment run 53025520936](https://github.com/markfmyerss/save-your-season/actions/runs/53025520936) passed.
All five release assets served from saveyourseason.com match the approved bytes
(expansion-release.js, league-world.js, p2-opening-catalogue.js, index.html, career.html).
Direct example URLs in both excluded staging directories returned HTTP 404. A fresh
Manchester United career launched on the public site; Transfers displayed 5,609 players
and Liga Portugal, Eredivisie and MLS league filters.
Fetched the branch at 91846bc and main at 716a60c; main is already an ancestor.
The original release was version `p2-market-expansion-v1`, 66 recruitment-only clubs, 1,614
rated records, 1,531 recruitable, 83 loan/rights held, pathways enabled, owner-approved
budgets, and an empty expansion live-squad ledger. Seven playable leagues / 142 clubs
and old catalogue routing are retained. Club-announcement rows retain their announcement
evidence rather than being declared league-registered. Offline draft files remain excluded.

- Changed: generated `expansion-release.js`, world/career/index registration and cache keys,
  release compiler (omit audit-only metadata), test-only inactive/synthetic harness,
  historical A1/A2/A4/A5 verifier fixtures, Phase 3 fixed date test, new actual
  release and browser verifiers, branch-only non-deploying Pages/browser CI workflow.
- Checks: static Pages exclusion guard passed; the actual release manifest and all seven
  new career and prior-main v7 save state comparisons passed (VM); phase3 date, window,
  deadline, presets, compare/planner tests passed with a fixed pre-window date. The root
  match, transfer, save and phase3/34-season suites and expansion data verifiers passed.
  The long pathways run also passed (one season of CPU moves).
- **CI passed:** workflow run 53024403444 on tested commit
  `1a0ff61e8d5bebf38058226645e9a125271d31d3`. The actual Jekyll Pages artifact
  passed both staging-directory exclusions. Chromium: old Bournemouth career
  from main loaded byte-identically, new Arsenal career uses the release profile,
  all three market filters visible, fresh save reload byte-identical, 390px
  calendar/table/world/transfers no horizontal overflow, no page errors or local
  HTTP failures. Earlier runs 53023937303 and 53024145279 failed due to test harness
  assumptions/timing, not changes to gameplay; corrected and rerun successfully.
  Local browser and Jekyll were unavailable; actual checks ran on GitHub Actions.
- **Next:** no expansion transfer monitoring until separately approved. Safari/Firefox,
  real phone and long multi-season career remain follow-up. Existing seven-league
  January sync is unchanged; the expansion ledger ships empty.


## Historical pre-launch checkpoints (superseded by subsequent release)

The following two draft checkpoints and base-status paragraph are preserved for audit history, not current work instructions.

**Historical unfinished A5 MLS squad-depth evidence intake (inactive at the time):** owner approved all 126 proposed additions (31 initial + 49 position-reviewed + 46 follow-up); exact approvals recorded in three inactive supplements (656 combined raw rated MLS rows, 126 registration-held additions). All 147 remaining leads triaged, no rating/value proposals awaiting owner approval, 52 specific holds still require adjudication. Public first-team contract/retention corroborated for all 23 approved keepers; actual Sprint registration remains unverified, other 103 approved players not yet rights-reviewed. Candidate integration and broader roster verification pending. No candidate or gameplay change.

**A5.8 checkpoint complete (inactive):** transition research, MLS roster-season guards and year-end club decision audit are finished. No live changes. Exact 2027 operating rules and individual rights remain unresolved; all MLS deals remain held.

**Historical status: A1–A4C complete as an inactive, tested draft. A5 is in progress (signing standard done; 77 rating corrections approved and applied to a new inactive draft; loan return clock approved and implemented, inactive; first live registration audit clean; A5.7c inactive January ledger/shared runner and version-pinned career projection tested; A5.7d persistent offline held-transfer queue and notification preview tested; A5.7e January scenario matrix and original-career/save isolation passed in the offline/VM harness, browser acceptance pending). A6 not started. Do not merge into main or activate any new league/cohort without the owner's explicit approval.** No known broken checks in this checkpoint; the expansion is intentionally incomplete as a feature.

Base: public main `053a519be60e89b77a1d9a4bcc71a01b00ee7e67` (December 30, 2026). Includes Claude's `d8ca62f` test repairs and the two subsequent documentation commits. The first shared branch commit consolidates the previous local A1–A3 checkpoints onto that actual Git history. Only this branch is being handed off. No expansion work is on the public site; separately, main has the January sync changes `9c6bbd5` and `e55e5df` (see A5 part 6).

## Required collaboration workflow (owner instructions)

- All unpublished expansion work belongs on **`codex/league-expansion`**, never main. Do not force-push; do not merge into main without explicit owner approval.
- At the beginning of **every session**, check for dirty/unpushed work (report any conflict before overwriting), fetch origin, switch to the expansion branch, pull its latest version with ff-only, then read this file and AGENTS.md before modifying anything. Never reset or discard another assistant's changes. Example for a clean existing checkout:

  ```sh
  git status --short --branch
  git fetch origin
  git switch codex/league-expansion
  git pull --ff-only origin codex/league-expansion
  cat HANDOFF.md
  cat AGENTS.md
  ```

  If the local branch does not yet exist, use `git switch --track origin/codex/league-expansion` after fetching. If Git transport cannot authenticate, use the authorized GitHub connector with the same current-head/fast-forward checks, and verify the remote head afterwards.
- Commit and push after every finished piece and before long/risky work; do not wait for an approaching usage limit. Before each push inspect the staged file list and diff (including generated data) for passwords, API keys, credentials, private information or unintended artifacts. This repository is public. Never include raw archives, personal paths, private account details or credentials.
- Update **HANDOFF.md** with every push: finished, partially done, exact next step, changed files, checks run/results, known issues. Clearly label **UNFINISHED/BROKEN** at the top if pushing incomplete or broken work. Verify the remote branch head after pushing. Preserve the existing public-main maintenance/approval boundaries in AGENTS.md.

## HISTORICAL START HERE — pre-publication A5 checkpoints (2026-12-31)

**Archived context only.** The expansion was subsequently published and the current next step is in CODEX: LAUNCH FROM HERE above. Do not execute the old next steps without checking the current release.

**State:** expansion draft inactive; main untouched. A5.9 rights, loans and contract dates applied as far as evidence allows. Contract-month display and loan indexing complete; pushed checkpoint 5531892 verified. A5 owner-approved prices applied and CPU diagnosis/targeted proposal complete; no gameplay recruitment tuning has been applied. Browser acceptance and A6 remain outstanding.

**Next steps, in order:**

0l. **Six re-checked players added to the inactive draft (2026-12-31, owner approved).**
   - DONE: Laryea, Julian Fernandez, Aviles, Nicolas Rodriguez, Korzeniowski, Fotsing, with the
     ratings/values/wages in `A5-MLS-RIGHTS-38-RECHECK.md`. MLS draft now 1,599 rows.
   - PARTIAL: 17 of the 38 are back with their club but unrated; 15 stay held (same file).
   - DONE: borrowed-player check of all 134 MLS additions: none found. The A2D transaction rows
     (2026, through 11-25) show no incoming loan for any of them; those rows did type the Ramos and
     Mimbang loans as `loan`. 81 have no incoming row; spot-checked 10 of those (Arroyave, D. Garcia,
     Lujan, Yusuf, Igor Jesus, Pereyra, Jura, Kapor, Pasalic, Fory): all signed outright or homegrown.
     The other 71 were not checked individually.
   - DONE: browser run on the 1,599-row draft (headless Chromium, temporary copy, nothing activated).
     Arsenal full season, rollover, summer, reload: no page errors or 404s, season-end freeze 4.6s,
     summer steps about 2s. MLS squads 17-28 in January (releasable 306/651), 20-28 in summer
     (377/701). One keeper only in January: D.C. United, LAFC, Moreirense. CPU clubs: 241 moves,
     4 into the new leagues, 0 from them (known limit). Old careers from main (Bournemouth, Real
     Madrid, mid-match) open with identical save bytes; expansion save reload and export/import
     identical; main and the plain branch refuse it safely. At 390px no sideways scroll on calendar,
     table, World, transfers; a Eredivisie signing and the 2027/28 opener work. The Compare button is
     still cut off on the profile there because this branch lacks main's fix (2f6e027).
   - Not tested: Safari/Firefox, real phone, long multi-season career, built Pages artifact.
   - DONE (owner asked): computer-club transfer pathways. Rules and results in
     tools/league-expansion/A5-CPU-RECRUITMENT.md (last section). Changed: market-expansion-policy.js,
     p2-opening-catalogue.js, competitive-bids.js, transfer-offers.js, a5-rehearsal.cjs,
     verify-a5-admission.cjs, new verify-a5-pathways.cjs. Checks: all A3/A4/A5, A1, live-squads,
     career-runtime and phase3/34 verifiers passed (verify-a5-admission needed the new expectation);
     after a later speed trim, pathways, admission --season, january-career and mls-transition passed.
     Browser full season (before the trim): no errors; season-end pause 5.5s (was 4.6s), summer
     advance about 3s (was 2s). Not re-timed after the trim; old-save and phone runs not repeated.
     Release manifest must set `transferPathways: true`.
   - DONE (2026-12-31, owner approved): best prospects now move. About a third of the best 25 a
     season (was 4-5), top 10: 5. Changed `market-expansion-policy.js`, `transfer-offers.js`,
     `competitive-bids.js`, `player-preferences.js`, `verify-a5-pathways.cjs`; details in the last
     section of `A5-CPU-RECRUITMENT.md`. Passed: A5 pathways, admission --season, January career,
     MLS transition, A5 loans, A3, A4a-c, A1, live squads, career runtime, phase34. Not run: browser
     test since this tuning; more than one season.
   - DONE: browser run with the tuning (b2b513f, temporary copy): Arsenal full season, summer,
     reload, no errors or 404s. Season-end 5.2s, summer steps about 2.4s, full-season sim 335s
     (before pathways: 4.6s, 2s, 293s). Step-ups to top five: 8 January, 30 summer (includes
     Froholdt and Aghehowa). No one-keeper squads by August. Not repeated: old-save and phone runs.
   - NEXT: owner tries the volumes; merge main into this branch (Compare fix) before any release.
   - Changed: `a5-mls-recheck-decision.json` (new), `apply-a5-mls-additions.cjs`,
     `verify-a5-mls-additions.cjs`, `verify-a5-admission.cjs`, `build-a5-candidate.sh`, MLS
     ratings/finance/candidate files.
   - Checks: full draft rebuild; all A3/A4/A5 verifiers, league-expansion A1 and live-squads pass.
   - Resolved: Owen Presthus is correctly filed. He is on loan at Nashville from Columbus through
     the 2027 Sprint season, so he stays held with the other borrowed players. No data change.

0k. **Phone Compare-button fix is LIVE** (main `2f6e027`, owner approved 2026-12-31). Checked on
   saveyourseason.com: new Arsenal career and a long-named profile at 500px, buttons on their own
   line. Phone widths were checked before merge, not on the live site. This branch does not yet have
   main's two-file change (`touchline.css`, `career.html`); merge main in before any release.
   Note: main's `verify-phase3-acceptance.cjs` fails with or without it. Next here: re-check the 38
   rights/registration holds.

0j. **Lapkes and Walters added to the inactive draft (2026-12-31, owner approved).**
   - DONE: Stanislav Lapkes (Columbus, 63/71, EUR 250k) and Paul Walters (Cincinnati, 67/73, EUR 500k)
     via `a5-mls-loan-return-decision.json`; current draft now 1,593 rows, rebuilt, all verifiers
     passed. No new browser season for these two rows. D.C. United and LAFC still have one keeper.
   - The older A2D ledger still shows Walters on his Irish loan; it was deliberately not rewritten.
   - Next: phone Compare-button fix on its own branch from main (owner approved preparing it, must see
     it before merge), then re-check the 38 rights/registration holds.

0i. **126 MLS players added to the inactive draft (2026-12-31, owner approved: "Yes").**
   - DONE: `apply-a5-mls-additions.cjs` -> `ratings-values-a5-mls.json` -> `finance-a5-mls.json` ->
     `data/market-candidates/expansion-a5-mls-candidate.json` (1,591 rows, inactive). This is now the
     current draft and what `a5-rehearsal.cjs` loads. `expansion-a5-candidate.json` (1,465) is kept
     unchanged as the input of the earlier evidence reviews. `build-a5-candidate.sh` builds both.
   - Changed: build-a4a/build-a4c (row counts follow the input; carry clubAnnouncement),
     a5-rehearsal, verify-a5-admission, verify-a5-price-approval (pinned to the 1,465 file),
     new verify-a5-mls-additions.
   - Checks: all A5/A4/A3/publication and root verify-*.cjs passed. Headless Chromium on a temporary
     copy: Arsenal full season, summer, reload; no page errors or 404s. MLS squads 17-28 in January,
     20-28 in summer; releasable MLS 289/643 and 370/695. CPU: 224 moves, 3 into the new leagues,
     0 from them (unchanged known limit). Season-end freeze 4.6s.
   - Not tested: old-career and export/import browser checks on this draft (passed on the 1,465 draft),
     Safari/Firefox, phone. LAFC and D.C. United have only one keeper in January.
   - Next: re-check the 38 rights/registration holds under the club announcement rule and show any
     rating proposals before applying. Still awaiting: Lapkes/Walters approval, Compare-button fix.

0h. **Club announcements and the 126 MLS additions (2026-12-31).**
   - Owner rule, verbatim: "Yes club announcements will always be sufficient for verification. 2027
     registrations won't all be done yet because the season still doesn't begin for almost two months.
     If there is a restriction based on that hard criteria, it needs to be loosened within reason."
   - DONE: all 103 approved outfield players checked (74 under contract, 13 option exercised, 5 on a
     2027 roster, 11 current list only; no loan conflict). `market-expansion-policy.js` now accepts
     `expansion.clubAnnouncement {source: https, checkedOn: ISO date}` in place of
     `registrationVerified`. It does not settle loans, ownership, approval or contract dates.
     New test: `tools/league-expansion/verify-a5-club-announcement.cjs`. No row has the field yet.
   - APPLIED later the same day, see 0i: `tools/league-expansion/A5-MLS-ADDITIONS-PROPOSAL.md`
     (23 GK + 103 outfield). Dry run in a temporary copy: 1,465 -> 1,591 rows, no existing row
     changed, no club budget changed (29 MLS clubs change squad count and total value only). First
     January releasable MLS 89/517 -> 289/643; clubs with 18 or fewer players 21 -> 4; clubs with
     under two keepers 12 -> 2 (LAFC, D.C. United). Wages are new model-only estimates.
   - Exact next step after approval: add the rows to the ratings input and `mls-policy-a4b.json`
     equivalent, replace the fixed 1,465 counts in build-a4a/build-a4c, set clubAnnouncement,
     rebuild, rerun verifiers and a browser season. The dry run did not do a browser season.
   - Later: re-check the 38 rights/registration holds under this rule (ratings still need approval).


0g. **Outfield retention review, 87 of 103 done (Claude, 2026-12-31), UNFINISHED but nothing broken:** `data/league-expansion/mls-depth-outfield-rights-a5.json`. One official club announcement read per player, 20 clubs. 65 named under contract for 2027, 11 options exercised, 3 on LAFC's 2027 roster, 8 only on a current-roster list (five Red Bull New York; Atlanta's Brennan, Almirón, Chong Qui; weaker evidence). No loan conflict. Turdean (Chicago) is guaranteed but off-roster. Orlando's published terms kept as notes only, no contract date set. Announced loans involving players already in the draft were compared by name: no new conflict found. **No Sprint registration verified, no rights claimed, nobody admitted; no rating, price, ownership, loan or roster change.**
   - **Projection, not applied:** counting raw rows, adding all 126 approved players takes MLS clubs with 18 or fewer players from 21 to 4 (Austin 18, Houston 18, Toronto 18, D.C. 17) and clubs with fewer than two goalkeepers from 12 to 2 (LAFC, D.C.). This directly addresses finding 1 in A5-BROWSER-ACCEPTANCE.md.
   - **Exact next step:** (1) read the 16 pending players' club announcements (listed under `pending`: Nashville 2, Colorado 2, D.C. 1, LA Galaxy 2, Minnesota 2, San Diego 2, Houston 2, Philadelphia 1, Toronto 2), add them to `tools/league-expansion/a5-mls-outfield-rights-evidence.json`, rebuild, update the verifier's counts; (2) **owner decision:** whether official club retention evidence is enough to admit approved additions to the inactive draft, since no official Sprint registration list was found; (3) if yes, propose the exact roster additions for approval, then rebuild the inactive draft and rerun the browser season. Lapkes 63/71/€0.25m and Walters 67/73/€0.5m still await owner approval; Mackay and Scally remain held.
   - Files: `tools/league-expansion/{a5-mls-outfield-rights-evidence.json,build-a5-mls-outfield-rights.cjs,verify-a5-mls-outfield-rights.cjs}`, the data file, HANDOFF. Checks: new verifier, goalkeeper-rights verifier, three approval verifiers, A5 draft replay and static publication passed.

0f. **Browser test of an expansion career done (Claude, 2026-12-31):** [A5-BROWSER-ACCEPTANCE.md](tools/league-expansion/A5-BROWSER-ACCEPTANCE.md). Real Chromium, temporary copy, nothing activated. New career, signings from all three leagues, full season, rollover, old careers from main, backup and phone width passed with no page error; season-end freeze 4.5s (3.3s without the expansion). Main finding: only 89 of 517 listed MLS players are releasable in the first January because squads are thin, and LAFC has no goalkeeper. Step 3 below is no longer blocked. Remaining browser work: long career, two tabs/storage failure, other browsers, built Pages artifact. Only this document and HANDOFF changed; no runtime, rating, price, ownership, loan or roster change. Next step: see 0k.

0e. **Safe stopping checkpoint — goalkeeper contract/rights research (2026-12-31):** [A5-MLS-GOALKEEPER-RIGHTS.md](tools/league-expansion/A5-MLS-GOALKEEPER-RIGHTS.md). All 23 approved goalkeeper additions reviewed against individual public club/league contract and retention sources; 23 public first-team contracts/retentions corroborated, 18 had historical A2C classified roster slots, five unclassified (Dale, Rizvanovich, Szewczyk, Holbrook, Conlon). Rizvanovich explicitly off-roster Homegrown; Conlon exact June 30 2028 published term saved as source evidence only. Logan Erb recalled from Corpus Christi June 5. **No actual Sprint registration verified, no transfer/sale rights asserted, no candidate rows admitted.** Extra cases: Lapkes recalled by Sarasota May 8 and Columbus retained; Walters explicitly returned and option exercised, canonical Irish loan record requires versioned update. Their separate proposals 63/71/€0.25m and 67/73/€0.5m remain unapproved; request owner approval. Mackay Will/William exact DOB, club and GK alias reconciliation proposed (two IDs, no merge yet); Nashville acquired homegrown priority, Huntsville hybrid deal transitions to Nashville ahead of 2027; effective day still unknown. Scally MLS contract starts Jan 1, 2027, not yet effective on review date; new identity and approval needed. **Exact next step:** independently review remaining 103 approved outfield rows via dated first-team contract/retention and loan conflict sources; recheck all 126 against actual Sprint-season registration/roster slot eligibility when available, reconcile Mackay and Scally and two loan returns, continue other 52 evidence holds. No release or new registration inferred. New files: a5-mls-goalkeeper-rights-evidence.json, build/verify-a5-mls-goalkeeper-rights.cjs, A5-MLS-GOALKEEPER-RIGHTS.md, data/league-expansion/mls-depth-goalkeeper-rights-a5.json. Checks: exact 23 keeper review/byte replay, both approval verifiers, A5 draft replay and static publication checks passed; actual browser/Pages artifact not run. User requested safe stop due to usage; worktree pushed and clean after this checkpoint.

0d. **Previous checkpoint (superseded by 0e) — all 46 remaining estimates approved (2026-12-31):** exact 46 position/OVR/POT/value rows bound to immutable follow-up SHA in `tools/league-expansion/a5-mls-followup-decision.json`; generated `data/league-expansion/mls-depth-followup-approved-a5.json`. Three approved inactive supplements total 126 rows (31+49+46), 656 combined raw rated MLS rows (530+126). Zero outstanding rating approvals from these batches, 52 specific evidence holds remain. **Exact next step:** independently verify date-specific registration and underlying rights for all 126 approved additions, first the 23 goalkeepers in initial 31 and the Scally/Mackay identity/effective-date cases; review the 38 unresolved rights cases and five identity/five position/four other holds. Build a separate inactive candidate only from approved, registration-checked rows; leave all uncertain rights/contract dates unknown and recruitment held. No candidate integration, runtime/save changes or release. Files: build/verify-a5-mls-followup-approved.cjs, decision, supplement, A5-MLS-DEPTH-FOLLOWUP.md, HANDOFF. Exact approval/byte replay, prior approval and follow-up replay, static publication checks passed. Actual browser and Pages artifact acceptance pending.

0c. **Previous checkpoint (superseded by 0d) — owner approved all 49 position-reviewed estimates (2026-12-31):** exact roles/OVR/POT/values bound to immutable proposal SHA in `tools/league-expansion/a5-mls-position-decision.json`; generated separate `data/league-expansion/mls-depth-position-approved-a5.json` with the 49 approved inactive rows. 31+49=80 approved registration-held additions; raw rated count 530+80=610, no newly registered/recruitable players. Earlier 46 still await owner approval; remaining 52 evidence holds unchanged. **Exact next step:** independent current registration/rights checks of approved 80 (prioritize keeper coverage among original 31; Scally/Mackay identity/effective date), adjudicate 38 rights and remaining identity/position/other holds. No candidate integration, active catalogue or save changes. New build/verify-a5-mls-position-approved.cjs plus decision and supplement; checks: exact approval/byte replay, original position review/follow-up and static publication. Actual browser and built Pages artifact pending.

0b. **Previous MLS position review (superseded by 0c) (2026-12-31):** [A5-MLS-POSITION-REVIEW.md](tools/league-expansion/A5-MLS-POSITION-REVIEW.md) has the full 49 new provisional position/OVR/POT/value proposals and individual sources; all 54 position holds researched, five retained (Nteziryayo, Gómez, Avilez, Tiago, Dotson). Three new positive competition records (Chavez, Chirila, Molinari). Remaining 52 holds = 38 rights/registration + 5 identity + 4 other + 5 unresolved position. Total 95 estimates pending explicit owner approval; 31 previous approved rows remain registration-held. Hypothetical raw rated 656 if all approved/admitted; no change to candidate or runtime. **Exact next step:** independently verify current registration/rights for approved 31, prioritize GK and exact-time Scally/Mackay identity; adjudicate 38 rights cases while owner reviews 95 estimates. No admission or live changes. Files: tools/league-expansion/a5-mls-position-evidence.json, build/verify-a5-mls-position-review.cjs, A5-MLS-POSITION-REVIEW.md, data/league-expansion/mls-depth-position-review-a5.json. New verifier, prior follow-up verifier, A5 baseline and static publication checks passed; browser/Pages pending.

0a. **Latest MLS depth follow-up (owner approved first 31; 2026-12-31):** read [A5-MLS-DEPTH-FOLLOWUP.md](tools/league-expansion/A5-MLS-DEPTH-FOLLOWUP.md). Approval decision binds exact 31 OVR/POT/value rows to original proposal digest; built separate inactive rated supplement `data/league-expansion/mls-depth-approved-a5.json`, 530→561 combined raw rated rows. No released/registered/recruitable new players; current A5 candidate remains pinned until rights/registration checks and explicit intake. Reviewed every remaining 147 lead against source identity, prior flags, observed club, ESPN position/appearances, archive facts and loan rights. 54 individuals have additional competitive participation sources; 59 archived ESPN positive appearance fields, 107 positive performance records overall. 46 new editorial OVR/POT/price proposals (561→607 raw rated rows if approved and admitted), 54 position holds (50 have performance), 38 rights/registration holds, 5 identity holds, 4 other evidence/availability holds. Four current position-role checks added, not automatically resolved. **Superseded by 0b:** owner reviews 46 new estimates; continue 101 outstanding holds in parallel with independent current registration/rights check of approved 31, prioritize keepers/known senior starters and explicit loan rights (Mimbang/Ramos through Sprint; Yañez, Rocío, Fotsing, Lapkes/Walters). Reconcile Mackay and Scally identity/effective date, then generate new inactive candidate only with approved, registration-checked rows. Do not activate, modify saves or tune CPU to hide incomplete rosters. All new data/proposals in excluded staging directory, full reproducible verifier and report in tools. Original A5 candidate byte-identical, prior 31 review byte-identical, follow-up replay and static publication pass; no browser/Pages test.


0. **MLS roster depth is now the owner-approved research priority (before CPU tuning):** read [A5-MLS-DEPTH.md](tools/league-expansion/A5-MLS-DEPTH.md). Checked 30 official club 2027 roster-decision announcements, 180 exact name hints, 33 individual performance records. 31 rating/value proposals (23 GK, eight outfield), two separate loan-rights holds, 147 other hints. 29 of the proposed 31 have dated MLSPA salary matches, not current wages. If approved/admitted, raw rated MLS rows 530→561; clubs below two rated GK 12→2 (D.C. and LAFC). This is not validated registered squad size. Grant Leveille lacks competitive professional evidence; Ethan Scally requires new identity/effective-date intake (Jan 1); reconcile Lapkes/Walters returns. **Superseded by 0a:** owner approved 31 proposals; registration work and 147-lead follow-up continued as above. Keep all holds and candidate unchanged until approval. No reserve minutes counted as MLS minutes. Rebuild inactive candidate only after approval, with full season and loan/transition verification. New raw-source-index/structured facts, proposal, compiler and verifier in data/tools league-expansion; no public runtime/candidate changed. Checks: proposal byte replay including 1,465 original A3 valuation parity comparisons, unchanged A5 draft and static publication; no browser/Pages acceptance.


1. **Nine prices approved and applied (2026-12-31):** Sullivan €25m, Bouwman €13.5m, Nijstad €11.5m, Prestianni €38.5m, Zechiël €25.5m, Gloukh €24.5m, Van Bommel €25.5m, Mokio €13.5m, Dijkstra €12.5m. Separate decision overlay validates identities/old values and existing proposal amounts; historical data unchanged. Exactly nine price holds resolved; other holds, all wages and OVR/POT, dates/loans unchanged. European budget references recalculated under existing formula for Benfica, Ajax, AZ, Feyenoord, PSV and Twente; MLS wallet remains null. No playable/recruitable draft.
2. **CPU recruitment diagnosis and proposal:** read `tools/league-expansion/A5-CPU-RECRUITMENT.md`. Three managed-club/seed scenarios, two January plus two July dates each, loan/year-end youth processing but not full season: 138 moves, 28 expansion inbound and one outbound; MLS zero. Wider seller scouting increased eligible repeated bids 35→64 but same expansion moves. Post-price baseline same route totals; test-only same-need value comparison (same role/strategy/replacement ID, score within .07, quality within one, fee at least 15% lower) yielded 137 moves, 30 inbound, two outbound, zero MLS; 34 provisional choices changed. Modest benefit, **not ready to ship**. Propose next bounded role-first scouting experiment targeting genuinely unmet roles across all size-eligible sellers, unchanged checks and volume, then full multi-seed seasons. Owner requested targeted balancing proposal, not runtime tuning. Await approval/review before changing gameplay; no quotas or weakened MLS/cover safeguards. MLS roster size remains distinct issue (29/30 ≤20 in January).
3. **Browser acceptance (superseded by 0f; was blocked for Codex):** isolated rehearsal server not reachable by cloud browser, local Chromium binary absent; no browser acceptance claimed. Retry when environment permits, including slow season-end and thin squads, and unchanged original careers.
4. **Contract display and loan indexing complete:** 618 archive-estimated plus 232 published-month-proxy and 6 published-term-month references display in profiles/comparison only; one of 239 published-month rows is on loan and withheld. All 83 loans retain unknown contract expiry. Loan lookups indexed with 5,212 parity comparisons; full prior season checks pass and all 83 return once. No lifecycle change. Details below.
5. Remaining A5/owner items below, including monitoring approval, remaining evidence holds and final release version. **After roster-depth review:** review targeted proposal with owner; if approved, run role-first scouting counterfactual/full-season acceptance without changing runtime until explicitly approved. Retry browser when available. No activation, merge or publication.

### Codex price approval and recruitment checkpoint

- Files: `tools/league-expansion/{a5-price-decision.json,build-a4c.cjs,build-a5-candidate.sh,verify-a5-draft.cjs,verify-a5-price-approval.cjs,a5-rehearsal.cjs,audit-a5-cpu-recruitment.cjs,A5-CPU-RECRUITMENT.md}`, `data/market-candidates/expansion-a5-candidate.json`, HANDOFF. Only inactive candidate, tooling and docs; hold-profile index renumbering accounts for other JSON line changes (semantically identical holds verified).
- Checks passed: exact price/wage/other-row/hold and six club budget reference verification, byte-identical A5 rebuild and historical A4C rebuild, A5 admission, contract-month display, January career, loans and static publication. CPU baseline/scout/approved-price sample and test-only value comparison passed; unchanged diagnostic instrumentation parity checked. No actual browser, full newly priced season or Pages build/404 test in this checkpoint.
- Known limitations: thin squads/MLS evidence remain; the proposed thresholds are exploratory and not approved. No runtime changes, real sources, notifications, active catalogue approval or main changes.

### Codex contract display checkpoint

- Files: `market-values.js`, `career-planning.js`, `market-expansion-policy.js`, `career.html`, `tools/league-expansion/build-a4c.cjs`, `build-a5-candidate.sh`, `verify-a5-draft.cjs`, `verify-a5-contract-month-display.cjs`, and `data/market-candidates/expansion-a5-candidate.json`. Exactly 856 new display-only fields; parsed JSON is otherwise identical to the preceding candidate. No source calls or activated draft.
- Checks passed: new month-display verifier (every row, profile and comparison, simulated contract precedence, moved player, loan unknown, invalid data refused, old career isolation); A5 draft byte-identical replay; A4C data/runtime, A5 admission, loan index, January career, publication static, phase 3 and P3/P4 acceptance, live squads and transfer replacement. The preceding indexed loan code also passed the full `--seasons` and `--season` suites, all seven public career and v7 restore checks, and baseline regressions listed above. Actual browser and Pages build/404 tests remain outstanding.
- Known thin roster warning: at June/December loan departures, before replenishment, Ajax and several MLS teams have only one or no keepers. Across the full VM rollover New England had one keeper after Turner's return; no new names were invented. This is an open release-readiness item.

Details of what was applied today follow.

**A5.9 MLS ownership done (Claude, 2026-12-31).** The owner approved `ownership-proposals-a5.json` in chat and it is applied to the inactive draft only (`a5-ownership-decision.json`).

- **Applied:** 4 loans now permanent (Zengue, Baker, Valerius, Jackson); Bright to Atlanta and Nwobodo to Austin; 10 loan terms with published ends (Galoppo exact, Reid now 31 May 2027). 16 opening loans remained at that step (now 83, below). No rating, potential, price, European budget or price proposal changed; five MLS wage references moved slightly.
- **Files from this step (since superseded, see below):** `ratings-values-a5-rights.json`, `finance-a5-rights.json`, `a5-loan-terms-rights.json`, and the rebuilt `expansion-a5-candidate.json`. `apply-a5-ownership.cjs` builds them from the unchanged A5 ratings step; `build-a5-candidate.sh` runs everything in order. Older A3/A4/A5 files are history.
- **Codex's A5.8 decision review is pinned** to the squads at `4bed52e`, so its evidence links still replay. It is a dated review, not the current ownership state.
- **Resolved, no change:** Turner, Moreno, Wynder, Allen, Miller, Pantemis, Godoy; Ennali and Sofo were position-label differences only.
- **Checks:** 18 A3-A5 verifiers, `verify-a5-admission --season` (1,449 signable; squads 20-31) and `verify-a5-loans --seasons` (all 16 return once, reload adds none). No browser test; no runtime or main file changed.
- **Watch:** ESPN may still list Bright and Nwobodo at their old clubs, which the monitor will hold, not act on. New England still has one keeper after Turner leaves.

**Contract and loan proposal APPLIED to the inactive draft (Claude, 2026-12-31).** The owner approved `contract-loan-proposals-a5.json` in chat (`a5-terms-decision.json`). `apply-a5-terms.cjs` runs after the ownership step in `build-a5-candidate.sh`.

- **Current files:** `ratings-values-a5-terms.json`, `finance-a5-terms.json`, `a5-loan-terms-full.json` (83 loans) and the rebuilt `expansion-a5-candidate.json`. The `-rights` files above are now the previous step. The January monitor reads the new ratings file.
- **Loans:** 67 added, so 83 opening loans: 1 returns 31 May 2027, 80 on 30 June, 2 on 31 December. 56 go back to a modelled club; 27 leave because their owner has no modelled squad. End dates are estimates except at Ajax. Lenglet is treated as Benfica's from the start (2029, no return), so other clubs can bid for him before his real loan ends.
- **Contracts:** 623 months plus Lenglet. Status `published-term-month` (6) or `estimated-month-archive` (618). **Historical note:** they were reference data only at this step. A later owner-approved display-only change is documented at the top; the contract engine still accepts only verified exact dates for these rows.
- **Finance knock-on (existing rules, no formula changed):** loaned players no longer count as club assets, so 30 European clubs' proposed budgets moved, e.g. Ajax summer £34.7m to £27.8m, Porto £61.2m to £55.9m. The two European leagues' wage calibration skips loaned players, so 550 wage references fell, typically about 14%. No rating, potential, price or price proposal changed.
- **Checks passed:** 21 other expansion verifiers, `verify-a5-admission --season` (1,382 signable, 83 blocked; first-summer squads 20-35) and `verify-a5-loans --seasons` (all 83 return once, reload adds none; New England still one keeper). Two test-only edits: the January career budget comparison allows for binary rounding, and the admission season step runs without the harness's 30s limit. No browser test; no runtime or main file changed.
- **Watch:** the season-end step takes about 35s in Node, up from 27s. `realWorldLoanInfo` and `realLoanReturnForPlayer` scan every returned loan for every player; index them before release. Before summer signings Marítimo has 18 players, Excelsior 19, Fortuna 20 with one forward, Ajax one keeper and Rio Ave two midfielders.
- **Still open:** 380 players with no usable date (incl. Sudakov); 142 whose listed deal ends or ended by Dec 2026; 7 held loans (Stepanov, Land, Mancha, Zamora, Alders, Romão, Brau); 46 arrivals of unknown type.

**Remaining A5 and owner items:**

1. **A5.9 leftovers (hold unless new evidence appears):** the open cases listed above. Piedrahita (Toronto) and Báez (Inter Miami) are not in the draft; adding them needs owner-approved ratings. Do not treat option declines, roster omissions or names alone as free-agent proof. Do not enable MLS transactions or use the dated CBA amounts as balances.
2. **Separate owner decision before real expansion monitoring/notification activation:** offline January pipeline only; no expansion schedule, authenticated branch call, ledger activation, or new alert stream without explicit approval. Observe main's existing January runs (00:11 UTC Jan 1 2027), without redundant API calls. Reconcile latest main data/ledger/workflow changes before release.
3. **Remaining A5:** review CPU recruitment proposal and further targeted offline experiments, actual browser tests of unchanged and expansion careers including slow season-end, final release version. A6: actual built Pages artifact, staged-directory 404 checks, approved publication and merge.
4. **Owner items:** nine price proposals approved/applied; eight uncertain ratings kept unchanged per prior owner decision. Marc Domenech and Hugo López remain held; recruitment balancing proposal awaits review. Keep `data/league-expansion` and `data/market-candidates` out of the published site.

A6 not started. No merge, activation or publication without explicit owner approval.

## A5.8 completed — MLS transition policy, season guard, and club decisions (Codex, 2026-12-31)

- Research checkpoint: official 2027 CBA nominal references, distinct Sprint/full-season GAM and slots, dated offseason mechanisms and 2027–28 format. Exact US/Canadian international registration periods, transition salary budget/DP/U22/roster/contract rules and available balances remain unknown; no active policy changes. Real read-only ESPN probe (60 public requests, **zero API-Football**): 30 valid teams each season, 954 2026 listings vs 840 2027 listings, 114 removals and no additions; two announced trades still stale. See `mls-transition-a5.json`.
- Inactive monitor now defaults to 2027 Sprint feed Jan 1–Feb 8 only, strictly matches MLS season/competition metadata in fresh and cached envelopes, rejects historical 2026 for typed January evidence, and does not request transfer-source club quota for missing-only MLS listings. Actual transfer routes remain individually held. Previously cached historical data cannot serve as fresh 2027 evidence. No new watcher runs, ledger writes, activation, schedule or notifications.
- All 30 clubs' dated announced decisions: 361 observations, 94 exact name/club hints linked to 92 candidate rows, 267 unlinked (kept), 25 priority-review candidates incl. all 17 opening MLS loans, 79 term-reference-only, 426 no observation/loan flag. None establishes identity or rights; positional conflicts and ambiguous matches held. No changes to candidate, clock, budget, ratings, career runtime or main.
- Files since research checkpoint: `monitor-january-rosters.mjs`, `january-transfer-evidence.mjs`, `verify-a5-january-rosters.mjs`, `verify-a5-january-transfers.mjs`, `A5-MLS-TRANSITION.md`, `A5-JANUARY-REVIEW.md`, `build-a5-mls-offseason-review.cjs`, `verify-a5-mls-offseason-review.cjs` (under tools/league-expansion); `data/league-expansion/mls-offseason-decisions-a5.json`, `mls-offseason-review-a5.json`; HANDOFF. No raw source snapshots or private information.
- Checks: 12 targeted verifiers passed: MLS transition, offseason review, January rosters, transfers, ledger, review queue, career, A4B, A5 draft, loans, admission and static publication. Publication invocation corrected to the tools directory after initial wrong-path error. No browser or live Pages tests in this checkpoint.
- **Known limits:** official 2027 operational rules not yet established; ESPN season label alone is not fresh registration; source summaries aren't comprehensive. Browser acceptance still pending; publication guard is static only, actual Pages checks in A6. Next step at top.

## A5.7e completed — January acceptance matrix and old-save regression (Codex, 2026-12-30)

- **Transfer matrix checkpoint:** `0597742` expanded the synthetic evidence tests to 16 permanent/free cases, eight directed routes (original ↔ Portugal, original ↔ Netherlands, Portugal ↔ Netherlands, within Portugal, within Netherlands). All passed source classification, exact stable identity, inactive ledger staging, transfer fee debits/credits and idempotent replay. Also passed explicit before-opening/after-deadline-week refusal, unsupported third-party rights and missing DOB holds. Existing MLS inbound/outbound/intra, new loans/returns/known loans, unknown identities, partial/stale/dual listings, source conflicts, duplicate/shared fee, immutable prefixes, and quota/date tests passed. No invented transaction is live data.
- **208-club dry run:** actual shared runner, all 208 synthetic cached rosters, primary receipts reused, new events staged inactive; repeat preview suppressed, 207-club outage retained last comparison snapshot without fresh corroboration, recovery/new unmatched listing previewed once, differing shared fee blocked without rewriting prior ledger/report, lock/cache/session guards and no watcher lines. Preview is non-deliverable. Earlier real ESPN-only scan remains A5.7a (observed Dec 30, simulated Jan 1); no new real sources were requested here.
- **Public baseline:** fetched main `e55e5df94035e849578ffb005aabbb80aa3f3242`. Direct starting-state comparison failed because main's `530d6b1` refreshed `league-data.js` and `player-stats-data.json`; confirmed differences in opening table/fixtures/results. Repeated in a temporary archived branch copy overlaying only those two exact public snapshot files, not changing the branch. All seven career opening hashes and initialized roster, transfer availability, budget, lineup and world states matched. Genuine v7 saves created in the public-main VM runtime for Arsenal, Barcelona, Bayern, Juventus, PSG, Birmingham and Albacete restored identically in both the actual unchanged branch and snapshot-matched copy. Additionally reopened each of those seven saves in an explicitly synthetic activated-release checkout with a later January ledger; pinned old catalogue, roster, market, budget, lineup, dates and world remained unchanged. The synthetic new expanded Arsenal career already checks three route types, fee budgets, OVR/POT/value/wage, gate failures, coherent cutoffs, later events excluded from an existing save.
- **Checks:** 25 substantive standalone verifiers passed (14 January/expansion incl. publication plus A4C data and broader transfer/development/fitness/archive/P3/P4 checks), plus the enhanced A1 seven-league parity verifier, enhanced A5 January career verifier with all-seven later-ledger restore, and positive/contaminated synthetic publication artifact test. The runtime harness module also loaded successfully but is not a standalone verifier. Actual browser attempt could not launch: Chromium wrapper installed, binary missing and no Playwright browser cached. No browser pass claimed; actual Pages artifact and staged-path HTTP checks still A6. Exact reproducible commands and check list in `tools/league-expansion/A5-JANUARY-ACCEPTANCE.md`.
- **Files changed since matrix checkpoint:** `verify-league-expansion-a1.cjs`, `tools/league-expansion/verify-a5-january-career.cjs`, `tools/league-expansion/A5-JANUARY-ACCEPTANCE.md`, `HANDOFF.md`. Only test/docs changes; candidate remains inactive, main and workflows untouched. Staged whitespace and public-repository credential/private-info review before push.

## A5.7d completed — held-transfer queue and notification compatibility (Codex, 2026-12-30)

- **Done:** integrated core checkpoint `7b51be2` via cache-only `rehearse-january-review.mjs` after the existing primary stage. Queue persists stable profile/player+origin or unmatched ESPN listing+club ID, distinct historical evidence, revision, status and sources. New/material changed observations generate one non-deliverable preview per case/revision, unchanged repeats stay quiet, no outage-only player flood. Missing observations do not clear a case; only a unique compatible current validated permanent/free ledger event can mark a known case ledger-recorded-inactive (not approved). Contradictory facts and unknown identities remain held for independent review.
- **Conflict/health:** combined prefix preflight captures an incompatible primary/expansion event before expansion lookups, writes diagnostic evidence/queue/preview, returns exit 2 and retains expansion ledger and last valid roster report byte-for-byte; primary files unchanged. Valid comparison snapshots retain actual date/season on partial outages; only fresh successful rosters authorize matching/querying. Recovery detects an unmatched arrival against the retained same-season snapshot. Cache must resolve outside repository; exclusive cache lock avoids concurrent updates. Each file is atomically replaced; preview written before queue, replay IDs deduplicate. No output/cache/lock/test artifacts committed.
- **Watcher:** inspected existing January Transfer Review task read-only; continues to read main workflow's `LIVE_SQUAD_REVIEW` and primary artifact. The new local `expansion-review-queue.json` and `expansion-notification-preview.json` are explicitly `scope:expansion,active:false,mode:rehearsal,deliver:false`. Preview includes player/identity, possible destination, reported source dates/types/fees (not confirmation), reason, independent verification prompt and links. No expansion prefix emitted, no actual notification sent, no automation or workflow edited. Future activation requires separate approval, authorised real main run/durable-state and delivery gates plus distinct expansion stream/artifact, in the existing watcher only. See `tools/league-expansion/A5-JANUARY-REVIEW.md` for exact contract, command, output and limitations. Current provider/roster links are evidence references, not proof of an official club announcement.
- **Checks passed (14 targeted scripts):** `node tools/league-expansion/verify-a5-january-review-queue.mjs`; `node tools/league-expansion/verify-a5-january-transfers.mjs` (real runner with 208 fabricated cached rosters, in-memory shared primary confirmation, repeat suppression, 207-roster outage then recovery/new unknown, different shared fee yields one blocked preview, immutable files, repeated blocker quiet, cache lock/path/session gates, no watcher lines/primary writes); `node tools/league-expansion/verify-a5-january-ledger.mjs`; `node tools/league-expansion/verify-a5-january-rosters.mjs`; `node verify-transfer-request-budget.mjs`; `node verify-transfer-source.mjs`; `node verify-live-squads.cjs`; `node verify-live-sync.mjs`; `node tools/league-expansion/verify-a5-january-career.cjs`; `node tools/league-expansion/verify-a5-admission.cjs`; `node tools/league-expansion/verify-a5-loans.cjs`; `node tools/league-expansion/verify-a5-draft.cjs`; `node tools/league-expansion/verify-a4c-runtime.cjs`; `node tools/league-expansion/verify-expansion-publication.cjs` (static plus positive/contaminated synthetic artifact checks). No live source or quota calls, actual browser/Pages build not run. Staged whitespace, secret/private-data review before push.
- **Files changed since queue core:** `refresh-live-squads.mjs`, `tools/league-expansion/{rehearse-january-review.mjs,january-review-queue.mjs,january-transfer-ledger.mjs,verify-a5-january-review-queue.mjs,verify-a5-january-transfers.mjs,verify-expansion-publication.cjs,A5-JANUARY-REVIEW.md}`, `HANDOFF.md`. No runtime assets, main, current career data or scheduled tasks changed. Exact next step at top.

## A5.7d historical intermediate — queue, source facts and snapshot core (Codex, 2026-12-30)

- Done: `january-review-queue.mjs`: persistent, profile-scoped, deterministic case IDs (known stable player+origin, unknown ESPN listing+club), material revisions and non-deliverable previews, normalized uncertainty/verification prompts and source links, no duplicate/repeated or outage-only alerts. Unseen cases stay held; a uniquely compatible current validated permanent/free event may mark a known case ledger-recorded-inactive, not approved. Contradictions and unknowns remain held. Later immutable ledger conflict preflight captures exact implicated event and related evidence and returns no projection; no ledger modifications. Monitor retains valid per-club comparison snapshots with actual observation date/season, separate from fresh coverage; never replaces unavailable roster with stale evidence. Typed hold reports include small explicitly unconfirmed source facts, not raw responses.
- Files: `tools/league-expansion/{january-review-queue.mjs,verify-a5-january-review-queue.mjs,january-transfer-ledger.mjs,monitor-january-rosters.mjs,january-transfer-evidence.mjs}`, `HANDOFF.md`. Checks: new queue verifier, existing January roster and transfer evidence (including cached runner old behavior) verifiers passed; diff/confidentiality scan before push. No actual event, queue state, notification or captured roster committed.
- At that checkpoint (completed above): runner cache-only state, conflict preflight, preview output and integrated tests/docs remained. Existing January Transfer Review automation inspected read-only: it reads completed main `refresh-live-squads.yml` job logs under `LIVE_SQUAD_REVIEW`, falls back to `live-squad-review` artifact, dedups via stable IDs/history. Do not edit the automation, emit expansion watcher lines or install any live job before approval.

## A5.7c completed — inactive January ledger and version-specific opening (Codex, 2026-12-30)

- **Done:** new seed `data/market-candidates/expansion-a5-january-ledger.json` is empty, inactive, and excluded from Pages. `january-transfer-ledger.mjs` validates and append-stages only actual stable-key European permanent/free evidence; primary/expansion shared route/date/type/fee is counted once, preserves prior ledger entries and exact evidence, leaves unknown fee null and zero only for confirmed free moves. Rejects new identities, untracked routes, MLS, loans/known third-party rights, conflicting dates/types/fees and invalid dates. Later primary duplicates dedup without rewriting the staged original. An incompatible already-confirmed primary event or conflict with a previous staged event fails closed; A5.7d must surface that review rather than hide it.
- **Shared runner:** explicit offline rehearsal only: `LIVE_SQUAD_DATE=2027-01-10 node refresh-live-squads.mjs /tmp/your-complete-cache --expansion-rehearsal`. Reuses the same broker after primary stage, 142 already-read primary roster promises, current in-memory confirmed primary events and 66 cached expansion rosters (208 total). Output `expansion-ledger.json`, `expansion-roster-report.json`, `expansion-evidence-report.json` stays in the supplied cache directory, never primary ledger/review or watcher logs. Writes use atomic file replacement; use a separate cache for each concurrent rehearsal, and keep cache/source captures out of Git. No production expansion caller, new workflow or authenticated branch calls. MLS season defaults to 2026 pending 2027 validation.
- **Browser/runtime:** only a separately approved new release manifest with explicit liveSquads approval and active ledger of the exact new version could consume events; no actual release registered, no default/registry selection change, no draft asset imported. Fresh profile projects only the coherent opening-date prefix; restored saves use their saved prefix (verified scoped entries) and cannot opt into later events. Moved expansion rows preserve stable provenance, assigned OVR/POT, value, role and labelled reference wage; original rights/loan/contract evidence remains immutable, new registration does not imply an exact contract or verified title. Effective seller uses registration under labelled-estimate, verified-only remains held without new exact evidence. European January budget delta applies confirmed fees once; no MLS wallet or incoming/loan authorization. Original seven-league behavior preserved. The release requires deliberate re-versioning/approval of staged entries, not toggling candidate active.
- **Checks passed:** `node tools/league-expansion/verify-a5-january-ledger.mjs` (permanent/free paths, late shared primary event, immutable replay, scope/eligibility/cutoff/conflicts); `node tools/league-expansion/verify-a5-january-transfers.mjs` (actual refresh script with 208 fabricated cached rosters, in-memory shared primary confirmation, two staged moves, repeat stable, no primary writes/watcher lines, plus A5.7b coverage); `node tools/league-expansion/verify-a5-january-career.cjs` (temporary approved test version only: coherent-date cutoff, three transfers, exact OVR/POT/value/wage/role, source/effective rights, route/loan gates, fees, save round trip, extended ledger and genuine old v3 save isolation); `node verify-transfer-request-budget.mjs`, `node verify-transfer-source.mjs`, `node verify-live-squads.cjs`, `node verify-live-sync.mjs`, `node tools/league-expansion/verify-a5-january-rosters.mjs`, `node tools/league-expansion/verify-a5-draft.cjs`, `node tools/league-expansion/verify-a5-admission.cjs`, `node tools/league-expansion/verify-a5-loans.cjs`, `node tools/league-expansion/verify-a4c-runtime.cjs`, `node tools/league-expansion/verify-expansion-publication.cjs` (static only). No real source requests, synthetic events only in temporary memory/cache, no built Pages or actual live browser test yet (A5.7e/A6 respectively). Whitespace and public-repo credential/private-data inspection before push.
- **Files changed since core checkpoint:** `live-squad-model.js`, `p2-opening-catalogue.js`, `market-expansion-policy.js`, `refresh-live-squads.mjs`, `data/market-candidates/expansion-a5-january-ledger.json`, `tools/league-expansion/{january-transfer-ledger.mjs,monitor-january-rosters.mjs,a5-rehearsal.cjs,verify-a5-january-ledger.mjs,verify-a5-january-transfers.mjs,verify-a5-january-career.cjs}`, `HANDOFF.md`. Core checkpoint `596d03d` already on branch. Exact next step at top.

## A5.7c historical intermediate — inactive ledger core (Codex, 2026-12-30)

- Done: added immutable, profile-scoped event projection and append/dedup validation. Core uses actual draft's stable primary/expansion keys and merged baseline. Only tracked European permanent/free routes can be staged; the same primary event counts once, discrepancies held, unsupported primary/expansion routes fail closed. Existing primary projection unchanged.
- Changed: `live-squad-model.js`, `tools/league-expansion/january-transfer-ledger.mjs`, `tools/league-expansion/verify-a5-january-ledger.mjs`, `HANDOFF.md`. No actual event or release data committed.
- Checks: new ledger synthetic verifier passed (three route types, immutable replay, duplicate shared fee, holds, coherent cutoff); static publication guard passed. Actual built Pages check deferred to A6. Staged diff and public-repo credential/private-data inspection before push.
- At that checkpoint: runner/runtime wiring not yet done (completed above).

## A5.7b completed — typed evidence and shared request management (Codex, 2026-12-30)

**Done, inactive:** previous checkpoint `0d13dd5` built the request broker (details below). This checkpoint adds `tools/league-expansion/january-transfer-evidence.mjs` and its verifier; enriches the monitor inputs with stable ID, rating, known loan/rights and unambiguous typed-source club alias lookup, and exposes `collectMonitor` for sharing validated roster inputs. No expansion event writes, profile activation, new workflow, watcher lines or changes to main.

- **Request plan:** `verifyExpansionEvidence({input,rosters,session,typedRows,now,slot,previous})` recomputes registration changes from current validated roster data, never trusts a prior review report to authorize a lookup. Pass the *same* session whose `runPrimary()` has finished. Reuses either primary receipt if it contains the route, otherwise at most two additional changed expansion clubs; cross-scope first, then intra-expansion, then firmly linked missing destinations, rotating within priority groups. Repeated clubs deduplicated. A5.7b's report is a draft evidence artifact (`active:false`, `eligibleEvidence`, `review`, `unknown`, `plannedExpansionClubIds`, actual attempts), **not an event ledger** and never consumed by saves yet. Only the existing primary importer uses the broker in its branch copy; A5.7c wires the expansion evidence call into that same runner. No standalone live runner exists.
- **Proof:** both available complete rosters, unique exact name/DOB, compatible ESPN ID and removal from origin; match dated typed API source, reject ambiguous provider player IDs/name collisions/type/date conflicts, including contradicting replies from both ends. PL typed feed must agree where exact TM identity and route match; unknown fee stays null (free is 0; verified typed fee only). Dec 31 European source date can map to Jan 1 under existing convention; no assumed MLS registration date. European permanent/free evidence is eligible to stage only in A5.7c, not approved for public release. MLS in/out/intra, known wrong owner, new loans or loan returns, missing destination, unknown identity or source/roster disagreement remain held. MLS outbound holds do not assume an MLS incoming window applies. Out-of-scope source destination is a review suggestion, not a move.
- **Results:** 208-club synthetic cached end-to-end rehearsal (actual A5 roster inputs with invented fixtures), tests for cross-scope both directions, intra-cohort, reuse/fallback, source conflicts, amount/date limits, rotation, MLS/loans/unknown/dual/partial holds. Prior A5.7a real ESPN report replayed through query planner: 208/208, 25 held, 0 extra queries planned. No authenticated API-Football calls, status calls, raw source captures or report files committed. Live quota/account response headers still need approval-scoped dry-run verification; provider counters + existing serialized job protect the ceiling only when all key users coordinate. Currently published main still has its own pre-expansion script; this branch's guard is not deployed. Manual/retries use only spare primary headroom, not expansion allocation. Draft MLS season selection remains unverified for 2027; January/deadline-week rehearsal through Feb 8 is not a claim of MLS's real window.
- **Checks passed:** `node verify-transfer-request-budget.mjs`, `node tools/league-expansion/verify-a5-january-transfers.mjs`, `node tools/league-expansion/verify-a5-january-rosters.mjs`, `node verify-transfer-source.mjs`, `node verify-live-squads.cjs`, `node verify-live-sync.mjs`, `node tools/league-expansion/verify-a5-draft.cjs`, `node tools/league-expansion/verify-expansion-publication.cjs` (static only), and diff whitespace/confidentiality review. No browser runtime changes; actual Pages artifact/URL checks remain A6.
- **Files changed since broker checkpoint:** `tools/league-expansion/monitor-january-rosters.mjs`, `tools/league-expansion/january-transfer-evidence.mjs`, `tools/league-expansion/verify-a5-january-transfers.mjs`, `transfer-request-budget.mjs` (reject cached refusal envelopes), `HANDOFF.md`. Exact next step at top.

## A5.7b historical intermediate — shared request broker (Codex, 2026-12-30)

- **Done:** `transfer-request-budget.mjs` defines a shared serialized primary-then-expansion session, existing 14 flagged + 8 rotating primary choice, max 22 primary + 2 additional expansion attempts per fresh scheduled run, 96 aggregate daily ceiling, four-request reserve, and headroom for remaining scheduled primary runs (00:11, 06:11, 12:11, 18:11 UTC). Manual/rerun only uses spare primary headroom, never extra expansion requests. It checks provider `/status` (documented quota-exempt) before the first paid request, then daily/minute response headers for each attempt, counts ambiguous/failed calls conservatively, stops on any refusal/invalid or missing quota evidence/UTC rollover, serializes calls with existing 6.5s spacing and never retries/refunds. Cache fixtures use no status or live API. Provider docs: https://www.api-football.com/documentation-v3 and https://api-sports.io/documentation/football/v3. Account response contents are discarded and never logged.
- **Wiring:** branch copy of `refresh-live-squads.mjs` uses the broker for original seven-league requests, with same cache and primary query ordering. Live transport only available inside the existing serialized default-branch workflow (first scheduled attempt or manual/retry), never local/branch/probe or synthetic date override. Main and workflow files unchanged; do not execute live broker on expansion. This design requires all key users to use the same existing workflow concurrency group; provider counters cannot atomically reserve against independent consumers. Authenticated quota response shape not yet live-tested; missing headers fail closed.
- **Checks passed:** `node verify-transfer-request-budget.mjs` (mocked four scheduled sessions total 96, manual/rerun, refusal and timeout, missing/stale headers, minute/daily cap, rollover, reuse, cache and branch guards), `node verify-transfer-source.mjs`, `node verify-live-squads.cjs`, `node verify-live-sync.mjs`; zero live API requests. Files changed: broker, verifier, refresher and handoff. Staged diff/confidentiality review passed. No expansion evidence or ledger automation is activated.
- **Next step at that time (completed above):** implement read-only typed evidence verifier + priority plan against the real monitor interface and mocked shared broker, including European cross-scope/intra-cohort routes and MLS/loan holds. Then run regressions and push final A5.7b.

## A5.7a — January roster monitoring infrastructure (Codex, 2026-12-30)

**Done, inactive:** extracted existing primary ESPN registry and server-side source loader into `live-squad-rosters.mjs`; the existing `refresh-live-squads.mjs` retains its 142-club selection, processing, cache, API budget, and output behavior. Added explicit ESPN-only `tools/league-expansion/monitor-january-rosters.mjs`, using immutable draft A5 candidate/ratings/A2 identity evidence and the primary confirmed ledger as-of the requested date. It covers 208 distinct ESPN and API-Football club IDs, 5,535 baseline rated identities (4,070 primary + 1,465 expansion). It checks exact name/DOB and observed provider identity, compares both registrations, flags ambiguity, unavailable rosters, missing players, and known former-club/offseason records; prior same-season snapshot can flag previously unseen/unrated arrivals. Primary-only moves remain in the existing sync. It writes no ledger, never approves a move, never uses the API key, and does not emit watcher review lines. Run manually and redirect stdout to an excluded or temporary path:

```sh
node tools/league-expansion/monitor-january-rosters.mjs 2027-01-01 > /tmp/expansion-roster-report.json
# Optional offline cache directory (roster-ID.json), prior report, MLS season:
node tools/league-expansion/monitor-january-rosters.mjs 2027-01-02 - /tmp/expansion-roster-report.json 2026
```

- **Club IDs:** all 66 provider crest responses obtained and visually matched to the intended clubs via `https://media.api-sports.io/football/teams/{id}.png`, including San Diego FC 25484 (ESPN 22529). Updated note in `api-football-clubs.json`; no logos or raw provider responses committed. Verified all 208 mapping IDs are unique and the two reserve-team mappings are preserved.
- **Real ESPN dry run:** 208/208 responses, 25 held, 0 eligible for typed-source lookup, 0 API-Football requests; live rosters read on 30 Dec with simulated review date 1 Jan, not a real future snapshot. 19 identity conflicts (mostly missing provider DOB), 3 known MLS former-club/offseason listings (Jones, Corcoran, Harris), 2 dual listings (Bamba, Kaba), 1 unknown destination (Saidi). Do not interpret these as confirmed January transfers. No roster report or raw snapshot committed.
- **Limitations:** MLS query defaults to 2026 as in the audited baseline; explicit 2027 option available, but validate current-season coverage and transition rules before choosing it. New unmatched listings need a prior successful same-season snapshot; first scan cannot establish their change date. The primary ledger is read from the checkout, so fetch/pull latest branch and reconcile approved primary updates before release; a future expansion-specific ledger is not yet implemented. ESPN alone cannot establish transfer type, date, rights, ownership, fee or signed contract.
- **Files:** `live-squad-rosters.mjs`, `refresh-live-squads.mjs`, `api-football-clubs.json`, `tools/league-expansion/monitor-january-rosters.mjs`, `tools/league-expansion/verify-a5-january-rosters.mjs`, `HANDOFF.md`.
- **Checks passed:** `node tools/league-expansion/verify-a5-january-rosters.mjs` (all directions, partial/duplicate/identity/unknown/old-only cases, stale MLS registration, deterministic reports), `node verify-transfer-source.mjs`, `node verify-live-squads.cjs`, `node verify-live-sync.mjs`, `node tools/league-expansion/verify-expansion-publication.cjs` (static only), and live roster scan above. No browser/runtime changes; actual Pages artifact/URL checks still A6. Staged diff and credential/private-info inspection passed before push. No main changes, no new scheduled job, no published expansion.

## A5 part 6 — January sync with a second source (Claude, 2026-12-30)

**Update 2026-12-30: live on main.** `9c6bbd5` added the reserve-team fix and source code (142 clubs only, no expansion files); `e55e5df` switched API-Football ON after the owner reviewed the terms issue (they grant no publication licence) and accepted it for a free, little-used site. If API-Football objects, remove the two env lines from `refresh-live-squads.yml` and find another source. Revisit before adding ads, charging or significant growth. First real use is 1 January 2027; watch those runs.

- `transfer-source.mjs` (pure matching rules), `api-football-clubs.json` (208 provider club IDs; San Diego FC was found by name only and needs confirming before use), and a new block in `refresh-live-squads.mjs`. The key comes from the `API_FOOTBALL_KEY` repo secret; without it that block is skipped.
- **Rule:** a deal is confirmed only with a matching source move (name, both clubs, date, one clear type), the player on the new ESPN roster by exact name and birth date, and gone from the old one. The Premier League feed must not disagree on type. Loan returns, conflicts and unclear names stay held. Unknown fees stay null.
- **Requests:** at most 22 clubs a run, four runs a day (free limit 100). Clubs with roster changes first, then a rotating sweep.
- **Existing bug, now fixed here and on main:** RC Celta Fortuna and Real Sociedad II used their parents' ESPN IDs, so their rosters were empty and first-team call-ups looked like transfers. A 1 January simulation went from 11 review items to 2 (Marc Domenech, Hugo López; both real roster differences to check).
- **Accuracy on summer 2026:** of 133 testable Premier League arrivals, 131 matched with the correct type, 0 wrong, 2 held (nicknames). This tested matching, not the roster checks, because past rosters are unavailable.
- **Checks:** `verify-transfer-source.mjs` (invented January, real sync script), `verify-live-squads.cjs`, `verify-live-sync.mjs`, and a read-only GitHub dry run dated 1 January (142 rosters, 10 requests, 2 held, 0 confirmed). Edit `tools/league-expansion/january-dry-run.txt` to run it again.
- **Limits:** every refresh date seen in the source was a Monday, so confirmations may lag by up to a week. Moves from tracked clubs to untracked clubs are not detected by this block. No real January deal has been through it yet.

**Next step at that time (superseded):** (1) watch the first January sync runs on main; (2) Phase A: event routing for the new cohorts, whose profile still has `liveSquads:false`; (3) the open items in part 4.

## A5 part 5 — January transfer source test (Claude, 2026-12-30)

**No runtime or live-site change. Source not yet adopted; owner decides after seeing the results.**

- **Why:** the Transfermarkt archive's page says its pipeline is paused since mid-July 2026. ESPN's `transactions` endpoint is empty after September 2025 for all ten leagues. ESPN rosters still work.
- **Test:** a read-only probe script, since removed; the repo secret `API_FOOTBALL_KEY` was never printed. It used 9 of 100 free daily requests.
- **Works on the free plan:** `/transfers?team=ID` returned moves into September 2026 for Man City 50, Chelsea 49, Sporting 228, Ajax 194, Inter Miami 9568 and Barcelona 529. `/teams?season=2026` is refused (free seasons are 2022–2024), so team IDs must be mapped another way.
- **Accuracy:** all 20 permanent or free first-team summer arrivals at City and Chelsea in the Premier League feed were present with the same origin.
- **Handle in any importer:** the same move often appears twice one day or more apart; names are abbreviated and carry no birth date; fees are almost always absent.
- **Unproven:** speed. The newest record per club was refreshed on 28 or 21 December (both Mondays), so refreshes may be weekly.

**Next step at that time (superseded):** owner go-ahead, then build the importer on this branch: ESPN roster change finds the club, API-Football supplies date and type, both rosters confirm registration, everything else stays held for review. Any live-site change is separate and needs explicit approval.

## A5 part 4 — loan return clock implemented (Claude, 2026-12-30)

**Owner decision (chat, 2026-12-30):** build the loan fix with the proposed dates. 18 loans end 30 June 2027; Turner and Moreno end 31 December 2027. 14 of the June dates have no published term and stay labelled as estimates. Terms and sources: `tools/league-expansion/a5-loan-terms.json`. Not a release approval.

- `market-expansion-policy.js`: under `labeled-estimate`, a loan row without a reviewed return clock is refused. `verified-only` is unchanged.
- `p2-opening-catalogue.js`: `expansionLoanCommitments()` (empty for every published profile) and checks that let a returned player be traded by his owner. A declared owner must match a real modelled club exactly.
- `real-loans.js`: `settleExpansionLoans()` is separate from the one-time `settleStartingLoans()`. The saved return record is the only marker, so each loan settles once. 12 players rejoin modelled owners; 8 leave with a record but no invented squad.
- `calendar.js` runs it daily, at season end and on load. `transfer-deals.js` files each return in its own window. `market-values.js` labels a December estimate as an estimated day. Cache suffixes bumped in `career.html`.
- `build-a5-candidate.sh` rebuilds all A5 drafts in order. `a5-rehearsal.cjs` is the shared test harness.
- **Not modelled:** purchase options and Turner's conditional purchase obligation are never exercised; new loans involving these clubs stay held.
- **Checks:** new `verify-a5-loans.cjs`; `--seasons` plays a real season, save, rollover, reload and on to January 2028 (about 9 minutes). All 20 returned once and reloading added none. `verify-league-expansion-a1 --baseline d8ca62f` (seven original careers), `verify-a5-draft`, `verify-a5-admission --season`, all A3/A4 verifiers, publication, live-squads, live-sync, transfer-replacement, recruitment, development, generation, fitness and archive checks passed. A normal Bournemouth career loaded, saved and reloaded in real Chrome with no page errors. No expansion career has been opened in a browser.
- **Watch:** New England had one keeper in January 2028 after Turner left. The season-end step took about 25s for a published career and 30s for the rehearsal in this Node harness; expansion summer steps of up to six days took 18–39s. Not measured in a browser; check speed before release.

**Next step at that time (superseded):** (1) choose a working January transfer source (the archive is stale; see part 2), then build version-pinned event routing for the new cohorts; (2) CPU clubs still buy nobody from the new leagues; (3) eight held ratings and nine price proposals remain open for the owner; (4) first browser test of an expansion career.

## A5 part 3 — approved rating corrections applied to a new draft (Claude, 2026-12-30)

**Owner decision (chat, 2026-12-30):** apply the confident corrections and leave the uncertain ones. 77 applied; 8 kept at their A3 rating (Doumbia, Nicolás Fernández, Ernst, Hamache, Baouf, Plug, Mendonça, Costarelli; reasons in `a5-owner-decision.json`). This approves draft ratings only, not release, the loan clock, the nine price proposals or publication.

**Use these files from now on (all inactive, excluded from Pages):** `data/league-expansion/ratings-values-a5.json`, `data/league-expansion/finance-a5.json`, `data/market-candidates/expansion-a5-candidate.json`. The A3/A4A/A4C files are unchanged history.

- `apply-a5-ratings.cjs` first reproduces all 1,465 A3 valuations and the A3 summary exactly, then changes only the 77 rows. Shared maths moved to `a5-model.cjs`. `build-a4a.cjs` and `build-a4c.cjs` accept optional `EXPANSION_*` environment inputs; defaults still replay the old files byte-identically.
- Estimated value of the 77 fell from EUR 245.9m to 128.7m in total. A lower rating alone never raises a price (8 rows keep their A3 price). Budget references moved for 20 European clubs. The nine pending price proposals are unchanged.
- Known residual: Viseu is still sixth in Liga Portugal by top-11 mean (74.91), above Vitória Guimarães (74.45). Cambuur is ninth (74.27) because three of its players were held.
- **Checks:** new `verify-a5-draft`, plus `verify-a5-ratings`, `verify-a5-admission --season` (now uses the A5 candidate; 1,445 signable, squads 20–31 after summer), `verify-a4c-data`, `verify-a4c-runtime`, `verify-a4b`, `verify-a4a`, `verify-a3`, `verify-expansion-publication`, `verify-live-squads` all passed. No browser test; no runtime file changed. CPU buying from the new leagues is still 0 of 228 moves.

**Next step at that time (superseded):** (1) owner approval of `A5-LOAN-CLOCK.md`, then implement it; (2) choose a working January transfer source, then version-pinned event routing for the new cohorts; (3) the eight held ratings and nine price proposals remain open for the owner.

## A5 part 2 — drafts prepared for owner review (rating part superseded by part 3) (Claude, 2026-12-30)

**Nothing in this part is applied.** A3 ratings, the A4C candidate, runtime files and main are unchanged.

**Finished:**
- **Network access:** Claude's workspace now reaches `site.api.espn.com` and the Transfermarkt archive (`pub-e682...r2.dev`). Open issue 4 below is resolved.
- **Rating proposal:** `tools/league-expansion/draft-a5-ratings.cjs` writes `data/league-expansion/rating-proposals-a5.json` (`PROPOSED-NOT-APPLIED`). Scope is the 105 regular participants with no usable price; 85 would drop by 1 or 2 and none would rise. Ten use a recovered archive price (exact birth date + name + club, `a5-recovered-prices.json`); the rest use the average pull seen on priced regulars in the same league. Held-out error 0.43–0.53 OVR, against 0.80–1.55 if ignored. Reviewed and editorial ratings are excluded.
- **Loan return clock:** design in `tools/league-expansion/A5-LOAN-CLOCK.md`; not implemented.
- **Live registration audit:** `audit-a5-registrations.py` wrote `registration-audit-a5.json`. All 66 rosters loaded; 1,461 of 1,465 still listed at their club, none listed elsewhere, 4 without an ESPN match (Saidi, Corcoran, Malachi Jones, Alex Harris), no unknown athletes. This confirms registration only, not rights or contracts.

**Issue for the live game (January sync):** the transfer archive was last modified 2026-09-05 and has almost no moves dated after 1 July 2026. `refresh-live-squads.mjs` only auto-confirms moves dated in that archive, so unless it updates, January deals will not be confirmed automatically. The roster comparison still raises review candidates. Main was not changed.

**Next step at that time (superseded):** (1) get owner approval or edits on the rating list; then apply it as a new versioned draft, recompute dependent valuations, A4A finance and the A4C candidate, and never edit A3 in place; (2) get approval on the loan clock, then implement it; (3) version-pinned event routing for the new cohorts, after choosing a working January transfer source.

**Checks:** new `verify-a5-ratings.cjs` (byte-identical replay, all 1,183 A3 price proxies and 1,407 model ratings reproduced) plus `verify-a5-admission`, `verify-a4c-data`, `verify-a4c-runtime`, `verify-a4b`, `verify-a4a`, `verify-a3`, `verify-a2d`, `verify-expansion-publication`, `verify-live-squads`, `verify-potential-model` and `verify-player-development` all passed. No browser test, because no runtime file changed.

## A5 part 1 — signing standard DECIDED and implemented (Claude, 2026-12-30)

**Owner decision (chat, 2026-12-30): option A.** New cohorts use the published seven-league standard: labeled estimates are allowed, known loans stay blocked. This supersedes older notes below that require individually verified rights/contracts or date-specific approval for simulated MLS sales. It does not approve release, ratings, the nine price proposals or publication. In the live game 1,811 of 4,081 market players already have no known contract end.

**Implemented (all still inactive):**
- `market-expansion-policy.js`: manifest field `admissionStandard`. Default `verified-only` keeps the A4C behavior; `labeled-estimate` is the owner's choice and must be set by the future release manifest. Unknown values are refused. Known loans, a known different owner, unapproved rows and pending prices stay blocked.
- MLS clubs can sell through the ordinary fee/wage/cover/consent negotiation. MLS buying, MLS free-agent mechanisms and every loan involving a new cohort stay held.
- `p2-opening-catalogue.js`: academy players and others who join these clubs during a career can be traded.
- `cpu-contracts.js`: unknown Portuguese/Dutch contracts get the same estimated term at the first summer review as existing clubs.
- `career-generations.js`: MLS clubs get ageing, retirement and academy replacement. MLS contract renewal/release remains held.
- New `tools/league-expansion/verify-a5-admission.cjs` (`--season` adds a simulated half-season and first summer). It uses the real candidate rows with approvals that exist only in a temporary copy.

**Results:** 1,445 of 1,465 signable (Portugal 449, Netherlands 483, MLS 513); the 20 blocked rows are the known loans. After the first summer all 66 squads had 20–31 players. Transfer rounds took about as long as with the current market. 36 verifiers passed, and a new Bournemouth career loaded in real Chrome with no page errors. No expansion career has been tested in a browser yet.

**Open issues found:**
1. **CPU clubs rarely buy from the new leagues:** 0 of 233 moves in the one simulated half-season. Not blocked (21 viable bids in a one-day sample), but 28 clubs have 20 or fewer rated players and the CPU seller rule needs more than 20. Resolve held identities before tuning.
2. **The 20 opening loans never end.** Rows without an exact end date stay blocked for the whole career. The live game estimates 30 June 2027; an equivalent return clock is needed.
3. **Rating outliers:** regular starters with no price evidence get the full exposure bonus with nothing to balance it. Académico de Viseu has the fifth-highest top-11 mean in Liga Portugal (76.2), above Vitória Guimarães (74.7), with Kahraman, Messeguem and Clóvis at 79. Also check Arouca (Barbero 79) and SC Cambuur. No rating changed.
4. **Claude's shell cannot reach** `site.api.espn.com` or the Transfermarkt archive host, so A5 live-feed work must run in Codex or GitHub Actions.

**Next step at that time (superseded):** (a) draft corrections for item 3 for owner approval; (b) design the loan return clock in item 2; (c) Codex: current-registration audit and version-pinned live events, as in the A5 section below.

## Completed

- **A1**: registry and capability/readiness gates, catalogue profile version isolation, market-club selection boundaries, and UEFA/schedule exclusions. Seven leagues/142 original playable clubs remain unchanged. Prospective cohorts: Liga Portugal (18 clubs), Eredivisie (18), MLS (30).
- **A2A/B/C**: official-source and ESPN cohort identity/registration/position/participation audits, including Dutch/Portuguese reserve distinctions and MLS offseason/transition-season decisions. All three cohorts remain inactive.
- **A2D**: cross-cohort and existing-catalogue identity reconciliation; unique personKey, canonical observed registration, separate rights/ownership and loan flags, conflicting evidence retained. 2,547 observations / 2,543 identity groups, 1,457 ready-for-rating-review groups.
- **A3**: 1,465 staged ratings/potential/valuation drafts (Portugal 451, Netherlands 484, MLS 530), including eight explicit position-only adjudications. 236 existing keys retained; 23 already-reviewed OVRs preserved exactly; 35 new editorial OVR proposals and seven separate potential ceiling proposals. 991 dated-anchor valuation estimates, 282 model-only, 191 conflicts, one stale-anchor hold. No live catalogue or existing save has changed. See `tools/league-expansion/A3-RATINGS-VALUES.md` for methodology, caveats and handoff.
- **A4A**: 66 inactive club profiles (18/18/30), 1,465 unchanged canonical player keys/OVRs/POTs with GBP financial references, separate source evidence, 29 prospective-value audits and nine proposed corrections. 470 exact MLS Players Association wage disclosures from October 9, 2026, and 125 unverified public Salary Sport estimates from matched A2D reports. 12 large European report/model wage conflicts held. No usable club budgets, wage commitments, cap charges, new recruitment or actual cash assertions; MLS proposed budget/wage screens explicitly null pending A4B. Source evidence, compilers, tests and results: `tools/league-expansion/A4A-FINANCE.md`. Root Pages config excludes `data/league-expansion`; static and synthetic artifact checks passed.

- **A4B**: inactive MLS transfer-only rules and evidence adapter; 30 September 15, 2026 official GAM disclosures, 820 observed registration rows, 530 mapped A3 people, eight documented-club-rights records, 17 known loans, zero exact MLS contract expiries. Distinct outbound/inbound/intra-MLS/free/loan gates, USD/GBP reference conversion, historical-only 2026 salary and revenue references, separate current cap/cash/slot/rights fields all withheld. Verified Sprint Season and full-season competition calendar, but 2027 registration/roster-budget/transition-contract rules remain unverified. See `tools/league-expansion/A4B-MLS-POLICY.md`. All scenario tests offline; no browser runtime or original staged inputs changed.

- **A4C**: 66-club / 1,465-player runtime-shape rehearsal, 236 stable keys retained, eight old non-recruitable rows explicitly withheld, 20 loan blocks, nine price proposals NOT applied. New candidate marker is nonselectable and rejected on restore; no real expansion release asset is loaded. Profile-scoped approval gates, separate MLS outbound vs inbound route, modeled European budget/wage controls, USD reference display, current ownership/contract/loan/sale guards, neutral development and guarded CPU lifecycle/market loops. Synthetic profile tests in actual classic runtime pass; seven original careers/v7 parity preserved. Both audit and candidate directories excluded from Pages. See `tools/league-expansion/A4C-INTEGRATION.md`.

## Half-done / known issues

No partial coding task remains in A4C. The expansion is not a released feature; A3/A4 are reviewed **drafts**, not release approval:

### Owner-reported A3 release issues (2026-12-30)

- **High-potential valuation calibration:** Cavan Sullivan's €6.25m draft is too low for 77 OVR / 89 POT. Audit similarly underpriced high-potential players across all three leagues against the existing transfer economy and comparable OVR/POT/age peers; retain observed dated prices separately from gameplay estimates. A4A audited 29 players and proposed €25m for Sullivan (77/89) plus eight other independently flagged revisions; **owner approval remains open**. Original observed quotes/immutable A3 valuations remain separate. See the full table in A4A-FINANCE.md.
- **Published asset boundary:** Keep the entire `data/league-expansion/` staging directory out of the published GitHub Pages site. The repository may retain audited drafts on the expansion branch; eventual release should emit only approved runtime assets outside that directory. Added root Jekyll exclusion and `verify-expansion-publication.cjs` (static and synthetic artifact checks pass). **Still a release blocker:** run it against the actual generated Pages artifact, verify equivalent exclusion if custom deployment, and confirm direct requests to staged paths return no draft files after approved publication. Jekyll is unavailable locally; no production build or deployment was performed. A public GitHub branch is still public; exclusion from Pages is not confidentiality.
- Claude reviewed `cff247d`: according to the owner, all 30 checks passed, and browser testing found no change to current careers or saves. This is reported independent review, not a fresh browser rerun by Codex.

### Other release gates
- 1,078 identity groups remain withheld from rating; 287 limited-evidence ratings, 474 additional price holds, 20 loan-restricted rating drafts. 13 clubs lack two eligible GKs; 24 clubs fail at least one broad position-coverage floor. Do not fabricate cover or automatically admit held rows.
- The eight new positional reviews, 35 proposed ratings and seven proposed potential ceilings still need release review; never overwrite the existing approved ratings/ceilings.
- Echeverri's verified Benfica loan points to Manchester City ownership; preserve sale block, correct rights based on evidence and do not invent an exact loan expiry. Many other contract/ownership and loan statuses remain unresolved; single-source expiry month is not an exact day.
- Direct current Transfermarkt and Capology coverage was unavailable during intake. A4A obtained dated MLS association base/guaranteed compensation and extracted exact matched but unverified Salary Sport reports; wages/fees/values remain historical references or modeled gameplay estimates. 60 MLS and 810 European rated players lack matched wage evidence; 12 European wage conflicts remain held. A4B has staged conservative MLS rights/roster-budget policy and historical USD references; USD runtime display, two-way recruitment, real 2027 registration/cap/contract rules, and eventual fixtures/playoffs are not implemented. The 2026 official club roster-profile PDF could not be retrieved; no current slots, budget charges or contract terms are inferred from it. 2027 Sprint competition schedule is confirmed, but specific 2027 registration windows and transition financial/contract rules remain unverified; revisit A5. MLS outbound sales must not be held solely because the MLS **incoming** window is unverified, but still need date-specific rights, current contract, receiver registration, consent, MLS approval, fee/wage terms and seller cover.
- Raw source snapshots and private checkpoint archives are deliberately not committed. The staged derived ledgers retain source links/hashes and are sufficient for A4. The offline verifier works from this checkout alone; an exact historical rebuild of A2/A3 requires the original captured source snapshots (A3 needs the three hashed standings files in its source manifest). Do not claim a refreshed source matches the historical digest unless verified.
- Our A1–A4B tests below are offline/VM checks; Claude independently reported the A3 browser review through the owner. No new-league browser, full market-release, save-migration or production-deployment acceptance yet. The original A2D transfer-harness limitation was repaired upstream by Claude and passes now.

## Original A5 scope (partly done; see START HERE) — live source verification and version-pinned events

Read `tools/league-expansion/A4C-INTEGRATION.md`, `A4B-MLS-POLICY.md`, `A4A-FINANCE.md`, `A3-RATINGS-VALUES.md` and existing `live-squad-model.js`, `refresh-live-squads.mjs`, `live-squad-reviewed.json`, source/hold ledgers and A1 integration contract. Validate date-specific registration/rights/contracts/options/loan (especially Echeverri, MLS tracker, free agents, trade mechanisms, missing official 2027 registration/budget/transition rules and MLS roster profiles), corroborate identity/registration and confirm applicable receiver windows. Preserve unknown dates and withhold unresolved groups/loans. Do not alter the public main branch's existing 7-league refresh process or rebase old careers. Define approved future new-version roster/finance compiler and append-only event prefix, separate old and candidate profile eligibility; pin live projection to the coherent opening date and restore stored prefix rather than refreshing old careers. A4C's candidate marker is **never** a playable save version. A future owner-approved release generates a separate immutable runtime asset (not from URLs in browser, and not the excluded draft), with exact canonical membership and calibrated finance; no approval can be inferred from the draft. Review the nine price corrections and remaining ratings/values/rights with the owner before admission; rebuild budget basis if changed. Specify legitimate modeled career-local MLS outbound authorisation/expiry and future years, never pretend a real-world hypothetical deal was authorised. MLS incoming and new-cohort loans remain held until the specific rules/terms/clock are verified and implemented.

A6: full approved market and old-save acceptance, actual built/publication-boundary checks for both draft directories and post-release direct staged-path denial, owner's explicit publication and merge approval. B/C (background/playable divisions) remain subsequent work, not Phase A.

## Files changed in first shared checkpoint

- Registry and runtime hooks: `league-world.js`, `world-season.js`, `european-qualification.js`, `fixture-refresh.mjs`, `refresh-live-squads.mjs`, `p2-opening-catalogue.js`, `career-clubs.js`, `club-squads.js`, `transfer-market.js`, `transfer-offers.js`, `outgoing.js`, `index.html`, `career.html`.
- Derived data: `data/league-expansion/liga-portugal-a2a.json`, `eredivisie-a2b.json`, `mls-a2c.json`, `identity-reconciliation-a2d.json`, `ratings-values-a3.json` (same directory; all inactive).
- Audit/compilers/review: `tools/league-expansion/audit-portugal.py`, `audit-eredivisie.py`, `audit-mls.py`, `reconcile-a2d.py`, `build-a3.cjs`, `a3-editorial.json`.
- Verifiers: `verify-league-expansion-a1.cjs`; `tools/league-expansion/verify-{portugal-a2a,eredivisie-a2b,mls-a2c,a2d,a3}.cjs`.
- Documentation: `LEAGUE_EXPANSION.md`; `tools/league-expansion/A2A-PORTUGAL.md`, `A2B-EREDIVISIE.md`, `A2C-MLS.md`, `A2D-RECONCILIATION.md`, `A3-RATINGS-VALUES.md`; `HANDOFF.md`, `AGENTS.md` (branch workflow pointer only).

## Checks on this checkpoint (2026-12-30)

All passed on the A1–A3 runtime/data tree based on main (unchanged by this handoff-only checkpoint). Claude’s additional 30-check/browser review is recorded above as reported by the owner:

- `node tools/league-expansion/verify-portugal-a2a.cjs`, `verify-eredivisie-a2b.cjs`, `verify-mls-a2c.cjs`, `verify-a2d.cjs`, `verify-a3.cjs` (same tools directory).
- A3 original-standings rebuild via `build-a3.cjs` into a temporary file: byte-identical; `verify-a3.cjs` with original source hashes also passed.
- `node verify-league-expansion-a1.cjs --baseline <published d8ca62f checkout>`: all seven original career starts, v7 roundtrip, registry and disabled gate parity. Main's newer commits are docs-only.
- `node verify-potential-model.mjs`, `node verify-player-development.mjs`, `node tools/phase2/verify-forward-review.cjs`, `node tools/phase2/verify-positional-review.cjs`, `node verify-transfer-replacement.mjs`, `node verify-career-fitness.mjs`, `node verify-live-squads.cjs`.
- `git diff --cached --check`: passed. Staged credential/private-info audit: no matches for private keys, common API/provider tokens, JWTs, literal credential assignments, authorization strings, credential URLs, private paths/Library IDs or private-contact fields. Source URL domains/JSON field names reviewed; player identity data is from publicly listed sporting sources. No raw archives/checkpoint bundles included. Pattern checks are not a mathematical guarantee of absence of secrets.

## Prior checkpoint — owner release issues

- Changed: `HANDOFF.md` only; no implementation or catalogue changes.
- Checks: `git diff --cached --check`, staged confidentiality scan; previous A1–A3 verification still applicable.
- Next step at that checkpoint was A4A (now complete as a draft).

## Historical checkpoint — A4A completed (2026-12-30)

- **Finished:** `data/league-expansion/finance-a4a.json`, `european-wage-evidence-a4a.json`, `mlspa-wage-evidence-a4a.json`; `tools/league-expansion/extract-{mlspa,european-wage}-a4a.py`, `build-a4a.cjs`, `verify-a4a.cjs`, `verify-expansion-publication.cjs`, `A4A-FINANCE.md`; root `_config.yml`; this handoff. No browser runtime file changed. Original A1–A3 inputs remain byte-for-byte unchanged. A4A derived data can replay independently from repo; original source extraction requires uncommitted raw captures.
- **Half-done / release issues:** None of the 66 clubs is released. Owner's approval on nine price proposals, 12 wage-report conflicts, original 474 valuation holds, roster/loan/rights/contract gates, actual Pages artifact and post-release URL checks remain. No wallet, current salary, actual cash/payroll or MLS cap charge inferred. Need A4B policy; no part of A4B implementation begun.
- **Checks passed:** both source evidence extractors reproduced byte-identically from raw sources, finance rebuild from repo inputs reproduced byte-identically. `node tools/league-expansion/verify-a4a.cjs`, `verify-expansion-publication.cjs`, `verify-a3.cjs`, `verify-a2d.cjs` (same tools dir); positive/negative synthetic site artifact test (not actual build); `node verify-transfer-replacement.mjs`, `verify-recruitment-strategy.mjs`, `verify-potential-model.mjs`, `verify-player-development.mjs`, `verify-career-fitness.mjs`, `verify-live-squads.cjs`, `verify-live-sync.mjs`, `tools/phase2/verify-positional-review.cjs`, `verify-league-expansion-a1.cjs --baseline <published d8ca62f checkout>` all seven original career starts and v7 roundtrip. No new failures. Independent browser review only at A3 as reported by owner; no actual Pages build or deployment from branch.
- **Pre-push checks:** Git staged diff whitespace check and staged secret/private-information pattern scan (including new data and source URLs). No raw capture, credential, private contact or personal workspace path included. Public sporting salary reports and source URLs are deliberate modeled/evidence inputs.
- **Next step at that time (superseded):** A4B as detailed above; no main merge, no publication, no activation.

## Historical checkpoint — A4B completed (2026-12-30)

- **Finished:** `data/league-expansion/mls-gam-evidence-a4b.json`, `mls-policy-a4b.json`; `tools/league-expansion/extract-mls-gam-a4b.py`, `build-a4b.cjs`, `mls-policy-a4b.cjs`, `verify-a4b.cjs`, `A4B-MLS-POLICY.md`; this handoff. All new files are outside browser imports; prior inputs unchanged. Historical MLS GAM source row sum $47,918,170, not current money. 2026 rule/2027 calendar reference, 530 player/30 club joins, 17 known loans, no exact contract expiry, no recruit or cap/wallet release. Actual deal-date confirmation gates are deliberately not taken from these files. Incoming MLS and intra-MLS hold until verified rules and club evidence; outgoing sales don't require MLS inbound window, but do require other authorization and sale conditions.
- **Half-done / known issues:** A4C not begun. 2027 transition-specific MLS registration, cap, GAM, contract and roster rules unverified, linked public roster-profile PDF unavailable; retry at A5. 2026 salary and GAM are historical only. 530 MLS candidates remain inactive, as do Portugal and Eredivisie. Prior owner-requested valuation approvals (nine, including Sullivan), all rights/loan/cohort gates and actual Pages artifact/URL checks remain. No new browser test, live site build or deployment here.
- **Checks passed:** raw public GAM extraction byte-identical; `node tools/league-expansion/verify-a4b.cjs` (including byte-identical offline rebuild, historical rules, 30 clubs/530 identities, 820 observations, synthetic directional trade/loan/free/rights/window/currency/finance gates); `verify-a4a.cjs`, `verify-a3.cjs`, `verify-a2d.cjs`, `verify-mls-a2c.cjs`, `verify-expansion-publication.cjs` in same tools directory; `node verify-transfer-replacement.mjs`, `verify-recruitment-strategy.mjs`, `verify-potential-model.mjs`, `verify-player-development.mjs`, `verify-live-squads.cjs`; `node verify-league-expansion-a1.cjs --baseline ../a1-baseline` (seven original careers, existing v7 roundtrip and published-baseline parity). Static publication exclusion passes; actual built Pages artifact check not run.
- **Pre-push audit:** staged file list, whitespace and credential/private-information pattern scan, including all generated JSON, code, and documentation; only public sporting evidence and offline policy files intended. No raw HTML/PDF or credentials committed.
- **Next step at that time (superseded):** A4C above. No merge into main, no activation, no publication.

## Historical A4C intermediate checkpoint — data compiler (integration subsequently completed) (2026-12-30)

- **Finished:** added `tools/league-expansion/build-a4c.cjs`, `verify-a4c-data.cjs` and excluded `data/market-candidates/expansion-a4c-candidate.json`. Candidate external-row patch covers 66 clubs / 1,465 rated players, preserves 236 existing external keys, separately lists eight withheld prior match-only keys, checks merged identities and retains 20 loan restrictions. Includes only runtime-shaped reference fields, no raw reports; the nine unapproved price proposals are NOT applied. European budget references recalculated from original A3 valuations, excluding known loans; no usable wallet, wage room or MLS cap/budget. All new players held. `_config.yml` and publication verifier now exclude the rehearsal assets as well as the audit directory. No browser runtime file changed or loads the draft.
- **UNFINISHED:** A4C candidate-profile runtime integration; no new opening marker is accepted by the game yet. Complete the profile isolation, data/schema validation, version-scoped guards and currency, seller/receiver, loan/contract/recruitment/replacement/development integration, then run the full regression suite. Do not activate the candidate, rebase old careers or apply price proposals.
- **Checks passed:** `node tools/league-expansion/verify-a4c-data.cjs` (66/1,465, 236 reused, 8 withheld, 20 loans, 9 non-applied proposals, unique merged keys/Transfermarkt IDs, deterministic byte-identical replay); `node tools/league-expansion/verify-expansion-publication.cjs` (static only). Prior A4B checks remain applicable because runtime is unchanged. Actual Pages artifact and live URL tests still due at A6.
- **Pre-push:** staged diff whitespace and credential/private-information pattern scan; only public football data and code, no private artifacts, paths or secrets.
- **Next step at that time (superseded):** A4C runtime wiring and synthetic acceptance per the "Exact next step" section above. Keep original historical compiler inputs verifiable from their pinned Git objects when runtime files change.

## Implementation checkpoint — A4C completed (2026-12-30)

- **Finished:** intermediate checkpoint `47ae7c7` compiled/excluded the rehearsal and added tests. This checkpoint adds `market-expansion-policy.js`, `p2-opening-catalogue.js` profile registration/route helpers and script order/cache suffixes in `career.html`; guarded market/CPU/loan/contract/outgoing recruitment paths in `transfer-market.js`, `transfer-offers.js`, `competitive-bids.js`, `outgoing.js`, `career-loans.js`, `real-loans.js`, `cpu-contracts.js`, `career-generations.js`, `dynamic-valuations.js`, `market-values.js`, `player-development.js`; shared A4B gate import; A3/A4A historical compiler/verifier source pinning via `historical-runtime.cjs`; direct-script regression harness load-order fixes in `verify-live-squads.cjs`, `tools/phase2/verify-{forward,positional}-review.cjs`; `verify-a4c-runtime.cjs`, `A4C-INTEGRATION.md` and this handoff. Original immutable player catalogue and prior A2–A4B derived files unchanged. No actual new asset or new playable/background cohort loaded.
- **Remaining:** no real release approval or actual MLS deal approvals; unknown 2027 rules, new-cohort loan clocks and MLS incoming/intra-MLS economics remain held. A5 must validate current sources and version-pinned event routing, define future career-local modeled MLS seller authorization, and compile the separately approved release asset. Nine pending price proposals still open, Cavan Sullivan included. All A3/A4 previous release blockers remain. Actual Pages artifact and URL checks now cover both staging directories; not performed. No browser test of new profile; synthetic VM tests only. Main and published site unchanged.
- **Checks:** A4C data/runtime verifiers passed (fictional 48-club runtime, no real activation; original 66 club candidate held). A4A/B, A3/A2D/A2C, static publication boundary, seven-career baseline and v7 roundtrip, existing transfer replacement/recruitment, potential/development, fitness, live-squad/live-sync, forward/positional, Phase 3/4 and archive/qualification checks passed. Fixed three direct-script harnesses to load actual new common policy before catalogue, not to remove assertions. Historical A3/A4A manifests verified against pinned Git source where current runtime differs; A4A replay reproduced finance JSON byte-identically.
- **Pre-push:** staged secret/private-info scan and diff whitespace check; no raw captures, personal contact details or secrets.
- **Next step at that time (superseded):** A5 as specified above. No merge or publication.

## Safe stop — owner-requested handoff (2026-12-30)

- **Done:** A1–A4C inactive draft, all implementation and staged data committed and pushed through `e6e7ae07ac4ad31aa45b9c40120cbf19c2a53e76`. Verified local branch and remote were identical and working tree clean before this documentation-only commit.
- **Half-done:** no uncommitted/in-progress coding; A5 and A6 have not started. The expansion itself remains incomplete and unreleased. The outstanding source, valuation (including Sullivan), MLS contract/registration/financial rules, new-cohort loan clocks, and publication artifact/browser acceptance issues are listed above. Prior historical intermediate checkpoints do not represent current unfinished coding.
- **Exact first action for Claude:** fetch and ff-only pull `origin/codex/league-expansion`, read this handoff and AGENTS.md, then start A5 by auditing the current official Portuguese/Dutch/MLS registrations, known rights/loan/opening-contract holds and MLS transition rules against A2D/A4B. Validate the existing live-squad event pipeline before modifying version-specific new-cohort intake; preserve the coherent opening-date prefix and old saves. Do not activate or merge into main.
- **Checks / files changed:** `HANDOFF.md` only; verified clean synced Git state before edit, staged whitespace and secret/private-info scan before push. All implementation checks are recorded at the A4C checkpoint; no new code changed and suites were not rerun for this note.

## Phone Compare button fix (branch `fix/phone-compare-button`, 2026-12-31)

- DONE, merged to main 2026-12-31 after the owner saw it and approved: long player names pushed Compare off the profile card.
  `touchline.css` lets the title row wrap; `career.html` bumps the stylesheet version. Nothing else.
- Checks: headless Chromium at 320/360/390/430/1280px, four players, nothing clipped. Root
  verify-*.cjs passed except `verify-phase3-acceptance.cjs`, which fails the same way on main without
  this change (no January window target from the test's start date). Safari not tested.
- Next: owner check on a real iPhone; 320px "Start career" tap problem seen in a test is unconfirmed.

Merged into `codex/league-expansion` on 2026-12-31 along with main's data refreshes; for the shared sync files the branch versions were kept.

## Unrated MLS players (2026-12-31)

- DONE: owner approved; 15 added to the inactive draft (now 1,614 rows, 149 MLS additions, 1,531
  signable under labeled-estimate, 83 loan/ownership blocked). Yañez and Rocío stay unrated.
- Changed: a5-mls-recheck-decision.json, apply script, admission and additions verifiers, A5 draft data.
- Checks: additions, admission --season, pathways, january-career, loans, mls-transition, a4c-runtime,
  career-runtime, live-squads, phase34, phase34-season passed.
- Browser on this draft (069cf4c, headless Chromium, temporary copy): careers made on origin/main open
  byte-identical on branch and draft; expansion save reload/export/import identical and refused by
  branch/main (expected while inactive); full season plus summer to August, no errors or 404s
  (season end 5.2s, summer advances about 2.2s, sim 331s); 390px phone pages have no overflow and a
  signing works. One January one-keeper squad (Moreirense), none by summer. Safari, Firefox, a real
  phone and the built Pages artifact are untested.
- NEXT: prepare the release switch (left off,
  must set transferPathways:true) and check early January real transfers.

## Release switch prepared, OFF (2026-12-31)

- DONE: `tools/league-expansion/prepare-release.cjs <outDir>` writes the four switched files
  (expansion-release.js, league-world.js, p2-opening-catalogue.js, career.html). Writing into the repo
  needs `--apply`, only after explicit owner go-ahead. Version `p2-market-expansion-v1`,
  labeled-estimate, transferPathways true, liveSquads true with an EMPTY expansion ledger (original
  leagues keep their live events; expansion transfers are not monitored until approved).
- Checked in a temporary copy (headless Chromium): new Everton career uses the release version,
  mid-match save reloads identically, an origin/main save opens unchanged, no errors or 404s.
  The three new leagues stay recruitment-only (not selectable to manage), by design.
- NOT done: check real early-January transfers (window opens 2027-01-01); owner approval of the
  European club budgets/wage caps (currently the unapproved references); owner go-ahead. After
  --apply, rerun the verifiers: some assume the leagues are off and may need updating.

## Release budgets (2026-12-31)

- DONE: owner set budgets for Benfica, Sporting, Porto, Ajax, PSV, Feyenoord and the smallest clubs
  (`tools/league-expansion/a5-release-budget-decision.json`), applied by the rehearsal and release
  switch. Smallest clubs use GBP 0.25m January / 0.75m summer. Other clubs and wage limits unchanged.
  Sales add to a club's budget within the same window; owner kept these figures knowing that.
- NEXT: check early-January real transfers, then owner go-ahead.
