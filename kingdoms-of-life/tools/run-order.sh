#!/usr/bin/env bash
# The run order of spec/tech.md in one go (used by the super mode coordinator after each merge).
# Prints the last lines of each check and ALLDONE at the end; read every line for FAIL / OUT OF DATE (a check that exits with an error prints FAIL: exit N).
# Run from the repo root: bash kingdoms-of-life/tools/run-order.sh > out.txt 2>&1   (about 15 minutes)
# Not included (run them when a change needs them): bot.js, mistakes-check.js, quests-check.js --chN,
# economy-check.js --chN, sound-check.js, cloud-browser.js, shots.js, overlap-shots.js.
cd "$(dirname "$0")/../.."
K=kingdoms-of-life/tools
run(){ echo "== $*"; node "$@" > /tmp/ro.$$ 2>&1; c=$?; tail -2 /tmp/ro.$$; [ $c -ne 0 ] && { echo "FAIL: exit $c"; grep -m3 -E 'Error|^\s+at ' /tmp/ro.$$; }; rm -f /tmp/ro.$$; }
# a merge can break a file's syntax (two sides of one list line kept): check every script first
echo "== syntax"; node -e "const fs=require('fs'),vm=require('vm');let n=0;for(const f of process.argv.slice(1)){let s=fs.readFileSync(f,'utf8').replace(/^#!.*/,'');try{new vm.Script('(function(){'+s+'\n})',{filename:f})}catch(e){console.log('FAIL: syntax '+f+': '+e.message)}n++}console.log('syntax: '+n+' files')" $(git ls-files 'kingdoms-of-life/*.js')
run $K/data-check.js; run $K/map-check.js; run $K/economy-check.js; run $K/blueprint-check.js
run $K/battle-check.js --quiet; run $K/evolution-check.js; run $K/chapter-check.js; run $K/ui-check.js
run $K/cloud-check.js
run $K/newbie-check.js; run $K/quests-check.js --ch2
run tools/i18n-check.js kingdoms-of-life; run tools/icons-build.js kingdoms-of-life --check
run tools/sw-build.js kingdoms-of-life --check; run tools/readme-games.js --check
echo ALLDONE
