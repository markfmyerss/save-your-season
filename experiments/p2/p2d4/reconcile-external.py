"""Offline reproducible source-row proof overlay; never intake directly."""
import csv,json
from collections import defaultdict
from pathlib import Path
import sys
d=Path(sys.argv[1] if len(sys.argv)>1 else 'p2-work');out=d/'p2d4';base=d/'p2d3'
def read(p):return json.loads(p.read_text())
def write(p,j):p.write_text(json.dumps(j,ensure_ascii=False,indent=2)+'\n')
r=read(d/'p2d/external-audit-input.json')['rows']
p=read(base/'external-positive-proofs.json')
overlay=read(d/'p2d2/external-corrected-source-overlay.json')['rows']+read(base/'external-boundary-review.json')
def count(rows,proofs,overlays):
    positive={x['key'] for x in proofs};o={x['key']:x for x in overlays};c=defaultdict(lambda:{'raw':0,'positive':0,'keepers':0})
    for x in rows:
        a=c[x['club']];a['raw']+=1
        if x['key'] in positive:
            a['positive']+=1;a['keepers']+=int(o.get(x['key'],x)['position']=='GK')
    return dict(c)
before=count(r,p,overlay)
assert before==read(base/'external-coverage-by-club.json')
by={(x['club'],x['name']):x for x in r};positives={x['key'] for x in p};review=[]
assert len(p)==len(positives)==1872
for x in csv.DictReader((out/'external-review.tsv').open(),delimiter='\t'):
    old=by[(x['club'],x['rawName'])];key=old['key']
    assert key not in positives,(key,'duplicate positive')
    assert old['birth']==x['birth'],(key,old['birth'],x['birth'])
    x.update(key=key,oldBirth=old['birth'],oldPosition=old['position'],oldEspnId=old['espnId'],espnId=None,asOf='2026-12-26',status='positive-senior-proof',allowRuntimeIntake=False)
    x['sourceUrls']=x.pop('source').split('|');assert all(u.startswith('https://') for u in x['sourceUrls'])
    positives.add(key);review.append(x)
    p.append({'key':key,'source':'individually reviewed competitive senior evidence','observedAsOf':x['asOf'],'identity':{'name':x['name'],'birth':x['birth'],'position':x['position']},'sourceUrls':x['sourceUrls'],'evidence':x['evidence'],'note':x['note']})
after=count(r,p,overlay+review);eu={x['club'] for x in r if x['source']=='european-fallback'}
def deficient(c):return c['positive']<11 or c['keepers']<2
summary={'asOf':'2026-12-26','sourceRows':len(r),'priorPositive':1872,'addedPositive':len(review),'addedGK':sum(x['position']=='GK' for x in review),'positiveEvidence':len(positives),'unverified':len(r)-len(positives),'clubs':len(after),'clubsBelow11Or2GKBefore':sum(map(deficient,before.values())),'clubsBelow11Or2GK':sum(map(deficient,after.values())),'europeanClubLabels':len(eu),'europeanBelowBefore':sum(deficient(before[c]) for c in eu),'europeanBelowAfter':sum(deficient(after[c]) for c in eu),'europeanDeficientAfter':{c:after[c] for c in sorted(eu) if deficient(after[c])},'repairedClubs':{c:{'before':before[c],'after':after[c]} for c in after if deficient(before[c]) and not deficient(after[c])},'productionReady':False,'limitations':'Threshold measures senior eligibility proofs, not first-team availability, identity completion, current full registration, balance, or OVR readiness; reserves and loans need separate routing. No direct runtime intake.'}
assert len(r)==5888 and len(after)==194 and len(eu)==70
write(out/'external-review.json',review);write(out/'external-positive-proofs.json',p);write(out/'external-coverage-by-club.json',after);write(out/'external-proof-summary.json',summary)
print({k:v for k,v in summary.items() if k not in ('repairedClubs','limitations')})
