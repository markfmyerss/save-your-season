# Senior debut eligibility — end-of-matchweek audit (P2C3)

User-approved policy, 2026-12-26. Applies uniformly to real players in every
supported league and external-player pool. Keep every source player and
historical audit row, including academy prospects. A real player only becomes
playable after actually appearing in a competitive senior club fixture. This
rule is independent of age, rating, potential, contract, transfer value,
first-team registration, club prestige or current-league appearances.

## Admission rules

- Count a start or substitute appearance on the field in a senior league,
  competitive domestic cup, senior continental competition, senior pyramid
  reserve side or senior loan at any club. A debut elsewhere counts even if
  the player has never appeared for his current club.
- Exclude youth-only competitions, academy/guest U21 teams (including U21
  guest EFL Trophy appearances), friendlies, training, unused substitutions
  and call-ups without minutes. A senior national-team call-up alone does not
  establish a senior club appearance.
- Confirm identity using the stable source player key plus provider ID/date
  of birth, or a reviewed exact name, club and position with source evidence.
  Never assign a namesake's match to a player. Document discrepancies.
- Distinguish **verified-debut**, **confirmed pre-debut** and
  **unverified senior appearance**. Missing data/zero league appearances
  does not establish that a player has never debuted.
- Both pre-debut and unverified players remain in source files, not selectable
  in the strict experimental opening pool. Resolve evidence gaps before
  shipping the gate, especially established senior professionals.
- This is a real-player intake rule, not a ban on the simulator's fictional
  youth development system. Existing career saves must not be retroactively
  stripped of players or have ratings reassigned by this audit.

## Add to every end-of-matchweek roster/data audit

1. Review newly completed official match reports and player participation
   across the supported leagues, plus any domestic/continental cups and senior
   loan or reserve-pyramid matches for monitored prospects, through the update
   cutoff. Check previously held players and newly identified debutants not
   yet in the source file. Never infer a debut from a matchday squad.
2. Resolve identity against the source record; record player key, club at
   appearance, fixture/date, competition, played status, trustworthy source URL
   (or archived fixture ID), verification date and any discrepancy. Use only
   actual matches on or before the cutoff.
3. Promote the exact real-player identity to the verified senior registry.
   Record first known competitive senior appearance and add any missing source
   profile, position, age/DOB, valuation, contract/loan status and independent
   opening rating through the normal evidence and review process. A debut
   grants admission, not an automatic rating/valuation boost.
4. Regenerate all real-player opening pools from the same versioned affirmative
   registry: managed and CPU clubs, transfer/search/loan/external pools, promotion
   and other-league boundary rosters. Prevent a held player leaking through
   an alternate intake or market fallback. A transfer must carry the same
   stable identity or an explicit verified key remap; promotion across clubs
   must not erase a proven career debut.
5. Check uniqueness, every admitted player having proof, no unverified or
   pre-debut players in any new-career intake, ratings unchanged except
   separately approved changes, adequate positional/squad coverage, and
   idempotence (re-running the same weekly snapshot adds no duplicates).
6. Include newly admitted identities and links, remaining evidence holds,
   squad coverage exceptions and data cutoff in the weekly changelog. Existing
   careers remain untouched. Prepare and test the changes on the preview branch;
   publish only with approval under the existing release workflow.

## December 26 baseline

From 4,095 candidate rows across 142 clubs, 3,662 have positive evidence
in the frozen archives; targeted review confirms 71 more, so 3,733 are
eligible and 362 are pending verification. Hugo López's separate
user-directed exclusion stays in the frozen record (outside these 4,095).
The pending count is NOT a count of confirmed pre-debut players. The
strict gated candidate has no club under eleven eligible players, but
Celta Fortuna, OGC Nice and Real Valladolid each have only one verified GK.
Do not release until missing senior records and GK coverage are resolved
or explicitly reviewed as valid roster exceptions. The candidate ratings
and player records are unchanged. Pau López's source DOB discrepancy is
not silently corrected by this eligibility pass.

## Completed further investigation (same cutoff)

A further 287 positive reviews now yield **4,020 eligible / 75 held**
(out of 4,095), with 100% of initial pending identities individually
reviewed. All 142 clubs now have at least eleven eligible players and
two verified goalkeepers. Of the 75 holds, six need material identity
corrections and 69 lack sufficient positive match proof. Those 69 are
not necessarily all pre-debut. In particular Isaac Irwin has a recorded
senior loan with no verified match appearance yet.

See `further/FURTHER-INVESTIGATION.md` and the separate evidence logs.
The ratings were not changed; the six identity corrections and any
related rerating remain ahead of runtime integration. No live changes.

## Files and handoff

- `senior-debut-eligibility.mjs`: pure, exact-key, affirmative-admission gate.
- `senior-debut-eligibility.json`: versioned positive keys and pending keys.
  Absence from the registry fails closed; no implicit age or market exemption.
- `reviewed-debuts.json`: supplemental source-backed decisions.
- `audit-senior-debuts.py`: reproducible positive-only evidence collection
  against the frozen P2C2 evidence and archive caches.
- `build-senior-debut-candidate.mjs` and `test-senior-debut-eligibility.mjs`:
  build and validate the offline registry and filtered opening candidate.
- Private checkpoint includes every confirmed evidence record, pending
  record, original candidate, filtered candidate and summary. Source files
  are not pruned.

P2D must wire this gate through all real-player ingestion paths, superseding
the older league-appearances-only U21 market filter. The experimental data
and tests are not the live runtime; do not merge/publish yet.
