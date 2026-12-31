# A5.7e — January acceptance (offline, 2026-12-30)

All future January dates and deals below are synthetic. No live authenticated
request, scheduled-job modification, activation, actual notification, or site
publication. The release candidate and committed expansion ledger remain inactive.

## Results

| Area | Result |
| --- | --- |
| European registration evidence | 16/16 permanent/free cases: original ↔ Portugal, original ↔ Netherlands, Portugal ↔ Netherlands, intra-Portugal and intra-Netherlands; stage/replay and fee balances pass |
| Safety holds | MLS inbound/outbound/intra; loan/return/known loan, third-party rights, missing DOB, unknown identity, stale listings, dual and partial registrations, source/date/type conflicts held |
| Dates and fees | Before-opening and after-deadline-week refused; Dec 31 mapped to Jan 1 only on European route; future source excluded; unknown fee stays null; zero free fee; exact shared duplicate counted once, fee conflict blocked |
| Actual cached runner | 208/208 fabricated rosters; shared primary confirmation and two European moves; stable repeat quiet; 207-roster outage then 208 recovery; unknown held and previewed once; contradictory prior fee freezes immutable reports |
| Fresh original careers | Seven original club/league starts and initialized transfer states identical with matching public starting snapshots |
| Existing v7 saves | Seven created by original published runtime; restore identical on actual inactive branch and snapshot-aligned temporary branch; also isolated from a later synthetic activated expansion ledger |
| Release profile | Synthetic expanded Arsenal career registration, fee/roster, identity, rating/value/wage, coherent dates, approval and post-start prefix gates passed |
| Publication boundary | Static exclusions + synthetic clean artifact passes; deliberately nested review queue rejected |
| Browser / live | Chromium wrapper exists but executable absent, no Playwright browser cache; actual browser pending. Actual Pages artifact/404 checks and real monitoring activation pending; no new source scan |

The current public main is `e55e5df94035e849578ffb005aabbb80aa3f3242`.
A direct fresh opening comparison fails on Arsenal because of main's independent
`530d6b1` starting-snapshot refresh. Use the exact public files
`league-data.js` and `player-stats-data.json` only in an isolated branch
archive to normalize the comparison. No source/data overlay on the working
branch. Existing save comparison also runs against the actual branch without
the overlay; this passed on each original league. Main's ongoing maintenance
must be reconciled before any eventual owner-approved release.

## Reproduce

From a clean fetched expansion branch; use temporary directories **outside**
the repository. Substitute the desired verified baseline SHA, not an arbitrary
checkout, and confirm any intervening public snapshot changes.

```sh
public=$(mktemp -d)
matched=$(mktemp -d)
git archive e55e5df94035e849578ffb005aabbb80aa3f3242 | tar -x -C "$public"
git archive HEAD | tar -x -C "$matched"
cp "$public/league-data.js" "$public/player-stats-data.json" "$matched/"
node verify-league-expansion-a1.cjs --baseline "$public" --candidate "$matched"
node tools/league-expansion/verify-a5-january-career.cjs --baseline "$public"
rm -rf "$public" "$matched"
```

The following 25 standalone checks passed (the January-career check also ran
with the baseline option above):

```text
verify-transfer-source.mjs
verify-transfer-request-budget.mjs
verify-live-squads.cjs
verify-live-sync.mjs
tools/league-expansion/verify-a5-january-review-queue.mjs
tools/league-expansion/verify-a5-january-transfers.mjs
tools/league-expansion/verify-a5-january-rosters.mjs
tools/league-expansion/verify-a5-january-ledger.mjs
tools/league-expansion/verify-a5-january-career.cjs
tools/league-expansion/verify-a5-draft.cjs
tools/league-expansion/verify-a5-admission.cjs
tools/league-expansion/verify-a5-loans.cjs
tools/league-expansion/verify-a4c-data.cjs
tools/league-expansion/verify-a4c-runtime.cjs
tools/league-expansion/verify-expansion-publication.cjs
verify-transfer-replacement.mjs
verify-recruitment-strategy.mjs
verify-player-development.mjs
verify-potential-model.mjs
verify-generation-model.mjs
verify-archive-codec.mjs
verify-career-fitness.mjs
verify-phase3-acceptance.cjs
verify-phase34.cjs
verify-phase4-acceptance.cjs
```

Run each with Node. The `verify-career-runtime.cjs` helper loaded cleanly;
it contains exported harness functions, not standalone assertions, so is not
counted separately. The enhanced A1 comparator is a 26th standalone verifier.
The publication verifier also passed a synthetic artifact with three required
runtime assets, then correctly refused a nested expansion-review queue. It
does not establish the result of a real Jekyll build or live HTTP checks.

The offline result does not clear release gates. Browser validation, MLS 2027
rules, incomplete rights/contracts, CPU recruitment and owner price/rating
decisions remain outstanding. See HANDOFF.md for next steps.
