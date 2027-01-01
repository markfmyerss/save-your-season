# League expansion — Phase B and C to-do

**Priority update (owner-approved, 1 January 2027):** [CONSOLIDATION_ROADMAP.md](CONSOLIDATION_ROADMAP.md) is the active plan. This checklist retains technical scope and acceptance criteria, but its former C3-next ordering is superseded. MLS remains background/recruitment only until at least the 19 February 2027 Sprint Season opener, and until sufficient readiness and explicit owner approval; do not activate it automatically on that date. Real Sprint playoff ingestion remains separately due before 8 May. Begin at P1A in the consolidation roadmap, not C3.

**Status (1 January 2027):** Phases A, B and C1 are on main, with the Portuguese and Dutch cups from C2. Open: real MLS Sprint playoff results (B4), the rest of C2, C3 (MLS playable) and C4. This file is the working checklist for Claude/Codex; mark items complete only after recording their tests and commit in HANDOFF.md.

**Branch:** `codex/league-expansion`. **Do not merge or publish to main without explicit owner approval.** Phase B and Phase C are independently releasable; C depends on B. Develop Portugal and the Netherlands first, then MLS, rather than attempting all three in one runtime change. These are proposed engineering checkpoints, not permission to change live rules or deploy.

## B0 / C0 — Start every session here

**2026-12-31: B0 complete.** [PHASE-B0-AUDIT.md](tools/league-expansion/PHASE-B0-AUDIT.md). The first scheduled January run (53102958920, 06:50 UTC on 1 January) passed: 142 squads, five owner-reviewed moves confirmed, none held.

- [x] Read AGENTS.md and the newest START HERE in HANDOFF.md. Check status, fetch both refs, switch to the expansion branch, pull fast-forward only; never discard dirty/unpushed work or force-push.
- [x] Finish the current January-sync acceptance prerequisite: inspect the first scheduled January run and confirm a fresh career opens; repeat the already approved Portugal/Netherlands roster dry run against real ESPN data, compare held/confirmed moves. Preserve the existing main workflow, strict evidence and review queue; no automated expansion confirmation, ledger writes, schedule changes or removal of MLS owner review without separate approval.
- [x] Record baseline branch/main heads, current tests and representative saves, including old pre-expansion saves and current `p2-market-expansion-v3-boundary` saves. Reconcile any later releases without overwriting their work.
- [x] Audit actual registry, fixtures, world ledger/history, qualification, save parsing, and UI assumptions before editing. Map every fixed seven-league/142-club/five-association count, split-year assumption, and pair-index fixture assumption. Create a short dependency matrix and baseline performance/storage measurements.
- [x] Agree with owner on any choices marked **DECISION** below before changing behavior. Preserve current market ratings/values, budgets, pathways, positions, loan rights, currencies and settings unless separately approved. Do not build unrelated challenges or Phase 7 features.

## Phase B — Background leagues (score-only, not manageable)

**Outcome:** new careers can simulate and browse standings, fixtures, results and history for Liga Portugal, Eredivisie and MLS, with legitimate outcomes affecting the football world and recruitment. Keep the original seven playable divisions and 142 selectable clubs unchanged; no new selectable clubs in B. Phase A added 66 recruitment-only clubs and 1,614 reviewed expansion records; use the released canonical IDs rather than reimporting them. Target in new B careers: 10 simulated divisions / 208 clubs at the opening, subject to verified membership. Existing careers continue with their pinned world scope.

### B1 — European league rules and opening data

**2026-12-31: complete, inactive.** [PHASE-B1-EUROPE.md](tools/league-expansion/PHASE-B1-EUROPE.md). Decided: fixed 18-club membership; no Portuguese or Dutch cup in B, with a labelled league-position approximation; existing careers keep seven leagues. UEFA's own 2027/28 regulations still to be confirmed before B3.

