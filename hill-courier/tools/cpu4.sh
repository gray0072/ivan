#!/usr/bin/env bash
# Runs a command bound to logical processors 0-3 at a lower priority, with all its children (node workers, Chrome).
# The owner's limit: Hill Courier's work uses at most 4 processors, all agents together.
# Usage: bash hill-courier/tools/cpu4.sh node hill-courier/tools/balance.js --quick
pid=$(cat /proc/$$/winpid 2>/dev/null)
[ -n "$pid" ] || { echo "cpu4: no Windows process id, the limit is not set" >&2; exit 1; }
powershell.exe -NoProfile -Command "\$ErrorActionPreference='Stop'; \$p=Get-Process -Id $pid; \$p.ProcessorAffinity=15; \$p.PriorityClass='BelowNormal'" || { echo "cpu4: could not set the limit" >&2; exit 1; }
"$@"
