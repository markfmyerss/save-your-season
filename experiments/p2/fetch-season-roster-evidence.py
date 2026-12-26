#!/usr/bin/env python3
"""P2B2 private cache acquisition from the same public ESPN roster API used by the project.
Use a dated team manifest. No raw source data is committed. No retries after a rate-limit response,
no scraping protection bypass. Max three concurrent requests and spacing.
Usage: python fetch-season-roster-evidence.py teams.json cache_dir [--limit N]
"""
import argparse, concurrent.futures, json, pathlib, subprocess, time, threading
p=argparse.ArgumentParser()
p.add_argument('manifest',type=pathlib.Path)
p.add_argument('cache',type=pathlib.Path)
p.add_argument('--limit',type=int)
args=p.parse_args()
teams=json.loads(args.manifest.read_text())
args.cache.mkdir(parents=True,exist_ok=True)
stopped=threading.Event()
def fetch(t):
    f=args.cache/f'{t["code"]}-{t["id"]}.json'
    if f.exists():
        try: json.loads(f.read_text()); return t['club'],'cached'
        except (ValueError,OSError): return t['club'],'invalid cache (not overwritten)'
    if stopped.is_set(): return t['club'],'skipped'
    url=f'https://site.api.espn.com/apis/site/v2/sports/soccer/{t["code"]}/teams/{t["id"]}/roster?season=2026'
    tmp=f.with_suffix('.tmp')
    result=subprocess.run(['curl','-sS','-L','--max-time','22','-w','%{http_code}','-o',str(tmp),url],capture_output=True,text=True)
    status=result.stdout.strip()
    if status in ('401','403','429'):
        stopped.set()
    if result.returncode or status!='200':
        tmp.unlink(missing_ok=True)
        return t['club'],f'failed ({status or result.returncode})'
    try: raw=json.loads(tmp.read_text())
    except (ValueError,OSError):
        tmp.unlink(missing_ok=True);return t['club'],'invalid JSON'
    if raw.get('status')!='success' or str(raw.get('team',{}).get('id'))!=t['id'] or raw.get('season',{}).get('year')!=2026:
        tmp.unlink(missing_ok=True);return t['club'],'wrong team/season'
    tmp.rename(f)
    time.sleep(.35)
    return t['club'],f'{len(raw.get("athletes",[]))} athletes'
if args.limit: teams=teams[:args.limit]
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
    for i,result in enumerate(pool.map(fetch,teams),1):
        print(i,'/',len(teams),*result,flush=True)
if stopped.is_set(): print('Stopped further acquisition after an access/rate-limit response.',flush=True)
