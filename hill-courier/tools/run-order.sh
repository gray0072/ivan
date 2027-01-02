#!/usr/bin/env bash
# Hill Courier — all checks of spec/plan.md, for the coordinator after each merge. The checks do not depend on each other and
# run at the same time; cpu4.sh keeps them together on 4 processors (balance.js uses 2 workers, the others 1). A check whose
# file is not there yet prints SKIP. Prints the last lines of each check, FAIL lines, and ALLDONE at the end; exit code 1 when one failed.
# Usage, from anywhere: bash hill-courier/tools/cpu4.sh bash hill-courier/tools/run-order.sh   (a few minutes; the balance is the full one, it is remembered while sim/ and data/ do not change)
cd "$(dirname "$0")/../.." || exit 2
H=hill-courier; bad=0; n=0; dir=$(mktemp -d); pids=(); names=()
run() { # run <file that must exist> <command...>: starts it, its output is printed later in this order
  local need=$1; shift
  if [ ! -e "$need" ]; then names[n]="SKIP $need does not exist yet"; pids[n]=0; else names[n]="$*"; "$@" > "$dir/$n" 2>&1 & pids[n]=$!; fi
  n=$((n + 1))
}
syntax() { node -e "const fs=require('fs'),vm=require('vm');let n=0,bad=0;for(const f of process.argv.slice(1)){n++;try{new vm.Script('(function(){'+fs.readFileSync(f,'utf8').replace(/^#!.*/,'')+'\n})',{filename:f})}catch(e){bad++;console.log('FAIL: syntax '+f+': '+e.message)}}console.log('syntax: '+n+' files');process.exit(bad?1:0)" $(find $H -name '*.js'); }
run $H/constants.js syntax
run $H/tools/sim-check.js node $H/tools/sim-check.js '-time of a frame'
run $H/tools/feel.js node $H/tools/feel.js
run $H/tools/balance.js node $H/tools/balance.js
run $H/tools/render-check.js node $H/tools/render-check.js
run $H/tools/camera-check.js node $H/tools/camera-check.js
run $H/data/lang-ru.js node tools/i18n-check.js $H
run $H/tools/texts-check.js node $H/tools/texts-check.js
run $H/tools/gauges-check.js node $H/tools/gauges-check.js 32
run $H/tools/coins-check.js node $H/tools/coins-check.js
run $H/tools/special-check.js node $H/tools/special-check.js --n 60
run $H/data/icons.js node tools/icons-build.js $H --check
run $H/sw.js node tools/sw-build.js $H --check
if grep -q 'href="hill-courier/' index.html; then run tools/readme-games.js node tools/readme-games.js --check; else run "the gallery card"; fi
show() { # prints check i when it is done
  local i=$1
  echo "== ${names[i]}"
  [ "${pids[i]}" = 0 ] && return
  wait "${pids[i]}"; local c=$?
  grep -E '^FAIL' "$dir/$i" | head -20; tail -2 "$dir/$i"
  if [ $c -ne 0 ]; then echo "FAIL: exit $c"; bad=1; fi
}
for ((i = 0; i < n; i++)); do show $i; done
# measurements of time run alone, when everything else is done
run $H/tools/sim-check.js node $H/tools/sim-check.js 'time of a frame'; show $((n - 1))
rm -rf "$dir"
[ $bad -eq 0 ] && echo "ALLDONE: OK" || echo "ALLDONE: something FAILED"
exit $bad
