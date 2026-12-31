
## Phone Compare button fix (branch `fix/phone-compare-button`, 2026-12-31)

- DONE, NOT MERGED (owner must see it first): long player names pushed Compare off the profile card.
  `touchline.css` lets the title row wrap; `career.html` bumps the stylesheet version. Nothing else.
- Checks: headless Chromium at 320/360/390/430/1280px, four players, nothing clipped. Root
  verify-*.cjs passed except `verify-phase3-acceptance.cjs`, which fails the same way on main without
  this change (no January window target from the test's start date). Safari not tested.
- Next: merge into main only after the owner approves.
