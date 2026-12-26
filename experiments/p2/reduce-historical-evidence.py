#!/usr/bin/env python3
"""Local P2B1 reducer. Read public archive CSVs, emit dated factual evidence only.
Source: https://github.com/dcaribou/transfermarkt-datasets (archive frozen 2026-07-06).
No scraping or network calls; raw cache remains outside the repo.
Usage: python experiments/p2/reduce-historical-evidence.py CACHE OUTPUT.json
"""
import csv, gzip, hashlib, json, pathlib, sys
from collections import defaultdict

cache, output = map(pathlib.Path, sys.argv[1:])
start, end = "2025-07-01", "2026-07-06"
def records(name):
    with gzip.open(cache / (name + ".csv.gz"), "rt", encoding="utf-8", newline="") as f:
        yield from csv.DictReader(f)
def number(s):
    return int(s) if s and s.isdecimal() else None
def digest(p):
    h = hashlib.sha256()
    with p.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""): h.update(chunk)
    return h.hexdigest()

profiles = {}
for r in records("players"):
    ident = r["player_id"]
    assert ident not in profiles
    profiles[ident] = {"id": ident, "name": r["name"], "birth": r["date_of_birth"][:10] or None}
competitions = {r["competition_id"]:r["sub_type"] for r in records("competitions") if r["type"] == "domestic_league"}
games = {}
for r in records("games"):
    if r["competition_id"] in competitions and r["season"] == "2025" and start <= r["date"] <= end and r["home_club_goals"] != "" and r["away_club_goals"] != "":
        games[r["game_id"]] = (r["competition_id"], r["date"], r["home_club_id"], r["away_club_id"])
usage = defaultdict(dict)
seen = set()
for r in records("appearances"):
    game = games.get(r["game_id"])
    if game is None: continue
    if r["competition_id"] != game[0] or r["date"] != game[1] or r["player_club_id"] not in game[2:]: continue
    minutes = number(r["minutes_played"])
    if minutes is None or not 0 <= minutes <= 130: continue
    key = (r["game_id"], r["player_id"])
    if key in seen: raise ValueError("Duplicate appearance: " + str(key))
    seen.add(key)
    if minutes == 0: continue # absence is not evidence of ability
    row = usage[r["player_id"]].setdefault(game[0], {"minutes":0,"appearances":0,"first":game[1],"last":game[1]})
    row["minutes"] += minutes
    row["appearances"] += 1
    row["first"] = min(row["first"],game[1]); row["last"] = max(row["last"],game[1])
values = {}
for r in records("player_valuations"):
    date, amount, ident = r["date"], number(r["market_value_in_eur"]), r["player_id"]
    if not amount or not start <= date <= end: continue
    row = {"date":date,"eur":amount,"competition":r["player_club_domestic_competition_id"]}
    prev = values.get(ident)
    if prev and date == prev["date"] and amount != prev["eur"]:
        # Do not resolve equal-date contradictory valuations by file order.
        prev["eur"] = None
    elif not prev or date > prev["date"]: values[ident] = row
for ident, profile in profiles.items():
    profile["value"] = values.get(ident)
    profile["usage"] = usage.get(ident,{})
output.write_text(json.dumps({"source":"dcaribou-archive","window":{"start":start,"end":end},
    "competitions":competitions,"gameCount":len(games),"profiles":list(profiles.values()),
    "sha256":{name:digest(cache/(name+".csv.gz")) for name in ["players","competitions","games","appearances","player_valuations"]}},ensure_ascii=False),encoding="utf-8")
print(f"{len(profiles)} historical identities, {len(values)} dated valuations, {len(usage)} with positive league minutes; {len(games)} fixtures")
