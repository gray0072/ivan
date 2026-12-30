# Flight Simulator (Aeropilot) — SPEC

Developer/agent spec for the `flight-simulator` project and the source of truth for the game. Repo-wide conventions live in the root `SPEC.md` and `AGENTS.md`.

| Working on… | Read |
|---|---|
| anything | this file |
| the story, a mission, a step type | [spec/missions.md](spec/missions.md) |
| modules, shared state, events, who owns what | [spec/code.md](spec/code.md) |
| the state of the current work, the backlog | [docs/super-mode.md](docs/super-mode.md) |

## Idea

A first-person arcade flying adventure for a child of 8+ and an adult who wants ten good minutes. You are the new pilot of the **Seagull Post**, a tiny air-mail company on the **Wind Islands**: five islands, five airfields, one yellow plane, the Swift. A rich show-off, **Baron Puff**, fills the sky with his advertising balloons and grounds the mail. Twelve missions, each with a different thing to do in the air, lead from the first letter to the Baron's airship — and to the storm in which you save him.

What makes it fun, in order: **flying feels good and is easy** (one thumb); **every mission is a new toy** (rings, guns, parcels, a race, fire-fighting, drones, a night with searchlights, a search in fog, a volcano, an escort, a boss, a rescue); **there is always a next thing to earn** (stars, coins, the workshop, hidden feathers, records).

Nobody is ever hurt: balloons pop, drones are robots, a crash is a splash and a joke on the radio.

## Modes

- **Story** — 12 missions in 4 chapters. A mission opens when the one before it is finished. Up to 3 stars each: finished, and two goals of the mission.
- **Endless mail** — deliver as many letters as you can: airfield to airfield, the clock runs, each landing adds time, golden balloons too, drones come, the sky goes from morning to storm. Score and record per difficulty. (The game's original mode.)
- **Free flight** — no goal, no clock: explore, find the 15 golden feathers.

## Flying

- Controls (keyboard): **← →** turn, **↑ ↓** climb / descend (also A D W S), **Space or Ctrl** (hold) fire, **Shift** (hold) boost, **E or Enter** action (drop, scoop — only in missions that have it), **C** cockpit / chase view, **Esc or P** pause.
- Touch: a floating joystick in the left half; the right half fires while held; round buttons for boost and action.
- The plane levels itself when the controls are released. It keeps its own speed; near the runway it is to land on it slows down by itself (`APPROACH_*`).
- Boost drains a tank that refills by itself, and by popping balloons.
- **Guns** shoot where the crosshair points; a target near the crosshair is locked (a frame round it) and the bullets lead it (`AIM_*`, wider on Easy).
- **Touching the ground or the sea** outside a runway costs health and bounces the plane up; with no health left it is a crash, and the plane comes back at the last checkpoint (Easy: as often as needed; Medium: twice; Hard: the mission starts again).
- **Landing**: come in along the runway, wings level, gently. Graded Perfect / Good / Bumpy by the distance from the centre line, the sink rate and the heading.
- The edge of the world is a wind that turns the plane round.

## Difficulty (Easy / Medium / Hard)

Health, the aim help, the time limits, the enemies' numbers and fire, the lives: the `DIFFICULTY` table in `constants.js`. Chosen on the start screen, in the pause and on every result screen; remembered. A new pilot starts on Easy.

**Kind to a slow pilot, never boring for a good one:** a lost race makes the red plane slower (`RACE_KIND`) and, except on Hard, goes on from the middle of the course; raiding drones run out of confetti and go home; rain helps against the fires; time run out costs a step, not the mission; after `NUDGE_S` without progress somebody on the radio says what helps. The stars are for the clean flight.

## Progress

`flightSimulator.save` in `localStorage`: stars per mission, coins, upgrades, paint, feathers, records. Coins come from missions, stars, balloons and feathers; a mission pays by the easiest difficulty it was flown on (`G.paid`). The first upgrade can be bought after the first mission, everything after about 18 (Hard) to 30 (Easy) missions. The workshop sells upgrades (engine, boost tank, guns, armour, aim) and paints (`data/upgrades.js`). Other keys: `flightSimulator.sound`, `.lang`, `.difficulty`, `.view`, `.invert` (up and down swapped), `.tilt` (steering by tilting the phone, off), `.gfx`.

## Cheats (keyboard, not in the instructions)

`Alt+1`…`Alt+9`, `Alt+0`, `Alt+-`, `Alt+=` start mission 1–12; `Alt+N` finishes the current step; `Alt+H` full health; `Alt+M` 500 coins. A banner says what happened; a cheated run saves no stars, coins or records (`Alt+M` coins last until the page closes).

## Languages, sound, platform

English, Russian, Swedish (`tr('English text')`, `data/lang-ru.js`, `data/lang-sv.js`). A Sound switch on the start screen and in the pause; one master gain. Installable, offline, phone landscape 873 × 393 first; pixel ratio at most 2. three.js (vendored, `lib/three.min.js`) draws the world. The page reloads for a new deploy only in the menus.

## Pictures

`docs/showcase.gif` at the top of the READMEs is made from `tools/showcase-slides.js` (`node --experimental-websocket tools/showcase.js flight-simulator`); `screenshot.png` (English) is the gallery card. Remake both when the look changes.
