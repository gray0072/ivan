#!/usr/bin/env bash
# Every check of City Builder in one go (the super mode coordinator runs it after each merge, an agent before its commit).
# The checks do not depend on each other: they run at the same time, JOBS (default 6) at once, each into its own file;
# the output is then printed check by check, always in the same order: the last lines of each, "FAIL: exit N" for one that
# exits with an error, and ALLDONE at the end.
# Run from anywhere: bash city-builder/tools/run-order.sh [--no-sw]
# Every city-builder/tools/*-check.js that runs in plain Node is picked up by itself; a steps file for tools/cdp.js
# (perf-check.js, *-shots.js) is run by hand. --no-sw skips sw.js (in a worktree the coordinator rebuilds it).
cd "$(dirname "$0")/../.."
G=city-builder
JOBS=${JOBS:-6}
T=$(mktemp -d)
n=0
run(){ # starts a check in the background, waiting for a free place first
  while [ "$(jobs -rp | wc -l)" -ge "$JOBS" ]; do wait -n; done
  n=$((n + 1)); local o; o="$T/$(printf %03d $n)"
  echo "== $*" > "$o.name"
  ( s=$SECONDS; node "$@" > "$o.out" 2>&1; echo "$? $((SECONDS - s))" > "$o.code" ) &
}
for f in $G/tools/*-check.js; do
  [ -e "$f" ] || continue
  grep -q 'module.exports = async ({' "$f" && continue
  [ "$f" = $G/tools/recover-check.js ] && continue
  run "$f"
done
run tools/i18n-check.js $G
run tools/icons-build.js $G --check
[ "$1" = "--no-sw" ] || run tools/sw-build.js $G --check
run tools/readme-games.js --check
echo "== syntax"
node -e "const fs=require('fs'),vm=require('vm');let n=0;for(const f of process.argv.slice(1)){const s=fs.readFileSync(f,'utf8').replace(/^#!.*/,'');try{new vm.Script('(async function(){'+s+'\n})',{filename:f})}catch(e){console.log('FAIL: syntax '+f+': '+e.message)}n++}console.log('syntax: '+n+' files')" $(find $G -name '*.js')
wait
# the towns of recover-check.js are played in JOBS processes of its own: after the others, so there are never more
run $G/tools/recover-check.js --jobs "$JOBS"
wait
for f in "$T"/*.name; do
  o="${f%.name}"; read -r c s < "$o.code"
  echo "$(cat "$f") (${s}s)"; tail -3 "$o.out"
  [ "$c" -ne 0 ] && { echo "FAIL: exit $c"; grep -m8 -E 'FAIL|Error' "$o.out"; }
done
rm -rf "$T"
echo ALLDONE
