# 8. What the game teaches: curriculum, atlas, mentors, tutorial

> Part of [SPEC.md](../SPEC.md). A Russian copy: [learning_RU.md](learning_RU.md) (not kept in sync).

## Who it is for

A pupil in **grades 4–7 of the Swedish school** (10–13 years old). At first the game is made for grade 4; as the child grows, it opens more science through the **Advanced** science mode. The reference is the core content of the Swedish curriculum **Lgr22** in chemistry and biology (*centralt innehåll*, kemi and biologi).

## What from the curriculum, and where in the game

### Grades 4–6 (Lgr22, åk 4–6)

| Curriculum | Where in the game |
|---|---|
| **Kemi:** the structure of matter in simple particle models (*enkla partikelmodeller*) | atoms are balls, molecules are ball models, assembly from blueprints ([molecules.md](molecules.md)) |
| **Kemi:** acidic and basic substances (*surt eller basiskt*) | the pH of creatures in battle, the colours of the red cabbage indicator ([battle.md](battle.md)) |
| **Kemi:** the properties of air and what it is made of | the planet O₂ scale, the card "What air is made of", nitrogen in air ([life.md](life.md)) |
| **Kemi:** the properties of water and its cycle | H and O from water; on land (chapter 2) water becomes a resource; the water cycle in chapter 2 |
| **Kemi:** photosynthesis and combustion as chemical reactions in nature | the Algae Garden; respiration as the "burning" of sugar in cells — the energy of instincts |
| **Kemi:** fossil and renewable fuels, climate | chapter 3: coal is the forests of the Carboniferous; chapter 3: volcanic CO₂ and warming |
| **Kemi:** what food is made of, nutrients | Sugar (a carbohydrate) and Protein — two of the three molecules of the economy |
| **Bio:** what life is and how the theory of evolution explains its development | the whole campaign: six eras, the kingdoms' lines, a creature's era |
| **Bio:** biological diversity, adaptations of organisms to their environment | biome conditions and adaptations, the catastrophe ([evolution.md](evolution.md)) |
| **Bio:** food chains and the cycle of matter; how environmental factors act | food chain links in battle, Marine Snow, biome conditions |
| **Bio:** photosynthesis and cellular respiration (*fotosyntes och cellandning*) | the pair "Algae Garden — Leader's instincts" |
| **Bio:** how to identify and group organisms, the names of species | the atlas by group (kingdom → group → species), real species names |

### Grades 7–9 (Lgr22, åk 7–9) — the Advanced mode and later chapters

| Curriculum | Where in the game |
|---|---|
| **Kemi:** the structure of matter, its cycle and indestructibility (*oförstörbarhet*); elements, molecules, reactions, atoms | atom counts in equations, recipe proportions, assembly by valence, Marine Snow |
| **Kemi:** measuring pH | pH in battle, the acid water of chapter 3 |
| **Kemi:** the properties of the carbon atom and its cycle | C in every molecule, photosynthesis and respiration, Marine Snow |
| **Kemi:** carbohydrates, proteins, fats | Sugar and Protein; fat in chapter 6 (warm fur and storage) |
| **Bio:** the origin and development of life, the mechanisms of evolution, heredity, heredity and environment | DNA, variants, populations, the mutation of the week and selection |
| **Bio:** populations and available resources | a shortage of N and P limits growth |
| **Bio:** viruses and bacteria; cells | Microworld, the bacteriophage |

Source: the Skolverket proposal for kursplaner kemi and biologi (2019-12-13), which became Lgr22. Check it against the current text on skolverket.se before translating: in November 2026 the new Lgr28 curricula are out for consultation.

## Science mode

In the settings (`kingdomsOfLife.settings.v1`), can be changed at any time:

| | Basic (default, grades 4–5) | Advanced (grades 6–7) |
|---|---|---|
| Reactions | picture and words: "light + carbon dioxide + water → sugar + oxygen" | equation and atom count on the left and the right |
| Molecule assembly | the places are coloured in the atoms' colours | grey places with the number of bonds |
| Process recipes | "sugar from carbon" | "6 C → 1 C₆H₁₂O₆" |
| Atlas | a short fact | a short fact and a "More" paragraph |

