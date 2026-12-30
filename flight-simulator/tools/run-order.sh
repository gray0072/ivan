#!/usr/bin/env bash
# All checks of the game without a browser, the independent ones at the same time (about a minute):
#   bash flight-simulator/tools/run-order.sh
# At most three at once (JOBS=n): the machine is shared.
# Prints the lines of a check that failed, FAIL <name>, and ALLDONE at the end; exits 1 when one failed. A check whose
# script does not exist yet is skipped with a line. The screens: tools/ui-shots.js, the scene: tools/scene-shots.js (tools/cdp.js).
cd "$(dirname "$0")/../.." || exit 2
G=flight-simulator
OUT=$(mktemp -d)
trap 'rm -rf "$OUT"' EXIT

# one process parses every script
syntax() { node -e 'const fs=require("fs"),vm=require("vm");let bad=0;for(const f of process.argv.slice(1))try{new vm.Script("(function(){"+fs.readFileSync(f,"utf8").replace(/^#!.*/,"")+"\n})",{filename:f})}catch(e){bad=1;console.log(f+": "+e.message)}console.log(process.argv.length-1+" files");process.exit(bad)' $G/*.js $G/{core,data,sim,render,ui,tools}/*.js $G/sim/steps/*.js; }
# name, the script it needs, the command
check() {
  local name=$1 need=$2; shift 2
  if [ -n "$need" ] && [ ! -f "$need" ]; then echo "skipped $name: no $need"; return; fi
  while [ "$(jobs -rp | wc -l)" -ge "${JOBS:-3}" ]; do wait -n; done
  { "$@" > "$OUT/$name" 2>&1; echo $? > "$OUT/$name.code"; } &
}
check syntax '' syntax
check data $G/tools/data-check.js node $G/tools/data-check.js
check texts $G/tools/texts-check.js node $G/tools/texts-check.js
check shop $G/tools/shop-check.js node $G/tools/shop-check.js
check daily $G/tools/daily-check.js node $G/tools/daily-check.js
check progress $G/tools/progress-check.js node $G/tools/progress-check.js
check stray $G/tools/stray-check.js node $G/tools/stray-check.js
check zfight $G/tools/zfight-check.js node $G/tools/zfight-check.js
check landing $G/tools/landing-check.js node $G/tools/landing-check.js
check i18n tools/i18n-check.js node tools/i18n-check.js $G
check icons tools/icons-build.js node tools/icons-build.js --check $G
check sw tools/sw-build.js node tools/sw-build.js --check
wait
# these two start processes of their own; together they take as long as the longer one
check bot $G/tools/bot.js node $G/tools/bot.js
check endless $G/tools/endless-check.js node $G/tools/endless-check.js
wait

bad=0
for c in "$OUT"/*.code; do
  n=$(basename "$c" .code)
  if [ "$(cat "$c")" = 0 ]; then echo "ok $n: $(tail -1 "$OUT/$n")"; else bad=1; echo "FAIL $n"; tail -25 "$OUT/$n" | sed 's/^/   /'; fi
done
echo ALLDONE
exit $bad
