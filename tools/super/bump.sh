#!/usr/bin/env bash
# Super mode merge helper: after `git merge --no-commit --no-ff <branch>`, bump ?v=N in <folder>/index.html
# for every file of <folder> the branch changed, then rebuild <folder>/sw.js.
# Run from the repo root: bash tools/super/bump.sh <folder> <branch>
# A file the branch ADDED came with ?v=1 and is bumped to 2 here: set it back to 1 by hand, then rerun sw-build.
set -e
DIR=$1; BR=$2; B=$(git merge-base HEAD "$BR")
for f in $(git diff --name-only "$B" "$BR" -- "$DIR" | sed "s#^$DIR/##"); do
  grep -q "\"$f?v=" "$DIR/index.html" || continue
  python - "$DIR/index.html" "$f" <<'PY'
import sys, re
p, f = sys.argv[1], sys.argv[2]
s = open(p, encoding='utf-8').read()
s2 = re.sub(re.escape(f) + r'\?v=(\d+)', lambda m: f + '?v=' + str(int(m.group(1)) + 1), s, count=1)
open(p, 'w', encoding='utf-8', newline='').write(s2)
print(re.search(re.escape(f) + r'\?v=\d+', s2).group(0))
PY
done
node tools/sw-build.js "$DIR" | tail -1
