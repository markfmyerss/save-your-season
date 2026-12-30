#!/usr/bin/env python3
"""Extract narrow, dated MLSPA salary evidence; never treat it as current rights or cap charges."""
import argparse
from collections import Counter, defaultdict
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import unicodedata

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data/league-expansion"
SOURCE = "https://www.mlsplayers.org/salary-guide"
DATE = "2026-10-09"
CLUB_ALIAS = {
    "Atlanta United": "Atlanta United FC", "CF Montreal": "CF Montréal",
    "Chicago Fire": "Chicago Fire FC", "DC United": "D.C. United",
    "Houston Dynamo": "Houston Dynamo FC", "Inter Miami": "Inter Miami CF",
    "Minnesota United": "Minnesota United FC", "New York Red Bulls": "Red Bull New York",
    "St. Louis City SC": "St. Louis CITY SC", "Vancouver Whitecaps": "Vancouver Whitecaps",
}
ROLES = {
    "Goalkeeper": "GK", "Center-back": "DEF", "Right-back": "DEF", "Left-back": "DEF",
    "Central Midfield": "MID", "Defensive Midfield": "MID", "Attacking Midfield": "MID",
    "Right Midfield": "MID", "Left Midfield": "MID", "Center Forward": "FWD",
    "Left Wing": "FWD", "Right Wing": "FWD",
}

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def fold(s):
    s = unicodedata.normalize("NFD", s.casefold()).translate(str.maketrans({"ø":"o","ł":"l","đ":"d"}))
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in s if not unicodedata.combining(c)))

class SalaryTable(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.in_table = False
        self.row = None
        self.cell = None
        self.rows = []
    def handle_starttag(self, tag, attrs):
        classes = dict(attrs).get("class", "").split()
        if tag == "table" and "salary-table" in classes:
            assert not self.in_table
            self.in_table = True
        if self.in_table and tag == "tr" and "salary-table__row" in classes:
            self.row = []
        if self.row is not None and tag == "td":
            self.cell = []
    def handle_data(self, data):
        if self.cell is not None:
            self.cell.append(data)
    def handle_endtag(self, tag):
        if tag == "td" and self.cell is not None:
            self.row.append("".join(self.cell).strip())
            self.cell = None
        if tag == "tr" and self.row is not None:
            self.rows.append(self.row)
            self.row = None
        if tag == "table" and self.in_table:
            self.in_table = False

def dollars(s):
    assert re.fullmatch(r"\$[\d,]+", s), "Unexpected salary format"
    return int(s.replace("$", "").replace(",", ""))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("html", type=Path)
    ap.add_argument("output", type=Path)
    args = ap.parse_args()
    text = args.html.read_text(encoding="utf8")
    assert "2026 MLS Player Salaries" in text and "October 9, 2026" in text, "Wrong salary snapshot"
    table = SalaryTable()
    table.feed(text)
    assert len(table.rows) == 970, "Unreviewed snapshot change"
    a3path = DATA / "ratings-values-a3.json"
    cohortpath = DATA / "mls-a2c.json"
    a3 = json.loads(a3path.read_text())
    cohort = json.loads(cohortpath.read_text())
    a3rows = [p for p in a3["players"] if p["leagueId"] == "mls"]
    canonical = set(cohort["clubs"])
    assert len(canonical) == 30
    by_candidate = {p["candidateId"]:p for p in cohort["players"]}
    aliases = defaultdict(set)
    for p in a3rows:
        raw = by_candidate[p["candidateId"]]
        assert raw["club"] == p["club"] and raw["birthDate"] == p["birthDate"]
        # Only canonical A3 name and exact full first-party / ESPN names.
        # Do not use initials, fuzzy aliases or historic club names.
        names = {p["name"], raw["name"]}
        for src, fields in (("official", ("name","fullName","profileName")), ("espn",("name","fullName"))):
            names.update((raw.get(src) or {}).get(f) for f in fields if (raw.get(src) or {}).get(f))
        for name in names:
            aliases[p["club"], fold(name)].add(p["personKey"])
    a3bykey = {p["personKey"]:p for p in a3rows}
    rows = []
    club_totals = {c:{"rowCount":0,"baseAnnualUsd":0,"guaranteedAnnualUsd":0} for c in sorted(canonical)}
    for r in table.rows:
        assert len(r) == 6
        first,last,src_club,role,base,guaranteed = r
        name = first + " " + last
        club = CLUB_ALIAS.get(src_club, src_club)
        base, guaranteed = dollars(base), dollars(guaranteed)
        assert 0 < base <= guaranteed
        rows.append((name,src_club,role,base,guaranteed))
        if club in canonical:
            total = club_totals[club]
            total["rowCount"] += 1
            total["baseAnnualUsd"] += base
            total["guaranteedAnnualUsd"] += guaranteed
        else:
            assert src_club in ("MLS Pool","Retired"), src_club
    # Match uniquely in both directions, including the official broad role.
    # A listed club on October 9 is not necessarily the current wage payer.
    source_counts = Counter((CLUB_ALIAS.get(c,c),fold(n)) for n,c,_,_,_ in rows)
    proposed = defaultdict(list)
    skipped = Counter()
    for name,src_club,role,base,guaranteed in rows:
        club = CLUB_ALIAS.get(src_club,src_club)
        if club not in canonical:
            skipped["not-a-club"] += 1
            continue
        keys = aliases[club,fold(name)]
        if len(keys) != 1 or source_counts[club,fold(name)] != 1:
            skipped["no-unique-exact-current-club-name"] += 1
            continue
        key = next(iter(keys))
        if ROLES.get(role) != a3bykey[key]["position"]:
            skipped["broad-position-disagreement"] += 1
            continue
        proposed[key].append({"sourceName":name,"sourceClub":src_club,"sourcePosition":role,
                              "baseAnnualUsd":base,"guaranteedAnnualUsd":guaranteed})
    matches = {}
    for key, values in sorted(proposed.items()):
        if len(values) != 1:
            skipped["multiple-source-matches"] += len(values)
            continue
        matches[key] = values[0]
    assert len(matches) + sum(skipped.values()) == len(rows)
    assert sum(c["rowCount"] for c in club_totals.values()) == len(rows)-skipped["not-a-club"]
    data = {
      "schema":1,"phase":"A4A","active":False,"source":{"url":SOURCE,"asOf":DATE,
        "definition":"Published annual base salary and annualized guaranteed compensation, not current contract or cap charge",
        "htmlSha256":digest(args.html),"normalizedTableSha256":hashlib.sha256(json.dumps(rows,ensure_ascii=False,separators=(",",":")).encode()).hexdigest()},
      "inputHashes":{"ratings-values-a3.json":digest(a3path),"mls-a2c.json":digest(cohortpath)},
      "sourceRows":len(rows),"matchedPlayers":len(matches),"unmatchedA3Players":len(a3rows)-len(matches),
      "sourceRowsNotMatched":dict(sorted(skipped.items())),
      "clubSnapshotTotals":club_totals,"exactMatches":matches,
    }
    args.output.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
    print(json.dumps({k:data[k] for k in ("sourceRows","matchedPlayers","unmatchedA3Players","sourceRowsNotMatched")},indent=2))

if __name__ == "__main__":
    main()
