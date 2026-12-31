# Save Your Season — league expansion handoff

**UNFINISHED A5.7b:** shared request broker complete and tested; expansion typed-evidence verifier not yet implemented. No known broken checks.

**Status: A1–A4C complete as an inactive, tested draft. A5 is in progress (signing standard done; 77 rating corrections approved and applied to a new inactive draft; loan return clock approved and implemented, inactive; first live registration audit clean). A6 not started. Do not merge into main or activate any new league/cohort without the owner's explicit approval.** No known broken checks in this checkpoint; the expansion is intentionally incomplete as a feature.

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

## START HERE — current next step (2026-12-30, Codex)

A5.7b intermediate checkpoint: broker complete; typed-evidence verifier still to build. No known broken checks. This section supersedes older next steps.

1. **Next: finish A5.7b — typed transfer verification (High reasoning).** Budget broker is complete (below). Use the A5.7a monitor to select only observed registration differences, prioritize cross-scope routes, reuse the primary broker replies, and query up to two additional implicated clubs. Match typed source with both current rosters; hold conflicts, unknown identities/destination, MLS rights/windows and all new-cohort loans. Produce read-only evidence, never an expansion event ledger yet. Test with mocked/cache feeds, no real key calls.
2. **A5.7c:** version-specific append-only event ledger and prefix projection into future expansion profile only, preserving primary/expansion metadata and loan/ownership holds. Deduplicate any shared primary-ledger event; don't overwrite older profiles. **A5.7d:** held-transfer queue and notification compatibility; **A5.7e:** scenario tests, old-save regressions and dry run. The inactive profile remains `liveSquads:false` pending release.
3. **Then rest of A5:** MLS 2027 registration, budget and roster rules; unverified rights and contracts; CPU clubs buy nobody from new leagues; first browser test of an expansion career, including slow season-end; final release version.
4. **Waiting on owner:** nine price proposals, eight held ratings, Marc Domenech and Hugo López. Live main's first January runs start 00:11 UTC on 1 January 2027; monitor without triggering unnecessary API requests.

A6 not started. No merge, activation or publication without explicit owner approval.

## A5.7b intermediate — shared request broker (Codex, 2026-12-30)

- **Done:** `transfer-request-budget.mjs` defines a shared serialized primary-then-expansion session, existing 14 flagged + 8 rotating primary choice, max 22 primary + 2 additional expansion attempts per fresh scheduled run, 96 aggregate daily ceiling, four-request reserve, and headroom for remaining scheduled primary runs (00:11, 06:11, 12:11, 18:11 UTC). Manual/rerun only uses spare primary headroom, never extra expansion requests. It checks provider `/status` (documented quota-exempt) before the first paid request, then daily/minute response headers for each attempt, counts ambiguous/failed calls conservatively, stops on any refusal/invalid or missing quota evidence/UTC rollover, serializes calls with existing 6.5s spacing and never retries/refunds. Cache fixtures use no status or live API. Provider docs: https://www.api-football.com/documentation-v3 and https://api-sports.io/documentation/football/v3. Account response contents are discarded and never logged.
- **Wiring:** branch copy of `refresh-live-squads.mjs` uses the broker for original seven-league requests, with same cache and primary query ordering. Live transport only available inside the existing serialized default-branch workflow (first scheduled attempt or manual/retry), never local/branch/probe or synthetic date override. Main and workflow files unchanged; do not execute live broker on expansion. This design requires all key users to use the same existing workflow concurrency group; provider counters cannot atomically reserve against independent consumers. Authenticated quota response shape not yet live-tested; missing headers fail closed.
- **Checks passed:** `node verify-transfer-request-budget.mjs` (mocked four scheduled sessions total 96, manual/rerun, refusal and timeout, missing/stale headers, minute/daily cap, rollover, reuse, cache and branch guards), `node verify-transfer-source.mjs`, `node verify-live-squads.cjs`, `node verify-live-sync.mjs`; zero live API requests. Files changed: broker, verifier, refresher and handoff. Staged diff/confidentiality review passed. No expansion evidence or ledger automation is activated.
- **Exact next step:** implement read-only typed evidence verifier + priority plan against the real monitor interface and mocked shared broker, including European cross-scope/intra-cohort routes and MLS/loan holds. Then run regressions and push final A5.7b.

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
