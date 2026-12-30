# Vesper Drive: rules for the session agents

- **Read first:** `AGENTS.md` of the repo, `vesper-drive/SPEC.md`, `spec/contracts.md`, `spec/world.md`, `docs/code-layout.md`; for screens also `docs/game-ui.md`, `mobile.md`, `languages.md`, `icons.md`; before Chrome `docs/testing.md`.
- **Original work only.** No real makes, logos, places, songs, and nothing copied from another racing game: names, menus, liveries, characters, tracks, maps.
- **Where:** only your own worktree and your own files. Check that your branch contains the commit named in your task; if not, `git reset --hard vesper-super` in your fresh worktree. Other sessions work on other games on this machine: never touch their files or processes, stop only what you started. No `git stash`.
- **Processors:** the project may use 4 logical processors, all agents together. Start every heavy command as `bash vesper-drive/tools/cpu4.sh <command>`.
- **Silence:** no test may make a sound. Chrome runs only through `tools/cdp.js` (it mutes); never open a visible browser.
- **Chrome:** `bash vesper-drive/tools/cpu4.sh node --experimental-websocket tools/cdp.js <steps.js> <outdir> --port <yours> --wait 1800`, in the background. One Chrome at a time on this machine: collect what you want to see, take it in one run of about a minute, and go on with other work while it waits. Never bypass the lock.
- **Checks are quick:** a check you write ends in about a minute; split independent parts and run them at the same time (at most 2 processes per agent). Do not drop a check to save time.
- **Code:** plain scripts with globals, `'use strict'`, a header comment per file, tuning numbers in `constants.js`, no inline CSS or JS. `sim/` has no DOM, no THREE, no sound, no `Math.random`, no `Date`.
- **Contracts are binding.** If one is wrong, make the smallest change, write it into `spec/contracts.md` in the same commit and say it in the report.
- **Texts:** English through `tr()`; Russian and Swedish in the tables.
- **Versions:** do not rebuild `sw.js` or bump `?v`; new files get `?v=1`.
- **Commit:** one subject line "Vesper Drive: session <id> - …", no body, no trailers, no mention of Claude. Your files by name, never `git add -A`. No push, no merge.
- **Report** (short): what is built, decisions, the last line of each check, figures, absolute paths of 3–6 key PNGs, what is left or does not work. Never report a check you did not run.
