# 1. The world: eras, biomes, catastrophes, goal

> Part of [SPEC.md](../SPEC.md). A Russian copy: [world_RU.md](world_RU.md) (not kept in sync).

## Eras (chapters of the campaign)

| Chapter | Era | World | New in chemistry | New kingdoms | Catastrophe at the end |
|---|---|---|---|---|---|
| 1. First Seas | Cambrian – Ordovician, 540–445 million years ago | sea only | atoms C, N, P; water gives H and O for free | Arthropods, Sea Dwellers, Microworld | **Ordovician glaciation:** cold, the sea retreats |
| 2. Onto Land | Silurian – Devonian | land appears | on land water is a resource; oxygen from the air | Flora, Fungi | **Late Devonian extinction:** little oxygen in the ocean |
| 3. Forests and Giants | Carboniferous – Permian | forests, swamps | more oxygen than today (giant dragonflies); S | — | **Permian extinction:** volcanoes, CO₂, acidic water dissolves shells |
| 4. Dawn of the Reptiles | Triassic | the supercontinent Pangaea, deserts | drought: water is the most precious | Reptiles | **Triassic extinction:** volcanoes, heat |
| 5. Age of Dinosaurs | Jurassic – Cretaceous | continents drift apart | — | — | **asteroid:** dust blocks the sun, photosynthesis stops |
| 6. Age of Mammals | Cenozoic | the whole Earth, the poles | — | Warm-blooded | **ice age** |

Each catastrophe is a change in the **chemistry and physics of the environment** that is easy to explain: less heat, less oxygen, more CO₂ and acid, no light. So each chapter teaches its own topic: what oxygen is, acidity, photosynthesis, climate.

## Biomes and conditions

The map of a chapter is divided into **biomes**. A biome has **conditions** — what a creature must tolerate to live there — and **properties** — what the biome gives.

| Condition | What it means | Adaptation to tolerate it |
|---|---|---|
| ❄ Cold | water colder than 5 °C | Cold Tolerance |
| ⬇ Depth | dark, cold and high pressure | Deep Dwelling |
| ◌ Stagnant water | the water does not mix, it holds little oxygen, however much the planet has | Thrifty Breathing |
| Acidic water (chapter 3) | pH below normal, shells dissolve | Acid Resistance |
| Land (chapter 2) | must breathe air and carry weight | lungs and legs (new forms) |
| Drought (chapter 4) | little water | Water Saving |

### Biomes of chapter 1

| Biome | Conditions | Move costs | Light | What it gives | After the glaciation |
|---|---|---|---|---|---|
| Warm Shallows | — | 1 | much | photosynthesis × 1.5; the capital is here | **vanishes:** the sea retreats |
| Ancient Reef | — | 1.5 | much | photosynthesis; limestone (C); obstacles in battle | **vanishes:** the sea retreats |
| Equatorial Sea | — | 1 | much | far away and guarded; the Lair of the Master of the Era | **does not change:** it stayed warm near the equator |
| Muddy Floor | ◌ | 1.5 | little | the mud is rich in N and P | **becomes ❄ without ◌:** cold water mixes and carries oxygen |
| Cold Sea | ❄ | 1 | medium | cold water holds more oxygen | does not change (❄) |
| Depths | ⬇ | 1.5 | none | phosphorites (P) | does not change (⬇) |
| Black Smokers | ⬇ ◌ | 1.5 | none | chemosynthesis: sugar without light | does not change (⬇ ◌): heat from below |

- The move cost is for stacks that can live in the biome. Those that cannot pay 1.5 times more ([evolution.md](evolution.md)).
- In chapter 1 the reef is built by stromatoporoid sponges and the first corals. The atlas adds: "In the Cambrian, archaeocyaths built reefs, but by the Ordovician they were extinct."
- The mud after the glaciation is a real fact: in the late Ordovician the cold ocean mixed better, and it held more oxygen.

This is the main tension of the chapter. **The shallows are rich but doomed**: there is light and sugar, and the capital is there. **The cold and the depths are poor but safe**: the kingdom must spread there, and that needs adaptations. **The Equatorial Sea** saves life without adaptations, but it is far away and the strongest neutrals guard it.

After the glaciation life can remain in five biomes: Equatorial Sea (no conditions), Cold Sea (❄), Muddy Floor (❄), Depths (⬇), Black Smokers (⬇ ◌). In every kingdom levels 1–2 give both ❄ and ⬇, and one form gives ⬇ ◌ ([kingdoms.md](kingdoms.md)), so on every difficulty K + 1 can be reached. `tools/map-check.js` checks this.

## The catastrophe

