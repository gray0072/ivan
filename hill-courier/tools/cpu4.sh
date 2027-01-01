#!/usr/bin/env bash
# Runs a command bound to logical processors 12-15, with all its children (node workers, Chrome). Normal priority: at a lower one it got
# almost no time while another session of the owner used the whole computer; the four processors are the limit.
# The owner's limit: Hill Courier's work uses at most 4 processors, all agents together.
# Every session must use the same four. 0-3 were taken by another project of the owner, so it is 12-15; to change them, change the mask here for all.
# Usage: bash hill-courier/tools/cpu4.sh node hill-courier/tools/balance.js --quick
pid=$(cat /proc/$$/winpid 2>/dev/null)
[ -n "$pid" ] || { echo "cpu4: no Windows process id, the limit is not set" >&2; exit 1; }
powershell.exe -NoProfile -Command "\$ErrorActionPreference='Stop'; \$p=Get-Process -Id $pid; \$p.ProcessorAffinity=61440" || { echo "cpu4: could not set the limit" >&2; exit 1; }
"$@"
