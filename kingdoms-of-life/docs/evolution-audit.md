# Evolution audit: is every step worth it? (owner's notes 2 · evolution, 2027-01-01)

> The owner's note (translated): "Evolution now, especially its second step, looks like degradation. Attack and Defence do not grow, tolerances disappear. Check everything and propose how to make evolution worth it. The game actively offers it, and it looks not worth it." Session "notes 2 · evolution" checked every step of every kingdom's line in every chapter (`KINGDOMS[k].lines`, data/units.js, data/adaptations.js, sim/evolution.js, ui/evolution.js), fixed the plain mistakes in the data and rebuilt the Evolution window. The tables at the end are made by a script from the data after the fixes; a fixed number says what it was.

## What was found

- **130 steps** (the Arthropods, the Sea Dwellers and the Microworld in chapters 1–6, Flora in 3–6, the Reptiles in 4–6, the Mammals in 6; five levels each). A step is base form → developed form; the developed form always comes in two variants: the environment one (one more condition, the same numbers) and the combat one (an adaptation: Spines, Venom, Limestone Shell +2 Defence −1 Speed, Keen Eyes +1 Speed, Swift Movement +2 Speed, Camouflage, Acid Secretion, Thick Bark +3 Defence).
- **Attack, Defence and Health never go down.** In no step of any line is the developed form weaker in these three numbers (after the fixes; before them too, except White-rot and the green sulfur bacterium, which had their base form's numbers). They stay **equal** in 10 steps: Attack of Aegirocassis (the filter feeder, chapter 1) and of the Lichen (level 2 of the Microworld in chapters 2 and 3), Defence of Stenodictya, the Conodont, the Starfish, Cheirolepis and the level 1 bacteria of the Microworld (sulfur, soil, green sulfur).
- **The "second step" of the note is most likely the Microworld's level 2 in chapter 2 (and 3): Chlamydomonas → Lichen.** Its window said in red first "Both lose: no longer tolerates 💧 water. Can no longer live in: Shelf Sea, Great Reef", and the table below the fold showed Attack 4 → 4 and Speed 7 → 3 in orange. The gains (Defence 4 → 8, Health 10 → 22, 🐾 ☀ land and dry, +1 Sugar a day) stood in the variant cards and in the table, which needs a scroll on a phone. It is the lesson of chapter 2 (life leaves the water), but nothing said so.
- **55 steps looked worse to a child** before this session: a number lower, a condition lost, an ability lost, or nothing visible better.
  - **8 were plain mistakes with no lesson behind them (fixed, see below).**
  - **47 are trades, the lesson "adaptation is a trade, not a ladder"**, and stay. They are of three kinds (a step can be of two): **Speed lower in 27 steps** (a heavier shell or armour: Lunataspis, the coccolith, the planktonic foraminifer; a bigger body: Mixopterus, Plateosaurus; a long neck: Tanystropheus, Elasmosaurus; a colony, reef or tower that never moves: Volvox, the stromatolite, Prototaxites, the coccolith bloom; the cold: the common lizard, the snow alga); **a condition lost in 12 steps**, each with a move to the other realm (the Lichen and the root fungus leave the water, the desert crust leaves it for the dry land, Hylonomus's shelled egg and Dimetrodon leave the swamp, Basilosaurus and Callichimaera leave the shore for the sea, Archaefructus goes into the lakes and loses ☀, the peat moss, the Aldabra tortoise and Megalania leave the water); **only an ability swapped in 18 steps** (Spines for regrowth on the Starfish, decomposer for light on the sulfur bacteria, the web for wood on White-rot, the wings of Titanomyrma for the army ants' raids).
- **Before this session the window named none of these trades.** It listed what is lost in red above the choice and what is gained only as abilities; the numbers that grow were only in the table below.
- **The variant branches:** every environment variant adds a condition the developed form did not have (tools/data-check.js checks it). Two combat variants gave nothing, the form had the adaptation already (fixed). The Limestone Shell's −1 Speed is its own named trade (its text says it).
- **Price, upkeep, growth:** a developed form costs its base × 1.3 (tools/data-check.js), so a price always goes up; the Mammals' warm food is by level (`WARM_FOOD`), the same for both forms of a level; the week's growth goes down by 1–2 in four steps (Triops 13 → 12 in chapters 4–5, Stenodictya 10 → 8, Triamyxa 10 → 9), which the window does not show.

## Fixed in the data (no lesson behind them)

| Chapter | Step | What was wrong | Now |
|---|---|---|---|
| 3 | Microworld 1: bacterium → green sulfur bacterium | Attack 2, Defence 2, Health 4: the bacterium's own numbers; every other developed bacterium has Attack 3 | Attack 3 |
| 3 | Microworld 3: root fungus → White-rot fungus | Attack 9, Defence 9, Health 30, damage 5–9: the root fungus's numbers, though its price was raised × 1.3 | 11 / 11 / 37, damage 6–11 (as the Root-web fungus, the root fungus's developed form of chapter 4) |
| 5 | Microworld 1: bacterium → Nostoc | lost the bacterium's ◌ stagnant water (the realm change let the check pass) | keeps ◌ |
| 6 | Microworld 1: bacterium → permafrost bacterium | lost ◌ stagnant water the same way | keeps ◌ |
| 3 | Arthropods 3: Eophrynus → Pulmonoscorpius | the combat variant was Venom, which the scorpion has already: the variant gave nothing | Camouflage (a scorpion hides under stones) |
| 3 | Flora 2: horsetail → Calamites | the combat variant was Spines, which Calamites has already | Thick Bark (+3 Defence) |
| 5 | Microworld 4: paramecium → dinoflagellate | 6 shots where the paramecium has 8 | 8 shots |
| 6 | Microworld 4: paramecium → planktonic foraminifer | 6 shots where the paramecium has 8 | 8 shots |

