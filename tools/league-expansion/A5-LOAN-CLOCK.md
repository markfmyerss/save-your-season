# A5 — loan return clock for the 20 new-cohort opening loans

**Status: approved by the owner on 2026-12-30 and implemented for the inactive expansion profile only.** One simplification from the outline below: the saved return record itself marks a loan as settled, so no second list is needed.

## Problem

`realWorldLoanInfo()` returns `expiry:null` for a loan-restricted expansion row, and `startingLoanRegistry()` never includes those rows. `settleStartingLoans()` therefore never returns them: the player stays blocked at the borrower for the whole career.

A second gap matters here: settlement runs once. It skips any loan ending after 14 August 2027, then sets `seasonOpening.realLoansSettled`, so a December 2027 loan would never be revisited.

## Terms

| Group | Players | Proposed end | Label |
|---|---|---|---|
| Exact date published | Matt Turner | 2027-12-31 | exact |
| Month published | Santiago Moreno ("through December 2027") | 2027-12-31 | estimated day |
| Season published | ter Stegen, Echeverri, Saidi, Wynder | 2027-06-30 | estimated day |
| No term published | the other 14, all at MLS clubs | 2027-06-30 | estimated |

30 June 2027 is the estimate the live game already uses for reviewed loans without a date. MLS loans often follow the calendar year, so for the 14 it is a gameplay convention, not evidence. Purchase options and Turner's conditional obligation are not exercised automatically.

## Destination

| Owner | Players | On return |
|---|---|---|
| Existing playable club (7) | ter Stegen, Echeverri, Malatini, Foster, Saad, Turner, Downs | Joins the owner's squad and becomes tradable |
| New-cohort club (5) | Saidi, Baker, Wynder, Reid, Zengue | Joins the owner's squad and becomes tradable |
| Untracked club (8) | Galoppo, Tapia, Moreno, Caicedo, Thayllon, Jackson, Valerius, Nogueira | Leaves the borrower and the modelled market; no roster is invented for the owner |

Owner names need an explicit reviewed map, not fuzzy matching: "Seattle Sounders" does not currently resolve to "Seattle Sounders FC".

## Implementation outline

1. The release manifest carries `loanEnd`, `loanEndEstimated` and a reviewed owner per restricted row. `prepareRelease` validates them; `verified-only` keeps today's block.
2. `startingLoanRegistry()` adds these rows only for an active expansion profile using `labeled-estimate`.
3. Keep the existing one-time summer 2027 settlement for old careers. Add a separate per-loan settled list, used only by expansion careers, so the two December 2027 loans return when their date passes.
4. A returned player must stop matching `loanRestricted`, and must be sellable by the owner, not the borrower. New loans involving these clubs stay held.
5. Tests: all 20 leave the borrower exactly once; no duplicates; the 8 untracked cases create no roster; borrower keeps two keepers and 11 players; save/reload before, during and after both dates; the seven existing career baselines unchanged.
