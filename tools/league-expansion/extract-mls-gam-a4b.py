"""Extract the public dated MLS GAM table, not the linked roster PDF."""
import argparse
import hashlib
import json
import re
from pathlib import Path
from lxml import html

p = argparse.ArgumentParser()
p.add_argument("capture", type=Path)
p.add_argument("output", type=Path)
args = p.parse_args()
raw = args.capture.read_bytes()
page = html.fromstring(raw)
alias = {"Atlanta United": "Atlanta United FC", "Los Angeles Football Club": "LAFC",
         "Vancouver Whitecaps FC": "Vancouver Whitecaps"}
assert "static as of Sept. 15, 2026" in page.text_content()
tables = []
for table in page.xpath("//table"):
    rows = []
    for row in table.xpath(".//tr"):
        cells = [" ".join(c.text_content().split()) for c in row.xpath("./th|./td")]
        if len(cells) == 2 and re.fullmatch(r"\$[\d,]+", cells[1]):
            rows.append((alias.get(cells[0], cells[0]), int(cells[1][1:].replace(",", ""))))
    if rows:
        tables.append(rows)
assert tables and all(t == tables[0] for t in tables)
assert len(tables[0]) == len(dict(tables[0])) == 30
data = {"schema": "sys-mls-gam-evidence-a4b-v1", "active": False,
        "source": {"url": "https://www.mlssoccer.com/news/major-league-soccer-publicizes-club-roster-profiles-following-close-of-secondary-transfer-window",
                   "sha256": hashlib.sha256(raw).hexdigest(), "bytes": len(raw),
                   "asOf": "2026-09-15", "published": "2026-09-17"},
        "currency": "USD", "kind": "historical-2026-GAM-not-cash-or-current-allocation",
        "clubs": dict(sorted(tables[0]))}
args.output.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
