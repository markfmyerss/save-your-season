import csv,json
from collections import defaultdict
from pathlib import Path
d=Path('p2-work');out=d/'p2d3';base=d/'p2d2'
def read(p):return json.loads(p.read_text())
def write(p,j):p.write_text(json.dumps(j,ensure_ascii=False,indent=2)+'\n')
r=read(d/'p2d/external-audit-input.json')['rows'];p=read(base/'external-corrected-positive-proofs.json');overlay=read(base/'external-corrected-source-overlay.json')['rows']
coverage=defaultdict(lambda:{'raw':0,'positive':0,'keepers':0})
def count(rows,proofs,overlays):
 positive={x['key'] for x in proofs};o={x['key']:x for x in overlays};c=defaultdict(lambda:{'raw':0,'positive':0,'keepers':0})
 for x in rows:
  a=c[x['club']];a['raw']+=1
  if x['key'] in positive:a['positive']+=1;a['keepers']+=int(o.get(x['key'],x)['position']=='GK')
 return dict(c)
before=count(r,p,overlay)
by={(x['club'],x['name']):x for x in r};positives={x['key'] for x in p};review=[]
for x in csv.DictReader((out/'boundary-review.tsv').open(),delimiter='\t'):
 old=by[(x['club'],x['rawName'])];key=old['key'];assert key not in positives and old['birth'] in [None,x['birth']]
 x.update(key=key,oldBirth=old['birth'],oldPosition=old['position'],oldEspnId=old['espnId'],espnId=None,asOf='2026-12-26',status='positive-senior-proof',allowRuntimeIntake=False)
 positives.add(key);review.append(x);p.append({'key':key,'source':'individually reviewed current club / competitive senior evidence','observedAsOf':x['asOf'],'identity':{'name':x['name'],'birth':x['birth'],'position':x['position']},'sourceUrls':[x['source']],'evidence':x['evidence']})
after=count(r,p,overlay+review);assert len(review)==15
summary={'asOf':'2026-12-26','sourceRows':len(r),'priorPositive':1857,'addedPositive':len(review),'positiveEvidence':len(positives),'unverified':len(r)-len(positives),'clubsBelow11Or2GKBefore':sum(x['positive']<11 or x['keepers']<2 for x in before.values()),'clubsBelow11Or2GK':sum(x['positive']<11 or x['keepers']<2 for x in after.values()),'boundary':{c:{'before':before[c],'after':after[c]} for c in ('Real Zaragoza','FC Cartagena')},'productionReady':False,'limitations':'Counts are senior proof only; prior positive rows not yet all checked for current registration, duplicates, or ratings. No direct runtime intake.'}
write(out/'external-boundary-review.json',review);write(out/'external-positive-proofs.json',p);write(out/'external-proof-summary.json',summary);write(out/'external-coverage-by-club.json',after)
# Never revise earlier source snapshots; overlay only new disposition keys.
prior=read(base/'alternate-key-decisions.json')
reviews={x['key']:x for x in read(out/'registration-review.json')['rows']}
assert len(reviews)==32 and all(any(x['key']==k for x in prior) for k in reviews)
rows=[]
for x in prior:
 y=reviews.get(x['key'])
 if y:
  # Lens senior proof revoked. Do not reintroduce source's wrong birth, position or provider ID.
  x={**x,'p2d3Review':y,'status':{'add':'reviewed-canonical-addition','stale':'confirmed-stale-registration','loan-review':'confirmed-loan-awaiting-runtime','identity-and-debut-hold':'corrected-identity-unverified-senior'}[y['status']],'allowAlternateIntake':False}
 rows.append(x)
write(out/'alternate-key-decisions.json',rows)
counts=defaultdict(int)
for x in rows:counts[x['status']]+=1
write(out/'alternate-summary.json',{'priorUnmatchedKeys':254,'reviewedKeys':32,'newCanonicalAdds':29,'confirmedStale':1,'loanReview':1,'correctedUnverifiedSenior':1,'remainingUnresolved':counts['unmatched-covered-club-source-only']+counts['corrected-identity-unverified-senior'],'byStatus':dict(counts),'productionReady':False})
print(summary)
print(dict(counts))
