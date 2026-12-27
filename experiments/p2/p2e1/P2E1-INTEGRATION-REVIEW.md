# P2E1 — audited primary opening catalogue runtime integration

**Status: experimental, not release-ready.** Production pin: ebc18c611d46addc4f4d44d54f2bf2e9ac8f0aa9. Prior P2 research preview pin: 6dad2498a5e9a7d24fb29c4b338d2c5d5e6cda0e. This runtime is opt-in for a **new** career via `career.html?club=Manchester%20United&save=<new-uuid>&opening=p2e1`. Existing saves cannot opt in with a URL, and P2E1 saves retain their catalogue marker on reload. Do not publish/merge into production yet.

## Results

- Seven playable leagues (including the Championship and Segunda), 142 clubs, 4,139 unique candidate identities. 4,070 eligible players, 69 held, plus one distinct previously excluded record (Hugo López). Two same-person aliases collapsed at Sunderland; see identity-merges.json for evidence and one unresolved DOB discrepancy. Neither player was removed from eligibility.
- Authoritative audited roster and initial overall for managed teams, CPU squads, and transfer-market entries. Scout loading does not reintroduce unreviewed alternate archives. Exact ratings: Saka 89, Valverde 89, Anderson 87, Gunter 66.
- All 142 CPU lineups have eleven players and a natural GK; minimum roster 22, minimum natural GKs 2. Initial market has 4,070 unique listing IDs and exact audited initial overalls.
- Three known external-borrower loans whose parent is a modeled team have reviewed registry entries and become transferable after the in-game season-end return. Burrowes 65, Mheuka 62, McCarthy 69. June 30 expiry is an estimated game season-end convention, not an independently verified contract date; in-game return July 1, 2027. Arnau Solà remains external ledger-only, Omar Richards is not treated as an active loan, Luca Gunter's recall is reflected. 
- Preserve primary identity/provenance across transfers and do not let raw source records override the reviewed DOB or rating. 
- P2E1 excludes unreviewed external recruitment, including raw club listings and direct offers. This is a **temporary narrower market for experimental careers**, not a decision to reduce the final game's coverage; ordinary careers are unaffected.

## Tests and limits

- `node p2-work/p2e1/test-runtime.cjs` loads actual runtime scripts in their HTML order in a Node VM with DOM stubs, performs actual roster construction, ratings, CPU lineup construction, scout loading, direct transfer eligibility, isolated three-reviewed-loan settlement and real save serialization/parser/restore logic with a mocked storage commit. See test-results.txt.
- A non-opt-in new-career roster/market/full league roster snapshot was compared byte-for-byte (serialized JSON) against the pinned original source. Existing legacy save marker stays absent even with the opt-in query. 
- This is NOT a full live-browser, IndexedDB, user-interface, full-season simulation, full transfer/contract lifecycle, or rollover stress test. Chromium launch in this environment was unavailable. 
- Primary holds remain in the raw audit files, not active primary rosters/market. Existing external match-only fallback roster material is not fully verified (known primary/held/loan duplicates are filtered); unverified real pre-debut players may still be in those fallback sources. Do NOT count those rosters as release-qualified. Full external certification and debut/registration coverage remain required before publishing.
- Previous external evidence: 1,929 of 5,888 external candidate rows have positive proof, 70/70 UEFA labels meet the basic 11-player/2-GK evidence floor, and 117 domestic-only labels are deficient. Evidence floor alone is not a full reviewed team, registration, or rating approval.
- Next: authoritative external match/transfer pool (positive senior-debut plus current registration and rating, no invented players), validate real loans and omissions, debut-audit workflow and per-matchweek regression, exercise browser save storage, full match and season transitions. Preserve legacy careers and user-approved ratings. 
