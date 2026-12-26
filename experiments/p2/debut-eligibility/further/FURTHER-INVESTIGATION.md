# P2C3 senior debut investigation — continuation checkpoint

As of the same 2026-12-26 baseline: originally 3,733 eligible, 362 pending.
245 additional competitive senior appearance verifications, 3,978 eligible,
117 pending. All 142 opening clubs have at least eleven eligible real players
and at least two verified goalkeepers. Candidate ratings remain unchanged.
Of the remaining holds, 35 have separately recorded identity conflicts or searches without positive proof; 82 still need separate career-history verification.
Do not publish: the remaining 117 include genuine pre-debut prospects,
incomplete history and identity corrections, and P2D runtime integration
has not yet occurred.

## Review strategy
- Require positive senior competition evidence, including senior pyramid reserve
  squads and senior loan fixtures. Do not count age-group/development or guest
  U21 competitions, training or friendlies.
- Explicitly log identity conflicts before admitting a namesake. Source
  correction and rerating must be addressed for the replacement player rather
  than simply borrowing their debut evidence.
- Record positive and unsuccessful reviews separately. A negative lookup
  is not itself evidence of a career-long lack of senior appearances.
- Preserve every original frozen record, stable key and all previously
  approved ratings. Existing saves and main untouched.

## Resume
See `admissions.tsv` (the incremental 245), `identity-exceptions.json`,
`reviewed-without-positive-proof.json` and `unreviewed-pending.json`.
The parent directory's `reviewed-debuts.json`,
`senior-debut-eligibility.json`, and `senior-debut-summary.json`
incorporate the updated review. The private checkpoint also contains pending
rows and full evidence/filtered candidate. Rebuild after appending additional
unique reviewed keys and rerun the gate tests before committing.
