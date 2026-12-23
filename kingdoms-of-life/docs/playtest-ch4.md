# Playtest of chapter 4 (session 13h)

How it was played: real taps through `tools/cdp.js` (headless Chrome, touch), as in chapter 3 (12h). A small script played like a 10-year-old: it reads the goal line and taps it, then taps the green or first button of each window and pop-up, Auto battle in a battle (one Reptile battle by hand); when nothing glows it ends the day. The game was saved between runs. Cheats were used only to skip days at the very end, never to make a choice. Both games started on the Earth screen ("Play chapter 4", the kingdom, Scientist = Medium, Start) with chapters 1–3 passed.

- **The Reptiles** at 873 × 393 in English, from day 1 to pulse 1 (the Long Rain, day 30) with taps; then a drink at a waterhole by taps, the dry week (the calendar, a dry wadi), the days skipped to the eve of the end, the end and the result.
- **The Sea Dwellers** at 740 × 360 in English, from day 1 to pulse 1 with taps (replayed from saved days after each fix).

The PNGs are in the session folder `13h/` (`rep/`, `sea/`, not in the repo).

## What works

- The Earth screen → the chapter card → Start: five kingdoms, the Reptiles' and the Swimmers' trait lines, the legacy of chapter 3 ("Your Hylonomus held on in the Dry Upland") (`sea/r162317-04-card.png` at 740 × 360).
- Day 1: the welcome opens the calendar ("The monsoon": the weeks, wet and dry, the Long Rain and the end); the waterhole's pop-up comes on day 2, the rift's on day 3.
- The goal line leads the Reptiles in this order, each step from its own tap: the calendar → the reeds → the Gene Vault → the mud → 9 settlers for the Red Desert → a guard (Placerias, Auto battle, won) → the colony in the Red Desert (day 7) → the Town Hall there (day 8) → the next biome ("1 of 3 biomes: Get 9 settlers for the Conifer Upland: Megachirella").
- **A Reptile battle with an instinct** (Coelophysis): the instinct list, Bask by hand, then a strike and Auto; won (`rep/r161803-03-bask-pick.png`, `rep/r161803-04-basked.png`).
- **A drink at a waterhole by taps** (Ochre, day 30): the waterhole's card ("A spring in the desert that never dries … once a week", Go, 3 move points), the toast "Ochre drank at the waterhole. No harm from dry land for 3 days." and the atlas card, the Leader card's line "💧 3 d — drank at a waterhole" (`rep/r164824-02-wh0.png`, `rep/r164824-04-leadercard.png`).
- **The dry week** (week 6, day 36): the HUD chip "☀ Dry", the calendar with week 6 marked, the Long Rain on week 5 and the end on week 8, the desert's Water this week and next (`rep/r164824-07-calendar.png`); a wadi of dry sand on the map (`rep/r164824-09-wadi-dry.png`).
- **Pulse 1 (the Long Rain)** in both games: the mentor warns the day before ("Tomorrow the salt flat floods! Land creatures on it will die." with the Threat map), the threat card lists every biome's fate, the window "The Long Rain!" says what the lake took, the wild groups gone, the Salt blueprint lost and that water creatures can settle the lake now (`rep/r161857-44-stop.png`, `sea/r164731-11-stop.png` at 740 × 360). Nothing was cut.
- The end and the result (Reptiles, 1 of 3 biomes after skipped days): "The Triassic extinction!", who survived, then "Chapter not passed — Almost! Life held on in 1 of 3 biomes", the week checkpoints and the tip "Lava covered your home in the rift. Build homes far from the rift in time …" (`rep/r164824-12-end1.png`).

## Risk 4: does the child know before pulse 2 that the capital will die?

Before this session the threat card and the survival list said it (13e: "Your capital stands in the Rift Valley: it will die with it", "At the end: your capital (lava) …"), but the child taps "Continue" in the pulse 1 window and seldom opens them. Now it is also said where the child must look:

