"""Synthetic assertions only. No fixture or player in this test is new real evidence."""
import copy,importlib.util,json
from pathlib import Path
from collections import Counter
p=Path(__file__).parent
spec=importlib.util.spec_from_file_location('weekly',p/'weekly-debut.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
base,confirmed=m.load()
ledger=json.loads((p/'baseline-ledger.json').read_text())
run=lambda l:m.compile_week(base,confirmed,l)
b=run(ledger)
assert b['eligiblePrimary']==4070 and len(b['pendingPrimary'])==70
assert Counter(r['status'] for r in b['pendingPrimary'])=={'unverified-senior-appearance':66,'user-confirmed-pre-debut-as-of-baseline':3,'separate-user-exclusion':1}
assert b['catalogueDraft']['clubs']==base['clubs'] and b['catalogueDraft']['denied']==base['denied']
assert m.digest(b)=="5bc9e1985c6e118b1943a095a3ccdccfdb4e9548f55e46152a5d5becf8b76b89"
# Real held key is used only for a synthetic, undistributed event in memory.
held=next(r for r in base['denied'] if r[1]=='1fcunionberlin:mekhigray')
key=held[1]
f={'key':key,'identity':{'name':held[2],'birth':held[4],'tmId':held[5],'reviewed':True,'reviewer':'TEST','basis':'TEST ONLY','source':'https://example.invalid/test-identity'},
 'appearance':{'date':'2026-12-27','club':'TEST historical loan side','opponent':'TEST opponent','competition':'TEST league','fixtureId':'TEST-001','class':'senior-loan','participation':'substitute','onField':True,'competitive':True,'seniorTeam':True,'reviewer':'TEST','source':'https://example.invalid/test-fixture'}}
approval={'approved':True,'reviewer':'TEST','registrationReviewer':'TEST','ratingReviewer':'TEST','ratingBasis':'TEST ONLY','club':held[0],'owner':held[0],'registrationKind':'permanent','registeredAsOf':'2026-12-27','registrationSource':'https://example.invalid/test-reg','ratingSource':'https://example.invalid/test-rating','valuationSource':'https://example.invalid/test-price','position':held[3],'overall':60,'valueEur':50000,'priceSource':'dated-proxy'}
def batch(*obs,cutoff='2026-12-27'): return {**ledger,'cutoff':cutoff,'observations':list(obs)}
def reject(o,reason=None):
    try: run(o)
    except ValueError as e:
        if reason: assert reason in str(e),str(e)
    else: raise AssertionError('Unexpected accepted observation')
proof=run(batch(f));assert proof['eligiblePrimary']==4070 and len(proof['verifiedProofOnly'])==1
assert next(r for r in proof['pendingPrimary'] if r['key']==key)['status']=='verified-debut-profile-pending'
a={**f,'profileApproval':approval}
r=run(batch(a));assert r['eligiblePrimary']==4071 and len(r['pendingPrimary'])==69 and len(r['newCandidates'])==1
assert r['newCandidates'][0]['row'][0]==key and r['newCandidates'][0]['row'][6]==60
assert all(r['catalogueDraft']['clubs'][c][:len(rs)]==rs for c,rs in base['clubs'].items())
assert run(batch(a,a))==r
assert run(batch(a,f))==run(batch(f,a,a))
assert run(batch(a,cutoff='2027-01-03'))['eligiblePrimary']==4071
# New, not-previously-listed player: explicit independent review for both proof and profile.
new={**copy.deepcopy(a),'key':'1fcunionberlin:testonlynewplayer'}
new['identity'].update(name='TEST ONLY New Player',birth='2007-12-10',tmId='999999999')
assert run(batch(new))['eligiblePrimary']==4071
# Duplicate provider identity even when using different name.
dup=copy.deepcopy(new);dup['identity']['tmId']=held[5]
reject(batch(dup),'duplicate')
# Don't turn an already admitted player into a duplicate, repricing or transfer.
existing=base['clubs']['Manchester United'][0]
dup=copy.deepcopy(new);dup['identity'].update(name=existing[1],birth=existing[3],tmId=existing[4])
reject(batch(dup),'duplicate')
# Guard all invalid inputs, test one at a time.
for field,value in [('class','youth'),('class','u21-guest-efl-trophy'),('class','friendly'),('class','national-team'),('participation','unused-bench'),('onField',False),('seniorTeam',False),('competitive',False),('date','2027-01-01'),('source',''),('fixtureId','')]:
    bad=copy.deepcopy(a);bad['appearance'][field]=value;reject(batch(bad))
for field,value in [('name','Wrong namesake'),('birth','2001-01-01'),('tmId','123456'),('reviewed',False)]:
    bad=copy.deepcopy(a);bad['identity'][field]=value;reject(batch(bad))
for field,value in [('approved',False),('registrationKind','loan'),('club','Unknown club'),('registeredAsOf','2026-12-25'),('overall',101),('valueEur',0),('ratingSource','')]:
    bad=copy.deepcopy(a);bad['profileApproval'][field]=value;reject(batch(bad))
bad=copy.deepcopy(a);bad['key']='rcceltafortuna:hugolopez';reject(batch(bad),'Separate user-directed exclusion')
bad=copy.deepcopy(a);bad['key']='sunderland:timurtutierov';reject(batch(bad),'canonical retained identity')
bad=copy.deepcopy(f);bad['key']='manchesterunited:danarmer';bad['appearance']['date']='2026-12-26';reject(batch(bad),'user-confirmed pre-debut')
reject({**batch(a),'baseDigest':'wrong'},'baseline')
print('PASS: 4,070 unchanged primary rows; 66 unverified + 3 dated pre-debut + 1 separate exclusion; proof-only queue; approved synthetic existing/new intake; duplicate/alias/hold/fixture/identity/loan/rating guards; idempotence and later-cutoff replay.')
