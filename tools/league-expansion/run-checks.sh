#!/usr/bin/env bash
# Run the release checks. Needs a full clone (git history), Node 22 and, for
# "browser", Python Playwright with Chromium.
#   run-checks.sh quick|long|browser|all [log file]
# quick: every ordinary verifier (about 10 minutes). long: full-season comparisons
# with older main (about 15 minutes). Older main copies go to $BASE.
set -u
cd "$(dirname "$0")/../.."
mode=${1:-quick}; log=${2:-${TMPDIR:-/tmp}/sys-checks-$mode.log}; BASE=${BASE:-${TMPDIR:-/tmp}/sys-baselines}
T=tools/league-expansion; failed=0; : > "$log"; mkdir -p "$BASE"
case $mode in quick|long|browser|all) ;; *) echo "Usage: $0 quick|long|browser|all [log file]"; exit 2;; esac
baseline(){ # name commit [data]: an older main; "data" adds today's data and the position fix
  [ -d "$BASE/$1" ] || { git worktree prune; git worktree add -q --detach "$BASE/$1" "$2" || exit 2; }
  if [ "${3:-}" = data ]; then
    git -C "$BASE/$1" checkout -q -f "$2"
    for f in "$BASE/$1"/*-data.js; do cp "$(basename "$f")" "$f"; done
    node $T/overlay-position-fix.cjs "$BASE/$1" >/dev/null || exit 2
  fi
}
run(){
  local out code; out=$("$@" 2>&1); code=$?
  if [ $code -eq 0 ]; then echo "PASS ${*:2}" >> "$log"; else failed=$((failed+1)); { echo "FAIL ${*:2}"; echo "$out" | tail -15 | cut -c1-400; } >> "$log"; echo "FAIL ${*:2}"; fi
}
baseline published 0ac8b8bd1680d3e4c79a5113fb26a20afda69260
baseline pre-expansion 716a60c476ed83b6ee8df5d26beaaad21d5f7319
if [ $mode = quick ] || [ $mode = all ]; then
  for f in verify-*.mjs verify-*.cjs tools/verify-career-settings.cjs $T/verify-*.mjs $T/verify-*.cjs; do
    case $f in
      # The first two are not stand-alone tests; the rest need arguments and run below or under "long".
      verify-live-data.mjs|verify-career-runtime.cjs|*/verify-expansion-publication.cjs|*/verify-pinned-careers.cjs|*/verify-background-leagues.cjs|*/verify-mls.cjs|*/verify-release.cjs|*/verify-expansion-branding.cjs) ;;
      *) run node "$f";;
    esac
  done
  run node $T/verify-expansion-branding.cjs "$BASE/published"
  run node $T/verify-release.cjs "$BASE/pre-expansion"
  run node $T/build-boundary-squads.cjs --check
  run node $T/build-pinned-additions.cjs --check
  run python3 tools/verify-weekly-retry.py
fi
if [ $mode != quick ]; then
  baseline before-b2 0bcd2ce65c473baac0ca7d80b362980ee8241131 data
  baseline before-mls 46db040 data
  baseline before-c1 269c1aaada991d427bf58f4efee330887c396669 data
fi
if [ $mode = long ] || [ $mode = all ]; then
  run node $T/verify-background-leagues.cjs "$BASE/before-b2"
  run node $T/verify-mls.cjs "$BASE/before-mls"
  run node $T/verify-pinned-careers.cjs "$BASE/before-c1" --seasons=1
fi
if [ $mode = browser ] || [ $mode = all ]; then
  run python3 $T/verify-release-browser.py "$BASE/pre-expansion" .
  run python3 $T/verify-background-leagues-browser.py "$BASE/before-b2" .
  run python3 $T/verify-mls-browser.py "$BASE/before-mls" .
  run python3 $T/verify-pinned-browser.py "$BASE/before-c1" .
fi
echo "$(grep -c '^PASS' "$log") passed, $failed failed. Log: $log"
[ $failed -eq 0 ]