- **The pulse 1 window** has a warning line: "At the end: your capital (lava). Raise a town far from the Rift Valley, in a biome that stays." (or, once a town stands there, "Your town in a biome that stays is your new home.") (`sea/r164731-11-stop.png`).
- **The survival list** (13e) has the same line under the settlements (`sea/r164731-07-i6.png`, day 29).
- **The Town Hall card** in chapter 4 tells the real story: "At the end of the Triassic, lava poured out where Pangaea split apart. Life lived on far from the cracks … A town far from the rift is the same idea." (it said chapter 3's swamp before).
- The goal line's last step names the next biome with the count ("1 of 3 biomes: …") and the result's tip repeats it.

So the child hears it three times between pulse 1 and the end: in the window it must close, on the goal line and, when it opens them, in the survival list and the threat card. Whether a 10-year-old acts on it in time is for a real child to show; the Reptiles' game reached the end with 1 of 3 (the pace, see "Left").

## What stopped the child, and what was fixed

- **The drink step sent the Reptiles 3 days away (days 3–6).** Every Reptile stack tolerates ☀ dry land, so the drink changes nothing for them. The step is now done for an army whose every stack tolerates drought.
- **"One Leader for the sea, one for the land" for the Reptiles**, a land-only kingdom: the Incubator and second Leader steps now say "two Leaders settle two biomes at once".
- **The Town Hall's fact was chapter 3's swamp**: now chapter 4's rift story (above).
- **The last step had no plan after the first colony ("Will survive 1 of 3", days 9–11).** It now names the next biome that stays and walks the same steps for it: "1 of 3 biomes: Get 9 settlers for the Conifer Upland: Megachirella", the hire, the walk, "Found a colony in the {biome}".
- **The hires went to the second Leader while the line counted the first (Reptiles, days 12–17: "Get 9 settlers" with 33 in the other army).** The plan now takes the Leader with the most settlers, and the line says "Send Sunback: the settlers for the Conifer Upland are in its army" with a pick.
- **"Hire more settlers" with an empty Nest for 5 days.** With none to hire, a guard the army beats at least half the time is fought; a stronger one waits with "The guard of the site is strong: more settlers hatch on day {d}" (End day). The Nest's refusal also names the day ("No Megachirella left in the Nest: new ones hatch on day 22, at the start of the week").
- **A battle that could not be won, started by walking onto a site (Reptiles, Conifer Upland).** The site lay in the zone of the Cycad Grove's guard (Bjuvia); the site card said nothing and the line walked onto it. The site card now names that guard (`siteZone`), the line beats it first or waits for more settlers, and the plan prefers a site with no second guard.
- **No nitrogen for 20 days with 1300 C (Reptiles).** The shortage pop-up had no button: when another atom is plentiful (200 and more), the way to N is now "Build the Metabolism Exchange: trade the atoms you have plenty of for N".
- **The settlers could not be taken (Sea Dwellers, days 8–20).** "Leave in the capital the creatures that cannot go … and take the settlers" had no button. It is one tap now: the stacks that cannot go move to the garrison, the settlers join the army ("Take the settlers into the Leader's army: Germanonautilus").
- **The way to the Panthalassa Deep (Sea Dwellers, days 9–28).** The line said "Beat the guard that blocks the way", whose card said "No way there yet", and later sent the Leader back and forth between two tiles. The way point now may be an object on the way (a site, Marine Snow, which closed the only way south), and a guard with no way to it yet is explored towards ("Explore the way to the Panthalassa Deep"). After the fix the Leader walked on at once (day 28, `sea/r164731-02-i1.png`).
- **The coordinator's list:** (a) the drink quest's window had no "Go" when every waterhole was in the fog: it now points at the nearest waterhole of a Leader who can drink; (b) on day 1 the welcome and the waterhole pop-ups came together: the waterhole's comes from day 2; (c) RU "Получи {n} поселенцев" has the three plural forms; (d) the salt flat's site card names the day the Long Rain floods it ("On day 30 (the Long Rain) the Lake Basin becomes Water: …", per difficulty).
- **"the great dying", "the long rain" in small letters** in English lines (left by 12h): `catLow` keeps the capitals of proper names (the Great Dying, the Long Rain, the Triassic …) and lowers the others ("the glaciation").
- "Hunters came out! Each night they move towards …" in a two-realm chapter (it said "swim").

## The days (what the goal line asked, by the day it first came)

| Step | Reptiles (873 × 393) | Sea Dwellers (740 × 360) |
|---|---|---|
| The calendar, the reeds, the Gene Vault, the mud | days 1–3 | days 1–3 |
| The settlers' variant (Evolution) | — (base forms live in the desert) | day 4 (Germanonautilus ◌) |
| Settlers for the first biome | days 3–6 (the drink detour, fixed) | days 4–8 |
| The first colony | day 7 (Red Desert, after the Placerias guard) | — (the way to the Deep, days 9–28, fixed) |
| The Town Hall | day 8 | — |
| The second biome | days 9–29 (no plan, the second Leader's army, the empty Nest, the zone guard, N at 0; each fixed) | — |
| Pulse 1 (the Long Rain) | day 30: 1 of 3 biomes | day 30: 0 of 3 biomes |
| A drink, the dry week, the end | day 30 drink, day 36 dry week, day 51 the end: 1 of 3, not passed | — |

## Left

- **Pace:** neither game reached 3 biomes. Most lost days were the goal line's (fixed above, from saved days, not replayed from day 1); nitrogen and Sugar in the first weeks are the balance's (the bot table, balance.md › Session 13h).
- **The plan does not weigh the guards on the way.** The Sea Dwellers' Panthalassa Deep: the south site is nearer (15 tiles by water against 18), but its way runs past a site, Marine Snow, a wild group's zone and a strong guard, while the north site had a weaker guard. A plan that counts the guards on the way would pick better.
- **"Go home and hire more" and back:** with a strong guard and Nest creatures left the line sends the Leader home; the next day, with the guard's estimate changed, it sends it out again (Sea Dwellers, days 29–30).
- **The Town Hall was reached only by the Reptiles; the Microworld, the Arthropods and Flora** were not played with taps in chapter 4 (the bot and the overlap shots cover them).
- **Pulse 2 with a town that stays** was not reached with taps (both games had no town in a biome that stays); its window is covered by the overlap shots.
