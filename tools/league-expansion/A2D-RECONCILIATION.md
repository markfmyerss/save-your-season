# A2D — global player identity, registration, ownership and loan reconciliation

Snapshot: 2026-12-30. Staged only, cumulative A1 through A2D. None of the three leagues is activated for transfer or career play.

## Results

| Measure | Count |
|---|---:|
| Source observations (A2A–A2C) | 2,547 |
| Identity groups (not a claim that every group is verified) | 2,543 |
| Existing catalogue keys retained | 248 (244 external, 4 primary) |
| Duplicate groups | 4 |
| Previously eligible for rating review | 1,441 |
| Recovered rating candidates | 19 |
| Previously eligible, reheld | 3 |
| Current rating-review candidates | 1,457 |
| Portugal / Netherlands / MLS | 448 / 484 / 525 |
| Groups still held | 1,086 |
| Reported loan relationships | 74 (8 documentary confirmations) |
| MLS annual register | 887 parsed rows; 1 malformed date retained, not inferred |
| Contract report rows | 559 |
| People matched to contract evidence | 307 |
| Month-only contract proxies | 266 |
| New unmatched latest-tracker intake | 4 |

## Decisions

- Canonical identity grouping uses the existing catalogue key where verified; no name-only merge or invented DOB. Keep conflicting observations, reason flags and source hashes for audit. Distinguish the current registration from the contract/rights club. Never assume ownership from a squad page.
- December MLS trades moved Matthew Corcoran to Charlotte and Alex Harris and Malachi Jones to Nashville: one canonical person each. Hold Jack Elliott, Rafael Santos and Elías Báez after announced moves until destination registration evidence meets the gate. Four unmatched new tracker records (Yilmar Velásquez, Brice Ambina, Zach Bohane, Andrew Samuels) remain A5 intake, not phantom players.
- Correct the false Gil Vicente associations for same-name Bamba and Kaba: the prior ESPN rows describe different people at Lorient and Lecce; the real Gil Vicente players stay held pending senior evidence.
- Confirmed loans: Emmanuel Latte Lath, Hugo Picard, Marc-André ter Stegen, Saidi, Matt Turner, Santiago Moreno, Joshua Wynder, Taylor Booth. Preserve existing primary keys for Latte Lath/Picard; no duplicate sale pool. Documented loans are not ordinary sale candidates. Arnau Solà remains a registry-only existing loan.
- Jong PSV (ESPN 9983), Jong Utrecht (18278) and Sporting Braga II (132615) reserve affiliations are reconciled separately from first-team evidence; a reserve affiliation alone never qualifies an athlete for rating.
- Salary Sport's expiry-month report is not a verified contract day or a proof of ownership. Retain the three-way exact name/club/age match and source date, not a fabricated day. Official announced terms are independent; Julian Brandt's exact June 30, 2029 contract end and Matt Turner's exact Dec 31, 2027 loan end are distinct fields. Direct Capology returned 403; Transfermarkt current league tables returned empty 202 responses. Neither supplies new claims; PSV reserve and Braga news web responses also failed, so independently verified ESPN affiliations and official first-team evidence were used.
- MLS annual register dated Nov 25 and latest 30 tracker articles are complementary but not exhaustive. Preserve unparsed transaction date (Javain Brown) rather than impute it.
- 13 clubs below the goalkeeper gate (Moreirense, Columbus Crew, D.C. United, LA Galaxy, LAFC, Minnesota United FC, Nashville SC, New England Revolution, Portland Timbers, Real Salt Lake, Red Bull New York, Seattle Sounders FC, Sporting Kansas City). Ajax and PSV recovered; do not create goalkeeper cover.

## Reproduce and verify

From repository root, with the raw files from the checkpoint's `sources/reconciliation/` directory:

```sh
python tools/league-expansion/reconcile-a2d.py INPUT_DIR data/league-expansion/identity-reconciliation-a2d.json
node tools/league-expansion/verify-a2d.cjs
```

Builder replays with PYTHONHASHSEED=1 and 2 independently byte-identical. Input source hashes and existing catalogue hashes are embedded in the ledger. A2A/A2B/A2C, A1 baseline parity (all seven career starts and existing v7 save roundtrip), and live squad sync regressions pass. The legacy isolated transfer-replacement harness fails at the missing p2PrimaryRoster binding on both the exact published baseline and the staged tree; it cannot certify that path and should be updated before final end-to-end transfer tests. This is not a new A2D regression.

## Handoff and release gate

A3 must consume the A2D ledger's canonical personKey/current rating-eligible observation, not concatenate the earlier independent A2 cohorts. Retain existing rating overrides and existing keys. Rating eligibility is not market eligibility. 1,086 groups are still held from rating; further documented owner, loan, and contract validation is required before release. A4 resolves financial/transfer rules and market eligibility including uncertain ownership; A5 handles incremental live-sync verification and latest tracker intake. Keep all new market entries and league simulation disabled until approved activation and A6 testing.
