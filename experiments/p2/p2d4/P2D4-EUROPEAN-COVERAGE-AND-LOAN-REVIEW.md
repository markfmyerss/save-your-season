# P2D4 — European fallback evidence, ownership, and low-confidence ratings

Completed 2026-12-27 with the frozen 2026-12-26 audit cutoff; offline only.
Continuation of P2D3. No publication or runtime changes. Production source
remains pinned at ebc18c611d46addc4f4d44d54f2bf2e9ac8f0aa9.

## European fallback evidence

57 additional uniquely identified raw rows now have positive senior proof
(50 goalkeepers and 7 outfield players, including the Celtic alias).
All 31 remaining deficient European fallback club labels now clear the
initial 11 verified players / 2 GK **proof** threshold, bringing European
coverage to 70/70. Examples: Bodø/Glimt 18/0 GK -> 20/2 GK, Sturm Graz
18/0 -> 21/3, KuPS 7/0 -> 12/2, Inter Escaldes 7/0 -> 11/2. Raw
denominator remains 5,888 rows / 194 club labels; 1,929 positive, 3,959
unverified. Deficient club count 148 -> 117, all remaining non-European
fallback labels (both Spanish promotion boundary clubs passed P2D3).

This is NOT a count of playable squads or permission to auto-import.
Earlier proof does not necessarily establish current registration or
healthy balance. Senior reserve pyramid appearances count for eligibility
but do not prove current first-team availability. Three new keeper records
specifically flag reserve affiliation; Kalmurza has a conflicting June
14/15 DOB on UEFA vs domestic sources; original June 15 retained with
explicit dispute, no runtime admission. Saku Savolainen position corrected
from FWD to DEF on league evidence. All reviewed raw provider IDs remain
untrusted and preserved as historical source IDs only. No negative inference
from incomplete archive coverage.

## Six registrations

- Bradley Burrowes: Aston Villa-owned, active Wigan loan; reuse existing
  verified Wigan raw row. Villa and Opta describe attacker; maintain FWD.
- Shumaira Mheuka: Chelsea-owned, active Celtic loan; match the existing
  Shim Mheuka raw alias by exact DOB (not a second player). Recovered senior
  proof from Chelsea and current appearances; Celtic II affiliation noted.
- Luca Gunter: official October 22 recall by Tottenham supersedes summer
  Boreham Wood agreement. Add to primary offline candidate, 66 tentative
  OVR with wide uncertainty, based on neutral context and verified National
  League minutes/appearances, not Premier League club prestige. Exact
  prior price unavailable. Keep academy affiliation; senior first-team
  minutes for Spurs not asserted.
- Cathal McCarthy: Hull-owned, active Kilmarnock loan; registry only
  because borrower outside modelled club catalogue.
- Arnau Solà: Arouca-owned, active Atlético Madrileño loan; Spanish
  federation verifies current competitive senior second-team appearances.
  Not Atlético-owned; no automatic first-team selection or invented squad.
  Record reports June 30 2027 loan expiry and option to buy; club confirms
  season-long loan, exact start day not known. Do not assume option exercised.
- Omar Richards: permanent transfer to Aris, so no Nottingham Forest
  ownership. External registry only; do not invent an Aris team.

The registry is an offline prototype. One stable person identity, owner,
current registration, borrower-only availability, no market/parent
selection during active loan, no invented teams. Exact loan expiry remains
null when only season-long is known. Prior prices are from the fixed
Transfermarkt archive, not multiple independent votes. No automatic
runtime intake. Existing startingLoanRegistry and transfer paths need
actual integration and return/recall/expiry/legacy regression tests.

4,141 primary candidates (4,072 positive senior proof, 69 on hold; Hugo
López previously separately excluded, exact Celta key only). Seven playable
leagues and 142 clubs maintained. 223 unresolved alternate keys remain;
six registration-review cases tracked separately and are not part of
that unresolved count. Saka 89, Valverde 89, Anderson 87 unchanged.

## Five P2D3 unpriced additions

Competitive minutes confirmed for all five; no new individual primary
dated market quotes passed policy. Use participation-only estimate,
not a definitive scouting grade or an automatic academy boost.
Ife Ibrahim 63 -> 63; Iliès Belmokhtar 63 -> 65; Safouane Benzahra 63 -> 64;
Matteo Papaccioli 63 -> 63; Leonardo Bovio 63 -> 64. All remain low confidence.
Benzahra's secondary September quote and Bovio's other-provider current
estimate explicitly not treated as comparable verified dated quotes.
Minimum minutes recorded conservatively; note Ibrahim's 6 current mins
not 8 career mins; Papaccioli uses Opta's 35 rather than FBref's 37.
Bovio's Serie C senior reserve game plus first-team Serie A cameo qualify
but do not establish first-team role. Provisional ratings for registration
ledger are separate from primary candidate (except Gunter).

## Replay and release gates

From checkpoint root:
1. python p2-work/p2d4/reconcile-external.py
2. python p2-work/p2d4/reconcile-registration.py
3. node p2-work/p2d4/build-candidates.mjs
4. node p2-work/p2d3/test-p2d3.mjs
5. node p2-work/p2d4/test-p2d4.mjs

Both regression suites passed. All primary rows other than the five
evidence revisions and one appended recall record exactly unchanged;
legacy mode returns the original roster object; primary seven-league
projection still clears all club minimums, not actual runtime tests.
No raw alternate intake, no duplicate owner/borrower rows. Before release:
verify domestic-only fallback clubs needed for cup routes, verify depth
and current registration of external clubs especially reserve GKs,
finish independent external ratings, resolve remaining alternate keys
by risk, align actual intake and loan runtime routes, validate matchweek
debut audit and simulate new/legacy careers. No main branch modification.
