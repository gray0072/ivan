# Plan

Super mode: the coordinator starts agents (at most four at a time), merges, checks. Only checked playable versions are pushed, to the branch `hill-courier-super`.

| Session | What | State |
|---|---|---|
| 1a | The sim: physics, build, vehicle with every gear and engine, cargo, surfaces, track compiler, region 1, the bot, the checks | built, see [sim.md](sim.md) |
| 1b | The look: the machine drawn from its build, cargo, things, region 1's scenery, effects, the camera | built, see [look.md](look.md); a frame costs 9.2 ms when the processor alone draws (goal 4), 3.9 ms with the graphics card |
| 1c | The page: menu, map, scouting, garage, HUD, pedals, result, save, sounds, languages | built, see [screens.md](screens.md) |
| 1d | Joined: region 1 is played from the start to the end by a fresh player, the screens and the feel improved | built; the findings for the roads are in session 3a |
| 2a | Regions 2 and 3: surfaces, tunnels, walls, boulders, events, the bot's balance table | built, see [sim.md](sim.md); open: sticky wheels are not the best at the wall (13), the turbo is the best nowhere |
| 2b | The look of regions 2–4, the speed of the drawing | built, see [look.md](look.md); on the processor alone the goal of 4 ms is reached only at quality `low` |
| 2c | Story, letters, album, hints, endless road; regions 2 and 3 played by hand | built |
| 3a | First sticky wheels and turbo made worth it; then regions 4, 5, 6: ice, snow, caves, ceilings, lava, wind, events | in work |
| 3b | The look of regions 5–7, the ending | built, see [look.md](look.md); open: a volcano cave costs 18 ms a frame on the processor alone |
| 3c | The cost of the caves, one ending instead of two, the levels of the sound, READMEs, icons, the showcase's slides | in work |
| 3d | The Moon in the sim, the gallery card (when the game goes to `main`) | |
| 4… | Rounds of improvement: a fresh player finds the weakest place, it is fixed and measured | |

## Checks (one command: `bash hill-courier/tools/run-order.sh`)

syntax · `sim-check.js` (physics and determinism) · `feel.js` · `balance.js --quick` (pass shares) · `texts-check.js` · `gauges-check.js` · `coins-check.js` · i18n · icons · `sw-build --check` · `readme-games --check`.

In Chrome, after a change of a screen: `flow-check.js` (real touches through the whole flow) and `shots.js` (every screen, cut texts, overlaps).

Every heavy command goes through `bash hill-courier/tools/cpu4.sh <command>`: it binds the command and its children to logical processors 12–15.
