"""Versioned preview-only catalogue. Runtime source does not trust raw alternate IDs."""
import json,sys,hashlib
from pathlib import Path
from collections import defaultdict
d=Path(sys.argv[1] if len(sys.argv)>1 else 'p2-work');out=Path(sys.argv[2] if len(sys.argv)>2 else 'p2-runtime')
p=d/'p2d4'
def read(f):return json.loads((p/f).read_text())
c=read('P2D4-opening-candidate.json');e={r['key']:r for r in read('P2D4-evidence.json')['rows']};g=read('senior-debut-eligibility.json')
eligible={cl+':'+n for cl,ns in g['admittedByClub'].items() for n in ns};assert len(eligible)==4072
merges=json.loads((d/'p2e1/identity-merges.json').read_text());removed={m['removedKey']:m for m in merges};retained={m['retainedKey']:m for m in merges};assert set(removed)|set(retained)<=eligible
clubs=defaultdict(list);denied=[];ids=set()
for r in c['rows']:
 if r['key'] in removed:continue
 q=e[r['key']]
 assert all(q[k]==r[k] for k in ('name','position','birth'))
 base=[r['key'],r['name'],r['position'],r['birth'],q.get('tmId'),sorted(set(q.get('aliases',[])+retained.get(r['key'],{}).get('aliases',[])))]
 if r['key'] not in eligible:
  denied.append([r['club'],*base]);continue
 tm=q.get('tmId')
 if tm:
  assert tm not in ids;ids.add(tm)
 # Price for financial gameplay remains separate from the ability estimate. Do not
 # treat a synthetic bundled price as observed, nor copy unverified ESPN IDs.
 val=q.get('bundledValue')
 source='bundled-modeled' if q.get('modeledValue') else 'bundled-opening'
 if not isinstance(val,(int,float)) or val<=0:
  val=r.get('valuationEur');source='dated-proxy' if val else None
 clubs[r['club']].append(base+[r['overall'],val,source,r['confidence'],r.get('reserveAffiliation')])
assert len(clubs)==142 and len(denied)==69 and sum(map(len,clubs.values()))==4070
assert all(len(rows)>=11 and sum(r[2]=='GK' for r in rows)>=2 for rows in clubs.values())
for x in g['previouslyExcludedKeys']:
 # exact source key plus identity, not global name denial
 if x=='rcceltafortuna:hugolopez':denied.append(['RC Celta Fortuna',x,'Hugo López','MID','2009-04-03',None,[]])
 else:raise ValueError(x)
# In primary context only: reviewed alias Daniel Armer
for r in denied:
 if r[1]=='manchesterunited:danarmer':r[6]=sorted(set(r[6]+['Daniel Armer']))
ledger=read('registration-ledger.json')['rows']
rating={r['personId']:r for r in read('registration-ratings.json')}
reviewedLoans=[]
for r in ledger:
 reviewedLoans.append({k:r[k] for k in ['personId','name','birth','position','tmId','owner','currentClub','rosterKey','kind','activeLoan','loanSeason','end','projection'] }|{'overall':rating[r['personId']]['overall'],'valueEur':rating[r['personId']]['valuationEur'],'aliases':['Shim Mheuka'] if r['name']=='Shumaira Mheuka' else []})
data={'version':'p2e1-opening-v1','cutoff':'2026-12-26','clubs':clubs,'denied':denied,'reviewedLoans':reviewedLoans,'identityMerges':merges,'candidateSha256':hashlib.sha256((p/'P2D4-opening-candidate.json').read_bytes()).hexdigest()}
(out/'p2-opening-data.js').write_text('// Generated from the frozen P2D4 offline audit. Preview-only.\nconst p2OpeningData='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
print('Generated',len(clubs),'clubs',sum(map(len,clubs.values())),'eligible',len(denied),'denied including prior exclusion; size',(out/'p2-opening-data.js').stat().st_size)

(d/'p2e1/primary-summary.json').write_text(json.dumps({'sourceRowsBefore':4141,'aliasRowsMerged':2,'sourceRows':4139,'eligibleRows':4070,'pendingRows':69,'separatePriorExclusion':1,'clubs':142,'leagueCount':7,'candidateSha256':data['candidateSha256'],'productionReady':False},indent=2)+'\n')
