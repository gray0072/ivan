#!/usr/bin/env bash
# Runs a command bound to logical processors 16-19 at a lower priority, with all its children (node workers, Chrome).
# The owner's limit: Vesper Drive's work uses at most 4 processors, all agents together.
# Every session must use the same four. Other projects of the owner use 0-3 and 12-15, so it is 16-19; to change them, change the mask here for all.
# Usage: bash vesper-drive/tools/cpu4.sh node vesper-drive/tools/balance.js --quick
pid=$(cat /proc/$$/winpid 2>/dev/null)
[ -n "$pid" ] || { echo "cpu4: no Windows process id, the limit is not set" >&2; exit 1; }
powershell.exe -NoProfile -Command "\$ErrorActionPreference='Stop'; \$p=Get-Process -Id $pid; \$p.ProcessorAffinity=983040; \$p.PriorityClass='BelowNormal'" || { echo "cpu4: could not set the limit" >&2; exit 1; }
"$@"