The bot tables (`bot.js --quick`, 6 seeds a row) against the code before the fixes: chapter 3 (all four kingdoms) and chapter 5's Microworld did not move in any row; chapter 6 (with the fat blueprint's move) kept every good Medium row, and five rows moved by one game (good Microworld Hard 17 → 33 %, decent Microworld Medium 17 → 0 %, decent Mammals Hard 67 → 50 %, bigGarrison Mammals 83 → 67 %, hungry Microworld 67 → 50 %).

tools/data-check.js now guards all of it: a developed form of a line never has less Attack, Defence or Health than its base; a form that shows a loss (Speed, a condition the chapter shows, an ability with a line, its shots) has its trade in `EVO_TRADE`; no trade line is left for a form without a loss; a combat variant never gives what the form has already.

## How to make evolution worth it

| # | Option | What it changes | What it costs in balance |
|---|---|---|---|
| 1 | An evolved form never has lower Attack, Defence or Health than the form it came from | True in all 130 steps after the fixes; tools/data-check.js keeps it true | Nothing now. Speed stays free to drop, with a named trade (27 steps) |
| 2 | It keeps the parent's tolerances and adds its own, unless the step is a named trade | After the fixes every lost condition goes with a move to the other realm, the lesson of chapters 2–6; each has its trade line; data-check asks for one | Nothing now. To forbid every loss would remove the lessons (the shelled egg, the lichen on bare rock, the whale that leaves the land) and change the survival of chapters 2–6 |
| 3 | The Evolution window shows before → after, gains green, losses red, and the trade in one line | **Built:** "Both gain: Defence 4 → 8, Health 10 → 22" and "Both lose: Speed 7 → 3" first, "The trade: a fungus and an alga together leave the water for bare rock: slow, but they make their own Sugar" under the losses; the table gives each variant's number with its difference ("8 +4"), a loss red, its signs gained green and lost struck out in red | None: no number of the game changes. The window is one line taller |
| 4 | Experience or a level bonus for a new generation (say +1 Attack for the first week, or Leader experience for the first evolution) | Evolution gets a reward beyond the form's own numbers | Every bot table of every chapter moves: the bots evolve for their settlers anyway, so the good rows would rise above the 70–90 % target; the lesson "the creatures alive do not change" blurs |
| 5 | Raise Speed where it drops | The 27 Speed trades go | The order of turns in battle changes for 27 creatures; most are the "heavier, tougher" lesson |

**Recommended: 1 + 2 as data rules (done, checked by tools/data-check.js) and 3 (built).** They need no change of balance and keep the lesson: adaptation is a trade, and the window now says what each trade buys. Not now: 4 (it moves the balance of every chapter) and 5. The game's offer: the town's advice no longer pushes the mutation of the week for a variant that cannot live in the capital or the next settlers' biome while the base form can (sim/evolution.js `evoLosesHome`); the goal line's steps ask for a variant only when a settlement needs it, so they stay. What could come later: the Nest card and the goal line could name the gain with the offer ("Lichen: lives on land, +12 Health").

## How to read the tables

One table per kingdom and chapter. A number is base → developed form (its own numbers, without a combat adaptation); **bold with ↓** when lower; "(was N)" when this session fixed it. "Tolerates": the base form's signs (only those the chapter shows: 💧 🐾 from chapter 2, 🌑 in chapter 5), then what the developed form gains (+) and loses (−). "Abilities": the traits lost (−) and gained (+) by their ids (`fast`, `tough`, `shooter`, `cheap`, `armour`, `slow` have no line of their own: their effect is a number). "Variants": the environment adaptation with its sign · the combat adaptation. "Looks worse?": what a child sees as a loss, then the trade's line the window shows (`EVO_TRADE`); "—" when nothing is lost.

## The tables

#### Arthropods, chapter 1

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Trilobite → Asaphus | 3→4 | 3→4 | 5→6 | 5→5 | 1–2→1–3 | — | — | Cold Tolerance ❄ · Limestone Shell | — |
| 2 | Chasmataspis → Lunataspis | 5→6 | 5→8 | 12→17 | **7→5 ↓** | 2–4→3–5 | ◌ | −fast +tough | Deep Dwelling ⬇ · Spines | Speed down. The trade: A heavier shell: slower, but much harder to hurt. |
| 3 | Sea scorpion → Megalograptus | 8→10 | 7→9 | 25→31 | 6→6 | 4–7→5–9 | — | — | Thrifty Breathing ◌ · Keen Eyes | — |
| 4 | Anomalocaris → Aegirocassis | 11→11 | 10→14 | 55→100 | **6→5 ↓** | 8–14→9–15 | — | −doubleStrike +filter | Deep Dwelling ⬇ · Camouflage | Speed down, loses doubleStrike. The trade: A gentle giant: it filters food from the water, so it strikes once, not twice. |
| 5 | Pentecopterus → Jaekelopterus (comes in chapter 2) | 16→20 | 15→19 | 140→175 | 7→7 | 18–30→22–38 | — | — | Thrifty Breathing ◌ · Spines | — |

