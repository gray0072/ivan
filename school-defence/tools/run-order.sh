#!/usr/bin/env bash
# All checks of School Defence in one go (used by the coordinator after each merge; a session before its commit).
# The checks do not depend on each other and run at the same time; the results are printed in a fixed order: the last
# line of each check with its seconds, then ALLDONE. Read every line for FAIL (a check that exits with an error prints
# FAIL: exit N). A check whose files do not exist yet is skipped.
# Run from anywhere: bash school-defence/tools/run-order.sh > out.txt 2>&1
# The long ones are sim-check.js and day-bot.js, each with 6-7 processes of its own.
# Not included: day-bot.js --margin (how far each day is from its edge), the browser checks.
cd "$(dirname "$0")/../.."
G=school-defence
O=$(mktemp -d)
N=0
run(){ # starts one check in the background; its output waits in a file until the end
  N=$((N + 1)); local f="$O/$(printf %02d $N)"
  [ -f "$1" ] || { echo "== $1: skipped, not there yet" > "$f"; return; }
  ( s=$SECONDS; node "$@" > "$f.out" 2>&1; c=$?
    { echo "== $* ($((SECONDS - s)) s)"; grep -E 'FAIL|missing in|^in |OUT OF DATE' "$f.out" | head -20; tail -1 "$f.out"
      [ $c -ne 0 ] && { echo "FAIL: exit $c ($1)"; grep -m3 -E 'Error|^\s+at ' "$f.out"; }; } > "$f" ) &
}
# a merge can break a file's syntax (two sides of one list line kept): check every script first
echo "== syntax"; node -e "const fs=require('fs'),vm=require('vm');let n=0;for(const f of process.argv.slice(1)){let s=fs.readFileSync(f,'utf8').replace(/^#!.*/,'');try{new vm.Script('(function(){'+s+'\n})',{filename:f})}catch(e){console.log('FAIL: syntax '+f+': '+e.message)}n++}console.log('syntax: '+n+' files')" $(find $G -name '*.js')
run $G/tools/texts-check.js
run $G/tools/names-check.js
run $G/tools/jokes-check.js
run $G/tools/advice-check.js
run $G/tools/sim-check.js
run $G/tools/day-bot.js --check
run tools/i18n-check.js $G
if [ -f $G/index.html ]; then
  run tools/icons-build.js $G --check
  [ -f $G/sw.js ] && run tools/sw-build.js $G --check
fi
wait
for f in "$O"/[0-9][0-9]; do cat "$f"; done
rm -rf "$O"
echo ALLDONE
