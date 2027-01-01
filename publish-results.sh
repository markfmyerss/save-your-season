#!/usr/bin/env bash
# Commits changed result files, pushes them and rebuilds the site once.
# Only the files named here are committed; anything else in the checkout stays out.
set -euo pipefail
FILES=(league-data.js player-stats-data.json la-liga-data.js la-liga-match-details.json la-liga-career-data.js
  continental-league-data.js second-tier-data.js background-league-data.js mls-data.js pinned-cup-data.js)
git reset -q
git add -- "${FILES[@]}"
if git diff --cached --quiet; then echo "No new results."; exit 0; fi
git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
git commit -q -m 'Refresh live league results'
for attempt in 1 2 3; do
  git pull -q --rebase --autostash
  if git push -q; then
    gh api --method POST "repos/$GITHUB_REPOSITORY/pages/builds" > /dev/null
    echo "Published new results."; exit 0
  fi
  echo "Someone else pushed first; trying again ($attempt)."
done
echo "::error::New results could not be pushed."; exit 1
