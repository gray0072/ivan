# Plan

Built in super mode: a coordinator starts agents (at most four at a time), merges, checks. Only checked playable versions are pushed.

| Session | What | State |
|---|---|---|
| 1a | The sim: physics, build, vehicle with every gear and engine, cargo, surfaces, track compiler, region 1, the bot, the checks | built, see [sim.md](sim.md) |
| 1b | The look: the machine drawn from its build, cargo, things, region 1's scenery, effects, the camera | built, see [look.md](look.md); a frame costs 9.2 ms when the processor alone draws (goal 4), 3.9 ms with the graphics card |
| 1c | The page: menu, map, scouting, garage, HUD, pedals, result, save, sounds, languages | built, see [screens.md](screens.md) |
| 1d | Joined: region 1 is played from the start to the end by a fresh player, the screens and the feel improved | built |
| 2a | Regions 2 and 3: surfaces, tunnels, walls, boulders, events, the bot's balance table | built, see [sim.md](sim.md) |
| 2b | The look of regions 2–4, the speed of the drawing | built, see [look.md](look.md); on the processor alone the goal of 4 ms is reached only at quality `low` |
| 2c | Story, letters, album, hints, endless road; regions 2 and 3 played by hand | built |
| 3a | First sticky wheels and turbo made worth it; then regions 4, 5, 6: ice, snow, caves, ceilings, lava, wind, events | built, see [sim.md](sim.md); the full balance meets every goal, some narrowly |
| 3b | The look of regions 5–7, the ending | built, see [look.md](look.md) |
| 3c | The cost of the caves, one ending instead of two, the levels of the sound, READMEs, icons, the showcase's slides | built, see [look.md](look.md) and [screens.md](screens.md) |
| 3d | The Moon in the sim: three roads, dust, 1204 parcels, the picture in the telescope | built, see [sim.md](sim.md) |
| 4a | Deliveries 1 to 15 played by a fresh player: the failure card, the sign of the steepest place, No. 5, 6, 10, 12, 14 | built, see [sim.md](sim.md) |
| 4b | The brake, cargo that breaks, the bear's horn, the signs at the road, "150 cm more" on the failure card | built, see [sim.md](sim.md) and [screens.md](screens.md) |
| 4c | Deliveries 16 to 30: No. 18, 21, 24, 25, 29, 30, the lava in view, the pace on ceilings | built, see [sim.md](sim.md) |
| 4d | The load seen with every wheel and track; No. 11 to 14 | built, see [look.md](look.md) and [sim.md](sim.md) |

## Open

- Never tested: a real phone, a real child, the sound by ear, a native reader of the Swedish texts. All numbers come from the bot and from simulated hands.
- Several goals of the balance are met by about one machine of 90, so a small change of a road can break one: run the full balance after it.
- A long diesel on tracks still passes 7 of the deliveries 3 to 15, always without the star for the time.
- No. 30 on Hard is very hard; the star for the whole cake of No. 14 is rare.

## Checks (one command: `bash hill-courier/tools/run-order.sh`)

syntax · `sim-check.js` (physics and determinism) · `feel.js` · `balance.js` (pass shares; `--quick` is only for a first look, 30 machines a road are too few for the goals) · `texts-check.js` · `gauges-check.js` · `coins-check.js` · i18n · icons · `sw-build --check` · `readme-games --check`.

In Chrome, after a change of a screen: `flow-check.js` (real touches through the whole flow) and `shots.js` (every screen, cut texts, overlaps).

Every heavy command goes through `bash hill-courier/tools/cpu4.sh <command>`: it binds the command and its children to logical processors 12–15.
