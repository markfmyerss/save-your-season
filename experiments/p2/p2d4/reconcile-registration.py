"""Make one person/owner/current registration ledger, and update alternate dispositions."""
import csv,json,sys
from pathlib import Path
from collections import Counter
d=Path(sys.argv[1] if len(sys.argv)>1 else 'p2-work');o=d/'p2d4';b=d/'p2d3'
def read(p):return json.loads(p.read_text())
def write(p,j):p.write_text(json.dumps(j,ensure_ascii=False,indent=2)+'\n')
raw={x['key']:x for x in read(d/'p2d/external-audit-input.json')['rows']}
primary={x['key']:x for x in read(b/'P2D3-opening-candidate.json')['rows']}
positive={x['key'] for x in read(o/'external-positive-proofs.json')}
alternate=read(b/'alternate-key-decisions.json')
by={x['key']:x for x in alternate};ledger=[]
for x in csv.DictReader((o/'registration-review.tsv').open(),delimiter='\t'):
    assert x['alternateKey'] in by and x['activeLoan'] in ('true','false')
    x={k:(v if v else None) for k,v in x.items()}
    x['activeLoan']=x['activeLoan']=='true';x['sources']=x['sources'].split('|')
    id=x['tmId'];x['personId']='tm:'+id if id else 'verified:'+x['name'].lower().replace(' ','')+':'+x['birth']
    x['seniorEligible']=True;x['allowRuntimeIntake']=False
    for k in ('usageApps','usageStarts','usageMin','quotedEur'):x[k]=int(x[k]) if x[k] else None
    if x['rosterKey'] in raw:
        r=raw[x['rosterKey']];assert r['club']==x['currentClub'] and r['birth']==x['birth'] and x['rosterKey'] in positive
        x['projection']='borrower-external-existing';x['sourceEspnId']=r['espnId']
    elif x['kind']=='recalled':
        assert x['rosterKey'] not in primary and x['currentClub']==x['owner'];x['projection']='primary-candidate-addition'
    else:
        assert x['rosterKey'] is None;x['projection']='registry-only-unmodelled-club'
    # A borrower can have one selection entry, never an owner-side duplicate.
    x['parentSelectionAvailable']=not x['activeLoan'] and x['projection']=='primary-candidate-addition'
    x['borrowerSelectionCandidate']=x['activeLoan'] and x['projection']=='borrower-external-existing'
    x['marketCandidate']=x['parentSelectionAvailable'] # offline candidate only, active loans & unmodelled clubs blocked
    ledger.append(x)
assert len(ledger)==6 and len({x['personId'] for x in ledger})==6
revisions={x['alternateKey']:x for x in ledger}
for x in alternate:
    y=revisions.get(x['key'])
    if y:
        x.update(p2d4Review=y,allowAlternateIntake=False,status={'active-loan':'registered-loan-ledger-only','recalled':'reviewed-canonical-addition','permanent-transfer':'confirmed-stale-registration'}[y['kind']],canonicalKey=y['rosterKey'])
counts=Counter(x['status'] for x in alternate)
write(o/'registration-ledger.json',{'asOf':'2026-12-26','productionReady':False,'rows':ledger})
write(o/'alternate-key-decisions.json',alternate)
write(o/'alternate-summary.json',{'asOf':'2026-12-26','remainingUnresolved':counts['unmatched-covered-club-source-only']+counts['corrected-identity-unverified-senior'],'loanLedgerResolved':4,'recallCanonicalAddition':1,'permanentExternalRegistration':1,'byStatus':dict(counts),'productionReady':False})
print('Registration:',[(x['name'],x['kind'],x['projection']) for x in ledger])
