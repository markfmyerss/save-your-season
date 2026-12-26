# P2C3 senior debut investigation — continuation checkpoint

As of the same 2026-12-26 baseline: originally 3,733 eligible, 362 pending.
147 additional competitive senior appearance verifications, 3,880 eligible,
215 pending. All 142 opening clubs have at least eleven eligible real players
and at least two verified goalkeepers. Candidate ratings remain unchanged.
Do not publish: the remaining 215 include genuine pre-debut prospects,
incomplete history and identity corrections, and P2D runtime integration
has not yet occurred.

## Review strategy
- Older unresolved records and thin GK coverage first. Require positive
  domestic senior or continental competitions, including senior pyramid B/C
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
See `admissions.tsv` (the incremental 147), `identity-exceptions.json` and
`reviewed-without-positive-proof.json`. The parent directory's
`reviewed-debuts.json`, `senior-debut-eligibility.json`, and
`senior-debut-summary.json` incorporate the updated review. The private
checkpoint also contains the pending rows and full evidence/filtered
candidate. Rebuild after appending additional unique reviewed keys and
re-run the gate tests before committing.
