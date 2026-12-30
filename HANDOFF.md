# Save Your Season — league expansion handoff

**Status: A1–A3 complete and tested as an inactive draft. A4A is next; this checkpoint records the owner-reported A3 review and release requirements before A4A implementation. Do not merge into main or activate any new league/cohort without the owner's explicit approval.** No known broken checks in this checkpoint; the expansion is intentionally incomplete as a feature.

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

## Half-done / known issues

There is no partial coding task currently in progress. A3 is a reviewed **draft**, not release approval:

### Owner-reported A3 release issues (2026-12-30)

- **High-potential valuation calibration:** Cavan Sullivan's €6.25m draft is too low for 77 OVR / 89 POT. Audit similarly underpriced high-potential players across all three leagues against the existing transfer economy and comparable OVR/POT/age peers; retain observed dated prices separately from gameplay estimates. Propose and verify a correction before release, not an automatic price increase for every youth player.
- **Published asset boundary:** Keep the entire `data/league-expansion/` staging directory out of the published GitHub Pages site. The repository may retain audited drafts on the expansion branch; eventual release should emit only approved runtime assets outside that directory. Add a deploy/exclusion check and confirm direct requests to staged paths return no draft files before approving publication. A public GitHub branch is still public; exclusion from Pages is not confidentiality.
- Claude reviewed `cff247d`: according to the owner, all 30 checks passed, and browser testing found no change to current careers or saves. This is reported independent review, not a fresh browser rerun by Codex.

### Other release gates
- 1,078 identity groups remain withheld from rating; 287 limited-evidence ratings, 474 additional price holds, 20 loan-restricted rating drafts. 13 clubs lack two eligible GKs; 24 clubs fail at least one broad position-coverage floor. Do not fabricate cover or automatically admit held rows.
- The eight new positional reviews, 35 proposed ratings and seven proposed potential ceilings still need release review; never overwrite the existing approved ratings/ceilings.
- Echeverri's verified Benfica loan points to Manchester City ownership; preserve sale block, correct rights based on evidence and do not invent an exact loan expiry. Many other contract/ownership and loan statuses remain unresolved; single-source expiry month is not an exact day.
- Direct current Transfermarkt and Capology coverage was unavailable during intake. Estimates are explicitly modeled game values; current real wages/fees are not inferred. MLS rights, roster budget, currency, annual transition and eventual fixture/playoff format are not yet implemented.
- Raw source snapshots and private checkpoint archives are deliberately not committed. The staged derived ledgers retain source links/hashes and are sufficient for A4. The offline verifier works from this checkout alone; an exact historical rebuild of A2/A3 requires the original captured source snapshots (A3 needs the three hashed standings files in its source manifest). Do not claim a refreshed source matches the historical digest unless verified.
- All tests below are offline/VM checks; no new-league browser, full market-release, save-migration or production-deployment acceptance yet. The original A2D transfer-harness limitation was repaired upstream by Claude and passes now.

## Exact next step — A4A: club finances and transfer economy

Start by reading AGENTS.md's recruitment/contract/budget section; `LEAGUE_EXPANSION.md`; `tools/league-expansion/A3-RATINGS-VALUES.md`; `budgets.js`, `budget-history.js`, `negotiation-model.js`, `transfer-market.js`, `career-loans.js`, `cpu-contracts.js`, `recruitment-strategy.js`, `replacement-planning.js` and the staged ledgers. Map how all 66 prospective clubs would obtain the game's financial profiles (GBP internal ledger; EUR Portugal/Netherlands, USD MLS). Draft source-backed, transparent club budget/fee/wage estimates, using the existing seven-league framework and clearly separating observed facts from model assumptions. Do not invent wages/ownership or activate a player, club, league, catalogue or workflow. Audit held rows/loan constraints and keep existing save variants untouched. Make the first A4A commit/push with this file updated before moving on.

Then A4B: separately design/validate MLS currency, rights, contract/loan and roster-budget policy rather than silently applying European rules. A4C: verify candidate market profile, CPU recruitment/replacement/contract/development participation and ordinary transfer/loan rules without opening fixture simulation or replacing the default catalogue. A5: validate dated source/transfer events and the new version's live-event-prefix semantics, including outstanding rights and MLS latest-tracker intake. A6: full release/old-save acceptance and owner approval. B/C (background/playable divisions) are subsequent work, not part of the A-phase transfer-only scope.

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

## Latest checkpoint — owner release issues

- Changed: `HANDOFF.md` only; no implementation or catalogue changes.
- Checks: `git diff --cached --check`, staged confidentiality scan; previous A1–A3 verification still applicable.
- Exact next step: implement A4A as described above, with the high-potential price audit and publication exclusion as explicit release gates.
