# 13. Chapter 4 "Dawn of the Reptiles" (Triassic): design

> Part of [SPEC.md](../SPEC.md). A short Russian summary for the owner: [chapter4_RU.md](chapter4_RU.md) (not kept in sync).
>
> **Status: chapter 4 is done — sessions 13a–13h are built: the data and the frame (chapter 4 opens on the Earth screen after chapter 3, its map can be walked and built in and both pulses run, › "13a as built"); the Reptiles as the fifth kingdom (the Leader, Bask, Tail Drop, Boom, five kingdom cards, their silhouettes; › "13b as built"); the water (the monsoon with its calendar and the wadis that change by the week, waterholes, the Cycad Garden, the blueprints wax, trehalose, salt and vitamin D; › "13c as built", see [14](#14-build-plan-sessions)); every creature drawn, the battle fields of the new biomes, the dwellings of other kingdoms, the lookout and the fissure (› "13d as built"); the catastrophe in two pulses (the Long Rain floods the salt flat, the volcanoes of the rift take the capital; the shows, the chain, the stars, the warnings: the chapter can be won and lost; › "13e as built"); the learning in three languages (47 atlas cards, the goal line to a town that stays, the hints, the mentors, three quest kinds, 24 questions; › "13f as built"); the bot and the first balance (`bot.js --ch 4` for five kingdoms with `thirsty` and `stayHome`, the guards' `nFor`, `mistakes-check --ch 4`; several rows still out of their ranges, › "13g as built"); a playtest with real taps of the Reptiles and the Sea Dwellers through pulse 1, the UI sweep in three languages and the READMEs (› "13h as built", the report [docs/playtest-ch4.md](../docs/playtest-ch4.md)); its balance tuned by the sessions balance 4-5 and balance 4-5b (› 14 "balance 4-5 as built", "balance 4-5b as built"); the sections below stay as the design it was built from.** It is written the way [chapter3.md](chapter3.md) was: concrete enough to build from, and with every decision the owner must make listed with a recommended answer ([Decisions for the owner](#2-decisions-for-the-owner)). All numbers are a first draft for the bot. It is built on top of what chapters 1–3 made: chapters by number (`CHAPTERS[n]`, `MAPS.chN`), lines per chapter (`KINGDOMS[k].lines[n]`), the two hard realms, Water a day of a land colony, the catastrophe in pulses (`cat.pulses`, `wilds`, `breathFree`), `capitalSafeUntilEnd`, `deadPassable`, per-kingdom guard numbers (`nFor`), the reshuffle (`shuffle`, `bedSlots`), the fossil map and the fossil bed, the chapter's prices (`prices`, `unitCosts`), the Town Hall, flyers, O₂ and the CO₂ bar. Where something new is needed, the text says **new**. Where this file and an older spec file disagree, the difference is listed as a decision; the older files change only when the owner agrees.

## How to read this file

Top down. Section 1 is the whole chapter on one page. Section 2 is the decisions. The rest is detail in the order of chapter 3's file: science, the step from chapter 3, world, creatures, chemistry, map, mechanics, catastrophe, difficulty, learning, the bot, the build plan, open questions.

## 1. The chapter on one page

> **The land is a desert, and water is the most precious thing. The weeks bring rain or drought. At the end, the volcanoes of the splitting Pangaea make the world hot and the lakes and the sea sour.**

- **Era:** the Triassic, 252–201 million years ago, as [world.md](world.md) plans it. After the Great Dying the world is hot and empty. All the land is one continent, **Pangaea**; its middle is a huge red desert with a **monsoon**: a wet season and a long dry one. Reptiles with scales and shelled eggs are made for it. The crocodile side of the family rules the land; the first small dinosaurs, the first pterosaurs, the first turtles and lizard relatives appear; in the sea the ichthyosaurs grow to the size of whales. Our own far family (the synapsids) shrinks to small animals that hide.
- **Two blows, as it really was.** In the middle **the Long Rain** (the Carnian Pluvial Episode, about 234–232 million years ago): for about a million years it rains much more, and the salt flats become lakes. After it the dinosaurs spread. At the end **the end-Triassic extinction** (201 million years ago): Pangaea starts to split, and huge volcanoes pour out lava where the Atlantic Ocean opens later. CO₂ makes the world hot, acid rain makes the lakes and the shallow sea sour, and about three of every four kinds of life die. The dinosaurs survive and take over.
- **One new idea: water is precious.** In chapter 3 life learned to live where it is dry (the seed and the egg). Now the whole land is dry. Water a day (chapter 2's rule) becomes the main number: **the monsoon** makes some weeks wet and some dry (a calendar the child can see), **waterholes** in the desert are where life gathers, and the molecules of the chapter are the ways life saves water (wax on leaves, trehalose, salt).
- **A fifth kingdom: the Reptiles** (decision 1). Strong and expensive; all of them tolerate ☀ (the kingdom trait "Scales" already in the data). Their line: a lizard relative, a glider and a pterosaur, an early dinosaur, a phytosaur, and Plateosaurus.
- **The other kingdoms:** the Sea Dwellers go back to the water (lungfish, nautiloids, the giant amphibian Mastodonsaurus, Nothosaurus and Tanystropheus, the ichthyosaurs). The Arthropods become survivors of drought (clam shrimps and tadpole shrimps whose eggs wait in dry mud, a beetle found in fossil dung, crayfish, the giant titan insects). The Microworld gets the **desert crust** and the first **coccolithophores**; Flora gets the plants of the recovery and the cycads and conifers of the desert.
- **Biomes (8, with the river and the wadis):** Rift Valley (the capital), Lake Basin, Red Desert, Conifer Upland, Polar Forest, Tethys Sea, Boreal Sea, Panthalassa Deep.
- **Chemistry:** few new blueprints, all about water: **wax** (opens the Cycad Garden, a Meadow that needs little Water), **trehalose** (the sugar that lets life dry and wake again), **salt** (it stays when water goes), and the Master's **vitamin D**. Planet O₂ is low (17 % at the start; level 4 needs 18 %, level 5 19 %); no coal grows (the "coal gap"); CO₂ is high.
- **Goal:** life in K biomes (2 / 3 / 3) after the end. The capital in the rift is **lost** at the end under lava (as chapter 1's capital was): the child must build homes away from it. After the end life can remain in six biomes.
- **The lesson of the catastrophe:** volcanoes → CO₂ and SO₂ in the air → short cold winters, then a hot climate and acid rain → lakes and the shallow sea get sour, reefs dissolve → forests burn, ferns come back first → most life dies, and the dinosaurs take the empty world. The same chemistry is the acid rain that hurt Swedish lakes in the 1970s–80s.

## 2. Decisions for the owner

Each decision has a recommendation. The rest of the file is written as if the recommendation is accepted.

| # | Question | Recommended | Why | The other way |
|---|---|---|---|---|
| 1 | The Reptiles as the 5th kingdom? And what happens to the Sea Dwellers' four-legged line (Hylonomus, Dimetrodon in chapter 3)? | **Yes, the Reptiles are playable from chapter 4** (`KINGDOMS.reptiles` exists: "Scales: tolerate drought", play style "strong and expensive"). **The four-legged line splits:** the land reptiles go to the new kingdom; the **Sea Dwellers go back to the water**: fish, nautiloids, amphibians and the **sea reptiles** (Nothosaurus, Tanystropheus, ichthyosaurs). The card says "Sea Dwellers is a team of where you live, as Microworld and fungi is a team of the small". **The synapsids** (Lystrosaurus, Placerias, Cynognathus, Thrinaxodon) are **wild creatures** in chapter 4: "our family lost the Triassic and hid". They come back as the Warm-blooded in chapter 6. | [world.md](world.md) and [kingdoms.md](kingdoms.md) plan the Reptiles for chapter 4, and chapter 3's open question 1 says "in chapter 4 the land part goes to the Reptiles". The sea reptiles lived and gave birth in the sea (Chaohusaurus), so the sea team is honest for them. Synapsids as wild guards tell the real story: they were the losers of this era. | The synapsids stay a Sea Dwellers level (a Sea Dwellers line with Cynognathus); or the sea reptiles go to the Reptiles too (then the Sea Dwellers have fish and ammonites only). |
| 2 | Dinosaurs in chapter 4 or only from chapter 5? | **The first ones, small and few:** Eoraptor (Reptiles level 3 developed) and Herrerasaurus → Plateosaurus (level 5); Coelophysis as a wild hunter and the fossil bed. **The crocodile side rules:** the phytosaurs are the Reptiles' level 4, aetosaurs are wild guards, and the Master of the Era is the **Great Postosuchus**. | It is what really happened: dinosaurs appeared about 231 million years ago, but for 30 million years the crocodile relatives were more varied (Brusatte et al. 2008). The child meets dinosaurs as underdogs; chapter 5 is their age. A child of 10 wants dinosaurs: one at level 3 and one at level 5 give them early. | No dinosaurs until chapter 5 (honest but a big miss); or dinosaurs everywhere (wrong for the Triassic). |
| 3 | The first mammals now or in chapter 6? | **A card and a fossil now** (the Morganucodon tooth: "your far ancestors were as small as a mouse and maybe came out at night"); the kingdom comes in chapter 6, as [world.md](world.md) plans. | One new kingdom per chapter. A mouse-sized kingdom would be the weakest by far. The fossil keeps the thread from Dimetrodon (chapter 3) to us. | Mammaliaforms as the Sea Dwellers' or the Reptiles' level 1. |
| 4 | Pterosaurs and ichthyosaurs? | **Both, in lines:** the Reptiles' level 2 is the glider **Icarosaurus → Eudimorphodon** (a pterosaur, `fly`, reused); the Sea Dwellers' level 5 is **Cymbospondylus (17 m) → Shonisaurus (15 m)**. **Ichthyotitan** (maybe 25 m, from jaw bones, 2024) is a card only. | Both are among the best-known animals of the Triassic. `fly` exists since 12d, so a pterosaur costs only data and a drawing. | Pterosaurs only in chapter 5. |
| 5 | Do Flora and the Microworld keep their lines? | **Yes, both get `lines[4]`** with some units reused (Chara, the peat moss, the bacterium, Chlamydomonas, the root fungus, Paramecium, Stentor, the mat and the stromatolite). New: the desert crust, the first coccolithophore, a root fungus that brings water; Pleuromeia, a quillwort, Dicroidium, the Petrified Forest tree, a cycad from Skåne. | All five kingdoms stay playable in every later chapter ([world.md](world.md)). Reused units keep the work small; the new ones carry the chapter's lessons (crusts hold water, coccoliths, the cycad). | Reuse chapter 3's lines unchanged (the eras do not fit: most of them died in the Great Dying). |
| 6 | Map size | **40 × 28, as chapters 2–3,** with `shuffle` groups and `bedSlots` from the first build. | Five kingdoms make the balance slower; a bigger map would make it slower still. Replay comes from the shuffle and the monsoon. | 44 × 30. |
| 7 | One or two pulses? | **Two:** pulse 1 **the Long Rain** (the Carnian Pluvial Episode; the Lake Basin floods: 🐾 ☀ → 💧); pulse 2 **the end-Triassic** (the rift dies under lava, the Tethys dies, the lake gets ⚗, the Upland dries, the deep loses its oxygen). | Both are real and of this era. The first is a gift and a trap at once (the salt flat becomes a lake: land creatures there die, water creatures get a new home), the opposite of chapter 3's pulse 1. The frame of chapters 2–3 (day 29 and day 50) stays. | One pulse, the end only. |
| 8 | A new condition (heat)? | **No.** ☀ is the main condition of the chapter, and ⚗ comes back at the end (now on land too: a sour lake). | Five kingdoms are enough new things. Heat and dryness are one idea for a child of 10; "the desert" says both. | A 🔥 Heat condition with a "Heat Tolerance" adaptation. |
| 9 | Water: a stock or a colony number? | **Still a colony number** (chapter 2's decision 9: Water a day of each land colony), but now it changes by the week (the monsoon) and has new sources (waterholes, wet wadis, the root fungus). | One more stock would be a fourth number to watch on a phone. The colony number is already on the colony card. | Water as a stock, carried by Leaders. |
| 10 | Where is the capital, and does it survive? | **In the Rift Valley, between lakes, in the middle of Pangaea.** It is rich (water all year) and **doomed**: at the end lava covers the rift ("here the Atlantic opens"), and the capital is lost, as chapter 1's capital was (`capitalCounts` off). Pulse 1 does not touch it. The Town Hall (since chapter 3) is the way to a second home. | It is the real place: the rift basins of Pangaea (the Newark basins) had lakes and were filled by the lava of the end-Triassic. A child learns early (day 3) that the home will not last, and has 7 weeks to move. | The capital in the Polar Forest (safe; no lesson). |
| 11 | A rule like chapter 2's "one on land"? | **No.** K = 2 / 3 / 3 biomes. | Six biomes stay at the end, three on land and three in the water: the child already chooses. A rule would only add a line. | "At least one in the water". |
| 12 | Third star | **The fossil bed at Ghost Ranch** (New Mexico), where hundreds of Coelophysis were found together; or the Master of the Era, **the Great Postosuchus**. | It is the most famous Triassic dinosaur bed, it ties to the chapter's water story (scientists think the animals died together at a drying river or waterhole and a flood buried them; they argue about it). The same rule as chapters 1–3 (fossils → map → dig). | Monte San Giorgio (Switzerland and Italy, UNESCO): sea reptiles and fish. |
| 13 | O₂ | **Low: it starts at 17 %; level 4 needs 18 %, level 5 19 %** (`o2Need`). Microworld and Flora have no threshold, as before. No fire weeks (O₂ stays far below 30 %). No Peat Bog (no coal swamp in the chapter): the card "The coal gap". | Many studies think the Triassic air had less oxygen than today (scientists argue how much: from about 15 % to about 20 %). A low start keeps O₂ a small gate, not a new lever: chapter 3 was the oxygen chapter, this one is the water chapter. | O₂ at 21 % with no gate (O₂ only as a card). |
| 14 | Who leads the Reptiles? | **A Leader like the others**, drawn as a flag with a scale emblem; names from the desert and the sun (Scute, Basker, Ember, Dune, Flint, Sunback, Sandy, Ochre). Three instincts: **Bask** (L1), **Tail Drop** (L3), **Boom** (L6) (6.2). | The same pattern as Flora's Spore Wind and the old kingdoms' instincts: three, at levels 1, 3 and 6. Each teaches a fact (cold-blooded animals warm in the sun; lizards drop their tails; big archosaurs may have boomed with a closed mouth). | Leaders as named animals (a Postosuchus Leader). |
| 15 | Five kingdom cards on one start card at 740 × 360? | **Yes, in one row of five narrower cards** with the picked kingdom's line under them (12b's pattern). `ui-check` checks it in three languages before anything else of 13b. | The child must see all five kingdoms at once. | A second row; or a scroll. |
| 16 | Days | **Pulse 1 on day 29, the end on day 50 (Medium, Hard); Easy 36 / 64**, the same as chapters 2–3. | One frame for the bot and the HUD. | Longer: five kingdoms and a home that must move. |
| 17 | The Reptiles in chapters 1–3? | **No.** A chapter lists its kingdoms (`kingdoms`); the Reptiles are in chapter 4 and later. | Reptiles did not exist before the Carboniferous (Hylonomus is their first). | The Reptiles in chapter 3 replays. |

## 3. The era: the story and the real science

Every fact goes into an atlas card with its source. Where scientists are not sure, the card says so in a child's words ("scientists still argue").

### 3.1 Time line

| Million years ago | What happened | In the game |
|---|---|---|
| 252 | The Great Dying ends the Permian (chapter 3). The Triassic begins. The name comes from three layers of rock in Germany: the red sandstone, the shell limestone (Muschelkalk) and the Keuper (Friedrich von Alberti, 1834). | the intro; card "Why 'Trias'?" |
| 252–247 | **The hot world after the Great Dying.** The sea at the equator was maybe about 40 °C at the surface; few fish and reptiles lived near the equator (Sun et al. 2012). No coal forms for about 10 million years (the "coal gap"). Mats of microbes cover sea floors again. | the Red Desert; card "The coal gap" |
| 252–247 | **Lystrosaurus** is the commonest land animal on Earth. It is found in South Africa, India, China, Russia and **Antarctica** (found there in 1969): a clue that the continents were joined. A study of its tusks (2020) found signs of a sleep through hard seasons, like hibernation. | a wild creature; a fossil |
| 251–245 | **Pleuromeia**, a clubmoss 1–2 m tall, covers bare ground in many places. | Flora level 2 |
| about 249 | The oldest ichthyosaur fossils known, from **Svalbard** (Kear et al. 2023, Uppsala University). | card "Ichthyosaurs of Svalbard" |
| about 248 | **Chaohusaurus** (China): a fossil of an early ichthyosaur mother giving birth, the baby coming out head first (Motani et al. 2014). | a fossil |
| about 247–245 | **Euparkeria** (South Africa): a small hunter close to the common ancestor of crocodiles and dinosaurs. | Reptiles level 3 |
| about 244 | **Cymbospondylus youngi** (Nevada): an ichthyosaur about 17 m long, giant within about 3 million years of the first ichthyosaurs (Sander et al. 2021). | Sea Dwellers level 5 |
| 243–235 | The **Muschelkalk** sea in Germany: ammonoids (Ceratites), nautiloids, Placodus, Nothosaurus. **Monte San Giorgio** (Switzerland and Italy, UNESCO): Tanystropheus, Mixosaurus, fish. **Mastodonsaurus**, a 6 m amphibian. | Sea Dwellers; wild creatures |
| about 240 | **Megachirella** (the Dolomites, Italy): the oldest known relative of lizards and snakes (Simões et al. 2018). The Dolomites themselves are Triassic reefs (UNESCO). | Reptiles level 1; the Tethys Sea |
| 234–232 | **The Carnian Pluvial Episode:** for about a million years the climate gets much wetter; the lakes rise. Many think it came from big volcanoes far away (Wrangellia, in today's Canada and Alaska). After it the dinosaurs, conifers and many modern groups spread (Dal Corso et al. 2020). | pulse 1, "The Long Rain" |
| about 231 | **Eoraptor** and **Herrerasaurus** (Ischigualasto, Argentina, UNESCO): among the first dinosaurs. **Hyperodapedon** (rhynchosaurs) are the commonest plant eaters there. | Reptiles levels 3 and 5; wild |
| about 230 | **Gigatitan** (Madygen, Kyrgyzstan): a "titan insect" with wings about 30 cm across. **Triassaraneus** (South Africa), an early spider of the modern group. | Arthropods levels 3 and 5 |
| about 228 | **Triamyxa**, a beetle smaller than a grain of rice, kept inside fossil dung (Krasiejów, Poland; Qvarnström et al. 2021, Uppsala University). | Arthropods level 2 |
| 225–207 | The **Chinle** rocks of Arizona: the **Petrified Forest** (logs of tall conifers turned to coloured quartz), phytosaurs, aetosaurs, **Placerias**, **Postosuchus**, burrows that scientists think crayfish made. | the Conifer Upland; Reptiles level 4; the Master |
| about 220 | **Icarosaurus** (New Jersey), a glider with skin wings on long ribs. | Reptiles level 2 |
| about 215 | The first **coccolithophores**: tiny algae in plates of chalk. **Plateosaurus** in Germany, Switzerland and Greenland. **Proganochelys** (Germany), one of the first turtles. | Microworld level 2; Reptiles level 5; wild |
| about 212–205 | **Coelophysis** at **Ghost Ranch** (New Mexico): hundreds of skeletons in one bed. **Eudimorphodon** (Italy): one of the first pterosaurs. | the fossil bed; Reptiles level 2 |
| about 210–201 | **Skåne** (south Sweden) lies near the sea: plants that Alfred Nathorst described from the coal of **Bjuv** and **Höganäs**, the cycad **Bjuvia**, and dinosaur footprints. The first mammal relatives (**Morganucodon**, Wales). | Flora; fossils; card "Skåne in the Triassic" |
| about 202 | **Ichthyotitan** (England): jaw bones of an ichthyosaur that was maybe 25 m long (Lomax et al. 2024; scientists argue about the size). | card only |
| 201.4 | **The end-Triassic extinction.** The **Central Atlantic Magmatic Province (CAMP)**: lava where Pangaea splits and the Atlantic will open. | pulse 2, the end |

### 3.2 Pangaea and the monsoon

- **Known:** in the Triassic all the land was one continent, Pangaea, from pole to pole, with the Tethys Sea cutting into it from the east and the huge ocean Panthalassa round it. Far from the sea the middle of a continent gets little rain. The rocks of the time are full of **red beds** (sand and mud coloured by rusted iron, a sign of dry land), **salt** (left where lakes and lagoons dried) and **dune sand**.
- **The monsoon:** a big continent heats up in summer and pulls in wet air from the sea, and in winter it pushes dry air out. Climate models of Pangaea give a very strong **megamonsoon** (Kutzbach and Gallimore 1989; Parrish 1993): a wet season and a long dry season, as in India today, but bigger.
- **Debated:** how strong the monsoon was and where it rained; the models and the rocks do not always agree, and the climate changed over the 50 million years. The poles had no ice and were wetter; forests grew there.
- **The game:** the weeks follow a visible **monsoon calendar**: wet and dry weeks (9.1). A week of the game standing for a season is a licence, and the card says so ("in the real world a monsoon comes once a year").

### 3.3 The recovery after the Great Dying

- **Known:** the world after the Great Dying was hot and poor. On land **Lystrosaurus**, a pig-sized plant eater, made up most of the animals found in some rock layers. In the sea microbial mats came back. The recovery took about 5–10 million years (Chen and Benton 2012). Reptiles of many new kinds appeared in the Early and Middle Triassic: the first sea reptiles (ichthyosaurs within a few million years), the archosaurs (the crocodile side and the bird-and-dinosaur side), the first turtle relatives.
- **Debated:** why Lystrosaurus did so well (burrowing? small and fast-growing? a rest through bad seasons? Whitney and Sidor 2020); whether the equator was too hot for animals (Sun et al. 2012 say yes; others think the fossil gap there is partly a gap of rocks).
- **The game:** Lystrosaurus and its relatives are wild creatures; the card "Our family lost the Triassic" says that the synapsids were the commonest land animals at the start and small, hiding animals at the end.

### 3.4 The Long Rain (the Carnian Pluvial Episode)

- **Known:** about 234–232 million years ago the rocks of many places change from dry red beds to wet ones; lakes rose; reefs in the Tethys suffered; in Europe and elsewhere the climate got much wetter for about a million years (first described by Simms and Ruffell 1989; Dal Corso et al. 2020).
- **Debated:** the cause (most think the Wrangellia volcanoes, with CO₂ that warmed the world and made more rain; not proven) and how much it changed life. Footprints in the Dolomites show that dinosaurs became common soon after it (Bernardi et al. 2018); some think the dinosaurs took the places of animals that the change killed, others think the timing is not yet clear enough.
- **The game:** pulse 1 floods the **Lake Basin** (a salt flat: 🐾 ☀ → a lake: 💧) and makes the week of the pulse wet. The card says "after the Long Rain the dinosaurs spread; scientists argue how much the rain was the reason".

### 3.5 The first dinosaurs, and who really ruled

- **Known:** the first certain dinosaurs are about 231 million years old (Eoraptor, Herrerasaurus, Ischigualasto, Argentina); a few older fossils may be dinosaurs or their close relatives (scientists argue). For most of the Late Triassic dinosaurs were small or rare in many places, and the **crocodile side** of the archosaurs (phytosaurs, aetosaurs, the big hunters like Postosuchus) was more varied (Brusatte et al. 2008). The first **pterosaurs** appear about 215 million years ago; their closest known relatives are small land animals, the lagerpetids (Ezcurra et al. 2020). **Plateosaurus**, a long-necked plant eater of 5–10 m, is found by the hundreds in Germany and Switzerland, and also in Greenland.
- **Debated:** why the dinosaurs won in the end: were they better (upright legs, fast growth, air sacs in the bones), or lucky (they survived the end-Triassic and the others did not)? Brusatte et al. 2008 say mostly luck. The idea that air sacs helped in low oxygen (Ward 2006) is a hypothesis.
- **The game:** the Reptiles' strongest wild animal and the Master of the Era are crocodile relatives; the dinosaurs are two levels of the line and a wild hunter. The card "Crocodiles ruled the Triassic" says it.

### 3.6 The end-Triassic extinction and the CAMP volcanoes

- **Known:** about 201.4 million years ago one of the "big five" extinctions: about three of every four kinds (species) died out (estimates differ). The last conodonts, most of the crocodile side (phytosaurs, aetosaurs, the big land hunters), most of the big amphibians and many ammonoids, reef animals and plants died. Dinosaurs, pterosaurs, crocodile ancestors, turtles, lizard relatives and the small mammal relatives survived.
- **Well supported:** the **CAMP** (Central Atlantic Magmatic Province): lava over a huge area where Pangaea was splitting (today on both sides of the Atlantic: Morocco, Nova Scotia, the Newark basins of New Jersey, Brazil). Its first lava came at the time of the extinction (Blackburn et al. 2013, from dated crystals). The CO₂ of the air went up by two or three times (leaf pores of fossil leaves from Greenland, McElwain et al. 1999; Schaller et al. 2011), the climate got hotter, and the shallow sea got more acidic: animals with shells of limestone suffered (Hautmann 2004; Greene et al. 2012). There were many wildfires (charcoal in Greenland, Belcher et al. 2010), and the forests were replaced first by ferns (a "fern spike", van de Schootbrugge et al. 2009).
- **Debated:** which killer mattered most: the heat, the acid, the short **volcanic winters** from SO₂ (Olsen et al. 2022 think dinosaurs, warm and maybe feathered, lived through cold snaps that killed others), the lack of oxygen in the sea, or gas from sediments that the lava heated. Whether the extinction came in one or two steps.
- **The game:** pulse 2 kills the **Rift Valley** under lava (the capital is lost), kills the **Tethys Sea** (the reefs dissolve), gives the **Lake** ⚗ (acid rain) and the **Panthalassa Deep** ◌, dries the **Conifer Upland** (🐾 ☀). The Red Desert, the Polar Forest and the Boreal Sea do not change: life in the far north and in the desert gets through. The picture chain says "many scientists think".
- **Sweden:** the acid rain of the 1970s–80s made many Swedish lakes sour (from the burning of coal and oil in Europe); Sweden still spreads lime on lakes (*kalkning*). In Skåne the rocks of Höganäs and Bjuv lie right across this time, with coal and plant fossils on both sides of it.

## 4. From chapter 3 to chapter 4

- **Unlocking.** Chapter 4 opens on the Earth screen when chapter 3 is passed with ★ by any kingdom. The cheat `Shift+4` starts it at once. The Reptiles can be chosen from then on (chapter 4 and later, decision 17). The Earth screen's line "Chapter 4 comes in a later version" (12e) goes.
- **The start card** puts the decision first, as chapters 2–3 do, with **five** kingdom cards (the Reptiles new, decision 15). The kingdom that last won chapter 3 is pre-selected.
- **The intro** (three sentences): "The Great Dying is over. The land is one huge red desert, and the rain comes only in its season. Something with scales is waiting at the waterhole." The survivor line of chapter 3 as chapter 3 has it ("Your Hylonomus held on in the Upland. Their far descendants are here.").
- **Legacy by the best stars of chapter 3** (any kingdom), the same steps as `LEGACY_STARS`: ★ the Leader starts at level 3; ★★ and +50 % starting atoms; ★★★ and chapter 3's Master molecule, **cysteine**, in the store (`legacy.mol: 'cysteine'`, the pattern of 12a).
- **Known molecules:** glucose, glycine, the DNA link, water, cellulose, lignin and **starch** (`legacy: { from: 3, known: [...] }`): the Meadow up to level 4 (the Seed Meadow) and Roots need no assembly. Coal is in the Blueprint Book but opens nothing here (no Coal Swamp).
- **The start** (Medium): 90 C, 25 N, 6 P, 35 Sugar, 30 Protein, 2 DNA; Colony Centre 1, the Algae Garden 1 (the rift lakes), the Plant Meadow 1, the Protein Factory 1, Nests 1–2; the Incubator open at Colony Centre 1 for 60 C (`prices`, chapter 3's); a Leader of level 2 with 20 creatures of level 1 and 8 of level 2. The capital's tile is in the Rift Valley, which is of both realms, so both realms of the start army can stand there (no `harbour` needed).

## 5. The world of chapter 4

### 5.1 Conditions

| Condition | Icon | Id | Kind | What it means | Who tolerates it |
|---|---|---|---|---|---|
| Water | 💧 | `water` | realm, hard | as chapters 2–3 | gills |
| Land | 🐾 | `land` | realm, hard | as chapters 2–3 | lungs, tracheae, roots |
| Dry | ☀ | `drought` | soft | **the main condition of the chapter**: far from water, hot; the body and the young dry out | **every Reptile** (the kingdom trait "Scales"), seed plants of the desert, scorpions and spiders, crusts of cyanobacteria, clam and tadpole shrimps (their eggs wait in dry mud); **Water Saving** |
| Acidic water | ⚗ | `acid` | soft | as chapter 3; now also in a lake (acid rain) | Acid Resistance; never a limestone-bodied form |
| Stagnant water | ◌ | `stagnant` | soft | as before | Thrifty Breathing; swamp and lake creatures |
| Cold | ❄ | `cold` | soft | as before: the Triassic poles had no ice, but long dark winters | Cold Tolerance |
| Depth | ⬇ | `depth` | soft | as before | Deep Dwelling |

- **No new condition** (decision 8). ☀ is everywhere on land; ⚗ comes back at the end.
- **☀ and Water Saving.** As since chapter 2: a creature without ☀ crosses a dry biome at × 1.5 move (`NOTOL_MOVE_MULT`), fights there with −1 Speed and −2 Defence, and cannot settle there. **New:** an army that drank at a **waterhole** has no ☀ penalty for `WATERHOLE_DAYS` = 3 days (9.2). Water Saving (`waterSaving`, chapter 2's environment variant) is the way to stay; the waterhole is the way to cross.
- **The Rift Valley has no realm condition**: it is a meeting place like chapter 3's Coal Swamp before pulse 1 (lakes and shores), and its tiles let both realms stand.
- **Wadis** (dry river beds) are the one tile whose realm changes **by the week** (**new**: the monsoon, 9.1): in a wet week a wadi is a river tile (💧, the water road, flyers cross it), in a dry week it is desert (🐾 ☀). They have no sites.

### 5.2 Biomes

| Biome | Id | Letter | Realm | Conditions | Move | Light | Water a day (land) | What it gives | After pulse 1 | After pulse 2 (the end) |
|---|---|---|---|---|---|---|---|---|---|---|
| **Rift Valley** | `rift` | V | both | — | 1.25 | much | free (lakes) | Horsetail Reeds (C), Lake Mud (N, P); the capital; the volcanic fissure (a picture) | no change | **dies** under lava (`deadPassable`): "here the Atlantic opens" |
| **Lake Basin** | `lakeBasin` | L | land | 🐾 ☀ (a salt flat) | 1.25 | much | 0 (the water is salty) | the salt blueprint | **💧**: the Long Rain fills it, a lake | **💧 ⚗**: acid rain makes the lake sour |
| **Red Desert** | `desert` | A | land | 🐾 ☀ | 1.5 | much | 2 in a wet week, 0 in a dry one | Weathered Rock (P); waterholes; the Lair; the fossil bed | no change | no change |
| **Conifer Upland** | `upland4` | U | land | 🐾 | 1.25 | much | 4 in a wet week, 2 in a dry one | Conifer Litter (C); the river's spring; the Petrified Forest | no change | **🐾 ☀**: the forest burns and dries |
| **Polar Forest** | `polar4` | P | land | 🐾 ❄ | 1.5 | medium | 4 (no monsoon at the poles) | Dicroidium Litter (C); the far north | no change | no change: the refuge |
| **Tethys Sea** | `tethys` | T | water | 💧 | 1 | much | — | Upwelling (N, P), Reef Limestone (C); the Dolomites' reefs | no change | **dies**: the reefs dissolve |
| **Boreal Sea** | `boreal` | B | water | 💧 ❄ | 1 | medium | — | Cold Upwelling (N, P); Svalbard's ichthyosaurs | no change | no change |
| **Panthalassa Deep** | `panthalassa` | D | water | 💧 ⬇ | 1.5 | none | — | Phosphorite (P) | no change | **💧 ⬇ ◌**: the deep loses its oxygen |
| River | `river` | ~ | water | 💧 ◌ | 0.75 | — | near water | the water road; `noSite` (chapter 2's) | no change | no change |
| Ford | `ford` | = | both | — | 1 | — | near water | as chapter 2; `noSite` | — | — |
| **Wadi** (new) | `wadi` | : | by the week | 💧 in a wet week; 🐾 ☀ in a dry week | 1 | — | near water in a wet week | a road that comes and goes; `noSite` | the pulse's week is wet | as the week |
| Rocks | `rock` | # | — | impassable | — | — | — | the mountains and the ridge | — | — |

- **The tension:** the rift is home, wet all year and rich, and it dies at the end. The Lake Basin is a salt flat now and a lake after pulse 1: settle it with land creatures and they drown; wait, and water creatures get a new home (which then needs ⚗). The desert is huge and safe at the end, but dry: a colony there needs a waterhole, the river or Roots. The Upland is green now and dry later; the Polar Forest and the Boreal Sea are far and quiet; the Tethys is the richest sea and dies.
- **After the end life can remain in six biomes:** the Lake (💧 ⚗), the Red Desert (🐾 ☀), the Conifer Upland (🐾 ☀), the Polar Forest (🐾 ❄), the Boreal Sea (💧 ❄), the Panthalassa Deep (💧 ⬇ ◌). The river and the wadis have no sites.
- **Settling now and living at the end are two checks** (as chapters 2–3).
- **Data rule** (checked by `data-check`, the 12a way: a biome counts if a form lives in its final conditions and in its conditions at some stage before the end): every kingdom reaches at least K + 1 = 4 of the six, from native conditions plus one environment variant per form.

| Kingdom | Lake 🐾 ☀ → 💧 → 💧 ⚗ | Desert 🐾 ☀ | Upland 🐾 → 🐾 ☀ | Polar 🐾 ❄ | Boreal 💧 ❄ | Deep 💧 ⬇ → ⬇ ◌ | Reachable |
|---|---|---|---|---|---|---|---|
| Reptiles | Mystriosuchus (💧🐾 ◌ ☀) + Acid Resistance | every land form | every land form | Clevosaurus, Eudimorphodon, Eoraptor, Plateosaurus + Cold Tolerance | — | — | 4 |
| Sea Dwellers | Ceratodus (💧 ◌) + Acid Resistance | — | — | Mastodonsaurus, Tanystropheus (💧🐾) + Cold Tolerance | Mastodonsaurus, Tanystropheus, Shonisaurus + Cold Tolerance | Germanonautilus (💧 ⬇) + Thrifty Breathing | 4 |
| Arthropods | Triops (💧 ◌ ☀) + Acid Resistance | Triassaraneus, Gigatitan; Triamyxa + Water Saving | Triassaraneus, Gigatitan | Triassaraneus, Gigatitan + Cold Tolerance | the crayfish (💧🐾 ◌) + Cold Tolerance | — | 5 |
| Microworld | — | the desert crust | the desert crust | the root-web fungus (🐾 ❄); the crust + Cold Tolerance | the coccolithophore + Cold Tolerance | — | 4 |
| Flora | Isoetites (💧🐾 ☀) + Acid Resistance | Pleuromeia, Dicroidium, the Petrified Forest tree, Bjuvia | the same | Dicroidium, the Petrified Forest tree, Bjuvia + Cold Tolerance | the peat moss (💧🐾 ❄ ◌, reused) | — | 5 |

### 5.3 The goal, K and the stars

- **Passed:** after pulse 2 life remains in at least K biomes (Explorer 2, Scientist 3, Expert 3). No land rule (decision 11).
- **The capital does not count** (`capitalCounts` off): it dies with the rift. Pulse 1 does not change the rift, so `capitalSafeUntilEnd` has nothing to do but stays on (a safe default). A **town** (the Town Hall, chapter 3) in a biome that stays is the intended second home.
- **Stars:** ★ passed; ★★ K + 1 biomes; ★★★ the Ghost Ranch fossil bed dug or the Great Postosuchus beaten.
- **The most likely tip of a loss** (`capitalTip`, here for a loss with too few biomes): "Lava covered your home in the rift. Build homes far from the rift in time, with {n} creatures that can live there at the end."

## 6. Kingdoms and creatures of chapter 4

### 6.1 What changes for all kingdoms

- **A line per chapter** (`KINGDOMS[k].lines[4]`), the era rule `[252, 201]` (or `kinEra`), five levels with a base and a developed form, one environment and one combat variant each (developed forms only).
- **Planet O₂:** `o2Need: { 4: 18, 5: 19 }`; Microworld and Flora have no threshold.
- **No new adaptation.** The environment variants are Cold Tolerance, Deep Dwelling, Thrifty Breathing, Water Saving and Acid Resistance; the combat variants are the known eight.
- **One new trait:** `waterRoots` (the root-web fungus, 6.5). Everything else is reused: `fly`, `crush`, `lunge`, `fast`, `tough`, `venom`, `spines`, `web`, `jet`, `pierce`, `rollUp`, `noRetaliation`, `doubleStrike`, `decomposer`, `immobile`, `regrow`, `fallingTrunk`, `resinHeal`, `shooter`.
- **Kingdom traits** stay; the Reptiles' "Scales" is in every Reptile's `tol` as `drought` (a data rule: `data-check` asks it, as it asks a realm).

### 6.2 Reptiles: the desert kingdom (new)

| Lvl | Base → developed | Realm | Link | Body | Tolerates | O₂ | Feature | Variant: environment / combat |
|---|---|---|---|---|---|---|---|---|
| 1 | **Megachirella** (240 million years, the Dolomites: the oldest known relative of lizards and snakes) → **Clevosaurus** (a relative of the tuatara of New Zealand) | 🐾 | 2 | neutral | ☀ | — | quick and small → tough (the tuatara lives 100 years) | Cold Tolerance / Camouflage |
| 2 | **Icarosaurus** (a glider with skin wings on long ribs) → **Eudimorphodon** (one of the first pterosaurs) | 🐾 | 3 | neutral | ☀ | — | fast → `fly` | Cold Tolerance / Keen Eyes |
| 3 | **Euparkeria** (close to the common ancestor of crocodiles and dinosaurs) → **Eoraptor** (one of the first dinosaurs) | 🐾 | 3 | neutral | ☀ | — | fast; Eoraptor the fastest of the line | Cold Tolerance / Swift Movement |
| 4 | **Rutiodon** (a phytosaur: nose holes near the eyes) → **Mystriosuchus** (a phytosaur that swam out to sea) | 💧🐾 | 4 | neutral | ◌ ☀ | 18 % | crushing bite → and tough | **Acid Resistance** / Spines |
| 5 | **Herrerasaurus** (an early big hunting dinosaur) → **Plateosaurus** (a long-necked plant eater, 8 m) | 🐾 | 4 | neutral | ☀ | 19 % | two strikes → tough, huge Health | Cold Tolerance / Spines (the big thumb claw) |

- **Kingdom trait "Scales"** (in the data since 6a): every Reptile tolerates ☀. Their Nests cost the most of all kingdoms and their creatures are about 10 % stronger than the template (6.7). Play style: "strong and expensive": few stacks, each one hard to kill; the desert is home.
- **The Leader** (decision 14): a flag with a scale emblem and a small sun behind it; names Scute, Basker, Ember, Dune, Flint, Sunback, Sandy, Ochre (RU and SV spell them their way: Щиток, Bask … the translator picks; the names are words, not people).
- **Instincts** (`KINGDOMS.reptiles.instincts`, the 12b pattern: Leader levels 1, 3 and 6, Sugar as the price):
  - **Bask** (L1, 2 Sugar): the chosen stack gets +2 Speed and +2 Attack until the end of its next turn: "warmed by the sun". A fact: reptiles warm their body in the sun before they hunt.
  - **Tail Drop** (L3, 4 Sugar): the next strike on the chosen stack this round misses ("it left its tail behind"). A fact: lizards and tuatara can drop their tail and grow it back; small reptiles of the Permian already had the breaking points in their tail bones (LeBlanc et al. 2018).
  - **Boom** (L6, 6 Sugar): enemy stacks within 2 hexes of the chosen stack get −2 Attack for 2 rounds. A fact: crocodiles and many birds make deep sounds with a closed mouth; many scientists think big dinosaurs boomed rather than roared (Riede et al. 2016; scientists argue).
- **The egg on dry land** is the Reptiles' card "Why reptiles win the desert": scales keep water in, a shelled egg is a pond inside, and uric acid (chapter 3's molecule) saves water. The atlas card ties it to the chapter's three molecules.
- **Silhouettes (new):** lizard (reuse chapter 3's Hylonomus lizard), glider (a lizard with a half-disc of skin), pterosaur, small archosaur on two legs, phytosaur (a crocodile shape with a long thin snout), theropod, sauropodomorph (long neck), and for the wild: aetosaur, rauisuchian, rhynchosaur, turtle.

### 6.3 Sea Dwellers: back to the water

| Lvl | Base → developed | Realm | Link | Body | Tolerates | O₂ | Feature | Variant: environment / combat |
|---|---|---|---|---|---|---|---|---|
| 1 | **Perleidus** (a small ray-finned fish that spread after the Great Dying) → **Ceratodus** (a lungfish) | 💧 | 2 → 3 | neutral | — → ◌ | — | fast → tough (some lungfish sleep in dry mud) | **Acid Resistance** / Camouflage |
| 2 | **Ceratites** (an ammonoid of the Muschelkalk) → **Germanonautilus** (a nautiloid) | 💧 | 3 | limestone | — → ⬇ | — | `jet` | Thrifty Breathing / Camouflage |
| 3 | **Gerrothorax** (a flat amphibian that kept its gills; found in Germany, Greenland and maybe Skåne: to check) → **Mastodonsaurus** (6 m, one of the biggest amphibians ever) | 💧 → 💧🐾 | 3 | neutral | ◌ | — | ambush: no strike back → tough | Cold Tolerance / Spines |
| 4 | **Nothosaurus** (a sea reptile with webbed feet, rested on shore like a seal) → **Tanystropheus** (a neck longer than its body and tail) | 💧🐾 | 4 | neutral | — | 18 % | fast → `pierce` (the long neck strikes two hexes in a row) | Cold Tolerance / Camouflage |
| 5 | **Cymbospondylus** (an ichthyosaur 17 m long) → **Shonisaurus** (an ichthyosaur 15 m long, Nevada's state fossil) | 💧 | 4 | neutral | — | 19 % | fast → tough | Cold Tolerance / Keen Eyes |

Play style: the sea is rich and safe until the end, when the Tethys dies. The ways on: the Boreal Sea (Cold Tolerance), the Deep (the nautilus with Thrifty Breathing), and **the lake after the Long Rain** (the lungfish with Acid Resistance). The amphibians are the last big ones: the card "The last giant amphibians" says they died out at the end of the Triassic, except a few in cold places (the last ones, in Australia, about 120 million years ago).

### 6.4 Arthropods: the survivors of drought

| Lvl | Base → developed | Realm | Link | Body | Tolerates | O₂ | Feature | Variant: environment / combat |
|---|---|---|---|---|---|---|---|---|
| 1 | **Euestheria** (a clam shrimp: a tiny crustacean in two shells) → **Triops** (a tadpole shrimp; still alive) | 💧 | 2 | neutral | ◌ ☀ (eggs wait in dry mud) | — | rolls up (closes its shells) → and tough | **Acid Resistance** / Spines |
| 2 | **Triassoblatta** (a roach of the Triassic) → **Triamyxa** (a beetle found inside fossil dung; Uppsala) | 🐾 | D → 2 | neutral | — | — | eats litter (decomposer) → tough wing cases | Water Saving / Swift Movement |
| 3 | **Rosamygale** (a spider of the tarantula group, hid in a silk tube) → **Triassaraneus** (an early spider of the modern group) | 🐾 | 3 | neutral | — → ☀ | — | ambush: no strike back → `web` | Cold Tolerance / Venom |
| 4 | **Pemphix** (a lobster relative of the Muschelkalk) → **Crayfish** (`kinEra`: burrows in the Petrified Forest rocks) | 💧 → 💧🐾 | 3 | neutral | — → ◌ | 18 % | tough → crushing claws | Cold Tolerance / Spines |
| 5 | **Mesotitan** (a titan insect of Australia) → **Gigatitan** (a titan insect of Kyrgyzstan, wings about 30 cm across, spiny legs) | 🐾 | 4 | neutral | — → ☀ | 19 % | `fly` → `fly` and spines; it may have sung with its wings | Cold Tolerance / Keen Eyes |

Play style: the cheap kingdom of many stacks, as before. Its desert forms are the spider and the titan insect; its water forms live in pools that dry and come back (the clam and tadpole shrimps) and get through the sour lake with Acid Resistance. The crayfish links to Sweden (the August crayfish party, *kräftskiva*; the noble crayfish is a native of Swedish lakes).

### 6.5 Microworld and fungi: crusts, chalk and root webs

| Lvl | Base → developed | Realm | Link | Body | Tolerates | Feature | Variant: environment / combat |
|---|---|---|---|---|---|---|---|
| 1 | Bacterium (reused) → **Desert-crust cyanobacterium** (Microcoleus, `kinEra`) | 💧 → 🐾 | D → 1 | neutral | ◌ → ☀ | makes Sugar as a mat does; the crust holds water after rain | Cold Tolerance / Camouflage |
| 2 | Chlamydomonas (reused) → **Coccolithophore** (the first ones lived about 215 million years ago) | 💧 | 1 | limestone | — | tough (a coat of chalk plates) | Cold Tolerance / Limestone Shell |
| 3 | Root fungus (reused) → **Root-web fungus** (found inside the roots of a Triassic cycad in Antarctica) | 🐾 | D | neutral | — → ❄ | *new* `waterRoots`: 8 of them in a land colony's garrison give +4 Water a day | Water Saving / Acid Secretion |
| 4 | Paramecium → Stentor (reused; ciliates were found in Triassic amber) | 💧 | 2 | neutral | — | as chapter 1 | as chapter 1 |
| 5 | Cyanobacterial mat → Stromatolite (reused; microbial mats spread again after the Great Dying) | 💧 | 1 | neutral | ◌ | as chapter 1 | as chapter 1 |

- **`waterRoots`** (TRAIT_TEXT: "Root fungi bring water to the plants: {k} of them in a land colony's garrison give +{n} Water a day.", `WATER_ROOTS_MIN` = 8, `WATER_ROOTS` = 4): the same shape as `fixNitrogen` (11d). It is the Microworld's answer to the dry week, and the lesson "fungi and roots work together" (most plants today live with root fungi).
- Levels 4–5 stay chapter 1's (the open question of chapter 3 about it is answered the same way: accept).

### 6.6 Flora: the plants of the recovery and the desert

| Lvl | Base → developed | Realm | Link | Body | Tolerates | Feature | Variant: environment / combat |
|---|---|---|---|---|---|---|---|
| 1 | Chara → peat moss (reused, chapter 3) | 💧 → 💧🐾 | 1 | neutral → acidic | ❄ → ❄ ◌ | as chapter 3 | as chapter 3 (Acid Resistance / Thick Bark) |
| 2 | **Pleuromeia** (a clubmoss 1–2 m tall, the plant of the recovery) → **Isoetites** (a quillwort; its small relatives grow on the bottom of clear Swedish lakes) | 🐾 → 💧🐾 | 1 | neutral | ☀ | `regrow` | **Acid Resistance** / Thick Bark |
| 3 | **Dictyophyllum** (a fern with leaves like an open hand; Nathorst found it in Skåne: to check) → **Dicroidium** (a seed fern of the south) | 🐾 | 2 | neutral | — → ☀ | spore shots → seed shots | Cold Tolerance / Thick Bark |
| 4 | **Voltzia** (one of the first conifers of the Triassic) → **Petrified Forest tree** (Agathoxylon, once called Araucarioxylon; trees up to about 60 m) | 🐾 | 2 | neutral | ☀ | rooted, resin heals → rooted, falling trunk | Cold Tolerance / Thick Bark |
| 5 | **Ginkgoites** (a ginkgo relative; the ginkgo is a living fossil in Swedish parks) → **Bjuvia** (a cycad named after Bjuv in Skåne: to check) | 🐾 | 3 | neutral | — → ☀ | rooted, tough → rooted, venom (cycad seeds are poisonous) | Cold Tolerance / Spines |

Play style: as chapter 3 (Nests make Sugar, forest grows round colonies, rooted and slow stacks). New for Flora: its desert plants make it the second desert kingdom, and the Cycad Garden (7.4) is its Meadow. Forest does not grow on desert tiles in a dry week (the week's pop-up says it); it grows in wet weeks.

### 6.7 Draft numbers (the style of `data/units.js`)

Only new units. Reused units keep their data (bacterium, Chlamydomonas, root fungus, Paramecium, Stentor, mat, stromatolite, Chara, peat moss, Lystrosaurus, conodont); each one's `era` overlaps `[252, 201]` or has `kinEra`. The Reptiles are about 10 % above the template (kingdoms.md › level template) and cost more; each developed form costs × `DEV_COST_MULT`.

```js
  // ───────────── Reptiles, chapter 4 (new kingdom) ─────────────
  megachirella: { chapter: 4, kingdom: 'reptiles', tier: 1, form: 'base', name: 'Megachirella', era: [242, 238], link: 2, body: 'neutral', tol: ['land', 'drought'], o2: 0,
    att: 4, def: 3, dmg: [1, 2], hp: 6, speed: 6, growth: 11, cost: { protein: 1.5, sugar: 1 }, shots: 0, traits: [], shape: 'lizard',
    fact: 'The oldest known relative of lizards and snakes, from the Dolomites in Italy: 240 million years old.' },
  clevosaurus: { chapter: 4, kingdom: 'reptiles', tier: 1, form: 'dev', base: 'megachirella', rel: 'relative', name: 'Clevosaurus', era: [210, 190], link: 2, body: 'neutral', tol: ['land', 'drought'], o2: 0,
    att: 5, def: 4, dmg: [1, 3], hp: 8, speed: 6, growth: 11, cost: { protein: 1.95, sugar: 1.3 }, shots: 0, traits: ['tough'], shape: 'lizard',
    variants: { env: 'coldTolerance', combat: 'camouflage' },
    fact: 'A relative of the tuatara of New Zealand. The tuatara can still hunt at 5 °C, colder than any other reptile.' },
  icarosaurus: { chapter: 4, kingdom: 'reptiles', tier: 2, form: 'base', name: 'Icarosaurus', era: [228, 215], link: 3, body: 'neutral', tol: ['land', 'drought'], o2: 0,
    att: 6, def: 5, dmg: [2, 4], hp: 13, speed: 7, growth: 8, cost: { protein: 2.5, sugar: 2.5 }, shots: 0, traits: ['fast'], shape: 'glider',
    fact: 'Skin wings on long ribs: it glided from tree to tree, like the flying lizards of Asia today.' },
  eudimorphodon: { chapter: 4, kingdom: 'reptiles', tier: 2, form: 'dev', base: 'icarosaurus', rel: 'relative', name: 'Eudimorphodon', era: [216, 203], link: 3, body: 'neutral', tol: ['land', 'drought'], o2: 0,
    att: 7, def: 6, dmg: [3, 5], hp: 16, speed: 9, growth: 8, cost: { protein: 3.25, sugar: 3.25 }, shots: 0, traits: ['fly'], shape: 'pterosaur',
    variants: { env: 'coldTolerance', combat: 'keenEyes' },
    fact: 'One of the first pterosaurs, from Italy. Its wing was skin held by one very long finger. It ate fish.' },
  euparkeria: { chapter: 4, kingdom: 'reptiles', tier: 3, form: 'base', name: 'Euparkeria', era: [247, 245], link: 3, body: 'neutral', tol: ['land', 'drought'], o2: 0,
    att: 9, def: 7, dmg: [4, 7], hp: 28, speed: 7, growth: 5, cost: { protein: 5, sugar: 4 }, shots: 0, traits: ['fast'], shape: 'archosaur',
    fact: 'A small hunter from South Africa, close to the common ancestor of crocodiles and dinosaurs.' },
  eoraptor: { chapter: 4, kingdom: 'reptiles', tier: 3, form: 'dev', base: 'euparkeria', rel: 'group', name: 'Eoraptor', era: [231, 228], link: 3, body: 'neutral', tol: ['land', 'drought'], o2: 0,
    att: 11, def: 9, dmg: [5, 9], hp: 35, speed: 8, growth: 5, cost: { protein: 6.5, sugar: 5.2 }, shots: 0, traits: ['fast'], shape: 'theropod',
    variants: { env: 'coldTolerance', combat: 'swiftMovement' },
    fact: 'One of the first dinosaurs, from Argentina. It was as long as a dog and ate small animals, and maybe plants too.' },
  rutiodon: { chapter: 4, kingdom: 'reptiles', tier: 4, form: 'base', name: 'Rutiodon', era: [228, 210], link: 4, body: 'neutral', tol: ['water', 'land', 'stagnant', 'drought'], o2: 18,
    att: 13, def: 12, dmg: [9, 15], hp: 66, speed: 6, growth: 3, cost: { protein: 12, sugar: 7 }, shots: 0, traits: ['crush'], shape: 'phytosaur',
    fact: 'A phytosaur. It looked like a crocodile, but its nose holes were high up near its eyes, not at the tip of the snout.' },
  mystriosuchus: { chapter: 4, kingdom: 'reptiles', tier: 4, form: 'dev', base: 'rutiodon', rel: 'relative', name: 'Mystriosuchus', era: [216, 205], link: 4, body: 'neutral', tol: ['water', 'land', 'stagnant', 'drought'], o2: 18,
    att: 16, def: 15, dmg: [11, 19], hp: 83, speed: 6, growth: 3, cost: { protein: 15.6, sugar: 9.1 }, shots: 0, traits: ['crush', 'tough'], shape: 'phytosaur',
    variants: { env: 'acidResistance', combat: 'spines' },
    fact: 'A phytosaur with a thin snout for catching fish. One was found in rocks of the sea: it swam far from the shore.' },
  herrerasaurus: { chapter: 4, kingdom: 'reptiles', tier: 5, form: 'base', name: 'Herrerasaurus', era: [231, 228], link: 4, body: 'neutral', tol: ['land', 'drought'], o2: 19,
    att: 18, def: 16, dmg: [20, 34], hp: 165, speed: 8, growth: 1, cost: { protein: 30, sugar: 18 }, shots: 0, traits: ['doubleStrike'], shape: 'theropod',
    fact: 'One of the first big dinosaurs: a hunter 4–6 m long from Argentina.' },
  plateosaurus: { chapter: 4, kingdom: 'reptiles', tier: 5, form: 'dev', base: 'herrerasaurus', rel: 'group', name: 'Plateosaurus', era: [214, 204], link: 4, body: 'neutral', tol: ['land', 'drought'], o2: 19,
    att: 21, def: 21, dmg: [24, 40], hp: 210, speed: 7, growth: 1, cost: { protein: 39, sugar: 23.4 }, shots: 0, traits: ['tough'], shape: 'prosauropod',
    variants: { env: 'coldTolerance', combat: 'spines' },
    fact: 'A plant eater as long as a bus, with a big claw on each thumb. Its bones were found in Germany, Switzerland and Greenland.' },

  // ───────────── Sea Dwellers, chapter 4 ─────────────
  perleidus:       { tier: 1, form: 'base', era: [252, 240], link: 2, body: 'neutral', tol: ['water'], o2: 0, att: 3, def: 3, dmg: [1, 2], hp: 5, speed: 7, growth: 12, cost: { protein: 1, sugar: 1 }, traits: ['fast'], shape: 'fish' },
  ceratodus:       { tier: 1, form: 'dev', base: 'perleidus', rel: 'relative', era: [235, 70], link: 3, tol: ['water', 'stagnant'], att: 4, def: 4, dmg: [1, 3], hp: 7, speed: 6, growth: 12, cost: { protein: 1.3, sugar: 1.3 }, traits: ['tough'], shape: 'lungfish', variants: { env: 'acidResistance', combat: 'camouflage' } },
  ceratites:       { tier: 2, form: 'base', era: [243, 237], link: 3, body: 'limestone', tol: ['water'], att: 5, def: 5, dmg: [2, 4], hp: 12, speed: 5, growth: 8, cost: { protein: 2, sugar: 2 }, traits: ['jet'], shape: 'ammonite' },
  germanonautilus: { tier: 2, form: 'dev', base: 'ceratites', rel: 'relative', era: [247, 210], link: 3, body: 'limestone', tol: ['water', 'depth'], att: 6, def: 7, dmg: [3, 5], hp: 15, speed: 5, growth: 8, cost: { protein: 2.6, sugar: 2.6 }, traits: ['jet', 'tough'], shape: 'nautilus', variants: { env: 'thriftyBreathing', combat: 'camouflage' } },
  gerrothorax:     { tier: 3, form: 'base', era: [228, 200], link: 3, tol: ['water', 'stagnant'], att: 8, def: 8, dmg: [4, 7], hp: 26, speed: 4, growth: 5, cost: { protein: 4, sugar: 3 }, traits: ['noRetaliation'], shape: 'flatAmphibian' },
  mastodonsaurus:  { tier: 3, form: 'dev', base: 'gerrothorax', rel: 'group', era: [242, 235], link: 3, tol: ['water', 'land', 'stagnant'], att: 10, def: 9, dmg: [5, 9], hp: 33, speed: 5, growth: 5, cost: { protein: 5.2, sugar: 3.9 }, traits: ['tough'], shape: 'flatAmphibian', variants: { env: 'coldTolerance', combat: 'spines' } },
  nothosaurus:     { tier: 4, form: 'base', era: [245, 210], link: 4, tol: ['water', 'land'], o2: 18, att: 11, def: 11, dmg: [8, 14], hp: 55, speed: 7, growth: 3, cost: { protein: 10, sugar: 6 }, traits: ['fast'], shape: 'nothosaur' },
  tanystropheus:   { tier: 4, form: 'dev', base: 'nothosaurus', rel: 'relative', era: [243, 235], link: 4, tol: ['water', 'land'], o2: 18, att: 14, def: 13, dmg: [10, 17], hp: 69, speed: 6, growth: 3, cost: { protein: 13, sugar: 7.8 }, traits: ['pierce'], shape: 'longNeck', variants: { env: 'coldTolerance', combat: 'camouflage' } },
  cymbospondylus:  { tier: 5, form: 'base', era: [247, 237], link: 4, tol: ['water'], o2: 19, att: 16, def: 15, dmg: [18, 30], hp: 140, speed: 8, growth: 1, cost: { protein: 25, sugar: 15 }, traits: ['fast'], shape: 'ichthyosaur' },
  shonisaurus:     { tier: 5, form: 'dev', base: 'cymbospondylus', rel: 'group', era: [230, 215], link: 4, tol: ['water'], o2: 19, att: 20, def: 19, dmg: [22, 37], hp: 175, speed: 8, growth: 1, cost: { protein: 32.5, sugar: 19.5 }, traits: ['tough'], shape: 'ichthyosaur', variants: { env: 'coldTolerance', combat: 'keenEyes' } },

  // ───────────── Arthropods, chapter 4 ─────────────
  euestheria:      { tier: 1, form: 'base', era: [250, 150], link: 2, tol: ['water', 'stagnant', 'drought'], att: 3, def: 4, dmg: [1, 2], hp: 5, speed: 4, growth: 13, cost: { protein: 1, sugar: 1 }, traits: ['rollUp'], shape: 'clamShrimp' },
  triops:          { tier: 1, form: 'dev', base: 'euestheria', rel: 'relative', era: [250, 0], kinEra: true, link: 2, tol: ['water', 'stagnant', 'drought'], att: 4, def: 5, dmg: [1, 3], hp: 7, speed: 5, growth: 12, cost: { protein: 1.3, sugar: 1.3 }, traits: ['rollUp', 'tough'], shape: 'triops', variants: { env: 'acidResistance', combat: 'spines' } },
  triassoblatta:   { tier: 2, form: 'base', era: [235, 200], link: 'D', tol: ['land'], att: 5, def: 5, dmg: [2, 4], hp: 12, speed: 5, growth: 10, cost: { protein: 2, sugar: 2 }, traits: ['decomposer'], shape: 'roach' },
  triamyxa:        { tier: 2, form: 'dev', base: 'triassoblatta', rel: 'group', era: [232, 228], link: 2, tol: ['land'], att: 6, def: 7, dmg: [3, 5], hp: 15, speed: 5, growth: 9, cost: { protein: 2.6, sugar: 2.6 }, traits: ['decomposer', 'tough'], shape: 'beetle', variants: { env: 'waterSaving', combat: 'swiftMovement' } },
  rosamygale:      { tier: 3, form: 'base', era: [242, 238], link: 3, tol: ['land'], att: 8, def: 7, dmg: [4, 7], hp: 25, speed: 6, growth: 5, cost: { protein: 4, sugar: 3 }, traits: ['noRetaliation'], shape: 'spider' },
  triassaraneus:   { tier: 3, form: 'dev', base: 'rosamygale', rel: 'group', era: [230, 225], link: 3, tol: ['land', 'drought'], att: 10, def: 9, dmg: [5, 9], hp: 31, speed: 6, growth: 5, cost: { protein: 5.2, sugar: 3.9 }, traits: ['web'], shape: 'spider', variants: { env: 'coldTolerance', combat: 'venom' } },
  pemphix:         { tier: 4, form: 'base', era: [243, 235], link: 3, tol: ['water'], o2: 18, att: 11, def: 12, dmg: [8, 14], hp: 55, speed: 5, growth: 3, cost: { protein: 10, sugar: 6 }, traits: ['tough'], shape: 'lobster' },
  crayfish:        { tier: 4, form: 'dev', base: 'pemphix', rel: 'relative', era: [225, 0], kinEra: true, link: 3, tol: ['water', 'land', 'stagnant'], o2: 18, att: 14, def: 15, dmg: [10, 17], hp: 69, speed: 5, growth: 3, cost: { protein: 13, sugar: 7.8 }, traits: ['crush'], shape: 'lobster', variants: { env: 'coldTolerance', combat: 'spines' } },
  mesotitan:       { tier: 5, form: 'base', era: [230, 225], link: 4, tol: ['land'], o2: 19, att: 16, def: 15, dmg: [18, 30], hp: 140, speed: 7, growth: 1, cost: { protein: 25, sugar: 15 }, traits: ['fly'], shape: 'titanopteran' },
  gigatitan:       { tier: 5, form: 'dev', base: 'mesotitan', rel: 'relative', era: [235, 225], link: 4, tol: ['land', 'drought'], o2: 19, att: 20, def: 19, dmg: [22, 37], hp: 175, speed: 8, growth: 1, cost: { protein: 32.5, sugar: 19.5 }, traits: ['fly', 'spines'], shape: 'titanopteran', variants: { env: 'coldTolerance', combat: 'keenEyes' } },

  // ───────────── Microworld, chapter 4 (the developed forms; the bases are reused) ─────────────
  desertCrust:     { tier: 1, form: 'dev', base: 'bacterium', rel: 'group', name: 'Desert-crust cyanobacterium', era: [3000, 0], kinEra: true, link: 1, tol: ['land', 'drought'], traits: [], shape: 'mat', variants: { env: 'coldTolerance', combat: 'camouflage' } },
  coccolith:       { tier: 2, form: 'dev', base: 'chlamydomonas', rel: 'group', name: 'Coccolithophore', era: [215, 0], link: 1, body: 'limestone', tol: ['water'], traits: ['tough'], shape: 'coccolith', variants: { env: 'coldTolerance', combat: 'limestoneShell' } },
  rootWeb:         { tier: 3, form: 'dev', base: 'rootFungus', rel: 'group', name: 'Root-web fungus', era: [245, 0], kinEra: true, link: 'D', tol: ['land', 'cold'], traits: ['waterRoots'], shape: 'fungus', variants: { env: 'waterSaving', combat: 'acidSecretion' } },
  // stats: × 1.25 of the reused base, cost × DEV_COST_MULT (data-check)

  // ───────────── Flora, chapter 4 ─────────────
  pleuromeia:      { tier: 2, form: 'base', era: [251, 245], link: 1, tol: ['land', 'drought'], att: 4, def: 7, dmg: [2, 4], hp: 14, speed: 2, growth: 8, cost: { protein: 2, sugar: 2 }, traits: ['regrow'], shape: 'pleuromeia' },
  isoetites:       { tier: 2, form: 'dev', base: 'pleuromeia', rel: 'relative', era: [245, 0], kinEra: true, link: 1, tol: ['water', 'land', 'drought'], att: 5, def: 9, dmg: [3, 5], hp: 17, speed: 2, growth: 8, cost: { protein: 2.6, sugar: 2.6 }, traits: ['regrow'], shape: 'quillwort', variants: { env: 'acidResistance', combat: 'thickBark' } },
  dictyophyllum:   { tier: 3, form: 'base', era: [230, 180], link: 2, tol: ['land'], att: 7, def: 8, dmg: [3, 6], hp: 26, speed: 2, growth: 5, cost: { protein: 4, sugar: 3 }, traits: ['shooter'], shots: 6, shotWord: 'spores', shape: 'fern' },
  dicroidium:      { tier: 3, form: 'dev', base: 'dictyophyllum', rel: 'group', era: [250, 200], link: 2, tol: ['land', 'drought'], att: 9, def: 10, dmg: [4, 8], hp: 32, speed: 2, growth: 5, cost: { protein: 5.2, sugar: 3.9 }, traits: ['shooter'], shots: 8, shotWord: 'seeds', shape: 'seedFern', variants: { env: 'coldTolerance', combat: 'thickBark' } },
  voltzia:         { tier: 4, form: 'base', era: [252, 230], link: 2, tol: ['land', 'drought'], att: 10, def: 14, dmg: [8, 13], hp: 65, speed: 0, growth: 3, cost: { protein: 10, sugar: 6 }, traits: ['immobile', 'resinHeal'], shape: 'conifer' },
  petrifiedTree:   { tier: 4, form: 'dev', base: 'voltzia', rel: 'relative', name: 'Petrified Forest tree', era: [225, 207], link: 2, tol: ['land', 'drought'], att: 13, def: 17, dmg: [10, 16], hp: 80, speed: 0, growth: 3, cost: { protein: 13, sugar: 7.8 }, traits: ['immobile', 'fallingTrunk'], shape: 'conifer', variants: { env: 'coldTolerance', combat: 'thickBark' } },
  ginkgoites:      { tier: 5, form: 'base', era: [250, 0], kinEra: true, link: 3, tol: ['land'], att: 14, def: 18, dmg: [16, 26], hp: 160, speed: 0, growth: 1, cost: { protein: 25, sugar: 15 }, traits: ['immobile', 'tough'], shape: 'ginkgo' },
  bjuvia:          { tier: 5, form: 'dev', base: 'ginkgoites', rel: 'relative', era: [210, 195], link: 3, tol: ['land', 'drought'], att: 18, def: 23, dmg: [20, 32], hp: 200, speed: 0, growth: 1, cost: { protein: 32.5, sugar: 19.5 }, traits: ['immobile', 'venom'], shape: 'cycad', variants: { env: 'coldTolerance', combat: 'spines' } },

  // ───────────── Wild, chapter 4 ─────────────
  thrinaxodon:     { tier: 1, era: [251, 247], link: 2, tol: ['land', 'cold'], att: 3, def: 4, dmg: [1, 2], hp: 6, speed: 5, growth: 12, traits: ['rollUp'], shape: 'cynodont' },
  saurichthys:     { tier: 2, era: [251, 201], link: 3, tol: ['water', 'cold'], att: 6, def: 4, dmg: [2, 5], hp: 11, speed: 8, growth: 8, traits: ['fast'], shape: 'pikeFish' },
  mixosaurus:      { tier: 2, era: [245, 235], link: 3, tol: ['water', 'cold'], att: 6, def: 5, dmg: [2, 4], hp: 13, speed: 7, growth: 8, traits: ['fast'], shape: 'ichthyosaur' },
  proganochelys:   { tier: 2, era: [210, 205], link: 2, tol: ['land', 'drought'], att: 4, def: 9, dmg: [2, 3], hp: 15, speed: 3, growth: 8, traits: ['rollUp', 'tough'], shape: 'turtle' },
  neocalamites:    { tier: 2, kin: 'flora', era: [252, 180], link: 1, tol: ['water', 'land', 'stagnant'], att: 3, def: 8, dmg: [2, 3], hp: 16, speed: 0, growth: 8, traits: ['immobile', 'regrow'], shape: 'horsetail' },
  hybodus:         { tier: 3, era: [250, 80], link: 4, tol: ['water', 'stagnant'], att: 9, def: 8, dmg: [4, 8], hp: 26, speed: 7, growth: 5, traits: ['spines'], shape: 'shark' },
  placodus:        { tier: 3, era: [243, 237], link: 3, tol: ['water'], att: 8, def: 9, dmg: [4, 7], hp: 30, speed: 4, growth: 5, traits: ['crush'], shape: 'placodont' },
  cynognathus:     { tier: 3, era: [247, 237], link: 4, tol: ['land'], att: 10, def: 7, dmg: [5, 8], hp: 26, speed: 7, growth: 5, traits: ['crush'], shape: 'cynodont' },
  placerias:       { tier: 3, era: [222, 212], link: 2, tol: ['land', 'drought'], att: 7, def: 9, dmg: [4, 7], hp: 34, speed: 4, growth: 5, traits: ['tough'], shape: 'dicynodont' },
  hyperodapedon:   { tier: 3, era: [231, 221], link: 2, tol: ['land', 'drought'], att: 8, def: 8, dmg: [4, 7], hp: 30, speed: 5, growth: 5, traits: ['crush'], shape: 'rhynchosaur' },
  desmatosuchus:   { tier: 3, era: [225, 205], link: 2, tol: ['land', 'drought'], att: 7, def: 11, dmg: [4, 7], hp: 32, speed: 4, growth: 5, traits: ['spines', 'tough'], shape: 'aetosaur' },
  metoposaurus:    { tier: 3, era: [230, 220], link: 3, tol: ['water', 'land', 'stagnant'], att: 9, def: 8, dmg: [4, 8], hp: 30, speed: 4, growth: 5, traits: ['tough'], shape: 'flatAmphibian' },
  coelophysis:     { tier: 3, era: [215, 200], link: 4, tol: ['land', 'drought'], att: 10, def: 7, dmg: [5, 8], hp: 24, speed: 8, growth: 5, traits: ['fast'], shape: 'theropod' },
  greatPostosuchus: { tier: 5, boss: true, name: 'Great Postosuchus', era: [228, 206], link: 4, tol: ['land', 'drought'], att: 26, def: 21, dmg: [32, 52], hp: 1150, speed: 8, growth: 0, traits: ['crush', 'lunge'], shape: 'rauisuchian',
    fact: 'The Master of the Era: a crocodile relative 5 m long that walked on straight legs. In the Triassic, this side of the family ruled the land.' }
```

The compact lines leave out the fields that every unit has (`chapter: 4`, `kingdom`, `name`, `body: 'neutral'`, `o2: 0`, `shots: 0`, `fact`, the wild `form: 'wild'` and `kingdom: 'wild'`, the cost of the wild ones by tier); 13a writes them whole, with the facts of 12.2. Lystrosaurus (reused) stands in the Polar Forest and the rift (`tol: ['land', 'cold']`). Saurichthys and Mixosaurus have ❄ because Saurichthys and close relatives of Mixosaurus are found in Svalbard and Greenland too (one was first named after the Swedish-Finnish explorer Nordenskiöld: to check), so they can guard the Boreal Sea.

## 7. Chemistry: water, salt and the sun

### 7.1 Atoms and sources

The stored atoms stay **C, N, P**. Na and Cl appear only as free balls in the salt blueprint (as Mg, Fe, Ca and S before).

| Source | Biome | Gives a day | Atlas fact |
|---|---|---|---|
| Horsetail Reeds | Rift Valley | +15 C | giant horsetails grew on the lake shores; their stems are stiff with silica |
| Lake Mud | Rift Valley | +6 N, +1 P | as chapter 2's Swamp Mud |
| Weathered Rock | Red Desert | +4 P | as chapters 2–3; heat and cold crack the rock |
| Conifer Litter | Conifer Upland | +15 C | fallen needles and cones |
| Dicroidium Litter | Polar Forest | +15 C | the forked leaves of the southern seed fern |
| Upwelling | Tethys Sea | +8 N, +2 P | as chapters 1–3 |
| Reef Limestone | Tethys Sea | +15 C | the Triassic reefs that are now the Dolomites |
| Cold Upwelling | Boreal Sea | +6 N, +1 P | as chapter 3 |
| Phosphorite | Panthalassa Deep | +3 P | as chapters 1 and 3 |

- Sources in a biome that died still give atoms (rock is rock); the rift's sources go on under the lava's crust as "Basalt" (the same numbers; a picture change only).
- Humus, Marine Snow and Carcasses work as before. No Peat, no Coal Seam, no Charcoal: the card "The coal gap".

### 7.2 Water a day: the most precious number

**Water a day of a land colony** (chapter 2's rule, `colonyWater`) becomes:

> the biome's **rain of this week** + **near water** (`WATER_NEAR` = 4 within `WATER_NEAR_R` = 2 tiles of a river, ford, rift tile, lake after pulse 1, **waterhole** or **wadi in a wet week**) + **Roots** (`ROOTS_WATER` 4 / 8) + **the root-web fungus** (`waterRoots`, +4 for 8 in the garrison).

| Biome | Rain in a wet week | Rain in a dry week |
|---|---|---|
| Rift Valley | free (the lakes; as chapter 3's swamp before pulse 1) | free |
| Lake Basin (a salt flat, before pulse 1) | 0 (salty) | 0 |
| Red Desert | 2 | 0 |
| Conifer Upland | 4 | 2 |
| Polar Forest | 4 | 4 (no monsoon at the poles) |

- **What Water does** (as chapter 2–3): each Sugar of the Plant Meadow needs 1 Water, of the Seed Meadow ½, of the **Cycad Garden** ¼ (7.4). Water a day caps the Meadow's Sugar of that day; nothing else uses it. A colony never dies of thirst: its Meadow makes less.
- **What the child sees:** the colony card's Water line says this week and next week ("Water 6 a day now (dry week), 10 next week (wet)"), and the Meadow card says how much Sugar the Water allows. A dry week's pop-up names the colonies whose Meadows make less.
- **An example** (Medium, a desert colony): far from water 2 / 0 Water (wet / dry week); with a waterhole 6 / 4; with the waterhole and Roots 1 10 / 8. A Plant Meadow 2 (10 Sugar) is full only in a wet week; a Cycad Garden (16 Sugar, 4 Water) is full in both.
- **Licence:** a salt lake's water counts as 0 (animals and plants cannot drink it); the card "Salt water" says why.

### 7.3 Planet O₂ and CO₂

- **O₂ starts at 17 %** (`o2Start`), lower than today's 21 % (decision 13). Photosynthesis adds and breathing takes as before; rotting takes back `o2Rot` = 5 % of the O₂ above the start each week (12c's rule). Level 4 needs 18 %, level 5 19 % (`o2Need`); a Medium player with a garden and a Meadow should reach 18 % in week 2 and 19 % in week 3–4 (13c measures it). The air card: "The Triassic air had maybe less oxygen than today. Scientists argue how much."
- **No Peat Bog** (no Coal Swamp), **no fire weeks** (O₂ stays far under `FIRE_RISK_O2`).
- **CO₂ bar** (only shown, as before): starts at `co2Start` 5 (× before people burned coal and oil); photosynthesis takes it slowly down (`co2PerSugar` 0.0015, floor `co2Min` 1, never reached in one game). Pulse 2 sets it to 10 for its show ("the volcanoes doubled the CO₂"). The card ties it to the hot world.

### 7.4 Processes and buildings

| Building | Where | What it does | Opens with |
|---|---|---|---|
| Algae Garden, Protein Factory, Gene Vault, Exchange, Nests, Incubator | as chapter 3 | as chapter 3 | known |
| Plant Meadow 1–2, Grove (3), Seed Meadow (4), Roots | a land colony; the capital | as chapter 3 | known from chapters 2–3 (cellulose, lignin, water, starch) |
| **Cycad Garden** (the Meadow's level 5, new) | a land colony; the capital | 16 Sugar a day, **a quarter Water** for each (wax on the leaves keeps the water in); twice the O₂, as the Grove | the **wax** blueprint |
| **Town Hall** | one settlement | as chapter 3 (one town). Here it is the way to a home that survives the end | as chapter 3 |
| Flora's Nests | Flora only | as chapter 3 (2 Sugar a day per level, no Water) | — |
| Peat Bog | — | not in chapter 4 (no Coal Swamp); its card is not offered (`topLevel`'s way) | — |

- The Meadow's level 5 uses `levelOpens[5]` = wax and `water` per level (12c's fields). Its price is a draft for 13c (about 40 Sugar and 100 C).
- **The capital in the rift** has the Algae Garden (the lakes) and the Plant Meadow, and free Water all chapter. At the end it is lost; nothing moves its buildings.

### 7.5 New molecule blueprints

At most 8 places on a screen (chapter 2's rule); big molecules come with their large part ready.

**Building molecules**

| Molecule | The child places | Opens | Costs | The lesson |
|---|---|---|---|---|
| **Wax** (palmitic acid C₁₆H₃₂O₂, a fatty acid of wax and fat) | the long chain comes ready (15 C with their H); the child places the head: C, O, O and the H of the acid (4 pieces; the other H by one double tap) | Cycad Garden | 16 C | **one end likes water, the long tail does not**: wax and fat keep water out (and in). Leaves, insects and feathers have a coat of wax. A licence: real wax joins a fatty acid to a long alcohol; the game shows the fatty acid, and the card says so |

**Artifact molecules**

| Molecule | The child places | What it does in nature | Bonus to the Leader | Costs | Where |
|---|---|---|---|---|---|
| **Trehalose** C₁₂H₂₂O₁₁ | 2 ready glucose rings and the O that joins them **at their first carbons** (3 pieces) | a sugar that lets life dry out and wake again: tardigrades, brine shrimp eggs, the "resurrection plant", baker's yeast | the army is not hurt by ☀ (`tolerate: 'drought'`, chapter 2's urea bonus) | 12 C | Red Desert, far, guarded |
| **Salt** NaCl | 4 Na and 4 Cl into the corners of a small cube, so that no two of a kind touch (8 places) | it stays when water evaporates (salt flats, the sea); animals need it; sea turtles and crocodiles have **salt glands** and cry out the salt of the sea water they drink | **drinks sea water:** standing next to a sea, lake or river tile counts as a waterhole visit (`seaDrink`, new: 9.2) | — (Na and Cl are free balls) | Lake Basin, guarded; it is gone when the lake floods at pulse 1 if nobody took it |
| **Vitamin D₃** C₂₇H₄₄O | the two ring parts come ready (the A ring; the C–D rings with the tail), the child places the 2 C that the sunlight opened and the O of the OH (3 pieces) | **the sun makes it in the skin**: its light opens a ring in a molecule like cholesterol. Pet lizards need a UV lamp; Swedish babies get vitamin D drops because the winter sun is weak | +2 Attack, +2 Defence (the Master's pattern of cysteine) | 27 C | the Master of the Era |

- **Triplets:** **starch, cellulose and trehalose** are all glucose + glucose, joined at different places, and do different jobs (food store, wall, shield against drying). They are shown side by side when the third is met (the `TWINS` view of 12f with three).
- **Three ways to get rid of nitrogen** (an atlas card, no blueprint, all three are known): **ammonia** (chapter 1: fish wash it away, it needs much water), **urea** (chapter 2: amphibians and mammals, some water), **uric acid** (chapter 3: reptiles, birds, insects, almost no water: a dry paste). It opens at the first Reptile hired.
- **Salt as a crystal:** the model is a crystal, not a molecule (a licence, said on the card: "salt is not made of molecules; the game shows the smallest cube of it"). Its places are a grid, not bonds: **new** in the assembly code, a place kind `ion` (13c). In Advanced, Na and Cl are drawn with their charge (+ and −).
- `data-check` checks every model against its formula (C₁₆H₃₂O₂, C₁₂H₂₂O₁₁, NaCl × 4, C₂₇H₄₄O). Trehalose and the game's starch model have the same formula (C₁₂H₂₂O₁₁) but different links; `data-check` must tell them apart by their bonds, not by the formula.

## 8. The map

### 8.1 Size and layout

40 × 28 tiles (decision 6). Panthalassa, the huge ocean, is in the west and round the south. The Boreal Sea is in the north-west, the Polar Forest along the north, behind a ridge with two passes. The Tethys Sea cuts in from the east. The **Rift Valley**, where Pangaea will split, runs north–south in the middle-west; the capital lies in it between the **Lake Basin** (a salt flat) and the river. The **Red Desert** fills the rest of the middle, on both sides of the rift; the **Conifer Upland** is in the south-east, where the river rises and runs west into the rift. **Wadis** (`:`) cross the desert: one runs north–south from the ridge to the river (x 23), one runs west from the rift to the ocean (y 20).

```
          0         1         2         3
          0123456789012345678901234567890123456789
       0  ########################################
       1  #DDDDDBBBBBBBBBBPPPPPPPPPPPPPPPPPPPPPPP#
       2  #DDDDDBBBBBBBBBBPPPPPPPPPPPPPPPPPPP##PP#
       3  #DDDDDBBBBBBB#BBPPPPPPPPPPPPPPPPPPPPPPP#
       4  #DDDDDBBBBBBBBBBPPPPPPPPPPPPPPPPPPPPPPP#
       5  #DDDDDAAAAAVVVVVVPPPPPPPPPPPPPPPPPPPPPP#
       6  #DDDDDAAAAAVVVVVVA##A######A####PPPPPPP#
       7  #DDDDDAAAAAVVVVVVAAAAAA:AAAAAAAATTTTTTT#
       8  #DDDDDAAAAAVLLLLVAAAAAA:AAAAAAAATTTTTTT#
       9  #DDDDDAA#AAVLLLLVAA#AAA:AAAAAAAATTTTTTT#
      10  #DDDDDAA#AAVLLLLVAAAAAA:AAAAAAAATTTTTTT#
      11  #DDDDDAAAAAVLLLLVAAAAAA:AAAA##AATTTTTTT#
      12  #DD#DDAAAAAVLLLLVAAAAAA:AAAAAAAATTTTTTT#
      13  #DDDDDAAAAAVVVVVVAAAAAA:AAAAAAAATTTTTTT#
      14  #DDDDDAAAAAVVVVVVAAAAAA:AAAAAAAATTTTTTT#
      15  #DDDDDA#AAAVVVVVVAAAAAA:AAAAAAAATT#TTTT#
      16  #DDDDDAAAAAVVVCVV~~~AAA:AAAAAAAATTTTTTT#
      17  #DDDDDAAAAAVVVVVVAA~AAA:AAAAAAAATTTTTTT#
      18  #DDDDDAAAAAVVVVVVAA~AAA:AUUUUUUUTTTTTTT#
      19  #DDDDDAAAAAVVVVVVAA~~~=~~~=~~~UUTTTTTTT#
      20  #DDDDD:::::VVVVVVAAAAAAUUUUUUUUUTTTTTTT#
      21  #DDDDDAAAAAVVVVVVAAAAAAUUUUUUUUUTTTTTTT#
      22  #DDDDDAAAAAVVVVVVAAAAAAUUUU#UUUUTTTTTTT#
      23  #DDDDDAAAAAAAAAAAAAAAAAUUUUUUUUUTTTTTTT#
      24  #DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDTTTTTTT#
      25  #DDDDDDDDDDDDDDDDDDDDDDDD#DDDDDDTTTTTTT#
      26  #DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDTTTTTTT#
      27  ########################################
```

Legend: `V` Rift Valley, `C` the capital (in the rift), `L` Lake Basin, `A` Red Desert, `U` Conifer Upland, `P` Polar Forest, `T` Tethys Sea, `B` Boreal Sea, `D` Panthalassa Deep, `~` river, `=` ford, `:` wadi, `#` rocks.

- **Tile counts** (checked with a script on this grid): Red Desert 275, Panthalassa 206, Tethys 139, Polar Forest 119, Rift Valley 87 (+ the capital), Conifer Upland 44, Boreal Sea 39, Lake Basin 20, wadis 17, river 14, fords 2, rocks 157.
- **Realms, by a 4-way flood fill (the rift, the fords and the capital count for both):** water before pulse 1 is one area of 505 tiles in a wet week and 488 in a dry week; after pulse 1 (the lake) 508 in a dry week. Land is one area of 548 tiles in a wet week and 565 in a dry week before pulse 1, 528 / 545 after it. So no army is ever trapped by the weather; `map-check` checks all four states and the end.
- **The wadis are walls that come and go.** In a wet week the wadi at x 23 and the river make one line from the ridge to the river's spring: a land army in the middle desert must go round (the north passes at 20,6 and 27,6 through the Polar Forest, or the fords and round the spring at 30,19). In a dry week it walks straight across. The wadi at y 20 is a **water road** from the rift to the ocean in wet weeks.
- **The river** (from the Upland's spring at 29,19 west to the rift at 17,16) is permanent; the fords at 22,19 and 26,19 cross it. It is "near water" for colonies along it.
- **The ridge** (row 6, x 18–31) has two passes (20,6 and 27,6); the Polar Forest beyond it is the far north.
- The capital at 14,16 is in the rift: water armies leave by the rift north to the Boreal Sea (row 5 → 4) or by the river; land armies by the desert on both sides.

### 8.2 Objects (draft; checked against the grid: the right biome, no two on one tile, none on a river, ford, wadi or rock)

| Kind | Id | Tile | Biome | Note |
|---|---|---|---|---|
| Capital | — | 14,16 | Rift | both realms; lost at the end |
| Source | srcReeds | 16,13 | Rift | Horsetail Reeds, no guard: the day 2 target |
| Source | srcMud | 12,19 | Rift | Lake Mud, no guard |
| Source | srcRock | 18,9 | Desert | Weathered Rock |
| Source | srcLitter | 24,21 | Upland | Conifer Litter |
| Source | srcDicro | 22,3 | Polar | Dicroidium Litter |
| Source | srcUp, srcReef | 35,11 · 34,18 | Tethys | Upwelling, Reef Limestone |
| Source | srcCold | 9,2 | Boreal | Cold Upwelling |
| Source | srcPhos | 3,20 | Deep | Phosphorite |
| Blueprint | bpWax | 17,18 | Desert | near, weak guard |
| Blueprint | bpSalt | 13,9 | Lake Basin | guarded; the guard dies at pulse 1 (and the blueprint goes into the lake with it: taken by then or never) |
| Blueprint | bpTreh | 30,17 | Desert | far, guarded |
| Site | siteRift | 12,21 | Rift | rich and doomed (its card says "lava at the end") |
| Site | siteLake | 14,11 | Lake Basin | a land site before pulse 1, a water site after (the card warns) |
| Site | siteDes1, siteDes2 | 20,14 · 8,11 | Desert | each near a waterhole |
| Site | siteUp1, siteUp2 | 27,21 · 30,20 | Upland | near the river and its spring |
| Site | sitePol1, sitePol2 | 20,2 · 33,4 | Polar | far |
| Site | siteTeth1, siteTeth2 | 33,9 · 36,22 | Tethys | rich and doomed |
| Site | siteBor1, siteBor2 | 6,4 · 14,2 | Boreal | |
| Site | siteDeep1, siteDeep2 | 3,5 · 3,16 | Deep | |
| Waterhole | wh1 … wh5 | 20,12 · 27,15 · 8,14 · 29,8 · 18,22 | Desert | never dry; 9.2 |
| Lair | lair | 30,13 | Desert | the Great Postosuchus stands at 30,14 |
| Fossil Bed | `bedSlots` | 21,21 · 8,18 · 26,11 | Desert | Ghost Ranch; hidden until the fossils point to it; each slot out of every guard's zone |
| Fossil | fos1 … fos5 | 31,2 · 30,23 · 17,20 · 34,21 · 15,5 | Polar, Upland, Desert, Tethys, Rift | Lystrosaurus of Antarctica, a petrified log, the Morganucodon tooth, the Chaohusaurus mother, dinosaur footprints of Skåne |
| Lookout | look1 | 25,21 | Upland | a Petrified Forest tree, about 60 m (the 11b object) |
| Dwelling | dwHyper | 9,7 | Desert | Rhynchosaur Herd: Hyperodapedon each week (kin of the Reptiles; a stranger for the others) |
| Dwelling | dwBeetle | 20,17 | Desert | Coprolite Heap: beetles (kin of the Arthropods) |
| Dwelling | dwCycad | 26,23 | Upland | Cycad Grove (kin of Flora) |
| Dwelling | dwCocco | 12,3 | Boreal | Coccolith Bloom (kin of the Microworld) |
| Dwelling | dwCono | 4,9 | Deep | Conodont Shoal (kin of the Sea Dwellers; the last conodonts) |
| Gene Spring | spring1 | 22,9 | Desert | |
| Carcass | carcass1, carcass2 | 9,21 · 33,13 | Desert, Tethys | a dead Placerias; a fallen ichthyosaur on the sea floor |
| Volcanic fissure | vent | 15,20 | Rift | only a picture until pulse 2: steam and a crack; its card says "the rift is opening" |
| Hunter spawns | — | 37,4 · 7,22 (land); 37,25 · 2,3 (water) | | |

### 8.3 Guards (draft, Medium; × the difficulty; `nFor` per kingdom set by the bot in 13g and balance 4-5)

| Ring | Guard | Tile | Army | Guards |
|---|---|---|---|---|
| Near | gWax | 17,17 | 8 Proganochelys | wax |
| | gRift | 12,22 | 8 Lystrosaurus | the rift site |
| | gRock | 18,10 | 8 Proganochelys | Weathered Rock |
| | gSalt | 13,10 | 6 Proganochelys | salt (dies at pulse 1) |
| | gCoccoDw | 12,4 | 12 conodonts | the Coccolith Bloom |
| Middle | gLake | 14,12 | 5 Desmatosuchus | the lake site (dies at pulse 1) |
| | gHyperDw | 9,8 | 8 Hyperodapedon (alt: 10 Proganochelys) | the Rhynchosaur Herd |
| | gBeetleDw | 20,18 | 6 Placerias | the Coprolite Heap |
| | gDes1 | 20,15 | 6 Hyperodapedon (alt: 6 Placerias) | desert site 1 |
| | gDes2 | 8,12 | 5 Desmatosuchus | desert site 2 |
| | gFord1 | 22,18 | 6 Coelophysis (alt: 6 Cynognathus) | the west ford |
| | gFord2 | 26,18 | 6 Placerias | the east ford |
| | gCold | 9,3 | 10 Mixosaurus | Cold Upwelling |
| | gBor1 | 7,4 | 6 Mixosaurus, 6 Saurichthys | Boreal site 1 |
| | gConoDw | 4,10 | 14 conodonts, 4 Saurichthys | the Conodont Shoal |
| | gDeep1 | 3,6 | 6 Hybodus | Deep site 1 |
| Far | gTreh | 30,16 | 6 Coelophysis, 3 Desmatosuchus (alt: 8 Desmatosuchus) | trehalose |
| | gUp1 | 27,20 | 8 Placerias | Upland site 1 |
| | gUp2 | 30,21 | 3 Herrerasaurus (alt: 10 Coelophysis) | Upland site 2 |
| | gLitter | 24,22 | 8 Cynognathus | Conifer Litter |
| | gCycadDw | 26,22 | 2 Bjuvia, 6 Proganochelys (alt: 10 Proganochelys) | the Cycad Grove |
| | gUpw | 35,12 | 8 Placodus | Upwelling |
| | gReef | 34,19 | 10 Saurichthys, 4 Placodus | Reef Limestone |
| | gTeth1 | 33,10 | 6 Hybodus | Tethys site 1 |
| | gTeth2 | 36,23 | 3 Shonisaurus (alt: 8 Hybodus) | Tethys site 2 |
| | gBor2 | 14,3 | 14 Mixosaurus | Boreal site 2 |
| | gPhos | 3,21 | 10 Germanonautilus (alt: 8 Hybodus) | Phosphorite |
| | gDeep2 | 3,17 | 3 Cymbospondylus (alt: 8 Hybodus) | Deep site 2 |
| | gPol1 | 21,2 | 10 Lystrosaurus | Polar site 1 |
| | gPol2 | 33,5 | 8 Cynognathus, 6 Thrinaxodon | Polar site 2 |
| | gDicro | 22,4 | 8 Cynognathus | Dicroidium Litter |
| Boss | boss | 30,14 | 1 Great Postosuchus | the Lair |

- **`alt`** is the army for a kingdom whose own creature or kin the guard is (Hyperodapedon and Coelophysis are kin of the Reptiles; Herrerasaurus, Bjuvia, Germanonautilus, Shonisaurus and Cymbospondylus are line creatures), as chapter 3's own-kingdom armies.
- 31 guards (5 near, 11 middle, 15 far) and the boss; every guard tile checked against the grid like the objects (the right biome, no two on a tile).
- **The reshuffle from the first build** (`shuffle`), as chapter 3: the near blueprint and sources among the near slots, the far blueprints among theirs, the sites of a biome swap with each other, the waterholes among 7 waterhole slots (5 used; each keeps a desert site within 3 tiles), the three `bedSlots`. The capital, the biomes, the river, the fords, the wadis, the ridge, the Lair and the hunters' spawns never move. `map-check` checks 200 seeds.
- **`nFor` (balance 4-5):** the army column is the draft; per kingdom (data/maps/ch4.js): gDes1 Hyperodapedon Flora 13, Microworld 4; gDes2 Desmatosuchus Flora 11, Microworld 4; gBor1 6 + 6 Sea Dwellers 4 + 4, Flora 11 + 11, Arthropods 4 + 4; gBor2 Mixosaurus Sea Dwellers 10, Flora 26; gUp1 Placerias Flora 22, Reptiles 4, Microworld 5, Arthropods 4; gPol1 Lystrosaurus Flora 20, Reptiles 5, Microworld 8, Arthropods 5; gPol2 Cynognathus + Thrinaxodon Flora 16 + 12, Reptiles 5 + 3, Microworld 7 + 5, Arthropods 4 + 3; the rest as 13g (docs/balance.md › Session 13g, Balance 4-5). **Balance 4-5b:** gPol1 Flora 22, Reptiles 4, Microworld 9, Sea Dwellers 8; gPol2 Flora 18 + 13, Microworld 8 + 6, Sea Dwellers 6 + 5; gBor2 Flora 30; gUp2's `alt` Coelophysis Reptiles 5.
- **Guards and pulse 1:** the two guards in the Lake Basin (Proganochelys, Desmatosuchus: 🐾 ☀) die at pulse 1 (`wilds: true`, 12e), as chapter 3's swamp guards did. The lake site is then free, but only for water armies.
- **Guards and the weather:** a guard never stands on a wadi. A guard whose tile is next to a wadi can be fought from the wadi only in the week that lets the army stand there.

## 9. New mechanics, in the spirit of HMM3

Two new mechanics (the monsoon and the waterholes) and the fifth kingdom. Everything else is chapter 3's.

### 9.1 The monsoon (HMM3: "the week of …", but a calendar the child can read)

- **Data:** `CHAPTERS[4].monsoon` by difficulty, one word a week: `wet` or `dry`. Medium: wet, dry, dry, wet, **wet** (pulse 1's week: the Long Rain), dry, dry, dry. Hard: wet, dry, dry, dry, wet, dry, dry, dry. Easy (10 weeks): wet, dry, wet, dry, wet, **wet**, dry, wet, dry, wet.
- **What a week changes, and nothing else:** (1) the rain of the Desert and the Upland (7.2); (2) the **wadis** (💧 in a wet week, 🐾 ☀ in a dry one); (3) Flora's forest grows on desert tiles only in wet weeks.
- **What the child sees:** a HUD chip beside the day ("🌧 wet week · ☀ in 3 d" / "☀ dry week · 🌧 in 10 d"); the week's pop-up starts with the weather and the colonies whose Water drops; the colony card says this week's and next week's Water; the map draws wadis blue with ripples in a wet week and sand-coloured with cracks in a dry one.
- **The change at the week's start:** a Leader whose army cannot breathe on its tile (a water army on a dried wadi, a land army on a wadi that filled) moves to the nearest tile where it breathes (`breathFree`, 12e). A path never ends on a wadi on the last day of a week whose next week changes it (the rule of 12d: "a day never ends over the water"). A water colony cannot stand on a wadi (`noSite`).
- **Code:** a biome may have `byWeek: { wet: [...], dry: [...] }` in place of `cond` (the wadi), and a `rain: { wet, dry }` in place of `water` (the Desert, the Upland). `tileRealm` and `colonyWater` read the week. This is the one new rule of the map.
- **Licence:** in the real world a monsoon comes once a year; a game week stands for a season. The card "The Pangaean megamonsoon" says it.

### 9.2 Waterholes (HMM3: the Oasis and the Watering Hole)

- **An object on desert tiles** (5 on the map), drawn as a small blue pool with a ring of green; never dry (a spring).
- **For colonies:** it is near water (`WATER_NEAR` 4 within 2 tiles), in every week.
- **For armies:** a Leader that steps on it drinks: its army has no ☀ penalty (no × 1.5 move, no −1 Speed and −2 Defence) for `WATERHOLE_DAYS` = 3 days. Once per Leader per week. The Leader card shows "💧 3 d"; the path preview counts the free days. A fact on its card: "In a dry season animals walk far to a waterhole, and hunters wait there."
- **Salt** (7.5) gives `seaDrink`: next to a sea, lake or river tile counts as a visit.
- **Why it is the HMM3 way:** an object that a hero visits for a short bonus, the reason to walk one way and not another, and a place where neutrals wait. It makes the desert crossable for the kingdoms without ☀, but only in steps.

### 9.3 The fifth kingdom and the second home

- **The Reptiles** (6.2): the HMM3 "faction with its own play": few strong stacks, the desert as native ground (no ☀ penalty anywhere), and instincts about the sun.
- **The second home** (the Town Hall of 12d) is no longer an option but the plan: the capital dies at the end. The goal line offers it in week 3 (12.3).
- **Dwellings of other kingdoms** (5 of them, 8.2), the lookout, the Gene Spring and carcasses as before.

## 10. The catastrophe: the Long Rain, then the volcanoes of the rift

### 10.1 Two pulses

| | Explorer | Scientist | Expert |
|---|---|---|---|
| Pulse 1, "The Long Rain" (the Carnian Pluvial Episode) | day 36 | day 29 | day 29 |
| Pulse 2, "The volcanoes of the rift" (the end-Triassic), the end | day 64 | day 50 | day 50 |

- **Pulse 1.** The Lake Basin becomes 💧 (a lake). In every colony there the stacks that do not live in 💧 die (land reptiles, spiders, plants of the salt flat); a settlement below `SETTLE_MIN` is lost; creatures of both realms (Mystriosuchus, Mastodonsaurus, the crayfish, Isoetites, the peat moss) live on. The two guards there die (`wilds`). A Leader whose army cannot breathe on its tile moves (`breathFree`). The salt blueprint, if still on the map, is lost in the lake. The week of the pulse is wet everywhere (the calendar already says so). The game goes on.
- **Pulse 2.** The Rift Valley dies under lava (`deadPassable`: passable, nothing lives there; the capital is lost, `capitalCounts` off), the Tethys dies (the reefs dissolve), the Lake becomes 💧 ⚗, the Conifer Upland 🐾 ☀, the Panthalassa Deep 💧 ⬇ ◌. The Red Desert, the Polar Forest and the Boreal Sea do not change. Then the result.
- **The HUD:** "🌧 The Long Rain in: 9 days", then "🔥 The volcanoes in: 21 days". The survival counter counts for the end; before pulse 1 its list has the second part (chapter 3's), "At pulse 1 you lose: the settlement on the salt flat (6 Euparkeria)"; from day 3 it also says "At the end: your capital (lava)".
- **Warnings:** day 3, the mentor: "This valley is where the Earth will crack open. Your home will not last: find a second home far from the rift." 7 days and 1 day before each pulse (12e's hints with this chapter's words). The goal line points to the Town Hall in week 3.
- **"Await the catastrophe"** skips to the next pulse, as before.

### 10.2 On the map

- **Pulse 1** (about 3 s): grey rain sweeps from the west over the whole map; the salt flat fills with water from its edges; the wadis fill; the banner "It rains and rains. The salt flat becomes a lake."
- **Pulse 2** (about 4.5 s): the fissure in the rift glows red, lava spreads north and south along the rift, grey haze moves east; the Tethys turns dark, the lake a sour yellow-green, the Upland brown; then each settlement's fate. The banner "The Earth cracked open. Lava, heat and acid rain!" then "Life survived in N biomes."
- **The picture chain** (`cat.chain`): volcanoes in the rift → CO₂ and SO₂ in the air → short cold winters, then a hot climate and acid rain → lakes and the shallow sea get sour, reefs dissolve → forests burn, ferns come back first → most life dies; the dinosaurs take the empty world. The line: "Many scientists think this is how it happened. Acid rain made Swedish lakes sour too, 50 years ago, and Sweden still spreads lime on them."

### 10.3 Data (the style of `data/chapters.js`)

```js
  4: {
    name: 'Dawn of the Reptiles', era: [252, 201], eraName: 'Triassic', map: 'ch4', realms: true,
    // new (9.1): the weather of each week by difficulty
    monsoon: { easy: ['wet', 'dry', 'wet', 'dry', 'wet', 'wet', 'dry', 'wet', 'dry', 'wet'],
      medium: ['wet', 'dry', 'dry', 'wet', 'wet', 'dry', 'dry', 'dry'], hard: ['wet', 'dry', 'dry', 'dry', 'wet', 'dry', 'dry', 'dry'] },
    cat: {
      name: 'Triassic extinction', icon: '🔥', deadPassable: true, capitalCounts: false, capitalSafeUntilEnd: true, card: 'endTriassic',
      days: { easy: 64, medium: 50, hard: 50 },
      changes: { rift: null, lakeBasin: ['water', 'acid'], tethys: null, upland4: ['land', 'drought'], panthalassa: ['water', 'depth', 'stagnant'] },
      pulses: [
        { name: 'The Long Rain', icon: '🌧', days: { easy: 36, medium: 29, hard: 29 }, changes: { lakeBasin: ['water'] }, wilds: true,
          banner: 'It rains and rains. The salt flat becomes a lake.', card: 'longRain', show: 'rain', from: { x: 1, y: 14 } },
        { name: 'The volcanoes of the rift', icon: '🔥', days: { easy: 64, medium: 50, hard: 50 },
          changes: { rift: null, lakeBasin: ['water', 'acid'], tethys: null, upland4: ['land', 'drought'], panthalassa: ['water', 'depth', 'stagnant'] },
          banner: 'The Earth cracked open. Lava, heat and acid rain!', card: 'endTriassic', show: 'volcano', glow: true, from: { x: 15, y: 20 }, co2: 10 }
      ],
      chainTitle: 'Why so much life died',
      chain: [{ pic: 'volcano', text: 'Volcanoes erupt in the rift' }, { pic: 'gas', text: 'CO₂ and SO₂ fill the air' },
        { pic: 'heat', text: 'Short cold winters, then heat and acid rain' }, { pic: 'sourSea', text: 'Lakes and the shallow sea get sour' },
        { pic: 'fernSpike', text: 'Forests burn, ferns come back first' }, { pic: 'dying', text: 'Most life dies; the dinosaurs take over' }],
      chainNote: 'Many scientists think this is how it happened. Acid rain made Swedish lakes sour too, 50 years ago.',
      capitalTip: 'Lava covered your home in the rift. Build homes far from the rift in time, with {n} creatures that can live there at the end.',
      why: 'The end-Triassic extinction: huge volcanoes where Pangaea split made the world hot and the lakes and the sea sour.',
      fact: 'About three of every four kinds of living things died out. The dinosaurs survived and took over the world.'
    },
    K: { easy: 2, medium: 3, hard: 3 },
    o2Start: 17, o2Need: { 4: 18, 5: 19 }, o2Rot: 0.05, co2Start: 5, co2Min: 1, co2PerSugar: 0.0015,
    boss: 'greatPostosuchus',
    hunters: [{ u: 'hybodus', n: 6, notFor: ['flora'] }, { u: 'cynognathus', n: 6, notFor: ['flora'] },
      { u: 'coelophysis', n: 8, notFor: ['reptiles', 'flora'] }, { u: 'placerias', n: 6, for: ['flora'] }],
    kingdoms: ['arthropods', 'sea', 'micro', 'flora', 'reptiles'],
    start: { stock: { C: 90, N: 25, P: 6, sugar: 35, protein: 30, dna: 2 }, buildings: { centre: 1, garden: 1, meadow: 1, protein: 1, nest1: 1, nest2: 1 }, leaderLevel: 2 },
    legacy: { from: 3, known: ['glucose', 'glycine', 'nucleotide', 'water', 'cellulose', 'lignin', 'starch'], mol: 'cysteine' },
    opens: { incubator: { centre: 1 } },
    prices: { incubator: [{ sugar: 20, C: 60 }] }
  }
```

`ERAS[3]` already names chapter 4 ("Dawn of the Reptiles", 🔥, "the deserts"); the Earth screen's locked card becomes a real one. `unitCosts` and `hunterCount` are 13g's, if the bot asks for them. The cards `longRain` and `endTriassic` are written in 13f; until then the fields stay off, as 12a did.

## 11. Difficulty

| | Explorer | Scientist | Expert |
|---|---|---|---|
| Days before pulse 1 / the end | 36 / 64 | 29 / 50 | 29 / 50 |
| Biomes with life needed (K) | 2 | 3 | 3 |
| Dry weeks (the monsoon calendar) | 4 of 10 | 5 of 8 | 6 of 8 |
| A waterhole's drink lasts | 4 days | 3 days | 3 days |
| Neutrals' strength | × 0.7 | × 1 | × 1.2 |
| Starting atoms and molecules | × 1.5 | × 1 | × 0.7 |
| Hunters | 1 | 2 | 3 (if the list allows: 12g's note) |
| Undo the last move | yes | yes | no |

- **The intended ways to win.** Explorer: a town in the Red Desert by a waterhole (or in the Polar Forest), and one water biome (the Boreal Sea or the lake after the Long Rain). Scientist: three of the six biomes that stay, one of them reached with an environment variant. Expert: the same in drier weeks against stronger guards.
- **Targets for the bot:** as chapters 1–3 (good 70–90 % Medium and 25–50 % Hard per kingdom, decent 20–50 % Medium, lazy and passive 0 %), now for five kingdoms; `thirsty` and `stayHome` 0 % on Medium (13).

## 12. What the chapter teaches

### 12.1 Lgr22

| Curriculum (Lgr22) | Where in chapter 4 |
|---|---|
| **Kemi 4–6:** water's properties and the water cycle | the monsoon (wet and dry weeks); evaporation leaves the salt; salt water cannot be drunk; wadis |
| **Kemi 4–6:** mixtures and how to separate them | salt from salt water by evaporation (the salt flat; the saucer at home) |
| **Kemi 4–6:** acidic and basic substances | acid rain makes the lake sour; reefs of limestone dissolve; *kalkning* of Swedish lakes |
| **Kemi 4–6:** the properties of air | low O₂, high CO₂, SO₂ in the chain |
| **Kemi 4–6:** what food is made of | fat and wax (the fatty acid); three sugars made of glucose (starch, cellulose, trehalose) |
| **Kemi 4–6:** simple particle models | wax, trehalose, vitamin D by hand; salt, the first model that is a crystal and not a molecule |
| **Kemi 7–9:** the carbon cycle; the climate | the volcanoes' CO₂; the coal gap; the coal of Skåne from the end of the Triassic |
| **Bio 4–6:** adaptations to the environment | scales, the shelled egg, uric acid, wax, resting eggs, lungfish in mud, salt glands, basking |
| **Bio 4–6:** how organisms are grouped | the reptiles: lizards, the tuatara, turtles, crocodiles, dinosaurs, pterosaurs; amphibians; seed plants: cycads, ginkgos, conifers, seed ferns; clubmosses and ferns |
| **Bio 4–6:** life cycles | the egg with a shell; eggs that wait for rain; ichthyosaurs gave birth to live young |
| **Bio 4–6:** what life is and evolution | the first dinosaurs, the first mammal relatives, reptiles that went back to the sea |
| **Bio 4–6:** photosynthesis; fungi | the Cycad Garden; root fungi bring water to plants |
| **Bio 4–6:** people's effect on nature | acid rain then and now; the CO₂ of the air today |
| **Bio 7–9:** ecosystems, mass extinctions | the end-Triassic; who survived (the far north, the small, the desert life) |
| **Geografi 4–6** (a bonus) | Pangaea splits and the Atlantic opens; deserts and monsoons (climate zones); Skåne in the Triassic |

Check against the current Skolverket text before translating, as [learning.md](learning.md) says.

### 12.2 New atlas cards (hand-written; creature, molecule, biome and source cards come from the data)

| Card | Opens when | One-line fact |
|---|---|---|
| Pangaea's red desert | the chapter starts | All the land was one continent. Its middle was a red desert, far from any sea. |
| The Pangaean megamonsoon | the first dry week | A huge continent pulls in wet sea air in summer and pushes dry air out in winter. In the game a week is a season. |
| Why "Trias"? | the first Ceratites | Three layers of rock in Germany gave the Triassic its name. |
| The coal gap | the air card, first open | For about 10 million years after the Great Dying no coal formed anywhere. |
| Thin air? | the first Nest that waits for O₂ | The Triassic air had maybe less oxygen than today. Scientists argue how much. |
| Our family lost the Triassic | the first synapsid beaten | At the start our far relatives were the commonest animals on land. At the end they were small and hid. |
| Lystrosaurus in Antarctica | the Lystrosaurus fossil | The same animal in Africa, India and Antarctica: the continents were once joined. |
| Why reptiles win the desert | the first Reptile hired | Scales keep water in, a shelled egg is a pond inside, and their waste is a dry paste. |
| Three ways to get rid of nitrogen | the first Reptile hired | Fish let out ammonia, we make urea, reptiles and birds make uric acid: less and less water. |
| Warmed by the sun | the first Bask | A lizard warms up in the sun before it can run fast. |
| A tail to leave behind | the first Tail Drop | Many lizards drop their tail to escape and grow a new one. |
| Did dinosaurs roar? | the first Boom | Maybe not: many scientists think big dinosaurs boomed with a closed mouth, like crocodiles. They still argue. |
| Crocodiles ruled the Triassic | the first phytosaur or the Master | In the Triassic the crocodile side of the family was more varied than the dinosaurs. |
| The first dinosaurs | the first Eoraptor or Herrerasaurus | The first dinosaurs lived 231 million years ago in Argentina. Some were as small as a dog. |
| The first pterosaurs | the first Eudimorphodon | Pterosaurs were the first animals with a backbone to fly. They were not dinosaurs. |
| A neck like a fishing rod | the first Tanystropheus | Its neck was longer than its body and tail. It fished from the water. |
| Back to the sea | the first Nothosaurus or ichthyosaur | Some reptiles went back to the sea. Ichthyosaurs gave birth to live young, as whales do. |
| Ichthyosaurs of Svalbard | the Boreal Sea | The oldest ichthyosaur bones known are from Svalbard, found by a team from Uppsala. |
| Born head first | the Chaohusaurus fossil | A fossil shows an ichthyosaur baby being born. |
| The biggest in the sea? | the first Shonisaurus | Jaw bones from England may be from an ichthyosaur 25 m long. Scientists argue about the size. |
| The last giant amphibians | the first Mastodonsaurus | Amphibians as long as a car lived in Triassic lakes. Almost all died at the end of it. |
| Eggs that wait for rain | the first clam or tadpole shrimp | Their eggs survive years of dry dust and hatch when a pool fills. |
| A beetle in old dung | the first Triamyxa | A beetle smaller than a grain of rice, kept inside fossil dung, studied by scientists from Uppsala. |
| Crayfish | the first crayfish | Burrows that scientists think crayfish dug are found in the Petrified Forest. In Sweden we eat crayfish in August. |
| A crust that holds the desert | the first desert crust | Cyanobacteria glue sand into a crust that keeps rain water. Do not step on it! |
| Chalk made by algae | the first coccolithophore | Tiny algae make plates of chalk. Later their plates made the chalk cliffs of Denmark. |
| Fungi bring water | the first root-web fungus | Most plants live with fungi on their roots: water and minerals for sugar. |
| Wax keeps water in | the wax molecule or the Cycad Garden | A leaf, an insect and a feather have a thin coat of wax. |
| Dry, then alive again | the trehalose molecule | Tardigrades and brine shrimp eggs dry for years and wake up in water. Trehalose protects them. |
| Three sugars from two glucoses | the third of starch, cellulose and trehalose | The same two pieces, joined in three ways: food, wall, shield. |
| Salt stays | the salt molecule | When salt water dries, the salt stays. That is how salt flats form. |
| Salt glands | the salt bonus, first used | Sea turtles and crocodiles cry out the salt of the sea water they drink. |
| Sun on the skin | the vitamin D molecule | Sunlight makes vitamin D in the skin. Swedish babies get vitamin D drops. |
| The Petrified Forest | the Petrified Forest tree or the log fossil | Logs of 225-million-year-old trees turned into coloured stone in Arizona. |
| Plants of Skåne | the first Dictyophyllum or Bjuvia | In the old coal mines of Bjuv and Höganäs, plants of the Triassic were found. |
| The Dolomites | the Tethys Sea | The mountains of the Dolomites in Italy are Triassic reefs. |
| The Long Rain | pulse 1 | For about a million years it rained much more. After it the dinosaurs spread. Scientists argue how much the rain was the reason. |
| The Earth cracks open | pulse 2 | Pangaea began to split. Lava covered land that is now on four continents, and later the Atlantic opened there. |
| Sour lakes | pulse 2 or a colony on the lake | Acid rain makes lakes sour. Sweden spreads lime on such lakes. |
| Dinosaurs in the cold north | the Polar Forest | Some scientists think dinosaurs got through the volcanic winters because they were warm and maybe fluffy. |
| Ghost Ranch | the fossil bed | Hundreds of Coelophysis in one place. Maybe they died at a drying waterhole and a flood buried them. Scientists argue. |
| Our tiny ancestors | the Morganucodon tooth | The first mammal relatives were as small as a mouse and maybe came out at night. |
| Fossils: Lystrosaurus, the petrified log, the Morganucodon tooth, Chaohusaurus, the Skåne footprints | each fossil | one card each, as chapters 1–3 |

At home, with an adult: drops of water on a cabbage leaf and on a waxed paper (wax keeps water out); salt water in a saucer on a windowsill for a few days (the water goes, the salt stays); dry baker's yeast in warm sugar water (it was dry, now it bubbles: dried life wakes up); a piece of chalk in vinegar (acid dissolves limestone, as the Tethys reefs); a raisin and a grape side by side (what drying does).

### 12.3 Tutorial, mentors, quests

- **The goal line of chapter 4** (`TUTORIAL_CH4`): the Horsetail Reeds → the wax blueprint → the Gene Vault → the Lake Mud (N) → **drink at a waterhole** → **the first desert site by a waterhole** (the colony's Water line) → the Incubator and the second Leader → **"Your home will not last: raise a town far from the rift"** (week 3: the Town Hall in a biome that stays) → the Cycad Garden in the town → before pulse 1, if a settlement stands on the salt flat: "the flat will flood" → before the end: "your lake needs ⚗", "your Upland needs ☀" → "Now settle {k} biomes that stay".
- **New stage hints:** `rift4` (day 3: the home will not last), `dryWeek` (the first dry week: the colonies whose Meadows make less), `waterhole1` (the first waterhole seen), `wadiWet` (a path blocked by a wet wadi: "wait for the dry week or go round"), `bask1` (the first Reptile battle), `town4` (the Town Hall built).
- **Mentors:** Dr. Ada Ammon about Ghost Ranch, Lystrosaurus in Antarctica, the ichthyosaurs and Skåne; Professor Otto Oxy about thin air, the sun, basking and vitamin D; Dr. Mira Micro about the desert crust, trehalose and tardigrades, coccolithophores and root fungi; Dr. Leo Lava about the rift, the CAMP volcanoes, acid rain and *kalkning*.
- **Quest kinds added:** "Drink at a waterhole with {n} Leaders", "Cross the desert in a dry week", "Build the Cycad Garden", "Raise a town far from the rift", "Bask before a strike" (the Reptiles). **Quiz:** about 24 new questions from the cards above.

## 13. What the bot must learn

1. **The Reptiles:** few strong stacks; settle the desert; the auto battle uses Bask before a strike, Tail Drop on the stack that the enemy can reach, Boom when three enemy stacks stand close; `battle-check` covers whole Reptile armies.
2. **The monsoon:** read the calendar: a path across the desert for an army without ☀ goes from waterhole to waterhole, or waits for the stack's Water Saving; never end a week on a wadi that changes; a planned path through a wet wadi waits or goes round.
3. **Water:** settle the desert next to a waterhole or the river; build Roots before a run of dry weeks; the Cycad Garden in a dry colony once wax is known; the root-web fungus in a dry garrison.
4. **The doomed capital:** build the Town Hall by week 3–4 in a biome that stays, hire there, keep `SETTLE_MIN` creatures of the final conditions in it.
5. **Pulse 1:** no land settlement on the salt flat unless with creatures of both realms; after it, the lake with water creatures, and Acid Resistance before the end.
6. **Two-step biomes:** the Upland (☀ at the end), the Lake (⚗), the Deep (◌): open the variant before the end (12g's way).
7. **The O₂ gate:** a Nest 4–5 waits for 18–19 %; plants first (no bog in this chapter).
8. **Profiles** as before plus **thirsty**: a player who never drinks, ignores the calendar and settles the desert far from water. It must win clearly less than `good` on Medium (target: 0–20 %), and the game must have told it why (the colony card's Water line, the dry week's pop-up). And **stayHome** (chapter 3's `swampy` renamed for this chapter: never builds a second home): it must lose every game, told why from day 3.

`docs/balance.md` gets a chapter 4 part with the same tables, five kingdoms.

## 14. Build plan (sessions)

Each session is the size of a past one, ends playable, runs the checks of [tech.md](tech.md); chapters 1–3 stay as they are after every session (their checks and bot tables do not change).

| Session | What | Checks at its end |
|---|---|---|
| **13a. Data and the frame** | `CHAPTERS[4]` (the monsoon data, read only from 13c), `MAPS.ch4` with `legend`, `shuffle` and `bedSlots`; `lines[4]` of the four old kingdoms and the Reptiles' line as data (not playable yet); the units, biomes (`rift`, `lakeBasin`, `desert`, `upland4`, `polar4`, `tethys`, `boreal`, `panthalassa`; the wadi drawn as desert until 13c), sources; the legacy from chapter 3 (`mol: 'cysteine'`); the Earth screen opens chapter 4; `Shift+4`; the colours and patterns of the new biomes | `data-check` (era 252–201, the reach table of 5.2 for five kingdoms, every Reptile has ☀, every unit has a realm), `map-check` on all four maps (both realms connected before and after pulse 1, 200 seeds), chapters 1–3 bot tables unchanged |
| **13b. The Reptiles** | the 5th kingdom playable: `KINGDOMS.reptiles` (`lines[4]`, Leader names, emblem), the instincts Bask, Tail Drop, Boom; five kingdom cards on the start screen; the Reptile silhouettes | `battle-check` (each instinct; the Reptiles against every guard tier; 2000 random battles that all end; auto = quick), `ui-check` (five cards at 740 × 360 and 873 × 393 in three languages), `newbie-check` days 1–7 for the Reptiles |
| **13c. Water** | the monsoon (`monsoon`, the HUD chip, the week's pop-up, the colony card's two Water numbers; biomes with `rain` and `byWeek`; the wadi's realm by the week, `breathFree` at the change, the path rule); waterholes (near water, the drink, the badge, `WATERHOLE_DAYS`); `waterRoots`; the Cycad Garden (`levelOpens[5]`); the blueprints wax, trehalose, salt (the `ion` place kind), vitamin D; `seaDrink`; O₂ from 17 % and the CO₂ bar | `economy-check --ch4` (Water and Sugar by week, wet and dry, with and without a waterhole; O₂ 18 % by week 2 and 19 % by week 3–4 on Medium), `blueprint-check` (≤ 8 places, both modes; trehalose and starch told apart), `map-check` (the realms in wet and dry weeks), `evolution-check` (a desert crossing with a drink; a Leader on a wadi at the change); a short real-tap test of a wet-week change |
| **13d. Creatures, battle and the map's things** | the silhouettes of the other new units; the wild ones and the Great Postosuchus; battle fields of the new biomes (rift lakes and reeds, dunes and rocks, conifer logs, Dicroidium, reefs, floes); the dwellings of other kingdoms; the lookout; the fissure | `battle-check` (each trait, 2000 random battles of chapter 4, auto = quick), `evolution-check`, `ui-check` |
| **13e. The catastrophe in two pulses** | pulse 1 (the lake floods, `wilds`, the salt lost, the wet week), pulse 2 (the rift's lava and the lost capital, the dead Tethys, ⚗ in the lake, ☀ in the Upland, ◌ in the Deep), the shows (rain; lava along the rift), the picture chain (a new `fernSpike` picture), the Ghost Ranch bed and ★★★, the Master's vitamin D | `chapter-check` for chapter 4 (each pulse changes what the data says; the capital is lost at the end and a town counts; the guards that die at pulse 1), `overlap-shots` of the new windows |
| **13f. Learning and the three languages** | the atlas cards of 12.2 (after the "to check" facts of 15 are checked); the goal line and hints of 12.3; quests and quiz; the mentors' lines; Russian and Swedish for every new text | `i18n-check`, `quests-check --ch4`, `newbie-check` (the goal line leads each of the five kingdoms to a town in a biome that stays before pulse 1 on Easy), texts read at 873 × 393 |
| **13g. The bot and the balance** | the bot of 13 (`tools/bot.js --ch 4`); `thirsty` and `stayHome`; `docs/balance.md` for chapter 4; guards (`nFor`), days, prices, `unitCosts`, the calendar tuned; `mistakes-check --ch 4` (no town before the end, a dry colony far from water, land creatures on the salt flat at pulse 1, no ⚗ on the lake, an army stuck by a wet wadi) | the bot table inside its ranges for five kingdoms; every mistake winnable on Easy or explained |
| **13h. Playtest and the gallery** | a playtest with real taps of the Reptiles and one other kingdom through a dry week and pulse 1; the UI sweep; READMEs in three languages; the gallery card; `sw-build`, versions | `overlap-shots` with 0 problems, `sound-check`, the run order of [tech.md](tech.md) |

- **The order can stop early.** After 13c the chapter can be walked and built in, with its weather; after 13e it can be won and lost.
- **Risk 1: the map that changes by the week.** Wadis touch the path, the realms, the AI and the bot. It is kept to one biome and one rule, and 13c ends with a real-tap test before anything else builds on it. If it is too much, the fallback is wadis as plain desert and the monsoon as rain only.
- **Risk 2: five kingdoms.** The start card at 740 × 360 (13b's first check) and the bot's run time (5 kingdoms × 6 profiles × 3 difficulties × 48 seeds): 13g may run the slow profiles on 24 seeds, as 12g did.
- **Risk 3: chapter 3's balance is still out of range** in two places (the good Arthropods on Medium, decent Flora above good). Chapter 4's bot builds on chapter 3's; fix or accept that first.
- **Risk 4: a capital that always dies** may feel unfair. The answer is the warning from day 3, the goal line's town in week 3 and the survival list's "At the end: your capital (lava)". The 13h playtest must show that the child understood it before pulse 2.
- **Not in these sessions:** the dinosaurs' age (chapter 5), the Warm-blooded kingdom (chapter 6), a heat condition, a random calendar per seed, a neutral town of another kingdom, real graphics.
- **13a as built** (where it differs from this draft; the decisions of 2 are taken as recommended). (1) `CHAPTERS[4]` is 10.3 with these changes: `kingdoms` are the four old ones — the Reptiles have `KINGDOMS.reptiles.lines[4]` but stay out of the list until 13b, so `chapterKingdoms(4)` does not offer them; `cat.changes` names every biome that stays, also those the end does not change (`desert`, `polar4`, `boreal`), because `data-check`'s reach table takes the biomes that stay from its keys; no atlas `card` on the catastrophe or its pulses (13f); the pulses' shows (`rain`, `volcano`) and the chain's `fernSpike` picture fall back to drawn ones until 13e; `monsoon` is data that nothing reads (13c). The legacy is `{ from: 3, known: [glucose, glycine, nucleotide, water, cellulose, lignin, starch], mol: 'cysteine' }`; the start has chapter 3's buildings (the Plant Meadow too), so the start card's known line is chapter 3's. As data alone the chapter already runs to its end: pulse 1 floods the Lake Basin, pulse 2 ends it and the capital is lost with the rift (a Node game of each old kingdom on Easy and Hard ends on day 65 / 51 with a result). (2) **The units** of 6.7 with the draft numbers, each with `chapter: 4` and a child's fact; every Reptile has ☀ in `tol`. The new silhouettes borrow drawn ones (`SHAPE_LIKE` in art/units.js: the archosaurs and the glider → lizard, the theropods and the rauisuchian → gorgonopsian, the ichthyosaurs → shark, the beetle → roach, the titan insects → griffinfly, the cycad and the fern → tree fern …) until 13b/13d; `data-check` accepts a borrowed shape and prints the list. (3) **The biomes** of 5.2 as data with the letters of the map's `legend`; the wadi is its own biome `wadi` (🐾 ☀, `noSite`, `byWeek` for 13c) drawn in the desert's colour and pattern. The renderer draws the new patterns (`drawLand4`: the rift's lakes and reeds, the salt flat's cracks, dunes, conifers, forked leaves, small reefs, floes; Panthalassa's light dots like the Depths). New sources: Horsetail Reeds, Lake Mud, Conifer Litter, Dicroidium Litter, Reef Limestone; new dwellings: Rhynchosaur Herd, Coprolite Heap, Cycad Grove, Coccolith Bloom, Conodont Shoal. (4) **The map** is 8.1–8.3 (`data/maps/ch4.js`), 17 `shuffle` groups, the bed at 21,21 (`bedSlots` 21,21 · 8,18 · 26,11). One slot moved: a Horsetail Reeds slot is 13,19, not 15,21 — 15,21 is 5 tiles from the capital, out of the Leader's sight on day 1, so its first walk had no target. Off the map until their sessions: the waterholes (13c) and the fissure (13d) — `newGame` skips an object of a type that is not in `OBJECT_TYPES` — and the blueprints of wax, salt and trehalose (13c; their guards stand). An army's `alt` is still for the player's own kingdom only: the guards whose 8.3 alternative is for a kin kingdom (Hyperodapedon, Coelophysis for the Reptiles) wait for 13b. The lookout keeps its old text (13d). (5) The Earth screen opens chapter 4 when chapter 3 has a star ("Chapter 3 is passed … Now lead it into the red desert of Pangaea.", "Play chapter 4" next to "Play chapter 3"; a locked teaser "Triassic: the red desert and the first dinosaurs" before; a line for chapter 4 passed). The start card has the intro of 4 and the line "This chapter is still being built: you can explore its map and play it to the end, but the Reptiles, the monsoon and the balance come in the next versions." `Shift+4` starts it. All new texts are in English, Russian and Swedish. (6) **Checks**: `data-check` prints chapter 4's reach table for five kingdoms (Arthropods 5, Sea Dwellers 4, Microworld 4, Flora 5, Reptiles 4 — as 5.2) and checks a kingdom's trait tolerance in every creature of it (the Reptiles' ☀); `map-check` has chapter 4's guard tiers, first needs (the Reeds, the wax blueprint) and next need (the Lake Mud): water 488 → 508 tiles after pulse 1 (the flooded basin), land 565 → 545, each one area, 200 seeds. Chapters 1–3 bot tables (`--quick`) are unchanged. Shots: `SHOTS_PART=a13` (tools/shots.js) and `earth-ch4`, `ch4-start`, `ch4-start-bottom`, `ch4-map`, `ch4-rift`, `ch4-desert` (tools/overlap-shots.js).
- **13c as built** (where it differs from this draft or fills it in). Risk 1 is taken in full, without the fallback: one biome (the wadi) and one path rule. (1) **The monsoon** (`sim/water.js`): `CHAPTERS[4].monsoon` by difficulty (Medium: wet, dry, dry, wet, wet, dry, dry, dry; it repeats after its last week). A week changes three things only: the `rain: { wet, dry }` of a biome (the Red Desert 2 / 0, the Conifer Upland 4 / 2: a land colony's Water a day), the wadi's `byWeek` (`condAt` reads it: 💧 a river tile in a wet week, 🐾 ☀ desert in a dry one, so the realms, the paths and the flyers follow; `riverTile` counts a wet wadi, so flyers cross it), and Flora's forest, which grows on a desert tile only in a wet week (`forestable`). At a week's start (`startWeek` → `monsoonWeek`, before the dwellings) a Leader or a hunter that cannot breathe on its tile any more moves by `breathFree`. **The path rule** (`wadiTrap` in `sim/path.js`): a step whose day would end on a wadi on the last day of a week whose next week turns it waits for the next day — so a Leader is moved by the change only when the player put it there on purpose. A chapter without `monsoon` has no weather. (2) **What the child sees**: the HUD chip after the day (🌧 / ☀ with "in N d" to the next change; a tap opens the calendar `UI.views.monsoon`: each week a cell, this one marked, the pulses' weeks, each land colony's Water now and next week, the fact of the megamonsoon); the week's pop-up puts the weather first (the change, the colonies whose Water a day drops or rises "Name: 6 → 4", the Leaders moved off a wadi, a Calendar button); the colony's Water chip shows next week's number (`→4`, red when it drops) and the Water card names the week, the parts and "Next week: N a day (dry week)". The map draws the wadi blue with ripples in a wet week and sand with cracks in a dry one (the ground is redrawn at the change). (3) **Water a day** (`colonyWater(col, week)` → `{ n, biome, near, roots, fungus, weather }`): the week's rain + `WATER_NEAR` near water (a river, a ford, a lake, `nearWater` — the rift —, a waterhole within 2 tiles, a wet wadi) + Roots + `waterRoots` (the root-web fungus: `WATER_ROOTS_MIN` 8 of them in the garrison give `WATER_ROOTS` +4). The desert site siteDes2 has 2 / 0 far from water and 6 / 4 with its waterhole (wh3 moved from 8,14 to 6,12 so it is within 2 tiles of the site). (4) **Waterholes** (`OBJECT_TYPES.waterhole`, 5 on the map): a Leader that steps on one drinks — no ☀ penalty (no × move, no −Speed −Defence) for `WATERHOLE_DAYS` (Easy 4, Medium and Hard 3) days, through `leaderTolerates` (adds `drought`), once per Leader per week (`l.drankWeek`; `l.drink` is the drink's last day); a second visit in the same week says when the next drink is. The Leader card shows "💧 3 d — drank at a waterhole". **Salt** gives `seaDrink`: a step next to the sea, a lake or a river is a drink too. (5) **The Cycad Garden**: the Plant Meadow's level 5 (`levelOpens[5]` wax, 40 Sugar + 100 C; 16 Sugar a day, a quarter Water each, O₂ ×2, litter 5 C). (6) **Blueprints** (all with at most 8 places): **wax** = palmitic acid (C₁₆H₃₂O₂): the tail C₁₅H₃₁ ready, the head C, O, O, H placed; it opens the Cycad Garden. **Trehalose** (artifact, `tolerate: 'drought'`): two ready glucose rings joined by the O placed — joins C1–O–C1, while the game's starch joins C1–O–C4 (`blueprint-check` tells them apart). **Salt** (artifact, cost nothing, `seaDrink`): formula Na₄Cl₄, shown as NaCl, a cube of 8 `ion` places (a new place kind; the atoms Na and Cl have `ion` ±1, no bonds; the cube's edges are bonds of order 0, drawn as thin dashed lines). In Basic each corner takes its own atom ("no two of a kind side by side"); in Advanced the corners show + and −, the tray shows the charge, and "all" is off: the child finds each corner by its charge. **Vitamin D** (the boss's molecule, Attack +2 Defence +2): ring A and the C–D rings with the tail ready, the open B ring's C₂H₃O placed. Wax, salt and trehalose stand on the map where 13a left their guards (17,18 · 13,9 · 30,17). (7) **O₂ and CO₂** needed no tuning: from 17 % the economy check reaches 18 % on day 10 and 19 % on day 16 in every kingdom (the targets are day 14 and day 28); the CO₂ bar goes from ×4.9 to ×4.1 in 7 weeks. (8) **Checks**: `economy-check --ch4` (each kingdom on Medium: the capital in the rift, a settlement on siteDes2 on day 8 with its Meadow set by the day, the same in both runs; by week the weather, O₂, CO₂, the settlement's Water and the Sugar its Meadow can make with it, with the waterholes and with none; fails on late O₂, on no dry cut, on no waterhole effect, on O₂ at the fire risk); `blueprint-check` (the ion places in both modes, the joins of trehalose and starch, chapter 4's place counts); `map-check` (each stage in a wet and a dry week: water 505 / 548 → 525 / 528 tiles wet, 488 / 565 → 508 / 545 dry, each one area); `evolution-check` ("session 13c": the weeks, the wet and dry wadi, a flyer over a wet wadi, the drink at wh1 and its week, the path rule on day 21 and day 20, land and water armies moved at the change, the sea drink, the root-web fungus, siteDes2's Water). Shots: `SHOTS_PART=c13` (tools/shots.js, by real taps) and `w13-*` (tools/overlap-shots.js). Chapters 1–3 bot tables (`--quick`) are unchanged. (9) **Found by the real-tap test**: a second tap on a tile the realm refused threw (game.js read `realmTap` after `goTo` had cleared it; since 11b) — fixed; on a narrow HUD (`tighter`) the weather chip shows its icon alone, 40 px wide; only an army on a tile the week turns is moved at the change (a land army on the desert stays where it is).

- **13b as built** (decisions 1, 2, 4, 14, 15, 17 as recommended). (1) **The kingdom**: `CHAPTERS[4].kingdoms` lists five, so `chapterKingdoms(4)` offers the Reptiles; chapters 1–3 do not (decision 17). `KINGDOMS.reptiles`: the colour is teal (`#3fbfa8`, not the draft's green: Flora's green flag stood next to it), the trait "Scales: every Reptile tolerates drought: the desert is home" (`tol: ['drought']`; every creature of the line has ☀ already, so the trait changes no number, it is the line under the cards), the style "Strong and expensive: few stacks, hard to kill", the Leader names of 6.2 (RU Щиток, Солнцелюб, Уголёк, Бархан, Кремень, Солнцеспин, Песчинка, Охра; SV Sköld, Solbadare, Glöd, Dyn, Flinta, Solrygg, Sandkorn, Ockra). The start army is the line's two first base forms (20 Megachirella, 8 Icarosaurus), as for every kingdom. (2) **The Leader**: a flag with the emblem `scale` (three rows of scales) and a small sun with rays behind it (`art/leaders.js`). (3) **The instincts** as 6.2 (numbers unchanged; `INSTINCTS.bask`, `.tailDrop`, `.boom`): Bask lasts until the stack's own turn ends (used on the active stack it helps this turn); Tail Drop is spent by the first strike, blow, strike back or shot, and ends with the round; Boom needs an enemy within 2 hexes of the stack (else the refusal "No enemy within 2 hexes of your stacks.") and marks each such enemy for this round and the next. The Attack the panel shows and `attDefFactor` reads is `attackOf(s)`. Drawn: a small sun over a basking stack, a dashed yellow ring for a tail, sound-wave arcs on a boomed enemy, the float words "dropped its tail!" and "Attack −2" ([battle.md](battle.md) › The Reptiles). The auto battle uses no instincts, as before. (4) **Kin guards** (8.3): an army's `alt` is taken also when the army has a creature whose `kin` is the player's kingdom (`neutralArmy`): Proganochelys, Cynognathus, Coelophysis and Desmatosuchus guards swap for the Reptiles (the old `alt` rule of chapters 1–3 is the same: no guard there has a `kin` creature with an `alt`). The Coelophysis hunters stay off the Reptiles' map (`notFor`, 13a). (5) **Silhouettes**: the Reptiles' own shapes are drawn (`CH4_REPTILES` in art/units.js: glider with a skin wing on long ribs, pterosaur, small archosaur on two legs, theropod with teeth, phytosaur with the long snout and back plates, prosauropod with the long neck) and are out of `SHAPE_LIKE`; Megachirella and Clevosaurus use chapter 3's lizard. The wild shapes (turtle, rhynchosaur, aetosaur, rauisuchian, cynodont, the sea reptiles) still borrow (13d). (6) **The start card** (decision 15): five cards in one row (`.chPick.many`: the flag over the name, each card 110 × 62 px at 740 × 360 and at 873 × 393, no name cut in EN, RU, SV), the picked kingdom's trait line under them; the "still being built" line now says "… play it to the end with five kingdoms, but the monsoon and the balance come in the next versions." (7) **Checks**: battle-check "session 13b" (22 checks: the kingdom in chapter 4 only, the start army, the Leader, the trait, the kin alternatives, each instinct's level and price, Bask +2 / +2 and its end, Tail Drop's forecast, miss, the next strike and the end of the round, Boom's range, forecast, two rounds and refusal, the level gate); the Reptiles against every guard of chapter 4 with the base and the developed army, 3 seeds (198 battles, none by the round limit; won: near 100 %, middle 100 %, far 89 % / 96 %, boss 0 %, hunter 100 %); 2000 random Reptile battles with random instincts (all end, 0 by the round limit, 1456 won; Bask used 1674 times, Tail Drop 982, Boom 261; a tail dropped in 378); auto = quick on 7 guards (21 of 21). newbie-check runs the Reptiles in chapter 4 on Medium, Easy and Hard (days 1–7). `ui-check` reads the code only, so the five cards are measured in the browser: overlap-shots `b13-start` and `ch4-start` in EN, RU, SV at 873 × 393 and 740 × 360. Chapters 1–3 bot tables (`--quick`) are unchanged. Shots: `SHOTS_PART=b13` (real taps: the start card, the map with the Leader, the fight card, Bask, a unit card, Boom, the Level 3 Nest), overlap-shots `b13-start`, `b13-map`, `b13-bask`, `b13-unit`, `b13-boom`, `b13-nest`. Seen, not fixed (13f): the hint `capital3` ("The swamp will dry …", chapter 3's) shows on day 3 of chapter 4 too.
- **13e as built** (where it differs from 10 and 5.3, or fills them in). Decision 10 as recommended: the capital is lost at the end with the rift, as chapter 1's was. (1) **Not `capitalSafeUntilEnd`** (5.3 kept it on as a safe default): the flag also switched on chapter 3's rules of a home that stands (its hints `capital3` and `pulse1Dry`, the quest `dryHome`), and `capital3` ("The swamp will dry …") was said on day 3 of chapter 4 (seen in 13b). Chapter 4 has no flag; `capital3` and `pulse1Dry` also ask for chapter 3. Pulse 1 does not touch the rift, so nothing else changes; at the end the capital is lost however full its garrison, and does not count (`capitalCounts` off); a town (the Town Hall) or a settlement in a biome that stays counts. (2) **Pulse 1, the Long Rain** (day 30, Easy 37; the week is wet on every difficulty — the calendar already said so, chapter-check checks it): the Lake Basin becomes 💧 and is drawn as a lake (`flooded`; ⚗ at the end adds the sour tint). A settlement of land creatures on it is lost, one of creatures of both realms lives on; the two guards of the flat (gSalt, gLake) die (`wilds`); the salt blueprint, if nobody took it, is lost in the lake (a new pulse field `drowns`: the blueprints on the tiles a pulse turns from land to water; the pulse window says "The Salt blueprint was still on the salt flat: it is lost in the lake." and "Land creatures cannot live in the lake. Water creatures can settle it now."); a Leader whose army cannot breathe there moves (`breathFree`). **Its HUD sign is 🌊** (the flood), not 13a's 🌧: next to the monsoon chip's 🌧 the countdown looked like a second weather chip. (3) **Pulse 2** is 10.1 with CO₂ 10. The words of a biome that dies are data (`cat.dead`: the rift "dies: lava covers it" / "Lava covered the valley" / "lava", the Tethys "dies: the sea turns sour, its reefs dissolve"), used by the threat card, the fates ("Capital · Rift Valley: Lava covered the valley: the capital is lost.") and the survival list; before, a dead biome of a chapter with `deadPassable` always "lost its oxygen". (4) **The shows**: pulse 1 (~3 s) — a grey curtain of slanted rain sweeps from the west edge over the whole map (`showRain`), then the salt flat turns blue from its shores inwards; pulse 2 (~4.5 s) — the fissure at 15,20 glows, the rift's tiles flash lava orange as they turn, nearest first, so the lava runs north and south along the rift, and the grey haze moves east (a pulse's `haze: 'east'`; chapter 3's moves west). The dead rift is cooled lava: dark basalt with glowing cracks (`drawLava`, a dead land biome where dead biomes stay passable). (5) **The chain** is chapter 3's pictures plus `fernSpike` (charred trunks on ash and two green fronds with fiddleheads), under "Why so much life died" and the note of 10.2. (6) **The warnings** (Risk 4): the mentor's `rift4` on day 3 ("This valley is where the Earth will crack open. Your home will not last: find a second home far from the rift.", its button: `Mentor.homeGo()` — the Town Hall of a settlement in a biome that stays, else the nearest seen site in one), `pulseWarn4` 7 days and `pulseNear4` 1 day before the Long Rain, `pulseRisk4` (a colony it takes), `pulse1Rain4` after it (the lake needs Acid Resistance at the end); the end's 7- and 1-day warnings are the old `catWarn7` / `catWarn1`. Chapter 1's `capital` hint ("… it vanishes") is not said where the dying biome has its words. The survival list says from day 3 "At the end: your capital (lava). Raise a town far from the Rift Valley, in a biome that stays." with a button to the Town Hall or a site ("Your town in a biome that stays is your new home." once one stands). The goal line's town step is 13f's (12.3). (7) **The result** is 5.3 with the old code: K 2 / 3 / 3, ★★ K + 1, ★★★ the Ghost Ranch bed (21,21 · 8,18 · 26,11 of `bedSlots`, reached by a land army) or the Great Postosuchus, which gives vitamin D (`bossReward`). A loss whose capital the end took leads with the chapter's `capitalTip` ("Lava covered your home in the rift. Build homes far from the rift in time, with 8 creatures that can live there at the end.") and then the nearest biome that stays without life. (8) **The atlas `card` fields stay off** (13f writes longRain, endTriassic and ghostRanch): the bed's dug pop-up, its object card and the fossil map show no card button while `ATLAS.ghostRanch` is missing (they threw before). The start card's line "This chapter is still being built …" is gone (its translations too). (9) **Checks**: `chapter-check` (446 checks; chapter 4 for the five kingdoms: the tiles at each stage, the wet week, the salt flat's settlements, guards and blueprint, the Leaders moved, the capital untouched at pulse 1 and lost at the end, a town counting, the dead rift and Tethys, CO₂ 10, a loss with the capital only, ★★★ with the bed; the bed's slot and reach, vitamin D), `newbie-check` knows the new hints' buttons; overlap-shots `e13-*` (the HUD with both chips, the warnings, the threat card's two steps, the survival list, both banners, the pulse window, the HUD after it, the catastrophe, the result with three stars and the chain, the map after the end, the loss, the boss's reward, the bed dug, the fossil map, the start card) at 873 × 393 and 740 × 360 in EN, RU, SV with 0 problems; chapters 1–3 bot tables (`--quick`) unchanged.
- **13f as built** (12.2, 12.3 and the facts of 15). (1) **The facts "to check"** were checked: Gerrothorax in Skåne — yes (Nilsson 1934; then *G. rhaeticus*, now *G. pulcherrimus*; also Germany, Greenland, Poland); Dictyophyllum — studied by Nathorst from Bjuv and Höganäs but named by Lindley and Hutton (1834): the card says "studied"; Bjuvia simplex — Florin 1933, yes; footprints of Höganäs — yes (Gierliński and Ahlberg 1994, Rhaetian and Hettangian); the Svalbard ichthyosaur named after Nordenskiöld (Hulke 1873) is a *nomen dubium* — left out; Triassaraneus is a true spider (araneomorph) — yes; Gigatitan's song — not confirmed (no stridulatory file; Schubnel et al. 2021 think of sound and visual signals): its fact now says "Scientists think it signalled with its wings, maybe with sounds" and its wings "up to about 40 cm"; Kear et al. 2023 (Uppsala, Spitsbergen, about 250 Ma) — yes; Triamyxa coprolithica, Krasiejów, Uppsala — yes; the tuatara is active at about 5–7 °C: Clevosaurus' fact says "colder than almost any other reptile". (2) **Atlas**: 47 hand-written cards with `chapter: 4` (data/atlas.js): the 37 concept cards of 12.2 (waterholeCard "At the waterhole" is new: its game line gives `{drink}`), the catastrophe's `longRain` and `endTriassic` (`CHAPTERS[4].cat.card` and each pulse's `card`), five fossils (`fossilLystrosaurus`, `fossilLog` — a new drawing of rings —, `fossilMorganucodon`, `fossilChaohusaurus`, `fossilFootprints`) and the bed `ghostRanch`; "with an adult" on six (lizards on a sunny stone, a Triops kit, chalk in vinegar, a cabbage leaf and paper, dry yeast, salt water in a saucer). They open on the events of sim/atlas.js (`CH4_MEET` for the creatures; Bask, Tail Drop and Boom used; wax, trehalose, salt, vitamin D assembled — `threeSugars` once trehalose, starch and cellulose are known —; the Cycad Garden, Nests 4–5; a drink, a drink from the sea; the lookout; the Tethys, the Boreal Sea, the Polar Forest; the calendar and the air card opened; a dry week next; a colony on the flooded lake; the chapter's end). The dwellings of other kingdoms open a card each (hyperodapedon and conodont their creature cards, the cockroach `beetleDung`, Bjuvia `skanePlants`, the coccolith `chalkAlgae`). ui/atlas.js draws them (biome, unit, object pictures; `TRIPLETS`: starch, cellulose and trehalose side by side). (3) **The goal line** (`TUTORIAL_CH4`): the calendar → the Horsetail Reeds → the Gene Vault → the Lake Mud → the settlers for the home that stays → a drink at a waterhole → the colony → **its Town Hall** → the Incubator and the second Leader → the lake's acid → the count of biomes. The home's plan (ui/mentor.js `homePlan`) is the free site in a biome that stays whose creatures come cheapest (the lowest Nest, a hire before a variant, then the nearest), for every condition the biome has from now to the end: the Red Desert for the Reptiles, Micro (the desert crust) and the Arthropods (Triamyxa with Water Saving), the Boreal Sea for Flora (Chara), the Panthalassa Deep for the Sea (Germanonautilus with Thrifty Breathing). The settlers' Leader leaves at home the creatures that cannot go to the plan's realm; where the seen map has no way yet, the line walks to a way point (`wayPoint`: the shortest way over the tiles the army can breathe on, fog or not; the Sea goes north through the rift) or names the guard whose zone closes it. The drink is skipped by a Leader whose way is by water. On Easy it leads each of the five kingdoms to a town in a biome that stays on day 15–17, long before pulse 1 (day 36; newbie-check item 11). **Not on the line**: the wax blueprint and the Cycad Garden (the town comes first, Risk 4; the quest "Build the Cycad Garden" teaches it), the warning "the flat will flood" (13e's `pulseRisk4` says it), "your Upland needs ☀". (4) **Stage hints**: `welcome4` (day 1, its button opens the calendar), `dryWeek` (the first dry week), `waterhole1` (the first waterhole seen), `bask1` (the Reptiles' first fight card, inline as Flora's), `town4` (the Town Hall built). `wadiWet` is not built: no refusal says a wadi is wet. (5) **Mentors**: `lines[4]` for the four (Ada: Lystrosaurus and the dinosaurs; Otto: thin air, the sun, vitamin D, the volcanoes' gases; Mira: the desert crust, drying and waking, coccolithophores and root fungi; Leo: the crack, the lava, the Atlantic, acid rain and Sweden's lakes). (6) **Quests** (chapter 4 only, `QUEST_ORDER_CH4`): Drink at a waterhole with {n} Leaders (each Leader with an army at its own waterhole, at most two; 60 exp), Raise a town far from the rift (10 Sugar), Build the Cycad Garden (8 Sugar); chapter 2's land colony, Humus and the ford stay. "Cross the desert in a dry week" and "Bask before a strike" are not built (the doer of quests-check cannot fight a battle by hand). In chapter 4 only: the guard quest asks that the same Leader reaches the guard and is sure to win, the settle quest that the Leader with the settlers reaches the site, Humus not in a zone nor on a biome the next pulse changes this week. **Questions**: 24, one per card. (7) **Fixes**: the salt blueprint's header says "NaCl" and "a small piece of the crystal: 4 Na⁺ + 4 Cl⁻" (the formula stays `Na4Cl4` for the pieces; its text says so too); vitamin D is laid out again (the D ring on the C ring's top edge, the methyl and the tail in the gaps, every H away from the other atoms): blueprint-check asks every two atoms of a chapter 4 model to stand at least 0.5 (H–H), 0.58 (H) or 0.75 apart — vitamin D's closest are 0.59.

- **13d as built** (the leftovers of 13a and 13b included). (1) **Silhouettes**: every chapter 4 creature has its own drawing, `SHAPE_LIKE` is empty. `CH4_ANIMALS` in art/units.js: lungfish, flat amphibian (Metoposaurus), nothosaur (paddles), long-necked Tanystropheus, ichthyosaur, pike fish (Saurichthys), clam shrimp, triops, beetle, lobster, titan insect (Gigatitan: long wings, singing legs), coccolith (a ball of plates), fungus, cynodont, turtle (Proganochelys), placodont, rhynchosaur (the beak), aetosaur (back plates, shoulder spikes), rauisuchian (big head, legs under the body); `CH4_PLANTS`: Pleuromeia, quillwort, fern, seed fern (Dicroidium's forked leaves), ginkgo, cycad. `data-check` now fails on a borrowed shape (it asks a drawing of every `shape`). (2) **The wild ones and the boss**: the guards of 8.3 stand with their Medium numbers (`nFor` stays for 13g); battle-check checks that each guard is its 8.3 army or its `alt`; the Great Postosuchus (`greatPostosuchus`, crushing bite) is the Master on its lair at 30,14 in the Red Desert, which stays to the end, so its card says "Its home, the Red Desert, stays to the end: you can fight it until the last day." (`Txt.boss`; before, the card said it dies with its biome). (3) **No new battle trait**: chapter 4's creatures use 15 traits of chapters 1–3 (fly, crush, doubleStrike, jet, noRetaliation, pierce, rollUp, decomposer, web, spines, regrow, resinHeal, fallingTrunk, venom, lunge) and the stat labels tough, fast, immobile, shooter; 6.1's only new one, `waterRoots`, is a garrison trait of 13c, not a battle one. (4) **The fields** (`BATTLE_OBSTACLES`, render/battle.js): Rift Valley 2–4 (lake pools, horsetail reeds), Lake Basin 1–3 (salt crusts), Red Desert 2–4 (dunes, red rocks), wadi 1–2 (brown stones), Conifer Upland 2–4 (fallen conifer logs, conifers), Polar Forest 3–5 (Dicroidium trees), Tethys reefs 4–6 (reef corals), Boreal Sea 1–3 (floes), Panthalassa 1–3 (stones). Every field stays open from side to side. (5) **The dwellings of other kingdoms** (`DWELLING_KINDS[u].look`, art/objects.js `home`): a home with three of its creatures and a pennant — the Rhynchosaur Herd a herd on red ground, the Coprolite Heap a dung heap, the Cycad Grove and the Glossopteris Grove a mound of soil, the Conodont Shoal and the Cephalaspis Shoal a cloud of swimmers, the Springtail and Roachoid Litters dead leaves; the radiolarians keep their swarm and the jellyfish their polyps. They grow as every dwelling (`DWELLING_GROWTH` × the creature's growth); any kingdom takes one (after its guard) and hires from it; the hired creatures fight with comfort only for their own or kin kingdom. (6) **The lookout**: its text is the chapter's tree (`OBJECT_TYPES.lookout.whatBy`): chapter 3 a scale tree 40 m tall, chapter 4 "A conifer of the Petrified Forest, about 60 m tall. Trunks like it turned to stone in Arizona. From its top your Leader sees {n} tiles around."; in chapter 4 its picture is a tall conifer. (7) **The fissure** (8.2): `OBJECT_TYPES.fissure` is on the map now at 15,20 in the rift: a picture (a glowing crack with steam), a Leader walks over it (no stop, nothing taken); its card says "Steam rises from a long crack in the ground. Here Pangaea is starting to split: the rift is opening." and, while its biome dies at the end, "At the end, on day {d}, lava pours out of cracks like this one and covers the whole {biome}. Build homes far from it in time." No lava yet (13e). (8) **Checks**: battle-check "session 13d" (the 20 traits of chapter 4 known, no new one; the fields of every chapter 4 biome open from side to side; the boss's traits; the guards' armies), the four old kingdoms against the guard rings of chapter 4 with the base and the developed army (512 battles, none by the round limit; won near / middle / far / boss: Arthropods 100 / 100 / 73 / 0 and 100 / 100 / 93 / 0, Sea 100 / 100 / 87 / 0 and 100 / 100 / 90 / 0, Micro 100 / 100 / 73 / 0 and 100 / 100 / 80 / 0, Flora 100 / 100 / 80 / 0 and 100 / 100 / 87 / 0), 2000 random battles of chapter 4 of the five kingdoms and the wild ones (all end, the boss in 87, 0 by the round limit), auto = quick 56 of 56 (six guards and the boss, four kingdoms, 2 seeds); evolution-check "session 13d" (the fissure on the map, walked over; the red threat of the rift; the chapter 4 lookout; the five new dwellings for their own or kin kingdom and for a stranger: taken, hired, comfort, growth). `map-check` prints the fissure as `v`. Chapters 1–3 bot tables (`--quick`) are unchanged. Shots: `SHOTS_PART=d13` (real taps: the Rhynchosaur Herd, its guard, the boss, the fissure, the lookout, a battle on the Red Desert's field and an enemy's card there), overlap-shots `d13-dwelling`, `d13-guard`, `d13-boss`, `d13-fissure`, `d13-lookout`, `d13-battle`, `d13-unit` (EN, RU, SV at 873 × 393 and 740 × 360, 0 PROBLEM).

- **13g as built** (the bot and the balance; [docs/balance.md](../docs/balance.md) › "The bot: chapter 4", "Session 13g", "Mistakes of chapter 4"). (1) **The bot** (`tools/bot.js --ch 4`, blocks marked "chapter 4"; chapters 1–3 play as before, their `--quick` tables unchanged). Five kingdoms; two Leaders, a water one and a land one (the Reptiles have no water creature at the start: their first Leader is the land one). Near goals: the Horsetail Reeds and the Lake Mud; the land Leader of good takes the wax and the Weathered Rock too (decent: only the wax guard). Side goals: the Cold Upwelling, the phosphorus, the Upwelling, the reef for the water Leader; wax, rock, salt, trehalose, the Conifer and Dicroidium Litters for the land one. The build plan adds the Incubator, Nests 3–5, the Meadow to 3 and the Exchange. What › 13 asks, item by item: (13.2, 13.3) **water**: a Leader with a stack that does not tolerate ☀ walks to a waterhole when its way crosses dry tiles, the drink is near (at most `DRINK_DETOUR` 4 move points more) and the last drink is over; Roots are built in a land colony whose Water this week or next week is below its Meadow's need; the Cycad Garden (the Meadow's level 5) in a dry colony once wax is assembled; trehalose (land Leaders) and salt (every Leader) are assembled and equipped. The choice of a site does not look for water (13.3 "settle the desert next to a waterhole": not learnt). The wadi needs no bot rule: the path rule (`wadiTrap`) already waits. (13.4) **the doomed capital**: targets are only sites in biomes that stay; good raises the Town Hall in its first land settlement that stays and keeps Sugar for it until it stands, then hires and refills there. (13.5) **pulse 1**: a site whose biome turns at pulse 1 (the salt flat) is settled only with creatures that live there at every stage (now, after pulse 1, at the end); after it the lake gets water creatures of ⚗. (13.6) the two-step biomes as 12g (the variant of the end's conditions first). (13.7) the O₂ gate as chapter 3 (no bog in this chapter: the plants). Also: the Exchange trades P above 20 for N (or Sugar, Protein); DNA is kept only for the variants whose Nest stands; good settles with 12 creatures (`SETTLE_MIN` + 4), the lowest tier first; the water Leader hires its own settlers when the land Leader cannot reach the biomes still needed alone. (13.8) **Profiles**: `thirsty` (evolves as decent, never drinks, never builds Roots nor the Cycad Garden, no trehalose, no salt) and `stayHome` (never evolves, settles only the rift's sites: lost with the capital; the run fails if it wins). Not learnt: the auto battle's Reptile instincts (Bask, Tail Drop, Boom — the auto battle uses no instincts in any chapter), the root-web fungus in a dry garrison. (2) **The data**: the guards' `nFor` per kingdom (8.3's numbers stay for the kingdoms not listed): see the table of balance.md › Session 13g; battle-check now compares the guards with 8.3 and `nFor`. **Not changed**: the days (29 / 50, Easy 36 / 64), the prices and `unitCosts`, the calendar, the hunters, `o2Rot`. (3) **Where it landed** (48 seeds; Arthropods / Sea Dwellers / Microworld / Flora / Reptiles): good Medium 50 / 50 / 63 / 100 / 63 %, good Hard 8 / 56 / 52 / 90 / 25 %, decent Medium 35 / 48 / 15 / 19 / 21 %; Easy 100 % for good and decent on every kingdom; passive and stayHome 0 % everywhere; lazy 0 % on Medium and Hard, but 100 % of Easy for Flora and the Reptiles (K 2, their base forms live in the desert and one more biome that stays: a NOTE, the intended easy way of 11); thirsty about as decent (the win does not depend on Water: it feeds only the Meadow's Sugar). Still out (balance.md › Session 13g says why): good Medium under 70 % for four kingdoms (the third biome comes too late; the economy is short of nitrogen), good Flora too high and decent Flora too low (the guards cut decent first), good Arthropods on Hard (8 %), Hard easier than Medium in two rows, thirsty above 20 % (Water decides no win: a design question, › 15). (4) **`mistakes-check --ch 4`**: noTown, dryColony, saltFlat, noAcidLake, wadiWait (balance.md › "Mistakes of chapter 4"): every one is won on Easy by every kingdom; big losses on Medium: noAcidLake (Arthropods and Sea Dwellers 0 %), wadiWait (Arthropods and Reptiles 0 %), saltFlat (Reptiles 17 %); noTown costs nothing (a settlement in a biome that stays counts as well as a town). Seen, for 13f: the site card of the salt flat names the lake and the ⚗ of the end but not the day of the Long Rain. (5) **O₂**: the bot's games end with 24–27 % (economy-check: 27 % by week 7 with a Cycad Garden from day 29). Chapter 4 has no `fire` field, so no fire week can come at any O₂; the high O₂ matters only for the story (the era's air was poorer than today's), not for the balance. (6) **Checks**: the run order (data-check, map-check, economy-check and `--ch4`, blueprint-check, battle-check, evolution-check, chapter-check, ui-check, newbie-check, quests-check, i18n-check, icons-build --check) ok; chapters 1–3 bot tables (`--quick`) the same as before the change; the full `--ch 4 --md` table (24 seeds, 2160 games) runs 33 minutes on 22 threads.

- **13h as built** (the playtest, the UI sweep and the READMEs; the report [docs/playtest-ch4.md](../docs/playtest-ch4.md)). (1) **The playtest** with real taps on Medium: the Reptiles at 873 × 393 from the Earth screen to pulse 1, then a drink at a waterhole, the dry week (the calendar, a dry wadi) and the end (1 of 3 biomes); the Sea Dwellers at 740 × 360 to pulse 1. A Reptile battle with Bask by hand. (2) **Risk 4**: the pulse 1 window now says "At the end: your capital (lava). Raise a town far from the Rift Valley, in a biome that stays." (or that the town is the new home), besides the survival list and the threat card of 13e; the Town Hall card's fact is chapter 4's ("lava poured out where Pangaea split apart … A town far from the rift is the same idea"). (3) **The goal line** (what stopped the child): the drink is not asked of an army that tolerates ☀ all through; `more3` plans the next biome that stays with the same steps ("1 of 3 biomes: Get 9 settlers for the Conifer Upland …", "Found a colony in the {biome}"); the plan's Leader is the one with the most settlers ("Send {name}: …" with a pick); the settlers are swapped at home in one tap; with an empty Nest a strong guard waits for the day the Nest refills ("more settlers hatch on day {d}"), a guard beaten half the time is fought; a site in another wild group's zone has that group as its guard (`siteZone`: the site card, the line, +40 in the plan); the way point may be an object of the way, and a way's guard with no path yet is explored towards ("Explore the way to the {biome}"); the Reptiles' Incubator and second Leader say "two Leaders settle two biomes at once". (4) **Elsewhere**: the way to an atom suggests the Metabolism Exchange when another atom has 200 (`EXCHANGE_PLENTY`); the Nest's refusal names the hatch day; `catLow` keeps the capitals of proper names in English (the Long Rain, the Great Dying, the Triassic); the coordinator's four: the drink quest's Go with every waterhole in the fog, `waterhole1` from day 2, RU plural forms of "Получи {n} поселенцев", the salt flat's site card names the flood's day by difficulty. (5) **The UI sweep** (`overlap-shots` at 740 × 360, 873 × 393 and 1024 × 600 in EN, RU, SV) and the READMEs (the game's, the gallery's, `klDesc`: chapters 1–4 of 6). The bot table was run again on 24 seeds (balance.md › "Session 13h"); the balance was not tuned. `sound-check` finds the glycine blueprint on the reshuffled map (its walk failed since 10e). Left (the report › Left): the plan does not weigh the guards on the way; "Go home and hire more" and back; Flora, the Microworld and the Arthropods not played with taps; pulse 2 with a town that stays not reached with taps.

- **balance 4-5 as built** (a balance session for chapters 4 and 5; [docs/balance.md](../docs/balance.md) › "Balance 4-5"). The owner's rule: good Medium about 70 % (70–90 %), raised or lowered through the wild groups of the middle of the chapter; good Hard 30–60 % and below good Medium; decent Medium below good Medium; lazy and passive near 0 % on Medium and Hard; Easy almost always won. (1) **First the bot, not the data**: the table of 13h was run again on 24 seeds before any change (good and decent, Medium and Hard): the same numbers to the game (good Medium 54 / 54 / 67 / 100 / 75 %, good Hard 21 / 58 / 63 / 96 / 42 %; Arthropods / Sea Dwellers / Microworld / Flora / Reptiles), because 14g's two bot fixes ran in chapter 5 only. They now run in chapter 4 too (`WAY` in tools/bot.js: the guards on the way are counted in the plan and their losses hired on top; a Leader that set out goes on while it has 8 settlers; `--opt '{"noWay4":true}'` plays as before): on 12 seeds good Medium 58 / 67 / 100 / 100 / 67 %. (2) **The data**: `nFor` of the third biomes' guards (8.3's list): Flora's higher on the desert, Upland, Polar and far Boreal sites; the Microworld's higher on the Upland and Polar sites; the Arthropods' and the Reptiles' lower on the Upland and Polar sites, and the Arthropods' gBor1 (on their way north: they lost 21 of 27 creatures to it) lower. gBor1 stays 11 + 11 for Flora: 14 + 14 made newbie-check fail (the goal line's Boreal home on Easy: "the guard is strong" while the act could be done). (3) **The bot's goals** of chapter 4 are chapter 5's (good Medium 70–90 %, good Hard 30–60 %), with a NOTE when good Hard or decent Medium is not below good Medium. (4) **Where it landed** (24 seeds): good Medium 50 / 63 / 83 / 88 / 67 %, good Hard 50 / 50 / 71 / 63 / 42 %, decent Medium 67 / 46 / 46 / 0 / 25 %; Easy 100 % for good and decent; lazy, passive and stayHome 0 % on Medium and Hard. In range: good Medium for the Microworld and Flora, good Hard for the Arthropods, the Sea Dwellers and the Reptiles. Still out: good Medium of the Arthropods (50 %, decent wins more: 67 %), the Sea Dwellers (63 %) and the Reptiles (67 %); good Hard of the Microworld (71 %) and Flora (63 %, 3 points); decent Flora 0 %; thirsty as decent (› 15). Checks: `mistakes-check --ch 4`, `newbie-check`, `quests-check --ch4`, the run order; chapters 1–3 bot tables (`--quick`) the same as before the change.

- **balance 4-5b as built** (a second balance session for chapters 4 and 5, from where balance 4-5 stopped; [docs/balance.md](../docs/balance.md) › "Balance 4-5b"). (1) **The Arthropods: the bot first.** A traced loss showed two flaws of the good bot: its water Leader met the Cold Upwelling as a side goal, which good fights only when cheap (day 25 in 22 of 24 games; decent, sure enough, on day 7, and decent won more); and the stuck counter counted the days of side goals and passed the Polar site over with the Leader a tile before its guard. Now the Arthropods' good bot takes gCold as a near goal and waits up to 8 days for a sure fight (`COLD4`; `--opt '{"noCold4":true}'`; the Sea Dwellers and the Microworld keep 13g's order: with it their Hard went to 92 %), and the counter counts only the days out for the site with the settlers (`--opt '{"noReady4":true}'`). Fewer side goals for the land Leader and lower desert guards were tried and not taken. (2) **The data** (8.3): the Polar Forest's guards lower for the Sea Dwellers and the Reptiles (and gUp2's Coelophysis), higher for the Microworld and Flora (gBor2 too). (3) **Decent Flora 0 %**: its plan settles the desert and the lake and never a third site — the third biomes' guards are × 4 for Flora and decent fights only when cheap; good wins with them because it brings the settlers the fight costs on top (a question in › 15). (4) **Where it landed** (24 seeds; Arthropods / Sea / Micro / Flora / Reptiles): good Medium 50 / 63 / 83 / 88 / 67 → 71 / 67 / 83 / 88 / 75 %, good Hard 50 / 50 / 71 / 63 / 42 → 46 / 50 / 71 / 33 / 54 %, decent Medium 67 / 46 / 46 / 0 / 25 → 67 / 38 / 42 / 0 / 29 %; Easy 100 % for good and decent; lazy, passive and stayHome 0 % on Medium and Hard. Still out: the Sea Dwellers' Medium 67 % (one game short), the Microworld's Hard 71 %, decent Arthropods 67 % (below good now), decent Flora 0 %, thirsty as decent. Checks: the run order, `mistakes-check --ch 4`, `quests-check --ch4`, `newbie-check`; chapters 1–3 bot tables (`--quick`) the same as before the change.

## 15. Open questions

Questions 1–17 are in the table of section 2. Smaller ones, with a recommendation:

| Question | Recommended |
|---|---|
| Ichthyosaurs are reptiles but play for the Sea Dwellers: confusing? | Accept; the kingdom card says "Sea Dwellers: fish, ammonites, amphibians and reptiles that went back to the sea", and the ichthyosaur card says "a reptile". |
| Should the monsoon calendar differ by seed? | No in the first build: a fixed calendar per difficulty is easier to read, plan and balance. A seeded calendar later, for replay. |
| Should a dry week hurt creatures? | No. Weather only changes Sugar and roads. A child must never lose a stack to a rule it did not choose. |
| 13g: `thirsty` wins as often as decent (Water decides no win), so its goal of 13 (0–20 % on Medium) is out of reach | Keep the answer above (no lost stacks). Then either drop thirsty's goal, or give Water a cost that counts at the end, for example a garrison's Sugar upkeep paid from its Meadow, so a dry colony shrinks by itself. The owner's call; docs/balance.md › Session 13g. |
| Is the lake after the Long Rain salty? | No: the rain filled it with fresh water; its card says so. Its Water counts as near water for colonies beside it. |
| Salt as a crystal of 8 places: too hard for grade 4? | The rule "no two of a kind touch" is a small puzzle; Basic mode shows a checkerboard hint. |
| Do the Reptiles' Nests need Water? | No: no Nest uses Water (since chapter 2). The Reptiles' edge is ☀ in battle and on the map, not in the economy. |
| The tuatara, a "living fossil", as a Triassic creature? | Clevosaurus is a real Triassic relative; the card says the tuatara is the last of its group, not the same animal. |
| How long is a game of chapter 4? | About as long as chapter 3. Measure it in 13h; if longer, cut days. (13h: the days are chapter 3's; the playtest replayed saved days after each fix, so a whole game was not timed — left for a game with a real child.) |
| Microworld levels 4–5 are chapter 1's again | Accept (chapter 3 did the same). |
| Facts marked "to check" | (Checked in 13f: › 14, "13f as built" (1).) Check before 13f writes the cards: Gerrothorax in Skåne (Nilsson 1934?), Dictyophyllum in Skåne (Nathorst), Bjuvia named after Bjuv (Florin), dinosaur footprints in the Höganäs Formation of Skåne (Gierliński and Ahlberg 1994?), the Svalbard ichthyosaur named after Nordenskiöld, Triassaraneus' group, Gigatitan's sound. If a fact is wrong, the card drops the Swedish link, not the creature. |
| Fungi as a kingdom | Still part of the Microworld (chapter 3's decision 2). |
| Decent Flora wins no chapter 4 game on Medium (balance 4-5b): it never takes a third site, because Flora's third biomes' guards are × 4 (set so that good Flora is not above 90 %) and decent fights only when the win is cheap. Lower them (good Flora's Hard goes over 60 % again), or accept that a careless Flora player loses chapter 4? | Accept it for now: good Flora is in range (88 % / 33 %); a cheaper Flora economy is 13g's other lever if the owner wants decent Flora to win sometimes. |

Sources for the science (for the atlas cards' source comments): Sun et al. 2012 (*Science*) on lethal heat in the Early Triassic; Retallack, Veevers and Morante 1996 (*GSA Bulletin*) on the coal gap; Chen and Benton 2012 (*Nature Geoscience*) on the recovery; Whitney and Sidor 2020 (*Communications Biology*) on Lystrosaurus and torpor; Kutzbach and Gallimore 1989 (*Journal of Geophysical Research*) and Parrish 1993 (*Journal of Geology*) on the megamonsoon; Simms and Ruffell 1989 (*Geology*) and Dal Corso et al. 2020 (*Science Advances*) on the Carnian Pluvial Episode; Bernardi et al. 2018 (*Nature Communications*) on dinosaur footprints after it; Brusatte et al. 2008 (*Science*) on crurotarsans and dinosaurs; Ezcurra et al. 2020 (*Nature*) on lagerpetids and pterosaurs; Simões et al. 2018 (*Nature*) on Megachirella; Sander et al. 2021 (*Science*) on Cymbospondylus youngi; Kear et al. 2023 (*Current Biology*) on the Svalbard ichthyosaurs; Motani et al. 2014 (*PLoS ONE*) on Chaohusaurus' birth; Lomax et al. 2024 (*PLoS ONE*) on Ichthyotitan; Spiekman et al. 2020 (*Current Biology*) on Tanystropheus; Qvarnström et al. 2021 (*Current Biology*) on Triamyxa; Phipps and Taylor 1996 (*Mycologia*) on Triassic root fungi in Antarctica; Schmidt et al. 2006 (*Nature*) on microbes in Triassic amber; LeBlanc et al. 2018 (*Scientific Reports*) on early tail drop; Riede et al. 2016 (*Evolution*) on closed-mouth sounds; Blackburn et al. 2013 (*Science*) on the CAMP and the extinction; McElwain et al. 1999 (*Science*) and Schaller et al. 2011 (*Science*) on CO₂; Hautmann 2004 (*Facies*) and Greene et al. 2012 (*Earth-Science Reviews*) on the acid sea; Belcher et al. 2010 (*Nature Geoscience*) on wildfires; van de Schootbrugge et al. 2009 (*Nature Geoscience*) on the fern spike; Olsen et al. 2022 (*Science Advances*) on volcanic winters and dinosaurs; Ward 2006 (*Out of Thin Air*) on air sacs and low oxygen; Colbert 1970 on Lystrosaurus in Antarctica; the Petrified Forest National Park, Ischigualasto–Talampaya, Monte San Giorgio and the Dolomites (UNESCO) for the places.
