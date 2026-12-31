# A5.7d — inactive January review queue

This is an **offline rehearsal only**, not a new live workflow, site asset, player admission, or notification subscription. The 142-club main watcher is unchanged. Keep the candidate version inactive until the owner authorises a separate release.

## Rehearsal

The existing shared refresh runner accepts an explicit cache folder outside the repository:

```sh
LIVE_SQUAD_DATE=2027-01-10 node refresh-live-squads.mjs /tmp/complete-january-cache --expansion-rehearsal
```

The cache must contain the documented archive/typed CSVs and roster/provider fixtures for the review date. It is local state, not a repository, and must not be committed or copied to Pages. Use a distinct cache per concurrent run. A lock prevents overlapping writes to the same review cache; if a crashed process leaves the lock, check that the process is no longer running before removing it. The adapter rejects non-cache broker sessions. No live requests, even if the key is present in the environment.

The primary stage runs first and shares its in-memory confirmations, roster promises and completed request session. The expansion adapter preflights the combined profile/ledger before expansion lookups. The local outputs (atomically replaced individually) are:

| Filename | Purpose |
| --- | --- |
| `expansion-ledger.json` | Append-only candidate events from A5.7c, inactive |
| `expansion-roster-report.json` | Fresh scan counts/review plus last valid comparison snapshots per club, tagged with actual observation date and season |
| `expansion-evidence-report.json` | Typed evidence, held/unknown rows, staging results and ledger conflicts |
| `expansion-review-queue.json` | Durable held cases with stable IDs, historical distinct observations and material revision |
| `expansion-notification-preview.json` | New/material-change candidates for a *simulated* consolidated review; explicitly `scope:"expansion"`, `active:false`, `mode:"rehearsal"`, `deliver:false` |

On a prefix conflict, the runner returns exit code 2, emits only local diagnostic report/queue/preview, preserves the prior expansion ledger and roster report byte-for-byte, performs no expansion source stage and leaves primary ledger/review files untouched. It does not try to repair the contradiction by dropping either event. A malformed/wrong-profile ledger or queue also fails closed. Cache conflict reports and source evidence are not official club confirmation.

## Review contract

- Known cases are keyed by exact stable catalogue key + origin within the inactive profile. A changed/unknown destination evolves the same case; all competing routes remain visible. Unmatched listings are keyed by ESPN ID + observed club, not fuzzy names. They remain distinct until an independent identity review. Historical observations are not a claim that a listing is still current.
- A material revision advances only for new substantive facts, a new issue, or reopening a previously ledger-recorded case. Input order, duplicate reports, API receipt rotation, waiting for quota and repeated unchanged evidence are not new cases. Historical uncertainty is retained. An outage without an observed move does not produce one alert per player; use scan-health fields. Previous successful same-season snapshots are retained for later comparison, never fed back as fresh corroboration or permission to query a provider.
- Absence from a later report never clears a held case. A known case may be marked `ledger-recorded-inactive` only when a successful combined projection contains one compatible current European permanent/free event and no current conflicting observation. Conflicting routes/types/fees, unresolved identities and projection blockers remain held. This status is **not** an owner approval, public release, verified contract or new recruitment permission.
- Each preview has `notificationId = case ID + "@" + material revision`, player/key or unmatched ESPN listing, origin/possible destinations, evidence and reported source dates/types/fees, reasons, independent verification prompts and HTTPS sources. Source-reported moves/amounts are explicitly references, not verified transactions. The ESPN links show current roster evidence; transfer-provider links identify the evidence source and may require authorised access (they do not establish an independently verified club announcement). Ask the owner for appropriate official corroboration; do not invent links or contract terms.
- Review state is written last. Replaying after an interrupted write may repeat a preview ID, so a watcher must deduplicate by ID/revision/history, not message text. The durable queue is the fallback if a preview is missing; it is not an approval ledger. Only a successfully validated projection is used to mark compatible observations ledger-recorded-inactive.

## Future notification integration (requires owner approval)

The existing **January Transfer Review** task inspects completed default-main runs of `.github/workflows/refresh-live-squads.yml` since its last check, reads `LIVE_SQUAD_REVIEW` and falls back to the primary `live-squad-review` artifact. Leave all of that unchanged. No automation settings, new cron, Actions YAML, branch schedule, API quota allocation or live expansion notification has been changed in A5.7d.

After a specific real monitoring/release decision, add expansion routing to that **same** serialized workflow and explicitly update the existing watcher, not a second authenticated workflow:

1. Maintain the version-scoped queue across approved runs and give the expansion stream its own reserved `EXPANSION_SQUAD_REVIEW` prefix and separate review artifact. The prefix is **not emitted** by current code. Do not send expansion data as `LIVE_SQUAD_REVIEW`.
2. Accept only completed real approved main runs and an explicitly authorised profile/monitoring mode, never cache, synthetic, branch/manual test, failed/uninstalled workflow or `deliver:false` preview. A separate activation review must define the durable production-state storage and actual delivery gates; do not simply flip any rehearsal's boolean. If an authorised scan blocks on conflicting ledgers, surface the diagnosed blocker from safe review output without bypassing projection. Do not infer completion.
3. Inspect all runs since the previous check; compare held case IDs/revisions and the confirmed/reviewed primary ledger, grouping duplicates and new actionable items into one concise message. Dedup overlapping primary/expansion observations only where stable player, route and date are compatible; never erase expansion-specific rights/registration concerns. Use queue state as fallback for missed or repeated previews. Repeated health outages should be one blocker, not a player alert flood.
4. Keep reviewer alerts independent of admission. The owner independently verifies uncertain identity, type, date, registration, rights/loan/MLS mechanism and fee. No automatic approval, write or publication on their behalf.

A5.7e still needs the full combined regression/dry-run acceptance. Actual Pages build exclusion, published staged-path denial, and live authenticated source/notification activation are separate release gates.

## A5.8 MLS season guard (inactive)

January 1–February 8 rehearsal defaults to ESPN 2027 Sprint Season. MLS envelopes, including cache hits, must match verified year, competition type and name; historical 2026 data is comparison only, never typed January evidence. Missing-only MLS listings prompt a rights review but no transfer-source quota request. All MLS transactions remain held. The separate 30-club inactive offseason decision audit is review material only; it is not a runtime/queue admission source. See A5-MLS-TRANSITION.md. No scheduled monitoring or notifications have been enabled.
