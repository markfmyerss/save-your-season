# A4C — inactive transfer-market candidate integration

> Updated in A5: the owner chose the `labeled-estimate` admission standard. See HANDOFF.md and `verify-a5-admission.cjs`. The rules below describe the `verified-only` default.

The owner has **not** approved expansion release, the nine price proposals, or
new paid transfer admission. All three real cohorts remain market-unready.
No new competitions, playable clubs, fixture providers, live feeds, production
deployments or save schema revisions are enabled.

## Catalogue and data boundary

- The candidate marker is `p2-market-expansion-a4c-candidate`. It is listed as
  nonselectable and is rejected if explicitly requested or restored. Default
  opening stays `p2e6-opening-v3-positional`; existing versions and source
  assets remain intact. The phase-B world membership work is not touched.
- `build-a4c.cjs` compiles a deterministic runtime-row **rehearsal**, with
  66 clubs (18/18/30) and 1,465 rows (451/484/530). It preserves 236 stable
  external keys; eight prior external, non-recruitable match-only keys not
  admitted at A3 are explicitly listed as withheld from the rehearsal patch.
  It checks base primary/denied keys and merged external identity uniqueness.
  The 20 known loan restrictions remain. Prior profiles keep all their rows.
- `data/market-candidates/expansion-a4c-candidate.json` is deliberately
  excluded from Pages in addition to the original `data/league-expansion/`
  directory. It is never imported by browser code. Both contain unapproved
  data, even though the public GitHub branch itself is public. Only an explicitly
  approved compact release asset outside these directories may be registered
  in a **new** immutable opening version. A freshly reviewed release asset
  is not simply the rehearsal with a flag flipped.
- Original A3 prices, not the nine proposed revisions, are compiled. European
  budget reference calculations use the original non-loan rated registrations
  and A4A's blend; they remain estimates without real ownership/cash proof.
  No wallet/cap/wage-room is enabled. Dated wage references are distinguished
  from agreed career salaries and actual current pay/cap charges. USD display
  uses the pinned A4A GBP/USD rate; internal fees/wages remain GBP and existing
  managed-career negotiations remain in the user's career currency.

## Scope of wired runtime policy

`market-expansion-policy.js` contains the common A4B date-window/MLS deal
assessment functions used both by runtime and the historical A4B verifier.
It does not contain any real player data, authorisations or release flags.

`makeP2ExpansionProfile` is an explicit future profile construction boundary.
It rejects the candidate schema/marker, incomplete clubs, unapproved registered
rows, price holds, duplicate keys/provider IDs, changed prior identities,
unverified recruitable rights, fabricated exact contract expiry, invalid FX and
generic MLS budgets. The registry must separately approve every scoped market
cohort. No actual release manifest is registered in this checkpoint. An admitted
external row carries save-pinned profile provenance, OVR, potential, position,
GBP wage/value references and verified contract fields. Existing reviewed
external OVR overlays are checked against the original row instead of applied
twice. Career development keeps accrued values and neutral foreign minutes;
approved expansion rows follow the existing age and potential model. Newly
materialised European club cohorts join existing CPU generation, contract,
recruitment/replacement and value-development loops; held or MLS lifecycle
does not invent a simulated opening contract, draft slot, expiry or a youth
replacement.

Transfers use current seller and receiver, not a global original-club label.
The route guard is checked in market availability (including final managed
purchase), CPU fit and bid commit, managed sale/loan commit, and loan
request/offer/option routes. CPU buyers use explicitly approved European budget
and wage screens; an MLS or unapproved incoming buyer has zero available spend
and wage room, even after a historical or simulated sale. An MLS club can still
be assessed as an outbound seller independently from the unknown MLS incoming
window: a permanent sale requires current rights/no loan, dated player-specific
approval for the **actual** buyer, receiving federation registration, consent,
terms and seller cover, plus the game's ordinary replacement/affordability
checks. There are no such actual deal approvals in the branch. Expired/missing
or different-buyer approvals are denied. Incoming MLS recruitment and all
new-cohort loan routes remain held until the applicable rules and exact
agreement/return clocks can be implemented and verified. Known opening
loans with an unknown end stay blocked without a fake June 30 date; the profile
can display an unverified return. A4C does not claim full MLS transfer,
draft/waiver or salary-cap simulation.

A5 must specify how approved opening rights, new career-local modeled transfers
and future-year authorization evolve, not manufacture real-world MLS approval
for a hypothetical transaction. It must compile the approved candidate asset,
clear held identities/contract/valuation issues, verify the applicable dated
rule and live-event sources, and design the new profile's pinned event prefix.
The A4C profile factory intentionally does not carry the original default's
live-event flag automatically. Owner approval is separate at A6; do not switch
the default or merge until authorised.

## Verification

`node tools/league-expansion/verify-a4c-data.cjs` checks the real inactive
rehearsal and byte-identical replay; `verify-a4c-runtime.cjs` verifies the
disabled marker and exercises a **fictional** approved 48-club (18 Portugal,
30 MLS) profile in a temporary VM-only copy of the actual runtime. No real flags,
rosters, dates, finances or approvals are changed. It checks exact identity/
date/receiver gate, loan hold, no MLS CPU wallet after sale (or automatic
lifecycle), European budget/wages, role/OVR/POT, seven-world parity and USD
display; it is not an end-to-end played new-league career or real browser test.
The real A3/A4A historical source manifests are preserved byte-for-byte.
`historical-runtime.cjs` checks or reads their exact pinned files from the
trusted A4B commit in Git history. A shallow history missing that commit needs
fetching; do not rewrite historic hashes. The existing direct-script test
harnesses load the new common policy exactly as the runtime loads it.

A6 must still test actual Pages artifact (both exclusions and direct URL
denial), full approved-profile market acceptance, browser save/restore and
cross-season development/loan/contract behavior. No actual Pages deployment.
