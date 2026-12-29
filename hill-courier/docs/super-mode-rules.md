# Hill Courier: rules for the session agents

- **Read first:** `AGENTS.md` of the repo, `hill-courier/SPEC.md`, `spec/contracts.md`, `spec/world.md`, and the guides in `docs/` for your area (`code-layout.md` always; `game-ui.md`, `mobile.md`, `languages.md`, `icons.md` for screens; `testing.md` before Chrome).
- **Where:** work only in your own worktree and your own files. Other sessions of the owner work in other folders of this machine on other games: never touch them, never stop a process you did not start.
- **Processors:** the whole project may use 4 logical processors, all agents together. Start every heavy command (node checks, Chrome) as `bash hill-courier/tools/cpu4.sh <command>`. One worker process per agent, one heavy command at a time.
- **Chrome:** `bash hill-courier/tools/cpu4.sh node --experimental-websocket tools/cdp.js <steps.js> <outdir> --port <your port>`, short runs, the outdir in your scratch folder. Look at your PNGs yourself.
- **Contracts are binding.** If one is wrong, make the smallest change, write it into `spec/contracts.md` in the same commit and say it in the report.
- **Code:** plain scripts with globals, a header comment per file, tuning numbers in `constants.js`, no inline CSS or JS. `sim/` stays free of DOM, sound, `Math.random` and `Date`.
- **Texts:** English through `tr()`; Russian and Swedish in the tables.
- **Fun first:** when something in the spec makes the driving worse, say so and propose better.
- **Versions:** do not rebuild `sw.js` or bump `?v`; the coordinator does.
- **Commit:** one subject line "Hill Courier: …", no body, no trailers, no mention of Claude. Only your files by name, never `git add -A`. No push, no merge. No `git stash`.
- **Report:** what is built, decisions, the last line of each check, figures, paths of key PNGs, what is left, what does not work. Never report a check you did not run.
