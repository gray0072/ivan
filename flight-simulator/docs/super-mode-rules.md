# Rules for the agents building this game

- **The game:** Aeropilot, folder `flight-simulator`, for a child of 8+ (the owner's son is 10) and adults; phone in landscape first (873 × 393), then the keyboard. Read first: the repo's `AGENTS.md`, then `flight-simulator/SPEC.md`, `spec/missions.md`, `spec/code.md`, then the code of `sim/` and `data/`; then the guides of `docs/` your task names.
- **First step in your worktree:** `git log -1 --oneline` must be the commit your task names; if not, `git reset --hard <that commit>` (only in your own new worktree). Never touch another worktree or the main checkout `D:\Projects\my\ivan`.
- **CPU:** the whole session has 4 cores for all agents: one heavy process of yours at a time; stop what you start. `tools/bot.js` runs several short children: run it with `--mission` while you work and in full only at the end.
- **Fast commands:** a check takes under a minute; independent checks run at the same time in one call. Chrome runs are one at a time for the whole machine (`tools/cdp.js` waits for its lock, other projects use it too): put them in the background and go on; keep a run under 60 s; take many shots in one run.
- **Module borders:** only the files your task gives you. `sim/` has no DOM, drawing or sound; `render/` and `ui/` never change `G`, `P`, `targets` and the rest (the UI writes only `CTRL` and calls `Mission.start` and the like). Something you need from another module: use what `spec/code.md` says; if it is missing, add the smallest thing to it and name it in the report.
- **Numbers** go into `constants.js` in a block of your own; no magic numbers in the logic. Every file starts with a header comment. Plain scripts, no modules, no build. A new file gets its `<script>` line in `index.html` with `?v=1` in the right group. Do not bump other `?v`, do not build `sw.js`.
- **Texts:** English in the code through `tr('…')` (two calls, not `tr(a ? 'x' : 'y')`), short, simple, kind, funny when it can be. Arrows and emoji: `docs/icons.md`.
- **Seeded randomness** (`rnd`, `rand`) in `sim/`; `Math.random` only in `render/` and `ui/`.
- **Commit** in your worktree: one subject line "Flight Simulator: …", no body, no trailers, no mention of Claude; `git add` your files by name. Do not push.
- **Few things done well** beat many half done. Look at your own screenshots and be hard on them.
- **Report:** what was built, what was decided where the spec was open, the last line of each check, absolute paths of the key screenshots, what is left.