- [x] Research official 2026/27 competition formats, memberships, fixtures/results, time zones, scoring/tie-breakers and European access positions for Liga Portugal and Eredivisie. Cite dated sources and record gaps. Audit official league/club and ESPN identifiers for every club; resolve reserve and aliases without confusing players/clubs.
- [x] Create validated, reproducible opening snapshots and refresh scripts using the existing architecture (see `fixture-refresh.mjs`, `refresh-continental-leagues` and ROSTERS.md). Read actual match dates, finalized scores and postponements; exact competition/date/home/away identity and final status before accepting a fallback. Preserve confirmed results on upstream outage. No fabricated historical results or minutes. Fail closed on unknown IDs.
- [x] Fit score-only league goal distributions from sufficiently complete recent real results using the existing world model methodology. Distinguish measured inputs from tuned parameters. No reputation bonus or arbitrary rerating.
- [x] Verify each 18-club double-round-robin has 306 fixtures / 34 matches per club, balanced home/away, no duplicates, no impossible dates or future results at the coherent opening date. Keep any exceptional real fixtures documented.
- [x] **DECISION:** agree on promotion/relegation treatment where second tiers are not simulated (existing Germany/Italy/France-style fixed membership or a separately scoped sourced boundary approach; do not invent an untracked league). Agree whether Portuguese/Dutch cups are included now, or use explicitly labeled league-only qualification approximation until a sourced cup stage.

### B2 — European background runtime and World views

**2026-12-31: complete on the branch, not published.** [PHASE-B2-BACKGROUND.md](tools/league-expansion/PHASE-B2-BACKGROUND.md). Save version 8 for new careers approved by the owner.

- [x] Introduce version/profile-pinned world league capabilities; preserve independent market/background/playable gates in `league-world.js`. Never make a newer registry silently add fixtures or clubs to an old save. Reuse canonical clubs/squads and existing transfer rights; no duplicate players or roster copies.
- [x] Extend `world-season.js`, `world-league-ledger.js`, `fixture-scheduler.js`, `calendar.js` and `live-start.js` as needed. Use one career clock, independent deterministic per-league RNG, score-only results, correct table ordering, official opening fixture dates and controlled rollover. Ensure no changes to existing managed-match RNG or confirmed real results when extra leagues are enabled.
- [x] Integrate tables, fixtures, results, season choice and historical standings into `world-browser.js` and relevant archives; no made-up player events or awards. Keep responsive, no horizontal table scroll at 320/390px. Ensure both new leagues remain excluded from the club chooser and managed match routes.
- [x] Apply standings/qualification context to CPU recruitment only through existing justified mechanisms; neutral aging where minutes unknown. Keep actual squads, budgeting, loans, academy and development consistent with the current economy. Do not double-process a club simply because it goes from market to background.
- [x] Tests: match totals, result conservation, table points, tie-break fixtures/ordering, deterministic replay, dates, paused/reloaded saves, two seasons and summer transitions; seven original leagues and market-only saves retain their genuine behavior.

### B3 — UEFA integration for Portugal and the Netherlands

**2027-01-01: complete on the branch, not published.** [PHASE-B3-EUROPE.md](tools/league-expansion/PHASE-B3-EUROPE.md). Owner approved the [proposal](tools/league-expansion/PHASE-B3-PROPOSAL.md). Recheck UEFA's 2027/28 regulations before release.

- [x] Research the season-specific access list, cup-winner paths, qualification/league-phase distinction and current EPS methodology from official UEFA sources. Document model scope and any simplified paths; never treat a qualifying-round place as guaranteed group/league-phase entry without an agreed representation.
- [x] **DECISION:** present the Portugal/Netherlands access allocation and cup/pass-down strategy, including how existing untracked association carryover/vacancies are displaced and EPS expands from the five-association approximation. Owner approves before altering `european-qualification.js`, `european-performance.js` or competition field composition.
- [x] Integrate verified opening UEFA fields unchanged; future standings and applicable cup winners determine places, titleholder promotions/pass-downs, association constraints, exactly 36 unique entries per tournament, no overlapping entries. Record qualification reasons and coverage; keep EPS deterministic and based on modeled results rather than fixed country privileges.
- [x] Give newly tracked clubs a coherent association and eligible European fixture/roster route. Preserve original cup and UEFA encounters, including existing external opponents; prevent double membership. MLS never enters UEFA.
- [x] Tests: seven-association (or approved coverage) allocation, titleholder and cup collisions, EPS ties/coverage, untracked templates, same-association constraints, full season/rollover, unchanged old-world allocation.