## How to write texts for a 10-year-old

- A mentor hint is at most two short sentences. An atlas fact is at most 25 words in the Basic mode.
- One new word at a time, with a picture at once: "Photosynthesis — this is how algae make sugar from light".
- Round numbers with a unit ([docs/game-ui.md](../../docs/game-ui.md), rule 8).
- Science words match the school words in each language. For Swedish: *fotosyntes, cellandning, näringskedja, anpassning, partikelmodell, surt, basiskt*.

## Atlas of Life

- **Sections:** Creatures (by group: kingdom → group → species), Molecules, Atoms, Biomes, Catastrophes, Laws (the seven laws of the game, [../SPEC.md](../SPEC.md)) and Concepts (acids and bases, food chain, photosynthesis, cellular respiration, mutations and selection, virus, the cycle of matter).
- **Card:** a picture (a ball model for a molecule), the name, a short fact, a time line ("lived 470–445 million years ago"), relatives, "in the game" (what it does).
- **Opens** at the first meeting: a battle, hiring, an assembly, a source, a catastrophe. A concept or a law opens the moment it first works in the game. A new card briefly pops up at the bottom (one window at a time, [docs/game-ui.md](../../docs/game-ui.md)) and waits in the atlas marked "new".
- **The button's dot (session 15d, owner's note 6: "the Atlas button glows all the time")** means new cards the Atlas has not shown yet. Opening the Atlas shows every new card on top (also one of another chapter, like chapter 2's River met in chapter 3, which was never listed before and kept the dot lit for ever) and the dot goes out; each new card keeps its own dot until it is read. The first time the Atlas says what the dot means.
- **Counter** — on the Earth screen and in the chapter: "Chapter atlas: 23 / 40".
- **Experiments at home** — on some cards, marked "with an adult": chalk and vinegar (acid dissolves limestone — the chalk fizzes), a red cabbage indicator, blowing through a straw into the cabbage indicator (breath has CO₂, which makes water acidic — the indicator turns red: this links respiration and pH), yeast with sugar inflates a balloon on a bottle (fermentation gives CO₂ too).
- The facts are kept in `data/atlas.js`. Each has an English comment with its source, so it can be checked.
- *Prototype (session 5b):* the Laws and the Concepts are one section, "Laws of life" (the concept cards; the seven laws of the game get their own cards later). The cards of creatures, molecules, atoms and biomes are made from their data (their facts); concepts, the catastrophe and the fossils are written by hand. A card has a fact (Basic), a "More" paragraph (Advanced), what it does in the game and, on some, "Try it at home with an adult". The atlas opens with key A, from the menu, the result and the Earth screen.
- *Session 10d (the fossil map, [adventure.md](adventure.md)):* three fossil cards more — How fossils are found (the first piece of the fossil map: rocks of the right age, geological maps; Advanced: sedimentary layers, the deeper the older), An Orthoceras fossil (the fifth fossil: the red limestone of Öland in Swedish floors and window sills), A fossil bed (dug: the Burgess Shale, Walcott 1909, the Orsten; at home: a plaster fossil from a print in modelling clay); the mentor's hint `firstFossil` at the first piece.
- *Session 10f (foraminifera and radiolarians):* two creature cards with an Advanced paragraph and an experiment — Foraminifer (a shell of many rooms of CaCO₃, chalk cliffs of tiny shells; the first ones glued sand grains, the game simplified; at home: chalk and a sea shell fizz the same in vinegar) and Radiolarian (a glass skeleton of SiO₂ with long spines in the plankton; its "shots" are really sticky threads; chert on the deep floor; at home: a sea shell fizzes in vinegar, a glass marble does not) — and two concept cards: Rocks made of tiny shells (opens with either creature: chalk and limestone of tiny CaCO₃ shells, chert of radiolarians, deep water dissolves chalk; in the game the limestone body × 1.5 and the Limestone Rock's CaCO₃; at home: chalk in vinegar gives CO₂, a magnifying glass shows no shells) and Plankton (the swarm taken: drifting life, half the planet's oxygen, the bottom of the sea's food chain). A card's `see` list shows the related open cards as buttons ("See also"): Acids and bases ↔ Rocks made of tiny shells ↔ both creatures, Plankton, Food chains. Curriculum: kemi 4–6 *surt eller basiskt* and the particle model (CaCO₃, SiO₂), bio 4–6 *näringskedjor* and grouping organisms (single cells with shells).
- *Session 6b (the Microworld):* five concept cards more — Cells (with the first Microworld creature), Microorganisms (the first Division in battle; at home: yeast, sugar and warm water blow up a balloon), What a virus is (the first battle with a bacteriophage), Decomposers (a won battle where bacteria broke the Marine Snow down), Chemosynthesis (the sulfur bacterium or the Vent Bacteria). Their picture is their creature. The facts were checked: cyanobacteria made the planet's first oxygen, stromatolites are the oldest traces of life (about 3.5 billion years), a virus is not alive on its own, a bacterium can divide every 20 minutes, the human body has about 30 trillion cells.

## Mentors

At the start of a new game one of four mentors is chosen at random; it can be changed in the settings. *Prototype (session 5b): the menu has the four and "A new one each game"; a chosen mentor takes over at once and is kept in kingdomsOfLife.settings.v1.* The hints are the same for all of them (the same keys in `data/hints.js`). The portrait, the greeting and short lines about their own science differ.

| EN (primary) | RU | Science | Likes to talk about |
|---|---|---|---|
| Dr. Ada Ammon | доктор Ада Аммон | palaeontologist | fossils, eras, extinct creatures |
| Professor Otto Oxy | профессор Отто Окси | chemist | atoms, molecules, acids and bases |
| Dr. Mira Micro | доктор Мира Микро | microbiologist | cells, bacteria, viruses |
| Dr. Leo Lava | доктор Лео Лава | geologist | volcanoes, climate, catastrophes |

## Quest and question of the week

*Session 9d (HMM3's Seer's Hut).* From week 2, at the start of each week (the week's pop-up), the mentor gives one quest the player can do this week, with a small reward (`data/quests.js` `QUEST_KINDS`, `sim/quests.js`):

| Quest | Offered when | Reward |
|---|---|---|
| Capture the {source} | a free source with no guard, a path of at most 4 days | 60 experience |
| Gather {n} Marine Snow (n ≤ 2) | Marine Snow within 4 days | 6 Sugar |
| Beat the guard of the {source} | the battle estimate wins every run, within 4 days | 80 experience |
| Hire {n} creatures in the Nests (3–10) | 70 % of what the best Nest that can hire now (a free slot, enough O₂) and the stock allow | 6 Sugar |
| Assemble a molecule from a blueprint | a known blueprint can be assembled now | 2 DNA (8 Sugar before DNA matters) |
| Open a variant in a Nest's Evolution | a variant can be opened now | 2 DNA (8 Sugar) |
| Start a settlement | a free site in a biome that stays, within 4 days, Sugar for it, at least 8 settlers that can live there besides one creature the Leader keeps (and twice the guard's likely losses on top) | 8 Sugar |
| Build or upgrade a building in the capital | something can be built now | 5 Sugar |

Places are counted in days of moves from the nearest Leader and must be reached before the catastrophe. The kinds are tried in an order turned by the week (the last week's kind goes last); the first one possible now is taken. A quest not done is gone at the next week, with no penalty; a guard that swims away or joins the army counts as beaten; no quest is offered when the catastrophe is a day away, and a place must be reached before it. It shows as a HUD chip (its icon and count, ✓ when done; a tap opens the mentor's card with a Go button to the place), a line in the week's pop-up and in the catastrophe's card, and a toast when done. `tools/quests-check.js` plays the decent bot and, at every quest offered, a doer finishes just that quest within its week.

**The question of the week:** a 3-choice question about an Atlas card the player has opened (`QUIZ`: 23 questions on chemistry, biology, evolution and Earth history; the right answer in the card's words, two wrong ones a child who read the card can tell apart). In the mentor's card (the chip's dot while it waits). Right: +1 DNA (+4 Sugar before DNA matters) and the card's fact; wrong: the right answer, the fact and a button to the card; nothing is lost. Later closes it (the default button: Space / Enter never answers). A question answered right is not asked again. The picks and the answers' order come from hashes of the seed, never from the game's randomness.

*Session 15d (owner's note 12: "the quest keeps its yellow ring after I did it, tapped it and read it"):* the quest chip's dot means something new to read — this week's quest or question not seen yet (the week's window shows them), or the quest done and its card not opened since. Opening the quest card puts it out (its question has a button there). Before, the dot was drawn while the question waited, whatever was read.

## Chapter 2 "Onto Land" (session 11f)

The cards, the goal line, the hints, the quests and the questions of chapter 2 ([chapter2.md](chapter2.md) › 12, "11f as built"); every text in English, Russian and Swedish.

- **Atlas:** 27 hand-written cards with `chapter: 2` (they count only in chapter 2's atlas counter): two worlds (water and air), why land is hard, lungs came first, fins to toes, who walked first (the Zachelmie tracks), Ichthyostega and the Swedish expeditions to Greenland, Gotland's reef, the first plants, the first forest, roots make soil, partners (lichen), the giant (Prototaxites), breathing holes, the first insects, the age of fishes, jaws, ammonoids, **the water cycle**, humus, nitrogen from the air, fire needs oxygen, the ozone shield, **twins: green and red** (chlorophyll beside haem: the same ring, Mg or Fe in the middle; the picture draws both), wood, CO₂ and the climate, the Baltic Sea today (the dead zones: the same story as the Devonian); the catastrophe's cards (11e: the algae bloom, the Late Devonian extinction) and the fossils (11e: the Rhynie hot spring; 11f: a sea scorpion, Cooksonia, Tiktaalik and how it was found, Archaeopteris, a goniatite). Each has a More paragraph (Advanced), a game line, See also, and "with an adult" where a home try fits (a bag round a leafy branch, spinach juice, a jar with soil, a candle under a glass, …). They open by play, not by a list ([chapter2.md](chapter2.md) › "11f as built" (1)).
- **The goal line of chapter 2** (`TUTORIAL_CH2`): the Leader Incubator → the second Leader → the Gene Vault → the River Silt → the Upwelling → the first air-breathers → the cellulose blueprint → the land settlers → **the first colony on land** → its Water → the Plant Meadow → Roots → 8 air-breathers in the capital → the biomes count. On Easy it leads each kingdom to its first land colony (newbie-check item 9).
- **Stage hints:** day 1 (two worlds, two armies), day 3 (the capital keeps air-breathers), the first realm refusal, the first mixed army, the first ford, the first land colony (its Water), the first amphibious stack, a week before the first pulse (and a colony it will kill), after the first pulse. The start card of chapter 2 names what held on in chapter 1 ("Your Trilobite held on in the Ancient Reef. Their far descendants are here.").
- **Mentors:** each has a greeting and a catastrophe line of chapter 2 (Ada: Tiktaalik and fossils; Otto: oxygen and ozone; Mira: soil and lichen; Leo: CO₂ and the climate).
- **Quests added:** Cross the river at a ford (60 exp), Found a colony on land (8 Sugar), Put {n} air-breathers into the capital's garrison (6 Sugar), Gather {n} Humus (6 Sugar). **Questions:** 18 more (41 in all), one per card above, in the card's words.

## Chapter 3 "Forests and Giants" (session 12f)

The cards, the goal line, the hints, the quests and the questions of chapter 3 ([chapter3.md](chapter3.md) › 12, "12f as built"); every text in English, Russian and Swedish (the school's plant groups in Swedish: *mossor, fräkenväxter, lummerväxter, ormbunkar, fröväxter*).

- **Atlas:** 38 hand-written cards with `chapter: 3`: the air of the giants, why insects were giants (scientists argue), the first flyers, griffinfly not dragonfly, Arthropleura, scale trees, horsetails then and now, the seed (a baby with a packed lunch), spores need water, the egg with a shell, **a seed and an egg** (Medullosa beside Hylonomus), what eggs were like, not a dinosaur, synapsids, coal is buried forest, wood that nothing could rot (scientists argue), peat in Sweden, coal today, steel without coal (HYBRIT at Luleå), too much oxygen burns, charcoal in the rocks, Pangaea, Glossopteris and Wegener, the ice at the South Pole, a sour sea, lime for Swedish lakes, **starch and cellulose** (side by side), plants never walk (Flora), five plant groups, survivors, the last trilobites; the catastrophe's cards (the forest breaks apart, the Great Dying) and six fossils (Meganeura, Arthropleura, scale tree bark, the Tully monster, Glossopteris, the Joggins stumps). "With an adult": rub a horsetail, a pine cone and a fern, an egg in vinegar, squeeze peat moss, red cabbage water in fizzy water, iodine on a potato and on paper.
- **The goal line of chapter 3** (`TUTORIAL_CH3`): the Peat → the coal blueprint → the Gene Vault → the Upwelling → the creatures of dry land → **8 of them in the capital's garrison** → the Leader Incubator → the second Leader → a second home in a biome that stays → the Town Hall there → Acid Resistance for the Cold Sea → the biomes count. On Easy it leads each of the four kingdoms to 8 dry-land creatures at home before pulse 1 (newbie-check item 10).
- **Stage hints:** day 1 (the air and the dry home), the first Peat Bog (bury or use the carbon), the first fire week, the first flyer, Flora's first fight (rooted plants wait), the first forest tile, the Town Hall; the pulse warnings are 12e's.
- **Mentors:** each has a greeting and a catastrophe line of chapter 3 (Ada: Hylonomus, Joggins and fossils; Otto: oxygen, fire and giant insects; Mira: fungi, peat and the microbes that survived; Leo: volcanoes, CO₂ and the sour sea).
- **Quests added** (chapter 3 only): Put {n} creatures of dry land into the capital's garrison (8 Sugar), Bury {n} C in a Peat Bog (60 exp), Fly an army over the river (60 exp), Grow {n} forest tiles round your colonies (Flora, 6 Sugar). **Questions:** 24 more, one per card, in the card's words.

## Chapter 4 "Dawn of the Reptiles" (session 13f)

The cards, the goal line, the hints, the quests and the questions of chapter 4 ([chapter4.md](chapter4.md) › 12, "13f as built"); every text in English, Russian and Swedish. The facts marked "to check" were checked first; one that was not confirmed was left out (the Svalbard ichthyosaur named after Nordenskiöld), two were made softer (Gigatitan "maybe with sounds", the tuatara "colder than almost any other reptile").

- **Atlas:** 47 hand-written cards with `chapter: 4`: Pangaea's red desert, the megamonsoon (a week is a season), at the waterhole, why "Trias", the coal gap, thin air (scientists argue), our family lost the Triassic, why reptiles win the desert, three ways to get rid of nitrogen, basking, the tail left behind, did dinosaurs roar (scientists argue), crocodiles ruled the Triassic, the first dinosaurs, the first pterosaurs, Tanystropheus' neck, back to the sea, the ichthyosaurs of Svalbard (Uppsala), the biggest in the sea, the last giant amphibians (Gerrothorax in Skåne), eggs that wait for rain, a beetle in old dung (Uppsala), crayfish, the desert crust, chalk made by algae (Møns Klint), fungi bring water, wax, dry then alive again (tardigrades), **three sugars from two glucoses** (starch, cellulose and trehalose side by side), salt stays (NaCl, one Na⁺ for each Cl⁻), salt glands, sun on the skin (vitamin D drops), the Petrified Forest, plants of Skåne (Bjuv, Höganäs), the Dolomites, dinosaurs in the cold north, sour lakes (*kalkning*); the catastrophe's cards (the Long Rain, the Earth cracks open) and five fossils (Lystrosaurus in Antarctica, a petrified log, the Morganucodon tooth, Chaohusaurus born head first, the footprints of Höganäs) with the bed of Ghost Ranch. "With an adult": lizards on a sunny stone, a Triops kit, chalk in vinegar, a cabbage leaf and paper, dry yeast in sugar water, salt water in a saucer.
- **The goal line of chapter 4** (`TUTORIAL_CH4`): the calendar (wet and dry weeks) → the Horsetail Reeds → the Gene Vault → the Lake Mud → settlers for a biome that stays → a drink at a waterhole → the colony → its Town Hall (the home in the rift will not last) → the second Leader → the lake's acid → the biomes count. On Easy it leads each of the five kingdoms to a town in a biome that stays before the Long Rain (newbie-check item 11).
- **Stage hints:** day 1 (one dry continent, with the calendar), the first dry week, the first waterhole, the Reptiles' first fight (Bask), the Town Hall; the rift and the pulse warnings are 13e's.
- **Mentors:** each has a greeting and a catastrophe line of chapter 4 (Ada: Lystrosaurus and the dinosaurs; Otto: thin air, the sun, vitamin D, the volcanoes' gases; Mira: the desert crust, tardigrades, coccolithophores, root fungi; Leo: the crack, the lava, the Atlantic and acid rain on Swedish lakes).
- **Quests added** (chapter 4 only): Drink at a waterhole with {n} Leaders (60 exp), Raise a town far from the rift (10 Sugar), Build the Cycad Garden (8 Sugar). **Questions:** 24 more, one per card, in the card's words.

## Chapter 5 "Age of Dinosaurs" (session 14f)

The cards, the goal line, the hints, the quests and the questions of chapter 5 ([chapter5.md](chapter5.md) › 12, "14f as built"); every text in English, Russian and Swedish (the Swedish school words *fotosyntes*, *näringskedja*, *nedbrytare*, *pollinering*). The chapter's lesson has two rules: plants need light (Light and photosynthesis), and in the dark only eaters of the dead, seeds, eggs and the small in burrows live (the food chain falls from the bottom). The facts of chapter 5 › 3.9 marked "to check" were checked first; the cards say less where a fact was softer (the Swedish theropod "a leg bone", Limhamn "the first few million years", collagen "maybe, still debated"), and the Swedish name of the Korsaröd fern became *Korsarödssafsa*.

- **Atlas:** 50 hand-written cards with `chapter: 5`: plants need light, the food chain falls from the bottom, the energy tenth, the asteroid, iridium (Stevns Klint), the Deccan Traps, the dark winter, who lived, the fern spike (Vivi Vajda), mammals of the night, small and hidden, the sea rose (the High Sea), the young Atlantic, rafts across the sea, why "Jurassic", Creta means chalk, sauropods, the digging dinosaur, feathers first, birds are dinosaurs, dinosaur colours (melanin), dark sea lizards (Lund), Skåne's chalk sea (Ivö), Sweden's dinosaurs, the fern's chromosomes (Korsaröd), Mary Anning, a head on the wrong end, the nautilus, elf candles (*vätteljus*), clam reefs, the first flowers (Åsen), pollinators, the fake butterfly, the sugar in your bowl (sucrose), living fossils (Wollemi pine), colonies, mareld, glass houses (diatoms), fungi eat the dead, good mothers (Maiasaura), the polar night, the king, old protein (collagen), Siljan; five fossils (the Korsaröd fern, a feather, Mary Anning's plesiosaur, a dinosaur egg, spring in Tanis — Uppsala) with the Jehol bed. "With an adult": a plant in a dark cupboard, sugar crystals under a magnifier, wet bread in a closed jar, mareld on the west coast in August, a torch through flour.
- **The goal line of chapter 5** (`TUTORIAL_CH5`): the Light chip → the Delta Mud → the chlorophyll blueprint → the Gene Vault → the creature card's 🌑 (who lives in the dark?) → settlers that live in the dark for a biome of the home side → the colony → the Incubator and the second Leader → 8 creatures that live in the dark in the capital's garrison → the biomes count. On Easy it leads each of the five kingdoms to such a capital and one more biome that stays before the impact (newbie-check item 12).
- **Stage hints:** day 1 (opens the Light card), the first starving (the food chain falls from the bottom), the capital with fewer than 8 🌑 from week 5; the dark, the bridge and the impact warnings are 14e's.
- **Mentors:** each has a greeting and a catastrophe line of chapter 5 (Ada: the dinosaurs, feathers, Skåne's sea; Otto: light, sugar and the food chain; Mira: chalk, mareld, the fungi; Leo: the drift, the asteroid, the Deccan Traps, Siljan).
- **Quests added** (chapter 5 only): Put {n} creatures that live in the dark into the capital's garrison (8 Sugar), Cross to Gondwana before the sea rises (80 exp), Find the fossil with feathers (60 exp); "Drift on a raft" waits for the raft (14d). **Questions:** 26 more, one per card, in the card's words.
- **Every chapter:** a loss with no biome at all says "Life held on in no biome: {k} were needed.", not "Almost!".

## Chapter 6 "Age of Mammals" (session 16f)

The cards, the goal line, the hints, the quests and the questions of chapter 6 ([chapter6.md](chapter6.md) › 12, "16f as built"); every text in English, Russian and Swedish (the Swedish school words *däggdjur*, *istid*, *inlandsis*, *koldioxid*). The chapter's lesson has two rules: a warm body burns sugar all the time (warm blood costs food, fur and fat keep the heat in), and less carbon dioxide in the air means a colder Earth, until white ice makes it colder still (the ice age). The facts of chapter 6 › 3.1, 3.9 and 12.2 marked "to check" were checked first; the cards say less where a fact was softer (the ice "up to about 3 km", the Pilgrimstad mammoth "more than 30 000 years, its exact age not sure", a mammal "5 to 10 times" a lizard's food, Paraceratherium "one of the biggest").

- **Atlas:** 50 hand-written cards with `chapter: 6`: Mammals (Linnaeus, milk), warm blood costs food, Together, the great heat, Titanoboa, Azolla, teeth for grass, grass grows from the bottom, whales are mammals, the biggest animal, the ringed seal (a guest from the ice age), antifreeze, salt water freezes colder, life under the snow, a warm hive, red snow, shells are a thermometer, less CO₂ colder Earth, white ice keeps it cold, the ice comes and goes, ice cores, CO₂ today (Bert Bolin and the IPCC), Doggerland and Beringia, the ice over Sweden, varves (De Geer), the land rises (Höga Kusten), eskers and big stones, did people kill the giants? (the debate), our family, Neanderthals in you (Svante Pääbo), painted caves, the oldest chewing gum (Huseby Klev), people followed the reindeer, musk oxen in Härjedalen, the widest antlers, the Panama bridge, Old Tjikko, the sabre-toothed cat, why cats must eat meat (taurine), fat stores more, sugars of a sugar (lactose); the Great Cooling, the sea fell, the Last Glacial Maximum; five fossils (a gecko in amber, Lyuba, a whale with legs, the Laetoli footprints, the Pilgrimstad mammoth) with the Messel bed. People come only as a fossil and cards (decision 10). "With an adult": cut grass and look after a week, salty water in the freezer, black and white paper in the sun, a drop of oil on paper.
- **The goal line of chapter 6** (`TUTORIAL_CH6`): the Temperature chip → the Lake Mud → (the Sea Dwellers: the Whale Pump) → the Gene Vault → the creature card's 🧊 (who stands the hard frost?) → settlers for a biome that lives through the ice age → the colony → the Incubator and the second Leader → 8 creatures that stand 🧊 in the capital's garrison → the biomes count. On Easy it leads each of the six kingdoms to such a capital and one more biome before the end (newbie-check item 13).
- **Stage hints:** day 1 (opens the Temperature card), the first hungry night of warm blood (how much Sugar, and the way to more), Together's line on the Mammals' first fight card; the ice, cooling, sea and capital warnings are 16e's.
- **Mentors:** each has a greeting and a catastrophe line of chapter 6 (Ada: Messel, Lyuba; Otto: warm blood burns sugar, Arrhenius; Mira: red snow, permafrost bacteria, salty krill; Leo: palms near the Arctic, white ice, the land that rises).
- **Quests added** (chapter 6 only): Put {n} creatures that stand 🧊 into the capital's garrison (8 Sugar), Feed your warm creatures {n} nights in a row (5 nights; 1 DNA), Walk to America over the land bridge (80 exp), Dig at the Messel fossil bed (80 exp). **Questions:** 27 more, one per card, in the card's words.

## Tutorial in chapter 1

Stage hints come in every new game and count as seen only after they were on screen long enough ([docs/game-ui.md](../../docs/game-ui.md), rule 14). All hints can be switched off.

| When | What the player does | What they learn |
|---|---|---|
| Day 1 | listens to the mentor: the picture "atoms → molecules → creatures"; assembles the first molecule, glucose; builds the Algae Garden | atoms, molecule, photosynthesis |
| Days 1–2 | takes the Leader to the Limestone Rock, the first battle with jellyfish | atom source, battle, damage forecast |
| Days 2–3 | picks up the glycine blueprint, assembles it, builds the Protein Factory; captures the Deep Water Upwelling (N) | Protein is the body, nitrogen |
| Days 3–4 | hires trilobites; opens the threat map | catastrophe, biome conditions |
| Days 5–7 | wins the DNA unit blueprint, builds the Gene Vault, opens the cold-tolerant variant in Nest 1 | DNA, adaptation |
| Week 2 | founds the first settlement in the Cold Sea; the counter "Will survive: 1 of 3" | settling, "who can live where" |
| Week 2 | the food chain in battle, the mutation of the week and the hunters switch on — one explanation for each | predator and prey, mutations and selection |
| Later | hints on events: the first pH, the first food chain, the first oxygen threshold, the first hunter, the first mutation of the week, 7 days before the catastrophe | the laws of the game |

*Session 10a:* day 1's glucose opens almost ready — the ring, its carbons' hydrogens and the ring oxygen are there, the child adds the five –OH groups (5 O and 5 H) — and the first "all" button beside a ball pulses with the line "Tap a ball twice, or its “all” button: it fills every place of its kind." until it is used once: 3 taps from the mentor's button to the finished molecule, its fact shown at the end. Later big molecules open with their carbon skeleton ready ([molecules.md](molecules.md) › Session 10a).

*Prototype (session 5b):* on days 1–4 (since 9a: until the first settlement) a line under the HUD names the next step not done yet (assemble glucose, build the Algae Garden, take the Limestone Rock, pick up the glycine blueprint, assemble glycine, build the Protein Factory) and its target glows (a button) or is ringed on the map; a tap leads there. With no move points left it says "press End day". The stage hints are short bubbles with the mentor's portrait: a pop-up with one button to the place (the welcome, the capital's warning on day 3, the first shortage, the mid-chapter check, 7 days and 1 day before the catastrophe) or a line at the top of the window it belongs to (the first blueprint, battle, hunter, mutation, evolution, settlement, a lost chapter). The later stages of the table (the first DNA, the threat map) are left to these hints. *Session 9a:* the line goes on to the first settlement — the Upwelling (nitrogen), the DNA link blueprint, assembling it, the Gene Vault, the environment variant in the Evolution, hiring 8 settlers, swimming to the nearest site that stays and starting the settlement — then one line counts the biomes still to settle; it follows the state, not the day, a step once done stays done, its × skips a step; a build, evolve or hire step glows the Capital button and opens the town on that card. *Session 8b (`tools/mistakes-check.js`):* three pop-ups when a newcomer's mistake is seen, each with its button: a building's blueprint that could be assembled for 2 days ("You have the glycine blueprint and its atoms. Assemble it: it opens the Protein Factory."), the Colony Centre still at level 1 in week 3 when it can be raised ("…every building is made of carbon"), the last Sugar with no Algae Garden ("Only 6 Sugar left, and no Algae Garden yet! Build it first…").
