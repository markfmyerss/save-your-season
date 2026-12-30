# League expansion — Phase A1

Staged against published main commit `71592fd2c088020bc5a6faa6de0b52f52744a2a8` on 2026-12-30. The new league identities are registration metadata only, not validated club membership or a release of the expanded transfer pool.

## Integration contract

The authoritative identities are in `league-world.js` (`leagueRegistry` and `leagueDefinition`). Integration level and audited data readiness are independent of the selection key.

| Level | Required capabilities | Entry gate |
| --- | --- | --- |
| `market` | Audited recruitment and club identities; no scheduled domestic fixtures | `marketReady` and explicit membership in the active opening-catalogue profile |
| `background` | Market plus schedule, score-only matches, tables, season archives | Audited data, compatible fixture provider and format; no team selection |
| `playable` | Background plus managed match engine, career selection and rules | Audited data, playable competition adapter and unique selection key |

The registry now includes three prospective market cohorts:

| ID | Display | Association / confederation | Expected clubs | Currency | Candidate ESPN code |
| --- | --- | --- | ---: | --- | --- |
| `liga-portugal` | Liga Portugal | POR / UEFA | 18 | EUR | por.1 |
| `eredivisie` | Eredivisie | NED / UEFA | 18 | EUR | ned.1 |
| `mls` | MLS | USA/CAN / CONCACAF | 30 | USD | usa.1 |

The codes and expected counts for the new leagues are configuration targets, not proof of complete source coverage. They are pending A2 validation. MLS uses a separate transition-format marker, no single league-wide local time zone and no double-round-robin fixture count. The current pair-index ledger rejects attempts to activate a non-supported fixture format.

All three remain `marketReady:false`. Seven leagues (142 clubs and 2,766 league fixtures per season) remain active; only the five original modeled UEFA associations enter qualification/EPS. No new clubs appear in career, World, transfer, outgoing or club-squad selection merely by registering a league. Existing external opponent coverage and individually recruitable players are unchanged.

## Catalogue and save isolation

`p2CatalogueProfiles` in `p2-opening-catalogue.js` resolves each previously published opening version to its original data, review flags and live-squad applicability. The default is still `p2e6-opening-v3-positional`; legacy and explicit P2E1 behavior are unchanged. Unknown versions fail closed. Existing careers keep their original marker and saved effective live-squad event prefix.

To release an expanded market:
1. Keep existing catalogue files and their profile membership intact.
2. Compile a new verified data asset with reconciled primary, external, denied, reserve and loan identities; preserve the stable keys. New external assets must explicitly distinguish recruitable rows from match-only records.
3. Add a **new** profile with its reviewed data references and exact `additionalMarketClubs` membership (canonical names by league ID). Do not mutate prior asset contents to make them look current.
4. Set the relevant market readiness gates only once the cohorts pass the audit; ensure that the profile's complete league club lists match the registered counts, unique club identities, and reviewed external roster records.
5. Verify transfer and wage behavior, real-loan identity, dated live-event replay and save compatibility (A4/A5/A6) before switching `p2DefaultOpeningVersion`.

`createMarketOpeningCatalog` checks readiness, cohort size, canonical duplicates and collisions with existing primary membership. The selected catalogue—not a global league lookup—drives labels in market filters, outgoing selection and other-club browsing. It does not create or certify a roster or grant recruitment eligibility; existing reviewed-player gates continue to control those decisions.

## Deliberately deferred

- A2: acquisition, sources/coverage, club canonical aliases, branding, senior squads, precise player IDs, positions, contracts and loans; reconcile the Portuguese/Dutch UEFA opponent records rather than duplicate them. MLS season-year registration must reflect the correct source season.
- A3: ratings, potential and cross-league calibration.
- A4: CPU recruitment, financial profiles, league-specific contract/loan behavior and transfers involving the new cohorts. Verify every participating club is in the intended CPU roster/contract/development loops.
- A5: activate and verify new roster sources, transfer classification and live-event prefix compatibility with the new version. The existing worker uses registered codes for the original seven only; no new fetches or schedules were enabled here.
- A6: release tests and approval.
- B/C: version the actual simulated world membership per career before promoting any cohort to background/playable. Existing v7/v5-world data are still seven-division archives. Add providers, cups, access-list/EPS coverage and relevant rules; implement MLS schedule, playoffs, calendar, currency and roster-budget adapter before enabling MLS simulation.

## Verification

Run from repository root:
- `node verify-league-expansion-a1.cjs` (optionally `--baseline /path/to/published-checkout` for exact live-start equivalence)
- `node verify-live-sync.mjs`
- `node verify-live-squads.cjs`
- `node verify-eps.mjs`
- `node tools/phase2/verify-forward-review.cjs`
- `node tools/phase2/verify-positional-review.cjs`
- `node verify-phase34.cjs`
- `node verify-phase34-season.cjs`
- `node verify-phase3-acceptance.cjs`
- `node verify-phase4-acceptance.cjs`

A1 tests exercise actual classic scripts with stubbed DOM/storage and fixed clock, including a saved opening created by the published baseline when supplied. Browser-based and new-league live-feed tests belong to the later acceptance stages. No release or deployment is authorized by this document.
