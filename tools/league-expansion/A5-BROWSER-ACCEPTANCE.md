# A5 browser test of an expansion career (2026-12-31)

First test in a real browser. Headless Chromium through Playwright, served from `127.0.0.1`, real IndexedDB. The rehearsal site was a temporary copy outside the repository, built with `a5-rehearsal.cjs` `checkout(rehearsal('labeled-estimate'))`; approvals existed only there. It differed from this branch in only `league-world.js` and `p2-opening-catalogue.js`. Nothing was activated. Tested at `5c39292`; public main was `e55e5df`.

## Passed

- **New career:** Arsenal through the normal menus, loaded in 1.3s (main 1.2s, plain branch 1.1s). Three new leagues in the market filter, 1,382 players signable. Plain branch and main show no new league.
- **Signings through the real negotiation screens:** MLS (Ezekiel Alladoh), Liga Portugal (José Neto, Adrian Bajrami, Tomás Marqués), Eredivisie (Jerdy Schouten, in 2027/28). Money, squad and reload correct for the January deals.
- **MLS limits:** MLS clubs sell; MLS loans and sales to MLS clubs are refused with a reason.
- **Full season, rollover, summer and first 2027/28 match**, no page error. 81 loan returns, 81 unique.
- **Season-end freeze:** 4.5s in Chrome, against 3.3s for the same career on the plain branch. Summer steps about 1.6-2.1s of blocked page each. The 27-35s seen in Node does not occur in Chrome.
- **Old careers:** Bournemouth and Real Madrid careers made on public main and saved mid-match opened on this branch and on the rehearsal with identical save bytes, squad, ratings, budget and match minute. The Bournemouth match was then finished on this branch.
- **Expansion save:** mid-match reload identical; export and import gives an identical separate copy. Main and the plain branch refuse it safely ("needs its original opening catalogue version") and do not replace it.
- **Phone width (390px):** calendar, table, World and transfers have no sideways scroll.

## Findings

1. **Most MLS players are listed but cannot be bought in the first January.** Seller cover rules would release 89 of 517 listed MLS players (331 blocked because the squad has 18 or fewer, 97 by position cover). Liga Portugal 237 of 419, Eredivisie 267 of 446, Premier League 455 of 541. After the summer youth refill MLS rises to 290 of 623. This is the thin-roster problem; do not weaken the cover rule to hide it.
2. **17 of 30 MLS clubs start thin** (under 18 players or fewer than two goalkeepers); squads run 14-21. **LAFC has no goalkeeper**. After summer all are 20-23 with at least two.
3. **CPU clubs still buy nobody from the new leagues** in this run: 0 of 226 moves (4 went into them). One season, one club; consistent with A5-CPU-RECRUITMENT.md.
4. **Two texts disagree on one player.** The profile shows "December 2029 (estimated archive month)" while the negotiation screen says "Contract end unavailable". Follows from the display-only decision, but reads as a contradiction. Similarly MLS profiles show dollars and the negotiation shows pounds.
5. **Already on the public site:** at phone width the "Compare" button on another club's player profile is cut off at the card edge (5-64px over for the three players checked). Not caused by the expansion. Not changed.

## Not covered

External sources (live market values, crests, transfer history) were unreachable in the test environment, so their fallbacks were seen, not the live data. One managed club for the full season; no long multi-season career, no storage-full or two-tab test, no Safari/Firefox, no built Pages artifact.
