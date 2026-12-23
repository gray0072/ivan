# Playtest of chapter 3 (session 12h)

How it was played: real taps through `tools/cdp.js` (headless Chrome, touch). A small script played like a 10-year-old: it reads the goal line and taps it, then taps the green or first button of each window, the "all" buttons of the assembly screen, Auto battle in a battle; when nothing glows it ends the day. The game was saved between runs. Cheats were used only to skip days at the very end, never to make a choice. Both games started on the Earth screen ("Play chapter 3", the kingdom, Scientist = Medium, Start) with chapters 1 and 2 passed at ★★.

- **Flora** at 873 × 393 in English, from day 1 to pulse 1 (day 29) and the window after it with taps; then the days to the end were skipped and the Great Dying and the result were read.
- **The Sea Dwellers** (the Hylonomus line) at 740 × 360 in English, from day 1 to pulse 1 with taps.

The PNGs are in the session folder `12h/` (`flora/`, `sea/`, not in the repo).

## What works

- The Earth screen → the chapter card → Start: four kingdoms, Flora's trait line, the legacy of chapter 2 (`flora/r075042-03-card.png`, `sea/r080319-03-card.png` at 740 × 360).
- The goal line leads through the chapter's first half in this order, and every step can be done from its own tap: the Peat → the coal blueprint (a guard fight on day 1) → the Gene Vault → the Upwelling → the creatures of dry land (Medullosa, Hylonomus: the Nest, then the variant in the Evolution, then the hire) → 8 of them in the capital's garrison → the Leader Incubator → the second Leader → the land settlers.
- **The Peat Bog choice** (Sea Dwellers): the mentor's pop-up "Assemble it: it opens the Peat Bog" → two "all" taps → "Assembled! … To the building" → the bog's card "Keep 6 C a day for molecules, or bury it: +0.4 % oxygen a week" with Pause / Bury again (`sea/r080336-22-i23.png`). At pulse 1 the bog became a Coal Seam (+8 C a day).
- **A Flora battle** on day 1 (20 Chara against two Roachoid stacks for the coal blueprint): the fight card's mentor line about rooted plants, Thick Bark and Regrow as the instincts, Auto battle (`flora/r075108-06-i5.png`, `flora/r075108-08-battle.png`).
- **Pulse 1** in both games: the mentor warns 7 days before and the day before ("Tomorrow the swamp dries!", Threat map), the threat card and the survival list say what pulse 1 takes in the capital with a "Hire Medullosa" button (`flora/r080015-44-i43.png`), the window "The forest breaks apart!" lists the survivors and the dead, the wild groups gone, the gardens and the Coal Seams (`flora/r080015-60-i59.png`, `sea/r080912-23-i22.png` at 740 × 360). Nothing was cut.
- The Great Dying's window and the result (Flora, 1 of 3 biomes after skipped days): the week checkpoints, the tip, "Why it happened" (`flora/end-03-end-1.png`).

## What stopped the child, and what was fixed

