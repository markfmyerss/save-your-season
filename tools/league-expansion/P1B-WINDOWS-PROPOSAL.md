# P1B — Buying-club transfer windows: findings and proposal

## Built and published, 1 January 2027 (owner approved all three decisions)

Published to main the same day as `36ec326`, with owner approval. Applies to existing careers as well: only future deals change, and the save format is the same.

- **Dates:** one table, `transferWindowDates` in `la-liga-rules.js`, used for the manager and for computer clubs. Spain now closes on 1 February.
- **Check:** `receivingWindowOpen` in `transfer-offers.js`, asked when a club bids or makes an offer and again when the deal completes. It covers sales and loans, realistic and manual. Bid and offer deadlines stop at the buyer's closing day. Bids and offers left over in old saves lapse.
- **Manual mode:** clubs whose window is closed are left out of the list; if none is open, it says so.
- **Not checked:** MLS (dates unpublished), clubs outside the tracked leagues, free agents, loan returns, purchase options.
- **Summer label** shows the manager's own closing day.
- **Comparison tests:** `overlay-position-fix.cjs` adds this approved change to the older copies of main.

**Tested:** new `verify-transfer-windows.cjs` (nine leagues, January and summer, bids, offers, manual deals, old offers); removing any of six parts makes it fail. Quick 75 of 75, long 3 of 3, browser 4 of 4 (local Chrome). Not tested: Safari, Firefox, a real phone.

**Files for a release:** `la-liga-rules.js`, `transfer-offers.js`, `competitive-bids.js`, `outgoing.js`, `career.html`, `index.html`, `README.md`, `verify-transfer-windows.cjs`, `.github/workflows/check-expansion-release.yml`, `tools/league-expansion/overlay-position-fix.cjs`.

**To undo:** revert the release. Saves are unaffected.

---

The original proposal follows, as written before the build.

**1 January 2027, Claude. Investigation only.** No game file changed. Trial code ran in `/tmp`. Base: main `6a45c20`.

## The fault

`activeTransferWindow()` follows the managed club's league. While it is open, every computer club can buy and borrow, whatever its own dates are. `cpuBidCandidate`, `commitCpuBid`, `generateManagedOffers`, `acceptMarketOffer` and `completeOutgoingTransfer` never ask whether the buying club's window is open. `marketExpansionPolicy.route` checks rights only. It is not new: the original seven leagues do the same. The manager's own signings already use the right dates.

## Measured

One seed, computer moves only, window days stepped without playing matches (Node VM, 2026/27).

| Managed club | Window | Moves | To a club whose window was closed | With the trial fix |
| --- | --- | --- | --- | --- |
| Arsenal | January | 44 | 2 | 0 of 44 |
| Inter | January | 46 | 6, plus 1 offer to the manager | 0 of 46 |
| Real Madrid | January | 44 | 0 | 0 of 44 |
| Ajax | January | 41 | 0 | 0 of 41 |
| Ajax | Summer 2027 | 455 | 7, plus 1 offer | 0 of 455 |
| Benfica | Summer 2027 | 449 | 6 | 0 of 449 |

Examples: with Inter, Manchester City and Chelsea buy on 28 December. With Arsenal, Barcelona and Real Madrid buy on 1 January. With Ajax or Benfica, clubs whose windows shut on 1 September buy on 2 to 4 September. Totals did not change in these runs.

**MLS:** all 14 January signings by MLS clubs came before 26 January in every run. MLS has not published its 2027 dates. Last year's window opened on 26 January; secondary sources give 26 or 29 January for 2027.

## Two related errors

- **Spain closes a day late.** The game uses 2 February and calls it confirmed. RFEF Circular 84, article 23, says 2 January to 1 February at 23:59, and LaLiga's transfers page now says the same. LaLiga's page reportedly said 2 February in November.
- **Wrong label.** The summer progress text always says "closes 1 September". Portugal closes on 4 September and the Netherlands on 2 September.

## Dates

| League | January 2027 | Summer closes |
| --- | --- | --- |
| Premier League, Championship | 1 January to 1 February | 1 September |
| Bundesliga, Ligue 1 | 1 January to 1 February | 1 September |
| Serie A | 28 December to 1 February | 1 September |
| La Liga, Segunda | 2 January to 1 February (corrected) | 1 September |
| Liga Portugal | 4 January to 1 February | 4 September |
| Eredivisie | 4 January to 2 February | 2 September |
| MLS | Not published | Not published |

Several sites give 6 February for Portugal. Reports of the league's notice no. 1 give 1 February, which the game already uses. Spain was checked at the source; the other rows rest on existing repository evidence and secondary reports. Later seasons repeat these dates, as now (assumption).

## Proposal

1. One date table and one check, `receivingWindowOpen(club, date)`, shared by the manager's window and computer clubs.
2. Apply it when a bid or offer is made and again when it completes, for sales and loans, realistic and manual. Each bid's deadline cannot pass the buyer's closing day; a pending bid then lapses.
3. Leave alone: free agents, loan returns and recalls, releases, contract renewals, loan purchase options, and clubs outside the tracked leagues.
4. Correct Spain's closing date and the summer label.
5. Keep the shared calendar. When the manager's window is closed, the whole market stays closed, so Dutch clubs still cannot buy on 2 February unless the manager is Dutch. This is a simplification, not a rule break.
6. Tests: day before, first, last and day after for each league, both windows, all purchase paths, a bid crossing a closing day, old saves, loan returns, several seeds. Update comparison tests only to expect this approved change, as with the position fix.

No save format change.

## Owner decisions

1. **Apply it to existing careers too?** Recommended: yes. Only future deals change; completed moves stay.
2. **MLS.** Recommended: leave it as it is until MLS publishes its dates, and say so in the code. The Monday watch already looks for them. The alternative, an assumed 26 January opening, would remove most January MLS signings.
3. **Build it on the branch,** including Spain's date and the label. Publishing is a separate approval.
