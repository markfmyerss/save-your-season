#!/usr/bin/env python3
"""Recover published third-party wage estimates from the already hashed A2D reports.
Only exact current-club/name/age/month matches already admitted as A2D evidence.
Never treat a Salary Sport report as a verified wage, contract, or club right.
"""
import argparse
from collections import defaultdict
from datetime import datetime
import hashlib
import json
from pathlib import Path
import re
from lxml import html

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data/league-expansion"
LEAGUES = {"Primeira Liga":"liga-portugal", "Eredivisie":"eredivisie"}

def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def text(e):
    return " ".join(e.text_content().split())

def link(e):
    return " ".join(e.xpath(".//a//text()")).strip()

def pounds(s):
    return int(s[1:].replace(",", "")) if re.fullmatch(r"£[\d,]+",s) else None

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("a2d_raw_dir",type=Path)
    parser.add_argument("output",type=Path)
    args=parser.parse_args()
    a2path=DATA/"identity-reconciliation-a2d.json"
    a3path=DATA/"ratings-values-a3.json"
    a2=json.loads(a2path.read_text())
    a3=json.loads(a3path.read_text())
    persons={p["personKey"]:p for p in a2["people"]}
    source_manifest={}
    index=defaultdict(list)
    for year in range(2026,2032):
        fn=f"contracts{year}.html"
        src=a2["sources"][fn]
        f=args.a2d_raw_dir/fn
        assert digest(f)==src["sha256"], fn
        source_manifest[fn]={"url":src["url"],"sha256":src["sha256"]}
        for tr in html.parse(str(f)).xpath("//tr"):
            t=tr.xpath("./td")
            if len(t)!=8:continue
            name,club,league=link(t[0]),link(t[4]),link(t[5])
            m=re.fullmatch(r"([A-Z]{3}) (\d{4})",text(t[3]))
            age=text(t[6])
            if league not in LEAGUES or not name or not club or not m or not age.isdigit() or int(m[2])!=year:continue
            month=datetime.strptime(m[1],"%b").month
            expiry=f"{year}-{month:02d}"
            weekly,annual=pounds(text(t[1])),pounds(text(t[2]))
            if not weekly or not annual or abs(annual-weekly*52)>52:continue
            index[name,club,LEAGUES[league],int(age),expiry,src["url"]].append({
                "sourceName":name,"sourceClub":club,"reportedAge":int(age),"sourcePosition":text(t[7]),
                "expiryMonthReported":expiry,"weeklyGbpReported":weekly,"annualGbpReported":annual,"url":src["url"]
            })
    matches={}
    conflicts=[]
    eligible=0
    for p in a3["players"]:
        if p["leagueId"]=="mls":continue
        candidate=persons[p["personKey"]]
        evidence=[e for e in candidate["contractEvidence"] if e["club"]==p["club"] and e["league"]==p["leagueId"] and e["age"]==p["age"]]
        if not evidence:continue
        eligible+=1
        possible=[]
        for e in evidence:
            possible.extend(index[e["name"],e["reportedClub"],e["league"],e["age"],e["expiryMonth"],e["url"]])
        # One exact source row; a conflicting or missing price remains unobserved.
        if len(possible)==1:matches[p["personKey"]]=possible[0]
        else:conflicts.append(p["personKey"])
    out={"schema":1,"phase":"A4A","active":False,"sourceAsOf":"2026-12-30",
         "sourceKind":"Salary Sport public third-party reports; unverified estimates, not official wages or proof of a contract",
         "sources":source_manifest,"inputHashes":{a2path.name:digest(a2path),a3path.name:digest(a3path)},
         "eligibleExactA2DMatches":eligible,"matchedPlayers":len(matches),
         "conflictingOrMissingReportKeys":sorted(conflicts),"exactMatches":dict(sorted(matches.items()))}
    args.output.write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
    print(json.dumps({"eligible":eligible,"matched":len(matches),"held":len(conflicts)},indent=2))
if __name__=="__main__":
    main()
