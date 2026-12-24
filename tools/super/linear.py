#!/usr/bin/env python3
# Rewrite the first-parent history after BASE into a linear chain: each merge commit becomes one plain commit
# with the merge's tree, dates and author, and its message without "merge " after "Kingdoms of Life: ".
# Plain first-parent commits are copied as they are (new parent, same tree, message, author, dates).
# Usage: python linear.py <base> <head>  -> prints the new head sha. Changes no ref.
import os, subprocess, sys

def git(*a, env=None, inp=None):
    return subprocess.run(['git', *a], capture_output=True, check=True, env=env, input=inp).stdout.decode('utf-8')

base, head = sys.argv[1], sys.argv[2]
shas = git('rev-list', '--first-parent', '--reverse', f'{base}..{head}').split()
parent = git('rev-parse', base).strip()
for sha in shas:
    info = git('show', '-s', '--format=%T%x00%P%x00%an%x00%ae%x00%ad%x00%cn%x00%ce%x00%cd%x00%B', '--date=raw', sha)
    tree, parents, an, ae, ad, cn, ce, cd, msg = info.split('\x00', 8)
    if len(parents.split()) > 1:
        assert msg.startswith('Kingdoms of Life: merge '), (sha, msg)
        msg = 'Kingdoms of Life: ' + msg[len('Kingdoms of Life: merge '):]
    env = dict(os.environ, GIT_AUTHOR_NAME=an, GIT_AUTHOR_EMAIL=ae, GIT_AUTHOR_DATE=ad,
               GIT_COMMITTER_NAME=cn, GIT_COMMITTER_EMAIL=ce, GIT_COMMITTER_DATE=cd)
    new = git('commit-tree', tree, '-p', parent, env=env, inp=msg.rstrip('\n').encode('utf-8') + b'\n').strip()
    assert git('rev-parse', new + '^{tree}').strip() == git('rev-parse', sha + '^{tree}').strip()
    parent = new
print(parent)
print(len(shas), 'commits', file=sys.stderr)
