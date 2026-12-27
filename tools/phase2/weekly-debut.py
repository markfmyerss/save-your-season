"""Offline review compiler for a cumulative matchweek debut/intake ledger.
Never modifies runtime, existing saves, or the pinned source. Attestations must be
human reviewed; schema validation does not independently verify a source URL.
"""
import argparse, copy, hashlib, json, math, re, unicodedata
from datetime import date
from pathlib import Path
from urllib.parse import urlparse

ROOT=Path(__file__).resolve().parents[2]
BASE=ROOT/'p2-opening-data.js'
CONFIRMED=Path(__file__).with_name('user-confirmed-pre-debut.json')
CLASSES={'senior-league','senior-domestic-cup','senior-continental','senior-pyramid-reserve','senior-loan'}
POSITIONS={'GK','DEF','MID','FWD'}
CUTOFF_EXCLUSION='rcceltafortuna:hugolopez'
def require(ok,msg):
    if not ok: raise ValueError(msg)
def day(x):
    require(isinstance(x,str) and bool(re.fullmatch(r'\d{4}-\d{2}-\d{2}',x)), 'Invalid ISO date')
    return date.fromisoformat(x)
def fold(x):
    return ''.join(c for c in unicodedata.normalize('NFKD',x or '').casefold().replace('ı','i') if c.isalnum())
def canonical(x):
    return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'))
def digest(x):
    return hashlib.sha256(canonical(x).encode()).hexdigest()
def source(x):
    return isinstance(x,str) and (bool(urlparse(x).scheme=='https' and urlparse(x).netloc) or bool(re.fullmatch(r'archive:[\w./:-]+',x)))
def nonempty(x):
    return isinstance(x,str) and bool(x.strip())
def tm(x):
    require(x is None or isinstance(x,str) and bool(re.fullmatch(r'[1-9]\d*',x)), 'Invalid provider identity')
    return x
def load():
    raw=BASE.read_text().split('const p2OpeningData=',1)[1].strip().removesuffix(';')
    return json.loads(raw),json.loads(CONFIRMED.read_text())
def same_person(a,b):
    # Same provider ID, or matching name/alias with equal or missing DOB: hold for
    # review instead of letting a duplicate through. Distinct known DOBs survive.
    an={fold(a[1]),*(fold(x) for x in a[5])};bn={fold(b[1]),*(fold(x) for x in b[5])}
    return bool(a[4] and a[4]==b[4] or an&bn and (not a[3] or not b[3] or a[3]==b[3]))
