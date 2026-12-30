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

- **Story** — 12 missions in 4 chapters. A mission opens when the one before it is finished, on any level. Up to 3 stars each, on each of the three levels: finished, and two goals of the mission. The **pilot's log** keeps for each level the goals met, the best points and the best time.
- **Endless mail** — deliver as many letters as you can: airfield to airfield, the clock runs, each new letter adds time, golden balloons too, drones come, the sky goes from morning to storm. After each landing the pilot chooses one of two letters: a calm one or a daring one that pays more (express, glass, secret, storm). Good landings in a row multiply the pay. Score and record per difficulty. (The game's original mode.)
- **Mail of the day** — one endless run a day that is the same for everybody, in a plane without upgrades. Three letters bring the stamp of the day for the album; a missed day costs nothing and takes nothing away.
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

`flightSimulator.save` in `localStorage`: the best stars per mission, the pilot's log, coins, upgrades, paint, feathers, records. Coins come from missions, stars, balloons and feathers; a mission counts and pays for the easiest difficulty it was flown on (`G.paid`). The first upgrade can be bought after the first mission, everything with a price after about 18 (Hard) to 30 (Easy) missions, 25 for a pilot who flies the story on Easy, then on Medium, then on Hard (`tools/shop-check.js`). The workshop has two pages: upgrades (engine, boost tank, guns, armour, aim) and paints (`data/upgrades.js`). Other keys: `flightSimulator.sound`, `.lang`, `.difficulty`, `.view`, `.invert` (up and down swapped), `.tilt` (steering by tilting the phone, off), `.gfx`.

**The pilot's log — why to come back after the story:**

- `log[mission][level] = { stars, met: [goal 1, goal 2], score, time }`. Goals add up over several flights: the stars of a level are 1 + the goals ever met on it. `stars[mission]` stays the best of all levels: it opens missions and is the total of 36. A save from before the log keeps its stars, but no goal of a level is claimed; a damaged part of a save becomes empty, the rest stays (`Progress.mend`, `tools/progress-check.js`). A cheated flight writes nothing.
- A star never earned on any level pays in full (40 × the level's `coins`), a star that is new only on this level pays half.
- **Points** of a mission: what is earned in the air (with the combo), and at the end the landing (Perfect 300, Good 150), few hits (300 / 200 / 100 for 0 / 1 / 2) and, in a mission with a time goal, 5 for each second left (`SCORE_*`).
- **The map's card** of a mission flown before shows the three levels with their stars (a tap chooses the level; three stars turn it bronze, silver or gold), the best points and time, and the goals: met or still open. On the map the hardest full level is a medal at the stop. **The result** shows the level, the goals ("you have it" when met in a flight before), the points with what the clean flight gave, the time, the records ("New record!" only when an older one is beaten) and a paint just earned.
- **Paints that no coin buys:** Silver (all 12 missions on Medium, Hard counts too), Comet (36 stars on any levels), Firebird (all 12 on Hard), Pure gold (36 stars on Hard; Silver, Pure gold and Lagoon are metal: a glint runs over the plane), Postcard, Bumblebee, Lagoon (3, 10, 30 stamps of the mail of the day), Seagull (all 15 golden feathers). They are in the workshop from the start with what they need and how far one is. When everything with a price is bought, the result shows the nearest of them.

## Cheats (keyboard, not in the instructions)

`Alt+1`…`Alt+9`, `Alt+0`, `Alt+-`, `Alt+=` start mission 1–12; `Alt+N` finishes the current step; `Alt+H` full health; `Alt+M` 500 coins. A banner says what happened; a cheated run saves no stars, coins or records (`Alt+M` coins last until the page closes).

## Languages, sound, platform

English, Russian, Swedish (`tr('English text')`, `data/lang-ru.js`, `data/lang-sv.js`). A Sound switch on the start screen and in the pause; one master gain. Installable, offline, phone landscape 873 × 393 first; pixel ratio at most 2. three.js (vendored, `lib/three.min.js`) draws the world. The page reloads for a new deploy only in the menus.

## Pictures

`docs/showcase.gif` at the top of the READMEs is made from `tools/showcase-slides.js` (`node --experimental-websocket tools/showcase.js flight-simulator`); `screenshot.png` (English) is the gallery card. Remake both when the look changes.
