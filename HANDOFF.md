# Save Your Season — league expansion handoff

**Status: A1–A4B complete and tested as an inactive draft. A4C is next; A4C–A6 are not started. Do not merge into main or activate any new league/cohort without the owner's explicit approval.** No known broken checks in this checkpoint; the expansion is intentionally incomplete as a feature.

Base: public main `053a519be60e89b77a1d9a4bcc71a01b00ee7e67` (December 30, 2026). Includes Claude's `d8ca62f` test repairs and the two subsequent documentation commits. The first shared branch commit consolidates the previous local A1–A3 checkpoints onto that actual Git history. Only this branch is being handed off; the public site is unchanged.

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

## Completed

- **A1**: registry and capability/readiness gates, catalogue profile version isolation, market-club selection boundaries, and UEFA/schedule exclusions. Seven leagues/142 original playable clubs remain unchanged. Prospective cohorts: Liga Portugal (18 clubs), Eredivisie (18), MLS (30).
- **A2A/B/C**: official-source and ESPN cohort identity/registration/position/participation audits, including Dutch/Portuguese reserve distinctions and MLS offseason/transition-season decisions. All three cohorts remain inactive.
- **A2D**: cross-cohort and existing-catalogue identity reconciliation; unique personKey, canonical observed registration, separate rights/ownership and loan flags, conflicting evidence retained. 2,547 observations / 2,543 identity groups, 1,457 ready-for-rating-review groups.
- **A3**: 1,465 staged ratings/potential/valuation drafts (Portugal 451, Netherlands 484, MLS 530), including eight explicit position-only adjudications. 236 existing keys retained; 23 already-reviewed OVRs preserved exactly; 35 new editorial OVR proposals and seven separate potential ceiling proposals. 991 dated-anchor valuation estimates, 282 model-only, 191 conflicts, one stale-anchor hold. No live catalogue or existing save has changed. See `tools/league-expansion/A3-RATINGS-VALUES.md` for methodology, caveats and handoff.
- **A4A**: 66 inactive club profiles (18/18/30), 1,465 unchanged canonical player keys/OVRs/POTs with GBP financial references, separate source evidence, 29 prospective-value audits and nine proposed corrections. 470 exact MLS Players Association wage disclosures from October 9, 2026, and 125 unverified public Salary Sport estimates from matched A2D reports. 12 large European report/model wage conflicts held. No usable club budgets, wage commitments, cap charges, new recruitment or actual cash assertions; MLS proposed budget/wage screens explicitly null pending A4B. Source evidence, compilers, tests and results: `tools/league-expansion/A4A-FINANCE.md`. Root Pages config excludes `data/league-expansion`; static and synthetic artifact checks passed.

- **A4B**: inactive MLS transfer-only rules and evidence adapter; 30 September 15, 2026 official GAM disclosures, 820 observed registration rows, 530 mapped A3 people, eight documented-club-rights records, 17 known loans, zero exact MLS contract expiries. Distinct outbound/inbound/intra-MLS/free/loan gates, USD/GBP reference conversion, historical-only 2026 salary and revenue references, separate current cap/cash/slot/rights fields all withheld. Verified Sprint Season and full-season competition calendar, but 2027 registration/roster-budget/transition-contract rules remain unverified. See `tools/league-expansion/A4B-MLS-POLICY.md`. All scenario tests offline; no browser runtime or original staged inputs changed.

## Half-done / known issues

There is no partial coding task currently in progress. A3 is a reviewed **draft**, not release approval:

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

## Exact next step — A4C: inactive candidate-profile integration

Read `tools/league-expansion/A4B-MLS-POLICY.md`, `A4A-FINANCE.md`, `A3-RATINGS-VALUES.md`, the A1 registry/readiness checks and existing opening-catalogue, transfer-market/offers, player development, budget, recruitment/replacement, contracts, loans and save/restore code. Follow the original seven-league version/isolation framework. Build a new **inactive** candidate catalogue profile emitting only approved runtime-shape assets outside `data/league-expansion/`; never import those audit ledgers into browser runtime. Preserve all original opening versions and old saves. Wire version-specific GBP storage and USD display for MLS with date-fixed finance reference, directional rights/loan/contract gates and guarded CPU recruitment/replacement/development. No generic MLS wallet or current cap/slot model, no silently guessed June 30 expiry, no salary-to-cap inference. Unknown 2027 MLS-inbound window/roster/cap/priority rules must remain held. Outbound MLS candidates need A5 live verification of contract/rights/loan, consent, recipient authorization and seller cover. No new player is automatically recruitable. Review nine price proposals with owner before admission and rebuild the budget basis if approved values change. Preserve existing 7 leagues, original versioned save prefixes, and original contracts/loan clocks without behavior changes. Commit/push separately after each completed piece.

