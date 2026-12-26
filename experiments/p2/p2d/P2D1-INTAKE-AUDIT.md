# P2D1 — global opening intake coverage (2026-12-26)

**Not production-ready.** P2C4's domestic result is separate: 4,026 eligible,
69 pending, 142 clubs with at least 11 players and 2 GK. Hugo López remains
separately excluded. The six materially incorrect identities were corrected
and rerated in P2C4; all approved anchors are unchanged.

## Additional player sources

Pinned production source: ebc18c611d46addc4f4d44d54f2bf2e9ac8f0aa9.
The primary seven-league catalogue isn't the sole source of real players.
Effective boundary and European/cup fallback rosters contribute 5,888 raw
entries at 194 outside-club labels. These are source records, not guaranteed
unique people or correct current registrations.

| Path | Outside clubs | Raw rows | Positive archive/report evidence | Unverified |
|---|---:|---:|---:|---:|
| Boundary | 2 | 57 | 16 | 41 |
| European fallback | 70 | 2,307 | 1,390 | 917 |
| Domestic cup fallback | 122 | 3,524 | 450 | 3,074 |
| Total | 194 | 5,888 | 1,856 | 4,032 |

The full-career archive matched 1,680 records. The already checked-in final
UEFA match reports add 166, and domestic cup reports add 10. Credit requires
a completed competitive match, a date at or before the cutoff, and exact
ESPN ID, name and participating club. These are positive senior-appearance
matches, not proof of complete eligibility/registration metadata or ratings.
No inference of pre-debut from lack of evidence. Archive source DOBs may still
contain namesake errors and must be checked (see CPU Dan Casey example).

150 of the 194 outside clubs would fall below 11 verified players or 2
verified GK if every unresolved row were stripped immediately. The French,
Italian and German continental cup data also contain clubs with no real-player
roster; the existing explicitly fictional cup-only simulation fallback is
not a real-player source and must never enter the market.

320 unique additional name/club keys at already-audited clubs occur across
alternate raw source snapshots. Exact-name equivalence isn't a complete
identity or registration check. Preserve both distinct Shakhtar Pedrinho
records using provider IDs; never merge by the name alone.

## Premier League CPU snapshot

37 additional name/club keys appear in the separate 580-row CPU snapshot.
An audited source-feed match confirms 21 have positive senior-debut evidence
after targeted club evidence and rejecting a wrong namesake. 14 remain
unverified, one is a user-confirmed pre-debut alias, and one requires
registration reconciliation. Six official reviews confirm Luca Gunter,
Wellity Lucky, Vakhtang Salia, Cathal McCarthy, Grady McDonnell and Afner Cá.
This is not a change in the previous domestic hold count.

- Daniel Armer = Dan Armer. Preserve his existing user-confirmed hold.
- Fulham's Dan Casey is the academy midfielder born 2007-08-30, not the
  1997-born player whose archive appearance the feed's wrong DOB returned.
  Discard the namesake proof. He has no verified senior appearance here.
- Diego Coppola already exists at Paris FC in the audited primary catalogue,
  but the CPU snapshot lists him at Brighton. Reconcile registration rather
  than duplicate him. Confirm real loans (notably Gunter and McCarthy).
- Do not add any extra CPU row to the candidate until club registration,
  correct identity and independent ratings are established. The summarized
  positive counts are evidence leads, not a release-ready roster.

## Integration plan and release gates

1. Reconcile alternate versions of club identities, provider IDs, loan
   ownership and registration. For the 320 alternates, prefer the canonical
   audited primary roster where applicable, retaining the alternates for
   source comparison. Investigate genuinely missing senior players separately.
2. Fill external evidence via current official league/club competition
   appearance logs and lower-league coverage, prioritizing goalkeepers and
   active senior players. Where a new source has only a name, resolve an
   independently corroborated ID/DOB before using historical career records.
   Verify roster coverage and explicitly mark genuinely unavailable data.
3. Build a single, versioned real-player admission and rating catalogue, keyed
   by verified original identity. For two true same-name records, use provider
   IDs; no name-only fallback. New-career roster projection applies the exact
   correction overlay before importing metadata, then admits only positive
   keys. Corrected rows must not inherit wrong provider IDs, role metadata or
   valuation. Explicit fictional youth/sim-only handling remains separate.
4. Wire the managed league provider (career-league.js), CPU opening snapshot
   (calendar.js/team-sheet.js), transfer search and offer/external materialization
   (transfer-market.js/transfer-offers.js), European and domestic cup fallback
   (champions-league.js/domestic-cups.js), boundary/promotion (promotion.js),
   opening/returning loans (real-loans.js), and future-season roster intake.
   Replace the old league-only U21 market filter for v2 careers, not legacy.
   A newly signed player carries original verified identity through transfers;
   current club must not be used as an admission or rating lookup key.
5. Integrate independent-v2 opening ability only on first initialization, with
   exact versioned OVR and existing skill-curve conversion. Preserve custom
   rating overrides for admitted players, saved development progression and
   legacy opening modes. Save versioned admission metadata for new careers so
   later weekly roster refreshes cannot retroactively alter an ongoing save.
6. Test all seven managed leagues, CPU/market, cups/loans/promotions,
   existing-save round trip, transfers including loan returns, alias bypass,
   new-career start, week/year advancement, and save/load. Assert 11 players
   and 2 GK on every real squad or explicit approved exception; ensure no
   held identity is admitted by any intake. Keep publication separate.

No runtime or public deployment changes during P2D1.

## Reproduce

From workspace root:
```sh
node p2-work/p2d/inventory-intakes.mjs
node p2-work/p2d/prepare-external-audit-input.mjs
python p2-work/debut-review/audit-senior-debuts.py p2-work/p2d/external-audit-input.json p2-work/evidence-cache p2-work/p2b2-cache p2-work/p2d/external-archive-debut-audit.json
node p2-work/p2d/supplement-external-goal-proofs.mjs
python p2-work/p2d/prepare-cpu-alternates.py
python p2-work/debut-review/audit-senior-debuts.py p2-work/p2d/cpu-alternate-audit-input.json p2-work/evidence-cache p2-work/p2b2-cache p2-work/p2d/cpu-alternate-debut-audit.json
node p2-work/p2d/merge-cpu-review.mjs
node p2-work/p2d/test-intake-audit.mjs
```
