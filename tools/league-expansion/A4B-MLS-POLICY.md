# A4B — MLS transfer-only policy (inactive draft)

As of 2026-12-30. This is an offline contract/rights/finance policy and evidence
checkpoint, **not** an MLS career, a roster-management feature, a current
salary-cap calculator, or an approved market release. No A1–A4A input or
browser runtime file was changed.

## Verified historical and future-calendar evidence

| Source | Scope | Use |
|---|---|---|
| [MLS 2026 roster rules](https://www.mlssoccer.com/about/roster-rules-and-regulations), dated February 3, 2026 | 2026 budget, designations, mechanics and registration windows | Historical rules only; no carry-forward into 2027 |
| [MLS roster-profile and GAM release](https://www.mlssoccer.com/news/major-league-soccer-publicizes-club-roster-profiles-following-close-of-secondary-transfer-window), September 17, 2026 | All 30 dated club GAM balances, as of September 15 | Static reference, not cash, current room or rollover |
| [MLS Sprint Season schedule](https://www.mlssoccer.com/news/major-league-soccer-announces-2027-sprint-season-schedule), October 29, 2026 | February 19–May 8 regular season, 14 conference games per club (7/7), eight playoff teams per conference, single elimination, MLS Cup Memorial Day weekend | Competition calendar only |
| [MLS calendar transition](https://www.mlssoccer.com/news/mls-to-align-calendar-with-top-leagues-around-world), November 13, 2025 | 2027/28 starts mid-to-late July, ends late May; winter break mid-December–early February, no January league matches | Future competition context only |

The source hashes, dates and sizes of the captured rule and schedule HTML and
GAM release are in the derived files. The league expressly dates its published
GAM balance to September 15. The 30 source rows total $47,918,170; the range
is $0 (Red Bull New York) to $4,665,679 (Philadelphia). The league's linked
[club roster profile PDF](https://mlssoccer.box.com/s/om9oaesg5gcztfle9tog5bioo13gbcnd)
was not retrievable through the public share/download route in this session.
No PDF-derived player contracts, declared models, cap charges or player
designations are claimed. A2C's official registration snapshot remains the
observational source for player classifications. A5 should retry the public
report and use fresh official club/league announcements with effective dates.

Searches of official MLS/MLSPA/federation sources did not establish verified
2027 Sprint Season and 2027/28 registration windows, salary-budget amounts,
proration/transition contract terms, updated allocation rules, roster
compliance or freeze dates. The competition calendar and the previous year's
rules cannot fill those gaps. The corresponding policy fields are null.
The 2026 roster rules refer free agency to the 2020–28 collective bargaining
agreement; do not infer a player's eligibility from age alone or apply general
CBA-year provisions to the Sprint Season without transition-specific evidence.
Recheck official MLS, MLSPA and applicable FIFA/association details in A5.

## Historical mechanics worth preserving (2026 only)

- USD $6.425m salary budget, $803,125 maximum individual charge, $113,400
  senior minimum, $88,025 reserve minimum. Senior slots 1–20 count against
  budget; a charge is imputed for unfilled senior slots below 18.
  Supplemental slots 21–30 are generally budget-exempt subject to detailed
  eligibility; slot 31 is restricted to a qualifying lower-tier loan. Homegrown
  and Generation adidas designations are not universal cap exemptions or
  evidence of availability. A2C's labels are not numerical vacancies.
- 241 league-wide international slots were tradable; a club need not have
  exactly eight. Canadian-club domestic rules/exemptions differ, and residency,
  academy status and other exceptions matter. Do not classify from nationality.
- Teams selected three DP/three U22 slots or two DP/four U22 slots plus up to
  $2m same-season GAM. No inference of a club's choice from historical lists.
  Eligibility and cap charges require league confirmation. DP age bands are
  league-year based, including the reduced charge for a midseason arrival.
  U22 charges are age-banded **only for an already-confirmed eligible
  designation**, not because a player's age/fee/potential meets a game threshold.
  Historical helper computes those reference charges before any buy-down;
  ordinary salaries do not determine ordinary cap charge.
- GAM, TAM, actual cash, transfer fee, annual base wage, guaranteed comp and
  salary-budget charge are separate. The published October MLSPA guide from
  A4A gives compensation reference, not cap charge or current wage payer.
  DP buy-down and U22 sale/acquisition rules can be restrictive. 2026 sale/loan
  proceeds: recoup verified out-of-pocket cost first, then 95% of residual to
  club, with aggregate $3m per-season revenue-to-GAM ceiling (also cash trades).
  U22 conversions face the published acquisition-cost scale; some DP sales
  cannot generate GAM at all. Do not infer actual conversion, cash balance,
  or add gross fees to a generic CPU wallet. Historical share helper returns
  recoupment and residual share only; both credited balances stay null.
- 2026 primary registration Jan 26–Mar 26 and secondary Jul 13–Sep 2; February
  20 compliance, October 9 freeze. These are not future windows. International
  inbound registration and intra-MLS trades have different rules from selling
  a player to a club abroad. A player's option year, league-held contract,
  Homegrown/Discovery/draft priority, waiver, re-entry, free agency or trade
  rights are not interchangeable with the observed club name.
- International loans require league approval. Historic rules generally allow
  roster relief, not automatic salary-budget relief; designated-player/U22
  exceptions require conditions, including compensation responsibility.
  Explicitly confirm the negotiated end, governing parent agreement, wage
  payment/split, recall, buy option and roster/cap treatment. Do not create a
  June 30 expiry or infer compensation relief from a loan fee. MLS-internal
  loan rules include season-specific windows and term/recall conditions;
  this phase does not simulate their full mechanics.

## Minimal transfer-only adapter

`mls-policy-a4b.cjs` is deliberately offline. Its `assessDeal` returns
`policyEligible` (all scenario confirmations supplied) and
`releaseEligible:false` **always**. A4C may adapt the logic, not pass every
confirmation as true. Every confirmation must refer to the actual proposed deal,
buyer/selling club and deal date. Date-range coverage and provenance are
mandatory for a future MLS registration rule. The adapter is fail-closed with
unknown or disputed data, including an unresolved option, loan or mechanism.

| Direction | Proposed minimum gate |
|---|---|
| MLS → non-MLS permanent sale | Exact identity and seller contract/rights verified at deal date, no active loan, resolved MLS priority/option status, seller position cover, recipient registration, consent, terms and MLS approval. **No MLS incoming-window check**; still require actual MLS authorization for the outgoing deal. |
| Non-MLS → MLS | As above where applicable; *in addition* require a verified MLS and receiving-federation registration route/window, mechanism/discovery clearance, available applicable roster slot, international/domestic eligibility, DP/U22/declared model, actual cap charge/room and separate cash/allocation room. Until verified, hold. |
| MLS → MLS | Explicit league-authorized trade/loan/free-agent mechanism (not generic European sale), current rights/priority and the receiving MLS checks. No draft-pick/GAM/waiver engine or automatic CPU trade generation in Phase A. |
| Free player | Confirm genuine release without transfer claim, no active contract/loan, remaining rights cleared and receiver registration. A league eligibility list or declined option alone is not release proof. |
| Loan (any direction involving MLS) | Direction gates plus exact negotiated end bounded by verified exact parent expiry, agreed wage split/payer, roster and salary-budget relief (including a confirmed *no relief* outcome), recall and options. Full intra-MLS loan rules remain separate mechanism review. |

Current player confirmations do not come from the derived ledgers. Evidence
must be reviewed at the A5/source boundary. A4C gets distinct hold reasons for
unknown vs closed MLS windows. No generic CPU wallet or automatic registration
exception is enabled. Verified information in the future could support a
specific free-agent registration exception; the prototype conservatively
requires the applicable verified window/route, and does not guess an exception.

USD display, internal GBP, same fixed 2026-11-30 A4A FX reference
($1 = £0.7663851661…), whole-GBP conversion and USD cents on reverse conversion.
This is a modeled reference rate (not a live exchange rate); actual cap
calculations are in USD. Original OVR, POT, values, wage estimates and A4A
pending corrections untouched.

## Derived coverage

- All 30 clubs: dated official GAM, count of observed registered roster
  categories and overlapping player designations/statuses, rated subset
  count; all current cap room, cash, GAM, TAM, international slots, declared
  model and vacancies explicitly unknown. A snapshot is not a current roster
  count/availability guarantee. Overlap between categories is intentional.
- 820 official A2C roster observations, 530 A3 rated MLS candidates; all 530
  have a mapped official observation (411 Senior, 42 21–24, 67 25–28,
  10 29–30). All canonical identities, rights and A2D announced contract
  term/month/exact fields carried forward. 17 known loan restrictions,
  eight documented-club-rights records (four with announced season-term,
  four without verified term), **zero exact contract expiries**; no inferred
  renewal, transfer clearance, wage payer, cap or slot. A documented move
  is not necessarily current contract or sale authorization. All held A2
  rows remain outside the rating/market cohort; do not auto-admit a listed
  mechanism player. No recruitment, fixture or budget is enabled.
- Remaining A3/A4A release issues—including Sullivan and the eight other
  price proposals—still require owner review. Neither historic GAM nor
  salary references can authorize buys, sales, loans or model release.

## Reproduce and check

From repo root:

```sh
# Original uncommitted public HTML capture required for source extraction.
python tools/league-expansion/extract-mls-gam-a4b.py /path/to/gam.html /tmp/gam.json
cmp /tmp/gam.json data/league-expansion/mls-gam-evidence-a4b.json
# Deterministic offline replay from published derived inputs.
node tools/league-expansion/build-a4b.cjs /tmp/policy.json
cmp /tmp/policy.json data/league-expansion/mls-policy-a4b.json
node tools/league-expansion/verify-a4b.cjs
node tools/league-expansion/verify-expansion-publication.cjs
```

New verifier covers identity/contract/loan invariant, source row totals,
null current budgets, dated historic/candidate isolation, USD/GBP, 2026 DP/U22
charge bands and historical revenue reference, synthetic successful and
held directional registration/loan/trade/free scenarios, and byte-identical
replay. Inbound synthetic windows are explicitly fictional. No browser runtime
file changes. Actual production-artifact and direct staged-path checks remain A6.

**Next:** A4C inactive candidate-profile integration using the existing
catalogue/transfer/save boundaries. Build only approved-runtime-shape data
outside the audit directory, maintain old saves/world/currency behavior,
route MLS sellers separately from MLS buyers, preserve no-CPU-wallet holds,
and don't admit unresolved identities, prices, rights or mechanisms. At A5
verify date-specific official rules and ownership/loan events; recheck missing
PDF and 2027 details. At A6 run full acceptance and await owner approval.
