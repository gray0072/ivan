# 12. Chapter 3 "Forests and Giants" (Carboniferous – Permian): design

> Part of [SPEC.md](../SPEC.md). A short Russian summary for the owner: [chapter3_RU.md](chapter3_RU.md) (not kept in sync).
>
> **Status: chapter 3 is done — sessions 12a–12h are built (the data and the frame: chapter 3 opens on the Earth screen after chapter 2 and its map can be walked and built in; Flora is the fourth kingdom; the air and carbon: O₂, the Peat Bog, fire weeks, CO₂, the Seed Meadow, the six blueprints; flyers, the sail, the new silhouettes and battle fields, the Town Hall; the catastrophe in two pulses: the chapter can be won and lost; the atlas cards, the goal line, hints, quests, quiz and mentors' lines in three languages; the bot plays it for the four kingdoms and its first balance is set; a playtest with real taps of Flora and the Sea Dwellers through pulse 1, the UI sweep in three languages and the READMEs; see [14](#14-build-plan-sessions) › "12a as built" … "12h as built"); the sections below stay as the design it was built from.** It is written the way [chapter2.md](chapter2.md) was: concrete enough to build from, and with every decision the owner must make listed with a recommended answer ([Decisions for the owner](#2-decisions-for-the-owner)). All numbers are a first draft for the bot. It is built on top of what chapter 2 made: chapters by number (`CHAPTERS[n]`, `MAPS.chN`), lines per chapter (`KINGDOMS[k].lines[n]`), the two hard realms, Water a day of a land colony, the catastrophe in pulses (`cat.pulses`), `capitalCounts`, `deadPassable`, per-kingdom guard numbers (`nFor`), the reshuffle of a map (`shuffle`, `bedSlots`), the fossil map and the fossil bed. Where this file and an older spec file disagree, the difference is listed as a decision; the older files change only when the owner agrees.

## How to read this file

Top down. Section 1 is the whole chapter on one page. Section 2 is the decisions. The rest is detail in the order of chapter 2's file: science, the step from chapter 2, world, creatures, chemistry, map, mechanics, catastrophe, difficulty, learning, the bot, the build plan, open questions.

## 1. The chapter on one page

> **The air is full of oxygen, and the forest makes it. Bury the wood, and the air gets richer and the giants grow. But the swamp will dry, and at the end the sea will turn sour.**

- **Era:** Carboniferous – Permian, 359–252 million years ago, as [world.md](world.md) plans it. Huge swamp forests of scale trees and giant horsetails. The air has more oxygen than ever (about 30 % at the peak; today 21 %), and insects and millipedes grow to giant size. Dead trees fall into the swamp water, do not rot, and become coal. The first animals with a shelled egg (Hylonomus) and the first seeds free life from the water. The continents join into Pangaea; the South Pole is under ice.
- **Two blows, as it really was.** In the middle the climate dries and the coal swamps break apart (the **Carboniferous Rainforest Collapse**, about 307 million years ago): the egg-layers and the seed plants win. At the end the Siberian volcanoes bring **the Great Dying** (the end-Permian extinction, 252 million years ago): the sea gets warm, sour and short of oxygen, shells dissolve, and most life dies.
- **One new idea: away from the water.** In chapter 2 life learned to breathe air. Now it learns to live where it is dry: **the seed** (a plant baby with its food and a coat) and **the egg with a shell** (a little pond inside). Both are new forms, not adaptations, like lungs and legs were.
- **A fourth kingdom: Flora** (decision 1). Plants do not walk, so they play differently: their Leader is **the Spore Wind** (a cloud of spores and seeds that the wind carries), their stacks are slow or rooted in battle and win by bark, spores and regrowth, and forest grows round their colonies.
- **The other kingdoms:** Arthropods become the giants (Arthropleura, Pulmonoscorpius, Meganeura). Sea Dwellers become "Sea Dwellers and four-legged": sharks, nautiloids, an amphibian that evolves into **Hylonomus**, and the sail-backed **Dimetrodon**. Microworld and fungi gets the **white-rot fungus**, the wood eater of the coal story.
- **Biomes (7, and the river):** Coal Swamp (the capital), Warm Shelf Sea, Sea-lily Meadow, Deep Ocean, Cold Sea, Dry Upland, Southern Forest.
- **Chemistry:** planet O₂ starts at 21 % and is a lever: photosynthesis and **the Peat Bog** (carbon that you bury instead of using) raise it; level 4–5 creatures need 23–28 %; above 30 % **fire weeks** come. A new soft condition at the end: **⚗ Acidic water**. Few new blueprints: coal, starch, calcium carbonate, uric acid, pinene, cysteine (the first S atom).
- **Goal:** life in K biomes (2 / 3 / 3) after the end. After it life can remain in five biomes: the dried Coal Swamp, the Dry Upland, the Southern Forest, the Cold Sea and the Deep Ocean.
- **The lesson of the catastrophe:** volcanoes → CO₂ and SO₂ → a hot climate and acid rain → the sea gets warm and sour → shells dissolve, the deep water loses its oxygen → most life dies. The same chemistry (CO₂ makes water sour) is measured in the sea today.

## 2. Decisions for the owner

Each decision has a recommendation. The rest of the file is written as if the recommendation is accepted.

| # | Question | Recommended | Why | The other way |
|---|---|---|---|---|
| 1 | Flora as a playable kingdom now? And how do plants act in an HMM-like game without moving? | **Yes, the 4th kingdom, from chapter 3 on.** Its Leader is the **Spore Wind** (a cloud of spores and seeds; it moves on the map like any Leader). Its creatures are plants: in battle they are slow (Speed 1–3) or rooted (do not move) and win by Defence, spore shots, thorns of silica, regrowth and a falling trunk. Its kingdom trait: the Nests also make Sugar, and forest grows round its colonies (native terrain, as in HMM3). | Chapter 2 promised it. The Carboniferous is *the* era of plants. HMM3 has slow tree creatures that bind (Dendroids), so it fits the genre. The Leader as wind is honest: plants really travel as spores and seeds. | Keep plants as the economy only (chapter 2's way) and add Flora never or in chapter 5. |
| 2 | Fungi: their own kingdom? | **No, still part of Microworld** ("Microworld and fungi"). The white-rot fungus is its level 3. | The school groups fungi with micro-organisms as decomposers. A fifth kingdom now doubles the work of Flora. | A Fungi kingdom with the white-rot fungus, moulds and mushrooms. |
| 3 | The Reptiles (5th kingdom) now or later? | **Later, in chapter 4** as [world.md](world.md) plans. The first amniote **Hylonomus** is the Sea Dwellers' level 3 developed form, and the synapsids (Dimetrodon) are their level 4. Chapter 4's Reptiles grow out of them. | The shelled egg is the big event of the Carboniferous, so it must be in the chapter, but one new kingdom per chapter is enough. It also continues the Sea Dwellers' story: fins (chapter 1) → legs (chapter 2) → the egg (chapter 3). | A Reptiles kingdom now (+10 units, 3 instincts, about 2 sessions). |
| 4 | The catastrophe | **Two pulses:** pulse 1 the **Rainforest Collapse** (the Coal Swamp dries: it becomes 🐾 ☀) in the middle; pulse 2 **the Great Dying** (the end-Permian) at the end. | Both are real and of this era. The first teaches the egg and the seed (who can live where it is dry), the second the acid sea that [world.md](world.md), [battle.md](battle.md) and [learning.md](learning.md) already promise for chapter 3. | One catastrophe, the end-Permian only. |
| 5 | What carries over from chapter 2? | **A fresh start with a small legacy**, as chapter 2 did: the kingdom is chosen again (Flora is new); the best stars of chapter 2 give the same kind of bonus; the land molecules assembled in chapter 2 (water, cellulose, lignin) are known, so Roots, the Plant Meadow and the Grove need no new assembly. **The rules stay:** two realms, Water a day, pulses, the land rule's code (not used here). | Agreed in [world.md](world.md): Leaders and colonies belong to a chapter. A child must never redo chapter 2's assemblies. | No legacy; or carry the Leader over. |
| 6 | Acid: a new condition? | **Yes: ⚗ Acidic water**, soft like ❄ ⬇ ◌, adaptation **Acid Resistance**. It appears only at the end and only in the sea (the Cold Sea). A limestone-bodied form never gets Acid Resistance as its variant. | [world.md](world.md) planned it; it is the core chemistry of the Great Dying and of today's sea. Only at the end, so it adds one target, not a new layer all game. | Acid as a rule of battle only (no condition). |
| 7 | Coal: a mechanic or only cards? | **A light mechanic: the Peat Bog.** A colony in the Coal Swamp can bury carbon: the bog takes C from the stock each day and raises planet O₂. After pulse 1 every bog becomes a **Coal Seam** that gives C. | A real choice for a child: use the carbon now, or bury it and get the oxygen the giants need. It is exactly why the Carboniferous air had so much oxygen. | Coal only as atlas cards and a Coal Seam source. |
| 8 | High O₂ and fire | **O₂ starts at 21 %; level 4 needs 23 %, level 5 25 %, the giant insects 27–28 %. From 30 % come fire weeks** (said a week ahead, on the Danger layer): a fire burns a patch of forest for two weeks, its colony's plants make nothing that week, and it leaves Charcoal (C). Fire takes 1 % O₂. | High oxygen is the chapter's name ("Giants"). Fire is the real brake on oxygen, and the charcoal in coal is how scientists know. Fire is only above 30 %: a child who does not bury much never sees it. | No fire rule (only the card). |
| 9 | S (sulfur) as a stored atom? | **No.** S is a free ball inside the cysteine blueprint (like Mg, Fe, Ca in chapter 2) and a step of the catastrophe's picture chain (SO₂ → acid rain). | [life.md](life.md) says "S from chapter 3", but a fourth stock with sources is too much for grade 4. | S as a fourth atom with a Volcanic Vent source. |
| 10 | Third star | **The fossil bed at Joggins** (Nova Scotia), where Hylonomus was found inside hollow scale-tree stumps; or the Master of the Era, **the Great Inostrancevia**. | It is the real place of the chapter's key animal, and a UNESCO site. The same rule as chapters 1–2 (fossils → map → dig). | Mazon Creek (the Tully monster) as the bed. |
| 11 | Map size | **40 × 28, as chapter 2,** with `shuffle` groups and `bedSlots` from the first build. | Chapter 2's game length is not measured yet and is about 1.5 × chapter 1. A bigger map makes four kingdoms' balance slower. Replay comes from the shuffle, not size. | 44 × 30. |
| 12 | A second town? | **Yes, one:** a settlement can be raised to a **town** (a Colony Centre there, Nests 1–3, the Meadow, the Protein Factory). | The capital's swamp dries at pulse 1; a second home in the Upland or the south is the HMM3 answer. Chapter 2 deferred it (its decision 13). | Keep one town per chapter. |
| 13 | Towns of several kinds (HMM3 factions)? | **Not as towns.** A **dwelling of another kingdom** (it exists since session 8a) is enough: a Glossopteris Grove, a Roachoid Litter, a Fusulinid Shoal. | A neutral town of another kingdom needs its own buildings and screen. The dwelling gives the same "mixed army" feel with the comfort rule. | A neutral town of another kingdom, captured and kept. |
| 14 | Flyers (the first animals to fly) | **Yes: the trait `fly`.** In battle it moves over stacks and obstacles (like `jet`). On the map an army of only flyers crosses river tiles (it does not stop on them). | Insects were the first flyers on Earth, 100 million years before anything else. HMM3 has flying creatures and flying heroes. The map rule is one line in `walkable`. | `fly` in battle only. |
| 15 | Where is the capital? | **In the Coal Swamp at the river mouth**, rich and doomed to dry. Its own tile is a **harbour** (both realms all chapter). At pulse 1 its garrison stacks that cannot live on dry land die, but the town is not lost before the end; at the end it counts for its biome with `SETTLE_MIN` creatures that live in 🐾 ☀. | It mirrors chapters 1–2 ("your home changes; change with it") and it is the Rainforest Collapse lesson: amphibians lose, the egg wins. | The capital in the Upland (safe, no lesson). |
| 16 | A rule like chapter 2's "one on land"? | **No.** | Most of the sea dies anyway, and the land is where life goes. A rule would only add a line. | "At least one in the water" (hard: the Cold Sea or the Deep). |
| 17 | Days | **Pulse 1 on day 29, the end on day 50 (Medium, Hard); Easy 36 / 64**, the same as chapter 2. | One frame for the bot and the HUD. Cut days if the playtest shows spare weeks. | Longer: four kingdoms. |
| 18 | Flora in chapters 1–2 too? | **No.** A chapter lists its kingdoms (`kingdoms`); Flora is in chapter 3 and later. | Chapter 1 is the sea (algae are the Microworld's), chapter 2 made plants everyone's economy. | Flora in chapter 2 replays. |

## 3. The era: the story and the real science

Every fact goes into an atlas card with its source. Where scientists are not sure, the card says so in a child's words ("scientists still argue").

### 3.1 Time line

| Million years ago | What happened | In the game |
|---|---|---|
| 359 | The Devonian ends (chapter 2). The first seeds are a few million years old. | the intro: "The dead water is gone…" |
| 359–330 | The **Age of Crinoids**: sea lilies cover the sea floor in meadows; their stems become limestone. | the Sea-lily Meadow |
| about 336 | **East Kirkton** (Scotland): Pulmonoscorpius, a scorpion about 70 cm long, and early four-legged animals. | Arthropods level 3 |
| about 330–320 | The first **winged insects** in the fossil record. Nothing else could fly yet. | `fly`; card "The first flyers" |
| 340–290 | **Arthropleura**: a millipede relative up to about 2.6 m long, the biggest land arthropod ever. A head was described only in 2024 (from a small young one in France): a millipede body with mouthparts like a centipede's. | Arthropods level 4 |
| 330–300 | The **coal swamps** of the equator (today Europe and North America): scale trees (Lepidodendron, Sigillaria) up to 30–40 m, giant horsetails (Calamites), tree ferns, seed ferns, Cordaites. | the Coal Swamp; Flora |
| 320–260 | The **Late Paleozoic Ice Age**: ice sheets on the southern continents (Gondwana). The sea level goes up and down with the ice; the swamps are drowned and grow back again and again. | the Cold Sea, the Southern Forest ❄ |
| about 318 | **Bear Gulch** (Montana): sharks of strange shapes (Falcatus). | Sea Dwellers level 1 |
| about 315–310 | **Hylonomus** at **Joggins** (Nova Scotia): about 20 cm, the oldest known amniote (an animal with a shelled egg), found inside the hollow stumps of fossil scale trees by J. W. Dawson after a visit with Charles Lyell (1852). | Sea Dwellers level 3; the fossil bed |
| about 309 | **Mazon Creek** (Illinois): soft animals in ironstone nodules, Euproops (a horseshoe crab) and the Tully monster, which nobody can place. | fossils; Arthropods level 1 |
| about 307 | **The Carboniferous Rainforest Collapse**: the climate gets drier and the coal swamps of the equator break into islands. Scale trees get rare; tree ferns and seed plants spread. | pulse 1 |
| about 306 | The first **synapsids** (Archaeothyris): the side of the family tree that later gives mammals. | card "Synapsids" |
| about 300 | **Meganeura** (Commentry, France): a griffinfly with wings about 65–70 cm across. Not a true dragonfly, a relative. | Arthropods level 5 |
| 299 | The Permian begins. Pangaea is almost whole. | card "Pangaea" |
| 295–272 | **Dimetrodon**, a sail-backed hunter up to about 4 m: not a dinosaur, a synapsid (closer to us than to dinosaurs). | Sea Dwellers level 4 |
| about 290–280 | **Meganeuropsis** (Kansas, Oklahoma): about 71 cm wings, the biggest insect known. | Arthropods level 5 developed |
| 290–252 | **Glossopteris** forests cover the southern continents. Its leaves are found in South America, Africa, India, Antarctica and Australia: one of the clues that the continents were once joined (Wegener). | the Southern Forest; a fossil |
| 290–270 | **Helicoprion**: a ratfish relative with a spiral of teeth in its lower jaw. | Sea Dwellers level 5 |
| about 260–252 | **Inostrancevia** (a gorgonopsian, about 3.5 m, sabre teeth), found by Vladimir Amalitsky on the Northern Dvina (Russia); a study of 2023 found it in South Africa too. | the Master of the Era |
| 252 | **The Great Dying** (the end-Permian extinction). | pulse 2, the end |

### 3.2 Oxygen and the giants

- **Known:** the air had more oxygen than today. Charcoal is found in rocks of the whole Carboniferous and Permian, so fires burned all the time; fire needs at least about 15 % O₂.
- **Debated: how much.** Charcoal studies (Glasspool and Scott 2010) say above 26 % for most of the Carboniferous and Permian; an earlier study says it rose to about 30 %; some chemistry models give a peak of about 35 % near 300 million years ago, others 25–30 %. Above about 35 % even wet plants burn, so it cannot have been much higher. **The game:** starts at 21 % and lets the player go up to 35 % (the existing cap), with "scientists think it was about 30 % at the peak".
- **Why the oxygen rose:** plants took CO₂ from the air and made wood and bark; the swamps buried it before it rotted, so the oxygen that photosynthesis made stayed in the air. **This is the Peat Bog of the game.**
- **Giant insects: a leading hypothesis, not proven.** Insects and millipedes breathe through tubes (tracheae); oxygen moves along them slowly, so a big body gets enough only when the air is rich. Giant insects appear when oxygen is high and get smaller later. Other ideas: no flying hunters yet (birds came 150 million years later); the young of griffinflies lived in water, where oxygen matters even more. Arthropleura was still big in the early Permian, when oxygen may have fallen, so oxygen was not the only reason. **The game:** the giant insects need the most O₂ (27–28 %); the card says "many scientists think".

### 3.3 Coal: why so much of it

- **Known:** most of the world's black coal is from the Carboniferous and Permian (the name "Carboniferous" means "coal-bearing"). Coal is buried plants: peat in a swamp, pressed and heated for millions of years. In swamp water there is little oxygen, so dead wood rots slowly; that is why swamps make peat (also in Sweden's mires today).
- **Debated: why this era.** (1) **The fungus hypothesis:** the fungi that can break down lignin (white rot) evolved only near the end of the Carboniferous, so wood piled up (Floudas et al. 2012, from fungal genes). (2) **The burial hypothesis:** much of the coal is the bark of scale trees, which had little lignin; fossil wood of this time already shows rot; the coal came from wet lowlands that sank as Pangaea was pressed together, and from the ice age's sea-level swings (Nelsen et al. 2016). Scientists agree that coal is buried plants; they argue about what let so much of it be buried. **The game** tells both in one card ("Wood that nothing could rot?") and makes the white-rot fungus a Microworld creature.
- **Today:** burning coal puts the carbon back into the air in a few hundred years, the carbon that the swamps took out over millions of years. Sweden made steel with coal; at Luleå (HYBRIT) steel is now being made with hydrogen instead (the first fossil-free steel was delivered in 2021).

### 3.4 Seeds and eggs: leaving the water

- **Spores** need water for the next step: a fern or a scale tree makes spores, a spore grows into a tiny plant, and its sperm must swim to the egg cell. **A seed** is a baby plant with packed food and a coat; pollen carries the sperm through the air. Seed plants can grow where it is dry. The first seeds are from the end of the Devonian; in the Carboniferous seed ferns and Cordaites, and in the Permian the first conifers (Walchia), spread.
- **Amphibians** lay their eggs in water, like fish. **The amniotic egg** has membranes round the baby, one of which holds a little pond (the amnion), and a shell that keeps water in: the animal can lay it on dry land. Hylonomus is the oldest known amniote.
- **What is not known:** no egg of Hylonomus or of any Carboniferous animal has been found. The oldest eggshells known are from early dinosaurs, about 195 million years old. Many scientists think that the first amniote eggs had a soft, leathery shell, like many lizards and snakes lay today; the hard shell of calcium carbonate (like a hen's) came later. **The game** says so honestly; calcium carbonate enters the chapter as limestone and lime (7.5).
- **The two answers side by side** (a card): "A seed and an egg: two ways to carry water with your baby."

### 3.5 The Carboniferous Rainforest Collapse

- **Known:** about 307 million years ago, in the late Carboniferous, the climate of the equator got drier and more seasonal. The wet coal forests of Europe and North America shrank and broke into islands; scale trees became rare there and tree ferns and seed plants took over. Amphibians lost ground; amniotes spread.
- **Debated:** how fast it was and how much it hurt the animals. Sahney, Benton and Falcon-Lang (2010) said it split animal life into isolated groups; Dunne et al. (2018, 2023) found that much of this is explained by where fossils happen to be collected, and that animals became more widespread, not less, after it. Botanists see it more as a change of the forest than a mass extinction of plants.
- **The game:** pulse 1 dries the Coal Swamp (🐾 ☀). It is told as "the swamp forests broke apart", not as a mass extinction.

### 3.6 The Great Dying: what is known and what is not

- **Known:** 252 million years ago (251.9) the greatest extinction of all: about 80–90 % of the species of the sea (estimates 81–96 %) and about 70 % of the families of land vertebrates. The last trilobites, the last sea scorpions, the rugose and tabulate corals and the fusulinids died out. It was fast for geology: in the sea perhaps in about 60 000 years. Insects had their only known mass extinction.
- **Well supported:** the **Siberian Traps**, one of the largest volcanic eruptions of the last half billion years, lasting about a million years. They released huge amounts of CO₂ (also by burning coal layers that the lava crossed) and SO₂. The climate got very hot (the tropical sea about 10 °C warmer), the sea lost its oxygen (deep and shallow), and **the sea got more acidic**: animals with heavy limestone shells were hit hardest (boron isotopes, Clarkson et al. 2015).
- **Debated:** which killer mattered most (heat, no oxygen, acid, hydrogen sulfide from bacteria in oxygen-free water); whether land died before the sea (some studies say land changed tens or hundreds of thousands of years earlier); the "fungal spike" (a layer full of threads, fungus or alga?).
- **Survivors:** horseshoe crabs, nautiloids, a few ammonoids, Lystrosaurus (a pig-sized synapsid that may have dug burrows), and microbes: after the disaster mats of microbes covered sea floors again, as in the oldest times. No coal formed for about 10 million years afterwards (the "coal gap").
- **The game:** pulse 2 kills the warm sea and the Sea-lily Meadow, gives the Cold Sea ⚗ (warm and acidic) and the Deep Ocean ◌, and the dry Southern Forest ☀. The cause is a picture chain; the result says "many scientists think".

## 4. From chapter 2 to chapter 3

- **Unlocking.** Chapter 3 opens on the Earth screen when chapter 2 is passed with ★ by any kingdom. The cheat `Shift+3` starts it at once. Flora can be chosen from then on (in chapter 3 only, decision 18).
- **The start card** puts the decision first, as chapter 2's does, with **four** kingdom cards (Flora new). The kingdom that last won chapter 2 is pre-selected.
- **The intro** (three sentences): "The dead water is gone. For 20 million years forests have grown in warm swamps, and the air is richer than ever. Something huge is moving in the ferns." The survivor line of chapter 2 as chapter 2 has it ("Your Ichthyostega held on in the Swamp. Their far descendants are here.").
- **Legacy by the best stars of chapter 2** (any kingdom), the same steps as `LEGACY_STARS`: ★ the Leader starts at level 3; ★★ and +50 % starting atoms; ★★★ and chapter 2's boss molecule (bone mineral) in the store.
- **Known molecules:** glucose, glycine, the DNA link, water, cellulose and lignin (`legacy: { from: 2, known: [...] }`): the Plant Meadow (levels 1–3 with the Grove) and Roots can be built without assembly. Artifacts assembled in chapter 2 are in the Blueprint Book.
- **The start** (Medium): 90 C, 25 N, 6 P, 30 Sugar, 30 Protein, 2 DNA; Colony Centre 1, the Algae Garden 1, the Plant Meadow 1, the Protein Factory 1, Nests 1–2; the Leader Incubator open at Colony Centre 1 (as chapter 2); a Leader of level 2 with 20 creatures of level 1 and 8 of level 2. The capital is a harbour, so both realms of the start army can stand there.

## 5. The world of chapter 3

### 5.1 Conditions

| Condition | Icon | Id | Kind | What it means | Who tolerates it |
|---|---|---|---|---|---|
| Water | 💧 | `water` | realm, hard | as chapter 2 | gills |
| Land | 🐾 | `land` | realm, hard | as chapter 2 | lungs, tracheae, roots |
| Dry | ☀ | `drought` | soft | far from water: the body and the young dry out | **the seed and the egg** by nature (seed plants, Hylonomus, Dimetrodon), scorpions, lichens; Water Saving |
| Stagnant water | ◌ | `stagnant` | soft | as chapter 1–2 | Thrifty Breathing; swamp creatures |
| Cold | ❄ | `cold` | soft | as chapter 1 | Cold Tolerance |
| Depth | ⬇ | `depth` | soft | as chapter 1 | Deep Dwelling |
| **Acidic water** (new) | ⚗ (drawn: a drop with "pH") | `acid` | soft | the water is sour: shells of limestone dissolve | **Acid Resistance** (a new environment variant); never a limestone-bodied form |

- The **Coal Swamp** has no realm condition: it is a meeting place like chapter 2's Tidal Coast (trees stand in water; fish and millipedes both live there). It has ◌. This makes the first half of the chapter easier to move in than chapter 2, on purpose: four kingdoms and Flora are enough new things.
- **The capital's tile is a harbour** (`harbour: true` on the capital): both realms stand there all chapter, even after pulse 1 makes the swamp land. A water stack hired at home can always leave by the sea next to it.
- ☀ becomes a main condition here (in chapter 2 it was the expert's corner). It is soft: a creature without it may cross a dry biome (× 1.5) but not settle there.

### 5.2 Biomes

| Biome | Id | Letter | Realm | Conditions | Move | Light | What it gives | After pulse 1 | After pulse 2 (the end) |
|---|---|---|---|---|---|---|---|---|---|
| **Coal Swamp** | `coalSwamp` | K | both | ◌ | 1.5 | medium (under the trees) | Peat (C), Swamp Mud (N, P); the capital; the Peat Bog; trunks and pools in battle; Water free | **🐾 ☀**: the swamp dries ("the forest broke apart"); Water 2 a day | no change (🐾 ☀) |
| River | `river` | ~ | water | 💧 ◌ | 0.75 | — | the water road; `noSite` | no change | no change |
| Ford | `ford` | = | both | — | 1 | — | as chapter 2; `noSite` | — | — |
| **Warm Shelf Sea** | `shelf3` | S | water | 💧 | 1 | much | the Upwelling (N, P) | no change | **dies** |
| **Sea-lily Meadow** | `crinoids` | R | water | 💧 | 1.5 | much | limestone (C); stalks as obstacles in battle | no change | **dies**: acid dissolves it |
| **Deep Ocean** | `deepOcean` | D | water | 💧 ⬇ | 1.5 | none | phosphorite (P) | no change | **💧 ⬇ ◌**: the deep loses its oxygen |
| **Cold Sea** | `coldSea` | O | water | 💧 ❄ | 1 | medium | the Cold Upwelling (N, P); near the ice | no change | **💧 ⚗**: it gets warm and sour |
| **Dry Upland** | `upland3` | U | land | 🐾 ☀ | 1.25 | much | Weathered Rock (P); the first conifers; the Lair; Water 2 a day | no change | no change (🐾 ☀): far from the sea, high |
| **Southern Forest** | `southForest` | G | land | 🐾 ❄ | 1.5 | medium | Glossopteris litter (C); Water 4 a day | no change | **🐾 ☀**: the ice melts, the land dries |
| Ice sheet | `ice` | I | — | impassable | — | — | the South Pole's ice; drawn white | — | — |
| Rocks | `rock` | # | — | impassable | — | — | the Central Pangaean Mountains | — | — |

- **The tension:** the Coal Swamp is home, rich and full of giants, and it dries in the middle. The warm sea and the Sea-lily Meadow are rich and die at the end. The Upland is dry, far and safe. The south is cold now and dry later: a creature must stand both, at different times (like chapter 2's forest).
- **After the end life can remain in five biomes:** the Coal Swamp (🐾 ☀), the Dry Upland (🐾 ☀), the Southern Forest (🐾 ☀), the Cold Sea (💧 ⚗), the Deep Ocean (💧 ⬇ ◌). The river has no sites.
- **Settling now and living at the end are two checks** (as chapter 2's forest): a site is settled with creatures that live there now; the survival counter checks the final conditions.
- **Data rule** (checked by `data-check`): every kingdom can reach at least K + 1 = 4 of the five biomes, from its native conditions plus its environment variants (one per form).

| Kingdom | Swamp at the end 🐾 ☀ | Upland 🐾 ☀ | South ❄ now → ☀ | Cold Sea ❄ now → ⚗ | Deep ⬇ → ⬇ ◌ | Reachable |
|---|---|---|---|---|---|---|
| Arthropods | Pulmonoscorpius; Arthropleura + Water Saving | Pulmonoscorpius | Pulmonoscorpius + Cold Tolerance | — | Paleolimulus + Deep Dwelling (◌ native) | 4 |
| Sea Dwellers | Hylonomus, Dimetrodon | Hylonomus, Dimetrodon | Hylonomus + Cold Tolerance | Falcatus (❄ native) + Acid Resistance | Metacoceras (⬇ native) + Thrifty Breathing | 5 |
| Microworld and fungi | lichen | lichen | lichen + Cold Tolerance | — | green sulfur bacterium (◌ native) + Deep Dwelling | 4 |
| Flora | Walchia, Medullosa | Walchia | Walchia + Cold Tolerance | the peat moss (💧🐾 ❄ native, 12b) + Acid Resistance | — (no light) | 4 |

**12a as built: the Flora row is wrong with the line of 6.6.** Chara is a base form, and a base form has no variants; Acid Resistance is the environment variant of the moss, a land plant. So no Flora form lives in the Cold Sea after pulse 2, and `data-check` counts Flora 3 (Coal Swamp, Upland, South). Flora is not a kingdom of `CHAPTERS[3]` yet, so the check only prints it. **12b as built:** the peat moss (the developed level 1) lives in both realms and in the cold (`tol: ['water', 'land', 'cold', 'stagnant']`: a bog moss grows half in water, in cold northern mires), so with Acid Resistance it lives in the Cold Sea before and after pulse 2; `data-check` counts Flora 4 (Coal Swamp, Cold Sea, Upland, South) and checks it. A licence: Sphagnum is a plant of fresh water, not of the sea. **For 12b (the draft's question):** give a water form of Flora the ⚗ way (for example the stonewort line `[chara, …]` with a developed water form whose environment variant is Acid Resistance), or accept 3 and drop the 4 here. The other three rows as built: Arthropods 4 (no Cold Sea), Sea Dwellers 5, Microworld 4 (no Cold Sea) — the same as the table.

### 5.3 The goal, K and the stars

- **Passed:** after pulse 2 life remains in at least K biomes (Explorer 2, Scientist 3, Expert 3). No land rule (decision 16).
- **The capital counts** (`capitalCounts`) for the Coal Swamp when its garrison holds `SETTLE_MIN` creatures that live in 🐾 ☀ at the end.
- **Stars:** ★ passed; ★★ K + 1 biomes; ★★★ the Joggins fossil bed dug or the Great Inostrancevia beaten.
- **The most likely tip of a loss:** "Your home in the swamp kept only creatures of wet places. Put 8 that lay eggs with shells, or plants with seeds, into its garrison."

## 6. Kingdoms and creatures of chapter 3

### 6.1 What changes for all kingdoms

- **A line per chapter** (`KINGDOMS[k].lines[3]`), the era rule `[359, 252]` (or a living species whose relatives lived then, `kinEra`), five levels with a base and a developed form, one environment and one combat variant each.
- **The seed and the egg are forms**, like lungs and legs: ☀ is in the developed form's `tol` (Hylonomus, Medullosa, Walchia), never from a variant.
- **Planet O₂:** `o2Need: { 4: 23, 5: 25 }`; the giant arthropods ask more in their own `o2` (Arthropleura 25, Meganeura 27, Meganeuropsis 28). Microworld and Flora have no threshold (plants make oxygen).
- **New environment variant:** Acid Resistance (`acidResistance`, tolerates ⚗).
- **New traits** (`sim/traits.js`, the 11d pattern: data plus two small hooks each): `fly`, `fallingTrunk`, `regrow`, `resinHeal`, `rotWood`, `sail`. Existing traits are reused (rollUp, tough, venom, spines, noRetaliation, immobile, shooter, doubleStrike, pierce, jet, decomposer, web, spawn).
- **Kingdom traits** stay. The Sea Dwellers' "Swimmers: +2 move points" counts on water tiles only.

### 6.2 Arthropods: the giants

| Lvl | Base → developed | Realm | Link | Tolerates | O₂ | Feature | Variant: environment / combat |
|---|---|---|---|---|---|---|---|
| 1 | Euproops (a horseshoe crab of Mazon Creek) → Paleolimulus (a Permian horseshoe crab, close to today's) | 💧 | 2 | ◌ | — | rolls up; horseshoe crabs got through all five great extinctions | Deep Dwelling / Spines |
| 2 | Roachoid (Archimylacris, the cockroaches' ancestors, the commonest insects of the swamp) → Stenodictya (a palaeodictyopteran: strong wings, a beak that sucked plant juice) | 🐾 | D → 1 | — | — | eats litter (decomposer) → *new* flies | Water Saving / Swift Movement |
| 3 | Eophrynus (a spiky trigonotarbid) → **Pulmonoscorpius** (a scorpion about 70 cm long) | 🐾 | 3 | — → ☀ | — | ambush: no strike back → venom | Cold Tolerance / Venom |
| 4 | Euphoberia (a spiny millipede) → **Arthropleura** (2.6 m) | 🐾 | 1 | — | 23 → 25 % | coils up and spines → huge Health, tough (it ate plants: a weak bite) | Water Saving / Spines |
| 5 | **Meganeura** (wings 65–70 cm) → **Meganeuropsis** (71 cm, the biggest insect ever) | 🐾 | 4 | — | 27 → 28 % | *new* flies; two strikes (it caught insects in the air with spiny legs) | Water Saving / Keen Eyes |

Play style: the strongest land army, but its best two levels need the most oxygen: the Arthropods are the kingdom that wants the Peat Bog and lives with fire weeks. The water level is a horseshoe crab, the card says why ("they survived everything").

### 6.3 Sea Dwellers and four-legged: the egg

| Lvl | Base → developed | Realm | Link | Body | Tolerates | O₂ | Feature | Variant: environment / combat |
|---|---|---|---|---|---|---|---|---|
| 1 | Akmonistion (a small shark with an anvil-shaped fin) → Falcatus (a small shark of Bear Gulch) | 💧 | 3 | neutral | ❄ | — | fast and weak | **Acid Resistance** / Swift Movement |
| 2 | Goniatites (an ammonoid) → Metacoceras (a coiled nautiloid; nautiluses survived every great extinction) | 💧 | 3 | limestone | ⬇ | — | jet | Thrifty Breathing / Camouflage |
| 3 | Proterogyrinus (a big amphibian of the swamp) → **Hylonomus** (the shelled egg) | 💧🐾 → 🐾 | 3 | neutral | ◌ → ☀ | — | tough → fast insect-eater | Cold Tolerance / Camouflage |
| 4 | Ophiacodon (a synapsid that lived by the water) → **Dimetrodon** (the sail) | 💧🐾 → 🐾 | 4 | neutral | ◌ → ☀ | 23 % | *new* sail: +1 Speed in round 1 (warmed by the morning sun; the card says the sail's use is debated) | Cold Tolerance / Keen Eyes |
| 5 | Edestus (scissor jaws) → **Helicoprion** (a spiral of teeth) | 💧 | 4 | neutral | — | 25 % | pierce: a strike hits two hexes in a row | Deep Dwelling / Spines |

Play style: the egg is the step off the water, as the legs were in chapter 2. Evolving the level-3 Nest is "the egg" ("Proterogyrinus 💧🐾 → Hylonomus 🐾 ☀: lays eggs on dry land"). The sea giants die with the warm sea; the Cold Sea and the Deep need Acid Resistance and Thrifty Breathing.

### 6.4 Microworld and fungi: the wood eaters

| Lvl | Base → developed | Realm | Link | Body | Tolerates | Feature | Variant: environment / combat |
|---|---|---|---|---|---|---|---|
| 1 | Bacterium → green sulfur bacterium (makes sugar from light and hydrogen sulfide; its traces fill the rocks of the Great Dying) | 💧 | D → 1 | neutral | ◌ | cheap, very many | Deep Dwelling / Camouflage |
| 2 | Chlamydomonas → lichen (as chapter 2) | 💧 → 🐾 | 1 | neutral | — → ☀ | in a Leader's army +1 Sugar a night | Cold Tolerance / Acid Secretion |
| 3 | Root fungus (chapter 2) → **white-rot fungus** (breaks down lignin: wood) | 🐾 | D | neutral | — | web → *new* `rotWood`: Peat, litter, Humus and Charcoal piles within 4 tiles of its colony give × 2 C | Water Saving / Venom |
| 4 | Paramecium → Stentor (as chapters 1–2) | 💧 | 2 | neutral | — | shooter | Thrifty Breathing / Keen Eyes |
| 5 | Microbial mat → stromatolite (as chapter 1; after the Great Dying mats covered the sea floor again) | 💧 | 1 | neutral | ◌ | slow → does not move, sends out bacteria | Deep Dwelling / Limestone Shell |

Play style: as before, cheap and many, no O₂ needs. The white-rot fungus is the chapter's other side of the coal story: a colony with it gets more carbon now, a colony with a Peat Bog buries it for oxygen. The lichen card adds the Swedish school fact that lichens die in sour air (*lavar som miljöindikatorer*): this is why the lichen never gets Acid Resistance.

### 6.5 Flora: the kingdom that does not walk (new)

**Kingdom trait** (as [kingdoms.md](kingdoms.md) planned): *Photosynthesis in the Nests*: each Flora Nest makes 2 Sugar a day per level. *Forest grows*: a Flora colony turns one neighbouring land tile into forest of its biome each week, up to a ring of 2 (chapter 2's unbuilt 7.3, here as a kingdom trait); Flora's armies pay 1 on forest and swamp tiles (native terrain).

**The Leader** is **the Spore Wind**: a cloud of spores and seeds carried by the wind. Its portrait is a swirl of spores; its names come from winds (Bris, Zephyr, Monsoon…). It moves on the map like any Leader. Its army on the map is "seeds on the way"; in a battle and in a garrison they are plants. The atlas says it plainly: "Plants never walk. They travel as spores and seeds, carried by the wind, water and animals."

**Instincts** (paid with Sugar like all; the same three levels):

| Level 1 | Level 3 | Level 6 |
|---|---|---|
| **Thick Bark** (2): a stack gets +100 % Defence until its own turn | **Regrow** (4): a stack grows back 20 + 6 × Instinct Health (from its roots) | **Seed Rain** (6): a new stack of mosses (5 + 2 × Instinct) sprouts on a free hex next to a Flora stack |

| Lvl | Base → developed | Realm | Link | Body | Tolerates | Speed | Feature | Variant: environment / combat |
|---|---|---|---|---|---|---|---|---|
| 1 | Chara (a stonewort: the green algae closest to land plants) → moss (an early peat moss) | 💧 → 🐾 | 1 | neutral → acidic (peat moss makes its water sour) | ❄ → ◌ | 3 → 2 | cheap, many | **Acid Resistance** / Thick Bark |
| 2 | Horsetail (Sphenophyllum) → **Calamites** (a horsetail tree 10–20 m) | 🐾 | 1 | neutral | ◌ | 2 | *new* regrow: 10 % of the lost Health a turn (it grows back from its underground stems); silica: spines | Water Saving / Spines |
| 3 | Tree fern (Psaronius) → **Medullosa** (a seed fern: not a fern, it has seeds as big as a plum) | 🐾 | 1 | neutral | ◌ → ☀ | 2 | shooter: spores → seeds (6 shots; a game licence) | Cold Tolerance / Keen Eyes |
| 4 | Sigillaria → **Lepidodendron** (a scale tree 30–40 m) | 🐾 | 1 | neutral | ◌ | 0 | does not move; huge Health; *new* falling trunk: when the stack dies, its trunk hits the two hexes in front of it | Cold Tolerance / Thick Bark |
| 5 | Cordaites → **Walchia** (one of the first conifers) | 🐾 | 1 | neutral | — → ☀ | 2 | tough → *new* resin: heals the Flora stacks next to it by 10 % of their Health at the start of its turn | Cold Tolerance / Venom (resin is poison to insects) |

- **Pulse 1 is Flora's own lesson:** Calamites, the scale trees and the tree ferns (◌, no ☀) die in the dried swamp; Medullosa and Walchia (seeds, ☀) live on. Exactly what happened to the coal forests.
- **Battle with plants** must stay fun: every Flora army has stacks that move (levels 1–3, 5), one shooter level, and the instincts heal and add stacks. The neutral AI already handles stacks that do not move (the stromatolite, Prototaxites). `battle-check` plays Flora against every guard tier (12b).
- **What eats plants:** Flora's hunters are plant-eaters (Edaphosaurus, Arthropleura by `alt`), not the hunters of the others (`for: ['flora']`, a new small field beside `notFor`).
- **Honest licences**, said in the atlas: plants do not fight; in nature they compete for light, water and room and defend themselves with bark, resin, silica and poisons. The battle is that competition, made quick.

### 6.6 Draft numbers (the style of `data/units.js`)

Only new units. Units used again keep their data (bacterium, Chlamydomonas, lichen, root fungus, Paramecium, Stentor, mat, stromatolite, sea lily, Stethacanthus); a reused unit's `era` must overlap `[359, 252]` or have `kinEra`.

```js
  // ───────────── Arthropods, chapter 3 ─────────────
  euproops: { kingdom: 'arthropods', tier: 1, form: 'base', name: 'Euproops', era: [315, 300], link: 2, body: 'neutral', tol: ['water', 'stagnant'], o2: 0,
    att: 3, def: 4, dmg: [1, 2], hp: 6, speed: 4, growth: 12, cost: { protein: 1, sugar: 1 }, shots: 0, traits: ['rollUp'], shape: 'horseshoe',
    fact: 'A small horseshoe crab of the coal swamps. Some scientists think it climbed on plants.' },
  paleolimulus: { kingdom: 'arthropods', tier: 1, form: 'dev', rel: 'relative', name: 'Paleolimulus', era: [300, 270], link: 2, body: 'neutral', tol: ['water', 'stagnant'], o2: 0,
    att: 4, def: 5, dmg: [1, 3], hp: 7, speed: 4, growth: 12, cost: { protein: 1.3, sugar: 1.3 }, shots: 0, traits: ['rollUp', 'tough'], shape: 'horseshoe',
    variants: { env: 'deepDwelling', combat: 'spines' },
    fact: 'Horseshoe crabs lived through all five great extinctions. They still lay eggs on beaches today.' },
  archimylacris: { kingdom: 'arthropods', tier: 2, form: 'base', name: 'Roachoid', era: [315, 299], link: 'D', body: 'neutral', tol: ['land'], o2: 0,
    att: 4, def: 5, dmg: [2, 4], hp: 11, speed: 5, growth: 10, cost: { protein: 1.8, sugar: 1.8 }, shots: 0, traits: ['decomposer'], shape: 'roach',
    fact: 'The ancestors of cockroaches were the commonest insects of the coal swamps. They ate dead leaves.' },
  stenodictya: { kingdom: 'arthropods', tier: 2, form: 'dev', rel: 'group', name: 'Stenodictya', era: [310, 299], link: 1, body: 'neutral', tol: ['land'], o2: 0,
    att: 6, def: 5, dmg: [3, 5], hp: 13, speed: 8, growth: 8, cost: { protein: 2.6, sugar: 2.6 }, shots: 0, traits: ['fly'], shape: 'dictyo',
    variants: { env: 'waterSaving', combat: 'swiftMovement' },
    fact: 'A strong flier with a beak like a straw. It drank the juice of plants.' },
  eophrynus: { kingdom: 'arthropods', tier: 3, form: 'base', name: 'Eophrynus', era: [310, 300], link: 3, body: 'neutral', tol: ['land'], o2: 0,
    att: 8, def: 8, dmg: [4, 7], hp: 25, speed: 6, growth: 5, cost: { protein: 4, sugar: 3 }, shots: 0, traits: ['noRetaliation'], shape: 'spider',
    fact: 'A spider-like hunter with spikes on its back. It made no silk.' },
  pulmonoscorpius: { kingdom: 'arthropods', tier: 3, form: 'dev', rel: 'group', name: 'Pulmonoscorpius', era: [340, 330], link: 3, body: 'neutral', tol: ['land', 'drought'], o2: 0,
    att: 10, def: 9, dmg: [5, 9], hp: 31, speed: 6, growth: 5, cost: { protein: 5.2, sugar: 3.9 }, shots: 0, traits: ['venom'], shape: 'scorpion',
    variants: { env: 'coldTolerance', combat: 'venom' },
    fact: 'A scorpion about 70 cm long, from Scotland. It breathed with book lungs.' },
  euphoberia: { kingdom: 'arthropods', tier: 4, form: 'base', name: 'Euphoberia', era: [315, 299], link: 1, body: 'neutral', tol: ['land'], o2: 23,
    att: 9, def: 13, dmg: [6, 11], hp: 70, speed: 4, growth: 3, cost: { protein: 10, sugar: 6 }, shots: 0, traits: ['rollUp', 'spines'], shape: 'millipede',
    fact: 'A millipede with forked spines on every segment.' },
  arthropleura: { kingdom: 'arthropods', tier: 4, form: 'dev', rel: 'group', name: 'Arthropleura', era: [345, 290], link: 1, body: 'neutral', tol: ['land'], o2: 25,
    att: 11, def: 16, dmg: [7, 13], hp: 110, speed: 4, growth: 3, cost: { protein: 13, sugar: 7.8 }, shots: 0, traits: ['rollUp', 'tough'], shape: 'arthropleura',
    variants: { env: 'waterSaving', combat: 'spines' },
    fact: 'The biggest land arthropod ever: up to 2.6 m, as long as a car. It ate plants.' },
  meganeura: { kingdom: 'arthropods', tier: 5, form: 'base', name: 'Meganeura', era: [305, 299], link: 4, body: 'neutral', tol: ['land'], o2: 27,
    att: 17, def: 13, dmg: [16, 28], hp: 120, speed: 9, growth: 1, cost: { protein: 25, sugar: 15 }, shots: 0, traits: ['fly', 'doubleStrike'], shape: 'griffinfly',
    fact: 'A griffinfly with wings 65–70 cm across. It caught insects in the air.' },
  meganeuropsis: { kingdom: 'arthropods', tier: 5, form: 'dev', rel: 'relative', name: 'Meganeuropsis', era: [290, 280], link: 4, body: 'neutral', tol: ['land'], o2: 28,
    att: 21, def: 16, dmg: [20, 34], hp: 150, speed: 9, growth: 1, cost: { protein: 32.5, sugar: 19.5 }, shots: 0, traits: ['fly', 'doubleStrike'], shape: 'griffinfly',
    variants: { env: 'waterSaving', combat: 'keenEyes' },
    fact: 'The biggest insect known: wings about 71 cm. The biggest dragonflies in Sweden today have wings of about 10 cm.' },

  // ───────────── Sea Dwellers and four-legged, chapter 3 ─────────────
  akmonistion: { kingdom: 'sea', tier: 1, form: 'base', name: 'Akmonistion', era: [335, 325], link: 3, body: 'neutral', tol: ['water', 'cold'], o2: 0,
    att: 3, def: 2, dmg: [1, 2], hp: 4, speed: 7, growth: 12, cost: { protein: 1, sugar: 1 }, shots: 0, traits: ['fast'], shape: 'shark',
    fact: 'A small shark with a fin on its back shaped like an anvil, covered in tiny teeth.' },
  falcatus: { kingdom: 'sea', tier: 1, form: 'dev', rel: 'relative', name: 'Falcatus', era: [325, 315], link: 3, body: 'neutral', tol: ['water', 'cold'], o2: 0,
    att: 4, def: 3, dmg: [1, 3], hp: 5, speed: 8, growth: 12, cost: { protein: 1.3, sugar: 1.3 }, shots: 0, traits: ['fast'], shape: 'shark',
    variants: { env: 'acidResistance', combat: 'swiftMovement' },
    fact: 'A shark as long as a ruler. The males had a long spine bent forward over the head.' },
  goniatites: { kingdom: 'sea', tier: 2, form: 'base', name: 'Goniatites', era: [345, 320], link: 3, body: 'limestone', tol: ['water', 'depth'], o2: 0,
    att: 4, def: 6, dmg: [2, 4], hp: 12, speed: 5, growth: 8, cost: { protein: 2, sugar: 2 }, shots: 0, traits: ['jet'], shape: 'ammonite',
    fact: 'An ammonoid with zigzag lines on its coiled shell.' },
  metacoceras: { kingdom: 'sea', tier: 2, form: 'dev', rel: 'group', name: 'Metacoceras', era: [320, 260], link: 3, body: 'limestone', tol: ['water', 'depth'], o2: 0,
    att: 6, def: 7, dmg: [3, 5], hp: 15, speed: 5, growth: 8, cost: { protein: 2.6, sugar: 2.6 }, shots: 0, traits: ['jet'], shape: 'nautilus',
    variants: { env: 'thriftyBreathing', combat: 'camouflage' },
    fact: 'A nautiloid. Nautiluses got through every great extinction and still swim today.' },
  proterogyrinus: { kingdom: 'sea', tier: 3, form: 'base', name: 'Proterogyrinus', era: [330, 325], link: 3, body: 'neutral', tol: ['water', 'land', 'stagnant'], o2: 0,
    att: 8, def: 7, dmg: [4, 7], hp: 28, speed: 5, growth: 5, cost: { protein: 4, sugar: 3 }, shots: 0, traits: ['tough'], shape: 'tetrapod',
    fact: 'A swamp hunter as long as a bed. It laid its eggs in water, like a frog.' },
  hylonomus: { kingdom: 'sea', tier: 3, form: 'dev', rel: 'relative', name: 'Hylonomus', era: [315, 310], link: 3, body: 'neutral', tol: ['land', 'drought'], o2: 0,
    att: 10, def: 8, dmg: [5, 9], hp: 30, speed: 7, growth: 5, cost: { protein: 5.2, sugar: 3.9 }, shots: 0, traits: ['fast'], shape: 'lizard',
    variants: { env: 'coldTolerance', combat: 'camouflage' },
    fact: 'The oldest known animal with a shelled egg, 20 cm long. Found inside fossil tree stumps.' },
  ophiacodon: { kingdom: 'sea', tier: 4, form: 'base', name: 'Ophiacodon', era: [305, 280], link: 4, body: 'neutral', tol: ['water', 'land', 'stagnant'], o2: 23,
    att: 11, def: 11, dmg: [8, 14], hp: 55, speed: 6, growth: 3, cost: { protein: 10, sugar: 6 }, shots: 0, traits: ['tough'], shape: 'synapsid',
    fact: 'A big-headed hunter of the riverbanks. It may have caught fish.' },
  dimetrodon: { kingdom: 'sea', tier: 4, form: 'dev', rel: 'relative', name: 'Dimetrodon', era: [295, 272], link: 4, body: 'neutral', tol: ['land', 'drought'], o2: 23,
    att: 14, def: 13, dmg: [10, 17], hp: 69, speed: 6, growth: 3, cost: { protein: 13, sugar: 7.8 }, shots: 0, traits: ['sail'], shape: 'dimetrodon',
    variants: { env: 'coldTolerance', combat: 'keenEyes' },
    fact: 'Not a dinosaur! A synapsid with a sail on its back: closer to you than to any dinosaur.' },
  edestus: { kingdom: 'sea', tier: 5, form: 'base', name: 'Edestus', era: [315, 300], link: 4, body: 'neutral', tol: ['water'], o2: 25,
    att: 16, def: 14, dmg: [18, 30], hp: 140, speed: 7, growth: 1, cost: { protein: 25, sugar: 15 }, shots: 0, traits: ['pierce'], shape: 'shark',
    fact: 'A big fish whose jaws closed like scissors, with rows of teeth sticking out in front.' },
  helicoprion: { kingdom: 'sea', tier: 5, form: 'dev', rel: 'relative', name: 'Helicoprion', era: [290, 270], link: 4, body: 'neutral', tol: ['water'], o2: 25,
    att: 20, def: 17, dmg: [22, 38], hp: 175, speed: 7, growth: 1, cost: { protein: 32.5, sugar: 19.5 }, shots: 0, traits: ['pierce'], shape: 'helicoprion',
    variants: { env: 'deepDwelling', combat: 'spines' },
    fact: 'A spiral of teeth like a saw blade in its lower jaw. Scientists argued for 100 years where it sat.' },

  // ───────────── Microworld and fungi, chapter 3 (new only) ─────────────
  greenSulfur: { kingdom: 'micro', tier: 1, form: 'dev', rel: 'group', name: 'Green sulfur bacterium', era: [3000, 0], link: 1, body: 'neutral', tol: ['water', 'stagnant'], o2: 0,
    att: 2, def: 2, dmg: [1, 3], hp: 4, speed: 5, growth: 20, cost: { protein: 0.8, sugar: 0.8 }, shots: 0, traits: ['cheap'], shape: 'rod',
    variants: { env: 'deepDwelling', combat: 'camouflage' },
    fact: 'It makes sugar from light and hydrogen sulfide, where there is no oxygen. Its traces fill the rocks of the Great Dying.' },
  whiteRot: { kingdom: 'micro', tier: 3, form: 'dev', rel: 'group', name: 'White-rot fungus', era: [300, 0], link: 'D', body: 'neutral', tol: ['land'], o2: 0,
    att: 9, def: 9, dmg: [5, 9], hp: 30, speed: 4, growth: 6, cost: { protein: 3.9, sugar: 3.3 }, shots: 0, traits: ['decomposer', 'rotWood'], shape: 'bracket',
    variants: { env: 'waterSaving', combat: 'venom' },
    fact: 'One of the few living things that can break down wood. Without fungi like it, dead trees would pile up.' },

  // ───────────── Flora, chapter 3 (new kingdom) ─────────────
  chara: { kingdom: 'flora', tier: 1, form: 'base', name: 'Chara', era: [420, 0], link: 1, body: 'neutral', tol: ['water', 'cold'], o2: 0,
    att: 2, def: 4, dmg: [1, 2], hp: 6, speed: 3, growth: 14, cost: { protein: 0.8, sugar: 0.8 }, shots: 0, traits: ['cheap'], shape: 'stonewort',
    fact: 'A stonewort: a green alga with whorls of branches. Land plants came from algae like it.' },
  moss: { kingdom: 'flora', tier: 1, form: 'dev', rel: 'group', name: 'Peat moss', era: [280, 0], link: 1, body: 'acidic', tol: ['land', 'stagnant'], o2: 0,
    att: 3, def: 5, dmg: [1, 3], hp: 7, speed: 2, growth: 14, cost: { protein: 1, sugar: 1 }, shots: 0, traits: ['cheap'], shape: 'moss',
    variants: { env: 'acidResistance', combat: 'thickBark' },
    fact: 'Peat moss holds water like a sponge and makes it sour. Dead moss becomes peat, the first step to coal.' },
  sphenophyllum: { kingdom: 'flora', tier: 2, form: 'base', name: 'Horsetail', era: [360, 250], link: 1, body: 'neutral', tol: ['land', 'stagnant'], o2: 0,
    att: 4, def: 7, dmg: [2, 4], hp: 14, speed: 2, growth: 8, cost: { protein: 2, sugar: 2 }, shots: 0, traits: ['spines'], shape: 'horsetail',
    fact: 'A small horsetail with leaves in rings. Horsetails still grow in Swedish ditches.' },
  calamites: { kingdom: 'flora', tier: 2, form: 'dev', rel: 'relative', name: 'Calamites', era: [350, 260], link: 1, body: 'neutral', tol: ['land', 'stagnant'], o2: 0,
    att: 6, def: 9, dmg: [3, 5], hp: 18, speed: 2, growth: 8, cost: { protein: 2.6, sugar: 2.6 }, shots: 0, traits: ['spines', 'regrow'], shape: 'calamites',
    variants: { env: 'waterSaving', combat: 'spines' },
    fact: 'A horsetail as tall as a house. It grew back from stems under the ground.' },
  psaronius: { kingdom: 'flora', tier: 3, form: 'base', name: 'Tree fern', era: [310, 250], link: 1, body: 'neutral', tol: ['land', 'stagnant'], o2: 0,
    att: 7, def: 7, dmg: [3, 6], hp: 22, speed: 2, growth: 5, cost: { protein: 3.5, sugar: 3 }, shots: 6, traits: ['shooter'], shape: 'treefern',
    fact: 'A fern as tall as a tree, with a trunk wrapped in roots. It spread by spores.' },
  medullosa: { kingdom: 'flora', tier: 3, form: 'dev', rel: 'group', name: 'Medullosa', era: [320, 290], link: 1, body: 'neutral', tol: ['land', 'drought'], o2: 0,
    att: 9, def: 9, dmg: [4, 8], hp: 27, speed: 2, growth: 5, cost: { protein: 4.6, sugar: 3.9 }, shots: 6, traits: ['shooter'], shape: 'seedfern',
    variants: { env: 'coldTolerance', combat: 'keenEyes' },
    fact: 'A seed fern: leaves like a fern, but seeds as big as a plum. A seed is a baby plant with a packed lunch.' },
  sigillaria: { kingdom: 'flora', tier: 4, form: 'base', name: 'Sigillaria', era: [330, 270], link: 1, body: 'neutral', tol: ['land', 'stagnant'], o2: 0,
    att: 8, def: 16, dmg: [7, 12], hp: 120, speed: 0, growth: 3, cost: { protein: 9, sugar: 7 }, shots: 0, traits: ['immobile', 'fallingTrunk'], shape: 'scaletree',
    fact: 'A scale tree with a trunk like a seal: rows of leaf scars. Hollow stumps of it hid the first reptiles.' },
  lepidodendron: { kingdom: 'flora', tier: 4, form: 'dev', rel: 'relative', name: 'Lepidodendron', era: [340, 300], link: 1, body: 'neutral', tol: ['land', 'stagnant'], o2: 0,
    att: 10, def: 20, dmg: [9, 15], hp: 150, speed: 0, growth: 3, cost: { protein: 11.7, sugar: 9.1 }, shots: 0, traits: ['immobile', 'fallingTrunk'], shape: 'scaletree',
    variants: { env: 'coldTolerance', combat: 'thickBark' },
    fact: 'A scale tree 30–40 m high. Its trunk was mostly thick bark, and much of the world\'s coal is made of it.' },
  cordaites: { kingdom: 'flora', tier: 5, form: 'base', name: 'Cordaites', era: [320, 260], link: 1, body: 'neutral', tol: ['land'], o2: 0,
    att: 13, def: 17, dmg: [14, 24], hp: 160, speed: 2, growth: 1, cost: { protein: 22, sugar: 16 }, shots: 0, traits: ['tough'], shape: 'cordaites',
    fact: 'A tall tree with long leaves like straps, a relative of the conifers. It made seeds in cones.' },
  walchia: { kingdom: 'flora', tier: 5, form: 'dev', rel: 'relative', name: 'Walchia', era: [305, 270], link: 1, body: 'neutral', tol: ['land', 'drought'], o2: 0,
    att: 16, def: 21, dmg: [17, 30], hp: 200, speed: 2, growth: 1, cost: { protein: 28.6, sugar: 20.8 }, shots: 0, traits: ['tough', 'resinHeal'], shape: 'conifer',
    variants: { env: 'coldTolerance', combat: 'venom' },
    fact: 'One of the first conifers, like a small araucaria. Pines and spruces are its far relatives.' },

  // ───────────── wild creatures of chapter 3 (neutrals only) ─────────────
  phillipsia: { kingdom: 'wild', tier: 1, form: 'wild', name: 'Phillipsia', era: [345, 300], link: 2, body: 'limestone', tol: ['water'], o2: 0,
    att: 3, def: 4, dmg: [1, 2], hp: 5, speed: 4, growth: 12, cost: { protein: 1, sugar: 1 }, shots: 0, traits: ['rollUp'], shape: 'trilobite',
    fact: 'One of the last trilobites. After 270 million years the last of them died in the Great Dying.' },
  pentremites: { kingdom: 'wild', tier: 2, form: 'wild', name: 'Pentremites', era: [345, 300], link: 2, body: 'limestone', tol: ['water'], o2: 0,
    att: 3, def: 10, dmg: [2, 4], hp: 16, speed: 0, growth: 6, cost: { protein: 2, sugar: 2 }, shots: 0, traits: ['immobile'], shape: 'lily',
    fact: 'A blastoid: a bud of limestone on a stalk, a relative of sea lilies. All of them died out.' },
  fusulinid: { kingdom: 'wild', kin: 'micro', tier: 2, form: 'wild', name: 'Fusulinid', era: [330, 252], link: 2, body: 'limestone', tol: ['water'], o2: 0,
    att: 3, def: 8, dmg: [2, 3], hp: 10, speed: 3, growth: 8, cost: { protein: 1.5, sugar: 1.5 }, shots: 0, traits: [], shape: 'foram',
    fact: 'A single cell with a limestone shell as big as a grain of rice. Whole hills are made of them.' },
  orthacanthus: { kingdom: 'wild', tier: 3, form: 'wild', name: 'Orthacanthus', era: [330, 270], link: 4, body: 'neutral', tol: ['water', 'stagnant'], o2: 0,
    att: 9, def: 6, dmg: [4, 8], hp: 24, speed: 8, growth: 5, cost: { protein: 4, sugar: 3 }, shots: 0, traits: ['fast'], shape: 'eelshark',
    fact: 'A freshwater shark shaped like an eel, with a spine on its head. It hunted in swamps and rivers.' },
  eryops: { kingdom: 'wild', tier: 3, form: 'wild', name: 'Eryops', era: [300, 290], link: 4, body: 'neutral', tol: ['water', 'land', 'stagnant'], o2: 0,
    att: 9, def: 8, dmg: [4, 8], hp: 30, speed: 4, growth: 5, cost: { protein: 4, sugar: 3 }, shots: 0, traits: ['tough'], shape: 'tetrapod',
    fact: 'An amphibian 2 m long with a big flat head. It hunted at the edge of the water.' },
  diplocaulus: { kingdom: 'wild', tier: 2, form: 'wild', name: 'Diplocaulus', era: [306, 255], link: 3, body: 'neutral', tol: ['water', 'stagnant'], o2: 0,
    att: 5, def: 6, dmg: [2, 4], hp: 12, speed: 4, growth: 8, cost: { protein: 2, sugar: 2 }, shots: 0, traits: [], shape: 'boomerang',
    fact: 'An amphibian with a head shaped like a boomerang. Nobody is sure what the shape was for.' },
  tullimonstrum: { kingdom: 'wild', tier: 2, form: 'wild', name: 'Tully monster', era: [310, 306], link: 3, body: 'neutral', tol: ['water'], o2: 0,
    att: 6, def: 4, dmg: [2, 5], hp: 10, speed: 6, growth: 8, cost: { protein: 2, sugar: 2 }, shots: 0, traits: [], shape: 'tully',
    fact: 'Eyes on a bar, a claw on a long nose. Scientists still argue what kind of animal it was.' },
  edaphosaurus: { kingdom: 'wild', tier: 3, form: 'wild', name: 'Edaphosaurus', era: [303, 280], link: 2, body: 'neutral', tol: ['land', 'drought'], o2: 0,
    att: 7, def: 9, dmg: [4, 7], hp: 32, speed: 4, growth: 5, cost: { protein: 4, sugar: 3 }, shots: 0, traits: ['sail'], shape: 'dimetrodon',
    fact: 'A plant eater with a sail on its back, one of the first big plant eaters on land.' },
  varanops: { kingdom: 'wild', tier: 3, form: 'wild', name: 'Varanops', era: [290, 270], link: 4, body: 'neutral', tol: ['land', 'drought'], o2: 0,
    att: 10, def: 7, dmg: [5, 8], hp: 24, speed: 7, growth: 5, cost: { protein: 4, sugar: 3 }, shots: 0, traits: ['fast'], shape: 'synapsid',
    fact: 'A fast hunter that looked like a monitor lizard, but was a synapsid.' },
  lystrosaurus: { kingdom: 'wild', tier: 2, form: 'wild', name: 'Lystrosaurus', era: [255, 248], link: 2, body: 'neutral', tol: ['land', 'cold'], o2: 0,
    att: 5, def: 7, dmg: [2, 4], hp: 14, speed: 4, growth: 8, cost: { protein: 2, sugar: 2 }, shots: 0, traits: ['tough'], shape: 'dicynodont',
    fact: 'A plant eater the size of a pig. After the Great Dying it was the commonest land animal on Earth.' },
  glossopteris: { kingdom: 'wild', kin: 'flora', tier: 3, form: 'wild', name: 'Glossopteris', era: [299, 252], link: 1, body: 'neutral', tol: ['land', 'cold'], o2: 0,
    att: 5, def: 12, dmg: [3, 6], hp: 40, speed: 0, growth: 4, cost: { protein: 4, sugar: 3 }, shots: 0, traits: ['immobile'], shape: 'glossopteris',
    fact: 'A tree with tongue-shaped leaves. Its fossils on five continents showed that they were once one.' },
  greatInostrancevia: { kingdom: 'wild', tier: 5, form: 'wild', boss: true, name: 'Great Inostrancevia', era: [260, 252], link: 4, body: 'neutral', tol: ['land', 'drought'], o2: 0,
    att: 25, def: 20, dmg: [30, 50], hp: 1100, speed: 8, growth: 0, cost: { protein: 70, sugar: 45 }, shots: 0, traits: ['crush', 'lunge'], shape: 'gorgonopsian',
    fact: 'The Master of the Era: a sabre-toothed hunter 3.5 m long. Its teeth were as long as your hand.' }
```

- **Hunters:** Orthacanthus (6, water: the river and the sea), Varanops (8, land), Meganeura (4, flying: it crosses the river; not for the Microworld and Flora), Edaphosaurus (6, only for Flora: `for: ['flora']`). Eryops guards the swamp but does not hunt: it would die at pulse 1.
- **The Master of the Era: the Great Inostrancevia**, in a Lair in the Dry Upland. Its biome does not die, so it can be fought to the last day. Reward: the cysteine blueprint.
- **New shapes** for `art/units.js`: horseshoe (reuse chapter 1's if it fits), roach, dictyo, griffinfly, arthropleura, nautilus, lizard, synapsid, dimetrodon, helicoprion, eelshark, boomerang, tully, dicynodont, gorgonopsian, bracket, and the plants: stonewort, moss, horsetail, calamites, treefern, seedfern, scaletree, cordaites, conifer, glossopteris.
- **Size and dates said honestly:** Arthropleura "up to about 2.6 m" (from a 2021 find; older books say 2 m); Pulmonoscorpius "about 70 cm"; Meganeura "65–70 cm".

## 7. Chemistry: air, carbon, seeds and acid

### 7.1 Atoms and sources

The stored atoms stay **C, N, P** (decision 9). Ca and S appear only as free balls in blueprints.

| Source | Biome | Gives a day | Atlas fact |
|---|---|---|---|
| Peat | Coal Swamp | +15 C | dead plants in swamp water rot slowly and pile up as peat |
| Swamp Mud | Coal Swamp | +6 N, +1 P | as chapter 2 |
| Upwelling | Warm Shelf Sea | +8 N, +2 P | as chapters 1–2 |
| Sea-lily Limestone | Sea-lily Meadow | +15 C | stems of sea lilies make whole layers of limestone |
| Phosphorite | Deep Ocean | +3 P | as chapter 1 |
| Cold Upwelling | Cold Sea | +6 N, +1 P | cold water brings food up from the deep |
| Weathered Rock | Dry Upland | +4 P | as chapter 2 |
| Glossopteris Litter | Southern Forest | +15 C | fallen tongue-shaped leaves |
| **Coal Seam** (appears) | where a Peat Bog stood, after pulse 1 | +8 C per level of the bog | "the swamp you buried is coal now" |
| **Charcoal** (a pile, like Humus) | where a fire burned | +10 C once | fire turns wood into charcoal; it is in coal too |

- Sources in a biome that died still give atoms (rock is rock).
- Humus and Marine Snow work as in chapter 2.

### 7.2 Planet O₂, fire and CO₂

- **O₂ starts at 21 %** (`o2Start`), the same as today, so the child meets a number it knows. Photosynthesis adds and breathing takes as before; the Grove (Meadow level 3) adds twice for each Sugar; **the Peat Bog** adds for each buried C (7.3).
- **Needs:** level 4 23 %, level 5 25 % (`o2Need`); Arthropleura 25 %, Meganeura 27 %, Meganeuropsis 28 % (their own `o2`). With the draft rates a Medium player with a garden, a Meadow and the Grove reaches 23 % in week 2–3 and 25 % in week 4; 27–28 % needs a Peat Bog. The bot tunes it.
- **Fire** (decision 8). From `FIRE_RISK_O2` = 30 %, each new week is a **fire week**: the week's pop-up says so (like the mutation of the week), and the Danger layer marks the patch that will burn (radius 2 round a forest or swamp tile picked by the seed, never the capital's tile). On day 4 of the week it burns: the tiles become Burnt Ground for 2 weeks (move 1, no light for plants), a colony inside makes no plant Sugar for 7 days, every Leader there is moved out (never hurt), and the patch leaves 2 Charcoal piles. Each fire takes 1 % O₂ ("fire uses oxygen"). Under 30 % nothing burns. The air card shows "Fire risk" from 28 %.
- **CO₂ bar** (chapter 2's, only shown): starts at `co2Start` 2 (× today's), photosynthesis and the bogs take it down (the floor is 1: "about as low as before people burned coal"); its card links low CO₂ with the ice at the South Pole. Pulse 2 sets it to 8 for its show ("the volcanoes put back the carbon").

### 7.3 Carbon: bury it or use it (the Peat Bog)

- **The Peat Bog** (levels 1–2) is a building of a colony in the Coal Swamp (the capital too). It opens with the **coal** blueprint. Each day it takes `PEAT_C` = 6 / 12 C from the stock (if there is less, what there is) and adds `O2_PER_BURIED` = 0.01 % O₂ for each C: level 1 about +0.4 % a week, level 2 +0.8 %. Its card says the choice in one line: "Keep 6 C a day for molecules, or bury it: +0.4 % oxygen a week."
- A switch on its card pauses it (the carbon is not lost while paused). Space/Enter never turns it on.
- **After pulse 1** (the swamp dries) every Peat Bog becomes a **Coal Seam** source in its colony's tile (+8 C a day per its level, for anyone who holds it): the buried carbon comes back as coal. The pulse's window says it.
- **The white-rot fungus** (`rotWood`) is the other way: it gives the carbon back now (× 2 C from Peat, litter, Humus and Charcoal near its colony) and does nothing for the air. The atlas card "Wood that nothing could rot?" sits between the two.
- This is the lesson of [learning.md](learning.md)'s row "fossil and renewable fuels, climate": carbon taken from the air and buried makes oxygen and cools the planet; dug up and burned, it goes back.

### 7.4 Processes and buildings

| Building | Where | What it does | Opens with |
|---|---|---|---|
| Algae Garden, Protein Factory, Gene Vault, Exchange, Nests, Incubator | as chapter 2 | as chapter 2 | known |
| Plant Meadow 1–2, Grove (Meadow 3), Roots | as chapter 2 | as chapter 2 | known from chapter 2 (cellulose, lignin, water) |
| **Seed Meadow** (the Meadow's level 4) | a land colony; the capital | the Meadow needs half the Water (seeds do not need wet ground) and makes 14 Sugar a day | the **starch** blueprint |
| **Peat Bog** 1–2 | a colony in the Coal Swamp | buries C, raises O₂ (7.3) | the **coal** blueprint |
| **Town Hall** (decision 12) | one settlement | the settlement becomes a town: Nests 1–3, the Meadow or the Garden, the Protein Factory | Colony Centre 2 in the capital; 30 Sugar, 80 C |
| Flora's Nests | Flora only | also make 2 Sugar a day per level (kingdom trait) | — |

- The capital in the swamp has the Algae Garden (swamp pools) and the Plant Meadow. **After pulse 1** the swamp is land: the capital's Algae Garden stops (no pools), the Meadow goes on; the window says so. Flora's capital loses nothing (its Nests still make Sugar).
- A land colony's Water: the Coal Swamp none needed before pulse 1 (it is wet), 2 after; the Upland 2; the Southern Forest 4; +4 near water, + Roots, as chapter 2.

### 7.5 New molecule blueprints

At most 8 places on a screen (chapter 2's rule); big molecules come with their large part ready.

**Building molecules**

| Molecule | The child places | Opens | Costs | The lesson |
|---|---|---|---|---|
| Coal (a piece: a ring of carbon) | 6 C in a ring; the H round it by one double tap | Peat Bog | 6 C | coal is almost pure carbon from plants; the game shows one ring of it (a licence: coal is a mix, not one molecule) |
| Starch (two links) | 2 ready glucose rings and the O that joins them: 3 pieces | Seed Meadow | 12 C | **the twin of cellulose**: the same glucose joined another way. We can eat starch (bread, potatoes), not cellulose. A seed packs starch as its lunch |

**Artifact molecules**

| Molecule | The child places | What it does in nature | Bonus to the Leader | Costs | Where |
|---|---|---|---|---|---|
| Calcium carbonate CaCO₃ | Ca, C, 3 O: 5 pieces | limestone, chalk, shells, eggshells; it neutralises acid | the army is not hurt by ⚗ (`tolerate: 'acid'`) | 1 C | Sea-lily Meadow, guarded |
| Uric acid C₅H₄N₄O₃ | the rings ready, the 4 N: 4 pieces | insects and reptiles pack their waste as a dry paste, to save water; inside a shelled egg it is stored as crystals | +1 move point a day on land (`landMove`) | 5 C, 4 N | Dry Upland |
| Pinene C₁₀H₁₆ | the ring ready, the bridge of 3 C and the 1 C: 4 pieces, H by one double tap | the smell of a pine forest; part of resin, which seals wounds and traps insects (amber is old resin) | enemy arthropods and insects have −1 Speed in battle (`resin`) | 10 C | Southern Forest, guarded |
| Cysteine C₃H₇NO₂S | 3 C, N, 2 O and **the S atom**: 7 pieces | an amino acid with sulfur; its S atoms hold the chains of keratin together (scales, claws, hair, nails) | +2 Attack, +2 Defence | 3 C, 1 N | the Master of the Era |

- **Twins again:** starch and cellulose are shown side by side when the second is met (chapter 2's chlorophyll and haem did this).
- **Calcium carbonate** is the chapter's bridge: the limestone of sea lilies, the shells that acid dissolves at the end, the lime that Sweden spreads on lakes made sour by acid rain (*kalkning*), and an eggshell in vinegar at home. The card says that the first amniote eggs were probably soft.
- Known from chapters 1–2 and useful again: chlorophyll, haem, urea, ozone, bone mineral, chitin, ATP and the rest.
- `data-check` checks every model against its formula as before (cysteine C₃H₇NO₂S, uric acid C₅H₄N₄O₃, pinene C₁₀H₁₆, CaCO₃; the coal ring is marked `licence: true` and checked as C₆H₆, the honest model of one ring).

## 8. The map

### 8.1 Size and layout

40 × 28 tiles (decision 11). The deep ocean (Panthalassa) is in the west, the Coal Swamp at the equator in the middle, the Central Pangaean Mountains (a ridge) and the Dry Upland in the east, the Southern Forest of Gondwana in the south with the ice sheet at its edge, and the Cold Sea in the south-west. A river comes from the Upland in the north-east, runs west through a gorge in the ridge and through the swamp, and meets the sea at the capital.

```
        0         1         2         3
        0123456789012345678901234567890123456789
     0  ########################################
     1  #DDDDDDDSSSSSSKKKKKKKKKKKKKK##UUUUUUUUU#
     2  #DDDDDDDSSSSSSKKKKKKKKKKKKKK##UUUUU~UUU#
     3  #DDDDDDDSSSSSSKKKKKKKKKKKKKK##UUUUU~UUU#
     4  #DDDDDDDSSSSSSKKKKKKKKKKKKKK##UUUUU~UUU#
     5  #DDD##DDSSSSSSKKKKKKKKKKKKKK##UUUUU~UUU#
     6  #DDDDDDDSSSSSSKKKKKKKK~~~=~~~~~~~=~~UUU#
     7  #DDDDDDDSSSSSSKKKKKKKK~KKKKK##UUUUUUUUU#
     8  #DDDDDDDSSSSSSKKKKKKKK~KKKKK##UUUUUUUUU#
     9  #DDDDDDDSSSSSSKKKKKKKK~KKKKK##UUUUUUUUU#
    10  #DDDDDDDSSSSSS~~~~=~~~~KKKKK##UUUUUUUUU#
    11  #DDDDDDDSSSSSSSKKKKKKKKKKKKK##UUU##UUUU#
    12  #DDDDDRRRRRRSSSCKKKKKKKKKKKK##UUUUUUUUU#
    13  #DDDDDRRRRRRSSSKKKKKKKKKKKKKUUUUUUUUUUU#
    14  #DDDDDRRRRRRSSKKKKKKKKKKKKKKUUUUUUUUUUU#
    15  #DDDDDRRRRRRSSKK#KKKKKKKKKKK##UUUUUU##U#
    16  #DDDDDRRRRRRSSKKKKKKKKKKKKKK##UUUUUUUUU#
    17  #DDDDDDDSSSSSSKKKKKKKKKKKKKK##UUUUUUUUU#
    18  #OOOOOOOOOOOOGKKKKKKKKKKKKKKGGGUUUUUUUU#
    19  #OOOOOOOOOOOOGGGGGGGGGGGGGGGGGGUUUUUUUU#
    20  #OOOOOOOOOOOOGGGGGGGGGGGGGGGGGGUUUUUUUU#
    21  #OOOOOOOOOOOOGGGGGGGGGGGGGGGGGGU##UUUUU#
    22  #OOOOOOOOOOOOGGGGGGG##GGGGGGGGGUUUUUUUU#
    23  #OOOOOOOOO#OOGGGGGGGGGGGGGGGGGGUUUUUUUU#
    24  #OOOOOOOOOOOOGGGGGGGGGGGGGGGGGGUUUUUUUU#
    25  #OOOOOOOOOOOOGGGIIIIIIIIIIIGGGGUUUUUUUU#
    26  #OOOOOOOOOOOIIIIIIIIIIIIIIIIIIIIUUUUUUU#
    27  ########################################

  K Coal Swamp   S Warm Shelf Sea   R Sea-lily Meadow   D Deep Ocean   O Cold Sea
  U Dry Upland   G Southern Forest   ~ river   = ford   I ice sheet   # rocks
  C the capital (a Coal Swamp tile with the harbour, 15,12)
```

- **Tile counts** (checked with a script on this grid): Coal Swamp 229 (+ the capital), Dry Upland 212, Southern Forest 117, Deep Ocean 107, Cold Sea 106, Warm Shelf 85, Sea-lily Meadow 30, river 27, fords 3, ice 31, rocks 172.
- **Realms, by a 4-way flood fill:** before pulse 1 the water realm (with the swamp, the fords and the capital) is one area of 588 tiles and the land realm one of 562. After pulse 1 the swamp is land: the water realm (sea, river, fords, the harbour) is still one area of 359 tiles, so a water army is never trapped; the land realm stays 562.
- **The river is a wall for land armies:** without the fords the land splits into the north-west swamp (102 tiles) and the rest (457). Ways across: the fords at 18,10 and 25,6 in the swamp and 33,6 in the Upland, or round the river's spring at 35,1. Flyers cross anywhere (decision 14).
- **The ridge** (x 28–29) has one land pass at rows 13–14 and the river's gorge at row 6 (water only).
- The capital at 15,12 touches the Warm Shelf (14,12), so water armies leave home by sea; the river mouth is two tiles north.

### 8.2 Objects (draft; checked against the grid: the right biome, no two on one tile, none on a river, ford, ice or rock)

| Kind | Id | Tile | Biome | Note |
|---|---|---|---|---|
| Capital | — | 15,12 | Coal Swamp | the harbour |
| Source | srcPeat | 17,13 | Swamp | Peat, no guard: the day 2 target |
| Source | srcMud | 24,15 | Swamp | Swamp Mud |
| Source | srcUp | 10,4 | Shelf | Upwelling |
| Source | srcLime | 8,14 | Meadow | Sea-lily Limestone |
| Source | srcPhos | 3,9 | Deep | Phosphorite |
| Source | srcColdUp | 6,21 | Cold Sea | Cold Upwelling |
| Source | srcRock | 34,9 | Upland | Weathered Rock |
| Source | srcLitter | 21,20 | South | Glossopteris Litter |
| Blueprint | bpCoal | 18,15 | Swamp | near, weak guard |
| Blueprint | bpStarch | 32,3 | Upland | guarded |
| Blueprint | bpLime | 10,16 | Meadow | guarded |
| Blueprint | bpUric | 36,19 | Upland | guarded |
| Blueprint | bpPinene | 25,23 | South | guarded |
| Site | siteSwamp1, siteSwamp2 | 19,4 · 25,16 | Swamp | rich; dry after pulse 1 (the card warns) |
| Site | siteShelf, siteMeadow | 11,2 · 7,13 | Shelf, Meadow | rich and doomed at the end |
| Site | siteDeep1, siteDeep2 | 3,3 · 3,15 | Deep | |
| Site | siteCold1, siteCold2 | 4,23 · 10,19 | Cold Sea | |
| Site | siteUp1, siteUp2 | 37,3 · 36,23 | Upland | far |
| Site | siteSouth1, siteSouth2 | 15,21 · 28,22 | South | |
| Lair | lair | 35,13 | Upland | the Great Inostrancevia stands at 35,14 |
| Fossil Bed | `bedSlots` | 20,7 · 26,12 · 15,17 | Swamp | Joggins: hollow stumps; hidden until the fossils point to it; each slot out of every guard's zone |
| Fossil | fos1 … fos5 | 24,3 · 21,16 · 15,7 · 12,9 · 18,23 | Swamp, Swamp, Swamp, Shelf, South | Meganeura, Arthropleura (a trackway), Lepidodendron bark, the Tully monster, a Glossopteris leaf |
| Lookout | look1 | 26,9 | Swamp | a Lepidodendron 40 m high (the 11b object) |
| Dwelling | dwRoach | 23,12 | Swamp | Roachoid Litter: roachoids each week (another kingdom's dwelling, decision 13) |
| Dwelling | dwFusu | 12,6 | Shelf | Fusulinid Shoal (kin of the Microworld) |
| Dwelling | dwGloss | in the South, by the shuffle | South | Glossopteris Grove (kin of Flora) |
| Gene Spring | spring1 | 30,20 | South | |
| Tide Pool | tide1 | 13,14 | Shelf | |
| Carcass | carcass1, carcass2 | 9,7 · 31,12 | Shelf, Upland | |
| Humus | hum1, hum2 | 16,4 · 23,21 | Swamp, South | |
| Volcanic fissure | vent | 37,1 | Upland | only a picture: pulse 2's show starts here (the Siberian Traps are far away; the card says so) |
| Hunter spawns | — | 2,2 · 2,25 (water); 38,25 · 38,8 (land) | | |

### 8.3 Guards (draft, Medium; × the difficulty; `nFor` per kingdom set by the bot in 12g)

| Ring | Guard | Tile | Army | Guards |
|---|---|---|---|---|
| Near | gCoal | 18,16 | 10 roachoids (alt: 8 Diplocaulus) | coal |
| | gUp | 10,5 | 8 Phillipsia | Upwelling |
| | gSwamp1 | 19,5 | 8 Diplocaulus | Swamp site 1 |
| | gFusu | 12,7 | 10 fusulinids | the Fusulinid Shoal |
| | gRoachDw | 23,13 | 12 roachoids (alt: 10 Diplocaulus) | the Roachoid Litter |
| Middle | gFord1 | 19,11 | 6 Eryops | the west ford |
| | gFord2 | 25,7 | 6 Eryops | the middle ford |
| | gMud | 24,16 | 8 Diplocaulus, 3 Eryops | Swamp Mud |
| | gSwamp2 | 26,17 | 6 Edaphosaurus | Swamp site 2 |
| | gLime | 8,15 | 3 sea lilies, 4 Pentremites | Sea-lily Limestone |
| | gMeadow | 7,14 | 6 Pentremites, 6 Phillipsia | Meadow site |
| | gLimeBp | 10,15 | 5 Orthacanthus | calcium carbonate |
| | gShelf | 11,3 | 10 Akmonistion (alt: 12 Phillipsia) | Shelf site |
| | gColdUp | 7,21 | 6 Orthacanthus | Cold Upwelling |
| | gCold2 | 10,20 | 12 fusulinids, 4 Stethacanthus | Cold Sea site 2 |
| | gSouth1 | 16,22 | 2 Glossopteris, 8 Lystrosaurus | South site 1 |
| | gLitter | 21,21 | 10 Lystrosaurus | Glossopteris Litter |
| Far | gDeep1 | 4,4 | 6 Stethacanthus | Deep site 1 |
| | gPhos | 3,10 | 5 Edestus (alt: 8 Orthacanthus) | Phosphorite |
| | gDeep2 | 3,16 | 4 Helicoprion (alt: 6 Stethacanthus) | Deep site 2 |
| | gCold1 | 4,22 | 6 Stethacanthus | Cold Sea site 1 |
| | gFord3 | 33,7 | 8 Varanops | the east ford |
| | gStarch | 32,4 | 8 Varanops | starch |
| | gRock | 34,10 | 4 Dimetrodon (alt: 10 Varanops) | Weathered Rock |
| | gUp1 | 37,4 | 12 Varanops | Upland site 1 |
| | gUp2 | 36,22 | 4 Dimetrodon, 6 Varanops (alt: 14 Varanops) | Upland site 2 |
| | gUric | 35,19 | 3 Pulmonoscorpius (alt: 10 Varanops) | uric acid |
| | gSouth2 | 28,23 | 3 Arthropleura (alt: 12 Lystrosaurus) | South site 2 |
| | gPinene | 25,24 | 2 Lepidodendron, 6 Medullosa (alt: 4 Glossopteris, 8 Lystrosaurus) | pinene |
| Boss | boss | 35,14 | 1 Great Inostrancevia | the Lair |

- **The reshuffle from the first build** (`shuffle`, [adventure.md](adventure.md) › The reshuffle): groups by kind and ring, as chapter 1 (the near swamp blueprint and source among 3 near slots; the guarded blueprints of the far ring among their slots; the sites of a biome swap with each other; the three `bedSlots`). The capital, the biomes, the river, the fords, the ridge, the Lair and the hunters' spawns never move. `map-check` checks 200 seeds as for chapter 1.
- **A guard in the swamp** can be fought by any army before pulse 1; after it only by a land army (or from the river, "in the shallows", chapter 2's rule).
- **Guards and pulse 1:** a guard that cannot live in the dried swamp (Eryops, Diplocaulus) dies at pulse 1, as chapter 2's reef guards did, and leaves what it guarded free. The threat card says so ("The fords open by themselves at pulse 1"): a reward for the child who waited, a lesson for the one who did not.

## 9. New mechanics, in the spirit of HMM3

### 9.1 Flora (HMM3: Rampart's Dendroids, a faction with its own play)

Section 6.5. The Spore Wind Leader; slow and rooted stacks; Thick Bark, Regrow, Seed Rain; Nests that make Sugar; forest that grows round its colonies, where Flora moves at cost 1 (HMM3's native terrain).

### 9.2 Flyers (HMM3: flying creatures, Angel Wings)

- **Battle:** `fly` moves over stacks and obstacles to any free hex in reach (as `jet`), and the field draws it a little higher with a shadow.
- **Map:** an army whose every stack has `fly` may pass river tiles and the river's gorge (`walkable`, one check); it never stops on one (the path's end is moved to the tile before). A mixed army walks. The Leader card says "flying army: crosses rivers".
- **Hunters:** the Meganeura hunter flies too; its arrow on the map may cross the river.

### 9.3 Terrain that changes (HMM3: terrain and its costs; here it changes in play)

- **The swamp dries** at pulse 1 (the biome's conditions; the picture: the water goes, ferns and seed plants come).
- **Forest grows** round Flora's colonies (6.5).
- **Fire weeks** burn patches into Burnt Ground for two weeks (7.2).
- **Coal Seams appear** where Peat Bogs stood (7.3).

### 9.4 A second town (HMM3: several towns)

- The **Town Hall** raises one settlement to a town (decision 12, 7.4): its own Nests 1–3, hiring there, a garrison with the town's rows. The capital stays the only place for Nests 4–5 and the Incubator.
- The goal line offers it after pulse 1 is a week away, when the capital's garrison has few dry-land creatures: "Build a second home in the Upland: it will not dry."

### 9.5 Small objects

- **Dwellings of other kingdoms** (decision 13): the Roachoid Litter, the Fusulinid Shoal, the Glossopteris Grove. A creature of another kingdom fights as a stranger (no comfort), as since session 10f.
- **Lookout tree:** a 40 m Lepidodendron (chapter 2's object).
- **Fallen trunk** (later, not in the first build): a scale-tree trunk that a land Leader can drop over the river for Sugar: a new ford. Chapter 2 deferred it too.

## 10. The catastrophe: the swamp dries, then the Great Dying

### 10.1 Two pulses

| | Explorer | Scientist | Expert |
|---|---|---|---|
| Pulse 1, "The forest breaks apart" (the Rainforest Collapse) | day 36 | day 29 | day 29 |
| Pulse 2, "The Great Dying" (the end-Permian), the end | day 64 | day 50 | day 50 |

- **Pulse 1.** The Coal Swamp becomes 🐾 ☀. In every colony there (the capital too) the stacks that do not live in 🐾 ☀ die: fish, amphibians, horseshoe crabs, the scale trees, Calamites, the tree ferns; a settlement below `SETTLE_MIN` is lost; **the capital is not lost before the end** (a new rule: `capitalSafeUntilEnd`), only its stacks. Swamp neutrals that cannot live there die. The capital's Algae Garden stops; each Peat Bog becomes a Coal Seam. A Leader whose army cannot breathe on its tile now moves to the nearest tile it can (as the end of chapter 1 does). The game goes on.
- **Pulse 2.** The Warm Shelf and the Sea-lily Meadow die (dead water, passable: `deadPassable`); the Cold Sea becomes 💧 ⚗; the Deep Ocean 💧 ⬇ ◌; the Southern Forest 🐾 ☀. Then the result.
- **The HUD:** "🌳 The forest breaks apart in: 9 days", then "🌋 The Great Dying in: 21 days". The survival counter counts for the end; before pulse 1 its list has a second part, "At the first pulse you lose: 12 Proterogyrinus in the capital".
- **Warnings:** from day 3 the mentor: "The swamp will dry. Your home needs animals that lay eggs with shells, or plants with seeds." 7 days and 1 day before each pulse. The stage hints `pulseWarn` and `pulseRisk` of chapter 2 are reused with this chapter's words.
- **"Await the catastrophe"** skips to the next pulse.

### 10.2 On the map

- **Pulse 1** (about 3 s): a dry brown front crosses the swamp from the east; the water pools shrink, the scale trees fall and turn grey, green fern clumps come; the banner "The swamp dries. The great forest breaks into islands."
- **Pulse 2** (about 4.5 s): a red glow at the fissure in the north-east, a grey haze moves west; the warm sea turns dark, the Cold Sea a sour yellow-green, the south dries; then each settlement's fate. The banner "The Great Dying! Volcanoes made the sea hot and sour." then "Life survived in N biomes."
- **The picture chain** (`cat.chain`): volcanoes → CO₂ and SO₂ in the air → a hot climate and acid rain → the sea gets warm and sour → shells dissolve, the deep loses its oxygen → most life dies. The line: "Many scientists think this is how it happened. Today CO₂ from burning coal and oil is making the sea a little more sour too."

### 10.3 Data (the style of `data/chapters.js`)

```js
  3: {
    name: 'Forests and Giants', era: [359, 252], eraName: 'Carboniferous – Permian', map: 'ch3', realms: true,
    cat: {
      name: 'The Great Dying', icon: '🌋', deadPassable: true, capitalCounts: true, capitalSafeUntilEnd: true, card: 'greatDying',
      days: { easy: 64, medium: 50, hard: 50 },
      changes: { coalSwamp: ['land', 'drought'], shelf3: null, crinoids: null, deepOcean: ['water', 'depth', 'stagnant'],
        coldSea: ['water', 'acid'], upland3: ['land', 'drought'], southForest: ['land', 'drought'] },
      pulses: [
        { name: 'The forest breaks apart', days: { easy: 36, medium: 29, hard: 29 }, changes: { coalSwamp: ['land', 'drought'] },
          banner: 'The swamp dries. The great forest breaks into islands.', card: 'rainforestCollapse', garden: { coalSwamp: 0 }, show: 'dry', peatToCoal: true },
        { name: 'The Great Dying', days: { easy: 64, medium: 50, hard: 50 },
          changes: { shelf3: null, crinoids: null, deepOcean: ['water', 'depth', 'stagnant'], coldSea: ['water', 'acid'], southForest: ['land', 'drought'] },
          banner: 'Volcanoes made the sea hot and sour.', card: 'greatDying', show: 'volcano', co2: 8 }
      ],
      chain: [{ pic: 'volcano', text: 'Volcanoes erupt' }, { pic: 'gas', text: 'CO₂ and SO₂ fill the air' }, { pic: 'heat', text: 'Hot climate, acid rain' },
        { pic: 'sourSea', text: 'The sea gets warm and sour' }, { pic: 'shell', text: 'Shells dissolve, the deep loses its oxygen' }, { pic: 'dying', text: 'Most life dies' }],
      chainNote: 'Many scientists think this is how it happened. Today CO₂ from burning coal and oil is making the sea a little more sour too.',
      why: 'The end-Permian extinction: huge volcanoes in Siberia warm the climate and make the sea sour and short of oxygen.',
      fact: 'In the Great Dying about 8 or 9 of every 10 kinds of sea animals died out: the worst extinction ever.'
    },
    K: { easy: 2, medium: 3, hard: 3 },
    o2Start: 21, o2Need: { 4: 23, 5: 25 }, co2Start: 2,
    boss: 'greatInostrancevia',
    hunters: [{ u: 'orthacanthus', n: 6, notFor: ['flora'] }, { u: 'varanops', n: 8, notFor: ['flora'] },
      { u: 'meganeura', n: 4, notFor: ['micro', 'flora'] }, { u: 'edaphosaurus', n: 6, for: ['flora'] }],
    kingdoms: ['arthropods', 'sea', 'micro', 'flora'],
    start: { stock: { C: 90, N: 25, P: 6, sugar: 30, protein: 30, dna: 2 }, buildings: { centre: 1, garden: 1, meadow: 1, protein: 1, nest1: 1, nest2: 1 }, leaderLevel: 2 },
    legacy: { from: 2, known: ['glucose', 'glycine', 'nucleotide', 'water', 'cellulose', 'lignin'] },
    opens: { incubator: { centre: 1 } }
  }
```

`ERAS[2]` already names chapter 3 ("Forests and Giants", 🌋, "the forests"); the Earth screen's locked card becomes a real one.

## 11. Difficulty

| | Explorer | Scientist | Expert |
|---|---|---|---|
| Days before pulse 1 / the end | 36 / 64 | 29 / 50 | 29 / 50 |
| Biomes with life needed (K) | 2 | 3 | 3 |
| Neutrals' strength | × 0.7 | × 1 | × 1.2 |
| Starting atoms and molecules | × 1.5 | × 1 | × 0.7 |
| Hunters | 1 | 2 | 3 |
| Fire weeks | never | from 30 % O₂ | from 30 % O₂ |
| Undo the last move | yes | yes | no |

- **The intended ways to win.** Explorer: the capital with egg-layers or seed plants, and the Upland. Scientist: the capital, the Upland or the South, and the Deep or the Cold Sea. Expert: the same against stronger guards, with less carbon to spare for the bog.
- **Targets for the bot:** as chapters 1–2 (good 70–90 % Medium and 25–50 % Hard per kingdom, decent 20–50 % Medium, lazy and passive 0 %), now for four kingdoms.

## 12. What the chapter teaches

### 12.1 Lgr22

| Curriculum (Lgr22) | Where in chapter 3 |
|---|---|
| **Kemi 4–6:** fossil and renewable fuels (*fossila och förnybara bränslen*) | coal is buried forest; the Peat Bog; Coal Seams; the card "Coal today" (HYBRIT) |
| **Kemi 4–6:** combustion as a chemical reaction | fire needs oxygen; fire weeks; charcoal |
| **Kemi 4–6:** acidic and basic substances | the sour sea; calcium carbonate and acid; *kalkning* of Swedish lakes; the egg in vinegar |
| **Kemi 4–6:** the properties of air | O₂ above today's; the CO₂ bar; SO₂ in the chain |
| **Kemi 4–6:** what food is made of | starch and cellulose: the same sugar, one we can eat (the iodine test at home) |
| **Kemi 4–6:** simple particle models | coal, starch, CaCO₃, uric acid, pinene, cysteine by hand; the first S atom |
| **Kemi 7–9:** the carbon cycle; the climate | carbon from the air into wood, peat, coal, and back by burning; the volcanoes' CO₂ |
| **Bio 4–6:** what life is and evolution | the seed and the egg as new forms; Dimetrodon closer to us than to dinosaurs |
| **Bio 4–6:** adaptations to the environment | ☀ for seeds and eggs; tracheae and size; ⚗ and shells |
| **Bio 4–6:** life cycles of plants and animals | spore → small plant → swimming sperm, against seed and pollen; frog eggs in water against a shelled egg |
| **Bio 4–6:** how organisms are grouped | mosses, horsetails, clubmosses, ferns, seed plants (the school's plant groups); insects, myriapods, arachnids; amphibians, reptiles, synapsids |
| **Bio 4–6:** photosynthesis and respiration | the Seed Meadow; O₂ made and used; insects breathing through tubes |
| **Bio 4–6:** people's effect on nature | burning fossil fuel; the sea getting more acidic today; acid rain and lime in Sweden |
| **Bio 7–9:** ecosystems, mass extinctions | the Rainforest Collapse; the Great Dying; who survives and why (small, many, burrowing, living fossils) |
| **Geografi 4–6** (a bonus) | Pangaea; Glossopteris on five continents; the ice at the South Pole |

Check against the current Skolverket text before translating, as [learning.md](learning.md) says.

### 12.2 New atlas cards (hand-written; creature, molecule, biome and source cards come from the data)

| Card | Opens when | One-line fact |
|---|---|---|
| The air of the giants | the chapter starts | 300 million years ago the air had about 30 % oxygen. Today it has 21 %. |
| Why were insects giants? | the first Arthropleura or Meganeura | Insects breathe through tubes. Rich air let big bodies get enough oxygen. Scientists still argue if that was the only reason. |
| The first flyers | the first flying stack | Insects flew 100 million years before anything else. |
| Griffinfly, not dragonfly | the first Meganeura | Meganeura was a relative of dragonflies, with wings as long as your arm. |
| Arthropleura | the first Arthropleura | As long as a car, and it ate plants. Its head was found only in 2024. |
| Scale trees | the first Lepidodendron or the Swamp | Trees 40 m high made mostly of bark, with a pattern like a snake's skin. |
| Horsetails then and now | the first Calamites | The horsetails in a Swedish ditch are small relatives of trees as tall as a house. |
| A seed: a baby with a packed lunch | the first Medullosa or the Seed Meadow | A seed carries a baby plant, its food and a coat. It does not need wet ground. |
| Spores need water | the first tree fern | A fern's sperm must swim. That is why ferns like wet places. |
| The egg with a shell | the first Hylonomus | Inside the egg is a little pond. The egg can be laid on dry land. |
| A seed and an egg | the second of the two | Two ways to carry water with your baby: plants found one, animals the other. |
| What eggs were like | the calcium carbonate molecule | No egg of the first reptiles is known. They were probably soft, like a lizard's. |
| Reptiles in a tree stump | the fossil bed | At Joggins the first reptiles were found inside hollow stumps of scale trees. |
| Not a dinosaur | the first Dimetrodon | Dimetrodon is closer to you than to any dinosaur. Scientists argue what its sail was for. |
| Synapsids, our far family | the first Ophiacodon | Mammals, and you, come from this side of the family tree. |
| Coal is buried forest | the coal molecule or a Peat Bog | Dead trees fell into swamp water, did not rot, and were pressed into coal. |
| Wood that nothing could rot? | the first white-rot fungus or the second Peat Bog | Maybe the fungi that eat wood came late. Maybe the swamps just sank fast. Scientists argue. |
| Peat in Sweden | the first Peat Bog | Swedish mires grow peat today: the first step to coal. |
| Coal today | the first Coal Seam | Burning coal puts back in a few hundred years the carbon swamps buried over millions. |
| Steel without coal | the result | At Luleå, steel is now made with hydrogen instead of coal. |
| Too much oxygen burns | the first fire week | Above about 30 % oxygen even wet plants burn. Fire kept oxygen from going higher. |
| Charcoal in the rocks | the first Charcoal | Charcoal in old rocks tells scientists how much oxygen the air had. |
| Pangaea | the Southern Forest | All the continents were joined in one, Pangaea. |
| Glossopteris and Wegener | the Glossopteris fossil | The same leaves on five continents: a clue that they were once one. |
| The ice at the South Pole | the Cold Sea | While the swamps grew at the equator, ice covered the south. |
| The forest breaks apart | pulse 1 | The climate got drier. The great swamps broke into islands, and egg-layers and seed plants won. |
| The Great Dying | pulse 2 | The worst extinction of all: most life of the sea and much on land died. |
| A sour sea | pulse 2 or the calcium carbonate molecule | CO₂ makes water sour. Sour water dissolves shells of limestone. |
| Lime for Swedish lakes | the calcium carbonate molecule | Sweden spreads lime on lakes made sour by acid rain. |
| Starch and cellulose | the second of them | Both are glucose chains. We can eat starch, but not cellulose. |
| Survivors | the result | Horseshoe crabs, nautiluses, microbes: the small, the many and the hidden got through. |
| The last trilobites | the first Phillipsia beaten, or the result | After 270 million years the last trilobites died in the Great Dying. |
| Fossils: Meganeura, Arthropleura, Lepidodendron, Tully monster, Glossopteris | each fossil | one card each, as chapters 1–2 |

At home, with an adult: an egg in vinegar for two days (the shell goes, the egg stays: acid dissolves calcium carbonate); a drop of iodine on a potato and on a paper towel (starch turns blue-black, cellulose does not); a pine cone and a fern leaf side by side (seeds and spores); a glass of fizzy water with chalk (CO₂ makes water sour).

### 12.3 Tutorial, mentors, quests

- **The goal line of chapter 3** (`TUTORIAL_CH3`): the Peat source → the coal blueprint → (Flora: the first forest grows) → the second Leader → the egg or the seed (by kingdom: evolve Proterogyrinus into Hylonomus; hire Pulmonoscorpius; the lichen; Medullosa) → **8 of them into the capital before pulse 1** → the first site in the Upland or the South → the Town Hall → before the end: "your Cold Sea settlers need ⚗" → count the biomes still to settle.
- **New stage hints:** the first fire week, the Peat Bog's choice, the first flyer, the first Flora battle (plants that do not move), pulse 1 a week ahead (the capital's wet creatures), the town.
- **Mentors:** Dr. Ada Ammon about Hylonomus, Joggins and fossils; Professor Otto Oxy about oxygen, fire and giant insects; Dr. Mira Micro about fungi, peat and the microbes that survived; Dr. Leo Lava about volcanoes, CO₂ and the sour sea.
- **Quest kinds added:** "Bury 30 C in a Peat Bog", "Fly a stack over the river", "Grow 3 forest tiles" (Flora), "Put 8 egg-layers or seed plants into the capital". **Quiz:** about 20 new questions from the cards above.

## 13. What the bot must learn

1. **Flora:** settle with plants (rooted stacks stay in garrisons), use the Sugar of its Nests, let the auto battle play rooted stacks; `battle-check` covers whole Flora armies.
2. **Pulse 1:** keep `SETTLE_MIN` creatures of 🐾 ☀ in the capital before pulse 1 (the egg or the seed first in the building plan); settle the swamp only with them; fight a swamp guard only if it does not die at pulse 1 by itself.
3. **The O₂ lever:** build a Peat Bog when a Nest waits for O₂ and C is spare; pause it when C is short; never go above 30 % on purpose.
4. **Fire weeks:** move Leaders out of the marked patch; do not found a colony there that week.
5. **Two-step biomes:** for the South (❄ then ☀) and the Cold Sea (❄ then ⚗) open the environment variant before the end.
6. **Flyers:** use the river crossing in its path.
7. **The town:** raise one settlement when the capital loses its wet creatures.
8. **Profiles** as before plus **swampy**: a player who never leaves the swamp and never evolves the egg. It must lose on every difficulty, and the game must have told it why before pulse 1.

`docs/balance.md` gets a chapter 3 part with the same tables, four kingdoms.

## 14. Build plan (sessions)

Each session is the size of a past one, ends playable, runs the checks of [tech.md](tech.md); chapters 1 and 2 stay as they are after every session (their checks and bot tables do not change).

| Session | What | Checks at its end |
|---|---|---|
| **12a. Data and the frame** | `CHAPTERS[3]`, `MAPS.ch3` with `legend`, `shuffle` and `bedSlots`; `lines[3]` of the three old kingdoms; the units, biomes, conditions (⚗ `acid`, Acid Resistance), sources; the capital harbour; the legacy from chapter 2; the Earth screen opens chapter 3; `Shift+3`; the schematic colours of the new biomes and the ice | `data-check` (era 359–252, the reach table of 5.2 incl. Flora's data, every unit has a realm), `map-check` on all three maps (both realms connected before and after pulse 1, 200 seeds), chapters 1–2 bot tables unchanged |
| **12b. Flora** | the 4th kingdom: `KINGDOMS.flora`, its line, the Spore Wind Leader, the kingdom trait (Nests' Sugar, forest grows, native terrain), the instincts, the traits `regrow`, `fallingTrunk`, `resinHeal`; four kingdom cards on the start screen; the plant silhouettes | `battle-check` (each trait; Flora against every guard tier; 2000 random battles with Flora that all end; auto = quick), `ui-check` (four cards at 740 × 360 and 873 × 393 in three languages), `newbie-check` days 1–7 for Flora |
| **12c. Air and carbon** | O₂ from 21 %, `o2Need`, the unit `o2` of the giants; the Peat Bog and Coal Seams; fire weeks, Burnt Ground, Charcoal; the CO₂ bar; the Seed Meadow; the blueprints of 7.5 with their ready parts; `rotWood` | `economy-check --ch3` (O₂ 23 % by week 3 and 25 % by week 4 on Medium; the bog's choice in numbers), `blueprint-check` (≤ 8 places, both modes), `data-check` formulas |
| **12d. Creatures, battle and the map's new things** | the other lines' new traits (`fly`, `sail`) and silhouettes; the wild ones and the Great Inostrancevia; battle fields of the new biomes; flyers over the river on the map; the dwellings of other kingdoms; the Town Hall | `battle-check` (each trait, 2000 random battles of chapter 3, auto = quick), `evolution-check` (flyer paths, the harbour, the town's hiring), `ui-check` |
| **12e. The catastrophe in two pulses** | pulse 1 (the swamp dries, `capitalSafeUntilEnd`, Leaders moved off tiles they cannot breathe on, peat to coal), pulse 2 (⚗, the deep ◌, the dead sea), the shows, the picture chain, the Joggins bed and ★★★ | `chapter-check` for chapter 3 (each pulse changes what the data says; the capital's fate; the guards that die at pulse 1), `overlap-shots` of the new windows |
| **12f. Learning and the three languages** | the atlas cards of 12.2; the goal line and hints of 12.3; quests and quiz; the mentors' lines; Russian and Swedish for every new text (the Swedish plant group names of school: *mossor, fräkenväxter, lummerväxter, ormbunkar, fröväxter*) | `i18n-check`, `quests-check --ch3`, `newbie-check` (the goal line leads each of the four kingdoms to the egg or the seed at home before pulse 1 on Easy), texts read at 873 × 393 |
| **12g. The bot and the balance** | the bot of 13; `docs/balance.md` for chapter 3; guards (`nFor`), days, prices and O₂ rates tuned; Flora's O₂ (with a Peat Bog kept all game it reaches the 30 % fire risk on day 48, after pulse 1: `economy-check` prints it as a NOTE since the merge of 12b and 12c; done: "12g as built"); `mistakes-check --ch 3` (no dry-land creatures at home before pulse 1, a colony in the swamp of wet creatures, the bog that ate all the C, a colony in a fire patch, no ⚗ in the Cold Sea) | the bot table inside its ranges for four kingdoms; every mistake winnable on Easy or explained |
| **12h. Playtest and the gallery** | a playtest with real taps of Flora and one other kingdom through pulse 1; the UI sweep; READMEs in three languages; the gallery card; `sw-build`, versions | `overlap-shots` with 0 problems, `sound-check`, the run order of [tech.md](tech.md) |

- **The order can stop early.** After 12c the chapter can be walked and built in; after 12e it can be won and lost.
- **Risk 1: Flora.** A kingdom that does not move can be dull or unfair in battle. So 12b ends with a short real-tap test of Flora battles only (three guards of each ring), before anything else builds on it.
- **Risk 2: the balance of chapter 2 is not done yet** (its NOTE lines: the good profile plays worse than the decent one). Chapter 3's bot builds on chapter 2's; fix that first, before 12g.
- **Not in these sessions:** the fallen trunk, a neutral town of another kingdom, Reptiles as a kingdom (chapter 4), real graphics.
- **12d as built** (where it differs from this draft). (1) **Flyers in battle** (`fly`: Meganeura, Stenodictya; `overFlies(s)` in sim/battle.js = `jet` or `fly`): `reachOf` passes over stacks and obstacles to any free hex in reach, never landing on a taken hex or an obstacle; the AI (`distToEnemies`) counts the same way. The field lifts a flyer by a fifth of a hex over a dark shadow. The panel says "fly" for a flyer ("… or a green hex to fly there over anything in the way", the move's button "Fly", "Too far: … flies {n} hexes a turn", "A flyer passes over this, but cannot land on it."); the others keep "swim". (2) **Sail** (`sail`, Dimetrodon): +`SAIL_SPEED` = 1 Speed in round 1 only, for both sides (`speedOf`). The other new trait names of 6.6 stay names (`rotWood` and O₂ are 12c's). (3) **Flyers on the map** (sim/realms.js `armyFlies`, `riverTile` = a biome with the `flow` pattern, the river and its gorge; `flyOnly(army, x, y)` = a river tile the army cannot breathe on, crossed only because every stack flies). sim/path.js: such a tile costs no travel penalty, is walkable for a flying army only, is never a path's end (a path to it ends on the bank before; trailing river steps are dropped) and never a neutral's goal; **a day never ends over the water**: when the crossing and its landing do not fit in today's move points but fit in a full day, the crossing starts the next day (a crossing longer than a full day is not cut). `pathToward` (the tutorial's ways) never goes over the river. A mixed army walks (by the fords). The Leader card says "Flying army: crosses rivers. It never stops over the water." (4) **The Meganeura hunter flies** (`hunterFree` lets it over the river; `hunterPlan` never ends a night on it). On Medium it does not come out (chapter 3 has `DIFFICULTY.hunters` = 2 of Orthacanthus, Varanops, Meganeura); evolution-check builds one by hand. (5) **Silhouettes**: `SHAPE_LIKE` is empty; art/units.js `CH3_ANIMALS` draws the horseshoe crab, the roach, Stenodictya and the griffinfly (two pairs of veined wings), Arthropleura, the nautilus, a lizard (Hylonomus, Petrolacosaurus), the synapsid (Varanops, Edaphosaurus) and Dimetrodon with its sail, Helicoprion's tooth whorl, the eel shark, Diplocaulus' boomerang head, the Tully monster, the dicynodont, the gorgonopsian (Inostrancevia), the bracket fungus. `data-check` asks a drawing for every `UNITS[].shape`. (6) **The wild ones and the Great Inostrancevia** stand on the map as 12a placed them (8.3's Medium numbers, `nFor` is 12g's): 29 guards (5 near, 12 middle, 12 far) and the boss on its lair at 35,14; battle-check checks them and auto = quick on five of them. (7) **Battle fields** (`BATTLE_OBSTACLES`): Coal Swamp 3–5 (stumps of scale trees and pools), Shelf 0–2, Crinoid Meadows 4–6 (sea lily stalks), Deep Ocean 1–3, Cold Sea 1–3 (floes), Upland 2–4 (conifers and lichen rocks), South 3–5 (Glossopteris); every field stays open (battle-check). (8) **Dwellings of other kingdoms** work as every dwelling: a stranger joins without comfort. `canHireAt` refuses a creature of the other realm that could not leave the tile with the army ("{unit} cannot travel with this army: they live in another realm …", the way out: another Leader, or the Incubator). (9) **The Town Hall** (`BUILDINGS.townHall`: `settlement`, `onlySettlement`, `fromChapter: 3`, one level, 30 Sugar + 80 C, `opens: { capitalCentre: 2 }`): it makes one settlement a town (`TOWNS_MAX` = 1; `isTown`, `towns`). A town builds Nests 1–3 and the Protein Factory (`town: true`) besides the settlement's buildings; its Nests grow as fast as the capital's (a settlement's grow half); its levels follow the capital's Colony Centre; Nests 4–5 and the Incubator stay the capital's. Hiring in the town and its garrison work as in any colony. Refusals with a way out: in the capital ("The Town Hall stands in a settlement …": the nearest settlement's Town Hall, else the nearest free site); a second town ("You have a town already, in the {biome} …": that town); the capital's Centre below 2 (the capital's Centre); a town's Nest 4 or Incubator ("A town builds Nests 1–3; the {b} stands only in the capital.": that building in the capital); a settlement's Nest 3 ("… build the Town Hall here to make it a town."); chapters 1–2: "A settlement becomes a town from chapter {n} on." (a `later` refusal). The colony's name says Capital, Town or Settlement; the Town Hall's tile stands under "Creatures" beside the Nests it opens (a settlement's Centre has no room for a third tile at 740 × 360), so a town shows its three Nests and the Town Hall in four wider columns. The Town Hall's card: "A second home", the price, "Level 4 and 5 creatures and new Leaders hatch only in the capital.", a fact about eggs and seeds on dry land; once built it says so and opens the town's next Nest. Not in 12d: the goal line's "Build a second home in the Upland" (12f), the bot's town (12g).
- **12b as built** (where it differs from this draft). (1) **Flora is playable in chapter 3** (`CHAPTERS[3].kingdoms` has it; `chapterKingdoms(n)` lists a chapter's playable kingdoms: chapter 1's three, and a later kingdom from the chapter its `lines` begin in; the start screen of chapter 1 still shows three). Its start army is the line's base forms as for every kingdom: 20 Chara (water) go with the Leader, 8 horsetails (land) wait in the capital's garrison (the realm rule of 11a). Its hunter is the Edaphosaurus only (`for: ['flora']`), so Flora meets one hunter on every difficulty. (2) **The kingdom trait**: `trait: { nestSugar: 2, forest: true }` — each Nest of a living colony makes 2 Sugar a day per level (`nestSugar()`, added to the day's Sugar like a stromatolite's; the Nest card says "Photosynthesis: this Nest makes +2 Sugar a day"; with it there is no Sugar floor); **forest grows** one tile a week round each colony (`growForest` at the week's start: ring 1, then ring 2; passable tiles with no 💧, no colony, not the river or a ford; `G.forest`, drawn as three young trees on the tile); a Flora army pays `NATIVE_MOVE` = 1 on forest and on swamp tiles (before the travel penalty of a stack that cannot live there). No toast or quest says it yet (12f: the goal line's "the first forest grows", the quest "Grow 3 forest tiles"). (3) **The Leader**: the Spore Wind is drawn as every Leader's flag, with a leaf as its emblem and a swirl of four spores blowing from it; its names are winds (Zephyr, Mistral, Monsoon, Sirocco, Bora, Foehn, Breeze, Passat; RU and SV spell them their way). The atlas card "Plants never walk" is 12f's. (4) **The instincts**: Thick Bark (2 Sugar, +100 % Defence until its own turn), Regrow (`regrowRoots`, 4: 20 + 6 × Instinct Health), Seed Rain (6: 5 + 2 × Instinct mosses on a free hex next to one of your stacks; they act from the next round, do not join the army and are not counted in its losses, as a stromatolite's bacteria). (5) **Battle**: [battle.md](battle.md) › "Flora: rooted and slow stacks" — rooted stacks and their words, the **standoff** (a battle where nobody can reach anybody ends at the next round: both keep their survivors, the Leader keeps its army, no experience; the fight card refuses rooted against rooted with the capital as the way out), the falling trunk (2 hexes, one tree's Health each, towards the feller), regrow, resin, spore and seed shots (`shotWord`). Flora against chapter 3's guards (battle-check, three armies × 3 seeds): the base-form army wins every near and middle guard and 83 % of the far ones, the developed one 92 % of the far ones; the boss is never beaten; none of 279 battles and none of 2000 random Flora battles reach the round limit. (6) **The plant silhouettes** (art/units.js `CH3_PLANTS`): stonewort, moss (a cushion), horsetail, Calamites, tree fern, seed fern (with plum seeds), scale tree (leaf scars and roots on the floor), Cordaites, conifer (Walchia), Glossopteris; a trunk is brown, the crown the body's colour (Flora green, a wild one lilac). (7) **The start card** of chapter 3 shows the four kingdoms and, under them, the picked kingdom's trait in one line (`Txt.kingdomTrait`, also the start screen's cards). (8) **Fixes on the way**: chapter 3's capital stands in the swamp, so the Roots refusal ("Roots grow only in a land colony: settle a site on land first.") now has a way out (the nearest free site on land) and no longer names chapter 2's biomes; `newbie-check` runs Flora in chapter 3 (three difficulties, days 1–14, every refusal of days 1–7 with a way out that works; chapter 3 has no goal line until 12f). Not in 12b: the hint of the first Flora battle, the atlas cards and quests of Flora (12f), the bot for Flora (12g).
- **12a as built** (where it differs from this draft). (1) `CHAPTERS[3]` is 10.3 with three changes: the catastrophe's `cat.name` is "Great Dying" (the old lines say "the {cat}"; the last pulse's name is "The Great Dying"); pulse 1 has no `garden` field yet (an object there would make the garden's multiplier NaN; 12e reads it); the catastrophe and its pulses have no atlas `card` yet (`chapter-check` wants a card that exists: 12f writes greatDying and rainforestCollapse and puts them back); `kingdoms` are the three old ones (Flora is 12b). `legacy: { from: 2, known: [glucose, glycine, nucleotide, water, cellulose, lignin], mol: 'boneMineral' }`: `chapterLegacy` takes the chapter's `legacy.mol` for ★★★ (chapter 2's Master molecule), else `LEGACY_STARS[n].mol`. A hunter may have `for: [kingdom]` (Edaphosaurus `for: ['flora']`; `newGame` filters it like `notFor`). (2) The units of 6.6 with these number changes, all asked by `data-check`: the roachoid costs 2 / 2 (Stenodictya 2.6 = × `DEV_COST_MULT`), the white-rot fungus costs the root fungus × 1.3, Medullosa keeps the tree fern's ◌ (a developed form keeps its base's tolerances). Two rules of `data-check` changed for chapter 3: a creature may ask more O₂ than the chapter's `o2Need` (the giants' own `o2`), and Flora has no O₂ threshold, like the Microworld; a developed form of an earlier chapter may be a later chapter's base (the root fungus). Thick Bark (`thickBark`, a combat variant, +3 Defence) is a new adaptation; the new traits (`fly`, `sail`, `regrow`, `fallingTrunk`, `resinHeal`, `rotWood`) are names only until 12b–12d. Flora (`KINGDOMS.flora`, `chapter: 3`, `lines[3]`) and its 10 creatures are data only: not playable, not on the start card. (3) The biomes are 5.2 as data (`chapter: 3`, no letter: the map's `legend`) with ⚗ `acid` (Acid Resistance) as a condition; the renderer draws the new patterns (`drawLand3`: scale trees, sea-lily stalks, tongue-leaf trees, ice; the Deep Ocean's light dots like the Depths). (4) **The capital harbour** is `capital.harbour` on the map: `tileRealm` of the capital's own tile is empty (`harbourAt` in sim/realms.js), so both realms stand there all chapter, also after pulse 1 dries the swamp. (5) The map is 8.1's grid with 8.2–8.3's objects and guards (own-kingdom armies have their `alt`), the Joggins bed at 20,7 (`bedSlots` 20,7 · 26,12 · 15,17), 19 `shuffle` groups; the blueprints of the chapter's new molecules (coal, starch, uric acid, pinene …) are off the map until 12c (their guards stand). The new sources (Peat, Crinoid Limestone, Cold Upwelling, Glossopteris Litter) and dwellings (Roachoid Litter, Fusulinid Shoal, Glossopteris Grove) are data. (6) The Earth screen opens chapter 3 when chapter 2 has a star ("Play chapter 3"; a locked teaser before); the start card has the intro, the line of what is known and a line "This chapter is still being built: you can walk its map and build in it, but it cannot be won yet." `Shift+3` starts it. (7) The new silhouettes borrow chapter 1–2 shapes (`SHAPE_LIKE`: the horseshoe crab → crab, the insects → springtail, the four-legged → tetrapod, the trees → trunk …) until 12d. ⚗ has its own mono icon (tools/icons/mono.js). (8) Checks: `data-check` prints the reach table of every chapter with realms (a biome counts if a form lives in its final conditions and in its conditions at some stage before the end); `map-check` has its guard tiers, first and next needs per map, and checks the realms again after pulse 1 (water 588 → 359 tiles, land 562). (9) Inostrancevia's range in 3.1 is right: Kammerer et al. 2023 (*Current Biology*) described Inostrancevia from the Karoo Basin of South Africa. Not in 12a: anything that makes the chapter winnable (12e), the O₂ and carbon play (12c), Flora (12b), the new traits and shapes (12d), the bot (12g).
- **12c as built** (where it differs from 7.2–7.5 and 14). (1) **Rotting** (new): each week dead plants that are not buried take back `o2Rot` = 5 % of the O₂ above `o2Start` (`rotWeek` in sim/air.js; the air card's row "Dead plants rot at the end of the week"). Without it the bog would not matter; with it plants alone still climb, but slower. (2) **The numbers** (`economy-check --ch3`, Medium, the capital's plan of each kingdom): O₂ 23 % on day 20–21 with plants only, 18 with a Peat Bog; 25 % on day 30–32 / 26–29; 27 % on day 42–46 with plants only; 28 % is not reached in 49 days. So "25 % by week 4" holds only with a bog (the Arthropods on day 29); 12g tunes it with the bot. The bog buries 156–180 C before pulse 1 (+1.6–1.8 % O₂), then a Coal Seam of 16 C a day. CO₂: `co2PerSugar` 0.0015 (chapter 2's rate would hit the floor in week 3), `CO2_PER_BURIED` 0.001, floor `co2Min` 1; × 1.3–1.4 after 7 weeks. (3) **Fire weeks** follow decision 8, "a week ahead": a fire week is announced at a week's start (O₂ ≥ 30 %, not on Easy) and burns at the next week's start, **only if the air still has 30 %** — so pausing the bogs is a real way out. Not on day 4 of the week: a child who plays two days a week must still see the warning in time. The warning is **first** in the week's pop-up, with the ways out that apply (move the Leaders out, keep a Leader in a colony inside as a firebreak, pause the Peat Bogs) and one button, "Show on the map"; the map draws the patch (orange, dashed edge, a flame and "7 d") **with the layers off too**, not only in the Danger layer. The patch is a swamp or forest round a seen tile, its centre never within `FIRE_RADIUS` + 1 of the capital (the capital never burns); the random pick is a hash of `G.seed` (`fireRand`), so a fire never changes the game's own random numbers. A Leader standing in a colony keeps its plants (a firebreak); other Leaders are moved to the nearest tile outside where their army breathes. Burnt Ground: move cost 1 for 14 days. Each fire leaves 2 Charcoal (10 C, like Humus, × the white-rot fungus). (4) **The Peat Bog** runs after the night's processes and takes what is left up to `PEAT_C` (the molecules first); it is a building in a Coal Swamp colony (the capital too), never in a drought. A Nest refused for want of O₂ in chapter 3 points to the bog (`o2Way`: build it, assemble coal, or start it again). The Coal Seam comes from pulse 1's `peatToCoal` (`pulseAir`, called by sim/chapter.js `pulse`; 12e plays the pulse); pulse 2's `co2: 8` sets the bar. (5) **The Seed Meadow** is the Meadow's level 4 (`levelOpens[4]` starch): 14 Sugar a day, half a Water for each (`water` per level), twice the O₂, +5 C litter. A level whose blueprint is not in the chapter is not offered (`topLevel`), so chapter 2's Meadow still stops at 3. (6) **The blueprints** are on the map at 12a's guarded places (coal 18,15; starch 32,3; calcium carbonate 10,16; uric acid 36,19; pinene 25,23); cysteine is the Master of the Era's (its reward is 12e's). Coal: 6 C + 6 H (12 atoms, the H by "all"). Starch: two ready glucose rings + the O that joins them. Uric acid: the rings ready, N₄H₄ open. Pinene: the ring ready, the bridge C₄H₉ open (not "3 C and 1 C"). Cysteine and calcium carbonate are placed whole (7 and 5 heavy atoms). In Advanced, S and Ca are **big atoms**: their places are drawn larger and refuse a small atom of the same valence ("This place is for a big atom") — else O and S (both 2 bonds) could swap and `data-check` forbids two open atoms of one valence (`asmBig`). The bonuses: calcium carbonate `tolerate: 'acid'`, uric acid `landMove` +1 (leaderMaxMp), pinene `resin` (enemy arthropods −1 Speed, `resinSlow` in makeBattle), cysteine +2 / +2. (7) `rotWood` is `rotMult`: × 2 on Peat, litter, Humus and Charcoal within 4 tiles of a colony with the white-rot fungus in its garrison. (8) Not in 12c: the starch / cellulose twins view and the atlas cards (12f), the fire mark of the Danger layer itself, the Master's cysteine reward (12e), the bot's use of the bog and the fire (12g).
- **12e as built** (where it differs from 10 and 5.3). (1) **Pulse 1** plays 10.1: the swamp becomes 🐾 ☀; in every colony there the stacks that cannot live in it die; a settlement below `SETTLE_MIN` is lost; the capital is never lost at a pulse before the end (`capitalSafeUntilEnd`: its record is `safe`, its line in the pulse window is yellow, "The capital stands until the end, but then it needs 8 creatures that can live there"), only its stacks. **The swamp's wild groups** die by a new pulse field, `wilds: true` (each stack of a group on a tile the pulse changes that cannot live there dies; a group with none left is gone): on the map that is 6 guards (the two roachoid guards, both Diplocaulus guards, both Eryops ford guards), so the coal blueprint, a swamp site, the Roachoid Litter and the Swamp Mud are free after pulse 1; the Edaphosaurus guard (🐾 ☀) stays. A field and not a rule for all pulses, because chapter 2's pulse 1 adds ◌ to the Shelf Sea and its Master of the Era must live on there. **A Leader** whose army cannot breathe on its tile (a water army in the dried swamp) moves to the nearest free tile where it breathes (`breathFree`; the capital, a harbour, when nothing is nearer); its soft conditions do not move it. The Peat Bogs become Coal Seams (12c's `pulseAir`); `garden: { coalSwamp: 0 }` is back in the data and read by `gardenMult(biome)` (a pulse's `garden` is a number for all water gardens, as chapter 2's 0.5, or an object by biome); the swamp's gardens already stopped by the realm rule (a water process in a land colony), so the pulse window says it in words ("The Coal Swamp is dry: its Algae Gardens make nothing now."), and the garden card keeps its realm line with the way out (the Plant Meadow) (2) **Pulse 2** is the end (`catastrophe`): it now plays the last pulse's air too (`co2: 8` on the CO₂ bar; chapter 2's end has no air fields). (3) **The HUD and the warnings**: a pulse may have its own `icon` (🌳 the forest breaks apart, 🌋 the Great Dying: the countdown chip, the threat card, the await window, the banner, the pulse window). The survival list has the second part before a pulse ("At pulse 1 you lose: 12 Proterogyrinus in the capital; the settlement in the Coal Swamp.", with the way to the creatures the home needs), the threat card's step of pulse 1 says "At pulse 1 your capital in the Coal Swamp stands, but only its creatures that live in 🐾 ☀ stay: now 9. At the end it needs 8 of them." The mentor: `capital3` on day 3 (the spec's line), `pulseWarn3` 7 days before pulse 1, `pulseNear3` 1 day before, `homeDry3` (the home's wet creatures) and `pulseRisk3` (a settlement pulse 1 takes) in the last week, `pulse1Dry` after it; pulse 2 is the end, so its 7- and 1-day warnings are the old `catWarn7` / `catWarn1`. New hint ids rather than chapter words inside `pulseWarn` / `pulseRisk`: a hint is said once per game, and data-check reads every hint's `text`. Chapter 2's `capital2` is now chapter 2 only (it was said in chapter 3 too: "the sea will lose its oxygen … on the coast"). (4) **The shows**: a pulse's `from` is where its front starts (pulse 1: 27,12, the east of the swamp, a brown front, about 3 s; pulse 2: 37,2, the fissure in the north-east), `glow` draws a pulsing red glow there and a grey haze that moves west over the map while the tiles turn (about 4.5 s); both are skipped by a tap as chapter 2's. The ground after: the dried swamp is parched with grey fallen trunks, the Cold Sea a sour yellow-green with shell crumbs, the Southern Forest parched, the deep murky, the dead seas dark. (5) **The chain** is drawn on canvas (`CHAIN_ART` volcano, gas with CO₂ and SO₂ balls, heat with acid rain, sourSea, a dissolving shell, dying), under `chainTitle` "Why so much life died" and the note of 10.2. (6) **The result** is 5.3 with the old code: K 2 / 3 / 3, ★★ K + 1, ★★★ the Joggins bed (20,7 of `bedSlots`, reached by a land army) or the boss; the loss's tip of a dead home is the chapter's `capitalTip` ("Your home in the swamp kept only creatures of wet places. Put 8 that lay eggs with shells, or plants with seeds, into its garrison."), and points to the Adaptation card while the chapter has no card. **The Master of the Era's reward** is wired for every chapter (`bossReward` from `endBattle`): beaten, its chapter's `where: 'boss'` blueprint is known and a pop-up says "The reward of the Master of the Era: the Cysteine blueprint". Chapters 1–2 promised ATP and bone mineral on the Lair's card but never gave them; the bot assembles only building blueprints, so their tables do not change. The Earth screen says "Chapter 3 is passed … Chapter 4 comes in a later version" once it is. The start card's line "This chapter is still being built: … it cannot be won yet." is gone (its translations too). (7) **The atlas `card` fields stay off** (`chapter-check` wants a card that exists; 12f writes greatDying, rainforestCollapse and joggins): the end opens no card in chapter 3 (it opened chapter 1's glaciation card before). Not in 12e: the atlas cards and the mentors' lines of chapter 3 (12f), the bot's use of the pulses (12g: keep dry creatures at home before pulse 1).
- **12f as built** (where it differs from 12.2–12.3). (1) **The atlas**: 38 hand-written cards of chapter 3 in data/atlas.js (`chapter: 3`; each with a fact, a game line, most with "more", See also and a source comment): the 31 concept cards of the 12.2 table plus "Plants never walk" (Flora, 12b's), "Five plant groups" (the school's groups: mosses, horsetails, clubmosses, ferns, seed plants; SV *mossor, fräkenväxter, lummerväxter, ormbunkar, fröväxter*), the two catastrophe cards (`rainforestCollapse`, `greatDying`) and six fossils (Meganeura, Arthropleura, scale tree bark, the Tully monster, Glossopteris, the Joggins bed `joggins`). The catastrophe's `card` (`greatDying`) and its pulses' (`rainforestCollapse`, `greatDying`) are back in `CHAPTERS[3]`; `chapter-check` asks for them. "Scientists argue" stands where 12.2 says it (the giant insects, the rot of wood, Dimetrodon's sail, the fire limit). Six "at home, with an adult" lines: rubbing a horsetail (silica), a pine cone and a fern, the egg in vinegar, squeezing peat moss, red cabbage water in fizzy water (in place of chalk: the colour change shows the acid), the iodine test. **The fire limit is "above about 35 %" (scientists think), not 30 %:** newer work puts it there, and 30 % is the game's own fire risk (`FIRE_RISK_O2`), so the card's game line says "From {fireRisk} % oxygen a fire week can come" and 12c's air-card line became "The more oxygen, the easier plants burn …". Twins are a map (`TWINS` in ui/atlas.js: chlorophyll/haem, Medullosa/Hylonomus for "A seed and an egg", starch/cellulose); the forest collapse has its own picture (a dried swamp with fallen trunks), the Great Dying and the sour sea use 12e's chain art, the bark and the tongue leaf are new fossil drawings. sim/atlas.js opens them on 12.2's events; chapter 2's openers that also fired in chapter 3 (`whoWalked`, `ichthySweden`, `algaeBloom`, its end cards) now ask `G.chapter === 2`. (2) **The goal line** `TUTORIAL_CH3`: the Peat → the coal blueprint → the Gene Vault → **the Upwelling (N)** (new: without it the Sea stood 20 days at "4 of 8 DNA") → the creatures of dry land (`dryWay`: an open Nest creature that lives in the dried swamp, else the lowest tier whose developed form does, through the first variant not yet open) → **8 of them in the capital's garrison** (`dryHome`, checked anew each time: the daily loop may take them out again) → the Incubator and the second Leader (chapter 2's steps; **the egg before the second Leader**: the home must hold before pulse 1, a second Leader can wait) → "Build a second home in the {biome}: it will not dry" (the first site in a biome that stays) → the Town Hall there → the acid (a colony in the Cold Sea needs Acid Resistance before pulse 2) → "Now settle {k} biomes that stay". The forest is no goal-line step (Flora's forest grows by itself): it is a stage hint (`forestGrows`) and a quest. The land step of chapter 2 in chapter 3 takes the Leader standing in the capital first (else the hatched Leader beside the capital said "Go home" with no way). On Easy `newbie-check` (item 10) brings all four kingdoms to 8 dry creatures at home by day 15–17, before pulse 1 (Flora: Calamites, the Arthropods: Stenodictya, the Sea: Hylonomus, the Microworld: the lichen; all the environment variant). (3) **Stage hints**: `welcome3` (the mentor's greeting, then "Air of the planet"), `peatChoice` (the first Peat Bog), `fireWeek3` (the first fire warning, "Show on the map"), `firstFlyer` (the first flying stack hired, evolved or joined), `floraBattle` (Flora's first fight card, in place of `firstBattle`), `forestGrows` (the first forest tile of the week), `town3` (the Town Hall built). The pulse warnings are 12e's. (4) **Mentors**: `lines[3]` for Ada, Otto, Mira and Leo (a greeting and a catastrophe line each, on 12.3's themes). (5) **Quests** (`QUEST_ORDER_CH3`, chapter 3 only): `dryHome` "Put {n} creatures of dry land into the capital's garrison" (only before pulse 1 while the capital is safe, and only when 8 can be there this week: one hire's Sugar, the dry stacks of the Leaders in reach), `peat` "Bury {n} C in a Peat Bog" (30 C, when a bog works or can be built), `fly` "Fly an army over the river" (an army of flyers with the river in reach), `forest` "Grow {n} forest tiles round your colonies" (Flora; n = colonies + 1, at most 3; counted at the next week's start, when the forest grows); the old kinds that fit chapter 3 follow. **Quiz**: 24 questions of chapter 3, each asked once its card is open. (6) **Languages**: every new text has its Russian and Swedish (about 270 each). Not in 12f: the bot's use of the goal line (12g), a playtest with real taps (12h).
- **12g as built** (where it differs from 13 and 11; the numbers and the setups tried: [docs/balance.md](../docs/balance.md) › "The bot: chapter 3" and "Session 12g"). (1) **The bot** (`tools/bot.js --ch 3`, blocks marked "chapter 3"; chapters 1–2 play as before): Flora is the fourth kingdom (rooted stacks are hired into garrisons, never into an army); the capital keeps `SETTLE_MIN` creatures of 🐾 ☀ (the capital's conditions after pulse 1): their Nest is the plan's first building and their variant opens before any other; the swamp is settled only with them; a guard that dies at pulse 1 by itself (the fords, the swamp sites, the roach dwelling) is fought only when cheap; near goals the Peat, the Upwelling and the coal blueprint; a goal that became the other realm at pulse 1 is dropped. 13.3 is read as: **a Nest waits for O₂** when a Nest 4–5 is built, next in the plan or opened by the Colony Centre, and its creature needs more O₂ than the air has; while it waits the Exchange keeps the bog's price (without that the Exchange trades every spare C and the bog never came); the bog is paused when C is short, when no Nest waits and from O₂ 28.5 %. So the bog is the Arthropods' and the Sea Dwellers' lever only: the Microworld's and Flora's creatures need no O₂. Fire weeks (13.4): out of a marked patch unless standing in a colony, no colony in it that week; no bot game on Medium or Hard reached a fire week (top O₂ 24.5–27 %). The town (13.7): good only, after pulse 1 took the capital's wet creatures; its Nest of the land Leader's next settlers and its hiring. 13.5 (the two-step biomes) and 13.6 (flyers) needed nothing new: the bot opens both variants of a two-step biome, and the path crosses the river by itself. The profile `swampy` (13.8) loses every game; the game tells it before pulse 1 (the site card's line about the swamp at the great dying, the threat card's count of 🐾 ☀ creatures at home). (2) **Data**: the Incubator 60 C (`CHAPTERS[3].prices`, chapter 2's), `nFor` for Flora (the Upland, South and Cold Sea guards about × 1.5), for the Arthropods (the Deep guards 4 and 3) and for the Sea Dwellers (South 6, Cold 4 and 8 + 3, Deep 4). The days, the O₂ rates and the unit prices are not changed; `hunterCount` is not added: 11's "Expert 3 hunters" cannot happen with this list (at most 2 hunt a kingdom, Flora 1). (3) **Where it landed** (48 seeds; Arthropods / Sea Dwellers / Microworld / Flora): good Medium 56 / 79 / 85 / 73 %, good Hard 48 / 27 / 33 / 46 %, decent Medium 27 / 38 / 35 / 79 %; Easy won by good and decent; lazy, passive and swampy 0 %. Out of 11's targets: the good Arthropods on Medium, decent Flora (above 50 % and above good), and on 24 seeds good Flora's Easy (96 %) and decent Flora's and Sea Dwellers' Hard (96 %, 42 %: easier than their Medium). (4) **Flora's O₂**: with a bog kept all game it reaches 30 % on day 48, after day 43, the last week start whose fire could burn before the end: no fire. `economy-check --ch3` now fails only on a fire week that can burn and prints this as a line (no NOTE). (5) **`mistakes-check --ch 3`**: noDryHome, wetSwamp, bogAteC, fireColony (a fire forced on the first settlement with O₂ held at 30 % for that week; Easy has no fires), noAcidCold; the table: docs/balance.md › "Mistakes of chapter 3".
- **12h as built** (the report: [docs/playtest-ch3.md](../docs/playtest-ch3.md)). (1) **The playtest**: real taps (`tools/cdp.js`) from the Earth screen on Medium, Flora at 873 × 393 and the Sea Dwellers (Hylonomus) at 740 × 360, each through pulse 1 (day 30); Flora's game was then skipped to the Great Dying and the result. Played: the goal line from the Peat to the land settlers, a Flora battle (the coal guard, day 1), the Peat Bog choice (assemble coal, the bog's card, Pause / Bury again, the bog → a Coal Seam at pulse 1), the survival list and the threat card, the pulse 1 window. Not reached with taps: the Town Hall and a flyer battle (no land colony before pulse 1 in either game; the overlap shots and the bot cover them). "How long should a game take" stays open: both games reached pulse 1 with 1 of 3 biomes (Sugar and N slow the line), which is the balance's. (2) **Fixed** (what stopped the child): the Nest's hire count is kept for the day only and never while nothing can be hired ("Hire 0" for 5 days); a Nest the goal line's step hires from keeps no Sugar back for a settlement (`goalHire` in `hireSafe`); the capital's top advice follows the goal line in chapter 3 too (`goalStep` for `G.chapter >= 2`; a step of another colony is "go there", not a hire here; the last steps `more2` / `more3` are not plans); a short molecule's way names what to get (`{kind: 'exchange', get}` from `moleculeWay` and `wayToAtom`: the Exchange opens on it, given for the atom the stock has most of); the building lock "needs a blueprint" says "assemble Coal" when the blueprint is known; the land plan leaves the home's `SETTLE_MIN` creatures of dry land out of the settlers, and `dryHome`'s "put them into the garrison" opens the town only when the Leader can give some (it keeps one stack; `newbie-check` found the dead end); the loss tip names the first missing biome a creature of the kingdom can live in (it named the Deep Ocean for Flora). (3) **The coordinator's list**: the town's "+" badge keeps room in every Resources and Centre tile ("Луг растений" at 740 × 360); `Txt.syll` moves one consonant (or one onset said as one: ch, th, st, sk, sp, a stop + l / r, s + a stop + r / l / j) to the next line in Latin words, and breaks a Russian compound between two vowels before a cluster ("Таракано-образное", "Kackerlacks-fader", "Havs-skorpion"); "Go that way" (not "Swim") for a land army, and in battle a land creature walks ("Walk", "walks {n} hexes a turn": 8 texts); the survival list's way-out button keeps 8 px after its line (SV at 873 × 393); the goal line "Get creatures of dry land: {unit}" shows the variant's mark only when the variant is what makes it live there; counts of stacks in the pulse and end windows are `Txt.count` ("{n} {unit}", RU "{unit} × {n}"). (4) **The gallery**: the game's READMEs in three languages say chapters 1–3 of 6 with a chapter 3 section; `assets/gallery-lang.js` `klDesc` and the root index.html name Flora and the Great Dying; `tools/readme-games.js` rewrote the root tables. `sw.js` and the `?v` numbers are the coordinator's. (5) **The bot table** was regenerated (24 seeds): rows moved against 12g's because 12f's `QUEST_ORDER_CH3` came in after 12g's run (with chapter 2's quest order 5 rows are 12g's numbers again); no tuning ([docs/balance.md](../docs/balance.md) › "Session 12h"). Left: the catastrophe's name in lower case in English lines ("the great dying"), the result's first green button goes back a week, the Leader stops at every new sight, the Microworld and the Arthropods not played with taps.
- **12i as built** (the balance follow-up; the numbers, the setups tried and what is still out: [docs/balance.md](../docs/balance.md) › "Session 12i"). (1) **The bot, where good played clearly wrong** (`tools/bot.js`, chapter 3 only): the land Leader's pickup in the town keeps `SETTLE_MIN` creatures that live there after the end (13.7's town in the South gave its ☀ Calamites away and kept 30 ❄ mosses, so it died in the Great Dying); a site whose guard the army cannot beat (0–1 of 3 forecasts) is passed over for a week even when the settlers are in the army (before, the Leader stayed home "for more settlers" to the end: the Arthropods' water Leader before the Helicoprion site: in their 18 lost Medium games of 48 the Deep was never settled). (2) **No data changed.** Tried and left off: 12g's narrower bog rule (a Nest 4–5 built or next in the plan; the bog was then never built and good Hard fell to 23 % for the Arthropods and 21 % for the Sea Dwellers: the bog's kept price is what keeps C for the next building), the Arthropods' Deep guards (2–6) and Upland guards, the Hard end on day 46 (the Sea Dwellers lost every Hard game), bigger far guards for the Microworld. (3) **Where it landed** (48 seeds; Arthropods / Sea Dwellers / Microworld / Flora): good Medium 79 / 83 / 100 / 88 %, good Hard 77 / 42 / 94 / 54 %, decent Medium 27 / 38 / 38 / 83 %, decent Hard 0 / 29 / 0 / 98 %; Easy won by good and decent. Risk 3 of chapter4.md (14) is answered in part: the good Arthropods on Medium and good ≥ decent for Flora on Medium are in range; still out: good Hard of the Arthropods, the Microworld and Flora (too easy once the good bot stopped waiting at home), good Medium of the Microworld, decent Flora on Medium and Hard (above good on Hard: 98 / 54 %; its wins are founded on days 40–46 by Peat moss with Acid Resistance, hired from the Nests' own Sugar).

## 15. Open questions

Questions 1–18 are in the table of section 2. Smaller ones, with a recommendation:

| Question | Recommended |
|---|---|
| The kingdom card name "Sea Dwellers" for an army of Dimetrodon | Keep the id `sea`; chapter 3's card says "Sea Dwellers and four-legged", as chapter 2's says "Microworld and fungi". In chapter 4 the land part goes to the Reptiles. |
| The Microworld's level 5 is chapter 1's mat and stromatolite again | Accept it: it tells the real story (microbes came back after the Great Dying). A new level 5 if the owner wants one. |
| The coal ring is a licence (coal is not one molecule) | Keep it, said in the card; the Advanced mode shows "C₆H₆ is one ring; coal has many rings joined". |
| Do fires hurt creatures? | No. Fire hurts plants' Sugar and moves Leaders, never kills a stack: a child must not lose an army to a rule it did not choose. |
| Should the giants shrink when O₂ falls under their need? | No. As in chapters 1–2, O₂ gates hiring only; living stacks stay. |
| Is ⚗ only in the sea? | Yes in this chapter; acid rain is in the picture chain. Chapter 4 can add it on land. |
| Flora names on the start card | "Flora" in all three languages (Флора, Flora); the card's one line: "plants: slow, tough, they make their own Sugar". |
| How long should a game of chapter 3 take? | About as long as chapter 2. Measure it in 12h; if longer, cut days. |
| Glossopteris died in the Great Dying, but the game's Southern Forest lives on (🐾 ☀) | Accept: the biome is a place, not a plant; the card says that Glossopteris itself died out. |
| Swamp creatures in the dried swamp: should the river keep a strip of swamp alive? | No: the river has no sites. A child who wants water life keeps it in the sea. |

Sources for the science (for the atlas cards' source comments): Glasspool and Scott 2010 (*Nature Geoscience*) and Scott and Glasspool 2006 (*PNAS*) on charcoal and O₂; Lhéritier et al. 2024 (*Science Advances*) on Arthropleura's head; Floudas et al. 2012 (*Science*) and Nelsen et al. 2016 (*PNAS*) on fungi and coal; Sahney et al. 2010 (*Geology*) and Dunne et al. 2018 (*Proc. R. Soc. B*) on the Rainforest Collapse; Clarkson et al. 2015 (*Science*) on the acid sea; Stein et al. 2019 (*Scientific Reports*) on the oldest eggshells; Kammerer et al. 2023 (*Current Biology*) on Inostrancevia in Africa; the Joggins Fossil Cliffs (UNESCO) for Hylonomus.
