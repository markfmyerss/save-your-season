# Save Your Season — post-expansion consolidation roadmap

**Owner-approved direction, 1 January 2027.** The objective is to improve the realism, integrity and stability of the current nine playable leagues and ten-league world, not to expand for its own sake. MLS remains a background and recruitment league until its 2027 Sprint Season begins on **19 February 2027 at the earliest**, and may remain unplayable longer if readiness is insufficient. No automatic activation on that date. Phase C3 is deferred; the real Sprint playoff ingestion deadline (before 8 May 2027, when source evidence permits) remains separate.

This is the active development priority; it supersedes the ordering (not completed work or technical acceptance criteria) in [PHASE_B_C_TODO.md](PHASE_B_C_TODO.md). The owner agreed that Claude can implement and test, with Codex doing independent audits/regression reviews when useful. Every task is model-agnostic. Follow [AGENTS.md](AGENTS.md) and the newest [HANDOFF.md](HANDOFF.md). Work on `codex/league-expansion`; no main merge, workflow activation or publication without explicit owner approval for that scope. Roadmap approval is not blanket approval of individual rule/calibration changes.

## Audit reference and evidence

Read-only Codex audit, 1 January 2027. Main `d34cd6c1dcb83bedb2d128b03359b266042eaec5`; expansion branch `eb2324703f26a41832ef3c1c1c9ba9a5c6ea7c59` (before this documentation checkpoint). Original design baseline `d8ca62f`; last pre-expansion release baseline `716a60c`; recruitment release `0ac8b8b`; Portuguese/Dutch background `46db040`; MLS background `269c1aa`; playable Portugal/Netherlands `4225d1d`. At the audit cutoff there were no unpublished gameplay differences between branch and main.