### B4 — MLS calendar and competition adapter (separate checkpoint)

- [x] Research official 2026 standings, 2027 Sprint Season, transition to the 2027/28 split-year season, actual fixture dates, conference membership, uneven scheduling, playoffs, ties, championship and qualification rules, and transfer windows. Use dated official MLS/club sources and ESPN evidence. Check current availability of rules/schedule; explicitly defer unknown elements rather than inventing them. Match verified 2026 facts only if relevant to the opening.
- [x] **APPROVED 2027-01-01** ([proposal](tools/league-expansion/PHASE-B4-PROPOSAL.md), 2027-01-01). **DECISION:** show owner a proposed MLS opening timeline for the game's January 2027 coherent start and a future season model, including handling off-season, Sprint tournament, summer transition, conferences, playoff bracket/ties, season labels, schedule refresh and cup/continental coverage. Do not presume a typical European 34-game double round robin, promotion/relegation, or a fully modeled CONCACAF Champions Cup, Leagues Cup or US Open Cup.
- [x] Implement a format/calendar adapter rather than weakening `createLeagueDefinition`'s explicit non-round-robin guard or repurposing the European pair-index ledger. Distinguish competition-season identity from career year; support multiple competition segments within one July–June career year and real postseason fixtures. Validate fixture IDs, exact dates, conference schedules, standings and elimination state. No duplicated/missing calendar or season when advancing, restoring or rolling over.
- [x] Integrate MLS as background-only using its verified format; display conference tables, standings, phase, fixtures and postseason in World views with clear dates and coverage. Use real scores where verified; score-only simulation otherwise. Calibrate from appropriate recent MLS scores with documented assumptions.
- [x] Integrate with existing MLS roster/rights gates (`market-expansion-policy.js`, opening loan handling, A5 transition review); keep unverified salary-cap/slot/registration values withheld and MLS review policy intact. Prevent double aging, duplicate academy intakes, duplicate budget resets or lost loans through Sprint and subsequent transitions. Do not expose European July/January conventions as MLS rules.
- [x] Tests: fixtures, calendar edges, playoff seeding/ties/brackets, season state and winner, correct no-promotion behavior, cross-season save/load, transfers/loans on both sides of transition, no UEFA leakage, old careers unaffected. If MLS official facts or owner decisions are missing, deliver a separately tested European B candidate rather than marking MLS complete.
- [x] Rules rechecked and MLS published to main (`269c1aa`) with owner approval, 2027-01-01.
- [ ] Read real Sprint playoff results before 8 May 2027, once ESPN lists them.

### B5 — Persistence, calibration and release candidate

**2027-01-01: Portugal and the Netherlands published to main (`46db040`) with owner approval.** [PHASE-B5-RELEASE.md](tools/league-expansion/PHASE-B5-RELEASE.md). Safari, Firefox and a real phone were unavailable. MLS (B4) is not started; repeat B5 for it.

