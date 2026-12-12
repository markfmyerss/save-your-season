#!/usr/bin/env python3
"""Refresh confirmed national cup draws, results and available lower-division squads."""
import concurrent.futures, datetime as dt, json, pathlib, re, urllib.request
ROOT=pathlib.Path(__file__).resolve().parent
PATH=ROOT/'domestic-cup-data.js'
PREFIX='const domesticCupData = '
prior=json.loads(PATH.read_text().split(PREFIX,1)[1].rstrip().rstrip(';')) if PATH.exists() else {}
def days(start,end):
    a=dt.date.fromisoformat(start);b=dt.date.fromisoformat(end)
    return [(a+dt.timedelta(days=i)).strftime('%Y%m%d') for i in range((b-a).days+1)]
CONFIG={
 'fa':('eng.fa','third-round',32,[('2027-01-07','2027-01-13'),('2027-02-11','2027-02-17'),('2027-03-04','2027-03-10'),('2027-04-01','2027-04-07'),('2027-04-22','2027-04-28'),('2027-05-20','2027-05-24')]),
 'carabao':('eng.league_cup','quarterfinals',4,[('2026-08-06','2026-08-11'),('2026-08-24','2026-08-29'),('2026-12-14','2026-12-24'),('2027-01-11','2027-01-17'),('2027-02-01','2027-02-07'),('2027-03-19','2027-03-23')]),
 'copa':('esp.copa_del_rey','round-of-32',16,[('2026-10-26','2026-11-24'),('2026-12-01','2026-12-04'),('2026-12-14','2026-12-18'),('2027-01-04','2027-01-08'),('2027-01-11','2027-01-15'),('2027-02-08','2027-02-11'),('2027-03-01','2027-03-05'),('2027-04-22','2027-04-26')]),
}
# Preserve names used in the existing career and scouting datasets via the ESPN club IDs.
TOP_IDS=set(re.findall(r'/500/(\d+)\.png',(ROOT/'club-branding.js').read_text()))
TOP_IDS.update(['93','1068','97','85','90','96','3751','83','2922','1538','99','87','101','88','244','86','89','243','94','102','6832','3747','9812','369','380','371'])
def fetch(slug,path):
    u=f'https://site.api.espn.com/apis/site/v2/sports/soccer/{slug}/{path}'
    with urllib.request.urlopen(u,timeout=20) as r:return json.load(r)