- **The countdown is always visible** in the top bar: "❄ Glaciation in: 12 days". 7 days and 1 day before the catastrophe the mentor gives a warning.
- **The threat map** (a button in the HUD) shows each biome in a colour: red — will vanish, yellow — the conditions will change (with a label "becomes ❄"), green — will not change. A long press on a biome explains what will happen to it and which adaptation saves it.
- **The survival counter** is always visible in the HUD next to the countdown: "Will survive: 1 of 3 biomes". It counts the settlements whose garrisons would survive if the catastrophe came today. A tap opens a list: which settlement will not survive and what it needs ("Muddy Floor: needs ❄"). In the middle of the chapter, if the counter is below K, the mentor gives a separate warning. So the child does not learn about a loss only on the last day.
- **On the day of the catastrophe:**
  1. The conditions of the biomes change by the chapter's data (`data/chapters.js`). A vanished biome becomes impassable — ice or land.
  2. The garrison of each settlement is checked. Stacks that cannot live in the new conditions die.
  3. A settlement survives if at least `SETTLE_MIN` creatures remain in it.
  4. **The capital** is checked the same way. In chapter 1 it stands in the shallows and dies with them; this is intended: "your home will die — spread out".
  5. Only settlements count. The Leaders' armies do not count and do not die: a Leader standing in a vanished biome moves to the nearest passable tile.
- **We are ready:** if the player thinks the kingdom is prepared, the button **Await the catastrophe** skips the remaining days (hunters keep moving). There is no need to wait by hand.
- *Prototype (session 5b):* the capital that dies stays on the map as a dead colony; the mentor warns about it from day 3 (and the threat card and the survival list say it). A hunter's attack stops "Await the catastrophe" (the battle comes first, a toast says how many days are left).
- *Session 11e — a catastrophe in pulses* (chapter 2's Dead Water, [chapter2.md](chapter2.md) › 10): a chapter's catastrophe may come in pulses (`cat.pulses` in `data/chapters.js`; a chapter without them has one, its `days` and `changes`). Every pulse before the last comes on its own day and the game goes on: the biomes it names change (a dead biome: nothing lives there), the colonies and the neutrals live through it as through the end (the same steps 2–5), its show plays on the map (shorter) and its window says what changed. The countdown and the threat map are about the next pulse ("🌊 The reef dies in: 9 days", then "🌊 Dead Water in: 21 days"); the threat map has a step for each pulse still to come with a switch, and "Await" skips to the next pulse ("Skip to day 29"). The last pulse is the catastrophe above. A chapter may keep a dead biome passable (`deadPassable`: chapter 2's dead sea is still water), let its capital count for its biome (`capitalCounts`: the capital on the coast lives on with `SETTLE_MIN` air-breathers in its garrison), and ask for life on land (`needLand`, below). No hunter and no Master of the Era outlives its biome, at any pulse.

## Result of the chapter

- **Biomes with life** are the different biomes where at least one settlement survived.
- The chapter is passed if the biomes with life are at least **K** (Easy 2, Medium 3, Hard 3). *Session 11e:* a chapter with a land rule (`needLand`, chapter 2: 1) also needs that many of them on land (a biome whose final conditions have 🐾); the HUD's counter says both ("Will survive: 2/3 · 🐾 1"), and a loss by the land rule says so first ("Life held on only in the water…") and puts the land biomes first among its tips. In a chapter where the capital counts (`capitalCounts`), its biome is one of the biomes with life when its garrison lives through the end; a dead capital is the loss's first tip ("Your home on the Tidal Coast had too few creatures that live in 🐾. Keep 8 of them in its garrison.").
- **Stars:** ★ chapter passed; ★★ K + 1 or more biomes with life; ★★★ the fossil bed found (session 10d, [adventure.md](adventure.md) › The fossil map and the fossil bed) or the Master of the Era defeated. Each counts once the chapter is passed; the result's table names the third row by the way it was won ("The fossil bed found", "The Master of the Era beaten", or both ways while neither), and its tip for ★★★ names the fossil bed first. The progress keeps that the bed was found (`bed`); the Earth screen shows the dug slab beside the chapter's stars.
- **Result screen:** first the result ("Life survived in 3 of 4 possible biomes ★★"). Then each settlement: who survived, who died and why ("Cold Sea: 14 Asaphus survived — they tolerate cold"). Then a fact about the real extinction ("In the Ordovician glaciation about 85 % of species of sea animals died out"). Last, the new atlas cards.
- **Not passed** is not the end of the game: "3 biomes needed, 2 survived. On the Muddy Floor the garrison did not tolerate cold." Buttons **Restart the week** (the checkpoint at the start of the week) and **Restart the chapter**.
- *Session 9c — the catastrophe on the map:* before its window the catastrophe plays on the map for about 4.5 s (a tap or a key skips it; frames are drawn only while it plays): the view zooms out to the widest and follows a white front of ice from the south edge of the map (the pole side) north to the Leader; every tile of a biome that changes turns as the front passes it, with a white flash — a vanished biome to dry land with ice (the sea level dropped), a biome that became cold to frost; the fog is thin, so the whole sea is seen; the HUD, the tools and the toasts step aside, a banner at the bottom says "The Glaciation! The ice spreads from the south pole.", then "Life survived in N biomes." Then the view moves to the middle of the settlements and each shows its fate: one that lives on glows (a gold ring, a chime), one that died fades and gets a small dark ✕ (the dead capital too; a sad note). Only the chapter's data is read (`threatOf`, `G.result.list` with each colony's place): the rules do not change.
- *Session 9c — the result:* a win celebrates: the stars fill in one by one (a note each), "Your life reached N biomes!", the surviving biomes as cards in their colours with the pictures of the creatures that live on there, then Continue, the stars' table, and the atlas cards learned this chapter (a tap opens one). A loss is gentle: "Almost! Life held on in N of K biomes.", the checkpoints first, then "Life always finds a way. One change can be enough:" with the one most useful tip (the first biome that stays without life and the creature that could live there, with its picture) and a button to the atlas card that explains it (Adaptation; the glaciation's card when no creature of the kingdom can live there yet); the rest of the tips below. The Earth screen shows chapter 2 as a locked era card: a coast under a padlock, "Devonian: life comes onto land".
- *Session 11e — the result of a catastrophe in pulses:* the show of each pulse spreads from the river mouth (the capital) in the pulse's colour (the green algae bloom, the dark dead water) instead of the ice from the south; a dead sea is drawn as dark still water, a sea short of oxygen murky green, a coast left to air-breathers dry sand, a forest that got cold with frost. The catastrophe window lists the pulses before the end with what they took; the result (win and loss) shows the chapter's **picture chain** (`cat.chain`, decision 8 of chapter 2: forest → soil → river → algae → bacteria → no oxygen, drawn small pictures with their words) and its line "Many scientists think this is how it happened…". The first star's row names the land rule ("Life in 3 biomes, 1 of them on land").
- *Prototype (session 5b):* two windows. The catastrophe window (short and dramatic: what happened, the real extinction's fact, how many biomes kept life, then who lived and who died in each colony and why, the mentor's line) leads to the result window, which puts the decision first: passed — **Continue** (to the Earth screen); not passed — **Try again from the start of week N** (the starts of the last three weeks are kept; with none yet, **Restart the chapter**). Then the stars with what each asks for, for a loss each biome that stays without life with the nearest creature that could live there, the new atlas cards, and Restart the chapter with a difficulty. A game with a cheat does not record its stars in the progress.