- [x] Audit world save schema, compression and restore validation (`career-clubs.js`, `season-save.js`, `career-archive-codec.js`, `career-storage.js`). Propose explicit per-save scope/format version and any migrations before implementation. Save historical competition metadata/fixtures/standings efficiently. Preserve raw/packed v1–v7 and existing backup wrapper semantics, no destructive migration, no retroactive matches, no silent re-seeding or old-loader data loss.
- [x] Run all applicable current expansion, live squad, market, calendar, UEFA, archive, promotion and Phase 3/4 verifiers; add B-specific deterministic fixtures/rules, allocation and archive tests. Test stale tabs, transaction failure, reload/import, re-opening old and new saves. Compare old-save state against pre-B and verify market-only behavior when B is off.
- [x] Run multi-seed full-season and 5+ season tests across representative managed original clubs; one full 2026/27–2039/40 run if practical. Measure score distributions, standings, best elevens, squad/keeper depth, transfer turnover, season-end/window CPU time and save sizes vs Phase A. Report bottlenecks and fix regressions; no tuning to hide bad data.
- [x] Real Chromium browser: start from released main and import old careers; new B career, World page tables and playoffs, live/fast sim, signing, save/reload, export/import, two tabs/storage failures as applicable, rollover, desktop/mobile widths. Safari/Firefox and actual phone test where available; distinguish unavailable checks from pass.
- [x] Test actual Pages build/artifact (branch acceptance only). Confirm staging/audit data excluded and runtime assets present, source refresh reports/coverage correct, cache/version keys current. No test credentials, private data or raw research archives committed.
- [x] Prepare separate B release report, including precise commits and checks, old-save parity, modeled limitations, known issues, performance, and production sync/rollback plan. Request explicit owner approval before any activation/publication to main (including refresh workflow schedules). On approval publish scoped B files only and check Pages, live bytes, direct staging-path 404s, new career and old-save restoration.

## Phase C — Playable leagues

**Outcome:** after accepted Phase B, user can choose clubs in the additional three leagues and manage real live-start careers through the existing full game, with competition-specific rules. Target ten playable divisions/208 selectable opening clubs only when each cohort passes C acceptance. Do not conflate a market-ready or background-ready club with a playable club.

### C1 — European launch, club selection and opening rosters

**2027-01-01: published to main (`4225d1d`) with owner approval, with the two C2 cups.** [PHASE-C1-RELEASE.md](tools/league-expansion/PHASE-C1-RELEASE.md). All 36 clubs open.

- [x] Confirm the Phase B release baseline and source refresh health. Audit all 36 Portugal/Netherlands squads for sufficient positions, keepers, verified real players, loan rights, ratings, potentials, finances, role coverage and club branding. Reuse A data, update only separate reviewed versioned overlays; obtain approval for any new estimates or roster admissions.
- [x] **DECISION:** agree opening selection policy for thin/uncertain squads, lower-tier treatment and domestic cup scope; no generic fake roster fillers for missing verified players. League capabilities activate playable selection only after readiness checks.
- [x] Expand `league-world.js`, `index.html`, `club-selection.js`, `career-bootstrap.js`, `career-league.js` and related validation to support selection and exact coherent opening results/remaining fixtures, correct badges, time zones, local league settings, currencies and defaults. Keep older selection links valid; do not change owner-selected currency logic.
- [x] All new European careers integrate existing matchday, tactics, injuries/discipline, fitness, squad planner, records, settings, transfer hub and live start. Ensure actual post-opening age/OVR/POT, loans/rights, budget models, domestic table tiebreaks, date/deadline targets, season completion and UEFA outcomes match B rules; detailed primary matches replace (not duplicate) score-only background matches.
- [x] Tests: all 36 clubs launch with unique identity, valid XI/bench/keepers or an explicit honest readiness block, correct real scores/dates, transfers, one full season and new season from representative clubs.

### C2 — European domestic competitions and ongoing data

**2027-01-01: Taça de Portugal and KNVB Cup were built and published with C1, with an hourly refresh.** Boxes stay open until each item is checked against the C1 tests. Known to be missing: automatic January squad sync for Portuguese, Dutch and MLS clubs.

- [ ] Use B's approved cup scope; if not included, propose and research official Taça de Portugal and KNVB Cup opening stages, verified results, entrants, draws, tiebreak/extra-time/penalty rules and calendars. Secondary cups only if user approves; identify pre-existing external/cup-only fallback opponent boundaries. Never invent historical cup results, dozens of lower-tier careers or automatic promotion.
- [ ] Integrate managed and background fixtures deterministically, accommodate legitimate congestion, track applicable bans, cup wins/history and UEFA qualification. Preserve real fixtures and avoid collisions using established scheduler policy.
- [ ] Validate real-source opening fixture and squad sync, guard all released profiles against held routes. Existing January owner approval rules still apply. Add/extend production schedules only after explicit publication approval.
- [ ] Tests: cups where scoped, postponed games, extra time/penalties and scheduling, season/deadline boundaries, live updates and immutable saves.