- No critical failure established. Preserve the implementation: the original match and matchday models, fitness, availability, scheduling, negotiation, recruitment strategy, generation, storage, archive codec and frozen primary catalogue matched the earlier baseline by file hash.
- Independently run in memory against actual retrieved source/data: 1,120/1,120 original-league scoring samples identical; 612/612 Portuguese/Dutch fixtures complete and 36/36 opening table rows reconciled; 13/13 generated MLS seasons and 120/120 isolated playoff competitions passed tested format/codec checks; 1,617 expansion rows passed key/value/potential checks and merged profile validation. These were not full career or browser runs.
- Verified gaps: transfer-route authorization lacks receiving-league window checks; modern MLS academy generation has a GB fallback (820/1,000 British prospects in one isolated Inter Miami sample); opening January transfer monitoring excludes new leagues; background European expansion budgets and wage screens retain opening references; no MLS real playoff result ingestion; incomplete MLS roster coverage; no league-specific Portuguese/Dutch discipline profiles.
- Reported, not independently rerun in full: managed Portuguese/Dutch champions average about 71–77 points vs real 85/82; background approximately 81/79. Previous long runs are encouraging but full normal-setting managed expansion careers are unverified. Existing CI run [53170399423](https://github.com/markfmyerss/save-your-season/actions/runs/53170399423) succeeded; background/cup refresh [53169414057](https://github.com/markfmyerss/save-your-season/actions/runs/53169414057) succeeded manually; latest branch run was still in progress at audit cutoff. Handoff reported 71/71 quick, 3/3 long and 4/4 browser checks. Full independent checkout/browser tests were unavailable during this audit. Recheck current heads, workflows and data rather than assuming the January 1 snapshot is still current.

## P1 — Live Start integrity (immediate priority)

### P1A — Portuguese and Dutch squad synchronization [HIGH]
**Status, 1 January 2027:** published in watch mode with owner approval (`6a45c20`); first live run passed. See [P1A-SYNC-PLAN.md](tools/league-expansion/P1A-SYNC-PLAN.md).

- [x] Re-fetch current main/branch, inspect `refresh-live-squads.mjs`, `live-squad-rosters.mjs`, `live-squad-model.js`, the existing branch-only January tools and logs. Production audit coverage was 142/208 clubs; do not mistake a supported incoming route for automatic discovery.
- [x] Reuse existing canonical IDs, shared request budget, evidence gates and owner-review queue. Dry-run Portugal/Netherlands registration, dated/type evidence, origin departure, target arrival, loan/return and conflict scenarios. Keep MLS uncertain moves in independent review; no auto-admission or invented dates/fees.
- [ ] Show owner the observed real candidates, findings and proposed activation/schedule scope. Obtain approval before activating production automation or applying new ledger events. Verify all released profiles load the confirmed prefix and existing careers are immutable; confirm no duplicate events, quota regression or unnecessary notifications. Test genuine confirmed and held routes, repeat/outage behavior, and new start in original and added leagues.
- [ ] Record exact changed files, tests, release scope and limitations. First actionable task is the read-only investigation/dry-run plan; no deployment.

### P1B — Receiving-club registration windows [HIGH]
**Status, 1 January 2027:** published with owner approval (`36ec326`). See [P1B-WINDOWS-PROPOSAL.md](tools/league-expansion/P1B-WINDOWS-PROPOSAL.md).

- [ ] Reproduce original shared-clock and route-level gap with concrete dates. Inspect `la-liga-rules.js:43–49`, `outgoing.js:10–15`, `transfer-offers.js:220–221`, `market-expansion-policy.js:234–265`, offer settlement and loan/free-agent paths. Audit baseline original-league discrepancies too.
- [ ] Propose a receiver-specific, date-aware registration check at offer and completion stages, preserving the manager's visible window and shared career clock. Distinguish scouting/agreement from registration, transfers from loans/returns/free-agent exceptions, and unknown future rules from confirmed ones. Do not assume MLS dates or every country's rules are identical; obtain owner approval for scope and any new rule.
- [ ] Test all relevant directions, closed/first/last/next day, January and summer, managed and CPU flows, pending bids across closing dates, loans/recalls, old saves and manual/realistic transfers. Confirm actual commit/settlement is blocked or validly deferred, not just UI labels.

### P1C — Refresh reliability [HIGH operational]
**Status, 1 January 2027:** published with owner approval (`80256a9`); first scheduled runs still to be read. See [P1C-REFRESH-PROPOSAL.md](tools/league-expansion/P1C-REFRESH-PROPOSAL.md).

- [ ] Read scheduled background fixture/cup and weekly simulation refresh retry runs; note GitHub schedule delays. Check a true `schedule` run (not just manual), freshness, preserved finals, failed-source recovery and healthy Pages output. Do not dispatch a potentially publishing job without approval.
- [ ] Verify weekly retry stops when unnecessary (first expected 2 January at 12:37 UTC) and retains previous data on source failure. Investigate real failures before changing cron or source policies. Confirm no simultaneous overwrite or stale result regression.

## P2 — Simulation and recruitment realism

### P2A — Detailed competitive balance across all nine playable leagues [MEDIUM]
**Status, 1 January 2027:** published as `7a63c92`. Later tuning awaits the owner's notes. See [P2A-BALANCE-PROPOSAL.md](tools/league-expansion/P2A-BALANCE-PROPOSAL.md).

- [ ] First measure, then propose. Use representative high/middle/low-quality teams and seeded full seasons; compare managed vs background and existing pre-expansion behavior. Track champion/fourth/last points, goals, draws, dispersion and competitive balance against sourced real seasons. The managed Portuguese/Dutch flatter tables may reflect an inherited detailed-engine issue (also seen in PL/Bundesliga).
- [ ] Isolate ratings/lineups, home advantage, goal-model sensitivity and strength spread. No artificial reputation/title bonuses or broad unapproved rating edits. Propose scoped tuning and acceptance bands to owner before altering coefficients; keep calibration version-aware and preserve completed/in-progress games.

### P2B — Portuguese/Dutch match event calibration [MEDIUM]
**Status, 1 January 2027:** published as `03c6353`. See [P2B-DISCIPLINE-PROPOSAL.md](tools/league-expansion/P2B-DISCIPLINE-PROPOSAL.md).

- [ ] Current `career-availability.js:13–29` uses generic Realistic discipline for these leagues; core fitness/availability unchanged. Source comparable cards, dismissals, fouls and injury evidence where reliable. Measure rates per match and distribution. Only tune injuries/fitness if evidence warrants it; don't assume every league requires a separate injury rate.
- [ ] Reuse existing discipline methodology, avoid artificial hard caps, preserve Balanced/Off and saved matches. Ensure UI labels distinguish actual league-specific calibration from generic defaults. Verify regression for the seven established leagues.

### P2C — Follow-on recruitment finances [MEDIUM]
**Status, 1 January 2027:** published as `f5de892`. See [P2C-BUDGETS-PROPOSAL.md](tools/league-expansion/P2C-BUDGETS-PROPOSAL.md).

- [ ] Inspect `budgets.js:16–26,80–98`, `transfer-offers.js:352–368,394–397` and `market-expansion-policy.js:267–277`. Managed expansion league budgets evolve with finish and squad value, while outside its managed league the approved opening allocations/wage references can stay fixed.
- [ ] Preserve owner-approved opening budget values (£m Jan/summer: Benfica 15/55, Porto 12/43, Sporting 12/43, Ajax 11/39, PSV 9/31, Feyenoord 7/25; smallest .25/.75). Propose restrained annual scaling for background clubs, with season/window pinning, purchasing-power floors, sales/fees accounted once and no fictional cash. Compare to original background budget estimates; no full financial simulator.
- [ ] Measure relative purchasing power over several seasons in managed vs background paths. Test CPU affordability, historical and custom budgets, currency display, saved bids and rollover. Ask owner before material retuning.

### P2D — CPU recruitment across the whole world [MEDIUM]
**Status, 2 January 2027:** published as `a44af45`. P2 is complete. See [P2D-RECRUITMENT-PROPOSAL.md](tools/league-expansion/P2D-RECRUITMENT-PROPOSAL.md).

- [ ] From P2C: Portuguese and Dutch leagues lose about 0.15 to 0.2 average rating points a season, the big Dutch clubs most; both sell far more than they buy.
- [ ] From P2A: newly promoted Premier League clubs are rated about 20% below the league average and strengthen too little in their first summer. Check how computer clubs recruit after promotion.
- [ ] Measure multiple seasons/seeds: moves/spend in each direction, elite prospect exits, MLS import age/source, squad quality/depth, squad roles, loans, retention and cross-league movement. Use existing pathway tests and complete actual season calendars; distinguish attempts from completed deals. Compare against relevant pre-expansion or pre-pathway benchmarks.
- [ ] Preserve realistic seller-cover, loan ownership, player consent, budgets, wage and eligibility checks; no quotas requiring signings. Keep approved ceiling of 45 summer expansion-to-top-five CPU step-ups (12 January) unless owner explicitly changes it. Verify earlier careers and original seven league recruitment do not regress; test youth eligibility on all relevant routes rather than assuming the targeted step-up gate covers them.

## P3 — Player data quality

### P3A — Remaining roles [MEDIUM]
**Status, 2 January 2027:** measured and proposed; owner decisions pending. See [P3A-POSITIONS-PROPOSAL.md](tools/league-expansion/P3A-POSITIONS-PROPOSAL.md).

- [ ] Recheck the audit's 109 unresolved outfield roles against `tools/league-expansion/lineup-position-evidence.json`, `scouting/expansion-positions.js`, `team-sheet.js:310–344` and current source. Prioritize regular starters and high-potential recruits. Existing fix uses 96% in-line cover instead of arbitrary 80% mismatch; preserve it.
- [ ] Source exact positions/secondary roles; review identity and line mismatches with owner. No blanket fabrication; retain clearly unknown roles and measure XI fit before/after. Preserve approved Cavan Sullivan RM/RW and LM/LW secondary.

### P3B — Contracts, wages, depth and data quality [MEDIUM]
- [ ] Prioritize important starters, prospects and loan terms. Current audited Portugal 454 players/253 display months, Netherlands 484/260, MLS 679/343; none with verified exact expiry in the released expansion rows. Display months are not exact expiry proof. Keep estimates labeled and leave unknown details unknown.
- [ ] Review any sourced corrections/new admissions with owner; preserve no-pre-senior-debut policy, rights holds, unique IDs, reviewed OVR/POT/value decisions and old catalogue versions. Avoid a costly blanket audit of low-priority players; MLS full playable depth check is P5A.

### P3C — MLS academy region [MEDIUM, applicable while background-only]
- [ ] `career-generations.js:32–47`, `generation-model.js:31–45`: add a proposed region mapping/nationality and name distribution appropriate for U.S./Canadian academies instead of GB fallback. Use locality and appropriate diversity rather than treating the two countries as identical; fictional prospects remain clearly fictional.
- [ ] Seed tests for Canadian and US-based clubs, youth quality/position/age distributions, deterministic IDs, old and existing generated players unchanged. Ensure extending name pools does not silently reroll the original European academy nationalities or historical saves; propose version-aware handling before changing behavior.

## P4 — Long-term stability and regression acceptance

### P4A — Full career horizon [MEDIUM]
- [ ] Test a representative major and smaller club in each of Portugal and Netherlands through 2039/40, plus relevant original-league controls, realistic transfers/contract expiry/fitness/discipline on. Use appropriate scripted manager renewal, squad maintenance and signings instead of leaving a human-managed team unattended until it runs out of players. Document any test simplifications and seeds.
- [ ] Test current and older saves, active match, export/import, reload/rollover each season, fixture/cup/UEFA cycle, valid keepers/XI, no duplicate identities or double-count events. Preserve existing v7/v8/v9/v10 and world/catalogue pins; no save downgrade.

### P4B — Long-term quality and performance [MEDIUM]
- [ ] From P3A: computer managers start a natural-role player even when usable cover is rated 5 or more higher (15% of MLS starting places, about 5% elsewhere). Propose before changing.
- [ ] From P2D: computer clubs bring through too few young players. In four seasons players aged 21 to 24 fall from 1,840 to 722 and total players from 5,686 to 4,798. Up to three academy players a club each year stops the shrinking but more than doubles top prospects, so number and quality need tuning together.
- [ ] Track squad size/position depth, age and OVR/POT distribution, elite renewal, academy/retirement, player aging/development, contract expiries, recruitment and wallet behavior, goal/standings distributions, runtime and save size over years. Ensure untracked minutes remain unknown, not zero, and never fabricate historic statistics. Report tail risks and compare with baseline before tuning.

### P4C — Test, documentation and browser coverage [LOW/MEDIUM]
- [ ] Reconcile test-only historical replay pins on main with branch (`auditCheckout` changes); no weakening tests. Confirm actual test status before release; current main docs may be stale.
- [ ] Add dedicated version-10 browser acceptance (`verify-pinned-browser.py`) to branch CI; attempt Chromium, Safari/Firefox and actual mobile where available. Check built artifact, responsive tables/card branding, currency and estimate labels, existing save restoration and new career, and publish only after owner approves scoped changes. Distinguish reported CI checks from freshly executed tests.
- [ ] Use `tools/league-expansion/run-checks.sh quick|long|browser|all` as appropriate; it creates local temporary logs/worktrees, so run only in a suitable development checkout, not as a strictly read-only audit. Avoid re-running unrelated expensive investigations at every small checkpoint.

## P5 — MLS preparation (deferred C3)

**Do not make MLS playable before 19 February 2027, the Sprint Season opener.** The game is Live Start first, not a preseason simulator. A date alone does not demonstrate readiness. Research and monitoring can run earlier; P1–P4 fixes should not wait for MLS. Keep existing MLS background format, recruitment and pinned careers intact.

- [ ] P5A — Once Sprint squads are finalized, reassess all 30 clubs' current registrations, goalkeeper/position depth, contracts and loans; audit opening counts were 679 players, 18–28 per club, two clubs with one keeper. Don't assume waiting guarantees complete evidence. Confirm new admissions individually where needed.
- [ ] P5B — Verify official 2027 registration, financial and roster rules; present which mechanisms can be simplified honestly. MLS's background allowance (13% summer/7% winter, bounded GBP 1–30m) is not a cap/trade simulator. Obtain owner agreement on playable scope and rule modeling; no fabricated rights or unrestricted transactions to get to release.
- [ ] P5C — At or after the Sprint opener, and only after readiness and approval, implement playable MLS per C3/C4 technical checklist. Prove managed Sprint, split-year transition, fixtures/playoffs/shared clock, contracts, transfer windows/rights, finances, localized academy, no UEFA leakage, new and existing pinned saves, realistic multi-season careers and browser acceptance. No automatic opening/activation. If incomplete, retain background/recruitment only.
- [ ] P5D — **Separate time-sensitive deadline: before 8 May 2027**, support verified real Sprint playoff schedules/results as soon as the source publishes them; ensure new Live Starts never simulate confirmed historical playoff results. Keep completed career results immutable. Recheck official tie-break/host/series rules and label remaining assumptions. This item is required even if P5C remains deferred.

## Intentional scope and guardrails

- Preserve approved opening ratings/values/potentials and budgets, owner choices on fixed Portuguese/Dutch relegation membership, existing Touchline design, version-pinned careers, and actual source provenance. Different real competition rules need not produce identical gameplay structures.
- Preserve background-only MLS until explicitly ready; no unnecessary cup/CONCACAF/full lower-tier expansion, challenges or comprehensive accounting simulator. UEFA seven-association/EPS behavior in new careers and five-association behavior in old careers remain; check 2027/28 access rules when available, don't promise a full qualifying tournament.
- No independent changes to owner-approved ratings, budgets, global realism defaults, rules or save migration; investigate and propose first, ask before material changes and separately before publishing any release.
- Work one scoped subsection at a time, minimizing repeated context/test work. Record the relevant current commit, baseline, tests and seed/configuration, verified vs suspected findings, unavailable checks and exact next step in HANDOFF.md. Commit and push only scoped work to the expansion branch; never force-push. Confirm branch head and main status. Claude/Codex may independently review the other's work without redoing all investigations.
