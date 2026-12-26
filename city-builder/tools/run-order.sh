#!/usr/bin/env bash
# Every check of City Builder in one go (the super mode coordinator runs it after each merge, an agent before its commit).
# Prints the last lines of each check and ALLDONE at the end; a check that exits with an error prints FAIL: exit N.
# Run from anywhere: bash city-builder/tools/run-order.sh [--no-sw]
# Every city-builder/tools/*-check.js that runs in plain Node is picked up by itself; a steps file for tools/cdp.js
# (perf-check.js, *-shots.js) is run by hand. --no-sw skips sw.js (in a worktree the coordinator rebuilds it).
cd "$(dirname "$0")/../.."
G=city-builder
T=$(mktemp)
run(){ echo "== $*"; node "$@" > "$T" 2>&1; c=$?; tail -3 "$T"; [ $c -ne 0 ] && { echo "FAIL: exit $c"; grep -m8 -E 'FAIL|Error' "$T"; }; }
echo "== syntax"
node -e "const fs=require('fs'),vm=require('vm');let n=0;for(const f of process.argv.slice(1)){const s=fs.readFileSync(f,'utf8').replace(/^#!.*/,'');try{new vm.Script('(async function(){'+s+'\n})',{filename:f})}catch(e){console.log('FAIL: syntax '+f+': '+e.message)}n++}console.log('syntax: '+n+' files')" $(find $G -name '*.js')
for f in $G/tools/*-check.js; do
  [ -e "$f" ] || continue
  grep -q 'module.exports = async ({' "$f" && continue
  run "$f"
done
run tools/i18n-check.js $G
run tools/icons-build.js $G --check
[ "$1" = "--no-sw" ] || run tools/sw-build.js $G --check
run tools/readme-games.js --check
rm -f "$T"
echo ALLDONE
