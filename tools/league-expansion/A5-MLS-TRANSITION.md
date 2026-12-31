# A5.8 — MLS transition-year evidence (inactive, 2026-12-31)

## What was actually established

The 2027 Sprint Season and 2027–28 are **different competition and allocation periods**. The former has 14 games per club from February 19 to May 8, followed by playoffs in May. The latter starts in July; the [December 3 announcement](https://www.mlssoccer.com/news/mls-announces-new-competition-format-for-the-2027-28-mls-season) confirms 34 regular-season games, five six-team divisions, a single league table, 16 playoff qualifiers (five division winners and 11 remaining best teams), two-leg first round and quarterfinal, and single-game semifinal and final. Retain this for B/C; no schedule, playoffs, league activation or playable career change in A5.

### Finance — references, not spendable balances

The [2021 MLS/MLSPA ratification](https://www.mlssoccer.com/news/major-league-soccer-mlspa-ratify-new-collective-bargaining-agreement-release) and [long-form CBA sections 10.3–10.4](https://s3.amazonaws.com/mlspa/2020-2028-CBA-Long-Form_FINAL.pdf#page=31) establish the following original 2027 schedule. The CBA term was announced through January 31, 2028. These are USD league-level/year references, **not verified transition-period operating rules**.

| Reference | USD |
| --- | ---: |
| Salary budget | 7,068,000 |
| Maximum individual budget charge | 883,438 |
| GAM | 3,921,000 |
| Discretionary TAM | 2,025,000 |
| Annual senior minimum | 125,875 |
| Annual reserve minimum | 97,700 |

The ratification release's stated available spend ($13,013,000) is $1,000 less than the sum of its three budget/GAM/TAM entries ($13,014,000); retain the separate values instead of using either total as a club's cash or budget. The original announcement also contains an inconsistent year label for reserve minimum; use the actual long-form CBA schedule. Do not assume the figures operate in both competitions or prorate by 14/34, duplicate GAM, credit 2026 balances, calculate current DP/U22 charges, infer slots or current cap room. Historical A4B stays byte-for-byte unchanged.

Actual transactions substantiate the separation: [Nwobodo](https://www.austinfc.com/news/austin-fc-trades-for-midfielder-obinna-nwobodo) has $250k Sprint GAM plus $150k 2027–28 GAM guaranteed, up to $500k conditional; [Bright](https://bracket.mlssoccer.com/news/atlanta-united-acquire-yannick-bright-from-inter-miami) has $2.25m and $750k GAM in separate periods. [Báez](https://www.atlutd.com/news/atlanta-united-acquires-1-5-million-cash-inter-miami-cf-elias-baez-december-2026) is a $1.5m **cash** trade plus a future sell-on clause; not a GAM trade. [Austin's slot trade](https://www.austinfc.com/news/austin-fc-acquires-two-international-slots-in-trade-with-new-england) secures two international slots for the Sprint Season only ($600k GAM; ten total slots reported at announcement, not ten vacancies). These examples are dated references, not entries in any game ledger or authorization to execute deals.

### Offseason mechanisms — verified for this transition

[MLS November 9 calendar](https://www.mlssoccer.com/news/mls-announces-calendar-of-2026-2027-offseason-roster-building-events) and [December 21 eligibility lists](https://www.mlssoccer.com/news/mls-announces-eligible-player-lists-for-offseason-roster-mechanisms-including-free-agency-end-of-year-waivers-and-stage-1-of-the-re-entry-process-x4810):

| Event | ET |
| --- | --- |
| Non-playoff clubs' option/Bona Fide Offer deadline | Nov 25, 1 pm |
| Intra-MLS trade period opens | Dec 20, 1 pm |
| SuperDraft | Dec 21, 3 pm |
| MLS free agency opens | Dec 22, 1 pm |
| Re-Entry stage 1; waivers close | Dec 23, 5 pm |
| Re-Entry stage 2 | Dec 30, 5 pm |

Playoff clubs have their own deadline, day after final match. Free agency: minimum 24 years old and four MLS service years plus qualifying contract status. Re-Entry: minimum 22 years old/one MLS service year, not free-agency eligible, with out-of-contract Bona Fide Offer exception. Stage 2 selection creates a seven-day offer obligation, not necessarily a registration; first-refusal and opt-out rights can persist. Waivers also have distinct claiming/eligibility rules. League eligibility lists are dated and can change, and age or an option decline alone cannot establish a free transfer. No draft engine or automatic generic MLS trades in A5. See [Re-Entry rules](https://www.mlssoccer.com/news/2026-mls-re-entry-process-rules-procedures) and [waivers rules](https://www.mlssoccer.com/news/2026-mls-end-of-year-waivers-rules-procedures).

**Still unverified:** exact 2027 Sprint and full-season international registration periods (including applicable US and Canadian federation rules), operational cap/DP/U22/slot/roster deadlines, compensation treatment and transition contract policy. The [FIFA US snapshot](https://inside.fifa.com/associations/USA/snapshot) and [Canada snapshot](https://inside.fifa.com/en/associations/CAN/snapshot) showed 2026 only on this review, not proof of 2027 closure. The MLS roster rules page is still 2026; September 2026 roster profile Box PDF failed another retrieval attempt. FIFA's new RSTP takes effect Jan 1, 2027; verify applicable rules for each registration. Club announcements confirm transition-specific contracts (e.g., Austin Alastuey through June 2028 and Toronto Piedrahita loan through June 2027) but not precise days for these terms. One club's plan to complete a signing in January is not an exact league registration period. Outbound overseas sale does not require an open MLS **incoming** window, but actual rights, authorization and receiver registration still matter. The approved labeled-estimate simulated sale standard is distinct from a real-world transfer confirmation.

## ESPN season probe (real, observed Dec 31)

60 read-only public ESPN roster requests; no API-Football requests. Both season parameters returned 30/30 team-ID/unique-athlete/size-valid responses. 2026 metadata reported MLS Cup (954 listings), 2027 reported Sprint Season (840 listings), a reduction of 114 and no newly listed IDs compared club by club. The two announced trades above are still listed at their old clubs rather than the new clubs in **both** responses. Thus a 2027 label is structurally usable for provisional comparison but is not current verified registration evidence; do not infer exits, rights or signed transfers from absence. The inactive monitor now selects the 2027 feed for January 1–February 8 rehearsal, requires exact year/type/name metadata in fresh and cached MLS envelopes, and prevents absent-only MLS listings from spending transfer-source quota. Outside that date range, an explicit reviewed season is required after 2026. Historical 2026 evidence cannot stage a January event. Do not set the season flag for 2027–28 without checking how the provider represents that competition.

Derived aggregate observations and source pointers: `data/league-expansion/mls-transition-a5.json`. No raw player or source snapshots committed. The verifier checks complete 30-club coverage, the inactive two-period finance/registration gates, and distinct trade/slot/cash examples without turning any into a budget or an event.

## Club decision review (observed Dec 31)

The [30-club MLS roster decision index](https://www.mlssoccer.com/news/every-mls-club-roster-updates-2027-season-transfer-decisions), 27 league recaps and three club announcements (Colorado, San Jose and Toronto), plus individual announced trades and term references supply 361 named observations. These are selective announced decisions, not a current roster. The deterministic review compiler uses exact club plus folded name or existing alias only, preserving position conflicts and ambiguous/unmatched names rather than guessing. In the 530-player candidate, 94 observations matched 92 rows; 267 observations were unlinked. 25 candidates are priority review (including all 17 known MLS opening loans), 79 term-reference-only and 426 with no observation or loan flag. None of these classifications clears a sale, loan return, rights or contract gate. A lack of observation is not clearance.

Specific next-review cases: Bright and Nwobodo still appear at their old clubs in ESPN; Cody Baker and Cherrion Valerius have purchase/trade option announcements against existing estimated opening loan clocks. Minnesota's announcement says AZ Jackson, while the candidate says Aziel Jackson; the unlinked hint is deliberately retained until identity evidence resolves it. Toronto's announced Alejandro Piedrahita loan is not linked to a candidate. Other confirmed terms remain references only; do not overwrite any clocks or fabricate an exact date. No candidate data, budget, ledger, save, runtime or main changes.

Files: `mls-offseason-decisions-a5.json` (source facts), `mls-offseason-review-a5.json` (inactive compiled hints), `build-a5-mls-offseason-review.cjs` (deterministic replay), `verify-a5-mls-offseason-review.cjs` (identity, completeness, inactivity tests). The source pointers are public and no raw roster dumps are committed.

**Remaining:** A5.9 adjudicate current rights and contracts and reconcile clocks against official identity and dated terms before admitting any candidate. Exact operational 2027 registration, roster and cap rules remain unknown. The exact next step is in HANDOFF.md.
