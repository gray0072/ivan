# Playtest of chapter 2 (session 11h)

How it was played: real taps through `tools/cdp.js` (headless Chrome, touch size 873 × 393 and 740 × 360). A small script played like a 10-year-old: it reads the goal line, taps it, then taps the glowing or green button of each window; when nothing glows it ends the day. The game was saved between runs. Cheats were used only to skip days, never to make a choice. Kingdoms: the Arthropods (Medium, the long run) and the Sea Dwellers (Medium, the start and the first days, 740 × 360). The Microworld was not played (see "Left").

The PNG names below are the shots of this playtest (session folder `11h/`, not in the repo): `c1/` chapter 1, `ar/` the Arthropods, `sea/` the Sea Dwellers.

## What works

- Chapter 1: the start screen and the mentor's welcome (`c1/01-start.png`), the first glucose in three taps (goal line → "all" → "all", `c1/b01-asm.png`), the layers button (Danger / Life / off, `c1/c04-layer2.png`), the fossil chip 🧩 1/3 with its hint (`c1/c05-fossil.png`).
- From the Earth screen to chapter 2: the chapter card puts the decision first, shows the stars of chapter 1 and the line about the creatures that survived (`ar/a01-earth.png`, `ar/a02-ch2card.png`, `ar/a03-ch2start.png`, `sea/a01-card.png` and `sea/a02-start.png` at 740 × 360).
- The goal line leads well through the Incubator, the second Leader, the Gene Vault, the River Silt and the Upwelling. The shore battle for the cellulose blueprint and the land battle "in the shallows" read clearly (`ar/p03-battle.png`).
- Realm refusals always say why in one line and give one button. A weak group that wants to join works.

## What a child may find hard

- The colony's top advice still names chapter 1's next step (for example "Open Gerastos … Deep Basin") while the goal line asks for something else. Two different "do this" lines at once.
- After a wrong Evolution variant the child waits about 6 days for DNA with nothing useful to do.
- "Short of 5 Sugar → To the building" leads to raising the Algae Garden, which costs Sugar. The label "To the building" is vague.
- The Incubator costs 120 C, the Sea Dwellers on Medium start with 80 C: the second Leader comes late for them.
- When a guard blocks the way to a site, the refusal's first line still says "cannot swim"; the button is right now, the line is not.
- The HUD chip "Will survive 1/2 🐾1" is crowded at 740 × 360.
- The language buttons EN / RU / SV on the start screen are 32 px tall (below the 40 px rule).
- Long names (Pneumodesmus, Eoarthropleura) break in the middle of a word in the creature tiles.

## What was fixed

- **Stuck for days:** the goal line "Go home: the land settlers wait in the capital" threw an error on each tap. Now it walks the Leader home.
- **Stuck at the ford:** "Cross the river at a ford" only redrew the path. A second tap of the same way now walks.
- **Wrong help at a ford:** the site card offered "Hire Phacops" (and spent 58 Sugar) when the real block was a guard. Now it says "Beat the guard that blocks the way" (`ar/r01-i0.png`).
- **No word after hatching:** the Incubator now says where the new Leader stands and that it has no army yet.
- **Swap at home not findable:** the capital shows "{name} takes the land settlers: …" with one button "Take the land settlers" (`ar/o01-i0.png`).
- **Wrong variant picked:** in the land Evolution the variant the goal line asks for glows; the other one says "Your land settlers need … first." (`ar/j01-i0.png` before).
- A hint came back the day after its button was tapped: now it counts as read.
- The town's resource tiles cut their text at 873 × 393 with 5–7 buildings (`ar/d01-colony.png`, `ar/n03-i2.png` before): smaller icons, text wraps.
- An unbuilt building's card repeated its description twice.

## Left

- Pulse 1 and the end of chapter 2 were not reached in the real-tap play (time); they are covered by chapter-check, the bot and the overlap shots `pulse-*`.
- The Microworld was not played with taps.
- The showcase GIF: the game has no slides file for `tools/showcase.js` yet.
- The colony's top advice against the goal line, "To the building" for Sugar, the "cannot swim" line, the HUD chip, the 32 px language buttons, the word breaks (see above).
- The length of one game was not measured: scripted taps do not show how fast a child plays.