### C3 — MLS playable career (deferred; isolate from European activation)

**Deferred until 19 February 2027 at the earliest, and until the P5 readiness/approval gates in the consolidation roadmap are met.** Research may continue before then; implementation/activation requires the owner-approved proposal and source evidence.

- [ ] Reuse B4 competition adapter; prove managed detailed fixtures, results, conferences, playoff qualification/ties and knockouts, Sprint-to-split-year transition, offseason, next-season navigation and archive UI work on the shared clock. Opening date may be pre-season; explain it clearly rather than manufacturing a European-style midseason.
- [ ] **DECISION:** agree MLS playable transfer/budget/registration policy based on sourced 2027 rules and game scope. Determine which actual league mechanisms are represented vs simplified (salary budgets, roster slots, designated players, discovery/rights, loans, free agency/trades, roster deadlines). Never represent estimates as actual cap space or allow unrealistic unrestricted sales simply to make career playable. If not feasible with current evidence, ask owner to approve a labeled simplification or leave MLS background-only for now.
- [ ] Audit all 30 MLS squads for current coverage, including GK depth and withheld players, plus new identities/confirmed rights. Review every needed new rating/value/role admission with owner; keep no-debut/loan restrictions and never invent eligibility.
- [ ] Enable MLS choice only under a new approved profile; integrate managed match engine, formations, fitness/availability, tactics, records, clear competition phase, local dates/time zones, USD default and optional fixed per-career GBP/EUR/USD. Rework genuinely Europe-only assumptions in calendar/window/contract/academy/budget code with explicit adapters, not global changes that affect old saves.
- [ ] Test full Sprint and next full season, playoffs, transfer windows, correct once-only development, budget, loan and contract events especially summer and calendar year boundaries. Test cross-MLS/European transfers, returns, unique rosters, valid XI and long-career stability. No UEFA entry; separate CONCACAF/cup expansion only within approved scope.

### C4 — Cross-feature acceptance and release

- [ ] Test all 208 opening clubs (or explicitly smaller approved cohort), all 10 division routes, disabled scope and supported old save versions. Sample long runs in each new playable league; run through 2039/40 where practical. Test new/imported saves, real IndexedDB behavior, active matches, season rollover, tables/records, contracts, loans, qualification, custom budget/currency, archive integrity, old-parser refusal where appropriate.
- [ ] Full Node regression and actual browser desktop/mobile checks, built Pages artifact, no missing assets/console errors; check actual native Safari/Firefox/device if available. Quantify performance/save-size impacts vs B and Phase A. Ensure simulation realism and roster/goal/discipline distributions remain credible, without broad unrelated retuning.
- [ ] Record exact test commands, results/failures, source limitations, modeling decisions, commits and files in HANDOFF.md; document README/ROSTERS changes and release notes. Update the phase checklist.
- [ ] Seek separate explicit publication approval for C (or individual scoped European and MLS releases if agreed). Verify final production commit, Pages run, served assets, live fixture/roster sync, new playable launches and restored older careers. Never deploy unfinished B/C work with unrelated fixes.

## Working discipline and handoff

- Finish one checklist subsection at a time, use focused tests and checkpoints to keep context and usage manageable. Before each push, inspect staged diff for unintended scope, secrets/credentials and private data. Commit normally, push to the expansion branch and verify remote head.
- Update HANDOFF.md every push: checked items, files, latest commit, results, limitations, exact next step. At a safe stopping point commit/push progress and honestly label partial or broken work. Do not declare a phase complete until its acceptance gate is met.
- Existing tests are not proof of native browser acceptance. Do not weaken tests to silence failures. If external evidence is unavailable or a design decision needs the owner, record it, ask, and continue only independent safe work.
- Maintain compact mobile-first Touchline visuals, one career clock, immutable pinned saves, independent sourced ratings, stable canonical identities, labeled estimates and true historical coverage. No proprietary UI replication; no new framework/backend required.
- This checklist itself is documentation only: it does not turn on background/playable league flags or change any live automation. Start at B0.