def run_parallel(seq,fn):
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:return list(pool.map(fn,seq))
def load_comp(key,config):
    slug,first,expected,ranges=config
    events={}
    for board in run_parallel([d for a,b in ranges for d in days(a,b)],lambda d:fetch(slug,'scoreboard?dates='+d)):
        for e in board.get('events',[]):
            if e.get('season',{}).get('year')==2026:events[str(e['id'])]=e
    clubs={};rounds={};pool=set()
    for e in events.values():
        stage=e['season']['slug'];teams=e['competitions'][0]['competitors']
        home=next((c for c in teams if c['homeAway']=='home'),None);away=next((c for c in teams if c['homeAway']=='away'),None)
        if not home or not away or not home.get('team',{}).get('id') or not away.get('team',{}).get('id'):continue
        for c in [home,away]:
            t=c['team'];i=str(t['id']);pool.add(i)
            clubs[i]={'id':i,'name':t['displayName'],'code':t.get('abbreviation') or t['displayName'][:3].upper(),'color':'#'+(t.get('color') or '263956'),'accent':'#'+(t.get('alternateColor') or 'ffffff')}
        row={'id':str(e['id']),'date':e['date'][:10],'home':str(home['team']['id']),'away':str(away['team']['id'])}
        if e.get('status',{}).get('type',{}).get('completed') and e['status']['type']['state']=='post':
            try:row.update(hg=int(home['score']),ag=int(away['score']))
            except (ValueError,KeyError):continue
            if home.get('winner')!=away.get('winner'):row['winner']=row['home'] if home.get('winner') else row['away']
            if home.get('shootoutScore') is not None:row['shootout']=[int(home['shootoutScore']),int(away['shootoutScore'])]
        rounds.setdefault(stage,[]).append(row)
    for rows in rounds.values():rows.sort(key=lambda r:(r['date'],r['id']))
    if len(rounds.get(first,[]))!=expected:raise RuntimeError(f'{key}: expected {expected} ties in {first}, got {len(rounds.get(first,[]))}')
    before=prior.get(key,{})
    old_finals={r['id'] for rows in before.get('rounds',{}).values() for r in rows if 'hg' in r}
    new_finals={r['id'] for rows in rounds.values() for r in rows if 'hg' in r}
    if not old_finals<=new_finals:raise RuntimeError(f'{key}: completed result disappeared')
    # Fetch lower-tier squad data once; retain the published roster if a provider request is temporarily incomplete.
    def roster(item):
        i,c=item;old=before.get('clubs',{}).get(i,{})
        if i in TOP_IDS:return i,c
        if len(old.get('players',[]))>=11 and old.get('tier'):return i,{**c,'players':old['players'],'tier':old['tier']}
        try:
            info=fetch(slug,'teams/'+i+'/roster')
            rows=[];tiers=[]
            for p in info.get('athletes',[]):
                league=re.search(r'/leagues/(eng|esp)\.(\d+)',p.get('defaultLeague',{}).get('$ref',''))
                if league:tiers.append(int(league.group(2)))
                pos={'G':'GK','D':'DEF','M':'MID','F':'FWD'}.get(p.get('position',{}).get('abbreviation'))
                if pos and p.get('displayName'):rows.append([str(p['id']),p['displayName'],pos,(p.get('dateOfBirth') or '')[:10]])
            if rows:c['players']=rows
            c['tier']=max(set(tiers),key=tiers.count) if tiers else (4 if key=='copa' else 5)
        except Exception as e:
            print(f'Warning: {c["name"]} roster unavailable: {e}')
            if old.get('players'):c['players']=old['players'];c['tier']=old.get('tier',4)
        return i,c
    clubs=dict(run_parallel(list(clubs.items()),roster))
    relevant=set(list(rounds)[list(rounds).index(first):]) if first in rounds else set()
    old_reports={r['id']:r['events'] for rows in before.get('rounds',{}).values() for r in rows if 'events' in r}
    wanted=[r for stage,rows in rounds.items() if stage in relevant for r in rows if 'hg' in r]
    def goals(row):
        if row['id'] in old_reports:row['events']=old_reports[row['id']];return
        try:
            result=fetch(slug,'summary?event='+row['id'])
            credits=[]
            for e in result.get('keyEvents',[]):
                if not e.get('scoringPlay') or e.get('shootout') or e.get('ownGoal'):continue
                people=e.get('participants',[])
                scorer=people[0].get('athlete',{}) if people else {}
                assist=people[1].get('athlete',{}) if len(people)>1 else {}
                if scorer.get('id') and scorer.get('displayName'):
                    credits.append({'team':str(e.get('team',{}).get('id','')),'scorer':[str(scorer['id']),scorer['displayName']],'assist':[str(assist['id']),assist['displayName']] if assist.get('id') and assist.get('displayName') else None,'clock':e.get('clock',{}).get('displayValue','')})
            row['events']=credits
        except Exception as e:print(f"Warning: goal credits {row['id']}: {e}")
    run_parallel(wanted,goals)
    print(key,len(clubs),'clubs',sum(bool(c.get('players')) for c in clubs.values()),'lower-tier rosters', {s:len(r) for s,r in rounds.items()})
    return {'clubs':clubs,'rounds':rounds,'pool':sorted(pool)}
result={key:load_comp(key,cfg) for key,cfg in CONFIG.items()}
PATH.write_text('// Generated from ESPN domestic cup fixture and roster snapshots.\n'+PREFIX+json.dumps(result,ensure_ascii=False,separators=(',',':'))+';\n')