#### Arthropods, chapter 2

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Phacops → Gerastos | 3→4 | 3→4 | 5→6 | 5→5 | 1–2→1–3 | 💧 | — | Deep Dwelling ⬇ · Limestone Shell | — |
| 2 | Pneumodesmus → Eoarthropleura | 4→6 | 6→8 | 12→17 | 4→4 | 2–4→3–5 | 🐾 |  +tough | Cold Tolerance ❄ · Spines | — |
| 3 | Trigonotarbid → Gondwanascorpio | 8→10 | 7→9 | 25→31 | 6→6 | 4–7→5–9 | 🐾 | — | Water Saving ☀ · Venom | — |
| 4 | Eurypterus → Mixopterus | 11→14 | 10→13 | 55→69 | **7→6 ↓** | 8–14→10–17 | 💧; +◌ | −fast +doubleStrike | Deep Dwelling ⬇ · Spines | Speed down. The trade: A bigger body with long claws: it strikes twice, but moves slower. |
| 5 | Pterygotus → Jaekelopterus | 16→20 | 15→19 | 140→175 | 7→7 | 18–30→22–38 | 💧 | — | Thrifty Breathing ◌ · Spines | — |

#### Arthropods, chapter 3

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Euproops → Paleolimulus | 3→4 | 4→5 | 6→7 | 4→4 | 1–2→1–3 | 💧◌ |  +tough | Deep Dwelling ⬇ · Spines | — |
| 2 | Roachoid → Stenodictya | 4→6 | 5→5 | 11→13 | 5→8 | 2–4→3–5 | 🐾 | −decomposer +fly | Water Saving ☀ · Swift Movement | loses decomposer. The trade: It flies and drinks plant juice, so it no longer breaks down the dead. |
| 3 | Eophrynus → Pulmonoscorpius | 8→10 | 8→9 | 25→31 | 6→6 | 4–7→5–9 | 🐾; +☀ | −noRetaliation +venom | Cold Tolerance ❄ · Camouflage | fixed: the combat variant was Venom, which it had already; now: loses noRetaliation. The trade: A venom sting instead of a firm grip: the enemy strikes back, but loses Attack. |
| 4 | Euphoberia → Arthropleura | 9→11 | 13→16 | 70→110 | 4→4 | 6–11→7–13 | 🐾 | −spines +tough | Water Saving ☀ · Spines | loses spines. The trade: A giant with thick armour instead of spines. |
| 5 | Meganeura → Meganeuropsis | 17→21 | 13→16 | 120→150 | 9→9 | 16–28→20–34 | 🐾 | — | Water Saving ☀ · Keen Eyes | — |

#### Arthropods, chapter 4

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Euestheria → Triops | 3→4 | 4→5 | 5→7 | 4→5 | 1–2→1–3 | 💧◌☀ |  +tough | Acid Resistance ⚗ · Spines | — |
| 2 | Triassoblatta → Triamyxa | 5→6 | 5→7 | 12→15 | 5→5 | 2–4→3–5 | 🐾 |  +tough | Water Saving ☀ · Swift Movement | — |
| 3 | Rosamygale → Triassaraneus | 8→10 | 7→9 | 25→31 | 6→6 | 4–7→5–9 | 🐾; +☀ | −noRetaliation +web | Cold Tolerance ❄ · Venom | loses noRetaliation. The trade: A spider with a web: it slows the enemies next to it instead of holding its prey. |
| 4 | Pemphix → Crayfish | 11→14 | 12→15 | 55→69 | 5→5 | 8–14→10–17 | 💧; +🐾◌ | −tough +crush | Cold Tolerance ❄ · Spines | — |
| 5 | Mesotitan → Gigatitan | 16→20 | 15→19 | 140→175 | 7→8 | 18–30→22–37 | 🐾; +☀ |  +spines | Cold Tolerance ❄ · Keen Eyes | — |

#### Arthropods, chapter 5

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Eosestheria → Triops | 3→4 | 4→5 | 5→7 | 4→5 | 1–2→1–3 | 💧◌☀; +🌑 |  +tough | Acid Resistance ⚗ · Spines | — |
| 2 | Kalligramma → Stingless bee | 5→6 | 4→6 | 11→14 | 7→8 | 2–4→3–5 | 🐾; +☀ |  +fast | Cold Tolerance ❄ · Venom | — |
| 3 | Mesolimulus → Callichimaera | 7→10 | 9→10 | 26→32 | 4→6 | 4–7→5–9 | 💧🐾◌;  −🐾 | −rollUp +crush | Deep Dwelling ⬇ · Spines | loses 🐾, loses rollUp. The trade: A swimming crab with paddle legs: it lives in open water, not on the shore. |
| 4 | Jurassic water bug → Lethocerus | 12→15 | 10→13 | 52→66 | 6→6 | 8–14→10–17 | 💧◌ |  +venom | Cold Tolerance ❄ · Keen Eyes | — |
| 5 | Termite mound → Ant colony | 13→17 | 19→23 | 160→200 | 0→0 | 16–26→20–32 | 🐾🌑; +☀ | −decomposer +venom | Cold Tolerance ❄ · Spines | loses decomposer. The trade: Ants hunt with venom: they do not eat dead wood as termites do. |

#### Arthropods, chapter 6

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Copepod → Antarctic krill | 3→4 | 4→5 | 5→7 | 5→6 | 1–2→1–3 | 💧; +🧊⬇❄ |  +tough | Thrifty Breathing ◌ · Spines | — |
| 2 | Prodryas → Mourning cloak | 5→6 | 4→6 | 11→14 | 7→8 | 2–4→3–5 | 🐾; +🧊❄ |  +fast | Water Saving ☀ · Camouflage | — |
| 3 | Amber ant → Red wood ant | 7→10 | 9→11 | 26→32 | 5→5 | 4–7→5–9 | 🐾; +🧊❄ |  +nest | Water Saving ☀ · Spines | — |
| 4 | Titanomyrma → Army ants | 12→15 | 10→13 | 52→66 | 6→6 | 8–14→10–17 | 🐾; +☀ | −fly +raid, venom | Cold Tolerance ❄ · Keen Eyes | loses fly. The trade: Army ants march on foot: no wings, but they raid in huge columns. |
| 5 | Leafcutter colony → Honeybee hive | 13→17 | 19→23 | 160→200 | 0→0 | 16–26→20–32 | 🐾☀; +🧊❄ |  +venom | Thrifty Breathing ◌ · Spines | — |