## The goal of the game and the Earth screen

- The Earth screen is a ribbon of six eras and a globe. After each passed chapter the globe fills with the colour of life in the places this era settled: seas, coasts, forests, deserts, continents, poles.
- The Earth screen shows the stars for each chapter and the share of the atlas opened. *Prototype (session 5b): only chapter 1 opens; the other eras are grey "comes in a later version"; the start screen leads there.* From here the next chapter starts, or passed chapters are replayed for stars.
- After chapter 6 comes the finale "Life on the whole Earth" and the whole path of life: from one cell to the whole planet.
- *Session 16i — the finale and the complete campaign* ([chapter6.md](chapter6.md) › 15.1 and › 14 "16i as built"): the result of chapter 6 passed with ★ leads to the finale ("Continue: Life on the whole Earth", the first button) once; after that, and after a replay, its Continue leads to the Earth screen again, and the finale plays from the Earth screen ("Life on the whole Earth", its first button once every chapter has a star). One window plays five parts in order, each going on by itself, a tap or Next skipping to the next: the thaw on chapter 6's map (about 10 s: the ice melts from Skåne to the mountains, the sea covers Doggerland, Höga Kusten rises, the giants fade, reindeer go north and a reindeer hunters' camp appears; "The ice melted. The giants died out: scientists argue why. People came to Sweden."), the globe filling with the six eras' colours, the path of life (one cell → the coasts → the forests → the deserts → the continents → the poles, each with the child's best stars and the kingdom that last passed the chapter), the last atlas card "Life on the whole Earth", and the buttons the Earth screen (Space / Enter), the Atlas, Replay a chapter. **The globe fills chapter by chapter** (Art.globe `fill`): each passed chapter colours its era's place in the colour of one kingdom, so the full globe shows all six — the seas the Sea Dwellers, the coasts the Arthropods, the forests Flora, the deserts the Microworld (the desert crust), the continents the Reptiles, the poles the Mammals (`ERAS[n].globe`). Once all six chapters have a star the Earth screen says "The campaign is complete: life lived through all six eras and filled the whole Earth." with "Complete" beside its title.
- **What carries over between chapters:** the atlas, the stars and the overall progress. Leaders and colonies belong to each chapter: the chapter sets the starting army and the Leader's level.
- **Free play** (after the campaign): a random map; the player picks the kingdom, the catastrophe and the size. The goal is the same: survive the catastrophe.
