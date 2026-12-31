#!/bin/sh
# Rebuild the inactive A5 drafts in order. Nothing here activates a league.
set -e
cd "$(dirname "$0")/../.."
T=tools/league-expansion
node $T/draft-a5-ratings.cjs >/dev/null
node $T/apply-a5-ratings.cjs
export EXPANSION_RATINGS=ratings-values-a5.json
node $T/build-a4a.cjs data/league-expansion/finance-a5.json >/dev/null
node $T/apply-a5-ownership.cjs
export EXPANSION_RATINGS=ratings-values-a5-rights.json
node $T/build-a4a.cjs data/league-expansion/finance-a5-rights.json >/dev/null
node $T/apply-a5-terms.cjs
export EXPANSION_RATINGS=ratings-values-a5-terms.json
node $T/build-a4a.cjs data/league-expansion/finance-a5-terms.json >/dev/null
EXPANSION_PRICE_DECISIONS=a5-price-decision.json EXPANSION_CONTRACT_MONTHS=approved EXPANSION_FINANCE=finance-a5-terms.json EXPANSION_LOANS=a5-loan-terms-full.json EXPANSION_CANDIDATE=p2-market-expansion-a5-candidate node $T/build-a4c.cjs data/market-candidates/expansion-a5-candidate.json
# Current draft: the above plus the 126 approved MLS additions. The 1,465-row
# file stays as the fixed input of the earlier A5 evidence reviews.
node $T/apply-a5-mls-additions.cjs
export EXPANSION_RATINGS=ratings-values-a5-mls.json
node $T/build-a4a.cjs data/league-expansion/finance-a5-mls.json >/dev/null
EXPANSION_PRICE_DECISIONS=a5-price-decision.json EXPANSION_CONTRACT_MONTHS=approved EXPANSION_FINANCE=finance-a5-mls.json EXPANSION_LOANS=a5-loan-terms-full.json EXPANSION_CANDIDATE=p2-market-expansion-a5-mls-candidate node $T/build-a4c.cjs data/market-candidates/expansion-a5-mls-candidate.json
