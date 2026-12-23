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

# Session 11i: the polish and the rest of the playtest

How it was played: the same real taps (`tools/cdp.js`, a script that reads the goal line and taps it, then the green or first button of each window, else End day; the game saved between runs). The **Microworld** at 873 × 393 (Medium, English) from the Earth screen to its first land colony; the **Arthropods** at 740 × 360 (Medium, English) from the Earth screen to their first land colony, then pulse 1 and the end, with a cheat only to skip days. The PNGs are in the session folder `11i/` (`mic/`, `ar/`, not in the repo).

## Fixed before the play (the 11h list)

- **Two "do this" lines:** in chapter 2 the capital's advice follows the goal line. It says the same step in the same words with the button that does it ("Hatch a second Leader", "Hire 2", "Build"), or "Next: the Gene Vault. Needs 15 🍬 50 C: short of 13 🍬." with End day; a step on the map comes in place of End day ("Pick up the cellulose blueprint … → Show on the map"). In the Microworld's play the two lines agreed on every day.
- **Waiting for DNA:** the goal line names what brings it sooner. Seen in play: "Eoarthropleura ❄: 4 of 5 DNA. Answer the question of the week: +1 DNA." (else raise the Gene Vault, the quest of the week, the source the Gene Vault lacks, or "in 3 days").
- **"To the building" for Sugar:** the way leads to the Algae Garden's next level only when it can be built now, else to End day; for C the Colony Centre only when it can be paid, else "The Colony Centre gives 60 C every day: end the day to get more." A building way names the building ("Raise the Colony Centre").
- **"Cannot swim" before a guard:** the line now says "A guard blocks the way: beat it first, then the army can go on." (seen on the First Forest's site card in the Microworld's play).
- **The HUD chip:** "Will survive" above "1/3 🐾 1" (two lines, not three).
- **Long names:** "Пневмо-десмус", "Тригоно-тарб", "Эврипте-рус" break between syllables (soft hyphens).

## Found with the taps and fixed

- **Stuck on the land site for 11 days (Microworld):** the land Leader came with one stack (9 lichens). The site card picked the whole stack, said "A Leader keeps at least one creature." and had no button; the goal line kept saying "Found the colony here". Now the card leaves one creature with the Leader by itself (8 stay, Start the settlement), and the refusal has the button "Keep one with the Leader". With the fix the colony stood at the first tap (in the played game on day 32: 11 days were lost to this before the fix).
- "Hire 1 settlers for the land" → "Hire 1 settler" (a plural).
- The advice's button for "Send Ribo" said "Open"; now "Show on the map" (and a realm fix that acts at once says what it does).

## The days (what the goal line asked, by the day it first came)

| Step | Microworld (873 × 393) | Arthropods (740 × 360) |
|---|---|---|
| The Incubator, the second Leader | days 1–4 (waited on Sugar) | days 1–4 (waited on Sugar) |
| The Gene Vault | day 4 → 8 (waited on Sugar) | day 4 → 8 |
| The River Silt, the Upwelling | days 8–9 | days 8–9 |
| The land variant in the Evolution | day 9 (Lichen ❄) | day 10 "4 of 5 DNA. Answer the question of the week", opened day 11 |
| The land settlers hired | days 10–19 (Sugar; settlers lost at the ford guard) | days 11–21 (the same) |
| The land Leader sent, the swap at home, the ford, the guard | days 12–15 | days 14–16 |
| The first land colony | day 21 at the site; founded day 32 (the settle card, fixed) | **day 23** |
| Pulse 1 | — | day 29: "The reef dies!" — Continue first, the Shelf Sea ◌, the Reef dead, 3 wild groups gone, the gardens make half |
| The end | — | day 50: "The Dead Water!", life in 2 biomes, both on land; the result "Almost! 2 of 3", the week checkpoints first, then "Deep Basin: open Gerastos ⬇ …" |

Between the land colony and the eve of each pulse the days were skipped (a cheat), and End day was tapped. The pulse's window, the survival list after it, the catastrophe's window and the result read clearly at 740 × 360; nothing was cut. The goal line after the land colony is "Assemble water: a gift from your mentor" (not played on: the days were skipped).

## What a child may still find hard (for the balance session)

- **Sugar in the first week (Microworld, Medium):** the Incubator (20 🍬), the second Leader (20 🍬) and the Gene Vault (15 🍬) come from 4 🍬 a night: the goal line waited on Sugar from day 1 to day 8 with nothing but End day.
- **Nitrogen (Microworld):** N stayed at 3 from day 10 to day 32 and DNA at 5; the land colony came on day 21 at best (the goal of chapter2.md is day 14).
- **Arthropods:** the first land colony's way crosses the river at a ford and a guard; the land Leader had to go home for 3 more settlers after a battle (day 16), and Sugar for them came slowly ("short of 1 🍬" days 11–21).
- **The Upwelling was lost again** in both games (the goal line's step was done on day 9, then the Gene Vault was "idle: no N"; the advice said "Capture the Upwelling: 5 tiles to the north-west"). The goal line does not come back to a step once done (by design, 9a); the advice is the only reminder.
- The advice offers "Mutation of the week: Gerastos ⬇" (a sea variant) while the goal line walks the land Leader: not a contradiction (a town step beside a map step), but it spends DNA.
- After the result, the first green button is "Week 5 (day 29)": a child who taps the green button goes back a week at once (as in chapter 1).

## Left

- (Done in 11i: the full overlap-shots sweep at 873 × 393, 740 × 360 and 1024 × 600 in RU, EN and SV. It found two things, both fixed: a toast over the result's "Why it happened" button once the result is read down to its chain at 1024 × 600 — a toast over a window now moves to the window's foot when the scrolled body puts a button under it —, and a Build hall cell half scrolled under the window's head counted as "under the close button" — the measure now takes only a button's visible part.)
- The length of one game is still not measured with a child.
