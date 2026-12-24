# Super mode: one coordinator, many session agents, a push after every merge

The super mode is how a big plan (a game's chapters, a list of the owner's notes) is built in one long chat. Claude, in the main chat, is the **coordinator**. It does not write the game's code itself. It writes a task file for each session of the plan, starts **agents in git worktrees** (two to four at a time), merges each finished branch, runs the checks, bumps the versions, **pushes after every merge** and tells the owner in a few lines what is new. It goes on to the next session without waiting for the owner. It was first used for "Kingdoms of Life" chapters 2–5 in December 2026.

## How the owner starts it

The owner writes, for example:

> Работаем в супер режиме по плану `kingdoms-of-life/spec/chapter5.md` › 14 (и `kingdoms-of-life/docs/owner-notes-1.md`).

What has to be in place (the coordinator checks it first and asks only for what is missing):

1. **A plan**, as a file in the repo: a list of sessions, each about 2–2.5 hours of agent work, each with *what to build* and *its checks*. Examples: section 14 of `kingdoms-of-life/spec/chapterN.md` (a design spec written first by a spec agent, with the decisions for the owner and the recommended answers); `kingdoms-of-life/docs/owner-notes-N.md` (the owner's notes in a table, grouped into sessions). A plan that does not exist yet is the first session: a spec agent writes it, the coordinator tells the owner the decisions in Russian and goes on with the recommended answers unless the owner objects.
2. **The project's rules for agents**, one short file every task file points to. For Kingdoms of Life: [kingdoms-of-life/docs/super-mode-rules.md](../kingdoms-of-life/docs/super-mode-rules.md).
3. **One script for the checks** (the project's run order), so a merge is checked in one command. For Kingdoms of Life: `bash kingdoms-of-life/tools/run-order.sh`.
4. **Permission to push** at every merge (the owner says so once at the start; the owner's commit rules still apply: one subject line, no trailers). A permission mode that lets agents run git, node, python and bash without asking (auto mode or allow rules); agents use `isolation: worktree`.
5. **Time**: the owner says how long ("у тебя 5 часов") or "until the plan is done".

## The loop

1. **Find the state.** `git status`, `git worktree list`, `git branch --list "worktree-agent-*"` (a branch left by a stopped session: merge it if its last commit is a finished session, else delete it), the status lines of the plan file. Pick the next sessions that are not built.
2. **Write a task file per session** in the scratchpad (`p14c.md` and so on), then start the agent with only: "Read your task in `<absolute path>` and do it." (subagent `general-purpose`, model `opus`, `isolation: worktree`, `run_in_background: true`). A task file says:
   - who it is ("You are session 14c of … chapter 5"), and the rules file to read first;
   - **which sessions run in parallel and what it must not touch**; edits of shared files only additive;
   - the plan row to build, with the decisions taken (as recommended unless the owner said otherwise) and the "as built" items of the sessions before it;
   - the build list in a few lines, small fixes passed on from earlier reports or screenshots;
   - the checks at the end: the run order, the session's own checks, the bot tables of earlier chapters unchanged, real-tap shots at the phone sizes in every language added to the shots tools with 0 problems, **its own cdp port** (9341 and up, one per agent);
   - the docs to update, the commit (one subject line, in the worktree, not pushed), what not to do (bump `?v`, rebuild `sw.js`, edit the main status line), the time budget, the report.
3. **Run sessions in parallel only when their files do not overlap much** (two to four agents). An agent's worktree is made from the current `HEAD`: **commit the merge an agent depends on before starting it.** A session that depends on another one waits for its merge.
4. **When an agent reports**, merge its branch (below), read its report, look at two or three of its key PNGs yourself, fix small things on the spot or pass them into the next task file, push, and write the owner a short status in Russian: what was merged, what was found, what runs now.
5. **When the owner sends notes** in the middle, do not stop: write them into a notes file in the repo (a table: note, what to build, session, state), group them into sessions, tell the owner the grouping, and start the sessions that do not clash with the running ones.
6. **At the end** (time is up or the plan is done): a short report in Russian with what is done, what is still out and why, and "Task is done".

## The merge

From the repo root, for a branch `worktree-agent-<id>` of a project folder `<dir>`:

```bash
git merge --squash worktree-agent-<id>               # the owner wants a linear history: one commit per session, no merge commits
git diff --name-only --diff-filter=U                  # the conflicts
```

Resolve each conflict by its kind:

| File | How |
|---|---|
| language tables `data/lang-*.js` | `python tools/super/langfix.py <files>`: ours, then theirs, the comma added; it prints keys now defined twice — delete one of each by hand (keep the better translation) |
| lists that both sides only added to (shot lists, spec tables, `code.md` rows, plan entries) | `git checkout -q --conflict=diff3 <files>` then `python tools/super/both.py <files>`; check the order of plan entries and the blank lines between them |
| one long line both changed in different places | `git checkout -q --conflict=diff3 <files>` then `python tools/super/m3b.py <files>` |
| a spec's status line ("sessions 14a–14c are built …; 14d–14h are not") | rewrite it by a small Python script from both sides; never leave "14c and 14b–14h" |
| `index.html` script lines | keep ours (the higher `?v`), add theirs' new lines |
| code both sides changed | read both and merge by hand |

Then:

```bash
bash tools/super/bump.sh <dir> worktree-agent-<id>      # bumps ?v of every file the branch changed, rebuilds sw.js
# a file the branch added was bumped from ?v=1 to 2: set it back to 1, run node tools/sw-build.js <dir> again
# add the session's line to the main status line of <dir>/SPEC.md (a small Python replace)
git add <dir> (and the root files the session changed: README*.md, assets/gallery-lang.js, index.html)
bash <dir>/tools/run-order.sh > <scratchpad>/chk.txt 2>&1     # in the background; read every line
git commit -m "<Project>: session <id> - <what>"      # one subject line: what the session built
git push
git worktree remove .claude/worktrees/agent-<id> --force
git branch -D worktree-agent-<id>
```

- **Linear history.** Merge with `--squash`, never with a merge commit. While `bash <dir>/tools/run-order.sh` still runs in the main tree, do the next merge in a second worktree (`git worktree add ../<repo>-merge HEAD --detach`, merge, check, commit there, then `git merge --ff-only <sha>` in the main tree), so the checks never read half-merged files. If merge commits got in anyway, `tools/super/linear.py <base> <head>` turns the first-parent history after `<base>` into one plain commit per merge with the same trees; keep a `backup/…` branch and push with `--force-with-lease` only when the owner asks.
- **Never `git add -A`.** Stage the project folder and the named root files only; files of other people stay untracked.
- When a root file the gallery loads changes (`assets/gallery-lang.js`), bump its `?v` in the root `index.html`.
- **Two sessions changed the bot or a rule:** run the bot's quick table on the merged code and on each branch alone (`git archive <commit> <dir> tools | tar -x -C <scratchpad>/base`, run both, diff the tables) to see which change moved which row.
- If `sw-build --check` says OUT OF DATE after a late edit, run `node tools/sw-build.js <dir>` again before the commit.

## Talking to the owner

- In Russian, simple words, short. After each merge: what the child will now see, the numbers that matter (bot rows, checks), what runs now. No code details unless asked.
- Decisions: list each with the recommended answer and say "if you disagree, say so before session X"; then go on with the recommended answers.
- A message the owner sends in the middle is read at once; notes go into the notes file; a question is answered.

## Lessons learned

- A **status line** merged by git as text gives nonsense; always rewrite it.
- **Two agents may add the same language key** with different translations; langfix prints it — keep one.
- `i18n-check` does not see `tr(cond ? 'a' : 'b')`: tell agents to write two `tr()` calls.
- Python on Windows prints `₂` only with `PYTHONIOENCODING=utf-8`.
- A shell `cd` into a worktree can stay for the next command: use absolute paths.
- `both.py` must keep line ends (an older version glued two `<script>` lines into one).
- `both.py` keeps both sides even when both changed the same base line (two sessions each appended a file to one list line): the result has the old and the new line and does not parse. The run order's first step (`syntax`) prints `FAIL: syntax <file>` for this; keep only the newer line. Look at such hunks in `.md` files by eye.
- A check that exits with an error prints only Node's last lines; the run order now adds `FAIL: exit N`, so grep its output for `FAIL`, not only for `ok`.
- Two sessions that each append a new function at the same place (two `SHOTS_PART` parts at the end of `tools/shots.js`): git lines up the two functions' common tail (`}` of the loops, the last `await ev(...)`), so a plain "keep both sides" loses the first function's end, or mixes the bodies. Fix: take ours (`git show HEAD:<file> > <file>`), get theirs' added lines with `git diff -U0 $(git merge-base HEAD <branch>) <branch> -- <file>` and insert each hunk by hand; `node --check <file>`.
- An agent can stop "waiting on its own background work"; its real report comes later — wait for it, do not start a second copy.
- A mechanic that never decides a win teaches nothing (the bot shows it: chapter 4's "thirsty" profile won like the careful one); give the next spec agent such lessons in its task file.
- Look at the screenshots yourself after each merge: small things (a double title, a lowercase name, a wrong gender form) are cheapest to fix in the next task file.