#### Sea Dwellers, chapter 1

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Pikaia → Conodont | 2→4 | 3→3 | 4→5 | 7→7 | 1–2→1–3 | — | — | Cold Tolerance ❄ · Swift Movement | — |
| 2 | Sea urchin → Starfish | 4→6 | 6→6 | 12→15 | 4→4 | 2–4→3–5 | ⬇ | −spines +regen10 | Thrifty Breathing ◌ · Venom | loses spines. The trade: No spines, but a starfish grows back what it loses. |
| 3 | Arandaspis → Astraspis | 8→10 | 10→12 | 25→31 | 6→6 | 4–7→5–9 | — | — | Cold Tolerance ❄ · Keen Eyes | — |
| 4 | Orthoceras → Actinoceras | 11→14 | 11→14 | 55→69 | 6→6 | 8–14→10–17 | ⬇ | — | Thrifty Breathing ◌ · Camouflage | — |
| 5 | Endoceras → Giant Endoceras | 16→20 | 15→19 | 140→175 | 7→7 | 18–30→22–38 | ⬇ | — | Cold Tolerance ❄ · Spines | — |

#### Sea Dwellers, chapter 2

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Climatius → Cheirolepis | 2→4 | 3→3 | 4→5 | 7→7 | 1–2→1–3 | 💧 | — | Thrifty Breathing ◌ · Swift Movement | — |
| 2 | Bactrites → Goniatite | 4→6 | 6→7 | 12→15 | 5→5 | 2–4→3–5 | 💧⬇ | — | Thrifty Breathing ◌ · Camouflage | — |
| 3 | Tiktaalik → Ichthyostega | 8→10 | 8→10 | 28→34 | 5→5 | 4–7→5–9 | 💧◌; +🐾 | — | Cold Tolerance ❄ · Camouflage | — |
| 4 | Coccosteus → Dunkleosteus | 11→14 | 14→16 | 55→69 | 6→6 | 8–14→10–17 | 💧 |  +crush | Deep Dwelling ⬇ · Keen Eyes | — |
| 5 | Eusthenopteron → Hyneria | 16→20 | 15→19 | 140→175 | 7→7 | 18–30→22–38 | 💧 | — | Thrifty Breathing ◌ · Camouflage | — |

#### Sea Dwellers, chapter 3

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Akmonistion → Falcatus | 3→4 | 2→3 | 4→5 | 7→8 | 1–2→1–3 | 💧❄ | — | Acid Resistance ⚗ · Swift Movement | — |
| 2 | Goniatites → Metacoceras | 4→6 | 6→7 | 12→15 | 5→5 | 2–4→3–5 | 💧⬇ | — | Thrifty Breathing ◌ · Camouflage | — |
| 3 | Proterogyrinus → Hylonomus | 8→10 | 7→8 | 28→30 | 5→7 | 4–7→5–9 | 💧🐾◌; +☀ −💧◌ | −tough +fast | Cold Tolerance ❄ · Camouflage | loses 💧◌. The trade: The egg with a shell: it breeds on dry land, far from water, but no longer lives in it. |
| 4 | Ophiacodon → Dimetrodon | 11→14 | 11→13 | 55→69 | 6→6 | 8–14→10–17 | 💧🐾◌; +☀ −💧◌ | −tough +sail | Cold Tolerance ❄ · Keen Eyes | loses 💧◌. The trade: A land hunter with a sail: it lives on dry land, no longer in the swamp. |
| 5 | Edestus → Helicoprion | 16→20 | 14→17 | 140→175 | 7→7 | 18–30→22–38 | 💧 | — | Deep Dwelling ⬇ · Spines | — |

#### Sea Dwellers, chapter 4

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Perleidus → Ceratodus | 3→4 | 3→4 | 5→7 | **7→6 ↓** | 1–2→1–3 | 💧; +◌ | −fast +tough | Acid Resistance ⚗ · Camouflage | Speed down. The trade: A lungfish: it breathes air in stagnant water, but swims slower. |
| 2 | Ceratites → Germanonautilus | 5→6 | 5→7 | 12→15 | 5→5 | 2–4→3–5 | 💧; +⬇ |  +tough | Thrifty Breathing ◌ · Camouflage | — |
| 3 | Gerrothorax → Mastodonsaurus | 8→10 | 8→9 | 26→33 | 4→5 | 4–7→5–9 | 💧◌; +🐾 | −noRetaliation +tough | Cold Tolerance ❄ · Spines | loses noRetaliation. The trade: A giant amphibian that walks on land too: tough, but the enemy can strike back. |
| 4 | Nothosaurus → Tanystropheus | 11→14 | 11→13 | 55→69 | **7→6 ↓** | 8–14→10–17 | 💧🐾 | −fast +pierce | Cold Tolerance ❄ · Camouflage | Speed down. The trade: A very long neck catches fish from afar, but it moves slower. |
| 5 | Cymbospondylus → Shonisaurus | 16→20 | 15→19 | 140→175 | 8→8 | 18–30→22–37 | 💧 | −fast +tough | Cold Tolerance ❄ · Keen Eyes | — |

