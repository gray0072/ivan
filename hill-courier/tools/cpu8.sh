#!/usr/bin/env bash
# Runs a command bound to logical processors 0-7 at a lower priority, with all its children (node workers, Chrome).
# The owner's limit: Hill Courier's work uses at most 8 processors, all agents together.
# Usage: bash hill-courier/tools/cpu8.sh node hill-courier/tools/balance.js --quick
pid=$(cat /proc/$$/winpid 2>/dev/null)
if [ -n "$pid" ]; then
  powershell.exe -NoProfile -Command "\$p=Get-Process -Id $pid; \$p.ProcessorAffinity=255; \$p.PriorityClass='BelowNormal'" || { echo "cpu8: could not set the limit" >&2; exit 1; }
fi
"$@"