- **"Hire 0", a button that did nothing, for 5 days (Flora, days 15–19 at "7 of 8").** The Nest card kept the count of a day with no Protein (0) after Protein came. Now the count is kept for the day only, and never while nothing can be hired.
- **"Hire 0" again (Sea Dwellers, days 17 and 24–28).** The slider kept 10 Sugar "to start a settlement" back from the very creatures the goal line asked for: the home's Hylonomus, then the land settlers. A Nest the goal line's step hires from now keeps nothing back.
- **Two different "do this" lines (Flora, day 11).** The goal line asked for 8 Medullosa while the town's top advice said "Hire: Horsetail × 2." — the Protein went to the horsetails. Chapter 3's capital advice now follows the goal line, as chapter 2's does (11i): "Put 8 creatures of dry land into the capital's garrison" with its Hire button, or why not and its way out.
- **"Short of 1 💪 → To the Exchange" opened the Exchange on Sugar** ("Get 1 🍬 for 12 C"; the child traded C for Sugar twice). The way now names what to get: the Exchange opens on Protein (or Sugar, or the atom), given for the atom the stock has most of (`flora/r080015-47-i46.png`: "Get 1 💪 for 8 C").
- **The second home emptied the first** (found by `newbie-check` once the advice followed the goal line): the land settlers taken at home were the home's own 8 creatures of dry land, and the goal line went back to "Put 8 … : 0 of 8" with no way to do it (the Leader's only stack). The land plan now leaves the home's 8 out ("Hire 9 settlers for the land: Hylonomus ❄"), and "Put them into the garrison" opens the town only when the Leader can give some (it keeps one).
- **A text that said something else than the screen:** the Peat Bog's tile said "needs a blueprint" while the mentor said "You have the Coal blueprint"; it now says "assemble Coal".
- **The loss tip** named the Deep Ocean ("no creature of your kingdom can live there yet") for Flora, while Medullosa could live in the Dry Upland: the tip is now the first biome a creature of the kingdom can live in.
- **The coordinator's list:** (a) the town's "+" badge over "Луг растений" at 740 × 360 — every Resources and Centre tile keeps room for it; (b) "Тараканооб-разное", "Kackerlac-ksfader" — `Txt.syll` now moves one consonant (or one onset said as one: ch, th, st, sk, a stop + l / r …) in Latin words, and in Russian breaks a compound between two vowels ("Таракано-образное", "Kackerlacks-fader", "Havs-skorpion", "Pisk-svamp", "Eoar-thro-pleura"); (c) "Swim that way" for a land army is "Go that way", and in battle a land creature walks ("Walk", "walks 3 hexes a turn"); (d) the survival list's way-out button keeps a gap after its line; (e) "Get creatures of dry land: Hylonomus ❄" — the ❄ was the Cold Tolerance variant the line opens first, not about dry land: the line names the creature alone unless its variant is what makes it live there (Water Saving ☀); (f) "Выжили: 9 Гилономус" → "Гилономус × 9", as the game's other counts.

## The days (what the goal line asked, by the day it first came)

| Step | Flora (873 × 393) | Sea Dwellers (740 × 360) |
|---|---|---|
| The Peat, the coal blueprint (a guard) | day 1 | days 1–2 |
| The Gene Vault | day 1 | days 2–6 (waited on Sugar: 15 🍬) |
| The Upwelling | days 2–4 | days 6–10 (the Leader stops at each new sight) |
| The dry-land variant in the Evolution | days 4–7 (Medullosa, DNA) | days 10–15 (Hylonomus, "4 of 8 DNA. Answer the question of the week") |
| 8 creatures of dry land at home | days 7–26 (stuck at 7 of 8 by "Hire 0", fixed) | days 15–17 |
| The Leader Incubator, the second Leader | days 26–30 (short of Protein; N at 0) | days 17–24 (waited on Sugar) |
| The land settlers | — | days 24–29 ("Hire 9 settlers", Sugar) |
| Pulse 1 | day 30: 17 Medullosa live on, 37 wet creatures die | day 30: 8 Hylonomus live on, 5 Proterogyrinus die, the bog → a Coal Seam |

## Left

- **The Town Hall and a flyer battle** were not reached with taps (no land colony before pulse 1 in either game); they are covered by the overlap shots `d12-townhall`, `d12-town`, `d12-fly`, `f12-flyer` and by the bot.
- **Pace:** both games reached pulse 1 with no land colony and "Will survive 1 of 3". Sugar in the first weeks (the Sea Dwellers waited for it at the Gene Vault, the Incubator and the settlers) and nitrogen (Flora's N stayed at 0 from day 10, "Protein Factory +3 low N") slow the line; that is the balance's (the bot table), not a UI fix.
- **The Leader stops at every new sight:** "Go next to the guard" took three taps on one day (as the chapter 1 review said).
- **"The great dying" in small letters** in English lines ("Await the great dying", "50 days before the great dying"): the catastrophe's name is put in lower case for "the glaciation"; for a proper name it should stay "the Great Dying" (16 places call `toLowerCase`).
- **After the result**, the first green button is "Week 5 (day 29)": a child who taps the green button goes back a week at once (as in chapters 1–2).
- The Microworld and the Arthropods were not played with taps in chapter 3.