#### Sea Dwellers, chapter 5

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Leptolepis → Sturgeon | 3→4 | 3→5 | 5→8 | **7→5 ↓** | 1–2→1–3 | 💧; +◌🌑 | −fast +tough | Cold Tolerance ❄ · Camouflage | Speed down. The trade: A big armoured fish of the river bottom: slower, but tough. |
| 2 | Dactylioceras → Eutrephoceras | 5→6 | 5→7 | 12→15 | 5→5 | 2–4→3–5 | 💧; +⬇ |  +tough | Thrifty Breathing ◌ · Camouflage | — |
| 3 | Santanachelys → Archelon | 7→9 | 10→12 | 28→36 | 4→5 | 3–6→4–8 | 💧🐾 |  +tough | Cold Tolerance ❄ · Spines | — |
| 4 | Plesiosaurus → Elasmosaurus | 11→14 | 11→13 | 55→69 | **7→6 ↓** | 8–14→10–17 | 💧 | −fast +pierce | Cold Tolerance ❄ · Camouflage | Speed down. The trade: A neck longer than its body: slower, but its bite reaches further. |
| 5 | Tylosaurus → Mosasaurus | 16→20 | 15→19 | 140→175 | 8→8 | 18–30→22–37 | 💧 | −fast +crush | Cold Tolerance ❄ · Keen Eyes | — |

#### Sea Dwellers, chapter 6

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Knightia → Atlantic herring | 3→4 | 3→4 | 5→7 | 7→7 | 1–2→1–3 | 💧; +❄⬇ |  +tough | Thrifty Breathing ◌ · Camouflage | — |
| 2 | Atlantic cod → Antarctic icefish | 5→6 | 5→6 | 12→14 | 6→7 | 2–4→3–5 | 💧❄; +🧊⬇ | −tough +fast | Thrifty Breathing ◌ · Keen Eyes | — |
| 3 | Puijila → Ringed seal | 7→9 | 9→11 | 28→35 | 5→5 | 3–6→4–8 | 💧🐾; +🧊❄ |  +fast | Deep Dwelling ⬇ · Camouflage | — |
| 4 | Ambulocetus → Basilosaurus | 12→15 | 11→13 | 56→70 | 6→7 | 8–14→10–17 | 💧🐾; +❄ −🐾 |  +fast | Deep Dwelling ⬇ · Keen Eyes | loses 🐾. The trade: A whale of the open sea: its legs are tiny, so it no longer walks on land. |
| 5 | Livyatan → Blue whale | 17→19 | 15→20 | 150→210 | 7→7 | 19–31→22–36 | 💧; +🧊⬇❄ | −crush +filter, tough | Thrifty Breathing ◌ · Spines | loses crush. The trade: It filters krill instead of crushing prey: the biggest animal ever. |

#### Microworld, chapter 1

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Bacterium → Sulfur bacterium | 2→3 | 2→2 | 4→4 | 5→5 | 1–2→1–3 | ◌ | −decomposer | Deep Dwelling ⬇ · Camouflage | loses decomposer. The trade: It makes food from sulfur, so it no longer breaks down the dead. |
| 2 | Chlamydomonas → Volvox | 4→5 | 4→5 | 10→20 | **7→5 ↓** | 2–4→2–5 | — | −fast | Cold Tolerance ❄ · Swift Movement | Speed down. The trade: Cells in a ball: twice the Health, but the ball rolls slower. |
| 3 | Amoeba → Arcella | 7→9 | 6→9 | 22→28 | 5→5 | 4–7→5–9 | ◌ | — | Deep Dwelling ⬇ · Acid Secretion | — |
| 4 | Paramecium → Stentor | 10→12 | 9→11 | 45→56 | 6→6 | 7–12→8–14, shots 8→8 | — |  +shooterRegrow | Thrifty Breathing ◌ · Keen Eyes | — |
| 5 | Cyanobacterial mat → Stromatolite | 14→16 | 16→22 | 160→220 | **2→0 ↓** | 15–25→16–28 | ◌ | −slow +immobile, spawnBacteria, sugarDaily | Cold Tolerance ❄ · Limestone Shell | Speed down, never moves. The trade: A reef of layers: it never moves, but it is huge and sends out bacteria. |

#### Microworld, chapter 2

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Bacterium → Soil bacterium | 2→3 | 2→2 | 4→4 | 5→5 | 1–2→1–3 | 💧◌; +🐾 |  +fixNitrogen | Water Saving ☀ · Camouflage | — |
| 2 | Chlamydomonas → Lichen | 4→4 | 4→8 | 10→22 | **7→3 ↓** | 2–4→2–4 | 💧; +🐾☀ −💧 | −fast +tough, sugarDaily | Cold Tolerance ❄ · Acid Secretion | Speed down, loses 💧. The trade: A fungus and an alga together leave the water for bare rock: slow, but they make their own Sugar. |
| 3 | Chytrid → Root fungus | 7→9 | 6→9 | 22→30 | **5→4 ↓** | 4–7→5–9 | 💧◌⬇; +🐾 −💧◌⬇ |  +web | Water Saving ☀ · Venom | Speed down, loses 💧◌⬇. The trade: Threads in the soil: it leaves the water for land, beside the plant roots. |
| 4 | Paramecium → Stentor | 10→12 | 9→11 | 45→56 | 6→6 | 7–12→8–14, shots 8→8 | 💧 |  +shooterRegrow | Thrifty Breathing ◌ · Keen Eyes | — |
| 5 | Nematothallus → Prototaxites | 14→16 | 16→22 | 160→220 | **2→0 ↓** | 15–25→16–28 | 🐾 | −slow +immobile, spawnBacteria, humusDouble | Water Saving ☀ · Acid Secretion | Speed down, never moves. The trade: A fungus tower as tall as a tree: it never moves, but its Humus gives more. |

