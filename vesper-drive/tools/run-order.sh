#!/usr/bin/env bash
# Vesper Drive — all Node checks, for the coordinator after each merge. They do not depend on each other and run two at a time, feel.js
# (it has a stopwatch) alone at the end; cpu4.sh keeps them on 4 processors. A check whose file is not there yet prints SKIP. Prints the seconds, the FAIL lines and the last lines
# of each check, and ALLDONE at the end; exit code 1 when one failed. No browser, no sound.
# Usage, from anywhere: bash vesper-drive/tools/cpu4.sh bash vesper-drive/tools/run-order.sh   (about a minute)
cd "$(dirname "$0")/../.." || exit 2
V=vesper-drive; bad=0; n=0; dir=$(mktemp -d); pids=(); names=()
run() { # run <file that must exist> <command...>: waits for a free place, starts it; its output is printed later in this order
  local need=$1; shift
  if [ ! -e "$need" ]; then names[n]="SKIP $need does not exist yet"; pids[n]=0; n=$((n + 1)); return; fi
  while [ "$(jobs -rp | wc -l)" -ge 2 ]; do sleep 0.2; done
  names[n]="$*"; ( s=$(date +%s); "$@" > "$dir/$n" 2>&1; c=$?; echo $(($(date +%s) - s)) > "$dir/$n.s"; echo $c > "$dir/$n.c" ) & pids[n]=$!
  n=$((n + 1))
}
syntax() { node -e "const fs=require('fs'),vm=require('vm');let n=0,bad=0;for(const f of process.argv.slice(1)){n++;try{new vm.Script('(function(){'+fs.readFileSync(f,'utf8').replace(/^#!.*/,'')+'\n})',{filename:f})}catch(e){bad++;console.log('FAIL: syntax '+f+': '+e.message)}}console.log('syntax: '+n+' files');process.exit(bad?1:0)" $(find $V -name '*.js'); }
run $V/constants.js syntax
run $V/tools/races-check.js node $V/tools/races-check.js
run $V/tools/city-check.js node $V/tools/city-check.js
run $V/tools/wild.js node $V/tools/wild.js
run $V/tools/bots-check.js node $V/tools/bots-check.js
run $V/tools/career-check.js node $V/tools/career-check.js
run $V/tools/story-check.js node $V/tools/story-check.js
wait                                                            # feel.js measures the time of a step: alone, when the others are done
run $V/tools/feel.js node $V/tools/feel.js
for ((i = 0; i < n; i++)); do
  echo "== ${names[i]}"
  [ "${pids[i]}" = 0 ] && continue
  while [ ! -s "$dir/$i.c" ]; do sleep 0.2; done; c=$(cat "$dir/$i.c")
  echo "   $(cat "$dir/$i.s") s"; grep -E '^FAIL' "$dir/$i" | head -20; tail -2 "$dir/$i"
  if [ $c -ne 0 ]; then echo "FAIL: exit $c"; bad=1; fi
done
rm -rf "$dir"
[ $bad -eq 0 ] && echo "ALLDONE: OK" || echo "ALLDONE: something FAILED"
exit $bad
