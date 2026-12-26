import json
from pathlib import Path
p=Path('p2-work/p2d2');x=json.loads((p/'alternate-key-decisions.json').read_text())
rows=[{**r,'league':r['source']} for r in x if r['status']=='unmatched-covered-club-source-only' and r['source']!='cpu-snapshot']
assert len(rows)==240 and len(set(r['key'] for r in rows))==240
(p/'remaining-covered').mkdir(exist_ok=True)
(p/'remaining-covered/external-audit-input.json').write_text(json.dumps({'meta':{'asOf':'2026-12-26','scope':'unresolved European and cup roster additions at primary clubs; not an external roster coverage assessment'},'rows':rows},indent=2,ensure_ascii=False)+'\n')