#### Microworld, chapter 3

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Bacterium → Green sulfur bacterium | 2→3 (was 2) | 2→2 | 4→4 | 5→5 | 1–2→1–3 | 💧◌ | −decomposer | Deep Dwelling ⬇ · Camouflage | fixed: its numbers were 2/2/4; now: loses decomposer. The trade: It makes food from light and sulfur, so it no longer breaks down the dead. |
| 2 | Chlamydomonas → Lichen | 4→4 | 4→8 | 10→22 | **7→3 ↓** | 2–4→2–4 | 💧; +🐾☀ −💧 | −fast +tough, sugarDaily | Cold Tolerance ❄ · Acid Secretion | Speed down, loses 💧. The trade: A fungus and an alga together leave the water for bare rock: slow, but they make their own Sugar. |
| 3 | Root fungus → White-rot fungus | 9→11 (was 9) | 9→11 (was 9) | 30→37 (was 30) | 4→4 | 5–9→6–11 | 🐾 | −web +rotWood | Water Saving ☀ · Venom | fixed: its numbers were 9/9/30; now: loses web. The trade: It breaks down wood instead of spinning threads that slow the enemy. |
| 4 | Paramecium → Stentor | 10→12 | 9→11 | 45→56 | 6→6 | 7–12→8–14, shots 8→8 | 💧 |  +shooterRegrow | Thrifty Breathing ◌ · Keen Eyes | — |
| 5 | Cyanobacterial mat → Stromatolite | 14→16 | 16→22 | 160→220 | **2→0 ↓** | 15–25→16–28 | 💧◌ | −slow +immobile, spawnBacteria, sugarDaily | Cold Tolerance ❄ · Limestone Shell | Speed down, never moves. The trade: A reef of layers: it never moves, but it is huge and sends out bacteria. |

#### Microworld, chapter 4

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Bacterium → Desert-crust cyanobacterium | 2→3 | 2→3 | 4→5 | **5→4 ↓** | 1–2→1–3 | 💧◌; +🐾☀ −💧◌ | −cheap, decomposer | Cold Tolerance ❄ · Camouflage | Speed down, loses 💧◌, loses decomposer. The trade: A crust on desert sand: it leaves the water for dry land and no longer eats the dead. |
| 2 | Chlamydomonas → Coccolithophore | 4→5 | 4→5 | 10→12 | **7→6 ↓** | 2–4→3–5 | 💧 | −fast +tough | Cold Tolerance ❄ · Limestone Shell | Speed down. The trade: Chalk plates as armour: tougher, but it swims slower. |
| 3 | Root fungus → Root-web fungus | 9→11 | 9→11 | 30→37 | 4→4 | 5–9→6–11 | 🐾; +❄ | −decomposer, web +waterRoots | Water Saving ☀ · Acid Secretion | loses decomposer, web. The trade: Its threads bring water to roots instead of eating the dead and slowing enemies. |
| 4 | Paramecium → Stentor | 10→12 | 9→11 | 45→56 | 6→6 | 7–12→8–14, shots 8→8 | 💧 |  +shooterRegrow | Thrifty Breathing ◌ · Keen Eyes | — |
| 5 | Cyanobacterial mat → Stromatolite | 14→16 | 16→22 | 160→220 | **2→0 ↓** | 15–25→16–28 | 💧◌ | −slow +immobile, spawnBacteria, sugarDaily | Cold Tolerance ❄ · Limestone Shell | Speed down, never moves. The trade: A reef of layers: it never moves, but it is huge and sends out bacteria. |

#### Microworld, chapter 5

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Bacterium → Nostoc | 2→3 | 2→3 | 4→5 | 5→5 | 1–2→1–3 | 💧◌🌑; +🐾☀ | −cheap, decomposer +fixNitrogen | Cold Tolerance ❄ · Camouflage | fixed: lost ◌ by mistake; now: loses decomposer. The trade: It takes nitrogen from the air instead of breaking down the dead. |
| 2 | Coccolithophore → Diatom | 5→6 | 5→6 | 12→15 | 6→6 | 3–5→4–6 | 💧; +🌑 | — | Cold Tolerance ❄ · Spines | — |
| 3 | Root-web fungus → Decomposer mould | 11→14 | 11→14 | 37→46 | 4→4 | 6–11→8–14 | 🐾❄🌑 | −waterRoots +decomposer | Water Saving ☀ · Acid Secretion | — |
| 4 | Paramecium → Dinoflagellate | 10→13 | 9→11 | 45→56 | 6→6 | 7–12→9–15, shots 8→8 | 💧; +🌑 | — | Cold Tolerance ❄ · Camouflage | fixed: 6 shots where the base has 8 |
| 5 | Cyanobacterial mat → Coccolith bloom | 14→18 | 16→20 | 160→200 | **2→0 ↓** | 15–25→19–31 | 💧◌ | −slow +immobile, spawnBacteria | Cold Tolerance ❄ · Limestone Shell | Speed down, never moves. The trade: A bloom that covers the sea: it never moves, but it sends out bacteria. |

#### Microworld, chapter 6

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Bacterium → Permafrost bacterium | 2→3 | 2→3 | 4→5 | 5→5 | 1–2→1–3 | 💧◌; +🐾🧊❄ | −cheap | Deep Dwelling ⬇ · Acid Secretion | fixed: lost ◌ by mistake |
| 2 | Chlamydomonas → Snow alga | 4→5 | 4→5 | 10→13 | **7→6 ↓** | 2–4→2–5 | 💧; +🐾🧊❄ | — | Water Saving ☀ · Camouflage | Speed down. The trade: An alga that lives in snow and on land: a little slower. |
| 3 | Root fungus → Reindeer lichen | 9→11 | 9→12 | 30→38 | **4→3 ↓** | 5–9→6–11 | 🐾; +🧊❄ | −decomposer, web +tough, sugarDaily | Water Saving ☀ · Acid Secretion | Speed down, loses decomposer, web. The trade: A lichen of the tundra: slow and tough, it makes Sugar instead of eating the dead. |
| 4 | Paramecium → Planktonic foraminifer | 10→12 | 9→12 | 45→56 | **6→5 ↓** | 7–12→8–14, shots 8→8 | 💧; +❄⬇ | — | Thrifty Breathing ◌ · Limestone Shell | fixed: 6 shots where the base has 8; now: Speed down. The trade: A shell of chalk: tougher, but heavier and slower. |
| 5 | Nummulites → Sea-ice algae | 14→17 | 17→20 | 160→200 | 2→2 | 15–25→19–31 | 💧; +🧊❄ | −tough +feed | Deep Dwelling ⬇ · Camouflage | — |

