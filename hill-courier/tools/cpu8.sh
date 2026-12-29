#!/usr/bin/env bash
# The old name, still used by the sessions 1a-1c: the limit is 4 processors now, see cpu4.sh.
exec bash "$(dirname "$0")/cpu4.sh" "$@"
