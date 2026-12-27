# Phase 2 maintenance

Use the December 26 primary baseline for senior-debut intake. Copy `baseline-ledger.json` into a separate cumulative review ledger, update its cutoff, and attach reviewed identity and played competitive senior-match evidence. A proof-only record cannot admit a player: admission also needs explicit independent registration, rating and valuation approval. No guessed identity, unused bench, youth-only, national-team or friendly evidence; active loans and external intake require separate review.

From repository root:

```sh
python tools/phase2/weekly-debut.py REVIEWED-LEDGER.json NEW-DRAFT.json
python tools/phase2/test-weekly-debut.py
```

The compiler validates schema, not real-world source claims. It produces a new file and refuses overwrites or wrong baseline version/digest; it never edits runtime or existing saves. The empty baseline ledger is a reproducibility fixture, not a claim that nobody has debuted since cutoff. Retain reviewed observations in the cumulative ledger and document source/identity/registration/rating/price provenance. The baseline includes 66 unverified identities, three confirmed pre-debut as of cutoff, and one separate explicit exclusion (Hugo López). New actual proof can resolve holds other than the separately excluded identity, which requires explicit review.

Before installing any approved future draft, retain the original opening catalogue(s) and add explicit version routing for saves. Repeat gameplay, transfer and save/reload checks. No automatic deployment or scheduled data intake is configured. Avoid exhaustive historical cup-tail audits; prioritize clubs/players relevant to playable competitions and actual senior appearances.