A5: validate dated source/transfer events and new version's live-event-prefix semantics; Echeverri, outstanding rights, MLS latest-tracker/out-of-contract/loan/option intake, updated official rules, current league mechanisms and MLS roster profiles, and applicable receiving registration windows. A6: full market and old-save acceptance, actual built/publication-boundary checks and post-release staged-path denial, owner's explicit publication approval. B/C (background/playable divisions) are subsequent work, not part of the A-phase transfer-only scope.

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

## Latest checkpoint — A4A completed (2026-12-30)

- **Finished:** `data/league-expansion/finance-a4a.json`, `european-wage-evidence-a4a.json`, `mlspa-wage-evidence-a4a.json`; `tools/league-expansion/extract-{mlspa,european-wage}-a4a.py`, `build-a4a.cjs`, `verify-a4a.cjs`, `verify-expansion-publication.cjs`, `A4A-FINANCE.md`; root `_config.yml`; this handoff. No browser runtime file changed. Original A1–A3 inputs remain byte-for-byte unchanged. A4A derived data can replay independently from repo; original source extraction requires uncommitted raw captures.
- **Half-done / release issues:** None of the 66 clubs is released. Owner's approval on nine price proposals, 12 wage-report conflicts, original 474 valuation holds, roster/loan/rights/contract gates, actual Pages artifact and post-release URL checks remain. No wallet, current salary, actual cash/payroll or MLS cap charge inferred. Need A4B policy; no part of A4B implementation begun.
- **Checks passed:** both source evidence extractors reproduced byte-identically from raw sources, finance rebuild from repo inputs reproduced byte-identically. `node tools/league-expansion/verify-a4a.cjs`, `verify-expansion-publication.cjs`, `verify-a3.cjs`, `verify-a2d.cjs` (same tools dir); positive/negative synthetic site artifact test (not actual build); `node verify-transfer-replacement.mjs`, `verify-recruitment-strategy.mjs`, `verify-potential-model.mjs`, `verify-player-development.mjs`, `verify-career-fitness.mjs`, `verify-live-squads.cjs`, `verify-live-sync.mjs`, `tools/phase2/verify-positional-review.cjs`, `verify-league-expansion-a1.cjs --baseline <published d8ca62f checkout>` all seven original career starts and v7 roundtrip. No new failures. Independent browser review only at A3 as reported by owner; no actual Pages build or deployment from branch.
- **Pre-push checks:** Git staged diff whitespace check and staged secret/private-information pattern scan (including new data and source URLs). No raw capture, credential, private contact or personal workspace path included. Public sporting salary reports and source URLs are deliberate modeled/evidence inputs.
- **Exact next step:** A4B as detailed above; no main merge, no publication, no activation.

## Latest checkpoint — A4B completed (2026-12-30)

- **Finished:** `data/league-expansion/mls-gam-evidence-a4b.json`, `mls-policy-a4b.json`; `tools/league-expansion/extract-mls-gam-a4b.py`, `build-a4b.cjs`, `mls-policy-a4b.cjs`, `verify-a4b.cjs`, `A4B-MLS-POLICY.md`; this handoff. All new files are outside browser imports; prior inputs unchanged. Historical MLS GAM source row sum $47,918,170, not current money. 2026 rule/2027 calendar reference, 530 player/30 club joins, 17 known loans, no exact contract expiry, no recruit or cap/wallet release. Actual deal-date confirmation gates are deliberately not taken from these files. Incoming MLS and intra-MLS hold until verified rules and club evidence; outgoing sales don't require MLS inbound window, but do require other authorization and sale conditions.
- **Half-done / known issues:** A4C not begun. 2027 transition-specific MLS registration, cap, GAM, contract and roster rules unverified, linked public roster-profile PDF unavailable; retry at A5. 2026 salary and GAM are historical only. 530 MLS candidates remain inactive, as do Portugal and Eredivisie. Prior owner-requested valuation approvals (nine, including Sullivan), all rights/loan/cohort gates and actual Pages artifact/URL checks remain. No new browser test, live site build or deployment here.
- **Checks passed:** raw public GAM extraction byte-identical; `node tools/league-expansion/verify-a4b.cjs` (including byte-identical offline rebuild, historical rules, 30 clubs/530 identities, 820 observations, synthetic directional trade/loan/free/rights/window/currency/finance gates); `verify-a4a.cjs`, `verify-a3.cjs`, `verify-a2d.cjs`, `verify-mls-a2c.cjs`, `verify-expansion-publication.cjs` in same tools directory; `node verify-transfer-replacement.mjs`, `verify-recruitment-strategy.mjs`, `verify-potential-model.mjs`, `verify-player-development.mjs`, `verify-live-squads.cjs`; `node verify-league-expansion-a1.cjs --baseline ../a1-baseline` (seven original careers, existing v7 roundtrip and published-baseline parity). Static publication exclusion passes; actual built Pages artifact check not run.
- **Pre-push audit:** staged file list, whitespace and credential/private-information pattern scan, including all generated JSON, code, and documentation; only public sporting evidence and offline policy files intended. No raw HTML/PDF or credentials committed.
- **Exact next step:** A4C above. No merge into main, no activation, no publication.