def compile_week(base,confirmed,ledger):
    cutoff=day(ledger['cutoff']); start=day(base['cutoff'])
    require(cutoff>=start,'Cutoff predates pinned catalogue')
    require(ledger['baseVersion']==base['version'] and ledger['baseDigest']==digest(base),'Wrong immutable baseline')
    require(isinstance(ledger['observations'],list),'Invalid ledger')
    pre={r['key'] for r in confirmed['players']}
    pre_date=day(confirmed['asOf'])
    clubs=copy.deepcopy(base['clubs'])
    admitted={r[0]:(c,r) for c,rs in clubs.items() for r in rs}
    denied={r[1]:(r[0],r[1:]) for r in base['denied']}
    remaps={r['removedKey']:r['retainedKey'] for r in base['identityMerges']}
    reserved=[(r['personId'],r['name'],r['position'],r['birth'],tm(r['tmId']),r['aliases']) for r in base['reviewedLoans']]
    require(len(admitted)==sum(map(len,clubs.values())) and not admitted.keys()&denied.keys(),'Bad baseline')
    records={}; observations={digest(o):o for o in ledger['observations']}
    for _,o in sorted(observations.items()):
        key=o['key']; i=o['identity']; p=o['appearance']
        require(isinstance(key,str) and bool(re.fullmatch(r'[a-z0-9]+:[a-z0-9]+',key)), 'Invalid stable key')
        require(key not in remaps,'Use canonical retained identity, not merged key: '+key)
        require(key!=CUTOFF_EXCLUSION,'Separate user-directed exclusion needs explicit review outside this workflow')
        require(i.get('reviewed') is True and all(nonempty(i.get(k)) for k in ('name','reviewer','basis')) and source(i.get('source')), 'Identity evidence/review missing')
        birth=day(i['birth']); ident=tm(i.get('tmId')); appearance=day(p['date'])
        require(birth<appearance<=cutoff,'Appearance outside valid cutoff')
        require(key not in pre or appearance>pre_date,'Contradicts user-confirmed pre-debut cutoff; separate identity/evidence review required')
        require(p.get('class') in CLASSES and p.get('competitive') is True and p.get('seniorTeam') is True and p.get('onField') is True and p.get('participation') in ('starter','substitute'), 'Not a played competitive senior club appearance')
        require(all(nonempty(p.get(k)) for k in ('club','opponent','competition','fixtureId','reviewer')) and source(p.get('source')), 'Incomplete fixture evidence')
        known=(admitted.get(key) or denied.get(key))
        if known:
            row=known[1]
            require(fold(i['name']) in {fold(row[1]),*(fold(n) for n in row[5])},'Name mismatch: '+key)
            require(not row[3] or i['birth']==row[3],'DOB conflict: '+key)
            require(not row[4] or ident==row[4],'Provider ID conflict: '+key)
        rec=records.setdefault(key,{'identity':i,'proofs':{},'profile':None})
        require(rec['identity']['birth']==i['birth'] and fold(rec['identity']['name'])==fold(i['name']) and rec['identity'].get('tmId')==ident,'Conflicting identity attestations')
        fixture_key=(p['club'],p['fixtureId'],p['date'])
        old=rec['proofs'].get(fixture_key)
        if old:
            # Same fixture may have an independent link/reviewer; use deterministic first
            # observation but do not accept contradictory participation/class.
            require(all(old[k]==p[k] for k in ('class','participation','opponent','competition')),'Contradictory appearance')
        else: rec['proofs'][fixture_key]=p
        a=o.get('profileApproval')
        if a is None: continue
        require(key not in admitted,'Existing admitted player edits use separate registration/rating workflow')
        require(a.get('approved') is True and all(nonempty(a.get(k)) for k in ('reviewer','registrationReviewer','ratingReviewer','ratingBasis')),'Missing explicit profile, registration or rating approval')
        require(a.get('club') in clubs and a.get('registrationKind')=='permanent' and a.get('owner')==a.get('club'),'Only verified permanent registrations to modeled clubs; loans/external go to separate review')
        require(source(a.get('registrationSource')) and source(a.get('ratingSource')) and source(a.get('valuationSource')),'Missing independent profile evidence')
        reg_date=day(a['registeredAsOf'])
        require(appearance<=reg_date<=cutoff,'Registration review must follow appearance and precede cutoff')
        require(a.get('position') in POSITIONS and type(a.get('overall')) is int and 1<=a['overall']<=99,'Invalid role/rating')
        price=a.get('valueEur')
        require(type(price) in (int,float) and math.isfinite(price) and price>0 and a.get('priceSource') in ('bundled-opening','dated-proxy','bundled-modeled'),'Invalid reviewed valuation')
        if known: require(a['club']==known[0] and a['position']==known[1][2],'Club/role correction needs separate review')
        if rec['profile'] is not None: require(rec['profile']==a,'Conflicting profile approvals')
        rec['profile']=a
    added=[]; proof_only=[]; already=[]
    for key,rec in sorted(records.items()):
        proofs=sorted(rec['proofs'].values(),key=lambda p:(p['date'],p['club'],p['fixtureId']))
        info={'key':key,'firstKnownAppearance':proofs[0],'appearanceEvidence':proofs,'identityReview':rec['identity']}
        if key in admitted: already.append(info);continue
        if not rec['profile']:
            proof_only.append(info);continue
        a=rec['profile'];i=rec['identity'];known=denied.get(key)
        # Keep the frozen name/alias and stable source key if one existed.
        name=known[1][1] if known else i['name']
        aliases=copy.deepcopy(known[1][5]) if known else []
        row=[key,name,a['position'],i['birth'],i.get('tmId'),aliases,a['overall'],a['valueEur'],a['priceSource'],'editorial-review',None]
        all_other=[r for k,(_,r) in admitted.items() if k!=key]+[r for k,(_,r) in denied.items() if k!=key]+reserved
        require(not any(same_person(row,r) for r in all_other),'Possible duplicate/loan identity: '+key)
        clubs[a['club']].append(row);admitted[key]=(a['club'],row)
        denied.pop(key,None)
        added.append({**info,'profileApproval':a,'row':row,'status':'candidate-admitted'})
    draft=copy.deepcopy(base)
    draft['clubs']=clubs
    draft['denied']=[r for r in base['denied'] if r[1] in denied]
    draft['cutoff']=ledger['cutoff']
    draft['version']='p2e5-draft-'+ledger['cutoff']+'-'+digest({'base':ledger['baseDigest'],'observations':sorted(observations),'cutoff':ledger['cutoff']})[:12]
    assert all(rs[:len(base['clubs'][c])]==base['clubs'][c] and len(rs)>=11 and sum(r[2]=='GK' for r in rs)>=2 for c,rs in clubs.items())
    pending=[]
    for key,(club,r) in sorted(denied.items()):
        status=('separate-user-exclusion' if key==CUTOFF_EXCLUSION else 'verified-debut-profile-pending' if key in records else 'user-confirmed-pre-debut-as-of-baseline' if key in pre else 'unverified-senior-appearance')
        pending.append({'key':key,'club':club,'name':r[1],'status':status})
    return {'baseVersion':base['version'],'baseDigest':digest(base),'cutoff':ledger['cutoff'],'draftVersion':draft['version'],
      'runtimeChanged':False,'productionReady':False,'eligiblePrimary':len(admitted),'newCandidates':added,
      'verifiedProofOnly':proof_only,'existingIdentityEvidence':already,'pendingPrimary':pending,
      'observations':len(observations),'catalogueDraft':draft}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('ledger',type=Path);p.add_argument('output',type=Path)
    a=p.parse_args();base,confirmed=load();result=compile_week(base,confirmed,json.loads(a.ledger.read_text()))
    require(not a.output.exists(),'Output already exists; choose a new path (no overwrite)')
    a.output.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print('Draft only:',result['eligiblePrimary'],'primary candidates;',len(result['newCandidates']),'new;',len(result['pendingPrimary']),'held including separate exclusion.')