#### Flora, chapter 3

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Chara → Peat moss | 2→3 | 4→5 | 6→7 | **3→2 ↓** | 1–2→1–3 | 💧❄; +🐾◌ | — | Acid Resistance ⚗ · Thick Bark | Speed down. The trade: It grows on land too, but spreads slower there. |
| 2 | Horsetail → Calamites | 4→6 | 7→9 | 14→18 | 2→2 | 2–4→3–5 | 🐾◌ |  +regrow | Water Saving ☀ · Thick Bark | fixed: the combat variant was Spines, which it had already |
| 3 | Tree fern → Medullosa | 7→9 | 7→9 | 22→27 | 2→2 | 3–6→4–8, shots 6→6 | 🐾◌; +☀ | — | Cold Tolerance ❄ · Keen Eyes | — |
| 4 | Sigillaria → Lepidodendron | 8→10 | 16→20 | 120→150 | 0→0 | 7–12→9–15 | 🐾◌ | — | Cold Tolerance ❄ · Thick Bark | — |
| 5 | Cordaites → Walchia | 13→16 | 17→21 | 160→200 | 2→2 | 14–24→17–30 | 🐾; +☀ |  +resinHeal | Cold Tolerance ❄ · Venom | — |

#### Flora, chapter 4

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Chara → Peat moss | 2→3 | 4→5 | 6→7 | **3→2 ↓** | 1–2→1–3 | 💧❄; +🐾◌ | — | Acid Resistance ⚗ · Thick Bark | Speed down. The trade: It grows on land too, but spreads slower there. |
| 2 | Pleuromeia → Isoetites | 4→5 | 7→9 | 14→17 | 2→2 | 2–4→3–5 | 🐾☀; +💧 | — | Acid Resistance ⚗ · Thick Bark | — |
| 3 | Dictyophyllum → Dicroidium | 7→9 | 8→10 | 26→32 | 2→2 | 3–6→4–8, shots 6→8 | 🐾; +☀ | — | Cold Tolerance ❄ · Thick Bark | — |
| 4 | Voltzia → Petrified Forest tree | 10→13 | 14→17 | 65→80 | 0→0 | 8–13→10–16 | 🐾☀ | −resinHeal +fallingTrunk | Cold Tolerance ❄ · Thick Bark | loses resinHeal. The trade: A giant trunk that falls on its enemies instead of healing with resin. |
| 5 | Ginkgoites → Bjuvia | 14→18 | 18→23 | 160→200 | 0→0 | 16–26→20–32 | 🐾; +☀ | −tough +venom | Cold Tolerance ❄ · Spines | — |

#### Flora, chapter 5

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Korsaröd royal fern → Tempskya | 3→4 | 5→6 | 7→9 | 2→2 | 1–2→1–3 | 🐾🌑 |  +tough | Cold Tolerance ❄ · Thick Bark | — |
| 2 | Williamsonia → Archaefructus | 4→5 | 8→9 | 15→17 | 0→2 | 2–4→3–5 | 🐾☀; +💧🌑 −☀ | −immobile +regrow | Cold Tolerance ❄ · Thick Bark | loses ☀. The trade: An early flower of the lakes: it lives in water, so it no longer stands drought. |
| 3 | Monkey puzzle → Wollemi pine | 7→9 | 10→12 | 30→37 | 0→0 | 3–6→4–8 | 🐾; +☀ | −spines +resinHeal | Cold Tolerance ❄ · Spines | loses spines. The trade: Resin that heals its neighbours instead of spines. |
| 4 | Archaeanthus → Magnolia | 10→13 | 14→17 | 64→80 | 0→0 | 8–13→10–16, shots 0→8 | 🐾 | −tough +shooter | Cold Tolerance ❄ · Thick Bark | — |
| 5 | Dawn redwood → Sequoia | 14→18 | 18→23 | 160→200 | 0→0 | 16–26→20–32 | 🐾❄ | −tough +fallingTrunk | Water Saving ☀ · Thick Bark | — |

#### Flora, chapter 6

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Azolla → Peat moss | 3→4 | 5→6 | 7→9 | 2→2 | 1–2→1–3 | 💧; +🐾🧊❄ −💧 | −fixNitrogen +regrow | Water Saving ☀ · Thick Bark | loses 💧, loses fixNitrogen. The trade: A moss of the cold bogs: it leaves the water and regrows instead of taking nitrogen. |
| 2 | Early grass → C4 grass | 4→5 | 8→9 | 15→17 | 0→0 | 2–4→3–5 | 🐾; +☀🧊❄ | — | Thrifty Breathing ◌ · Thick Bark | — |
| 3 | Wild rose → Mountain avens | 7→9 | 10→12 | 30→37 | 0→0 | 3–6→4–8 | 🐾; +🧊❄ | −spines +fixNitrogen | Water Saving ☀ · Spines | loses spines. The trade: It takes nitrogen from the air instead of growing spines. |
| 4 | Amber tree → Norway spruce | 10→13 | 14→17 | 64→80 | 0→0 | 8–13→10–16 | 🐾; +🧊❄ | — | Water Saving ☀ · Thick Bark | — |
| 5 | Nypa palm → Baobab | 14→18 | 18→23 | 160→200 | 0→0 | 16–26→20–32 | 🐾; +☀ | −tough +fallingTrunk | Cold Tolerance ❄ · Thick Bark | — |

