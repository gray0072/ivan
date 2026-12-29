# School Defence: rules for the agents of the super mode

> Read by every session agent the coordinator starts in [super mode](../../docs/super-mode.md). Keep it short and true.

- **Game:** "School Defence", folder `school-defence`: a lane tower defence for a child of 8–12 (the owner's son is 10) and an adult. 30 days, zombies come from the right to the school on the left, pupils build posts from school things, a tap on a zombie throws the hero's stone. A funny cartoon, never scary: no blood, nobody is killed, zombies are knocked out (stunned). Phone landscape first: 873 × 393, also 740 × 360 and 1024 × 600, and a desktop 1366 × 768.
- **Read first:** the repo's `AGENTS.md`, `school-defence/SPEC.md`, `spec/contracts.md`, your row of `spec/plan.md`; `docs/code-layout.md`; then the repo's guide of your area (`docs/game-ui.md`, `docs/mobile.md`, `docs/icons.md`, `docs/languages.md`, `docs/pwa.md`, `docs/testing.md`).
- **The contracts are frozen** while sessions run (see the head of `spec/contracts.md`).
- **Your files:** touch only what your task file names. Shared files (`index.html`, `styles.css`, `constants.js`, `data/lang-*.js`) only additively, in your section. Files of parallel sessions are read-only.
- **Numbers** of the rules live in `constants.js` and `data/`, never in logic files or texts.
- **Texts:** simple English through `tr()`, with Russian and Swedish added in the same change. Never the hero's gender. Russian: «оглушён», «зомби», никогда «убит». `node tools/i18n-check.js school-defence` must be clean for your texts; texts in `data/` it cannot see are checked by `school-defence/tools/texts-check.js` (once it exists).
- **Browser checks:** `node --experimental-websocket tools/cdp.js <steps.js> <outdir> --port <your port>`; one run at a time, short. Use real taps. Read your own PNGs: no cut text, no overlaps, tap targets at least 40 px, no page errors.
- **Performance:** the reference phone is a Poco X3 Pro, 60 fps with 40 zombies; cache what does not move.
- **Worktree:** first check that `git log -1` is the commit your task names. Do not bump `?v=N` of existing files and do not rebuild `sw.js` (the coordinator does it at the merge; a new file gets `?v=1`). Do not edit the status line of `SPEC.md`. Stop only programs you started.
- **Checks before the commit:** `bash school-defence/tools/run-order.sh` (once it exists) and those of your task.
- **Time of the checks:** run all of them, as often as before, but never one after another when they do not depend on each other: `run-order.sh` starts them together. Split a long one of your own into parts (days, seeds, screens) over 4–6 processes, not more: other agents use the same computer. A script you write to check or measure something ends in about a minute, unless a reliable answer needs longer (say so in its header). Browser runs stay one at a time (the lock of `tools/cdp.js`): use its `tab()` for parts that can go together.
- **Docs:** a rule or a number you had to change goes into `SPEC.md` in the same change (not into `SPEC_RU.md`).
- **Commit** in your worktree, one subject line "School Defence: session <id> - …"; no body, no trailers, no mention of Claude. Stage your files by name, never `-A`. Do not push.
- Fewer things done well beat many half done; what you could not do goes into the report.
- **Report:** what you built, decisions where the spec was unclear, contract problems, the last line of each check, absolute paths of the key PNGs, what is left. End with "Task is done".
