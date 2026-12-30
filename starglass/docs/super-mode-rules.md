# Starglass: rules for session agents

- **Read first:** the repo's `AGENTS.md`, `starglass/SPEC.md`, `spec/code.md`, `spec/plan.md`, the spec of your area; `docs/code-layout.md`, `docs/testing.md`; for a screen also `docs/game-ui.md`, `docs/mobile.md`, `docs/languages.md`, `docs/icons.md`.
- **Where:** the worktree named in your task, never `D:\Projects\my\ivan` itself or another game's folder. Change only `starglass/`.
- **Originality.** This is our own game in a well-known genre. Do not reproduce or closely imitate any existing game's creatures, names, texts, stat tables, spell or artifact lists, maps, screen layouts, pictures or music, also not with small changes. Take the content from `spec/world.md`; invent what is missing in its spirit. Numbers too: choose them from our own balance goals, never from memory of another game's tables.
- **CPU and sound (the owner's limits).** Everything heavier than a one-second script runs through `node starglass/tools/t.js …` (4 CPUs for all agents together, low priority, Chrome muted). No worker pools of your own over 2. Never play sound in a test. Stop only processes you started.
- **No squares on the map** (`spec/look.md`).
- **Texts** through `tr('English')`; Russian and Swedish are added in session 1e and from then on in the same change.
- **Contracts** in `spec/code.md` are binding; if one must change, change the file in the same commit and say so in the report.
- **Look at your own screenshots** at 1280×720 and 873×393 before you report. Say plainly what is not good yet.
- **Keep your checks** in `starglass/tools/checks/`.
- **Files:** `index.html` already lists stubs of the planned files; new ones get `?v=1`. Do not bump versions, do not build `sw.js`: the coordinator does it.
- **Commit** in your worktree: one subject line `Starglass: session <id> - …`, no body, no trailers, no mention of Claude. Stage by name, never `-A`. Do not push.
- **Report:** what was built, decisions, the last line of each check, full paths of 2–4 key PNGs, what is left. End with "Task is done".
- **Fast checks:** the whole `check.js` stays near a minute. Split a slow check into independent parts (separate files in `tools/checks/`: they run at the same time), give a measurement script a time budget of about a minute, and run a longer one only when the answer needs it. Never drop a check to save time.