#### Reptiles, chapter 4

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Megachirella → Clevosaurus | 4→5 | 3→4 | 6→8 | 6→6 | 1–2→1–3 | 🐾☀ |  +tough | Cold Tolerance ❄ · Camouflage | — |
| 2 | Icarosaurus → Eudimorphodon | 6→7 | 5→6 | 13→16 | 7→9 | 2–4→3–5 | 🐾☀ | −fast +fly | Cold Tolerance ❄ · Keen Eyes | — |
| 3 | Euparkeria → Eoraptor | 9→11 | 7→9 | 28→35 | 7→8 | 4–7→5–9 | 🐾☀ | — | Cold Tolerance ❄ · Swift Movement | — |
| 4 | Rutiodon → Mystriosuchus | 13→16 | 12→15 | 66→83 | 6→6 | 9–15→11–19 | 💧🐾◌☀ |  +tough | Acid Resistance ⚗ · Spines | — |
| 5 | Herrerasaurus → Plateosaurus | 18→21 | 16→21 | 165→210 | **8→7 ↓** | 20–34→24–40 | 🐾☀ | −doubleStrike +tough | Cold Tolerance ❄ · Spines | Speed down, loses doubleStrike. The trade: A big plant eater: slower and strikes once, but much tougher. |

#### Reptiles, chapter 5

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Heterodontosaurus → Oryctodromeus | 4→5 | 3→4 | 6→8 | **7→6 ↓** | 1–2→1–3 | 🐾☀; +🌑 | −fast +tough | Cold Tolerance ❄ · Camouflage | Speed down. The trade: A digger that hides in a burrow: slower, but tougher. |
| 2 | Archaeopteryx → Asteriornis | 6→7 | 5→6 | 13→16 | 7→8 | 2–4→3–5 | 🐾☀; +🌑 |  +tough | Cold Tolerance ❄ · Keen Eyes | — |
| 3 | Stegosaurus → Ankylosaurus | 8→10 | 10→13 | 30→38 | 4→4 | 4–7→5–9 | 🐾☀ | −spines +crush, tough | Cold Tolerance ❄ · Spines | loses spines. The trade: Thick armour and a crushing blow instead of spines. |
| 4 | Allosaurus → Giganotosaurus | 14→17 | 11→14 | 62→78 | 7→7 | 10–16→12–20 | 🐾☀ |  +crush | Cold Tolerance ❄ · Keen Eyes | — |
| 5 | Brachiosaurus → Argentinosaurus | 17→20 | 18→22 | 190→240 | 5→5 | 20–34→24–40 | 🐾☀ |  +crush | Cold Tolerance ❄ · Spines | — |

#### Reptiles, chapter 6

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Amber gecko → Common lizard | 4→5 | 3→4 | 6→8 | **7→6 ↓** | 1–2→1–3 | 🐾☀; +🧊❄ |  +tough | Thrifty Breathing ◌ · Camouflage | Speed down. The trade: A lizard of the cold north: it lives in frost, but moves a little slower. |
| 2 | Giant penguin → Emperor penguin | 6→7 | 5→7 | 13→16 | 6→6 | 2–4→3–5 | 💧🐾☀; +🧊⬇❄ |  +crowd | Thrifty Breathing ◌ · Spines | — |
| 3 | Stupendemys → Aldabra giant tortoise | 7→8 | 10→13 | 30→38 | **4→3 ↓** | 3–6→4–7 | 💧🐾☀;  −💧 |  +tough | Cold Tolerance ❄ · Spines | Speed down, loses 💧. The trade: A land tortoise: it no longer swims in rivers and walks slowly, but its shell is thicker. |
| 4 | Phorusrhacos → Titanis | 14→17 | 10→12 | 56→68 | 8→8 | 9–15→11–18 | 🐾☀ | −fast +swift, lunge | Warm Fur or Feathers 🧊 · Keen Eyes | — |
| 5 | Titanoboa → Megalania | 17→21 | 16→19 | 170→210 | 5→6 | 18–30→22–36 | 💧🐾☀;  −💧 | −squeeze +venom | Cold Tolerance ❄ · Camouflage | loses 💧, loses squeeze. The trade: A giant land lizard with a venom bite: it left the rivers and does not squeeze. |

#### Mammals, chapter 6

| Level | Base → developed | Attack | Defence | Health | Speed | Damage | Tolerates: base; gained / lost | Abilities lost / gained | Variants: environment · combat | Looks worse? |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Purgatorius → Norway lemming | 3→4 | 2→3 | 5→6 | 6→6 | 1–2→1–3 | 🐾🧊❄ |  +tough | Water Saving ☀ · Camouflage | — |
| 2 | Icaronycteris → Northern bat | 5→6 | 4→5 | 11→14 | 7→8 | 2–4→3–5, shots 4→4 | 🐾🧊❄ |  +fast | Water Saving ☀ · Keen Eyes | — |
| 3 | Eurohippus → Steppe horse | 7→9 | 8→10 | 26→32 | 6→7 | 3–6→4–7 | 🐾🧊❄; +☀ |  +tough | Thrifty Breathing ◌ · Swift Movement | — |
| 4 | Hyaenodon → Grey wolf | 12→15 | 10→12 | 55→68 | 7→7 | 8–14→10–17 | 🐾🧊❄ |  +doubleStrike | Water Saving ☀ · Keen Eyes | — |
| 5 | Paraceratherium → Woolly mammoth | 16→20 | 17→21 | 180→225 | 5→5 | 20–32→24–38 | 🐾🧊❄ | — | Water Saving ☀ · Spines | — |

