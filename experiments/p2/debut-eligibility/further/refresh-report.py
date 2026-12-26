from pathlib import Path
import json
from collections import Counter
base=Path(__file__).resolve().parent.parent
f=base/'further'
summary=json.loads((base/'senior-debut-summary.json').read_text())
pending={r['key']:r for r in json.loads((base/'pending-senior-debut-review.json').read_text())}
seen=set()
for filename,fields in [('identity-exceptions',['key','source','finding','status']),('reviewed-without-positive-proof',['key','source','finding'])]:
 p=f/(filename+'.tsv'); out=[]
 for line in p.read_text().splitlines():
  if not line.strip(): continue
  r=dict(zip(fields,line.split('\t')))
  assert len(r)==len(fields)
  r['eligible']=r['key'] not in pending
  out.append(r)
  if r['key'] in pending:seen.add(r['key'])
 p.with_suffix('.json').write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n')
unreviewed=[r for k,r in pending.items() if k not in seen]
(f/'unreviewed-pending.json').write_text(json.dumps(unreviewed,indent=2,ensure_ascii=False)+'\n')
new=len((f/'admissions.tsv').read_text().splitlines())
(f/'FURTHER-INVESTIGATION.md').write_text(f"""# P2C3 senior debut investigation — continuation checkpoint

As of the same 2026-12-26 baseline: originally 3,733 eligible, 362 pending.
{new} additional competitive senior appearance verifications, {summary['eligibleRows']:,} eligible,
{summary['pendingRows']} pending. All 142 opening clubs have at least eleven eligible real players
and at least two verified goalkeepers. Candidate ratings remain unchanged.
Of the remaining holds, {len(seen)} have separately recorded identity conflicts or searches without positive proof; {len(unreviewed)} still need separate career-history verification.
Do not publish: the remaining {summary['pendingRows']} include genuine pre-debut prospects,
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
See `admissions.tsv` (the incremental {new}), `identity-exceptions.json`,
`reviewed-without-positive-proof.json` and `unreviewed-pending.json`.
The parent directory's `reviewed-debuts.json`,
`senior-debut-eligibility.json`, and `senior-debut-summary.json`
incorporate the updated review. The private checkpoint also contains pending
rows and full evidence/filtered candidate. Rebuild after appending additional
unique reviewed keys and rerun the gate tests before committing.
""")
print('Separate investigation still required:',len(unreviewed),Counter(r['league'] for r in unreviewed))
