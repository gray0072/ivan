# 16. Chapter 6 "Age of Mammals" (Cenozoic): design

> Part of [SPEC.md](../SPEC.md). A short Russian summary for the owner: [chapter6_RU.md](chapter6_RU.md) (not kept in sync).
>
> **Status: a design draft; sessions 16a–16e are built: the data and the frame (chapter 6 opens on the Earth screen after chapter 5, its map can be walked and built in with the five old kingdoms, its three steps run as data and the end is judged; › 14 "16a as built"); and 16c: climate and warm blood (warm-blooded creatures eat Sugar every night and are hungry without it, the Temperature chip and its card with the CO₂ bar's steps, the Sugar "i"'s Warm blood lines, the hint; › 14 "16c as built"); and 16b: the Mammals as the sixth kingdom (the name, the trait line, the red paw flag, both Leaders drawn the 15d way, six kingdom cards in one row; › 14 "16b as built"); and 16e: the catastrophe (the three pulses with their shows, the ice sheet and hard frost on the map, the chain "Why the ice came" with the megafauna debate, the warnings, the land bridge to the Master, the end with the capital's 8 🧊 creatures; › 14 "16e as built"); and 16d: creatures, battle and the map's things (Together and the Mammals' three instincts, the new battle traits, the blueprints glycerol, fat and taurine with their ready parts, the Master and the Lookout; › 14 "16d as built"); and 16i: the finale "Life on the whole Earth" (one window of five parts after chapter 6 is passed with ★ and from the Earth screen, the globe filled chapter by chapter, the campaign complete; › 14 "16i as built"); and 16h's drawings: every chapter 6 creature drawn, the new biomes' battle fields, the dwellings' own pictures, the dawn redwood Lookout, the fat assembly's chains apart (› 14 "16h drawings as built"); and 16f: learning (50 atlas cards with openers and pictures, the "to check" facts checked, the goal line `TUTORIAL_CH6`, the hints, the mentors' lines, the quests and 27 questions, in English, Russian and Swedish; › 14 "16f as built"); and 16g: the bot and the balance (the bot plays six kingdoms with the rules of 13 and the profiles noCoat, hungry and swedenHome; the middle guards' numbers per kingdom; `mistakes-check --ch 6`; › 14 "16g as built"); 16h's playtest and gallery are not.** It is written the way [chapter5.md](chapter5.md) was: concrete enough to build from, and with every decision the owner must make listed with a recommended answer ([Decisions for the owner](#2-decisions-for-the-owner)). All numbers are a first draft for the bot. It is the last chapter of the campaign; the finale "Life on the whole Earth" comes after it (section 15). It is built on top of what chapters 1–5 made: chapters by number (`CHAPTERS[n]`, `MAPS.chN`), lines per chapter (`KINGDOMS[k].lines[n]`), the two hard realms, flyers (`fly`), the catastrophe in pulses (`cat.pulses`, `wilds`, `drowns`, `breathFree`, `deadPassable`, `capitalCounts`, `capitalSafe`, `cat.dead`), a pulse's `co2`, per-kingdom guard numbers (`nFor`), the reshuffle (`shuffle`, `bedSlots`), the fossil map and the fossil bed, the chapter's prices (`prices`, `unitCosts`), the Town Hall, dwellings of other kingdoms and kin (`kin`), the lookout, the carcasses, O₂ and the CO₂ bar, Water a day, the Light chip of chapter 5 (its code, not its rule), the condition with reasons of chapter 5 (🌑 and `darkWhy`), `capital.harbour` of chapter 3, `splitAt` of chapter 5's map. Where something new is needed, the text says **new**. Where this file and an older spec file disagree, the difference is listed as a decision; the older files change only when the owner agrees.
>
> **What chapters 4 and 5 taught this draft.** (1) [chapter4.md](chapter4.md) › 14 "13g as built": the good bot of four kingdoms won only 50–63 % of Medium because the **third biome came too late** and **nitrogen was short**: here every kingdom has at least two biomes that stay in the near and middle rings beside the capital (which counts), and the near ring has two nitrogen sources. (2) **A rule that decides no win teaches nothing** (chapter 4's Water fed only the Meadow; the Cycad Garden was never built): here the new condition 🧊 *is* the end check, the cost of warm blood is paid every night by the kingdom that gains from it, and the chapter adds **no new building**. (3) [chapter5.md](chapter5.md) › 14 "14a as built": where the draft broke a rule of `data-check`, the rule won; so the data rules of this chapter are written down here (6.1) before the numbers. (4) "14c as built": Light as a planet number with a chip and a card worked and is cheap to copy: the Temperature chip copies it (9.3). (5) "14f as built": the goal line that asks for "8 creatures of the right kind in the capital's garrison" led every kingdom to a win on Easy: it is reused with 🧊. (6) The owner's play notes ([docs/owner-notes-1.md](../docs/owner-notes-1.md)): big molecules and hidden gestures were hard at the start, so every blueprint here has at most 8 places with its big parts ready, and nothing new needs a long press or a swipe; every refusal names one way out; a Leader is a living creature with the flag (note 5, session 15d), so the new kingdom's Leader is drawn that way from the start.

## How to read this file

Top down. Section 1 is the whole chapter on one page. Section 2 is the decisions. The rest is detail in the order of chapter 5's file: science (with Sweden), the step from chapter 5, world, creatures, chemistry, map, mechanics, catastrophe, difficulty, learning, the bot, the build plan; then the finale and the open questions.

## 1. The chapter on one page

> **After the asteroid the mammals take the empty world. The Earth is hot, then it cools step by step: Antarctica freezes, grass replaces forests, whales go back to the sea, and at the end the ice covers the north. Warm blood is the ticket into the cold, and it costs food every night.**

- **Era:** the whole Cenozoic, 66 million years ago to the last ice age, about 20 000 years ago (decision 6). The chapter starts in the hot Eocene (palms near the Arctic, crocodiles in Canada's far north, the Messel lake forest in Germany) and cools in three steps that the child sees on a **Temperature** chip and the CO₂ bar: Antarctica freezes (34 million years ago), the sea falls when ice sheets grow (the ice age, from 2.6 million years ago), and at the end the ice sheet covers Scandinavia (the Last Glacial Maximum).
- **The new kingdom: the Warm-blooded, the mammals** (decisions 1–4). Its trait **Warm blood**: every creature lives in the new **🧊 Hard frost** and eats Sugar every night; its play style **team play**: a stack fights better beside its friends ("Together", +1 Attack and +1 Defence for each own stack next to it, at most +2). Its line: Purgatorius → the Norway lemming; the first bat → the northern bat; the Messel horse → the steppe horse; Hyaenodon → the wolf; Paraceratherium (the biggest land mammal ever) → the woolly mammoth. Its Leader is a small furry animal carrying a flag with a paw. **Birds stay with the Reptiles** (they are the dinosaurs that lived on: chapter 5's lesson), and they are warm-blooded too.
- **The catastrophe: the ice age in three steps** (decision 7): pulse 1 **the Great Cooling** (day 29: Antarctica freezes and dies; the forests of Africa and America turn into dry grassland ☀), pulse 2 **the sea falls** (day 43: water is locked in ice, the sea falls 120 m, the Shallow Shelf becomes land: Doggerland by the capital and **Beringia, the land bridge to America**), the end **the Last Glacial Maximum** (day 50: 🧊 on the north, the ice sheet buries Scandinavia, the coastal sea gets cold). Life lives on where creatures stand the frost or where the warm south stays green. **The capital counts** with 8 creatures that live in 🧊.
- **Two new rules for the lesson** (decision 8): (1) **🧊 Hard frost** (`severeCold`, a condition like ❄; who lives in 🧊 also lives in ❄): a creature lives in it if it has **fur, feathers or blubber** (warm-blooded), **antifreeze** in its blood, a body **as salty as the sea**, if it **sleeps** as a bud, spore or seed, or hides **in a nest** or **under the snow** (its card says which, as chapter 5's 🌑); (2) **warm blood eats**: every warm-blooded creature of the player (mammals, birds, seals and whales, a beehive) eats a little Sugar every night; with no Sugar it is hungry (−2 Attack), never dead. The **Temperature** chip (27 °C → 20 → 16 → 9; today about 15) and the CO₂ bar move together at each step: they explain, they decide nothing (9.3).
- **Two HMM3 things:** the **land bridge** that opens when the sea falls (the mirror of chapter 5's High Sea: the map's land joins, a road to America and the Master of the Era) and **Together** in battle (the Warm-blooded's team play).
- **Biomes (11, with the river):** Lake Forest (the capital), Amber Forest (Scandinavia, under the ice at the end), Steppe, Savanna, Rainforest, Shallow Shelf (sea, then land), Coastal Sea, Polar Sea (north and south), Deep Ocean, Prairie (America, the far side), Antarctica (it freezes at pulse 1).
- **Chemistry:** the carbon cycle and climate. The CO₂ bar falls with each step (×4 → ×2.5 → ×1.4 → ×0.65 of the air before people burned coal; today ×1.5); the card shows why less CO₂ means colder, and why white ice makes it colder still (albedo). Warm blood burns sugar (respiration gives heat). New blueprints: **glycerol** (the antifreeze of insects: an army walks the frost without harm), **fat** (blubber and the winter's store: warm-blooded creatures of the army eat nothing at night) and the Master's **taurine** (why cats must eat meat). No new building.
- **Goal:** life in K biomes (2 / 3 / 3) after the Last Glacial Maximum. The capital in the Lake Forest counts with 8 🧊 creatures in its garrison.
- **The lesson of the catastrophe:** CO₂ falls (new mountains weather, plants bury carbon) → the Earth cools → snow stays through the summer → white snow and ice reflect sunlight → colder still → ice sheets grow and the sea falls → land bridges open, animals and later people walk across → life with fur, feathers, blubber, antifreeze or sleep lives on in the north, the rest moves to the warm south or dies. The ice comes and goes in cycles of about 100 000 years, set by the Earth's path round the sun; CO₂ and temperature go up and down together. **The end of the giants** (mammoths, woolly rhinos, cave bears, giant deer) came when the last ice melted: scientists argue whether the fast warming, the hunting of people, or both killed them. The finale shows it (section 15).

## 2. Decisions for the owner

Each decision has a recommendation. The rest of the file is written as if the recommendation is accepted.

| # | Question | Recommended | Why | The other way |
|---|---|---|---|---|
| 1 | The Warm-blooded as the 6th kingdom: mammals only, or mammals and birds together? | **Mammals only.** The kingdom (`KINGDOMS.warm`, it exists as a stub: "Warm blood: tolerate severe cold", the emblem `paw`) is played from chapter 6 with `lines[6]` of mammals. **Its name on the screen: "Mammals"**, with "warm-blooded" in its trait line (the id `warm` and the trait name "Warm blood" stay). The sea mammals (seals, whales) are the Sea Dwellers' ("a team of where you live", chapter 4's decision 1). | School groups the animals with a backbone as mammals, birds, reptiles, amphibians and fish; a child of 10 picks "Mammals" at once. Chapter 5 taught "birds are dinosaurs"; taking the birds away from the Reptiles now would undo it. Warm blood evolved twice (in mammals and in birds): a card says it, and the rule "warm blood eats" applies to both. Linnaeus, a Swede, named the mammals in 1758 (after *mamma*, the milk): the kingdom's first card. | Mammals and birds as one kingdom "Warm-blooded" (true to the trait, but the Reptiles lose their flyers and a 🧊 form, and the start card's name is a word a child must learn). |
| 2 | Its Leader, its line, its numbers | **A Leader like the others**, drawn as 15d draws them (a living creature with the flag): a small furry animal (the line's level 1) with a red flag and a paw; names of fur and the cold: Whisker, Tusk, Woolly, Snowpaw, Hoof, Muzzle, Bristle, Snug. **The line** (6.2): Purgatorius → Norway lemming; Icaronycteris → northern bat (`fly`); Eurohippus (the Messel horse) → steppe horse; Hyaenodon → grey wolf; Paraceratherium → woolly mammoth. Numbers on the template (6.9); the developed forms' environment variant is mostly Water Saving (☀: the savanna and the prairie). | Each level is a famous step of the mammals' story: the first primate relative (chapter 5's fossil comes alive), the first flyers, the horse from the leaves to the grass, the hunters, the giants. Two of the developed forms live in Sweden today (the lemming, the northern bat), the wolf too. | The sabre-tooth in the line (it is the Master here, decision 12); a primate line up to humans (decision 10 says no). |
| 3 | The kingdom trait "tolerate severe cold" | **Warm blood**: every Warm-blooded creature tolerates 🧊 (and so ❄) and **eats Sugar every night** (9.2). The start card's line: "Warm blood: lives in 🧊 hard frost, eats Sugar every night, stronger side by side". | The trait and its price in one line: the reason mammals won the ice age, and the reason reptiles still exist (a lizard eats about a tenth of what a mouse of its weight eats). The price is the lesson "warm costs food" (decision 8). | 🧊 only, no price (the kingdom would win the chapter's test for free). |
| 4 | "Team play": what it means in a battle a child of 10 can see | **Together** (a battle rule of the kingdom, always on): a Warm-blooded stack gets **+1 Attack and +1 Defence for each own stack next to it, at most +2**; the field draws a short warm line between two friends side by side, the panel says "Together: +2 (2 friends beside it)". A kin stack (musk oxen, reindeer in a Warm-blooded army) counts as the kingdom's own. **Instincts** (Leader levels 1, 3, 6): **Huddle** (2 Sugar: a stack and every own stack next to it +2 Defence until their next turn; penguins and musk oxen), **Pack Hunt** (4: an enemy stack −3 Defence until the end of the round; wolves), **Alarm Call** (6: every own stack +1 Speed and +1 Attack this round; a marmot's whistle). | One rule the child sees in the first battle (the lines and the numbers), and it rewards a choice (stand together or spread out). Mammals live in herds, packs and families and care for their young: the card says so. The instincts reuse Roll Up's, Boom's and Bask's code. | Team play only in the instincts (no always-on rule). |
| 5 | Six kingdoms on the start card at 873 × 393 and 740 × 360 | **One row of six cards**, the chapter window widened for six from 640 px to `min(700px, 100vw − 40px)`, so each card is about 108 × 62 px (chapter 4's five were 110 × 62): the flag over the name, a long name on two lines (RU "Членистоногие", "Морские обитатели"; SV long words). `ui-check` at both sizes and in three languages is the first check of 16b. | The child must see all six at once (chapter 4's decision 15). Six cards of the same size as five needs only 60 px more width, which both screens have. | Two rows of three (the Start button may fall under the fold at 740 × 360); a scroll. |
| 6 | The time span and the steps | **The whole Cenozoic in one chapter**, as chapter 5 took the Jurassic and the Cretaceous: the start is the hot Eocene (the Paleocene recovery and the PETM heat are the intro and cards), pulse 1 the Great Cooling (34 million years: Antarctica's ice and the grasslands), pulse 2 the sea falls (the ice age from 2.6 million years), the end the Last Glacial Maximum (about 20 000 years ago). Whales going back to the sea, the horses' teeth and C4 grass are the creatures and their cards. | [world.md](world.md) plans one chapter for the Cenozoic. Every step is a cooling the child can follow on the Temperature chip: one story, not five. "In the game a week stands for millions of years" (chapter 5's licence). | Only the ice age (2.6 million years to now): the whales, the horses, the grass and Messel would be lost. |
| 7 | The catastrophe: one or two pulses; what dies; the capital's fate | **Two pulses and the end, the frame of chapter 5** (29 / 43 / 50; Easy 36 / 57 / 64): the Great Cooling (Antarctica dies under ice; the Savanna and the Prairie get ☀), the sea falls (the Shallow Shelf becomes land; the land bridge opens), the Last Glacial Maximum (🧊 on the Lake Forest, the Steppe, the Shelf and the Polar Sea; ❄ on the Coastal Sea; the Amber Forest of Scandinavia dies under the ice sheet). **What dies:** warm-loving life of the north and the sea life of the shelf; the ice age was not one of the "big five" extinctions. **The megafauna** (mammoth, woolly rhino, cave bear, giant deer, cave lion) lives through the cold (it was built for it) and **dies when the ice melts**: the chain's last step and the finale tell it, with "scientists argue: the fast warming, people's hunting, or both". **The capital counts** (`capitalCounts`) with 8 🧊 creatures in its garrison. | The cold is the test the child can prepare for and see coming (the threat card from day 1). The honest order of events: the mammoths were ice-age animals; they died in the thaw, and why is still argued. A capital that counts with the right garrison was the best-understood goal of chapter 5 (14f's goal line). | The end is the thaw (pulse 2 the ice, the end the melt: the steppe vanishes and the wild megafauna starves as chapter 5's `starve`): truer to the extinction, but the player's own mammoths would die by a rule they cannot prepare for. |
| 8 | The new rules for the lesson (climate: ice, albedo, CO₂, temperature; warm blood costs food) | **Two rules:** (1) **🧊 Hard frost**, a condition (9.1), with the ice sheet (a biome dies, chapter 1's way) and the sea's fall (a biome turns from water to land, chapter 5's flood the other way) as pulse data; (2) **warm blood eats Sugar every night** (9.2). **Temperature** is a chip like Light that the pulses set, with the CO₂ bar beside it (their numbers come from the pulses' `temp` and `co2`); it explains and decides nothing. Reused: ❄ (🧊 includes it), the Light chip's code, the 🌑 reasons' pattern (`iceWhy`), the CO₂ bar and a pulse's `co2`, water and Water a day unchanged. | The child sees both rules every day (the 🧊 chip on each creature card; the Sugar line's "i" says "Warm blood: −3 a night"). The test of the end is the first rule; the second is paid by those who gain from 🧊. A temperature that the child's gardens could change would make the child the cause of the ice age, which is wrong. | Temperature as a rule (colder = more food for warm blood); warm blood as a higher price only (no nightly food). |
| 9 | Who tolerates 🧊? | **Eight reasons, each a word on the card** (`iceWhy`): *fur*, *feathers*, *blubber* (the warm-blooded: they eat at night), *antifreeze* (icefish, the mourning cloak butterfly, permafrost bacteria), *salty* (krill: its body is as salty as the sea, so it does not freeze), *dormant* (buds, spores and seeds wait: spruce, mountain avens, peat moss, snow algae), *nest* (wood ants, the beehive), *under snow* (the common lizard, the snow mould: under the snow it is never much colder than 0 °C). **The Warm Fur or Feathers adaptation** (`warmCoat`, already in `data/adaptations.js`) is the environment variant of warm-blooded creatures of other kingdoms that lack 🧊 (the terror bird Titanis). `data-check`: every creature with 🧊 names its reason; a warm one eats. | The reasons are the real ways (DeVries on fish antifreeze; Storey and Storey on freeze-tolerant insects; Pruitt on life under the snow). They are chemistry the child can test at home: salt water freezes colder than fresh water (the salt on Swedish winter roads). | One rule only ("warm-blooded live in 🧊"): simpler, but the frost would look like the Warm-blooded's private place. |
| 10 | Humans | **A fossil and cards, no human creature.** The Laetoli footprints (3.66 million years, Tanzania) are a fossil on the Savanna; the cards: "Our family" (people are mammals, primates, one kind among millions), "Neanderthals in you" (Svante Pääbo, Nobel Prize 2022), "Painted caves" (Chauvet: people painted cave lions and woolly rhinos), "Did people kill the giants?" (scientists argue), and the finale's "People came after the ice" (reindeer hunters in Skåne; 10 000-year-old chewing gum from Bohuslän). | A game for grades 4–7 must not make people a creature to fight or to hire. The cards say the true and simple version, and the argued one is marked as argued. | A wild group of ice-age hunters on the map; or humans as the mammals' level 5. |
| 11 | Grasses, whales and seals, insects and the Microworld | **Grass is Flora's level 2** (an early grass → a C4 grass of the savanna: it grows from the bottom, so grazing does not kill it; `regrow`); the **horse's teeth** are the horse's card (leaves → grass with glass bits in it → tall teeth). **The Sea Dwellers get the sea mammals**: the ringed seal of the Baltic (a guest from the ice age), the walking whale Ambulocetus → Basilosaurus, Livyatan → the blue whale; and the cold fish (cod → the Antarctic icefish with antifreeze). **Arthropods:** krill, the mourning cloak (it sleeps the winter as a butterfly with antifreeze), wood ants, army ants, the beehive (the bees shiver to keep it warm and eat honey for it). **Microworld:** the permafrost bacterium, the red snow alga (it melts the snow: albedo), the snow mould, the foraminifer (its shells tell old temperatures), the sea-ice algae (the start of the polar food chain). | Each kingdom carries one piece of the chapter's lesson, and each has a 🧊 form at level 1 or 2 (the data rule of 6.1), so every kingdom can win. | Whales in the Warm-blooded's line (the Sea Dwellers would keep only fish). |
| 12 | Third star and the Master of the Era | **The fossil bed of Messel** (Germany, UNESCO; 47 million years: a horse with her foal inside, bats with their colours, "Ida" the primate, birds and insects with their shine), on the home side next to the capital (`bedSlots`, three slots in the Lake Forest); or **the Great Smilodon** (the Master: a sabre-toothed cat at the La Brea tar pits in the Prairie). Its reward is **taurine** (7.6). The Master is on the far side: a land army reaches it after the sea falls (day 43) or an army that swims. | Messel holds the chapter's first half in one place and is home side (chapter 5's rule: the bed never needs the far side). The sabre-tooth is the ice-age hunter a child wants to face; La Brea is where most Smilodon fossils come from; the land bridge makes the way there a story. | **La Brea** as the bed (the megafauna in tar) with the Master at Messel; a **Swedish bed** (Sweden has almost no fossils of this age: the ice scraped them away — the card says it). |
| 13 | The finale "Life on the whole Earth" | **One screen after chapter 6 is passed (★), one session (16i)**: the thaw on chapter 6's map (the ice melts from Sweden, the sea rises over Doggerland, the land rises at Höga Kusten, the giants fade, reindeer and the first people come), then the Earth screen's globe filling with all six colours, the path of life as six pictures (one cell → the coasts → the forests → the deserts → the continents → the poles), the child's own kingdoms and stars per chapter, and the last atlas card "Life on the whole Earth". Buttons: the Atlas, replay a chapter, the Earth screen. Section 15. | [world.md](world.md) promises it. Every part reuses what exists (the pulse show, the chain's pictures, the Earth screen, the atlas); the only new thing is the screen that plays them in order. | A seventh playable "chapter" of today's world (a big new map: not one session). |
| 14 | The map | **40 × 28, Eurasia in the middle** (8.1): the Lake Forest (Europe) with the capital on the coast (`harbour`), Scandinavia north of it, the Steppe east, Africa south behind a ridge with two passes, **America on the east edge across Beringia**, **Antarctica an island along the bottom**. Before pulse 2 the land is three areas (Eurasia and Africa; America; Antarctica until pulse 1), after it one (**new**: `landAreas` by stage in the map data, 8.1). K never needs America (★★ and the Master do). | The whole Earth and both poles at a size the bot can play (chapter 5's 25 s a game). The bridge that opens is the chapter's map story, the mirror of chapter 5's flood. | 44 × 30 with a real Atlantic and both Americas. |
| 15 | O₂, CO₂ and Temperature | **O₂ 21 %, level 4 needs 22 %, level 5 23 %** (chapter 5's small gate and numbers; the card: "scientists think the air had about as much oxygen as today"). **CO₂ bar** ×4 at the start, set by the pulses to 2.5, 1.4 and 0.65 (`co2`, as chapter 4's volcanoes). **Temperature** 27 °C, then 20, 16, 9 (**new** `temp`, data and a chip only). No Light rule (`light` absent: 100 %, no chip). | Chapter 5's gate kept levels 4–5 for the second half at no cost to learn. The CO₂ and Temperature numbers are the lesson; they are round numbers inside the scientists' ranges (3.5: to check). | Temperature from the CO₂ bar by a formula (the child's gardens would cool the planet). |
| 16 | Days | **Pulse 1 on day 29, pulse 2 on day 43, the end on day 50 (Medium, Hard); Easy 36 / 57 / 64**, as chapter 5. | One frame for the bot and the HUD; the last week is the open bridge and the frost coming. | A longer last week. |
| 17 | The start, the legacy and the Sugar | **Chapter 5's start and buildings, plus 5 Sugar** (40): warm blood eats from day 1. Legacy by the best stars of chapter 5: ★ Leader level 3; ★★ +50 % atoms; ★★★ chapter 5's Master molecule **collagen** in the store. | The 13g lesson (nitrogen) is kept by chapter 5's 30 N; the Sugar covers about a week of the start army's food. | The same Sugar as chapter 5. |
| 18 | A new building? | **None.** The grasslands are creatures (grass, horses) and a card; the store of food is the fat blueprint (7.6). | The 13g lesson: a building nobody needs teaches nothing. | A Grassland (the Meadow's level 6, a C4 meadow that needs little water). |
| 19 | The Warm-blooded in chapters 1–5? And the other kingdoms in chapter 6? | **The Warm-blooded only in chapter 6** (`CHAPTERS[6].kingdoms` lists six; replays of 1–5 do not offer them, as chapter 4's decision 17). **All five old kingdoms get `lines[6]`.** | Mammals took over only after the asteroid. | Mammals in chapter 5 replays (as the small ones in burrows). |

## 3. The era: the story and the real science

Every fact goes into an atlas card with its source. Where scientists are not sure, the card says so in a child's words ("scientists still argue"). Facts marked **to check** must be checked before 16f writes the cards; if one is wrong, the card drops it, not the creature. (16f: all checked; the results are in › 14 "16f as built" (1), and the cards follow them where they differ from the tables below.)

### 3.1 Time line

| Million years ago | What happened | In the game |
|---|---|---|
| 66 | The asteroid (chapter 5). Within a million years mammals grow from mouse size to dog size and bigger; plants come back (Corral Bluffs, Colorado: Lyson et al. 2019). **Purgatorius**, a tiny tree climber, is a relative of the primates. | the intro; Warm-blooded level 1 |
| 60–58 | **Titanoboa** (Cerrejón, Colombia), a snake about 13 m long: a cold-blooded giant needs heat, so the tropics were hot (Head et al. 2009; how hot is argued). | Reptiles level 5 |
| 56 | **The PETM** (Paleocene–Eocene Thermal Maximum): in a few thousand years a huge amount of carbon comes into the air (volcanoes of the North Atlantic, maybe methane from the sea floor: argued) and the Earth warms by 5–8 °C; the sea turns more acidic; mammals get smaller for a while (the first horse, Sifrhippus, shrank); the first primates, horses and even-toed hoofed animals spread over the north (McInerney and Wing 2011; Gingerich 2006; Secord et al. 2012). | the intro and card "The great heat"; Temperature 27 °C at the start |
| 54–48 | The warmest time of the Cenozoic: forests near the poles, crocodiles and turtles on Ellesmere Island in the Arctic (Eberle and Greenwood 2012), palm pollen in Arctic mud (Sluijs et al. 2009, to check). **Baltic amber** forms in the forests of Scandinavia (about 44 million years: to check) with insects, spiders and a gecko inside. | the Amber Forest; Arthropods level 3; Reptiles level 1 |
| about 52 | **Icaronycteris** (Wyoming), one of the first bats: it could already fly. | Warm-blooded level 2 |
| about 50–49 | **Pakicetus** (Pakistan), a wolf-sized land animal with a whale's ear bones; its ankle bones show that whales are relatives of hippos (Thewissen et al. 2001; Gingerich et al. 2001). **Ambulocetus**, the "walking whale" (Thewissen et al. 1994). | fossil; Sea Dwellers level 4 |
| about 49 | **The Azolla event**: a tiny floating fern covers the Arctic Ocean for about 800 000 years and buries much carbon; it may have helped the cooling (Brinkhuis et al. 2006; argued). | Flora level 1; card |
| 48–47 | **Messel** (near Darmstadt, Germany; UNESCO 1995): a crater lake whose still, oxygen-poor water kept whole animals: the little horse **Eurohippus** with a foal inside (Franzen et al. 2015), bats with moths in their stomachs and the colour of their fur (Colleary et al. 2015), **Darwinius** "Ida" (a primate; scientists argue how close it is to us: most say a relative of lemurs), the hopping **Leptictidium**, birds, beetles with their metal shine (McNamara et al. 2011). | the fossil bed; Warm-blooded level 3; wild |
| 41–34 | **Basilosaurus**, a whale 18 m long with tiny hind legs (Wadi Al-Hitan, Egypt: "Whale Valley", UNESCO 2005). | Sea Dwellers level 4 |
| 37 | The giant penguin **Palaeeudyptes klekowskii** of Antarctica, maybe 2 m tall (Acosta Hospitaleche 2014; the size is an estimate). | Reptiles level 2 |
| 34 (33.9) | **The Great Cooling** (the Eocene–Oligocene transition): CO₂ falls, and an ice sheet covers Antarctica (DeConto and Pollard 2003; the role of the new sea gaps round Antarctica is argued). In Europe many old mammals die out and new ones come from Asia (the "Grande Coupure", Stehlin 1910). The butterfly **Prodryas** is pressed in the ash of Florissant, Colorado. | pulse 1; Arthropods level 2 |
| 34–23 | **Paraceratherium** (Asia), a hornless rhino about 5 m tall at the shoulder: the biggest land mammal known (its weight is an estimate: 15–20 tonnes). | Warm-blooded level 5 |
| 30–20 | Grass-rich open land spreads (Strömberg 2011). **Puijila**, a walking seal of the Canadian Arctic (Rybczynski et al. 2009). | Flora level 2; Sea Dwellers level 3 |
| about 18 | Horses (Merychippus) get tall teeth that last for a life of chewing grass, which has glass bits (silica) in it and grit on it (MacFadden 2005; how much the grit mattered is argued). | the horse's card |
| 9–8 | **Livyatan**, a sperm whale relative with teeth as long as a ruler, hunts whales (Lambert et al. 2010). C4 grasses spread over the warm grasslands (8–6 million years: Cerling et al. 1997). | Sea Dwellers level 5; Flora level 2 |
| 7–3 | The human line splits from the chimpanzees' (about 7–6 million years, argued). **Laetoli** (Tanzania, 3.66): footprints of upright walkers in volcanic ash, beside the tracks of three-toed horses (Leakey and Hay 1979). "Lucy" (3.2). | fossil; card "Our family" |
| about 3 | The **Isthmus of Panama** joins the Americas (O'Dea et al. 2016): the Great American Interchange; the terror bird **Titanis** walks north, armadillos and ground sloths too. | Reptiles level 4; card |
| 2.58 | **The ice age begins** (the Quaternary): ice sheets come and go in the north, first every 41 000 years, after about 1 million years ago every 100 000 years (Lisiecki and Raymo 2005). The beat is set by the Earth's path round the sun (Milankovitch; Hays, Imbrie and Shackleton 1976); CO₂ and temperature go up and down together (ice cores: Petit et al. 1999; Lüthi et al. 2008, 800 000 years, CO₂ 172–300 parts per million). | pulse 2; card "The ice comes and goes" |
| 0.8–0.004 | The **woolly mammoth** (from about 400 000 years; the last ones on Wrangel Island about 4 000 years ago: Vartanyan et al. 1993), woolly rhino, cave bear, cave lion, giant deer on the **mammoth steppe**, cold, dry grassland from Spain to Canada. | Warm-blooded level 5; wild |
| 0.3 | *Homo sapiens* in Africa (Jebel Irhoud, Hublin et al. 2017); Neanderthals in Europe until about 40 000 years ago (Higham et al. 2014). | cards |
| 0.13–0.115 | The last warm spell before ours (the Eemian): hippos in the Thames; Sweden free of ice. | card "Hippos in London" |
| 0.115–0.0117 | The **Weichselian** ice age: the ice sheet grows over Scandinavia, at its biggest (the **Last Glacial Maximum**, about 26 000–19 000 years ago: Clark et al. 2009) about 3 km thick over the Gulf of Bothnia (to check); the sea about 120–130 m lower (Lambeck et al. 2014): **Doggerland** joins Britain to Europe, **Beringia** Asia to America; the Earth about 6 °C colder than before people burned coal (Tierney et al. 2020; others say 4–5 °C); CO₂ about 185 parts per million. People paint cave lions and woolly rhinos in Chauvet cave (about 36 000 years). | the end; Lyuba fossil; cards |
| 0.0129–0.0117 | The last cold snap, the **Younger Dryas**, named after the mountain avens (*Dryas octopetala*, *fjällsippa*), whose leaves are found in the clay of that time (Alfred Nathorst found them in Skåne, 1870: to check). Then the Holocene, our warm time. | Flora level 3; the finale |
| 0.016–0.010 | The ice melts from Sweden: Skåne about 17 000–16 000 years ago, Stockholm about 11 000, the mountains last about 9 700 (to check all three); **the land rises** where the ice pressed it down; people follow the reindeer into Skåne (to check: about 13 000 years ago). Most giants die out (from about 50 000 to 10 000 years ago, at different times on each continent). | the finale |

### 3.2 The great heat (PETM) and the hot Eocene

- **Known:** about 56 million years ago the Earth warmed by 5–8 °C within a few thousand years and stayed hot for about 150 000 years. Carbon came into the air in amounts like those people release by burning coal, oil and gas, though slower; the ocean took up CO₂ and got more acidic, and many deep-sea forams died (McInerney and Wing 2011; Zachos et al. 2005). Land mammals got smaller in the heat and spread across the north.
- **Debated:** where the carbon came from (volcanoes of the North Atlantic as Greenland and Europe parted: Gutjahr et al. 2017; methane ice on the sea floor; peat fires), and how fast compared with today (today's release is faster: Zeebe et al. 2016).
- **The game:** the intro and the card "The great heat" (the warning in a child's words: "Scientists study this old heat to understand the warming of today"); the start's Temperature chip shows 27 °C and the CO₂ bar ×4.

### 3.3 Grass, horses' teeth and the plant eaters

- **Known:** grasses are older than the asteroid (grass bits in dinosaur dung, chapter 5's card), but grasslands spread only from about 30–20 million years ago, and the **C4** grasses of the warm savannas from about 8 million years ago (Cerling et al. 1997). A C4 plant first catches CO₂ in a small acid with four carbons, so it works well in heat, in dry air and when the air has little CO₂. Grass grows from the bottom, so a grazed blade grows back; it carries glass bits (silica) that wear teeth. Horses went from small leaf eaters of the forest (Eurohippus of Messel, as big as a fox) to fast grass eaters with tall teeth and one toe (MacFadden 2005).
- **Debated:** whether the teeth followed the grass or the grit and dust of the open land (Strömberg 2006; Damuth and Janis 2011).
- **The game:** Flora's level 2 (an early grass → a C4 grass, `regrow`), the Warm-blooded's level 3 (Eurohippus → the steppe horse), Hipparion (a three-toed horse) on the Savanna, the card pair "Grass grows from the bottom" and "Teeth for grass", the C4 card in Advanced.

### 3.4 Whales and seals: back to the sea

- **Known:** whales come from land mammals related to hippos (Pakicetus, about 50 million years); in about 10 million years they went from the shore (Ambulocetus) to the open sea (Basilosaurus, with tiny hind legs). Their ear bones, ankles and the tiny legs show the way (Thewissen et al. 2001, 2009). Seals came back later (Puijila, about 23 million years, still with feet). Baleen whales filter krill; the blue whale is the biggest animal known (a new fossil whale, *Perucetus*, may have been heavier: argued, Bianucci et al. 2023). **Linnaeus** moved the whales from the fish to the mammals in 1758.
- **The game:** the Sea Dwellers' levels 3–5; the card "Whales are mammals"; the "whale pump" (whales' dung feeds the plankton at the surface: Roman and McCarthy 2010) as the Polar Sea's source. Chapter 1's Aegirocassis, a giant that filtered the water "like a whale", is linked from the blue whale's card.

### 3.5 Cooling, CO₂ and ice

- **Known:** over 50 million years the CO₂ of the air fell from maybe 1 000–2 000 parts per million in the Eocene to about 280 before people burned coal (Foster et al. 2017; Rae et al. 2021), and the Earth cooled. Rain takes CO₂ out of the air when it weathers rock (new mountains like the Himalayas gave much fresh rock: Raymo and Ruddiman 1992, argued how much), and plants bury carbon. When CO₂ fell below a threshold, Antarctica got its ice sheet (34 million years: DeConto and Pollard 2003). **Svante Arrhenius** of Stockholm computed in 1896 that less CO₂ makes the Earth colder: he wanted to explain the ice ages. **Albedo:** fresh snow reflects about 80–90 % of the sunlight, the sea about 6 %, a forest about 10–15 %: more ice means more light sent back to space and a colder Earth (a "feedback").
- **The ice-age beat:** the shape of the Earth's path and the tilt of its axis change in cycles (100 000, 41 000 and 23 000 years) and change how much sun the north gets in summer (Milutin Milankovitch); a cool northern summer lets snow stay; then ice, albedo and CO₂ (the cold ocean holds more of it) make the change bigger. Ice cores from Antarctica show CO₂ and temperature moving together for 800 000 years (Lüthi et al. 2008). Today the CO₂ is about 420 parts per million (×1.5), higher than in all that time.
- **The numbers of the game (to check):** the Earth's average temperature about 27 °C in the early Eocene (Inglis et al. 2020: 10–16 °C warmer than before people burned coal), about 20 °C after the Great Cooling, about 16 °C when the ice age begins (the Pliocene was about 3 °C warmer than before people burned coal), about 9 °C at the Last Glacial Maximum (Tierney et al. 2020: about 6 °C colder); today about 15 °C. The CO₂ bar (× 280 parts per million): ×4, ×2.5, ×1.4, ×0.65.
- **The game:** the Temperature chip and the CO₂ bar at each step (9.3), the chain of 10.2, the cards "Less CO₂, colder Earth" (Arrhenius), "White ice keeps it cold" (albedo, with the home experiment: black and white paper in the sun), "The ice comes and goes" (Milankovitch), "Ice cores", "CO₂ today" (Bert Bolin of Stockholm was the first chair of the UN's climate panel, the IPCC, in 1988).

### 3.6 Life in the frost

- **Known:** fur, feathers and blubber keep warm-blooded animals warm, and a warm body burns much food: a mammal or bird needs roughly 5–10 times the energy of a reptile of the same weight (to check the number for the card). Fish of the Antarctic (notothenioids) and of the Arctic (Arctic cod) have **antifreeze proteins** in their blood (they evolved twice: Chen, DeVries and Cheng 1997); Antarctic icefish have no red blood at all. Krill and other sea animals without backbones do not need it: their body is about as salty as sea water, so it freezes at the same −1.9 °C. Insects like the mourning cloak make **glycerol** and sugars that keep their cells from freezing; the Arctic woolly bear caterpillar freezes and thaws for years. Under 50 cm of snow the ground stays near 0 °C while the air is −30 °C: lemmings live and breed there all winter (the space under the snow). Plants wait as buds under the snow, mosses and lichens dry out and wait. Wood ants keep their mound warm; honeybees shiver in a cluster and keep it at 20–35 °C, eating honey to do it.
- **The game:** 🧊 with its reasons (9.1), warm blood eats (9.2), the blueprints glycerol and fat (7.6), the cards "Warm blood costs food", "Antifreeze", "Salt water freezes colder" (with the home try: a glass of salt water and one of tap water in the freezer), "Life under the snow", "A warm hive in winter".

### 3.7 The last ice age and the end of the giants

- **Known:** at the Last Glacial Maximum ice sheets covered Scandinavia, most of Britain, Canada; the sea was 120–130 m lower; between the ice sheets of the north and the Alps, Europe was a cold, dry steppe with mammoths, woolly rhinos, reindeer, musk oxen, horses, cave lions and cave bears. When the ice melted (from about 19 000 years ago, with the cold snap of the Younger Dryas), many big animals died out: in Europe and northern Asia the woolly rhino (about 14 000 years ago), the cave lion, the giant deer (in Siberia about 7 700 years ago: Stuart et al. 2004), the mammoth (on the mainland about 10 000 years ago, on Wrangel Island about 4 000). On other continents the giants died at other times, often soon after people arrived.
- **Debated:** why. People's hunting ("overkill": Martin 1967; Sandom et al. 2014), the fast change of climate and plants (the mammoth steppe turned into wet tundra and forest: Wang et al. 2021; the woolly rhino: Lord et al. 2020), or both, different for each kind (Barnosky et al. 2004; Lorenzen et al. 2011). Most scientists today think both mattered.
- **The game:** the chain's last step ("When the ice melted, the giants died out: scientists argue whether the warming, people's hunting, or both"), the cards "The end of the giants" and "Lyuba" (a baby mammoth found frozen in Siberia in 2007, about 42 000 years old: the fossil), and the finale (section 15).

### 3.8 People (decision 10)

- **Known and simple:** people are mammals, primates, one kind among millions. Our family walked upright on two legs 3.66 million years ago (Laetoli); *Homo sapiens* appeared in Africa about 300 000 years ago and spread over the Earth, over Beringia into America during the ice age. Neanderthals lived in Europe until about 40 000 years ago; most people outside Africa carry about 1–2 % Neanderthal DNA (Green et al. 2010): **Svante Pääbo**, a Swede, got the Nobel Prize in 2022 for reading old DNA. People painted the animals of the ice age (Chauvet, Lascaux).
- **The game:** a fossil (Laetoli) and cards only; no human creature, guard or hunter.

### 3.9 Sweden in the age of mammals and the ice

| Place or person | What | Confidence |
|---|---|---|
| **Carl Linnaeus** (Uppsala) | named the mammals (*Mammalia*, 1758) after the milk of the mother, and moved the whales from the fish to the mammals | sure |
| **Svante Arrhenius** (Stockholm) | 1896: computed that less CO₂ in the air makes the Earth colder and more makes it warmer, to explain the ice ages; Nobel Prize in Chemistry 1903 (for other work) | sure |
| **Bert Bolin** (Stockholm University) | the first chair of the IPCC, the UN's climate panel (1988–1997) | sure |
| **The ice sheet over Sweden** | the Weichselian ice sheet, at its biggest about 20 000 years ago, about 3 km thick over the Gulf of Bothnia | the thickness: to check |
| **The ice melts** | Skåne free of ice about 17 000–16 000 years ago, Stockholm about 11 000, the mountains last about 9 700 | to check all three |
| **Gerard De Geer** (Stockholm) | counted the yearly layers of clay laid down in front of the melting ice (*varv*: one light summer layer, one dark winter layer); 1910: a time scale of the last 12 000 years, the first exact one; the English word "varve" comes from Swedish | sure; the length of the Swedish Time Scale (about 13 000 years): to check |
| **Eskers** (*rullstensåsar*) | ridges of gravel and sand left by rivers inside the ice; the Uppsala esker runs through the town (Uppsala Castle and old roads stand on it: to check) | sure for eskers; the castle: to check |
| **Höga Kusten** (the High Coast, Ångermanland) | the land rose about 286 m since the ice left (the highest such shoreline in the world) and still rises about 8 mm a year; UNESCO 2000 | the numbers: to check |
| **Erratic boulders** (*flyttblock*) and **giant's kettles** (*jättegrytor*) | stones carried by the ice; holes ground by melt water | sure |
| **Mammoths in Sweden** | a few dozen finds, most in Skåne; the Pilgrimstad mammoth (Jämtland) from a warm spell inside the ice age | the find and its age: to check |
| **Baltic amber** | Eocene resin of the forests of Scandinavia and the Baltic, washed up on the beaches of Skåne too | sure for the amber; "Skåne's beaches": to check |
| **Glacial relicts of the Baltic** | the ringed seal (*vikare*) of the Bothnian Bay, the giant isopod *skorv* (*Saduria entomon*) and the four-horned sculpin (*hornsimpa*) came with the ice and stayed in the cold Baltic; the Arctic char (*röding*) in lakes like Vättern | sure |
| **The Norway lemming** (*fjällämmel*) | lives under the snow in the Swedish mountains; lemming years; the only mammal found only in Fennoscandia | sure (the endemic claim: to check) |
| **The northern bat** (*nordfladdermus*) | the bat that lives furthest north; common in Sweden; sleeps the winter | sure |
| **Musk oxen in Härjedalen** | a small herd walked in from Norway's Dovrefjell in 1971 | sure |
| **Old Tjikko** (Fulufjället, Dalarna) | a Norway spruce whose roots are about 9 550 years old (Leif Kullman, Umeå University) | sure |
| **Lennart von Post** (Stockholm) | 1916: counted pollen in bog layers to read the forests of the past (pollen analysis) | sure |
| **Alfred Nathorst** (Swedish Museum of Natural History) | found leaves of the mountain avens and dwarf birch in Skåne's clay: Skåne had tundra after the ice (1870s) | to check |
| **Svante Pääbo** | Nobel Prize 2022: the Neanderthal genome | sure |
| **The first people** | reindeer hunters in Skåne about 13 000 years ago (the Hamburg culture: to check); the chewing gum of birch pitch from **Huseby Klev** (Bohuslän), about 10 000 years old, with the DNA of the children who chewed it (Kashuba et al. 2019) | the gum: sure; the first people's date: to check |
| **Abisko** (Lapland) | a research station since 1903 (the Royal Swedish Academy of Sciences): climate and permafrost in the Swedish Arctic | sure |
| **No fossils of the age** | Sweden has almost no fossils of the Cenozoic: the ice scraped the rocks; the Danian limestone of Limhamn (chapter 5) is the youngest common one | sure in general; to check the exceptions |

## 4. From chapter 5 to chapter 6

- **Unlocking.** Chapter 6 opens on the Earth screen when chapter 5 is passed with ★ by any kingdom. The cheat `Shift+6` starts it at once. The Earth screen's locked card (`ERAS[5]`: "Age of Mammals", 🧊, "the poles") becomes a real one, with a teaser before it: "Cenozoic: mammals, grass, whales and the ice".
- **The start card** puts the decision first, as chapters 4–5 do, with the six kingdom cards (decision 5). The kingdom that last won chapter 5 is pre-selected; the Warm-blooded card has a small "new" badge the first time.
- **The intro** (three sentences): "The dinosaurs are gone, and small furry animals take the empty world. The Earth is hot now, but it will cool step by step. At the end, ice will cover the north." The survivor line of chapter 5 as chapter 5 has it ("Your Oryctodromeus hid through the dark winter. Their far relatives are here.").
- **Legacy by the best stars of chapter 5** (`LEGACY_STARS`): ★ the Leader starts at level 3; ★★ and +50 % starting atoms; ★★★ and chapter 5's Master molecule, **collagen**, in the store (`legacy.mol: 'collagen'`).
- **Known molecules:** glucose, glycine, the DNA link, water, cellulose, lignin, starch and wax (`legacy: { from: 5, known: [...] }`), as chapter 5.
- **The start** (Medium): 90 C, 30 N, 6 P, **40 Sugar**, 30 Protein, 2 DNA (decision 17); chapter 5's buildings (the Colony Centre, the Algae Garden, the Plant Meadow, the Protein Factory, Nests 1–2); the Incubator open at Colony Centre 1 for 60 C (`prices`); a Leader of level 2 with 20 creatures of level 1 and 8 of level 2. The capital stands in the Lake Forest on the coast; its tile is a harbour (`capital.harbour`, chapter 3), so the Sea Dwellers' start army stands there.

## 5. The world

### 5.1 Conditions

| Condition | Icon | Kind | Who lives in it | New? |
|---|---|---|---|---|
| Cold | ❄ | soft | as chapters 1–5, with its own adaptation; and every creature with 🧊 | no (the 🧊 link is new) |
| **Hard frost** | 🧊 | soft, **includes ❄** | creatures with 🧊 in `tol`; a reason word `iceWhy` on the card (fur, feathers, blubber, antifreeze, salty, dormant, nest, under snow); the adaptation **Warm Fur or Feathers** (`warmCoat`, `tol: 'severeCold'`) for a creature marked `warm` | **new** (`CONDITIONS.severeCold`; the adaptation exists) |
| Drought | ☀ | soft | as chapter 4 (Water Saving) | no |
| Depth | ⬇ | soft | as chapter 2 | no |
| Water, land | 💧 🐾 | hard realms | as chapter 3 | no |
| Dark | 🌑 | — | not used in this chapter | no |

- **🧊 includes ❄** (**new** habitat rule, one line in the habitat code): a creature that tolerates 🧊 also tolerates ❄. A biome with 🧊 lists only 🧊.
- The travel penalty is chapter 4's: a stack in a biome it does not tolerate pays ×1.5 move and fights with −1 Speed and −2 Defence. A biome **counts** for the goal only with creatures that live in all its conditions (as in all chapters).
- **Warm blood eats** is not a condition; it is the rule of 9.2.

### 5.2 Biomes

Eleven biomes plus the river. The letters are the map's (8.1).

| Letter | Biome (id) | Where on the Earth | Start | After pulse 1 (day 29) | After pulse 2 (day 43) | The end (day 50) |
|---|---|---|---|---|---|---|
| F, C | **Lake Forest** (`lakeForest`; C the capital) | western Europe, Messel | 🐾 | 🐾 | 🐾 | 🐾 🧊 |
| N | **Amber Forest** (`scandia`) | Scandinavia and the Baltic | 🐾 | 🐾 ❄ | 🐾 ❄ | **dies** (the ice sheet; impassable) |
| M | **Steppe** (`steppe`) | Asia; the mammoth steppe | 🐾 | 🐾 | 🐾 | 🐾 🧊 |
| V | **Savanna** (`savanna`) | Africa | 🐾 | 🐾 ☀ | 🐾 ☀ | 🐾 ☀ |
| J | **Rainforest** (`rainforest`) | Africa's west, the warm refuge | 🐾 | 🐾 | 🐾 | 🐾 |
| A | **Antarctica** (`antarctica`) | the south pole | 🐾 ❄ | **dies** (the ice sheet; impassable) | — | — |
| B | **Shallow Shelf** (`shelf6`) | Doggerland, Beringia | 💧 | 💧 | **🐾** (the sea falls) | 🐾 🧊 |
| P | **Prairie** (`prairie`) | North America, La Brea (the far side) | 🐾 | 🐾 ☀ | 🐾 ☀ | 🐾 ☀ |
| K | **Coastal Sea** (`coast6`) | the North Sea, the Baltic | 💧 | 💧 | 💧 ❄ | 💧 ❄ |
| Q | **Polar Sea** (`polar6`) | the Arctic and the Southern Ocean | 💧 ❄ | 💧 ❄ | 💧 ❄ | 💧 🧊 |
| O | **Deep Ocean** (`deep6`) | the open oceans | 💧 ⬇ | 💧 ⬇ | 💧 ⬇ | 💧 ⬇ |
| ~ = | river, ford | the Rhine | as chapter 5 (water; a ford is both) | | | |

- **At the end 9 biomes can hold life**, 8 of them on the home side (all but the Prairie). The Amber Forest and Antarctica die (`deadPassable: false`: the ice sheet is a wall; a stack there at the pulse moves to the nearest living tile, as chapter 5's flood moves it, with the line "The ice pushed your army south").
- **Two biomes change in a way the child can see coming:** the Shallow Shelf (a sea of 24 tiles becomes land at pulse 2; a water stack on it moves to the nearest water: chapter 5's `drowns` the other way, **new** `dries: true`) and the Amber Forest (its ice front is drawn from pulse 1).
- **Reach per kingdom at the end** (a kingdom reaches a biome when its line has a form for it at level 1–3 or a common adaptation gives one; "home side" counts the biomes without the Prairie):

| Kingdom | Biomes it can hold at the end with its own line | Home side | K on Hard |
|---|---|---|---|
| Warm-blooded | Lake Forest, Steppe, Shelf (🧊: L1 lemming, L2 bat, L3 horse); Savanna (L3 horse ☀); Rainforest; Prairie | 5 | 3 ✓ |
| Reptiles | Lake Forest, Steppe, Shelf (L1 common lizard 🧊 under snow); Polar Sea (L2 emperor penguin 💧🐾 🧊); Rainforest; Savanna (L3 tortoise ☀) | 6 | 3 ✓ |
| Sea Dwellers | Polar Sea (L2 icefish 🧊), Coastal Sea, Deep Ocean (L1 herring ❄ ⬇); Lake Forest through the harbour capital (L3 ringed seal 🧊) | 4 | 3 ✓ |
| Arthropods | Polar Sea, Coastal Sea (L1 krill 🧊 salty); Lake Forest, Steppe, Shelf (L2 mourning cloak 🧊, L3 wood ant 🧊 nest); Savanna (☀ adaptation) | 6 | 3 ✓ |
| Microworld | Lake Forest, Steppe, Shelf, Coastal Sea, Polar Sea, Deep Ocean (L1 permafrost bacterium 🧊 💧🐾, L2 snow alga 🧊); Rainforest, Savanna (spores ☀) | 8 | 3 ✓ |
| Flora | Lake Forest, Steppe, Shelf (L1 peat moss 🧊, L3 mountain avens 🧊); Savanna, Prairie (L2 C4 grass ☀); Rainforest | 5 | 3 ✓ |

### 5.3 The goal, K and the stars

- **The goal:** after the Last Glacial Maximum (day 50; Easy 64), the kingdom has life in **K biomes**: Easy 2, Medium 3, Hard 3 (chapter 5's K). A biome counts with a colony of living creatures that live in all its conditions, or with a garrison of 8 such creatures in the capital (`capitalCounts`, `capitalSafeUntilEnd`: the capital is never cut off before the end).
- **The goal line** (14f's): "Life in 3 places after the ice: 1 ✓ (Lake Forest: 8 creatures that live in 🧊 in the capital)".
- **`capitalTip`** (as chapter 5's): on the day of pulse 2 and on day 47, if the capital's garrison has fewer than 8 creatures with 🧊: "The ice comes in 7 days. The capital counts if 8 creatures that stand 🧊 guard it."
- **★** pass the chapter. **★★** ★ and a colony in the Prairie (America) or 5 biomes at the end. **★★★** ★★ and the Messel fossil bed (three finds placed) **or** the Great Smilodon beaten (decision 12).
- **"Almost"** (chapter 5's rule): a loss with K − 1 biomes is Almost; a loss with no biome is not.

## 6. Kingdoms and creatures

### 6.1 Data rules (written before the numbers: the 14a lesson)

1. Every kingdom has a form with 🧊 at level 1 or 2 (base or developed), so every kingdom can make the capital count.
2. Every creature with 🧊 in `tol` has `iceWhy` (one of the eight words); `data-check` fails without it.
3. Every creature with `warm: true` eats Sugar at night (9.2) and shows "warm" on its card; a creature whose `iceWhy` is *fur*, *feathers* or *blubber* must be `warm`.
4. The `warmCoat` adaptation is offered only to a `warm` creature without 🧊.
5. The two realms stay hard: a 💧🐾 form (penguin, seal) is `form: 'amphibian'` as in chapter 3.
6. A developed form of levels 1–4 that lives in Sweden today says so on its card (chapter 5's `sweden` flag).

### 6.2 The Warm-blooded (Mammals): `lines[6]`

| Lvl | Base → developed | Realm | Link | Tolerates | O₂ | Feature | Variant |
|---|---|---|---|---|---|---|---|
| 1 | **Purgatorius** → **Norway lemming** | 🐾 | relative | 🧊 (fur; under snow) | — | `breed` (+1 growth on a Nest: lemming years) | env: ☀ Water Saving |
| 2 | **Icaronycteris** → **Northern bat** | 🐾 fly | relative | 🧊 (fur; hibernates) | — | `fly`; `echo` (its shots ignore the far-target cut: it hears in the dark) | env: ☀ |
| 3 | **Eurohippus** (the Messel horse) → **steppe horse** (*Equus ferus*) | 🐾 | descendant | 🧊 (fur), ☀ | — | `swift` (+2 Speed on open land: Steppe, Savanna, Prairie) | combat: +1 Def |
| 4 | **Hyaenodon** → **Grey wolf** | 🐾 | relative (group) | 🧊 (fur) | 22 % | `pack` (Together counts one more friend for wolves: at most +3) | combat: +1 Att |
| 5 | **Paraceratherium** → **Woolly mammoth** | 🐾 | relative (group) | 🧊 (fur and fat) | 23 % | `crush` (chapter 5's), `tough` (the first hit each battle −50 %) | env: ☀ |

All ten are `warm: true` and eat at night. The base forms come from the hot Eocene and lack 🧊: the line had to grow thick fur for the cold, and the developed form is the reward. The Warm Fur or Feathers adaptation is open to the base forms.

### 6.3 Reptiles (`lines[6]`; birds stay here)

| Lvl | Base → developed | Realm | Link | Tolerates | O₂ | Feature | Variant |
|---|---|---|---|---|---|---|---|
| 1 | **Baltic amber gecko** (*Yantarogekko*) → **Common lizard** (*skogsödla*) | 🐾 | relative | gecko ☀; lizard 🧊 (under snow, hibernates) | — | the lizard that lives furthest north; it gives birth to live young (card) | env: ☀ |
| 2 | **Giant penguin** (*Palaeeudyptes*) → **Emperor penguin** | 💧🐾 | relative | 🧊 (feathers), ⬇ | — | `warm`; `crowd` (+1 Def beside an own stack) | — |
| 3 | **Stupendemys** (a giant river turtle) → **Aldabra giant tortoise** | 🐾 (base 💧🐾) | relative | ☀ | — | `shell` (chapter 5's) | combat: +1 Def |
| 4 | **Phorusrhacos** (a terror bird) → **Titanis** | 🐾 | relative | ☀ | 22 % | `warm`; `swift` | env: **Warm Fur or Feathers** (`warmCoat`, 🧊) |
| 5 | **Titanoboa** → **Megalania** (a giant monitor lizard) | 🐾 | relative | ☀ (developed) | 23 % | `squeeze` (Titanoboa: the stack it holds skips its next turn) | combat: +2 Att |

### 6.4 Sea Dwellers (`lines[6]`; the sea mammals are here)

| Lvl | Base → developed | Realm | Link | Tolerates | O₂ | Feature | Variant |
|---|---|---|---|---|---|---|---|
| 1 | **Knightia** (a Green River herring) → **Atlantic herring** (*sill*) | 💧 | relative | ❄, ⬇ | — | `school` (chapter 4's) | env: ⬇ |
| 2 | **Atlantic cod** → **Antarctic icefish** | 💧 | relative (group) | 🧊 (antifreeze), ⬇ | — | no red blood: −1 HP, +1 Speed in 🧊 | — |
| 3 | **Puijila** (a walking seal) → **Ringed seal** (*vikare*) | 💧🐾 | relative | 🧊 (blubber) | — | `warm`; stands on land and in water | — |
| 4 | **Ambulocetus** → **Basilosaurus** | 💧 (base 💧🐾) | relative | developed ❄ | 22 % | `warm`; `bite` (+3 damage on its first hit) | combat: +1 Att |
| 5 | **Livyatan** → **Blue whale** | 💧 | relative (group) | 🧊 (blubber), ⬇ | 23 % | `warm`; `filter` (heals 2 HP a round in a sea with krill); link 2 | — |

### 6.5 Arthropods (`lines[6]`)

| Lvl | Base → developed | Realm | Link | Tolerates | O₂ | Feature | Variant |
|---|---|---|---|---|---|---|---|
| 1 | **Copepod** (*Calanus*) → **Antarctic krill** | 💧 | relative (group) | 🧊 (salty), ⬇ | — | `swarm` (chapter 4's) | — |
| 2 | **Prodryas** (the Florissant butterfly) → **Mourning cloak** (*sorgmantel*) | 🐾 fly | relative | 🧊 (antifreeze: glycerol) | — | `fly`; it sleeps the winter as a butterfly | env: ☀ |
| 3 | **Baltic amber ant** → **Red wood ant** (*stackmyra*) | 🐾 | relative | 🧊 (nest) | — | `venom` (formic acid); `nest` (+2 Def if it did not move) | combat: +1 Att |
| 4 | **Titanomyrma** (a giant Eocene ant) → **army ants** | 🐾 | relative | ☀ (developed) | 22 % | `swarm`; `raid` (+2 Att against a stack that did not move) | env: ☀ |
| 5 | **Leafcutter colony** → **Honeybee hive** | 🐾 | group | 🧊 (nest: the bees shiver) | 23 % | `warm` (the hive is kept warm, so it eats); immobile in battle; `sting` | — |

Other pairing considered: the amber ant at level 2 and the butterfly at level 3. The draft keeps the flyer at level 2 (as the Warm-blooded's bat), so a 🧊 form comes at level 2 in both kingdoms.

### 6.6 Microworld and Flora (`lines[6]`)

| Kingdom | Lvl | Base → developed | Realm | Link | Tolerates | Feature |
|---|---|---|---|---|---|---|
| Microworld | 1 | bacterium → **Permafrost bacterium** | 💧🐾 | D | 🧊 (antifreeze; dormant) | `revive` (chapter 2's): a frozen one wakes after thousands of years (card: to check) |
| Microworld | 2 | *Chlamydomonas* → **Snow alga** (red snow) | 💧🐾 | relative | 🧊 (dormant: spore) | `spore`; card: red snow melts faster (albedo) |
| Microworld | 3 | lichen (chapter 2) → **Reindeer lichen** (*renlav*) | 🐾 | relative | 🧊 (dormant) | `dry` (chapter 4's) |
| Microworld | 4 | *Paramecium* → **planktonic foraminifer** | 💧 | group | ❄, ⬇ | a CaCO₃ shell; card: "its shells are a thermometer" |
| Microworld | 5 | *Nummulites* (the coin forams in the pyramids' stone) → **Sea-ice algae** | 💧 | group | 🧊 (salty) | `feed` (+1 growth to an own stack beside it) |
| Flora | 1 | *Azolla* (`fixNitrogen`) → **Peat moss** (*vitmossa*) | 🐾 | relative | 🧊 (dormant) | card: bogs store carbon |
| Flora | 2 | an early grass → **C4 grass** | 🐾 | group | ☀; 🧊 (dormant roots) | `regrow` (chapter 3's) |
| Flora | 3 | wild rose → **Mountain avens** (*fjällsippa*, *Dryas*) | 🐾 | relative | 🧊 (dormant) | card: it fixes nitrogen with bacteria; it named the Younger Dryas |
| Flora | 4 | the amber tree (the resin's source: the species is argued) → **Norway spruce** (*gran*; Old Tjikko) | 🐾 | relative | 🧊 (dormant) | `resinHeal` (chapter 5's) |
| Flora | 5 | an Eocene palm (*Nypa*) → **Baobab** | 🐾 | relative | ☀ | `dry`: it stores water in its trunk |

### 6.7 Wild creatures and the Master of the Era

- **Land** (kin of the Warm-blooded unless said): Leptictidium (Messel, it hopped), Darwinius "Ida", Hipparion (a three-toed horse), arctic fox, reindeer, musk ox, cave bear, giant deer (*Megaloceros*), Gastornis (kin of the Reptiles), dire wolf, Glyptodon, woolly rhino, cave lion, Homotherium, Megatherium, straight-tusked elephant.
- **Water:** Arctic char (kin of the Sea Dwellers), walrus, polar bear (💧🐾), orca, Steller's sea cow, Megalodon (kin of the Sea Dwellers), sperm whale. Whales and seals are kin of the Sea Dwellers, birds of the Reptiles.
- **Hunters** (`hunters`): the cave lion and Homotherium on land, the orca and Megalodon in the sea; for Flora a herd of steppe bison (grazers, `for: 'flora'`).
- **The Master of the Era: the Great Smilodon** (`boss`), a sabre-toothed cat heavier than a lion, at its lair by the La Brea tar pits (the Prairie, the far side). 🧊 (fur), ☀. Its rule `ambush`: its first strike each battle ignores Defence. Card: "Smilodon's teeth were long but thin: it held its prey with its strong front legs, then bit." Reward: the **taurine** blueprint (7.6). Kin of the Warm-blooded.

### 6.8 Hunger in numbers

Draft food per creature per night: level 1 0.02, level 2 0.04, level 3 0.08, level 4 0.15, level 5 0.4 Sugar. A Warm-blooded army of chapter 5's start size (20 of level 1, 8 of level 2) eats 20 × 0.02 + 8 × 0.04 = **0.7 Sugar a night**; a middle army (40 L1, 20 L2, 10 L3, 4 L4) about 3; a garrison of 8 mammoths 3.2. The Algae Garden and the Plant Meadow give 4–8 Sugar a day at the start, so the cost is felt from the middle of the chapter and is visible on the Sugar line's "i" (15c's Makes / Uses). Fat in the army (7.6) sets it to zero.

### 6.9 Draft numbers (the style of `data/units.js`)

```js
// Warm-blooded, chapter 6. Numbers on the level template of kingdoms.md; 16g tunes them.
// warm: true -> eats Sugar at night (9.2). iceWhy: the word on the card for 🧊.
w6_purgatorius:    { tier:1, form:'small',  era:'Paleocene, 66-63 Ma', link:1, body:'land', tol:[], warm:true,
                     att:2, def:1, dmg:[1,2], hp:4, speed:5, growth:14, cost:{sugar:2, protein:1},
                     shape:'shrew', fact:'One of the first relatives of the primates: a tree climber the size of a mouse.' },
w6_lemming:        { tier:1, form:'small',  base:'w6_purgatorius', rel:'relative', era:'today', link:1, body:'land',
                     tol:['severeCold'], iceWhy:'fur', warm:true,
                     att:3, def:2, dmg:[1,2], hp:5, speed:5, growth:16, cost:{sugar:2, protein:1},
                     traits:['breed'], variants:{ env:'waterSaving' }, sweden:true,
                     fact:'It lives and has young under the snow all winter, where it is never much colder than 0 °C.' },
w6_icaronycteris:  { tier:2, form:'small',  era:'Eocene, 52 Ma', link:1, body:'land', fly:true, tol:[], warm:true,
                     att:4, def:3, dmg:[2,3], hp:8, speed:7, growth:9, cost:{sugar:4, protein:2},
                     traits:['echo'], shots:4, shotWord:'dives' },
w6_northernBat:    { tier:2, form:'small',  base:'w6_icaronycteris', rel:'relative', era:'today', link:1, body:'land', fly:true,
                     tol:['severeCold'], iceWhy:'fur', warm:true,
                     att:5, def:3, dmg:[2,4], hp:9, speed:8, growth:9, cost:{sugar:4, protein:2},
                     traits:['echo'], shots:4, shotWord:'dives', variants:{ env:'waterSaving' }, sweden:true },
w6_eurohippus:     { tier:3, form:'medium', era:'Eocene, 47 Ma (Messel)', link:2, body:'land', tol:[], warm:true,
                     att:6, def:5, dmg:[3,5], hp:16, speed:6, growth:6, cost:{sugar:6, protein:4, dna:1},
                     traits:['swift'] },
w6_steppeHorse:    { tier:3, form:'medium', base:'w6_eurohippus', rel:'descendant', era:'ice age to today', link:2, body:'land',
                     tol:['severeCold','drought'], iceWhy:'fur', warm:true,
                     att:7, def:6, dmg:[3,6], hp:18, speed:7, growth:6, cost:{sugar:6, protein:4, dna:1},
                     traits:['swift'], variants:{ combat:'def1' } },
w6_hyaenodon:      { tier:4, form:'medium', era:'Eocene to Miocene', link:3, body:'land', tol:[], warm:true, o2:22,
                     att:10, def:7, dmg:[5,9], hp:30, speed:6, growth:4, cost:{sugar:10, protein:8, dna:2},
                     traits:['pack'] },
w6_wolf:           { tier:4, form:'medium', base:'w6_hyaenodon', rel:'group', era:'today', link:3, body:'land',
                     tol:['severeCold'], iceWhy:'fur', warm:true, o2:22,
                     att:11, def:8, dmg:[5,10], hp:32, speed:7, growth:4, cost:{sugar:10, protein:8, dna:2},
                     traits:['pack'], variants:{ combat:'att1' }, sweden:true },
w6_paraceratherium:{ tier:5, form:'large',  era:'Oligocene, 34-23 Ma', link:4, body:'land', tol:[], warm:true, o2:23,
                     att:16, def:14, dmg:[14,22], hp:110, speed:4, growth:1, cost:{sugar:20, protein:16, dna:4},
                     traits:['crush','tough'] },
w6_mammoth:        { tier:5, form:'large',  base:'w6_paraceratherium', rel:'group', era:'ice age, 400-4 ka', link:4, body:'land',
                     tol:['severeCold'], iceWhy:'fur', warm:true, o2:23,
                     att:17, def:15, dmg:[14,24], hp:120, speed:4, growth:1, cost:{sugar:20, protein:16, dna:4},
                     traits:['crush','tough'], variants:{ env:'waterSaving' } },

// the other kingdoms' new fields (the rest as chapter 5's forms of the same tier)
r6_commonLizard:   { tier:1, base:'r6_amberGecko',   tol:['severeCold'], iceWhy:'under snow', sweden:true },
r6_emperor:        { tier:2, base:'r6_giantPenguin', form:'amphibian', tol:['severeCold','depth'], iceWhy:'feathers', warm:true, traits:['crowd'] },
r6_titanis:        { tier:4, base:'r6_phorusrhacos', tol:['drought'], warm:true, traits:['swift'], variants:{ env:'warmCoat' } },
s6_icefish:        { tier:2, base:'s6_cod',     tol:['severeCold','depth'], iceWhy:'antifreeze' },
s6_ringedSeal:     { tier:3, base:'s6_puijila', form:'amphibian', tol:['severeCold'], iceWhy:'blubber', warm:true, sweden:true },
s6_blueWhale:      { tier:5, base:'s6_livyatan', tol:['severeCold','depth'], iceWhy:'blubber', warm:true, link:2, traits:['filter'] },
a6_krill:          { tier:1, base:'a6_copepod',  tol:['severeCold','depth'], iceWhy:'salty', traits:['swarm'] },
a6_mourningCloak:  { tier:2, base:'a6_prodryas', fly:true, tol:['severeCold'], iceWhy:'antifreeze', sweden:true },
a6_woodAnt:        { tier:3, base:'a6_amberAnt', tol:['severeCold'], iceWhy:'nest', traits:['venom','nest'], sweden:true },
a6_hive:           { tier:5, base:'a6_leafcutter', tol:['severeCold'], iceWhy:'nest', warm:true, traits:['immobile','sting'] },
m6_permafrost:     { tier:1, link:'D', tol:['severeCold'], iceWhy:'antifreeze', traits:['revive'] },
m6_snowAlga:       { tier:2, tol:['severeCold'], iceWhy:'dormant', traits:['spore'] },
m6_seaIceAlgae:    { tier:5, tol:['severeCold'], iceWhy:'salty', traits:['feed'] },
f6_peatMoss:       { tier:1, base:'f6_azolla',     tol:['severeCold'], iceWhy:'dormant', sweden:true },
f6_c4grass:        { tier:2, base:'f6_earlyGrass', tol:['drought','severeCold'], iceWhy:'dormant', traits:['regrow'] },
f6_dryas:          { tier:3, base:'f6_wildRose',   tol:['severeCold'], iceWhy:'dormant', sweden:true },
f6_spruce:         { tier:4, base:'f6_amberTree',  tol:['severeCold'], iceWhy:'dormant', traits:['resinHeal'], sweden:true },

// the kingdom: the stub of data/kingdoms.js filled
KINGDOMS.warm = { name:'Mammals', chapter:6, color:'#ef5350', emblem:'paw',
  trait:{ name:'Warm blood', text:'lives in 🧊 hard frost; eats Sugar every night; stronger side by side', tol:['severeCold'] },
  battleRule:'together',                         // 9.4
  instincts:['huddle','packHunt','alarmCall'],   // Leader levels 1 / 3 / 6, cost 2 / 4 / 6 Sugar
  leaderNames:['Whisker','Tusk','Woolly','Snowpaw','Hoof','Muzzle','Bristle','Snug'],
  lines:{ 6:[ ['w6_purgatorius','w6_lemming'], ['w6_icaronycteris','w6_northernBat'], ['w6_eurohippus','w6_steppeHorse'],
              ['w6_hyaenodon','w6_wolf'], ['w6_paraceratherium','w6_mammoth'] ] } };
```

The developed forms are about 10 % stronger than the base (chapter 5's rule); 16g tunes the numbers with the bot. The DNA price of developing is chapter 5's.

## 7. Chemistry

### 7.1 Sources

| Source | Id | Biome | Gives a day | Ring | Note |
|---|---|---|---|---|---|
| Lake Mud | `srcMud` | Lake Forest | N 8, P 2 | near | the near nitrogen (the 13g lesson) |
| Leaf Litter | `srcLitter` | Lake Forest | C 15 | near | |
| Kelp Forest | `srcKelp` | Coastal Sea | C 12 | near | a weak guard (seals) |
| Herd Dung | `srcDung` | Lake Forest | N 6, P 1 | middle (11 steps) | the second nitrogen; a weak guard (giant deer); card: dung beetles |
| Amber Resin | `srcAmber` | Amber Forest | C 10 | near | lost at the end (the ice sheet) |
| Whale Pump | `srcUp` | Polar Sea | N 6, P 2 | middle | card: whales' dung feeds the plankton |
| Weathered Rock | `srcRock` | Savanna | P 4 | middle | card: rain weathers rock and takes CO₂ |
| Phosphorite | `srcPhos` | Deep Ocean | P 5 | far | |

### 7.2 The topic: the carbon cycle and climate; warm blood burns sugar

- **The carbon cycle in four arrows** (one card with a picture, opened at the start): plants take CO₂ (photosynthesis, chapter 1) → animals and microbes give it back (respiration) → some carbon is buried (peat, coal, sea-floor shells: Flora's peat moss, the foraminifer) → rain on rock takes CO₂ into the sea (Weathered Rock). Volcanoes bring it back (chapter 4). Less CO₂ in the air keeps less heat in, so the Earth cools.
- **Warm blood burns sugar:** C₆H₁₂O₆ + 6 O₂ → 6 CO₂ + 6 H₂O + energy, which the body keeps as heat (chapter 1's photosynthesis run backwards). The nightly food of 9.2 *is* this equation; its card says "a mouse burns its food fast to stay warm".
- **Fat stores more:** a gram of fat holds about twice the energy of a gram of sugar ([learning.md](learning.md)'s Lgr22 7–9 row "fat in chapter 6").
- **Salt makes water freeze colder** (krill, road salt): a home-try card.

### 7.3 O₂ and CO₂

- O₂ as chapter 5: start 21 %; level 4 needs 22 %, level 5 23 %; the Microworld's and Flora's photosynthesis raise it.
- The CO₂ bar: `co2Start: 4`; each pulse's `co2` sets it to 2.5, 1.4, 0.65 (9.3). The player's photosynthesis lowers it a little, as in chapters 4–5. The chip's card says honestly: "On the real Earth, rocks and buried plants took the CO₂ away over millions of years."

### 7.4 Buildings

Chapter 5's buildings and prices; no new building (decision 18). The Plant Meadow's Sugar matters more here: the Sugar line's "i" (15c) lists "Warm blood: −N a night" under Uses.

### 7.5 Ready parts

Every blueprint follows the owner's note: **at most 8 places for the child**, with the big parts given whole (a chain of 16 carbons as one piece, "a fatty acid chain"; glycerol as one piece once it is known). A wrong place is refused with one way out ("This O needs two bonds: put it between the C and the chain").

### 7.6 Blueprints

| Molecule | Kind | The child places | What it does in nature | Bonus | Costs | Where |
|---|---|---|---|---|---|---|
| **Glycerol** C₃H₈O₃ | small, new | 3 C in a row, 3 OH (the H ready): 6 places | the antifreeze of insects (the mourning cloak); a part of fat | artifact `tolerate: 'severeCold'`, "no harm from hard frost": the army walks and fights in 🧊 with no penalty (it does not make a biome count) | 6 C, 3 Sugar | Amber Forest (9,6), near, guarded by amber ants |
| **Fat** (a triglyceride, tripalmitin, about C₅₁H₉₈O₆) | big, ready parts | glycerol (ready) + 3 fatty acid chains (ready) + the **3 ester O** that join them: 6 places | the blubber of seals and whales, a bear's winter store | artifact: **the army's warm creatures eat nothing at night**, and +1 HP each (blubber) | 20 C, 6 Sugar | Steppe (24,5), far, guarded by cave bears |
| **Taurine** C₂H₇NO₃S | small, new | 2 C, the N, the S and its 3 O (the H ready): 7 places | cats cannot make enough of it and must eat meat; eyes and the heart need it | artifact: +2 Attack and +2 Defence (the Master's reward) | 4 C, 2 N, 1 P | the Master's lair, La Brea (36,15) |
| *Lactose* C₁₂H₂₂O₁₁ | card only | — | the sugar of milk: what makes a mammal a mammal | — | — | the atlas: "Sugars of a sugar": sucrose, trehalose and lactose share one formula, built in different ways |

## 8. The map

### 8.1 The grid (40 × 28, checked)

The grid was drawn and checked by a script: tile counts, and realm areas by a four-way flood fill, with the capital and the fords in both realms. Letters as in 5.2; `#` is rock (impassable). Row numbers are y; x counts from 0 at the left `#`.

```
   x 0         1         2         3
     0123456789012345678901234567890123456789
 0   ########################################
 1   #QQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQ#
 2   #QQQQNNNNNNNKKKQQQQQQQQQQQQQQQBBBPPPPPP#
 3   #KKKKNNN#NNNKKKMMMMMMMMMMMMMMMBBBPPPPPP#
 4   #KKKKNNN#NNNKKKMMMMMMMMMMMMMMMBBBPPPPPP#
 5   #KKKKNNNN#NNKKKMMMMMMMMMMMMMMMBBBPPPPPP#
 6   #KKKKNNNNNNNKKKMMMMMMMMM#MMMMMBBBPPPPPP#
 7   #KBBBNNNNNNNKKKMMMMMMMMM#MMMMMOOOPP#PPP#
 8   #KBBBFFFFFFF~FFFFMMMMMMMMMMMMMOOOPP#PPP#
 9   #KBBBFFFFFFF~FFFFMMMMMMMMMMMMMOOOPP#PPP#
10   #KKKKFFFFFFF=FFFFMMM#MMMMMMMMMOOOPPPPPP#
11   #KKKKCFFFFFF~FFFFMMMMMMMMMMMMMOOOPPPPPP#
12   #KKKKFFFFFFF=FFFFMMMMMMMMMMMMMOOOPPPPPP#
13   #KKKKFFFFFFF~FFFFMMMMMMMMMMMMMOOOPPPPPP#
14   #OOOO####V########V###########OOOPPPPPP#
15   #OOOOVVVVVVVVVVVVVVVVVOOOOOOOOOOOPPPPPP#
16   #OOOOVVVVVVVVVVVVVVVVVOOOOOOOOOOOPPPPPP#
17   #OOOOVVVVVVVVV#VVVVVVVOOOOOOOOOOOPPPPPP#
18   #OO#OVVVVVVVVVVVVVVVVVOOOOOOOOOOOOOOOOO#
19   #OOOOVVVVVVVVVVVVVVVVVOOO#OOOOOOOOOOOOO#
20   #OOOOOOJJJJJJJJJJJOOOOOOOOOOOOOOOOOOOOO#
21   #OOOOOOJJJJJJJJJJJOOOOOOOOOOOOOOOOOOOOO#
22   #OOOOOOJJJJJJJJJJJOOOOOOOOOOOOOOOOOOOOO#
23   #OOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOO#
24   #QQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQ#
25   #QQQQQAAAAAA#AAAAAAAAAAAAAAAAAAAQQQQQQQ#
26   #QQQQQAAAAAAAAAAAAAAAAAAAAAAAAAAQQQQQQQ#
27   ########################################
```

- **Tile counts:** rock 168; Polar Sea 119; Amber Forest 39; Coastal Sea 53; Shallow Shelf 24; Prairie 93; Steppe 150; Deep Ocean 232; Lake Forest 65 and the capital 1; river 4, ford 2; Savanna 86; Rainforest 33; Antarctica 51.
- **Realm areas by stage** (four-way flood fill; the capital and the fords count for both):

| Stage | Land areas (tiles) | Water areas (tiles) |
|---|---|---|
| start | 376 (Eurasia and Africa), 93 (America), 51 (Antarctica) | 435 (one sea) |
| after pulse 1 | 376, 93 (Antarctica is ice) | 435 |
| after pulse 2 | **493** (one land: the Shelf joins Doggerland and Beringia, so America is reached on foot) | 411 |
| the end | 454 (Scandinavia is under the ice) | 411 |

  The sea is one area at every stage. **New** map field `landAreas: [3, 2, 1, 1]` (land areas at the start, after pulse 1, after pulse 2, at the end), checked by `map-check`; it generalises chapter 5's `splitAt`. Africa is reached on foot through two passes in the ridge of row 14, at (9,14) and (18,14).
- **Home side** (`homeSide`): everything except the Prairie (the P tiles, x ≥ 32). The bot's "far side" is the Prairie.

### 8.2 Objects

Distances are steps (Manhattan) from the capital (5,11). Rings: near ≤ 9, middle 10–20, far > 20.

| Kind | Id | Tile | Biome | Ring | Note |
|---|---|---|---|---|---|
| capital | — | (5,11) | Lake Forest | — | `harbour: true` |
| source | `srcMud` | (7,12) | Lake Forest | near 3 | N 8, P 2 |
| source | `srcKelp` | (3,12) | Coastal Sea | near 3 | guard (3,13) |
| source | `srcLitter` | (8,9) | Lake Forest | near 5 | |
| source | `srcAmber` | (6,6) | Amber Forest | near 6 | guard (6,7); lost at the end |
| source | `srcDung` | (15,10) | Lake Forest | middle 11 | guard (16,10) |
| source | `srcRock` | (12,18) | Savanna | middle 14 | guard (12,17) |
| source | `srcUp` | (20,2) | Polar Sea | far 24 | guard (21,2) |
| source | `srcPhos` | (25,22) | Deep Ocean | far 31 | guard (25,21) |
| blueprint | `bpGlycerol` | (9,6) | Amber Forest | near 9 | guard (10,6) |
| blueprint | `bpFat` | (24,5) | Steppe | far 25 | guard (25,5): cave bears |
| site | `siteF` | (10,12) | Lake Forest | near 6 | guard (11,12) |
| site | `siteB1` | (3,8) | Shallow Shelf | near 5 | guard (2,8); water, then land after pulse 2 |
| site | `siteN1`, `siteN2` | (7,4), (10,3) | Amber Forest | near 9, middle 13 | guards (7,5), (10,4) |
| site | `siteK1`, `siteK2` | (2,4), (13,4) | Coastal Sea | middle 10, middle 15 | guards (2,5), (13,5) |
| site | `siteQ1` | (8,1) | Polar Sea | middle 13 | guard (9,1) |
| site | `siteV1`, `siteV2` | (8,16), (18,18) | Savanna | near 8, middle 20 | guards (9,16), (18,17) |
| site | `siteM1`, `siteM2` | (20,8), (26,11) | Steppe | middle 18, far 21 | guards (21,8), (26,10) |
| site | `siteJ1`, `siteJ2` | (10,21), (15,22) | Rainforest | middle 15, far 21 | guards (10,20), (15,21): strong (the refuge) |
| site | `siteD1`, `siteD2` | (2,20), (27,20) | Deep Ocean | middle 12, far 31 | guards (2,19), (27,21) |
| site | `siteQ2` | (20,24) | Polar Sea (south) | far 28 | guard (21,24) |
| site | `siteA1`, `siteA2` | (10,26), (25,25) | Antarctica | middle 20, far 34 | guards (10,25), (25,26); lost at pulse 1 |
| site | `siteB2` | (31,4) | Shallow Shelf (Beringia) | far 33 | guard (31,5) |
| site | `siteP1`, `siteP2` | (36,12), (34,4) | Prairie | far 32, 36 | guards (36,13), (35,4) |
| dwelling | `dwReindeer` | (18,5) | Steppe | middle 19 | guard (18,6); reindeer, kin of the Warm-blooded |
| dwelling | `dwGastornis` | (14,12) | Lake Forest | middle 10 | guard (14,13); kin of the Reptiles |
| dwelling | `dwAmberAnt` | (11,7) | Amber Forest | middle 10 | guard (11,6); Arthropods |
| dwelling | `dwLichen` | (23,3) | Steppe | far 26 | guard (23,4); Microworld |
| dwelling | `dwGrass` | (15,16) | Savanna | middle 15 | guard (15,15); Flora |
| dwelling | `dwSeal` | (14,2) | Polar Sea | middle 18 | guard (15,2); Sea Dwellers |
| lair, Master | `lair` | (36,15) | Prairie | far 35 | the Great Smilodon at (37,15) |
| fossil | `fos1` | (8,7) | Amber Forest | near 7 | a gecko in Baltic amber |
| fossil | `fos2` | (27,8) | Steppe | far 25 | Lyuba, the baby mammoth |
| fossil | `fos3` | (22,12) | Steppe | middle 18 | Pakicetus |
| fossil | `fos4` | (6,18) | Savanna | near 8 | the Laetoli footprints |
| fossil | `fos5` | (6,3) | Amber Forest | near 9 | the Pilgrimstad mammoth (Sweden) |
| fossil bed | `bedSlots` | (9,10), (14,9), (7,13) | Lake Forest | near 5, middle 11, near 4 | Messel: three finds (decision 12) |
| spring | `spring1` | (19,11) | Steppe | middle 14 | |
| lookout | `look1` | (13,10) | Lake Forest | near 9 | beside the ford |
| carcass | `carcass1` | (28,12) | Steppe | far 24 | a frozen mammoth |
| carcass | `carcass2` | (30,20) | Deep Ocean | far 34 | a whale fall |
| hunter spawns | `hunterSpawns` | (28,3), (37,10), (2,22), (30,24) | Steppe, Prairie, Deep Ocean, Polar Sea | far | |

The script checked all 91 objects and guards: each stands on the biome named, and no two share a tile.

### 8.3 Guards

| Ring | Guard | Tile | Army | Guards (`nFor`) | 🧊 |
|---|---|---|---|---|---|
| near | Leptictidium | (11,12) siteF | Leptictidium × 12 | 10; Flora 8 | — |
| near | young seals | (3,13) srcKelp | ringed seal × 6 | 6 | ✓ |
| near | amber ants | (10,6) bpGlycerol | amber ant × 14 | 12 | — |
| near | a herring shoal | (2,8) siteB1 | Atlantic herring × 12 (the Shelf is sea at the start) | 10 | — |
| near | Darwinius | (6,7) srcAmber | Darwinius × 10 | 8 | — |
| middle | giant deer | (16,10) srcDung | giant deer × 6 | 6 | ✓ |
| middle | Gastornis | (14,13) | Gastornis × 4 | 4 | — |
| middle | Hipparion | (9,16), (12,17) | Hipparion × 10 | 8 | — |
| middle | reindeer, musk ox | (18,6), (21,8) | reindeer × 8; musk ox × 3 | 8; 3 | ✓ |
| far | walrus | (21,2) srcUp | walrus × 4 | 4 | ✓ |
| far | cave bears | (25,5) bpFat | cave bear × 5 | 5 | ✓ |
| far | woolly rhino | (26,10) siteM2 | woolly rhino × 3 | 3 | ✓ |
| far | the rainforest | (10,20), (15,21) | Megatherium × 2; Darwinius × 10 | 2; 10 | — |
| far | orca, Megalodon | (27,21), (25,21) | orca × 3; Megalodon × 1 | 3; 1 | — |
| far | the Prairie | (36,13), (35,4) | dire wolf × 6; Glyptodon × 3 | 6; 3 | ✓; — |
| Master | the Great Smilodon | (37,15) | Great Smilodon × 1 + Smilodon × 4 | `boss` | ✓ |

The numbers follow chapter 5's rings; the bot sets them in 16g. **16g set them** (the table below is the draft; the numbers in play, with `nFor` per kingdom and `nEasy`, are in `data/maps/ch6.js` and › 14 "16g as built" (3)). A guard with ✓ lives in 🧊 and is not touched by the end; the others leave or die with their biome (chapter 5's `wilds`).

## 9. Mechanics

### 9.1 🧊 Hard frost (new condition)

- **Data:** `CONDITIONS.severeCold = { name:'Hard frost', icon:'🧊', adaptation:'warmCoat', what:'frost far below zero, snow for most of the year', includes:['cold'] }`. The adaptation `warmCoat` is already in the data (EN "Warm Fur or Feathers", RU "Тёплый мех или перья", SV "Varm päls eller fjädrar"); it is offered only to `warm` creatures (6.1 rule 4). Other creatures live in 🧊 only by their own line.
- **The card** of a creature with 🧊 shows the chip and the reason word, as chapter 5's 🌑 (`iceWhy`, the pattern of `darkWhy`): "🧊 fur", "🧊 antifreeze", "🧊 salty", "🧊 sleeps", "🧊 nest", "🧊 under snow", "🧊 feathers", "🧊 blubber". A tap on the word opens its atlas card.
- **A refusal with one way out:** a stack without 🧊 that moves into 🧊 is not refused (the travel penalty applies, as chapter 4's ☀); a colony in 🧊 is refused with "This biome has 🧊 hard frost. Settle creatures that stand it (🧊 on their card), or develop one."

### 9.2 Warm blood eats (new rule)

- **Each night** (the day's end, after Sugar comes in) every stack of `warm` creatures of the player eats Sugar: count × the level's food (6.8). The army's line in the day log: "Warm blood: −2.4 Sugar".
- **If Sugar runs out**, the stacks that did not eat are **hungry**: −2 Attack in battle (an icon on the stack, a line on its card "Hungry: no Sugar last night") until the next night they eat. Hunger never kills a stack and never takes creatures (the 15b rule: nothing is lost without the child's choice).
- **Who eats:** all with `warm: true`, of any kingdom (mammals, birds, seals and whales, the hive). Garrisons and colonies eat too (the capital's 8 mammoths cost 3.2 a night).
- **Fat** (7.6) in an army: its warm creatures eat nothing. The Sugar line's "i" (15c) lists the cost by army.
- **Why this rule:** it is the one cost of 🧊 for the kingdom that gains most from it, and the lesson of 7.2 in one number. It decides wins: a Warm-blooded player who builds no Sugar fights hungry at the end.

### 9.3 The Temperature chip (new; copies the Light chip)

- **Data:** `CHAPTERS[6].temp = 27`; each pulse has `temp` (20, 16, 9). `G.temp` is set at a pulse, never by the player. The chip in the HUD beside the CO₂ bar: "🌡 27 °C". Its card: a small chart of the six steps (27 → 20 → 16 → 9, and "today about 15" as a dotted line) and the CO₂ bar's numbers beside them.
- **It decides nothing.** The pulses change the biomes; the chip tells why ("less CO₂ → colder → snow stays → white ice reflects the sun → colder still"). This is chapter 5's Light code (`lightNow`, the chip, the card) without `lightMult` and `starve`.
- **The ice-age cycles card** (Advanced): a small chart of temperature and CO₂ for 800 000 years from the Antarctic ice (eight ice ages), drawn from a list of about 20 points in the data.

### 9.4 Together (the Warm-blooded's battle rule) and the instincts

- **Together:** a Warm-blooded stack gets +1 Attack and +1 Defence for each own stack on a neighbouring hex, at most +2 (wolves `pack`: at most +3). Kin stacks in the army count. The battle field draws a short warm line between two friends side by side; the stack panel says "Together: +2 (2 friends beside it)". The bot reads the same number.
- **Instincts** (as chapter 5's pattern; Leader levels 1, 3, 6; 2 / 4 / 6 Sugar):

| Instinct | Leader level | Sugar | What it does | The animal |
|---|---|---|---|---|
| **Huddle** | 1 | 2 | the chosen stack and every own stack beside it get +2 Defence until their next turn | musk oxen in a ring, penguins in the storm |
| **Pack Hunt** | 3 | 4 | one enemy stack gets −3 Defence until the round ends | wolves |
| **Alarm Call** | 6 | 6 | every own stack gets +1 Speed and +1 Attack this round | a marmot's whistle |

  The code reuses Roll Up (+Defence until next turn), Boom (an effect on an enemy stack) and Bask (a round-wide bonus).

### 9.5 The land bridge (the HMM3 map story)

- At pulse 2 the Shallow Shelf turns from water to land (`dries: true`); the map's land becomes one area (8.1). The pulse show draws the sea going down and the line "The sea fell 120 m. Now you can walk to America." A land army reaches the Prairie, the Master and ★★ on foot; before that only a swimming or flying army can.
- **Before pulse 2** the bot and the child see the Shelf with a dotted coast ("land after the sea falls"), as chapter 5 drew the flood's line.

## 10. The catastrophe: the ice age

### 10.1 Pulses by difficulty

| Step | Day (Easy / Medium / Hard) | Name | What changes | Temp, CO₂ |
|---|---|---|---|---|
| start | 1 | the hot Eocene | — | 27 °C, ×4 |
| pulse 1 | 36 / 29 / 29 | **The Great Cooling** | Antarctica dies (ice sheet; its sites are lost); Savanna and Prairie get ☀ (grass replaces forest); Amber Forest gets ❄ | 20 °C, ×2.5 |
| pulse 2 | 57 / 43 / 43 | **The ice age begins: the sea falls** | Shallow Shelf becomes land (`dries`); Coastal Sea gets ❄; the land bridge opens | 16 °C, ×1.4 |
| the end | 64 / 50 / 50 | **The Last Glacial Maximum** | 🧊 on Lake Forest, Steppe, Shelf, Polar Sea; Amber Forest dies (the ice sheet over Scandinavia) | 9 °C, ×0.65 |

Hard has the same days with stronger guards and hunters (11). The threat card from day 1 shows all three steps; the next step's day is on the HUD (chapter 5's countdown).

### 10.2 On the map and in the story

- **Pulse 1:** a white edge grows over Antarctica in the show (chapter 5's `show` with `glow: '#e3f2fd'`); grass colour spreads over the Savanna and the Prairie. Wild guards without ☀ in those biomes leave (`wilds`).
- **Pulse 2:** the sea draws back from the Shelf (the opposite of chapter 5's flood). Water stacks on the Shelf move to the nearest sea tile.
- **The end:** the ice sheet slides down over Scandinavia, then frost (white tiles with a blue rim) on the north. The end check runs after the show.
- **The chain** (`chain`, shown on the end screen as chapter 5's): "CO₂ fell → the Earth cooled → snow stayed in summer → white ice sent sunlight back → colder still → ice sheets grew, the sea fell → land bridges opened → fur, feathers, blubber, antifreeze and sleep lived on in the north". `chainNote`: "When the ice melted about 12 000 years ago, the giants (mammoths, woolly rhinos, cave bears) died out. Scientists argue: the fast warming, people's hunting, or both."
- **The dead words** (`dead`): Antarctica "under the ice sheet", the Amber Forest "under the ice sheet, 3 km thick".

### 10.3 Data (the style of `data/chapters.js`)

```js
CHAPTERS[6] = {
  n: 6, name: 'Age of Mammals', era: 'Cenozoic', map: 'ch6',
  kingdoms: ['microworld','flora','arthropods','sea','reptiles','warm'],
  K: { easy:2, medium:3, hard:3 },
  o2Start: 21, o2Need: { 4:22, 5:23 }, co2Start: 4,
  temp: 27,                                      // new: the Temperature chip (9.3)
  start: { C:90, N:30, P:6, sugar:40, protein:30, dna:2, leaderLvl:2, army:[[1,20],[2,8]] },
  legacy: { from:5, known:['glucose','glycine','nucleotide','water','cellulose','lignin','starch','wax'], mol:'collagen' },
  opens: ['glycerol','fat','taurine'],
  prices: { incubator: { C:60 } },
  homeSide: 'notPrairie',
  capitalCounts: true, capitalSafeUntilEnd: true, deadPassable: false,
  capitalTip: { days:['pulse2', 47], need:8, cond:'severeCold' },
  boss: { id:'greatSmilodon', lair:'lair', reward:'taurine' },
  hunters: [ { id:'caveLion', notFor:['warm'] }, { id:'homotherium' }, { id:'orca', realm:'water' },
             { id:'megalodon', realm:'water' }, { id:'steppeBison', for:['flora'] } ],
  cat: {
    name: 'the ice age', icon: '🧊',
    pulses: [
      { days:{ easy:36, medium:29, hard:29 }, banner:'The Great Cooling', card:'greatCooling',
        changes:{ savanna:['drought'], prairie:['drought'], scandia:['cold'] }, dies:['antarctica'],
        wilds:true, co2:2.5, temp:20, show:'iceSouth', glow:'#e3f2fd' },
      { days:{ easy:57, medium:43, hard:43 }, banner:'The ice age begins: the sea falls', card:'seaFalls',
        changes:{ coast6:['cold'] }, dries:['shelf6'], wilds:true, co2:1.4, temp:16, show:'seaFalls' },
      { days:{ easy:64, medium:50, hard:50 }, banner:'The Last Glacial Maximum', card:'lgm', end:true,
        changes:{ lakeForest:['severeCold'], steppe:['severeCold'], shelf6:['severeCold'], polar6:['severeCold'] },
        dies:['scandia'], wilds:true, co2:0.65, temp:9, show:'iceSheet', from:'north' },
    ],
    dead: { antarctica:'under the ice sheet', scandia:'under the ice sheet, 3 km thick' },
    chain: ['co2Falls','cools','snowStays','albedo','iceSheets','seaFalls','bridges','furLives'],
    chainNote: 'megafaunaDebate',
  },
};
MAPS.ch6 = { w:40, h:28, rows:[ /* 8.1 */ ], capital:{ x:5, y:11, harbour:true },
             landAreas:[3,2,1,1], bed:'messel', bedSlots:[[9,10],[14,9],[7,13]],
             hunterSpawns:[[28,3],[37,10],[2,22],[30,24]], objects:[ /* 8.2 */ ], neutrals:[ /* 8.3 */ ] };
```

The field names follow chapter 5's data where they exist; `dies`, `dries`, `temp` and `landAreas` are **new**. Where `data-check` and `chapter-check` disagree with this draft, the checks win (the 14a lesson).

## 11. Difficulty

| | Easy | Medium | Hard |
|---|---|---|---|
| Days (pulse 1 / pulse 2 / end) | 36 / 57 / 64 | 29 / 43 / 50 | 29 / 43 / 50 |
| K | 2 | 3 | 3 |
| Start | +50 % atoms, +10 Sugar | 10.3 | −20 % atoms |
| Guards | ×0.7 | ×1 | ×1.3 |
| Hunters | from pulse 2 | from day 20 | from day 12, more often |
| Warm blood's food | ×0.5 | ×1 | ×1 |
| Hunger | −1 Attack | −2 Attack | −2 Attack |
| The bot's target (good profile) | ≥ 95 % | 75–90 % | 50–70 % |

The Medium target is higher than chapter 4's 50–63 %: the capital counts, every kingdom has a 🧊 form at level 1–2, and two nitrogen sources are near (the lessons on the first page).

## 12. Teaching

### 12.1 Lgr22 (grades 4–7)

| Subject, grades | Lgr22 content | In this chapter |
|---|---|---|
| Biologi 4–6 | animals' adaptations to their environment; the seasons and how animals survive winter | 🧊 and its eight reasons; hibernation, life under the snow, antifreeze |
| Biologi 4–6 | the classification of organisms (groups of animals) | the Mammals kingdom; Linnaeus; whales are mammals; birds are dinosaurs (chapter 5) |
| Biologi 4–6 | photosynthesis and respiration; food chains | warm blood burns sugar; krill → whales; grass → horses → wolves |
| Biologi 4–6 | the theory of evolution, fossils | horses' teeth, whales back to the sea, Messel, the bed |
| Fysik 4–6 | weather and climate; how temperature is measured | the Temperature chip; albedo; salt water freezes colder (home try) |
| Kemi 4–6 | the carbon cycle; air and its gases | the CO₂ bar, the carbon cycle card, Arrhenius |
| Geografi 4–6 | the ice age shaped the Swedish landscape (eskers, land rise) | Sweden's cards (3.9): De Geer, Höga Kusten, eskers, erratic boulders |
| Kemi 7–9 (Advanced) | carbohydrates, proteins, fats; energy in food | fat (7.6), glycerol, taurine, lactose |
| Biologi 7–9 (Advanced) | the climate, the greenhouse effect, human impact | the ice-core card, CO₂ today, Bert Bolin and the IPCC |

### 12.2 Atlas cards (about 50, as chapter 5)

| Card | Opens when | One-line fact |
|---|---|---|
| Mammals | the chapter starts | Linnaeus named them in 1758 after the milk mothers feed their young. |
| Warm blood costs food | the first night | A mouse burns its food about ten times faster than a lizard of its size. (to check) |
| Together | the first Warm-blooded battle | Wolves hunt in packs, musk oxen stand in a ring, penguins huddle in the storm. |
| The great heat | the start | 56 million years ago the Earth warmed by 5–8 °C; scientists study it to understand today. |
| Purgatorius | settled | One of the first relatives of the primates, the size of a mouse. |
| Norway lemming | developed | It has young under the snow all winter. |
| Northern bat | developed | The bat that lives furthest north; it sleeps through the winter. |
| Teeth for grass | the steppe horse | Grass has glass bits in it; horses grew tall teeth that wear down slowly. |
| Grass grows from the bottom | C4 grass | So a grazed blade grows back. |
| Whales are mammals | Basilosaurus | Whales came from land animals related to hippos; Basilosaurus still had tiny legs. |
| The ringed seal | developed | A guest from the ice age that stayed in the cold Baltic. |
| Antifreeze | the icefish | Its blood has proteins that stop ice crystals from growing. |
| Salt water freezes colder | krill | Sea water freezes at about −2 °C. Try it in your freezer. |
| Life under the snow | the first 🧊 creature | Under 50 cm of snow the ground stays near 0 °C. |
| A warm hive | the honeybee hive | The bees shiver to keep their cluster warm and eat honey to do it. |
| Messel | the first bed find | A lake in Germany kept a horse with her foal inside, and bats with their colours. |
| The Great Cooling | pulse 1 | 34 million years ago Antarctica got its ice. |
| Less CO₂, colder Earth | pulse 1 | Svante Arrhenius of Stockholm worked it out in 1896. |
| White ice keeps it cold | pulse 1 | Fresh snow sends most of the sunlight back to space. Try black and white paper in the sun. |
| The sea falls | pulse 2 | So much water froze into ice that the sea fell 120 m. |
| Doggerland and Beringia | pulse 2 | You could walk from England to Denmark, and from Asia to America. |
| The ice comes and goes | pulse 2 | The Earth's path round the sun brings an ice age about every 100 000 years. |
| Ice cores | the CO₂ chip | Bubbles in Antarctic ice hold air 800 000 years old. |
| The ice over Sweden | the end | About 3 km of ice lay over the Gulf of Bothnia. (to check) |
| Varves | the end | Gerard De Geer counted the clay's yearly layers; "varve" is a Swedish word. |
| The land rises | the end | Höga Kusten has risen about 286 m since the ice left, and still rises. (to check) |
| Eskers | the end | Long ridges of gravel left by rivers inside the ice; Uppsala stands on one. |
| The end of the giants | the end screen | When the ice melted the mammoths died out; scientists argue why. |
| Lyuba | the fossil | A baby mammoth found frozen in Siberia in 2007. |
| The Pilgrimstad mammoth | the fossil | A mammoth found in Jämtland, Sweden. (to check) |
| Laetoli | the fossil | Footprints of our relatives, 3.66 million years old, in volcanic ash. |
| Our family | the Laetoli fossil | People are mammals and primates: one kind among millions. |
| Neanderthals in you | the Advanced row | Svante Pääbo read their DNA and got the Nobel Prize in 2022. |
| Painted caves | the cave lion is met | People painted cave lions and woolly rhinos 36 000 years ago. |
| Old Tjikko | the spruce | A spruce in Dalarna whose roots are about 9 550 years old. |
| The Great Smilodon | the Master is met | Its long teeth were thin: it held its prey first, then bit. |
| Taurine | the Master is beaten | Cats must eat meat to get it. |
| Fat | the blueprint | A gram of fat holds about twice the energy of a gram of sugar. |
| Glycerol | the blueprint | Insects make it to keep their cells from freezing. |
| Sugars of a sugar | the fat blueprint | Sucrose, trehalose and lactose have the same formula. |
| … | | about ten more for the wild creatures (cave bear, woolly rhino, giant deer, musk ox in Härjedalen, the reindeer, Paraceratherium, Livyatan, the blue whale, Titanoboa, the Azolla event) |

### 12.3 Tutorial, mentors, quests

- **Tutorial** (`TUTORIAL_CH6`, three steps for the first Warm-blooded game): the Together line in the first battle; the first night's "Warm blood: −0.7 Sugar"; the 🧊 chip on the threat card.
- **Mentors:** **Otto Oxy** explains warm blood and burning sugar; **Leo Lava** the cooling, CO₂ and albedo; **Mira Micro** the snow alga, the permafrost bacterium and the krill; **Ada Ammon** fat, glycerol and taurine.
- **Quests** (`quests-check`): `iceReady` (8 creatures with 🧊 in the capital before the end), `bridge` (walk to America after the sea falls), `messel` (three finds in the bed), `warmFed` (end a week with no hungry stack, or make fat).
- **The goal line** of 5.3 and the `capitalTip`.

## 13. What the bot must learn

- **🧊 at the end:** move or settle creatures with 🧊 into the capital before the end (the chapter 5 `darkHome` rule with `severeCold`); develop the level 1–2 forms with 🧊 early.
- **Warm blood:** keep Sugar above the nightly food for the next week; build Plant Meadows first as a Warm-blooded player; take fat when it is in reach.
- **Together:** place Warm-blooded stacks side by side at the battle's start; use Huddle when attacked.
- **The bridge:** go for the Prairie only after pulse 2 (or with flyers or swimmers).
- **Profiles** (as chapter 5's, plus three): `noCoat` (never develops; checks the base forms cannot win the end), `hungry` (builds no Meadow; checks hunger never kills and still costs wins), `swedenHome` (holds only the north; checks the ice sheet is fair).
- **Checks:** `mistakes-check --ch 6` (the child's common mistakes: no 🧊 in the capital, no Sugar, Antarctica at pulse 1); the six kingdoms × profiles with 24 seeds for the slow ones; about +20 % run time for the table.

## 14. Build plan

| Session | What | Checks |
|---|---|---|
| **16a** | Data and the frame: `CHAPTERS[6]`, `MAPS.ch6` (the grid of 8.1, objects, neutrals), `severeCold` and "🧊 includes ❄", `iceWhy`, `dies`/`dries`/`landAreas`, `Shift+6`, the Earth screen's card | `data-check` (6.1's rules), `map-check` (`landAreas` by stage), `chapter-check` |
| **16b** | The Warm-blooded kingdom: `KINGDOMS.warm` filled, the Leader drawn the 15d way, names RU/SV, six start cards (decision 5) | `ui-check` EN/RU/SV at 873 × 393 and 740 × 360 (the first check) |
| **16c** | Climate and warm blood: the nightly food, hunger, the Temperature chip and its card, the CO₂ bar's pulses, the Sugar "i" lines | `economy-check` (food by army), `sim` tests |
| **16d** | Creatures, battle and the map's things: `lines[6]` for all six, Together and the three instincts, the new traits (`echo`, `swift`, `pack`, `tough`, `crowd`, `squeeze`, `filter`, `raid`, `feed`), the three blueprints, the Master | `battle-check`, `blueprint-check` (≤ 8 places), `evolution-check` |
| **16e** | The catastrophe: three pulses, the shows (ice south, sea falls, ice sheet), stacks moved off the dead and dried tiles, the end check with the capital | `chapter-check` days by difficulty, a pulse test per step |
| **16f** | Learning: about 50 atlas cards with openers, the "to check" facts checked (3.1, 3.9), the chain, mentors, quests, `TUTORIAL_CH6`, ru and sv | `quests-check`, `newbie-check` |
| **16g** | The bot and balance: the rules of 13, the three profiles, the numbers of 6.9 and 8.3 tuned | the targets of 11, `mistakes-check --ch 6` |
| **16h** | Playtest and the gallery: the creatures drawn (borrowed shapes until then: `SHAPE_LIKE`), the new biomes' battle fields, screenshots for the owner | `shots`, `ui-check` |
| **16i** | The finale "Life on the whole Earth" (15.1) | one window at both sizes; `ui-check` |

**Risks:** the six start cards at 740 × 360 in Russian (fallback two rows); the bot's run time with six kingdoms; the nightly food too harsh for the Warm-blooded on Hard (16g tunes the food first, then the guards); too many new trait words (keep each to one line on the card).

- **16a as built** (where it differs from this draft; the decisions of 2 are taken as recommended, and where a decision was not clear the recommended answer was taken). (1) `CHAPTERS[6]` is 10.3 with these changes: the hunters are written as the chapters before (`{ u, n, notFor, for }`: the orca, the cave lion, Homotherium, the steppe bison for Flora; Megalodon guards the Phosphorite only); `dies` (new) is written into the pulse's `changes` as `null` when the data loads (one loop under `CHAPTERS`), so every reader sees a dead biome as before; `dries` (new) names the biomes a pulse turns from water to land (the pulse's `changes` still say how), and `sim/chapter.js` keeps it in the pulse's record (`rec.dried`) for 16e's window; `temp`, a pulse's `temp`, the shows `iceSouth`, `seaFalls`, `iceSheet` (they fall back to the plain ice front) and the chain's pictures are data that nothing reads until 16c / 16e; no atlas `card` on the catastrophe or its pulses (16f). The legacy is `{ from: 5, known: [glucose, glycine, nucleotide, water, cellulose, lignin, starch, wax], mol: 'collagen' }`, the start chapter 5's plus 5 Sugar. As data alone the chapter runs to its end with the five old kingdoms: the Great Cooling kills Antarctica (day 37 / 30 / 30), a wall of ice (`deadPassable: false`): a Leader on it moves to the nearest tile where its army breathes (new in `applyFates`: a Leader set off a vanished tile at a pulse also lands where it breathes, and the move is in the record's `moved`); the sea falls (day 58 / 44 / 44: the Shallow Shelf is land, a water settlement there is lost, a both-realm one lives, the Coastal Sea gets ❄); the Last Glacial Maximum (day 65 / 51 / 51) puts 🧊 on the north, kills the Amber Forest and judges the end; the capital in the Lake Forest counts with `SETTLE_MIN` creatures of its garrison that stand 🧊 and not without them (`chapter-check`, each of the five kingdoms). The era line of the start card says "Cenozoic, from 66 million years ago to the last ice age" (the era ends at 0). (2) **The units** of 6.2–6.7 with the draft numbers (77, each with `chapter: 6`, a realm and a child's fact; `iceWhy` with the eight words, *under snow* written `underSnow`; `warm: true` on the fur, feather and blubber ones and the hive; `sweden` as chapter 5). Where the draft broke a rule of `data-check`, the rule won: **every Mammal tolerates 🧊** (the kingdom trait Warm blood is `tol: severeCold`, and data-check asks a kingdom's trait tolerance of every creature of the kingdom, as the Reptiles' ☀; the draft's base forms without 🧊 got it with *fur*); every Reptile keeps ☀ (the penguins too); the Microworld's level 3 is the root-web fungus → reindeer lichen (`rel: partner`; chapter 2's lichen is a level 2 creature), its level 2 base the Chlamydomonas of chapter 2 (→ the snow alga), its level 4 the planktonic foraminifer `planktonForam` (the id `foraminifer` is chapter 1's); the sea-ice algae have `slow`, `tough` (no spawning); the new traits of 16d (`echo`, `swift`, `pack`, `crowd`, `squeeze`, `filter`, `raid`, `feed`, `regrow`, `breed`, `dry`) are not in the units yet: they keep the nearest existing ones. The Mammals' line is `KINGDOMS.warm.lines[6]` as data only: `CHAPTERS[6].kingdoms` holds the five old kingdoms, so the start card does not offer it (16b). The new silhouettes borrow drawn ones (`SHAPE_LIKE`: the shrew → multituberculate, the bat → pterosaur, the horse, the primate, the deer, the bovid, the bear and the sloth → mammal, the canid → cynodont, the rhino and the proboscid → dicynodont, the penguin → diving bird, the tortoise → turtle, the terror bird → ground bird, the snake → eel, the monitor → lizard, the seal → nothosaur, the whale → ichthyosaur, the butterfly → lacewing, the ant → beetle, the hive → ant colony, the grass → quillwort, the flower → water flower, the palm → cycad, the baobab → ginkgo, the glyptodont → ankylosaur, the cat → gorgonopsian) until 16h; `data-check` accepts a borrowed shape of chapter 6 only and prints the list. (3) **The 🧊 rules** of 6.1 in `data-check`: every creature with `severeCold` names its reason and no other has one; *fur*, *feathers* and *blubber* are `warm`; the `warmCoat` variant only on a warm creature without 🧊 (Titanis); a 🧊 creature's environment variant never gives ❄; in a chapter with 🧊 every kingdom with a line has a 🧊 form at level 1 or 2; `CONDITIONS.severeCold` includes ❄. **"🧊 includes ❄"** is `includes: ['cold']` on the condition, read by `tolOf` in sim/habitat.js (a creature with 🧊 lives where ❄ is asked) and by data-check's `tolsOf`. The reach table (5.2): Arthropods 9 (home side 8), Sea Dwellers 7 (7), Microworld 9 (8), Flora 6 (5), Reptiles 9 (8), the Mammals 6 (5, not playable yet). (4) **The biomes** of 5.1 (11, with chapter 1's river and ford) with the letters of the map's `legend`; the renderer draws the new patterns (`drawLand6`: the Lake Forest's round crowns, the Amber Forest's conifers with a drop of resin, the Steppe's grass tufts, the Savanna's acacia, the Rainforest's dense crowns, the Coastal Sea's kelp; Antarctica, the Shelf, the Prairie, the Polar Sea and the Deep reuse ice, ripple, dry plain, floes and dots), a dried Shelf as bare land with ice (chapter 1's dry-land drawing) and the dead biomes the same way until 16e draws the ice sheet; the battle fields keep the default obstacles until 16h. New sources: Lake Mud (`lakeMud6`: chapter 4's id `lakeMud` is taken), Leaf Litter, Kelp Forest, Herd Dung, Amber Resin, Whale Pump; new dwellings: Reindeer Herd, Gastornis Nests, Amber Ant Nest, Lichen Heath, Grass Tussocks, Seal Rocks (their pictures in 16h). (5) **The map** is 8.1–8.3 (`data/maps/ch6.js`), 10 `shuffle` groups, the Messel bed at 9,10 (`bedSlots` 9,10 · 14,9 · 7,13). One change: **`siteQ1` stands at 2,1 with its guard at 3,1**, not 8,1 / 9,1: row 1 above the Amber Forest is a one-tile strait, and once the Shelf is land it is the only way of the water from the west to the north sea; a site there cut the sea in two after pulse 2 (map-check). Off the map until 16d: the blueprints of glycerol and fat (their guards stand). **`landAreas: [3, 2, 1, 1]` sits beside chapter 5's `splitAt`** (decision 15.2.7): chapter 5 keeps `splitAt` for its drift rafts, and `map-check` reads `landAreas` for a map that has it. (6) The Earth screen opens chapter 6 when chapter 5 has a star ("Chapter 5 is passed: life lived through the asteroid and the dark winter. Now lead it into the age of mammals.", "Play chapter 6" next to "Play chapter 5"; a locked teaser "Cenozoic: mammals, grass, whales and the ice" before; a line for chapter 6 passed that names the finale of a later version). The start card has an intro and the line "This chapter is still being built: you can explore its map and play it to the end, but its mammals, warm blood, the sea falling and the balance come in the next versions." `Shift+6` starts it. The Leader's first army is of one realm (chapter 2's rule): four of the five old kingdoms (all but the Reptiles) have a water creature at level 1, so their Leader starts with a water army in the harbour and the land stacks wait in the capital's garrison; the near land sources (the Lake Mud, the Leaf Litter) are taken with them — for 16g's bot to check (a first need on the coast is the fallback). No goal line yet (16f). All new texts are in English, Russian and Swedish. (7) **Checks**: `map-check` counts the land areas at the start, after each pulse and at the end (land 376 + 93 + 51 tiles → 376 + 93 → 493 → 454, as `landAreas` says; a dead biome is out of every realm when `deadPassable` is false; the water one area at every stage: 435 → 435 → 411 → 411), a guard fought by its realm at some stage before the end (America's on foot after pulse 2), Antarctica's two guards printed as reached only by an army that breathes in both realms; chapter 6's guard tiers, first needs (the Lake Mud, the Leaf Litter) and next needs (the Herd Dung, the Kelp Forest), 200 seeds; `chapter-check` the data of `dies` / `dries` and the three steps for five kingdoms. Chapters 1–4 bot tables (`--quick`) are unchanged. Shots: `SHOTS_PART=a16` (tools/shots.js) and `earth-ch6`, `ch6-start`, `ch6-start-bottom`, `ch6-map`, `ch6-lake`, `ch6-shelf` (tools/overlap-shots.js).
- **16b as built** (decisions 1–5 of section 2 as recommended). (1) **The kingdom**: `CHAPTERS[6].kingdoms` lists six, so `chapterKingdoms(6)` offers the Mammals; chapters 1–5 do not (decision 19). `KINGDOMS.warm` keeps its id; its name on the screen is "Mammals" (RU «Млекопитающие», with a soft hyphen after «Млеко» so the name breaks on the narrow card; SV «Däggdjur»); the trait "Warm blood: warm-blooded: lives in 🧊 hard frost, eats Sugar every night, stronger side by side" (decision 3's line; `tol: ['severeCold']`, which every Mammal has since 16a; the nightly food is 16c's rule, Together and the instincts 16d's), the style "Team play: herds, packs and families", the Leader names of decision 2 (RU Усик, Бивень, Пушок, Снеголап, Копытце, Мордашка, Щетинка, Тёплыш; SV Morrhår, Bete, Ullis, Snötass, Hov, Nosis, Borst, Gosig). `instincts` stays empty until 16d; a new field `soon` ("Coming in a later version: Together (+1 Attack and +1 Defence for each friend beside a stack) and the instincts Huddle, Pack Hunt and Alarm Call.") is shown on the start card under the days line and as the Leader card's Instinct line (`Txt.insLine`), so the trait line's "stronger side by side" is not a promise the battle breaks. The start army is the line's two first base forms (20 Purgatorius, 8 Icaronycteris), as for every kingdom; both are land creatures, so the whole army walks out of the capital and nothing waits in the garrison; the Leader starts at the chapter's level 2 (more with the legacy's ★). (2) **The colour**: the draft's `#ef5350` was compared side by side with the Arthropods' `#ff7a3d` on the map (a Leader of each, the flags 200 px and at the map's size) and on the start cards: on a card's 10 px flag and on the small pennants of owned things the two read as the same warm colour, so the flag is the deep red **`#d32f2f`** (the spec's fallback), clearly apart from the orange, Flora's green and the Reptiles' teal. The emblem `paw` (a pad and four toes) is drawn in `art/leaders.js`; the creatures' fill colour `FILL.warm` (fur brown) in art/units.js until 16h draws their own shapes (the borrowed `SHAPE_LIKE` shapes stay). (3) **The Leaders** (the 15d way): the first a small furry **Purgatorius** (the line's level 1) side-on on four legs, its long tail out behind, whiskers that twitch, a front paw raised to the pole; the second a round **Norway lemming** (black cap and back, golden sides, a stub of a tail) holding the pole up over its head — the same red paw flag; both face the way they step and move their legs only while a step is drawn. (4) **Six start cards** (decision 5): one row, the window `min(700px, 100vw − 40px)` (`.chPick.six`, `.win.chapterWin.six`), each card 101 × 62 px at 873 × 393 and at 740 × 360 (RU's two-line names 101 × 70), the font 12.5 px; no name cut in EN, RU, SV, Start in sight at 740 × 360 (its bottom at 258 of 360 px), so the two-rows fallback was not needed. The Earth screen's chapter 6 row shows the six Leaders (grey until passed). There is no free play and no other kingdom list: the Atlas's creature cards of chapter 6 take the Mammals' through `chapterKingdoms`, the Earth screen's row too. The chapter's "still being built" line now says "… play it to the end with six kingdoms, but warm blood's food, the mammals' battle rules, the sea falling and the balance come in the next versions." (5) **Checks**: data-check (every playable kingdom: its instincts or a `soon` line, at least two different Leader names, a style and a trait, a flag colour and an emblem of its own; a kingdom with Warm blood has only `warm` creatures); ui-check part 10 (every playable kingdom's emblem drawn and its creature colour, the wider window for six kingdoms); chapter-check (the Mammals in chapter 6 only — chapter 5 falls back —, their start on Easy, Medium and Hard, and 16a's three steps and end for them too: the capital with 8 Purgatorius counts for the Lake Forest, with a chapter 6 creature of another kingdom without 🧊 it does not; Lake Forest + Rainforest + Savanna ★); newbie-check (the Mammals in chapter 6 on Easy, Medium and Hard: every refusal of days 1–7 has a way out that works, and the game gets going in two weeks: Easy 6 → 10 buildings, 7 hires, 99 steps; their Instinct line is the `soon` line). The six cards are measured in the browser: shots `SHOTS_PART=b16` (real taps: the Earth screen, the start card checked for one row, no cut name and 40 px targets, Start, the map with both Leaders, a walk, the Leader card) and overlap-shots `b16-start`, `b16-map`, `b16-leader` with `earth-ch6`, `ch6-start` in EN, RU, SV at 873 × 393 and 740 × 360. Chapters 1–4 bot tables (`--quick`) are unchanged. Seen, not fixed: on Hard the newcomer's Mammal army was down to 6 creatures by day 15 (16g's balance); the cave lion and Homotherium hunt the Mammals although they are their kin (as Coelophysis was kept off the Reptiles' map in 13a, `notFor` — for 16g to decide).
- **16c as built** (where it differs from this draft; decisions 3, 8, 15 and 17 as recommended). (1) **Warm blood eats** (`sim/climate.js`, new): each night, after the day's Sugar came in and the night's molecules were made (`feedWarm`, called by `endDay` after the Peat Bogs), every stack with `warm: true` in a Leader's army or a live colony's garrison eats count × `WARM_FOOD` (constants.js: 0.02 / 0.04 / 0.08 / 0.15 / 0.4 by level, › 6.8; 20 lemmings and 8 northern bats eat 0.72 a night, 8 mammoths 3.2). **New, not in the draft: the stock stays whole numbers.** An army or a garrison is one eater; it keeps the part of a Sugar it ate and did not pay yet (`warmCarry`, −0.5 … 0.5) and pays `Math.round(carry + food)` tonight, so over the nights it pays exactly its food (14 nights: the army 10, the mammoths 45). The Leaders' armies eat first, then the garrisons, the capital first. An eater whose Sugar is not there eats nothing (the meal is not owed later) and its warm stacks get `hungry`: −`HUNGRY_ATT` (2) Attack in `battleStack` (the player's side only), kept through a battle, gone the next night it eats; hunger never kills and never takes creatures. Fat's effect is the bonus flag `warmFree` on a Leader's molecule (16d's blueprint sets it): its army eats nothing and is never hungry; garrisons always eat. (2) **The Sugar "i"** (15c): the night food is a `sugar` use of `dayFlows` (`{ who, warm: true, leader | col, n }`), shown as "Warm blood: <colony or Leader>" under Uses, so the net counts it, and the colonies list's Economy line counts a garrison's food; `dayFlows().sugar.hungry` names who tonight's Sugar will not feed, said under the stock card's table with the way to Sugar (`sugarWay` of the capital). The day's toasts: "Warm blood ate {n} Sugar tonight: {list}." (only on a night something was paid) and "No Sugar for {list}: they are hungry, −2 Attack until a night they eat." (a tap leads to Sugar). The slot of a hungry stack shows a drawn empty bowl and "−2"; the creature card says what one creature and the stack eat a night and "Hungry: no Sugar last night"; the battle panel "Hungry: no Sugar last night, −2 Attack." The mentor's hint `warmHungry` comes once a game when tonight's Sugar will not feed them (checked after a day, a hire, a build, a transfer, a join), its button the Sugar building (else the stock card). (3) **Temperature** (decision 15): `tempNow()` is computed from the pulses that have come (the last one's `temp`, else `CHAPTERS[6].temp`), so there is no `G.temp` and a save always has it right. The HUD chip `#cTemp` (beside O₂ where chapter 5 has Light; a drawn thermometer, red down to 15 °C, blue under it) opens the Temperature card (`UI.views.temp`): the steps as a small chart in a table (the start and each pulse: its day, its °C as a bar, the CO₂ bar's value — the current row with the live `G.co2`; today's ≈ 15 °C as a dotted bar, ×1), the next step's day, "Less CO₂ → colder → snow stays all summer → white ice sends the sunlight back → colder still.", that it only tells why (the pulses change the biomes; the child's plants cannot cool the planet), what the warm creatures burn a night, the respiration equation in Advanced, 7.3's fact, and the ways to the threat map and the stock. It decides nothing. In a crowded HUD at 740 px (a quest, the fossil map, four-digit numbers) the chip drops its thermometer at `tightest`, and a new last step `tight4` drops the O₂ chip's "%". The pulse window adds "Temperature 27 °C → 20 °C · CO₂ × 4 → × 2.5"; the air card's CO₂ heading says "less than today (× 0.65)" under × 1 and its fact is chapter 6's (not the Devonian's). The CO₂ bar's steps are 16a's data, set by `pulseAir`. The ice-age cycles card (800 000 years) is left for 16f. (4) **Checks**: `economy-check` (every run: the stock card's net equals what End day changes in chapters 1–6, chapter 6 with warm creatures fed and with the Sugar running out; "session 16c": the food by army and garrison over 14 nights, both lines in the Sugar "i", hungry with no Sugar and nobody lost, full again when fed, `warmFree`, no warm creature in chapters 1–5), `evolution-check` "session 16c" (−2 Attack in a real battle, Defence and Speed unchanged, wild stacks never hungry, hungry after the battle, fed again). Chapters 1–4 bot tables (`--quick`) are unchanged. Shots: `SHOTS_PART=c16` (tools/shots.js) and the `t16-*` screens (tools/overlap-shots.js). Until 16b the rule was tried on lemmings, northern bats and mammoths given to an Arthropod Leader and capital. **Left for later:** the food numbers by difficulty (16g tunes them first, Risk 3), the bot's use of Sugar for warm armies (16g), the fat blueprint itself (16d), the ice-age cycles card and the warm-blood atlas cards (16f).
- **16d as built** (where it differs from this draft; the decisions of 2 as recommended). (1) **Together** (9.4; `KINGDOMS.warm.battleRule: 'together'`, sim/combat.js `togetherOf(B, s)` → `{ n, bonus, max }`): a stack of a kingdom with the rule gets +`TOGETHER_STEP` (1) Attack (`attackOf`) and Defence (the new `defenceOf(t, B)`, which `attDefFactor` now reads) for each own stack on a neighbouring hex, at most `TOGETHER_MAX` (2); `pack` (the wolves) +`PACK_EXTRA` (at most 3). Every own stack counts, kin and the wild that joined too (a Leader's army is one side); the wild Mammals in a guard do not get it (the kingdom is the Leader's). **New, not in the draft:** a side with Together stands side by side at the start (`DEPLOY_ROWS_TOGETHER`: 1–5 stacks on rows 3 / 2–3 / 2–4 / 1–4 / 1–5 of its column, beside each other, not every other row), so the rule works from the first turn; the other kingdoms keep their rows. The field draws a short warm line (orange over a dark outline) between two friends side by side (`drawTogether`, not while a strike is drawn); the battle panel's line is "Together: +2 (2 friends beside it)" or "Together: no friend beside it", and the Attack and Defence shown are `attackOf` / `defenceOf`. The creature card's first trait line for a Mammal is the rule (`Txt.togetherRule`). The bot and quick battle read the same functions (auto = quick). (2) **The instincts** (9.4's table, `INSTINCTS.huddle`, `.packHunt`, `.alarmCall`; 16b's `soon` line is gone from the data, the start card and the Leader card): Huddle (level 1, 2 Sugar; an own stack and every own stack beside it: `s.huddle = 2` Defence until the stack's next turn, a shield drawn as Roll Up's), Pack Hunt (level 3, 4 Sugar; **a new target kind `enemy`**: the player taps an enemy stack, `t.packTo = B.round`, −3 Defence until the round ends, claw marks on it), Alarm Call (level 6, 6 Sugar; **a new target kind `all`** that needs no tap: every own stack `alarmTo = B.round`, +1 Attack and +1 Speed this round, arcs over them). (3) **The new traits** (6.2–6.7; `TRAIT_TEXT` lines in the battle panel and the creature card, EN RU SV): `echo` (the bats, now **shooters**: 4 dives a battle, the word "dives from the air"; an enemy next to them does not cut their dive, and they find a camouflaged enemy in round 1 — the draft's "far-target cut" does not exist in this battle), `swift` (+`SWIFT_SPEED` 2 Speed on the Steppe, the Savanna and the Prairie fields), `pack`, `crowd` (the emperor penguin: +1 Defence with an own stack beside it), `squeeze` (Titanoboa: the stack it strikes passes its next turn, the float "held"; never the Master of the Era), `filter` (the blue whale: in the Polar Sea, the Coastal Sea or the Shelf it gets back 10 % of its Health at the start of its turn; chapter 1's aegirocassis keeps its old label), `raid` (army ants: +2 Attack on a stack that has not moved in this battle; `s.moved` is set by a move, an attack or Jet Dash), `nest` (the wood ant: +2 Defence while it has not moved), `feed` (the sea-ice algae: each own hurt stack beside them gets back 1 creature at the start of their turn), `ambush` (the Great Smilodon, 6.7: its first strike goes through all Defence, then no crush on it). **`tough` is `thickHide`** in the data (the mammoth and Paraceratherium: the first strike on it in a battle does half damage): `tough` is already a stat label of about 150 creatures of chapters 1–5 that the battle does not read. `breed` (a Nest's growth) and `sting` are not built (16g, if the bot needs them). (4) **Hunters** (16b's leftover): the cave lion and Homotherium keep off the Mammals (`notFor: ['warm']`), as 13a kept Coelophysis off the Reptiles: a kin hunter that hunts its own kingdom tells the child that kin are enemies. Titanis (a terror bird of the Reptiles' kin, which crossed Panama and hunted America's mammals) hunts them instead (`{ u: 'titanis', n: 2, for: ['warm'] }`), so the Mammals still meet a land hunter as every kingdom does; their hunters are the orca and Titanis. (5) **The blueprints** (7.6; each at most 8 places, each with a ready part, the owner's rule; `FAT_CHAIN_MODEL` is one generated C₁₆H₃₁O chain): glycerol C₃H₈O₃ (the C₃ backbone ready, the child places the 3 O of the OH groups (an H is not a place): 3 places; cost 3 C; bonus `tolerate: 'severeCold'`, "no harm from hard frost 🧊" — `leaderTolerates` reads 🧊's `includes`, so it forgives ❄ too); fat (tripalmitin C₅₁H₉₈O₆: the glycerol block ready, the 3 ester O and 3 "Fatty acid chain" blocks to place — 6 places; cost 20 C; bonus `warmFree` (16c's flag: the army's warm creatures eat nothing at night) and `warmHp: 1` (+1 Health for warm creatures, read in `battleStack`)); taurine C₂H₇NO₃S (the sulfonic group HO₃S ready — sulfur makes six bonds here, so a new fifth number of a model atom gives its own bonds and data-check accepts it only in a ready block —, the child places the 2 C and the N of the C₂H₆N chain: 3 places; cost 2 C, 1 N; bonus +2 Attack and +2 Defence, the Master's reward). The draft's costs (6 C + 3 Sugar, 20 C + 6 Sugar, 4 C + 2 N + 1 P) asked for atoms not in the formula and for Sugar, which a blueprint does not cost: data-check won. The two map blueprints, off the map in 16a, stand at 9,6 and 24,5 with their guards. (6) **The map's things as data**: the Master at 37,15 by its lair 36,15 (16a's), the Lookout's chapter 6 text (a dawn redwood, Metasequoia, 40 m; chapter 4's tall conifer drawn until 16h), the six dwellings of 16a (their pictures borrowed until 16h); the battle fields of the new biomes keep the default obstacles until 16h. (7) **Checks**: battle-check "session 16d" (each new trait in a small hand-made battle; Together with 0–3 friends 0 / 1 / 2 / 2, the wolves' 3, kin counted, wild not; the side-by-side start; the three instincts' effects, ends and Sugar; N random chapter 6 battles with the Mammals' instincts and fat, none by the round limit; auto = quick for six kingdoms on the guards and the Master), blueprint-check (the three: ≤ 8 places both modes first and later, the ready part placed; glycerol forgives 🧊 and ❄, fat's flags), evolution-check "session 16d" (the blueprints at their tiles and guarded, the effects in a game, `bossReward` taurine, the lookout, the hunters by kingdom, the dwellings' comfort), data-check (the fifth number of a model atom). Chapters 1–4 bot tables (`--quick`) are unchanged. Shots: `SHOTS_PART=d16` (tools/shots.js, real taps) and the `d16-*` screens (tools/overlap-shots.js). **Left for later:** `breed` and `sting` (16g), the new creatures' and fields' pictures (16h), the bot's use of the three instincts and of glycerol and fat (16g), the atlas cards of glycerol, fat and taurine (16f).
- **16e as built** (where it differs from this draft; decision 7 as recommended: the capital counts with `SETTLE_MIN` (8) creatures that stand 🧊; the megafauna lives through the cold and dies in the thaw, told by the chain's note and later by the finale, 16i). 16a had already made the pulses work as data (the fates, `dried`, `moved`, the end judged); 16e makes them seen, warned and checked. (1) **The three pulses** keep 16a's days (Easy 37 / 58 / 65, Medium and Hard 30 / 44 / 51 — the day a pulse comes, one after the draft's table, as every chapter counts) and signs (❄ the Great Cooling, 🌊 the sea falls, 🧊 the end). The catastrophe's name is "Ice Age" (RU «Ледниковый период», SV «Istid»). **The shows** (render/adventure.js `iceAgeShow`, called by `catShow` for the tints `iceSouth`, `seaFalls`, `iceSheet`; 14e's tile-by-tile flash with a colour per tile, `ICE_TINT`): *ice south* — Antarctica's tiles turn white from the south edge, then the Savanna and the Prairie take the straw colour of grass and the Amber Forest a frost; a white ice band grows up from the bottom edge to the ice's line (`show.iceEdge`); *the sea falls* — the Shelf's tiles turn to sand by their distance from the old coast, with ripples drawing back over the shelf and a pale shimmer on the water, then the Coastal Sea's frost; *the ice sheet* — from the north edge the Amber Forest goes white, the ice band slides down with falling snow, then the hard frost spreads over the Lake Forest, the Steppe, the Shelf and the Polar Sea. The camera stays at the pulse's `from`, as before. **The map after a pulse** (new drawings, `drawTile` / `changed`): a dead biome of a chapter with `deadLook: 'ice'` (new field) is an ice sheet (`drawIceSheet`: white with a blue shadow, blue cracks and a shine), not chapter 1's bare dry land; 🧊 is hard frost (`hardFrost`: snow with a blue rim on land, sea-ice floes on water); in chapter 6 ☀ without a land change is grassland (`grassland`: a straw wash with tufts); before the sea falls, a biome a later pulse `dries` has a dotted sandy coast inside its edges (`buildGround`), so the child sees on day 1 where the land will come. (2) **The windows**: the pulse window (ui/results.js) adds for a step with `rec.dried` "The sea fell 120 m: the {biome} is land now. Land creatures can settle it; sea creatures cannot live there any more."; when the land areas join at the step (`landAreas[k] === 1` after more than one) "The land is one now: a land army can walk to America." and, with the boss alive, "The Master of the Era in the {biome} can be reached on foot now."; Leaders pushed off an ice-dead tile get "The ice sheet pushed {n} Leader to the nearest tile where its army can live." (the old "could not breathe" line stays for the other moves). The threat card (ui/cards.js) says for a step that `dries` "The sea falls 120 m: the {biome} becomes land. Sea creatures there lose their home." and " Then a land army can walk to America." when the land joins. **The Master's fate**: the Great Smilodon stands 🐾 ☀ 🧊, so it lives through all three steps; its card (ui/text.js) says "Its home, the {biome}, stays to the end. A land army can walk there after the sea falls on day {d}." until the land joins — the land bridge is the HMM3 story of 9.5. (3) **The chain** "Why the ice came" has eight pictures (CHAIN_ART: CO₂ falls, the Earth cools, snow stays, white ice sends the sunlight back, **so it gets colder still** — a loop of arrows round a snowflake, the feedback —, ice sheets grow and the sea falls, **land bridges open**, a mammoth for "fur, feathers, fat, antifreeze and sleep live on in the north"), two rows at 873 × 393 and 740 × 360. The note is the megafauna debate: "The giants (mammoths, woolly rhinos, cave bears) lived through the cold. They died out when the ice melted. Scientists argue why: the fast warming, people's hunting, or both." (4) **The warnings** (data/hints.js, ui/mentor.js; as 14e's, each with one way out): `ice6` from day 3 (the end's hard frost and who lives in it → the survival card), `coolWarn6` 2–7 days and `coolNear6` the day before the Great Cooling (→ the threat card of that step), `coolRisk6` a colony the pulse takes (→ that colony), `seaWarn6`, `seaNear6`, `seaRisk6` the same for the sea falling, `bridge6` after the sea fell with the boss alive (→ the map at the dried tile nearest the boss), `iceHome6` a week before the end when the capital has fewer than 8 🧊 creatures (→ the capital). (5) **The end** is 16a's: the capital counts with 8 🧊 creatures and not without; the Amber Forest is a wall of ice; ★★★ is the Messel fossil bed or the Master beaten (the star's row says "The fossil bed found or the Master of the Era beaten"). The start card's line says "This chapter is still being built: you can play it to the end with six kingdoms, warm blood and the whole ice age, but the balance, the mammals' own pictures and the lessons come in the next versions." (6) **Checks**: `chapter-check` session 16e (the days by difficulty, the signs, the chain of eight and its debate note, `deadLook`; for each of the six kingdoms on seed 7: the Antarctica colony and its guards gone at pulse 1, the Leader pushed to a tile where its army breathes, ☀ on the Savanna and the Prairie, the boss alive; at pulse 2 a water settlement on the Shelf lost and a both-realm one living, the sea guards gone and the land-and-water ones kept, the water Leader moved to water, America not reachable on foot before and reachable after; the end with the capital of 8 🧊 creatures counting and without them not, the Amber Forest a wall, ★★★ by the Messel bed and by the boss beaten), `map-check` (each chapter with `landAreas` played in the sim: the land areas by flood fill at the start and after each real pulse, 3 → 2 → 1 → 1). Chapters 1–4 bot tables (`--quick`) are unchanged. Shots `SHOTS_PART=e16` (real taps; `E16=en-873,ru-740` picks some) and the `e16-*` screens of overlap-shots. **Left for later:** the atlas cards of the three steps and the ice-age cycles (16f), the thaw and the giants' end in the finale (16i), the balance of the Antarctica and Shelf guards and the bot's escape before a pulse (16g); the older shared line "At pulse 1 you lose: the settlement in the Antarctica." keeps "the" before a biome name.
- **16f as built** (where it differs from this draft; decision 10 as recommended: people only as a fossil and cards). (1) **The facts "to check"** of 3.1, 3.9 and 12.2 were checked with web searches before the cards were written. They hold, with these changes in the cards: the ice over Sweden "up to about 3 km" (not "about 3 km over the Gulf of Bothnia" as one number); the ice left Skåne about 17 000–16 000, Stockholm about 11 000 years ago (the mountains' date is left out); Höga Kusten 286 m, about 8 mm a year, UNESCO 2000 (holds); De Geer's varves: a calendar of about 13 000 years (holds); the Pilgrimstad mammoth was found in 1944 and lived in a milder time inside the ice age ("more than 30 000 years"; its exact age is not sure); mammoths in Sweden "a few dozen finds, most in Skåne" holds; Baltic amber 35–45 million years old, washed up in Skåne too (holds); the Norway lemming the only mammal found only in Fennoscandia (holds); Nathorst found the mountain avens in Skåne's clay at Alnarp in 1870 (holds); the Hamburg culture's reindeer hunters about 14 000 years ago (13 000 in the draft); the Huseby Klev gum about 10 000 years old, chewed by teenagers (DNA, 2019); musk oxen came to Härjedalen from Norway in 1971; Old Tjikko 9 550 years (holds); Laetoli found 1978, 3.66 million years; Svante Pääbo: the Nobel Prize in Physiology or Medicine 2022; Uppsala Castle stands on the esker (holds); a mammal burns roughly 5–10 times the food of a lizard of its size ("about ten times" in 12.2 became "5–10 times"); Paraceratherium "one of the biggest land mammals" (not "the biggest"); snow keeps the ground near 0 °C (holds for thick snow: the card says "under thick snow"); krill are as salty inside as the sea (holds loosely: their body fluid is close to sea water). (2) **The cards**: 50 hand-written cards with `chapter: 6` in data/atlas.js — 41 concepts (Mammals, warm blood costs food, Together, the great heat, Titanoboa, Azolla, teeth for grass, grass grows from the bottom, whales are mammals, the biggest animal, the ringed seal as a guest from the ice age, antifreeze, salt water freezes colder, life under the snow, a warm hive, red snow, shells are a thermometer, less CO₂ colder Earth, white ice keeps it cold, the ice comes and goes, ice cores, CO₂ today (Bolin and the IPCC), Doggerland and Beringia, the ice over Sweden, varves, the land rises, eskers and big stones, did people kill the giants? (the debate, with "scientists still argue"), our family, Neanderthals in you, painted caves, the oldest chewing gum, people followed the reindeer, musk oxen in Härjedalen, the widest antlers, the Panama bridge, Old Tjikko, the sabre-toothed cat, why cats must eat meat (taurine), fat stores more, sugars of a sugar (lactose)); three catastrophe cards (the Great Cooling, the sea fell, the Last Glacial Maximum — each pulse's `card` and `CHAPTERS[6].cat.card`); five fossils (a gecko in amber, Lyuba, a whale with legs, the Laetoli footprints, the Pilgrimstad mammoth) and the bed Messel. Every card has a picture (ui/atlas.js maps: a creature, a molecule, a biome, a chain step or a fossil disc), every fact is at most 25 words, four "with an adult" home tries (grass cut and watched, salty water in the freezer, black and white paper in the sun, a drop of oil on paper). The `game` lines use `{a}` (the hungry Attack), `{max}` (Together's most), `{t}`, `{t0}`, `{t1}` (the temperatures). **Openers** (sim/atlas.js, the block "session 16f"): the first Mammal met, the first battle (Together when the army has the rule), the hires and dwellings of chapter 6 (`DWELLING_CARDS_6`; the dwelling taken no longer opens chapter 1's polyp card), the blueprints glycerol, fat (with lactose) and taurine, the Master's blueprint, the fossils and the Lookout, the Whale Pump, the Weathered Rock and the Amber Resin captured, the moves into Scandia, Antarctica, the Savanna, the Prairie and the dried Shelf, the Temperature card (and after a pulse CO₂ today), the air card, the first warm night, each pulse, days 1, 2, 8 and the last week, and the end. (3) **The goal line** `TUTORIAL_CH6` (data/hints.js; ui/mentor.js `target6`): the Temperature chip → the Lake Mud (left when no Leader can breathe on its tile) → the Whale Pump for a kingdom whose levels 1–2 have no land creature (the Sea Dwellers: nitrogen for DNA, as the Lake Mud is on land; while its orca beats the army, the line asks for the week's new creatures first, as settle4 does; after three weeks it is left) → the Gene Vault → the creature card's 🧊 (who stands the hard frost?) → settlers for a biome that lives through the ice age → the colony → the Incubator and the second Leader → 8 creatures that stand 🧊 in the capital's garrison, counted with the capital's last conditions (land and hard frost: `condAfter`) → the biomes count. It reuses 16e's warnings (`ice6`, `coolWarn6`, `seaWarn6`, `iceHome6` …) and adds none of them again. On Easy it leads each of the six kingdoms to such a capital and one more biome before the end (newbie-check item 13: the colony and the capital done by day 15 for the Mammals, the Reptiles and the Arthropods, 16 for the Microworld, 23 for Flora, 28 for the Sea Dwellers; the end is on day 65). (4) **Hints**: `welcome6` (day 1; its button opens the Temperature card), `warmNight6` (the first hungry night: "{n} Sugar" and the way to the Meadow or the garden), `together6` (an inline line on the Mammals' first fight card). (5) **Mentors**: each has a greeting and a catastrophe line of chapter 6 (Ada: Messel's horse, Lyuba; Otto: warm blood burns sugar, Arrhenius 1896; Mira: red snow and permafrost bacteria, salty krill and sea-ice algae; Leo: palms near the Arctic, white ice and the land that rises). (6) **Quests** (chapter 6 only; `QUEST_ORDER_CH6`): Put {n} creatures that stand 🧊 into the capital's garrison (8 Sugar), Feed your warm creatures {n} nights in a row (5 nights; 1 DNA), Walk to America over the land bridge (the Prairie; 80 exp, after pulse 2), Dig at the Messel fossil bed (80 exp). **Questions:** 27 more, one per card, in the card's words. (7) **"The" before a biome name**: a biome with `noThe: true` (Antarctica) loses "the" in English texts (core/i18n.js `noThe`), so 16e's "the settlement in the Antarctica" reads "the settlement in Antarctica"; the Russian and Swedish templates read well already. (8) **Checks**: `tools/quests-check.js --ch6` (six kingdoms × three difficulties, the four new kinds in scenes, ≥ 15 questions of chapter 6), newbie-check item 13, `SHOTS_PART=f16` in tools/shots.js and the `f16-*` screens of tools/overlap-shots.js. **Left**: the Sea Dwellers' ch6 economy rests on the Whale Pump (their only reachable nitrogen); 16g may give its guard an `nFor` or `nEasy` for them.
- **16i as built** (15.1 and decision 13 as recommended; where it differs from the draft or the draft was not clear). (1) **When it plays.** `Progress.finaleDue(R)` (sim/save.js): the last chapter (`ERAS`' last, chapter 6) passed with ★ and the finale not shown yet — then the result's first button is "🌍 Continue: Life on the whole Earth" (Space / Enter), which marks it shown (`Progress.markFinale`, the progress's `finale`; `get()` now keeps it through every later record) and opens part 1; the Earth screen comes after the finale (its button, its ✕). Once shown, the result of a replay of chapter 6 passed again has "Continue to the Earth screen" as before. **New, not in the draft:** a cheated pass (its stars are not kept) shows it every time and never marks it, so a later fair pass still gets it. From the Earth screen it plays again at any time once the campaign is complete (`Progress.campaignDone()`: every chapter of `ERAS` has a star): the Earth screen then says "The campaign is complete: life lived through all six eras and filled the whole Earth.", "Complete" stands beside its title and "🌍 Life on the whole Earth" is its first button (Space / Enter when no game goes on; in a game Back to the game stays first); the old line "… The finale comes in a later version." is gone. (2) **One window, five parts** (`ui/finale.js`, the view `finale`, new; five dots in the title show the part): each part goes on by itself after its time — the thaw `FINALE_THAW_MS` (10 s) + 2.5 s, the globe 6 × `FINALE_GLOBE_STEP_MS` (0.8 s) + 2.5 s, the path 6 × `FINALE_PATH_STEP_MS` (0.45 s) + 4.5 s, the card 4.5 s (`FINALE_HOLD_MS`) — and a tap anywhere on the stage or **Next →** (Space / Enter) skips to the next; part 5 stays. The ✕ goes to the Earth screen. (3) **The thaw** is drawn on a canvas of its own from `MAPS.ch6` (x 1–22, y 1–13: the Polar Sea, Scandinavia, Doggerland — the west Shallow Shelf —, Europe and the Steppe's west), so it plays the same from the result and from the Earth screen, whatever game is loaded. Every tile is drawn with the adventure map's own drawings (`Render.tileArt`: `paintTile`, split out of `drawTile`, and 16e's `drawIceSheet`, `hardFrost`, `drawDry`, `frost`): it starts as chapter 6 ends (the Amber Forest under the ice sheet, hard frost on the Lake Forest, the Steppe, the river and the Polar Sea, the dry Shelf) and turns tile by tile into today's look, each tile flashing the colour of what it becomes (16e's way): the ice from Skåne (row 7) north to the mountains (the tiles beside the rocks last), with a glinting front; the frost from the south; the sea back over Doggerland from the west, with ripples; an arrow (drawn, not a glyph) rising on the east coast at Höga Kusten; a mammoth and a woolly rhino on the Steppe fading out; three reindeer walking north into the land the ice left; a reindeer hunters' camp in Skåne (a tent of hides on poles, a fire with smoke — a picture, not a creature). The names Skåne, Doggerland and Höga Kusten are written on the map (RU Сконе, Доггерленд, Высокий Берег; SV Höga kusten). **New:** beside the map the five steps come one by one ("The ice melts, from Skåne to the mountains.", "The giants fade away.", "The sea covers Doggerland.", "Höga Kusten rises: the land the ice pressed down comes up again.", "Reindeer go north, and people follow them."), then the spec's line in gold. (4) **The globe** is the Earth screen's (`Art.globe`, new opts `fill`: six shares, `colors`): the seas (a glow round every coast and plankton specks), the coasts (a band along every shore), the forests and the deserts (patches in the land), the continents (the whole land tinted) and the poles (both ice caps ringed) fill one after another, with the list beside it. **Decision where the draft was not clear:** "the six kingdoms' colours" are the six kingdoms themselves, one per era's place, so the full globe always shows all six whatever the child played (`ERAS[n].globe`: the seas the Sea Dwellers, the coasts the Arthropods — the first land animals —, the forests Flora, the deserts the Microworld — the desert crust —, the continents the Reptiles — the dinosaurs —, the poles the Mammals); the child's own kingdoms are part 3's. The Earth screen's globe now fills the same way chapter by chapter (world.md's promise), so before the campaign is complete it shows the places of the passed chapters (chapter 1's sea glow is the Sea Dwellers' yellow, no longer green). (5) **The path of life**: six cards in a row with arrows — One cell (a Chlamydomonas in the sea), The coasts (Tiktaalik on the shore), The forests (the chain's forest picture with Meganeura), The deserts (Megachirella on the dunes), The continents (a Brachiosaurus), The poles (16e's chain picture of the mammoth in the snow) — each topped with its era's colour, with the best stars of that chapter and the Leader and name of the kingdom that last passed it (`Progress` `last`; "—" when none). (6) **The last atlas card** `wholeEarth` (data/atlas.js, `section: 'concepts'`, `chapter: 6`, `era: [3800, 0]`; its picture the full globe, `globe: true` in ui/atlas.js): the spec's fact, a More paragraph (one genetic code: all life from one first cell almost 4 billion years ago) and its game line; it opens when part 4 shows — into the progress always, and into the loaded game (`atlasOpen`) when there is one. (16f adds the chapter's other cards; this one is 16i's.) (7) **Part 5, the decision first:** the buttons above the card — 🌍 Earth screen (Space / Enter), 📖 Atlas of Life (its ✕ comes back to part 5), Replay a chapter (the card gives way to the six chapters, each with its number, name and best stars; a tap opens its start card, whose ✕ comes back here). Checks: `ui-check` section 11 (the parts, the buttons and every way out), `chapter-check` "session 16i" (a real chapter 6 pass makes it due, once; a replay passed again not; a cheated pass always; a loss and chapter 5 never; the campaign complete). Shots: `SHOTS_PART=i16` (real taps, EN RU SV at 873 × 393, 740 × 360 and 1024 × 600) and the overlap screens `i16-*`. **Left:** no sound of its own (the parts are silent); the thaw's mammoth and rhino use the borrowed shapes until 16h draws them.
- **16h drawings as built** (the drawing part of 16h; the playtest, the READMEs and the gallery come after the balance, 16g). (1) **Every creature drawn** (`SHAPE_LIKE` is empty again; `data-check` fails on a borrowed shape of any chapter): 29 new shapes in art/units.js, in the game's style (simple shapes, a dark outline, facing right, the fill by kingdom, a wild one lilac) — `CH6_ANIMALS`: `shrew` (Purgatorius, Leptictidium: a long snout, a round ear, a very long tail), **`lemming`** (new, so the Norway lemming is not Purgatorius' copy: a round ball of fur, black cap and back, golden sides, a stub tail), `bat` (from the front, the skin stretched between the long wing fingers, a thumb claw, big ears), `horse`, `canid`, `rhino` (the woolly rhino: a shoulder hump, two horns, long hair), **`paraceratherium`** (new: a hornless rhino on long legs with a long neck), `proboscid` (the mammoth: a high domed head, small ears, long curved tusks, a trunk, a sloping back, long hair), `primate` (Darwinius on a branch, big eyes, a long tail), `deer` (wide branching antlers), `bovid` (a hump, short curved horns, a beard, long hair), `bear` (a domed forehead, round ears, thick legs with claws), `sloth` (Megatherium standing on its hind legs and tail, huge claws), `glyptodont` (a domed shell of hexagons, a ringed tail), `cat` (sabre canines; the Great Smilodon × 1.25 as the Master); `CH6_LINES`: `penguin`, `tortoise`, `terrorBird`, `snake` (Titanoboa in coils, its head raised, a forked tongue), `monitor`, `seal`, `whale` (a spout, flukes, throat grooves), `butterfly`, `ant` (from the side, Titanomyrma's wings), `hive` (combs in a hollow tree); `CH6_PLANTS`: `grass` (blades from the bottom, seed heads), `flower` (five petals: the wild rose, Dryas), `palm` (the nipa palm's fronds out of the water, its fruit head), `baobab` (a bottle trunk). Helpers `limb` (a leg with a knee, a hoof or claws, the far one shaded), `shag`, `ear`, `tailLine`, `whiskers`. **TALL** (14b's rule): Paraceratherium 1.4 and the mammoth 1.3 rise above their hex in battle (Art.tallOf), the others keep their box. (2) **The fields** (`drawObstacle`, new numbers in `BATTLE_OBSTACLES`): the Lake Forest's birches and forest lakes with water lilies [2, 4], the Amber Forest's amber pines with resin drops and fallen logs [3, 5], the Steppe's lichen boulders and grass tussocks [1, 3], the Savanna's acacias and termite mounds [2, 4], the Rainforest's jungle trees with buttress roots and lianas [3, 5], Antarctica's ice blocks [2, 4], the Shallow Shelf's rocks with seaweed and barnacles [1, 3], the Prairie's dry tussocks and rocks [1, 3], the Coastal Sea's kelp [3, 5], the Polar Sea's floes [1, 3]; the Deep Ocean keeps the sea's stones [1, 3]. Chapter 6's battles now have more obstacles than the default [0, 2] (16g's bot reads them). (3) **The dwellings** each with its own picture (`DWELLING_KINDS[u].look`, art/objects.js `home6`): the Reindeer Herd `snowHerd` (snow with holes dug down to the lichen, hoof prints), the Gastornis Nests `bigEggs` (a nest of twigs with two huge eggs, a fern), the Amber Ant Nest `antTree` (a pine with resin drops and an ant trail up the bark, a mound of needles — not chapter 5's Amber Tree), the Lichen Heath `heath` (grey stones with pale lichen cushions), the Grass Tussocks `tussocks`, the Seal Rocks `sealRocks` (dark rocks over cold water with surf). (4) **The Lookout** of chapter 6 is a dawn redwood (`dawnRedwood()`: a fluted red trunk wide at the foot, soft light-green tiers with hanging needles, the platform and its flag); chapter 4 keeps its tall conifer. (5) **The fat assembly**: the empty assembly's three "Fatty acid chain" outlines overlapped by about 0.46 units (each outline is about 2.86 high with `hullOf`'s padding, the rows were 2.4 apart); the rows are 2.9 apart now (data/molecules.js `MOLECULES.fat`: the glycerol block, the ester O and the chains' `at`), so the outlines only touch, at 873 × 393 and at 740 × 360; still 6 places. (6) No new texts. (7) **Checks**: battle-check section 5l (every chapter 6 field biome of `MAPS.ch6` with its own `drawObstacle` line and numbers, at least the lower number on average and open in 30 seeds; every chapter 6 shape drawn, `SHAPE_LIKE` empty, Paraceratherium and the mammoth TALL, the lemming its own shape); data-check (no borrowed shape of any chapter); ui-check item 8 (every dwelling look has its own picture). Chapters 1–4 bot tables (`--quick`) are unchanged. Shots: `SHOTS_PART=h16` (the sheets `h16-sheet-shapes`, `h16-sheet-all`, `h16-sheet-things`; real taps: the Gastornis Nests' and the Amber Ant Nest's cards, battles on the Lake Forest, the Savanna and the Rainforest with the tall mammoth, the empty fat assembly; EN, RU, SV at 873 × 393 and 740 × 360) and overlap-shots `h16-nests`, `h16-antnest`, `h16-lake`, `h16-savanna`, `h16-jungle`, `h16-fat`. **Left for later:** the playtest, the READMEs and the gallery (16h after 16g); one `whale` shape serves the walking whale Ambulocetus, Basilosaurus, Livyatan, the blue whale and the orca, one `cat` the cave lion with the sabre-tooths, one `seal` the walrus (no tusks) — own shapes if the owner asks.
- **16g as built** (the bot and the balance; › 13, › 11, 8.3; [docs/balance.md](../docs/balance.md) › "The bot: chapter 6" and "Session 16g"; the targets of each profile were written into balance.md before the runs). (1) **The bot** (`tools/bot.js --ch 6`, the blocks marked "chapter 6"; chapters 1–5 play as before): six kingdoms, the Mammals too; the capital's 8 🧊 creatures first (chapter 5's 🌑 rule with `severeCold`: the Nest of the first tier with a 🧊 form is built first and its variant opened before any other; the table's column "🧊 at home"); settlers that stand the site now and at the end, and a Shelf site before pulse 2 only with creatures of both stages (it dries); Sugar for a week of warm blood's nights kept above the settlers' price, and the Plant Meadow first for the Mammals; fat when in reach (warm creatures in the army) and glycerol for every kingdom; **Together**: a Mammal battle is fought by the bot itself — Alarm Call in round 1, Pack Hunt on the strongest enemy in reach, Huddle on the stack with the most enemies beside it, each only with Sugar to spare above a week's food (the auto battle never uses instincts); the land bridge: no walk to the Prairie before pulse 2 (the sites behind the Bering Sea are not reachable before it, so the plan never picks them); a site lost to the hunters is settled again next, with 8 settlers more; the 16d traits count, as `battleEstimate` plays real battles. `TUTORIAL_CH6` is not followed (optional). (2) **Three new profiles** (with chapter 5's `bigGarrison` and `lateDark`, here "late 🧊": the capital's 🧊 garrison only in the last 7 days): `noCoat` (never develops: no Nest variant, no egg), `hungry` (no Meadow, no fat, no Sugar kept for the nights), `swedenHome` (settles only Scandinavia — the Amber Forest, blind to its ice sheet, first — and the sites north of the Lake Forest). Profiles play Medium only (the run time of six kingdoms; `--alldiffs` plays them on every difficulty). (3) **The data** (`data/maps/ch6.js`; the days, the prices, the hunters, the warm food and the creatures' numbers not changed): the middle sites' guards about × 2 of 8.3's draft on Medium — the Savanna (hipparion 20, gastornis 10), the Coastal Sea and the near Polar site (walrus 5, ringed seal 9), the near Shelf (herring 24), the Steppe (musk ox 6), the Rainforest (megatherium 4; Darwinius 15 and megatherium 2) — with `nFor` per kingdom (the Sea Dwellers 2 walruses at the Coastal and Polar sites, the Arthropods 4, the Microworld 5; Flora 15 / 8 hipparions / gastornises and 12 herring; the Mammals 16 hipparions, 4 musk oxen, 2 megatheria) and `nEasy` = the draft (the newcomer's goal line is Easy's); the Whale Pump, the Sea Dwellers' only nitrogen, has `alt` 2 walruses (1 on Easy) for them (its orca and walruses are their kin); **musk oxen come onto the near Shelf site with pulse 2** (`gB1L`, `from: 2`, 3 on Medium, the Arthropods 2, Easy 2), so the site the herring leave when the sea falls is not free — but not for Flora (`notFor`, new in sim/state.js `newGame`, as the hunters' `notFor`): this Shelf is Flora's third biome, and its settlers there could not beat even one musk ox (Flora's good Medium 17 % with them, about 67 % without them in 6 seeds). (4) **`mistakes-check --ch 6`** (`MISTAKES_CH6`): noIceHome (no 🧊 creatures kept in the capital; the threat card is opened on days 15 and 35), noSugar (the hungry profile), antarctica (a settlement in Antarctica two days before pulse 1), prairieEarly (the land Leader walks to the Prairie in days 4–18). (5) **Shots**: `SHOTS_PART=g16` (real taps in a Mammals Medium game: a guard's fight with Together and Huddle, the Great Cooling's warning and its threat map, the result with its reasons), overlap-shots `g16-*`. (6) **Where it landed** (24 seeds; Arthropods / Sea Dwellers / Microworld / Flora / Reptiles / Mammals): good Easy 100 % for all; good Medium 75 / 79 / 88 / 63 / 83 / 83 %; good Hard 33 / 67 / 25 / 54 / 67 / 71 %; decent Medium 13 / 8 / 8 / 0 / 100 / 83 %; bigGarrison Medium 33 / 0 / 88 / 46 / 8 %, lateDark Medium 46 / 58 / 88 / 71 / 79 %, noCoat Medium 0 % for the five old kingdoms and 42 % for the Mammals, the hungry Mammals 88 %, swedenHome 83 / 83 / 88 / 17 / 42 / 25 %; lazy and passive 0 %, but the lazy Mammals 50 % (a NOTE: every Mammal stands 🧊, so a lazy Mammal player is a decent one). Left (balance.md › Session 16g): Hard for the Arthropods and the Microworld (the × 1.3 of the doubled guards is a cliff), Flora's Medium under 75 %, decent above good for the Reptiles; the Mammals' 🧊 profiles and hunger cost little (every Mammal stands 🧊; the warm food is small) — questions for the owner; fat is never assembled (its blueprint far east behind 5 cave bears).

## 15. The finale, open questions and sources

### 15.1 The finale "Life on the whole Earth" (one session, 16i)

One window after chapter 6 is passed with ★ (and from the Earth screen later):

1. **The thaw** on chapter 6's map (about 10 s): the ice sheet melts from Skåne to the mountains, the sea rises over Doggerland, Höga Kusten rises, the giants fade, reindeer walk north and the first people follow (a small reindeer-hunter camp, a picture, not a creature). Line: "The ice melted. The giants died out: scientists argue why. People came to Sweden."
2. **The Earth screen's globe** fills with the six kingdoms' colours, one after another.
3. **The path of life** as six pictures in a row: one cell → the coasts → the forests → the deserts → the continents → the poles, each with the child's stars and kingdom for that chapter.
4. **The last atlas card**, "Life on the whole Earth": "From one cell to the whole planet. All life you met is one family, and you are part of it."
5. Buttons: the Atlas, replay a chapter, the Earth screen (free play stays as [world.md](world.md) plans it).

Everything reuses what exists (the pulse show, the chain's pictures, the Earth screen, the atlas, the stars). The only new code is the window that plays them in order.

### 15.2 Open questions

1. The name on the screen: "Mammals" (recommended) or "Warm-blooded" (decision 1).
2. The colour #ef5350 beside the Arthropods' orange on a phone; deep red #d32f2f if they look alike.
3. Is the nightly food a rule the child understands in one game? 16c's first playtest decides; the fallback is a higher Sugar price only (decision 3's other way).
4. The end at the Last Glacial Maximum, with the giants' death only told (decision 7), or a fourth step "The Thaw"?
5. The bed: Messel (recommended) or La Brea (decision 12).
6. All "to check" marks of 3.1, 3.9 and 12.2 must be checked in 16f. **Done in 16f** (› 14 "16f as built" (1)).
7. `landAreas` replaces `splitAt` or sits beside it: **it sits beside it** (16a: chapter 5 keeps `splitAt` for its drift rafts; › 14 "16a as built").

### 15.3 Sources

PETM: McInerney and Wing 2011 (Annual Review of Earth and Planetary Sciences); Zachos et al. 2005; Gingerich 2006; Secord et al. 2012 (Sifrhippus); Gutjahr et al. 2017; Zeebe et al. 2016. Eocene warmth: Inglis et al. 2020 (Climate of the Past); Eberle and Greenwood 2012; Sluijs et al. 2009. Arctic Azolla: Brinkhuis et al. 2006 (Nature). Recovery after the asteroid: Lyson et al. 2019 (Science). Titanoboa: Head et al. 2009 (Nature). Whales: Thewissen et al. 1994, 2001, 2009; Gingerich et al. 2001; Lambert et al. 2010 (Livyatan); Bianucci et al. 2023 (Perucetus); Roman and McCarthy 2010 (the whale pump). Puijila: Rybczynski et al. 2009. Messel: UNESCO 1995; Franzen et al. 2015; Colleary et al. 2015; McNamara et al. 2011. Penguins: Acosta Hospitaleche 2014. Antarctic ice: DeConto and Pollard 2003 (Nature). CO₂ over the Cenozoic: Foster et al. 2017; Rae et al. 2021. Weathering: Raymo and Ruddiman 1992. Grasslands: Strömberg 2006, 2011; C4 grasses: Cerling et al. 1997 (Nature); horses: MacFadden 2005 (Science); Damuth and Janis 2011. Panama: O'Dea et al. 2016. Ice-age cycles: Hays, Imbrie and Shackleton 1976 (Science); Lisiecki and Raymo 2005. Ice cores: Petit et al. 1999 (Vostok); Lüthi et al. 2008 (EPICA). LGM: Clark et al. 2009 (Science); Tierney et al. 2020 (Nature, about −6 °C); Lambeck et al. 2014 (sea level). Antifreeze: Chen, DeVries and Cheng 1997. Snow algae and albedo: Lutz et al. 2016. The megafauna debate: Martin 1967; Barnosky et al. 2004; Stuart et al. 2004; Lorenzen et al. 2011; Sandom et al. 2014; Lord et al. 2020; Wang et al. 2021. Wrangel Island mammoths: Vartanyan et al. 1993. Humans: Leakey and Hay 1979 (Laetoli); Hublin et al. 2017; Higham et al. 2014; Green et al. 2010; the Nobel Prize 2022 (Pääbo). Sweden: Kashuba et al. 2019 (Huseby Klev); De Geer 1912 (the Swedish Time Scale); UNESCO 2000 (Höga Kusten); Kullman (Old Tjikko); Arrhenius 1896; Linnaeus 1758 (*Systema Naturae*, 10th edition).
