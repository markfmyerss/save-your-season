#!/usr/bin/env python3
"""A5 read-only audit: does each staged player still appear on his club's live ESPN roster?

Writes a small derived report only. A difference is a review candidate, never an
inferred transfer, date, fee or loan. Usage: audit-a5-registrations.py OUTPUT.json
"""
import concurrent.futures as cf, datetime, json, pathlib, sys, time, urllib.request
ROOT = pathlib.Path(__file__).resolve().parents[2]
D = ROOT / 'data/league-expansion'
CODE = {'liga-portugal': 'por.1', 'eredivisie': 'ned.1', 'mls': 'usa.1'}
a3 = json.loads((D / 'ratings-values-a3.json').read_text())
staged = {}
for f in ('liga-portugal-a2a.json', 'eredivisie-a2b.json', 'mls-a2c.json'):
    for r in json.loads((D / f).read_text())['players']:
        staged[r['candidateId']] = r

def fetch(club):
    c = a3['clubContext'][club]
    url = f"https://site.api.espn.com/apis/site/v2/sports/soccer/{CODE[c['leagueId']]}/teams/{c['espnId']}/roster?season=2026"
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url, timeout=40) as r:
                d = json.load(r)
            assert str(d['team']['id']) == c['espnId'] and len(d['athletes']) >= 11
            return club, url, d['athletes']
        except Exception as e:
            err = str(e); time.sleep(1 + attempt)
    return club, url, err

rosters, failed = {}, {}
with cf.ThreadPoolExecutor(6) as ex:
    for club, url, got in ex.map(fetch, a3['clubContext']):
        if isinstance(got, str): failed[club] = got
        else: rosters[club] = (url, got)
where = {}
for club, (url, athletes) in rosters.items():
    for a in athletes: where.setdefault(str(a['id']), []).append(club)
present, moved, missing, unlinked = 0, [], [], []
for p in a3['players']:
    if p['club'] not in rosters: continue
    e = (staged[p['candidateId']].get('espn') or {})
    i = str(e.get('espnId') or '')
    row = {'personKey': p['personKey'], 'name': p['name'], 'club': p['club'], 'overall': p['overall'], 'loan': bool(p['loan'])}
    if not i:
        born = [a for a in rosters[p['club']][1] if (a.get('dateOfBirth') or '')[:10] == p['birthDate']]
        if len(born) == 1: present += 1
        else: unlinked.append(row)
    elif p['club'] in where.get(i, []): present += 1
    elif i in where: moved.append({**row, 'espnId': i, 'nowListedAt': where[i]})
    else: missing.append({**row, 'espnId': i})
known = {str((r.get('espn') or {}).get('espnId')) for r in staged.values()}
new = [{'club': c, 'espnId': str(a['id']), 'name': a.get('displayName'), 'birthDate': (a.get('dateOfBirth') or '')[:10] or None}
       for c, (u, ath) in rosters.items() for a in ath if str(a['id']) not in known]
out = {'schema': 1, 'phase': 'A5', 'active': False, 'checkedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'),
       'source': 'https://site.api.espn.com/apis/site/v2/sports/soccer/{league}/teams/{id}/roster?season=2026',
       'note': 'Review candidates only. No transfer, date, fee, loan or ownership is inferred.',
       'clubsChecked': len(rosters), 'clubsFailed': failed, 'playersChecked': present + len(moved) + len(missing) + len(unlinked),
       'stillListed': present, 'listedElsewhere': moved, 'notListedAtClub': missing, 'noEspnLink': unlinked, 'newOnRosters': new}
pathlib.Path(sys.argv[1]).write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n')
print({k: (len(v) if isinstance(v, (list, dict)) else v) for k, v in out.items()})
