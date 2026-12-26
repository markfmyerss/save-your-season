import json
from pathlib import Path
p=Path(__file__).resolve().parent
audit=json.loads((p.parent/'debut-audit.json').read_text())
expected={r['key']:r for r in audit['pending']}
seen=set(); out=[]
for source in [p/'baseline-reviewed-debuts.tsv',p/'admissions.tsv']:
 for line in source.read_text().splitlines():
  if not line.strip():continue
  k,url,proof=line.split('\t')
  if k not in expected or k in seen: raise ValueError(k)
  seen.add(k); row=expected[k];out.append(dict(key=k,name=row['name'],club=row['club'],status='verified-debut',source=url,evidence=proof,verifiedAsOf=audit['meta']['asOf']))
(p.parent/'reviewed-debuts.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(len(out),'supplemental proofs; new',len((p/'admissions.tsv').read_text().splitlines()))
