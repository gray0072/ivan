# 11. Chapter 2 "Onto Land" (Silurian – Devonian): design

> Part of [SPEC.md](../SPEC.md). A short Russian summary for the owner: [chapter2_RU.md](chapter2_RU.md) (not kept in sync).
>
> **Status: sessions 11a, 11b, 11c, 11d, 11e, 11f, 11g and 11g2 are built (the data and the frame: chapter 2 starts from the Earth screen and its map can be walked; the two realms are hard on the map; land colonies have Water, the Plant Meadow, the Grove and Roots, and the six land blueprints lie on the map; the creatures and the battle of chapter 2; the catastrophe in two pulses, the land rule, the picture chain and the Rhynie fossil bed; the atlas cards, the goal line, the stage hints, the quests, the quiz and the mentors' lines of chapter 2 in three languages; the bot of chapter 2 and its balance table; see [14](#14-build-plan-sessions) › "11a as built", "11b as built", "11c as built", "11d as built", "11e as built", "11f as built", "11g as built", "11g2 as built"); the rest is a design draft.** The owner asked to think this chapter through together first. So this file has two jobs: it is concrete enough to build from, and it lists every decision the owner must make, each with a recommended answer ([Decisions for the owner](#decisions-for-the-owner)). All numbers are a first draft for the bot. Where this file and an older spec file disagree (for example [molecules.md](molecules.md) puts lignin in chapter 3), the difference is listed as a decision; the older files are changed only when the owner agrees.

## How to read this file

Top down. Section 1 is the whole chapter on one page. Section 2 is the decisions. The rest is detail, in the order of the other spec files: science, world, creatures, chemistry, map, catastrophe, learning, mechanics, build plan.

## 1. The chapter on one page

> **The sea is rich, but it will run out of oxygen. The land is empty and safe, but nobody can breathe there yet.**

- **Era:** Silurian – Devonian, 443–359 million years ago. Plants, then arthropods, then four-legged fish leave the water. The first forests grow. At the end the warm seas lose their oxygen: the Late Devonian extinction.
- **The mirror of chapter 1.** In chapter 1 the home was in a warm sea that froze, and life was saved in the cold and the deep. In chapter 2 the home is on the shore of a warm sea that suffocates, and life is saved **on land and in fresh water**.
- **One new idea: two realms.** Every creature breathes **water** (gills) or **air** (lungs, air tubes), a few do both. A fish cannot walk and a millipede cannot swim. The **Tidal Coast** is where the two realms meet; the capital stands there.
- **Lungs and legs are new forms, not adaptations** (as agreed in [evolution.md](evolution.md)). For the Sea Dwellers: Tiktaalik has lungs, and its developed form Ichthyostega has legs. Evolving the Nest is the "lungs and legs" upgrade.
- **Kingdoms:** the same three, each with a new line of five levels made of Silurian and Devonian creatures. Arthropods are the first on land (millipedes, trigonotarbids, scorpions). Sea Dwellers reach land late and only near water (Ichthyostega). Microworld becomes "Microworld and fungi": soil bacteria, lichens, fungi, Prototaxites. **Flora is not a playable kingdom yet**: plants are what every kingdom grows in its land colonies (recommended; decision 1).
- **Biomes (7):** Shelf Sea, Great Reef, Deep Basin, Tidal Coast, River and Swamp, First Forest, Dry Upland.
- **The catastrophe comes in two pulses**, as it really did: first the reef dies and the Shelf Sea gets ◌ (little oxygen), at the end the Shelf Sea dies and the land cools. After it life can remain in five biomes.
- **Goal:** life in K biomes (2 / 3 / 3), **at least one of them on land**.
- **Land chemistry:** a land colony has a daily **Water** supply; plants make Sugar there (the Plant Meadow), roots bring water. Few new blueprints, the big ones almost ready: water, cellulose, a lignin link, chlorophyll, haem, urea, ozone, bone mineral.
- **The lesson of the catastrophe:** forests made soil, rivers carried its nutrients to the sea, algae bloomed, bacteria ate the dead algae and used up the oxygen. This is the leading hypothesis for the Devonian, and it is what happens in the Baltic Sea today.

## 2. Decisions for the owner

Each decision has a recommendation. The rest of the file is written as if the recommendation is accepted.

| # | Question | Recommended | Why | The other way |
|---|---|---|---|---|
| 1 | Add Flora as a 4th playable kingdom now? | **No.** Plants are the land economy of every kingdom (the Plant Meadow, forest tiles, O₂). Flora becomes playable in chapter 3 "Forests and Giants". | Chapter 2 already needs about 30 new creatures, a new map and the realm rule. A kingdom of plants that walk and fight needs its own design (they do not move). Animals followed plants onto land: every kingdom needs plants there, so plants as the economy teach more than plants as one of four armies. | Flora now: +10 units, 3 instincts, the bot, about 2 more sessions. |
| 2 | Fungi: its own kingdom? | **No, part of Microworld** in chapter 2 (lichen, soil fungus, Prototaxites). | The Swedish school groups bacteria, viruses and fungi such as yeast and mould as *mikroorganismer*. It gives Microworld a real land story. | A Fungi kingdom later, with Flora. |
| 3 | Fresh start or carry-over from chapter 1? | **Fresh start with a small legacy.** The kingdom is chosen again (the one that won chapter 1 is pre-selected). The stars of chapter 1 give a small bonus. Molecules already assembled in chapter 1 are known. | Agreed in [world.md](world.md): Leaders and colonies belong to a chapter. The legacy rewards chapter 1 without making chapter 2 depend on it. | No bonus at all (simplest), or carry the Leader over (breaks balance). |
| 4 | How does land fit the ❄ ⬇ ◌ system? | **Two realm conditions:** 💧 Water (needs gills) and 🐾 Land (breathes air and carries its weight). They are **hard**: an army cannot enter a tile of a realm one of its stacks cannot breathe in. "Dries out" is the old plan's Drought ☀, used early in one biome, soft like ❄ ⬇ ◌. | Without a Water condition a millipede could live in the sea. A soft penalty would let fish walk over hills. A hard rule is clear to a child: "fish cannot walk". HMM3 has the same rule (land and sea, the boat). | One soft "Land" condition (simpler code, absurd pictures). |
| 5 | Where is the capital? | **On the Tidal Coast**, at the river mouth. Both realms can live there. After the catastrophe the coast keeps only air-breathers, so the home survives if its dwellers learned to breathe air. | Land creatures must be hired somewhere. It turns chapter 1's "your home will die" into "your home survives if you change". | Capital in the doomed Shelf Sea and a first land colony as the first task. |
| 6 | One catastrophe or two pulses? | **Two pulses** (the Kellwasser and the Hangenberg events). The first is mild and comes in the middle. | It is the real story. It gives the middle of the chapter an event and shows what ◌ will do before the end. | One catastrophe at the end (one session less work in 11e). |
| 7 | Must one of the K biomes be on land? | **Yes**, on every difficulty. | Otherwise a player wins "Onto Land" in the Swamp and the Deep Basin and never leaves the water. | No land rule. |
| 8 | Does the player's own forest bring the catastrophe closer? | **No.** The date is fixed and always visible. The cause is shown as a picture chain in the threat card. | A fixed countdown is a core rule of the game. A child should not be punished for growing a forest. | A "nutrients in the sea" scale the player fills. |
| 9 | Water as a resource on land: how heavy? | **Light.** No Water stock. Each land colony has a number "Water a day" that caps its plant process; Roots raise it. | [life.md](life.md) promised that water becomes a resource on land. A fourth stock with trade would be too much for grade 4. | A real Water stock; or no water rule at all. |
| 10 | Lignin in chapter 2? | **Yes, move the lignin link from chapter 3 to chapter 2** as the last building molecule (it opens the Archaeopteris Grove). | The first wood and the first forests are Devonian. Chapter 3 keeps the coal story: wood that nothing could rot. | Keep lignin for chapter 3; the Grove opens with cellulose. |
| 11 | Third star | **As chapter 1 does after its fossil-bed session:** the fossils are pieces of a map to the Fossil Bed, here the Rhynie hot spring. The Master of the Era gives the best blueprint. | The owner's idea (a reachable third star). The Rhynie chert is a real fossil bed of exactly this era. | ★★★ for the Master of the Era, as in the first prototype. |
| 12 | Cooling in the rules? | **A little:** at the end the First Forest gets ❄. | Cooling is one of the two best supported causes. It gives land creatures two ways to specialise: cold (forest) or dry (upland). | No ❄ in chapter 2: only oxygen. |
| 13 | A second town on land? | **Later** (after the first playable version): one land settlement can be raised to a town with full Nests. | HMM3 has several towns, but the capital on the coast already hires both realms. | Build it in session 11c. |
| 14 | Two Leaders from the start? | **One Leader, the Leader Incubator already at Colony Centre 1** and the goal line asks for the second Leader early ("one for the sea, one for the land"). | Two realms need two armies. Starting with two Leaders doubles what a child must do on day 1. | Two Leaders on day 1. |
| 15 | Map size | **40 × 28** (chapter 1: 32 × 24). | Two realms need room; the land must feel wide and empty. | 36 × 26. |
| 16 | A land shooter? | **Not in the first build.** | No Devonian land animal is known to shoot. The sea cucumber of chapter 1 was already a licence. | A millipede that sprays (a licence: millipedes of today do). |

## 3. The era: the story and the real science

Every fact below goes into an atlas card with its source. Where scientists are not sure, the card says so in a child's words ("scientists still argue").

### 3.1 Time line

| Million years ago | What happened | In the game |
|---|---|---|
| 443 | The Ordovician glaciation ends (chapter 1). | the intro: "80 million years later…" |
| about 430 | **Gotland** is a warm reef in a shallow sea near the equator. The island's limestone and its *raukar* are what is left of Silurian reefs. | card "Gotland was a reef"; the Great Reef biome |
| about 430 | **Cooksonia**: one of the first plants with vessels, a few centimetres high, no leaves and no roots. Older spores (about 470 million years) show that simpler plants, like liverworts, came even earlier. | the Plant Meadow level 1 |
| 428–414 | **Pneumodesmus**, a millipede from Scotland: the oldest known animal with breathing holes for air. Its age is disputed: first dated 428 million years, a later study says about 414. | Arthropods level 2 |
| about 420 | The first **charcoal**: wildfires. Fire needs enough oxygen in the air (more than about 16 %). | the O₂ card |
| 420–370 | **Prototaxites**: trunks up to 8 m high when plants were knee-high. Long thought to be a giant fungus; a recent study says it may be a wholly extinct kind of life. | Microworld level 5 |
| about 407 | **The Rhynie chert** (Scotland): a hot spring turned a whole small world to stone: plants, fungi inside their roots, mites, springtails, trigonotarbids. | the Fossil Bed; many cards |
| about 400 | **Ammonoids** appear. **Jaekelopterus**, a sea scorpion 2.5 m long. | Sea Dwellers level 2; Arthropods level 5 |
| 419–359 | **The Age of Fishes**: armoured placoderms (Dunkleosteus), spiny sharks, the first sharks, ray-finned fish, lobe-finned fish. | Sea Dwellers; the Master of the Era |
| about 390 | Tracks at Zachełmie (Poland) that look like the footprints of a four-legged animal, older than Tiktaalik. Not all scientists agree. | card "Who walked first?" |
| about 385 | **The first forests** (Gilboa and Cairo, New York): Wattieza, then **Archaeopteris**, the first tree with real wood, over 20 m high, with deep roots. It still made spores, not seeds. | the First Forest; the Archaeopteris Grove |
| about 375 | **Tiktaalik** (Arctic Canada, found in 2004): a fish with a flat head, a neck, lungs and strong fins with wrist bones. | Sea Dwellers level 3, base |
| about 372 | **The Kellwasser events**: the first great pulse of the extinction. Black, oxygen-free mud covers the shallow sea floors; the reefs collapse. | pulse 1 |
| about 365 | **Acanthostega** and **Ichthyostega** (East Greenland): four legs with 8 and 7 toes. Ichthyostega was found in 1931 by a Swedish-Danish expedition and described by the Swedish scientists Gunnar Säve-Söderbergh and Erik Jarvik. | Sea Dwellers level 3, developed; card "Ichthyostega and Sweden" |
| about 365 | The first **seeds**. | a teaser for chapter 3 |
| about 359 | **The Hangenberg event**: the last pulse. Oxygen-free seas again, and ice near the South Pole. Placoderms die out; of all trilobites only the proetids are left. | pulse 2, the end of the chapter |

### 3.2 Lungs and legs: what really happened

- **Lungs are older than land animals.** Bony fish had lungs long before any of them walked. Fish in warm, still water, where there is little oxygen, came up to gulp air. The swim bladder of most fish today came from a lung, not the other way round. Lungfish and bichirs still breathe air.
- **Legs appeared in water too.** Acanthostega had legs with toes but lived in water: legs helped to push through plants in shallow water. Walking on land came later.
- **Arthropods were first.** They already had a hard shell that holds the body up and keeps water in. They needed only a way to breathe air: air tubes (tracheae) in millipedes and insects, book lungs in trigonotarbids and scorpions.
- **Why land is hard** (the card "Why is land hard?"): no water to breathe in; the body weighs more out of water; the body dries out; eggs dry out. The first three are in the rules of the chapter; the fourth is chapter 4 (reptiles and their egg).
- **Game licence, said honestly in the atlas:** Ichthyostega could drag itself on land like a seal, it did not walk like a lizard. In the game it can live on land near water, and not in the Dry Upland.

### 3.3 Air: oxygen and carbon dioxide

- **Oxygen.** Estimates for the Devonian differ a lot (about 15 to 25 %; today 21 %). Charcoal shows it was high enough for fire from about 420 million years ago. The game starts chapter 2 at 15 % and lets the player's plants raise it.
- **Carbon dioxide.** By most estimates CO₂ fell several times during the Devonian, because plants took it in and their roots sped up the weathering of rock, which also binds CO₂. How much it fell is debated. Less CO₂ means a weaker greenhouse and a cooler climate: one reason for the ice at the end.
- **Ozone.** More oxygen in the air also means an ozone layer (O₃) that stops much of the Sun's ultraviolet light. It helped life to stay on land.

### 3.4 The Late Devonian extinction: what is known and what is not

- **Known:** it was not one moment but several pulses over millions of years. The two largest are the Kellwasser events (about 372 million years ago) and the Hangenberg event (about 359). About 70–80 % of species disappeared in all (books often say 75 %). Warm shallow seas were hit hardest: the great reefs of sponges (stromatoporoids) and corals collapsed and did not come back for a very long time. Life in cool and deep water and in fresh water came through better. The last pulse hit the fish hard: all placoderms died out.
- **Well supported:** the seas lost their oxygen (black shales, rock made from oxygen-free mud, lie at both pulses), and the climate cooled (traces of ice at the end).
- **A leading hypothesis, not proven:** land plants caused it. Roots broke rock into soil; rivers carried the nutrients (phosphorus) into the sea; algae bloomed; when the algae died, bacteria ate them and used up the oxygen in the water. The same chain, on a small scale, makes the "dead zones" of the Baltic Sea today (*övergödning*, *algblomning*).
- **Other ideas:** huge volcanic eruptions in Siberia (the Viluy traps); and some scientists think that the main problem was not that many species died but that few new ones appeared.
- **What the game uses:** the catastrophe is **Dead Water**: the oxygen leaves the sea in two pulses, and at the end it gets colder. The plant hypothesis is told as "many scientists think", as a chain of pictures.

## 4. From chapter 1 to chapter 2

- **Unlocking.** Chapter 2 opens on the Earth screen when chapter 1 is passed with ★ by any kingdom on any difficulty. The cheat `Shift+2` starts it at once.
- **A fresh start.** A new map, a new capital, a new Leader. The kingdom is chosen on the chapter's start card; the kingdom that last won chapter 1 is pre-selected. The difficulty is chosen as usual.
- **The intro** (one screen, three sentences): "The ice went away. For 80 million years your kingdom has lived in the warm seas again. Now something new is happening at the shore: green." If the progress has it, one line names what survived chapter 1 ("Your Asaphus held on in the Cold Sea. Their far descendants are here.").
- **Legacy by the best stars of chapter 1** (of any kingdom; small on purpose):

| Chapter 1 | Bonus at the start of chapter 2 |
|---|---|
| ★ | the Leader starts at level 3 instead of 2 |
| ★★ | and +50 % of the starting atoms |
| ★★★ | and the ATP molecule is in the store from day 1 |

- **Known molecules.** The three building molecules of chapter 1 (glucose, glycine, the DNA link) are known: the Algae Garden and the Protein Factory stand in the capital from day 1, the Gene Vault can be built without assembling anything. Artifact molecules the player assembled in chapter 1 are in the Blueprint Book and can be assembled again for their atoms. This follows the owner's remark that assembly must not feel forced: chapter 2 never asks to repeat chapter 1's assemblies.
- **The start** (Medium): 80 C, 25 N, 6 P, 30 Sugar, 30 Protein, 2 DNA; Colony Centre 1, Algae Garden 1, Protein Factory 1, Nests 1–2; a Leader of level 2 with 20 creatures of level 1 and 8 of level 2. **Land creatures of the start wait in the garrison** (the Arthropods' 8 millipedes), so the Leader's first army is of one realm and the first tap never ends in a refusal.

## 5. The world of chapter 2

### 5.1 Conditions

| Condition | Icon | Id | Kind | What it means | Who tolerates it |
|---|---|---|---|---|---|
| Water | 💧 | `water` | realm, **hard** | under water: breathing with gills | creatures of the sea and fresh water; every creature of chapter 1 |
| Land | 🐾 | `land` | realm, **hard** | out of water: breathe air and carry your own weight | new forms with lungs or air tubes and legs |
| Dry | ☀ | `drought` | soft | far from water the body dries out | Water Saving (waxy shell, spores); lichens by nature |
| Stagnant water | ◌ | `stagnant` | soft | little oxygen in the water | Thrifty Breathing; fish with lungs by nature |
| Depth | ⬇ | `depth` | soft | as in chapter 1 | Deep Dwelling |
| Cold | ❄ | `cold` | soft | as in chapter 1 | Cold Tolerance |

- **One rule stays:** a creature can live in a biome if it tolerates all the biome's conditions.
- **Soft** conditions work as in chapter 1: an army may cross, at × 1.5 move cost and −1 Speed, −2 Defence in battle for the stacks that do not tolerate them.
- **Hard** conditions (the two realms) are new: **an army cannot enter a tile when one of its stacks does not tolerate the tile's realm.** The refusal names the stacks and the way out ("8 Pneumodesmus cannot swim. Leave them in the capital, 3 tiles back." with a button).
- **A tile with neither realm condition is a meeting place**: the Tidal Coast and the fords. Any army can stand there. Stacks are swapped there (in a colony, or between two Leaders that stand side by side).
- **Amphibious** creatures tolerate both 💧 and 🐾 (Ichthyostega, the soil bacterium). An army of amphibious stacks goes everywhere. Their card says "lives in water and on land".
- The creature card of chapter 2 shows the realm first, as a word and an icon: "💧 water", "🐾 land", "💧🐾 both". In chapter 1 everything is 💧, so the icon is not shown there.
- ☀ is the Drought of the old plan ([world.md](world.md), chapter 4), with its adaptation Water Saving. It appears early, in one biome, as the expert's goal. Chapter 4 makes it the main topic.

### 5.2 Biomes

| Biome | Letter | Realm | Conditions | Move | Light | What it gives | After pulse 1 | After pulse 2 (the end) |
|---|---|---|---|---|---|---|---|---|
| **Shelf Sea** | S | water | 💧 | 1 | much | photosynthesis; the Upwelling (N, P); the Lair of the Master of the Era | **💧 ◌**: the oxygen falls | **dies**: dead water |
| **Great Reef** | R | water | 💧 | 1.5 | much | limestone (C); obstacles in battle; the richest settlement site | **dies**: the reef builders suffocate | dead |
| **Deep Basin** | D | water | 💧 ⬇ | 1.5 | none | far and quiet | no change | no change (💧 ⬇): cool deep water keeps its oxygen |
| **Tidal Coast** | T | both | — | 1 | much | the meeting place of the realms; the capital; river silt (P) | no change | **🐾**: the tide pools go bad, only air-breathers stay |
| **River and Swamp** | V | water | 💧 ◌ | river 0.75, swamp 1.5 | medium | the water road into the land; swamp mud (N) | no change | no change (💧 ◌) |
| **First Forest** | F | land | 🐾 | 1.5 | medium (under the trees) | plant litter (C), soil bacteria (N); trunks as obstacles in battle; Water 4 a day | no change | **🐾 ❄**: the climate cools |
| **Dry Upland** | U | land | 🐾 ☀ | 1.25 | much | weathered rock (P); the Rhynie hot spring; Water 2 a day | no change | no change (🐾 ☀) |
| Ford | = | both | — | 1 | — | a shallow place: land armies cross the river here, water armies swim through | — | — |
| Rocks | # | — | impassable | — | — | mountains | — | — |

- **The tension:** the Shelf Sea and the Reef are rich and near, and they die. The Coast is home and survives only for air-breathers. The Forest and the Upland are empty, safe and hard to live in. The Swamp and the Deep Basin are refuges for those who stay in the water.
- **After the end life can remain in five biomes:** Tidal Coast (🐾), First Forest (🐾 ❄), Dry Upland (🐾 ☀), River and Swamp (💧 ◌), Deep Basin (💧 ⬇).
- **A dead biome stays passable** in chapter 2 (it is still water), but no settlement lives there and no Algae Garden works. In chapter 1 a vanished biome became impassable; the chapter's data says which (`cat.deadPassable`).
- **Data rule** (checked by `data-check`): every kingdom can settle the Tidal Coast with a creature of level 1–3 and can reach at least K + 1 = 4 of the five biomes.

| Kingdom | Coast 🐾 | Forest 🐾 ❄ | Upland 🐾 ☀ | Swamp 💧 ◌ | Deep 💧 ⬇ | Reachable |
|---|---|---|---|---|---|---|
| Arthropods | millipede (level 2) | Eoarthropleura + Cold Tolerance | scorpion + Water Saving | Mixopterus (level 4) | Gerastos + Deep Dwelling | 5 |
| Sea Dwellers | Ichthyostega (level 3) | Ichthyostega + Cold Tolerance | — (amphibians dry out) | Tiktaalik; Cheirolepis + Thrifty Breathing | Bactrites, goniatite | 4 |
| Microworld | soil bacterium (level 1) | lichen + Cold Tolerance | lichen | bacterium | — | 4 |

### 5.3 The goal, K and the stars

- **Passed:** after pulse 2 life remains in at least K biomes, and **at least one of them is a land biome** (Coast, Forest or Upland). K: Explorer 2, Scientist 3, Expert 3.
- The HUD counter says both: "Will survive: 2 of 3 · on land: 1". The capital counts for the Tidal Coast when its garrison holds at least `SETTLE_MIN` air-breathers.
- **Stars:** ★ passed; ★★ life in K + 1 biomes; ★★★ the Fossil Bed found (decision 11).
- **A loss** is gentle, as in chapter 1, with one tip. The most likely tip of chapter 2: "Your home on the coast had only water-breathers. Put 8 air-breathers into its garrison."

## 6. Kingdoms and creatures of chapter 2

### 6.1 What changes for all kingdoms

- **A line per chapter.** A kingdom's five levels are set per chapter (`KINGDOMS[k].lines[2]`: five pairs base → developed). A unit may be used again (the bacterium, the Paramecium), and a base form may have another developed form in another chapter (Chlamydomonas → Volvox in chapter 1, → lichen in chapter 2).
- **The era rule** stays: every form lived between 443 and 359 million years ago, or is a living species whose relatives did (`kinEra`).
- **Lungs and legs are forms.** The realm of a creature is in its `tol` (`water`, `land` or both) and never comes from a variant. A developed form may live in another realm than its base: evolving the Nest is the step onto land.
- **Variants** as before: one environment adaptation (❄, ⬇, ◌ or ☀) and one combat adaptation.
- **Planet O₂:** level 4 needs 16 %, level 5 needs 17 % (the chapter starts at 15 %). Microworld has no threshold.
- **Kingdom traits and instincts** do not change. The Sea Dwellers' "Swimmers: +2 move points" counts on water tiles only.
- **Templates** as in [kingdoms.md](kingdoms.md). New traits are marked *new*.

### 6.2 Arthropods: the first on land

| Lvl | Base → developed | Realm | Link | Tolerates | O₂ | Feature | Variant: environment / combat |
|---|---|---|---|---|---|---|---|
| 1 | Phacops → Gerastos (a proetid: the only trilobite group to get through the end of the Devonian) | 💧 | 2 | — | — | rolls up | Deep Dwelling / Limestone Shell |
| 2 | Pneumodesmus (a millipede, the oldest known air-breather) → Eoarthropleura (an armoured relative of the giant of chapter 3) | 🐾 | 2 | — | — | coils up (as "rolls up"); eats dead plants | Cold Tolerance / Spines |
| 3 | Trigonotarbid (like a spider, without silk or venom; book lungs) → Gondwanascorpio (one of the oldest land scorpions) | 🐾 | 3 | — | — | ambush: the target does not strike back | Water Saving / Venom |
| 4 | Eurypterus (the most common sea scorpion; found in the Baltic too) → Mixopterus (Norway; a tail spike like a scorpion's) | 💧 | 3 | ◌ | 16 % | paddles: fast → two strikes | Deep Dwelling / Spines |
| 5 | Pterygotus → Jaekelopterus (2.5 m: the form chapter 1 promised) | 💧 | 4 | — | 17 % | a strike hits two hexes in a row | Thrifty Breathing / Spines |

Play style: the land army comes early and cheap (levels 2–3), the heavy hitters stay in the water. All five biomes are reachable.

### 6.3 Sea Dwellers: fish with lungs, then legs

| Lvl | Base → developed | Realm | Link | Body | Tolerates | O₂ | Feature | Variant: environment / combat |
|---|---|---|---|---|---|---|---|---|
| 1 | Climatius (a "spiny shark" as long as a finger, one of the first fish with jaws) → Cheirolepis (one of the first ray-finned fish, from freshwater lakes) | 💧 | 2 → 3 | neutral | — | — | fast and weak | Thrifty Breathing / Swift Movement |
| 2 | Bactrites (a straight shell) → goniatite (the first ammonoids: a coiled shell) | 💧 | 3 | limestone | ⬇ | — | jet: jumps over stacks | Thrifty Breathing / Camouflage |
| 3 | **Tiktaalik** (lungs, a neck, fins with wrists) → **Ichthyostega** (four legs, seven toes) | 💧 → 💧🐾 | 3 | neutral | ◌ | — | tough → amphibious | Cold Tolerance / Camouflage |
| 4 | Coccosteus → Dunkleosteus (jaws of bone blades instead of teeth) | 💧 | 3 → 4 | neutral | — | 16 % | armour: +3 Defence → *new* crushing bite: ignores 3 Defence | Deep Dwelling / Keen Eyes |
| 5 | Eusthenopteron → Hyneria (a river giant of the same family, 3 m) | 💧 | 4 | neutral | — | 17 % | two strikes | Thrifty Breathing / Camouflage |

Play style: masters of the water roads (the river, the swamp, the deep). Their only land creature is Ichthyostega, at level 3 and after an evolution: the land is late and dear, as it was. The Dry Upland is out of reach, and the atlas says why.

### 6.4 Microworld and fungi: the soil makers

| Lvl | Base → developed | Realm | Link | Body | Tolerates | Feature | Variant: environment / combat |
|---|---|---|---|---|---|---|---|
| 1 | Bacterium (as in chapter 1) → soil bacterium (takes nitrogen from the air) | 💧 → 💧🐾 | D | neutral | ◌ | cheap, very many; decomposer; *new* nitrogen fixing: a colony with 20 or more of them in its garrison makes +2 N a day | Water Saving (spores) / Camouflage |
| 2 | Chlamydomonas (as in chapter 1) → **lichen** (an alga living inside a fungus: a partnership) | 💧 → 🐾 | 1 | neutral | — → ☀ | fast → slow and tough; in a Leader's army +1 Sugar a night | Cold Tolerance / Acid Secretion (lichens really dissolve rock with acids) |
| 3 | Chytrid (a water fungus) → root fungus (threads in the soil that live with plant roots) | 💧 → 🐾 | D | neutral | ◌ ⬇ → — | decomposer → *new* web of threads: an enemy next to it has −1 Speed | Water Saving / Venom |
| 4 | Paramecium → Stentor (as in chapter 1) | 💧 | 2 | neutral | — | shooter | Thrifty Breathing / Keen Eyes |
| 5 | Nematothallus (a crust on wet ground) → **Prototaxites** (a trunk 8 m high) | 🐾 | D | neutral | — | slow → does not move; each turn sends out soil bacteria (as the stromatolite); in a land colony's garrison Humus gives twice the atoms | Water Saving / Acid Secretion |

Play style: the cheapest way onto land (level 1) and the only kingdom for which the Dry Upland is easy (the lichen). The chytrid settles the Deep Basin, before the pulses and after them; the root fungus does not, and the evolution card says so. Weak in open battle, as in chapter 1. The atlas is honest about two things: fungi are not single cells (they are grouped here as the school does, as micro-organisms and decomposers), and nobody is sure what Prototaxites was.

### 6.5 Draft numbers (the style of `data/units.js`)

Only new units. `realm` is not a field: it is `water` / `land` in `tol`. Every unit of chapter 1 gets `'water'` added to its `tol`.

```js
  // ───────────── Arthropods, chapter 2 ─────────────
  phacops: { kingdom: 'arthropods', tier: 1, form: 'base', name: 'Phacops', era: [410, 360], link: 2, body: 'neutral', tol: ['water'], o2: 0,
    att: 3, def: 3, dmg: [1, 2], hp: 5, speed: 5, growth: 12, cost: { protein: 1, sugar: 1 }, shots: 0, traits: ['rollUp'], shape: 'trilobite',
    fact: 'A trilobite with eyes made of clear crystal lenses. It rolled up into a tight ball.' },
  gerastos: { kingdom: 'arthropods', tier: 1, form: 'dev', rel: 'relative', name: 'Gerastos', era: [400, 380], link: 2, body: 'neutral', tol: ['water'], o2: 0,
    att: 4, def: 4, dmg: [1, 3], hp: 6, speed: 5, growth: 12, cost: { protein: 1.3, sugar: 1.3 }, shots: 0, traits: ['rollUp'], shape: 'trilobite',
    variants: { env: 'deepDwelling', combat: 'limestoneShell' },
    fact: 'A small trilobite of the proetid group: the only trilobites that got through the end of the Devonian.' },
  pneumodesmus: { kingdom: 'arthropods', tier: 2, form: 'base', name: 'Pneumodesmus', era: [428, 410], link: 2, body: 'neutral', tol: ['land'], o2: 0,
    att: 4, def: 6, dmg: [2, 4], hp: 12, speed: 4, growth: 8, cost: { protein: 2, sugar: 2 }, shots: 0, traits: ['rollUp'], shape: 'millipede',
    fact: 'A millipede 1 cm long with tiny holes for breathing air. A bus driver found it on a beach in Scotland.' },
  eoarthropleura: { kingdom: 'arthropods', tier: 2, form: 'dev', rel: 'group', name: 'Eoarthropleura', era: [420, 380], link: 2, body: 'neutral', tol: ['land'], o2: 0,
    att: 6, def: 8, dmg: [3, 5], hp: 17, speed: 4, growth: 8, cost: { protein: 2.6, sugar: 2.6 }, shots: 0, traits: ['rollUp', 'tough'], shape: 'millipede',
    variants: { env: 'coldTolerance', combat: 'spines' },
    fact: 'An armoured eater of dead plants. Its later relative Arthropleura grew longer than 2 m.' },
  trigonotarbid: { kingdom: 'arthropods', tier: 3, form: 'base', name: 'Trigonotarbid', era: [419, 290], link: 3, body: 'neutral', tol: ['land'], o2: 0,
    att: 8, def: 7, dmg: [4, 7], hp: 25, speed: 6, growth: 5, cost: { protein: 4, sugar: 3 }, shots: 0, traits: ['noRetaliation'], shape: 'spider',
    fact: 'One of the first hunters on land. It looked like a spider but made no silk and had no venom.' },
  gondwanascorpio: { kingdom: 'arthropods', tier: 3, form: 'dev', rel: 'group', name: 'Gondwanascorpio', era: [362, 359], link: 3, body: 'neutral', tol: ['land'], o2: 0,
    att: 10, def: 9, dmg: [5, 9], hp: 31, speed: 6, growth: 5, cost: { protein: 5.2, sugar: 3.9 }, shots: 0, traits: ['noRetaliation'], shape: 'scorpion',
    variants: { env: 'waterSaving', combat: 'venom' },
    fact: 'One of the oldest scorpions that lived on land. Scorpions of today still live in the driest deserts.' },
  eurypterus: { kingdom: 'arthropods', tier: 4, form: 'base', name: 'Eurypterus', era: [432, 418], link: 3, body: 'neutral', tol: ['water'], o2: 16,
    att: 11, def: 10, dmg: [8, 14], hp: 55, speed: 7, growth: 3, cost: { protein: 10, sugar: 6 }, shots: 0, traits: ['fast'], shape: 'scorpion',
    fact: 'The most common sea scorpion. It swam with two legs shaped like paddles and lived in salty lagoons.' },
  mixopterus: { kingdom: 'arthropods', tier: 4, form: 'dev', rel: 'relative', name: 'Mixopterus', era: [430, 415], link: 3, body: 'neutral', tol: ['water', 'stagnant'], o2: 16,
    att: 14, def: 13, dmg: [10, 17], hp: 69, speed: 6, growth: 3, cost: { protein: 13, sugar: 7.8 }, shots: 0, traits: ['doubleStrike'], shape: 'scorpion',
    variants: { env: 'deepDwelling', combat: 'spines' },
    fact: 'A sea scorpion from Norway with spiny arms and a tail spike. Tracks show that it could crawl in very shallow water.' },
  pterygotus: { kingdom: 'arthropods', tier: 5, form: 'base', name: 'Pterygotus', era: [428, 372], link: 4, body: 'neutral', tol: ['water'], o2: 17,
    att: 16, def: 15, dmg: [18, 30], hp: 140, speed: 7, growth: 1, cost: { protein: 25, sugar: 15 }, shots: 0, traits: ['pierce'], shape: 'scorpion',
    fact: 'A sea scorpion as long as a person, with big eyes and claws with teeth.' },
  // jaekelopterus is in the data already: tol ['water'], o2 17, variants { env: 'thriftyBreathing', combat: 'spines' }

  // ───────────── Sea Dwellers, chapter 2 ─────────────
  climatius: { kingdom: 'sea', tier: 1, form: 'base', name: 'Climatius', era: [419, 409], link: 2, body: 'neutral', tol: ['water'], o2: 0,
    att: 2, def: 3, dmg: [1, 2], hp: 4, speed: 7, growth: 12, cost: { protein: 1, sugar: 1 }, shots: 0, traits: ['fast'], shape: 'fish',
    fact: 'A "spiny shark" as long as a finger, with a spine in front of every fin. One of the first fish with jaws.' },
  cheirolepis: { kingdom: 'sea', tier: 1, form: 'dev', rel: 'group', name: 'Cheirolepis', era: [390, 380], link: 3, body: 'neutral', tol: ['water'], o2: 0,
    att: 4, def: 3, dmg: [1, 3], hp: 5, speed: 7, growth: 12, cost: { protein: 1.3, sugar: 1.3 }, shots: 0, traits: ['fast'], shape: 'fish',
    variants: { env: 'thriftyBreathing', combat: 'swiftMovement' },
    fact: 'One of the first ray-finned fish. Most fish of today, from herring to pike, are ray-finned.' },
  bactrites: { kingdom: 'sea', tier: 2, form: 'base', name: 'Bactrites', era: [410, 250], link: 3, body: 'limestone', tol: ['water', 'depth'], o2: 0,
    att: 4, def: 6, dmg: [2, 4], hp: 12, speed: 5, growth: 8, cost: { protein: 2, sugar: 2 }, shots: 0, traits: ['jet'], shape: 'cone',
    fact: 'A small relative of the squid in a thin straight shell. The ammonoids came from animals like it.' },
  goniatite: { kingdom: 'sea', tier: 2, form: 'dev', rel: 'descendant', name: 'Goniatite', era: [400, 252], link: 3, body: 'limestone', tol: ['water', 'depth'], o2: 0,
    att: 6, def: 7, dmg: [3, 5], hp: 15, speed: 5, growth: 8, cost: { protein: 2.6, sugar: 2.6 }, shots: 0, traits: ['jet'], shape: 'ammonite',
    variants: { env: 'thriftyBreathing', combat: 'camouflage' },
    fact: 'An early ammonoid: a squid relative in a coiled shell. Ammonoids lived until the asteroid, 300 million years later.' },
  tiktaalik: { kingdom: 'sea', tier: 3, form: 'base', name: 'Tiktaalik', era: [380, 370], link: 3, body: 'neutral', tol: ['water', 'stagnant'], o2: 0,
    att: 8, def: 8, dmg: [4, 7], hp: 28, speed: 5, growth: 5, cost: { protein: 4, sugar: 3 }, shots: 0, traits: ['tough'], shape: 'tiktaalik',
    fact: 'A fish with lungs, a neck and fins with wrist bones. It could prop itself up in shallow water and gulp air.' },
  ichthyostega: { kingdom: 'sea', tier: 3, form: 'dev', rel: 'relative', name: 'Ichthyostega', era: [365, 360], link: 3, body: 'neutral', tol: ['water', 'stagnant', 'land'], o2: 0,
    att: 10, def: 10, dmg: [5, 9], hp: 34, speed: 5, growth: 5, cost: { protein: 5.2, sugar: 3.9 }, shots: 0, traits: ['tough'], shape: 'tetrapod',
    variants: { env: 'coldTolerance', combat: 'camouflage' },
    fact: 'One of the first animals with four legs. It had seven toes on each back foot and pulled itself over land like a seal.' },
  coccosteus: { kingdom: 'sea', tier: 4, form: 'base', name: 'Coccosteus', era: [392, 383], link: 3, body: 'neutral', tol: ['water'], o2: 16,
    att: 11, def: 14, dmg: [8, 14], hp: 55, speed: 6, growth: 3, cost: { protein: 10, sugar: 6 }, shots: 0, traits: ['armour'], shape: 'placoderm',
    fact: 'A fish in armour: bony plates on its head and chest, joined by a hinge so the mouth opened wide.' },
  dunkleosteus: { kingdom: 'sea', tier: 4, form: 'dev', rel: 'relative', name: 'Dunkleosteus', era: [382, 358], link: 4, body: 'neutral', tol: ['water'], o2: 16,
    att: 14, def: 16, dmg: [10, 17], hp: 69, speed: 6, growth: 3, cost: { protein: 13, sugar: 7.8 }, shots: 0, traits: ['armour', 'crush'], shape: 'placoderm',
    variants: { env: 'deepDwelling', combat: 'keenEyes' },
    fact: 'The top hunter of the Devonian sea. It had no teeth: its jaw bones were sharp blades.' },
  eusthenopteron: { kingdom: 'sea', tier: 5, form: 'base', name: 'Eusthenopteron', era: [385, 380], link: 4, body: 'neutral', tol: ['water'], o2: 17,
    att: 16, def: 15, dmg: [18, 30], hp: 140, speed: 7, growth: 1, cost: { protein: 25, sugar: 15 }, shots: 0, traits: ['doubleStrike'], shape: 'fish',
    fact: 'A lobe-finned fish. The bones in its fins are the same ones as in your arm: one, then two, then many.' },
  hyneria: { kingdom: 'sea', tier: 5, form: 'dev', rel: 'relative', name: 'Hyneria', era: [365, 360], link: 4, body: 'neutral', tol: ['water'], o2: 17,
    att: 20, def: 19, dmg: [22, 38], hp: 175, speed: 7, growth: 1, cost: { protein: 32.5, sugar: 19.5 }, shots: 0, traits: ['doubleStrike'], shape: 'fish',
    variants: { env: 'thriftyBreathing', combat: 'camouflage' },
    fact: 'A lobe-finned river hunter 3 m long. It lived under the first forests.' },

  // ───────────── Microworld and fungi, chapter 2 ─────────────
  soilBacterium: { kingdom: 'micro', tier: 1, form: 'dev', rel: 'group', name: 'Soil bacterium', era: [3500, 0], link: 'D', body: 'neutral', tol: ['water', 'stagnant', 'land'], o2: 0,
    att: 3, def: 2, dmg: [1, 3], hp: 4, speed: 5, growth: 20, cost: { protein: 0.8, sugar: 0.8 }, shots: 0, traits: ['cheap', 'decomposer', 'fixNitrogen'], shape: 'rod',
    variants: { env: 'waterSaving', combat: 'camouflage' },
    fact: 'It takes nitrogen from the air and turns it into food for plants. A spoon of soil holds more bacteria than there are people on Earth.' },
  lichen: { kingdom: 'micro', tier: 2, form: 'dev', rel: 'partner', name: 'Lichen', era: [410, 0], link: 1, body: 'neutral', tol: ['land', 'drought'], o2: 0,
    att: 4, def: 8, dmg: [2, 4], hp: 22, speed: 3, growth: 10, cost: { protein: 2, sugar: 2 }, shots: 0, traits: ['tough', 'sugarDaily'], shape: 'crust',
    variants: { env: 'coldTolerance', combat: 'acidSecretion' },
    fact: 'Two living things in one: a fungus gives the house, an alga inside makes the sugar. Lichens grow on bare rock.' },
  chytrid: { kingdom: 'micro', tier: 3, form: 'base', name: 'Chytrid', era: [410, 0], link: 'D', body: 'neutral', tol: ['water', 'stagnant', 'depth'], o2: 0,
    att: 7, def: 6, dmg: [4, 7], hp: 22, speed: 5, growth: 6, cost: { protein: 3, sugar: 2.5 }, shots: 0, traits: ['decomposer'], shape: 'spore',
    fact: 'A tiny water fungus. Its spores swim with a tail. Chytrids live even in the mud of the deep sea.' },
  rootFungus: { kingdom: 'micro', tier: 3, form: 'dev', rel: 'group', name: 'Root fungus', era: [407, 0], link: 'D', body: 'neutral', tol: ['land'], o2: 0,
    att: 9, def: 9, dmg: [5, 9], hp: 30, speed: 4, growth: 6, cost: { protein: 3.9, sugar: 3.3 }, shots: 0, traits: ['decomposer', 'web'], shape: 'threads',
    variants: { env: 'waterSaving', combat: 'venom' },
    fact: 'Thin threads in the soil. They bring water and minerals to plant roots and get sugar back: a trade 400 million years old.' },
  nematothallus: { kingdom: 'micro', tier: 5, form: 'base', name: 'Nematothallus', era: [430, 380], link: 'D', body: 'neutral', tol: ['land'], o2: 0,
    att: 14, def: 16, dmg: [15, 25], hp: 160, speed: 2, growth: 1, cost: { protein: 20, sugar: 12 }, shots: 0, traits: ['slow'], shape: 'crust',
    fact: 'A leathery crust on wet ground, made of tiny tubes. Nobody is sure what kind of life it was.' },
  prototaxites: { kingdom: 'micro', tier: 5, form: 'dev', rel: 'group', name: 'Prototaxites', era: [420, 370], link: 'D', body: 'neutral', tol: ['land'], o2: 0,
    att: 16, def: 22, dmg: [16, 28], hp: 220, speed: 0, growth: 1, cost: { protein: 26, sugar: 15.6 }, shots: 0, traits: ['immobile', 'spawnBacteria', 'humusDouble'], shape: 'trunk',
    variants: { env: 'waterSaving', combat: 'acidSecretion' },
    fact: 'A trunk 8 m high when plants were knee-high. Maybe a giant fungus, maybe a kind of life that no longer exists.' },

  // ───────────── wild creatures of chapter 2 (neutrals only) ─────────────
  cephalaspis: { kingdom: 'wild', tier: 1, form: 'wild', name: 'Cephalaspis', era: [410, 395], link: 2, body: 'neutral', tol: ['water', 'stagnant'], o2: 0,
    att: 2, def: 5, dmg: [1, 2], hp: 6, speed: 4, growth: 12, cost: { protein: 1, sugar: 1 }, shots: 0, traits: ['armour'], shape: 'fish',
    fact: 'A fish without jaws, with a head shield like a horseshoe. It sucked food from the mud.' },
  bothriolepis: { kingdom: 'wild', tier: 2, form: 'wild', name: 'Bothriolepis', era: [387, 360], link: 2, body: 'neutral', tol: ['water', 'stagnant'], o2: 0,
    att: 4, def: 9, dmg: [2, 4], hp: 12, speed: 4, growth: 8, cost: { protein: 2, sugar: 2 }, shots: 0, traits: ['armour'], shape: 'placoderm',
    fact: 'A fish in a box of armour with two arms of bone. Its fossils are found on every continent.' },
  stethacanthus: { kingdom: 'wild', tier: 3, form: 'wild', name: 'Stethacanthus', era: [382, 320], link: 4, body: 'neutral', tol: ['water'], o2: 0,
    att: 9, def: 6, dmg: [4, 8], hp: 24, speed: 8, growth: 5, cost: { protein: 4, sugar: 3 }, shots: 0, traits: ['fast'], shape: 'shark',
    fact: 'An early shark with a fin shaped like an ironing board. Nobody knows what the fin was for.' },
  seaLily: { kingdom: 'wild', tier: 3, form: 'wild', name: 'Sea lily', era: [480, 0], link: 2, body: 'limestone', tol: ['water', 'depth'], o2: 0,
    att: 4, def: 12, dmg: [3, 6], hp: 40, speed: 0, growth: 4, cost: { protein: 4, sugar: 3 }, shots: 0, traits: ['immobile'], shape: 'lily',
    fact: 'Not a plant: an animal on a stalk, a relative of starfish. Gotland is full of its small stone rings.' },
  springtail: { kingdom: 'wild', tier: 1, form: 'wild', name: 'Springtail', era: [407, 0], link: 2, body: 'neutral', tol: ['land'], o2: 0,
    att: 2, def: 2, dmg: [1, 2], hp: 3, speed: 8, growth: 16, cost: { protein: 0.7, sugar: 0.7 }, shots: 0, traits: ['fast'], shape: 'springtail',
    fact: 'A tiny six-legged jumper, a close relative of the insects. Rhyniella from the Rhynie hot spring is the oldest one known.' },
  centipede: { kingdom: 'wild', tier: 2, form: 'wild', name: 'Centipede', era: [418, 0], link: 3, body: 'neutral', tol: ['land'], o2: 0,
    att: 6, def: 4, dmg: [2, 4], hp: 11, speed: 7, growth: 8, cost: { protein: 2, sugar: 2 }, shots: 0, traits: ['venom'], shape: 'centipede',
    fact: 'A fast hunter with venom claws behind its head. Millipedes eat dead plants; centipedes eat millipedes.' },
  greatDunkleosteus: { kingdom: 'wild', tier: 5, form: 'wild', boss: true, name: 'Great Dunkleosteus', era: [382, 358], link: 4, body: 'neutral', tol: ['water'], o2: 0,
    att: 24, def: 22, dmg: [32, 54], hp: 1100, speed: 7, growth: 0, cost: { protein: 70, sugar: 45 }, shots: 0, traits: ['armour', 'crush', 'lunge'], shape: 'placoderm',
    fact: 'The Master of the Era. Its bite was one of the strongest of any fish.' }
```

- Used again from chapter 1 as neutrals: the stromatoporoid (the reef), the sea cucumber (the neutral shooter of the sea), the bacteriophage, the jellyfish. Creatures of the other two kingdoms are neutrals too, by the `alt` rule.
- **Hunters:** in the water Stethacanthus (5) and a shoal of Climatius (20); on land centipedes (10) and trigonotarbids (6, not for the Arthropods, and they do not hunt the Microworld). A hunter moves only in its realm.
- **The Master of the Era: the Great Dunkleosteus**, in a Lair in the Shelf Sea. It dies with the sea in pulse 2, so the threat card says "beat it before the Dead Water". Reward: the bone mineral blueprint.
- **New shapes** for `art/units.js`: millipede, spider, tiktaalik, tetrapod, placoderm, ammonite, shark, lily, springtail, centipede, crust, threads, trunk, spore.
- **Size estimate, said in the atlas:** older books give Dunkleosteus 6–9 m; a study of 2023 says about 4 m.

## 7. The chemistry of life on land

### 7.1 Atoms and sources

The stored atoms stay **C, N, P**. Mg, Fe and Ca appear only as single free balls inside three blueprints.

| Source | Biome | Gives a day | Atlas fact |
|---|---|---|---|
| Limestone Reef | Great Reef | +15 C | a reef is built by animals, grain by grain |
| Upwelling | Shelf Sea | +8 N, +2 P | as in chapter 1 |
| River Silt | Tidal Coast | +3 P, +4 N (session 11g; was +2) | a river carries ground rock to the sea: food for algae |
| Plant Litter | First Forest | +15 C | dead leaves and stems: carbon that the plant took from the air |
| Soil Bacteria | First Forest | +6 N | these bacteria take nitrogen from the air |
| Swamp Mud | River and Swamp | +5 N, +1 P | the mud of a swamp is rich but has little oxygen |
| Weathered Rock | Dry Upland | +4 P | rain and roots break rock, and its phosphorus becomes free |

- Sources in a biome that died still give atoms (rock is rock), but nothing can live there.
- **Humus** is the Marine Snow of the land: after a battle on a land tile the remains lie there as Humus (the same rule and the same share). The atlas card "Humus": dead plants and animals become soil.

### 7.2 Water on land

- In the sea, in the swamp and on the coast water is free, as before ("H, O — from water ∞").
- **A land colony** (First Forest, Dry Upland) has **Water a day**: Forest 4, Upland 2, and +4 when a water tile is within 2 tiles of it. It is a number of the colony, not a stock: it is not stored and not traded.
- Each portion of Sugar the Plant Meadow makes needs 1 Water (photosynthesis really uses water). With too little Water the Meadow makes less, and its tile says so with the way out: "Plant Meadow: 2 of 8, short of Water. Build Roots."
- **Roots** (a land colony's building, levels 1–2): +4 / +8 Water a day. Its card: roots and the fungus threads around them pull water out of the ground.
- The lesson: on land the same reaction needs something the sea gave for free. The card "The water cycle" opens with the first land colony (sea → cloud → rain → river → sea).

### 7.3 Processes and buildings

| Building | Where | What it does | Opens with |
|---|---|---|---|
| Algae Garden, Protein Factory, Gene Vault, Exchange, Nests | as in chapter 1 | as in chapter 1 | known from chapter 1 |
| Leader Incubator | the capital | a second Leader | Colony Centre 1 in chapter 2 (decision 14) |
| **Plant Meadow** 1–2 | a land colony; the capital | photosynthesis on land: 4 / 8 Sugar a day × the light, 1 Water each; O₂ as the garden | the **cellulose** blueprint |
| **Archaeopteris Grove** (the Meadow's level 3) | a land colony; the capital | 12 Sugar a day; twice the O₂ for each Sugar; +5 C a day (litter); forest grows on the tiles around the colony | the **lignin link** blueprint |
| **Roots** 1–2 | a land colony | +4 / +8 Water a day | the **water** blueprint |
| Shell Wall | a settlement | as in chapter 1 | owning the Limestone Reef |

- **The capital on the coast** can have both the Algae Garden (in its tide pools) and the Plant Meadow (on its shore). After pulse 1 the Algae Garden makes half (the water is poor in oxygen and murky), and the Meadow carries on: the player feels the shift to the land in the Sugar income.
- A settlement in a water biome is as in chapter 1. A settlement on land may build the Plant Meadow, Roots, a Nest of levels 1–2 and the wall.
- **Forest that grows.** A colony with an Archaeopteris Grove turns one neighbouring Dry Upland or Tidal Coast tile into First Forest each week, up to a ring of 2 tiles. It is shown on the map; it does not change who can live in the colony. It is the child's own "greening of the land". (Small, and can be left out of the first build.)

### 7.4 Planet O₂ and CO₂

- O₂ starts at 15 %. Photosynthesis adds, breathing takes, as in chapter 1. A Grove adds twice as much for each Sugar.
- With the draft rates a player with one Meadow and the garden reaches 16 % (level 4) in week 2–3 and 17 % (level 5) in week 5 on Medium; the bot tunes it.
- The O₂ card gets a second bar, **CO₂**, that goes down as the planet's plants grow. It is only shown, it has no rule: "Plants take carbon dioxide out of the air. Less of it means a cooler climate." At 16 % the card adds the fire fact.

### 7.5 New molecule blueprints

Few, and never a long assembly: at most 8 places on a screen in chapter 2 (chapter 1 allowed 16). The big molecules come **with their large part already in place**; the child adds the part that carries the lesson.

**Building molecules**

| Molecule | The child places | Opens | Costs | The lesson |
|---|---|---|---|---|
| Water H₂O | 3 atoms | Roots | free | the molecule everything else needs |
| Cellulose (two links of the chain) | 2 ready glucose rings and the O that joins them: 3 pieces | Plant Meadow | 12 C | cellulose is a chain of glucose: the plant builds its walls from its own sugar |
| Lignin link (coniferyl alcohol C₁₀H₁₂O₃) | the carbon ring is in place; the tail of 3 C and the 3 O: 6 pieces, then H by one double tap | Archaeopteris Grove | 10 C | wood is stiff because of lignin; that is why a tree can be 20 m high |

**Artifact molecules**

| Molecule | The child places | What it does in nature | Bonus to the Leader | Costs | Where |
|---|---|---|---|---|---|
| Chlorophyll | the ring and the tail are in place; **the Mg atom goes into the centre**: 1 piece | catches light for photosynthesis | the army makes +3 Sugar a night in a biome with light | 10 C, 4 N (draft) | Great Reef, guarded |
| Haem (the red of blood) | the same ring; **the Fe atom goes into the centre**: 1 piece | carries oxygen in blood | the army has no penalty in ◌ water | 8 C, 4 N (draft) | the Swamp, guarded |
| Urea CH₄N₂O | 8 atoms | land animals pack their waste nitrogen as urea, to save water | the army's penalty in ☀ is halved | 1 C, 2 N | First Forest |
| Ozone O₃ | 3 atoms | high in the air it stops the Sun's ultraviolet light | +2 Defence in battles on land | free | Dry Upland, guarded |
| Bone mineral (calcium phosphate) | 2 ready phosphate blocks and 3 Ca: 5 pieces | makes bones and teeth hard | +2 Attack, +1 Defence | 2 P | the Master of the Era |

- **Chlorophyll and haem are twins**, and the game shows it: the same ring, another metal in the middle. Green with magnesium, it catches light; red with iron, it carries oxygen. The second of the two that the child meets shows the first beside it.
- A big molecule does not cost all its atoms (chlorophyll has 55 C): the ready part is a gift of the blueprint, and the cost is a small draft number; `data-check` checks the model against the formula as before (chlorophyll a C₅₅H₇₂MgN₄O₅, haem C₃₄H₃₂FeN₄O₄). The exact stock cost is set in session 11c so that it is fair and small.
- Known from chapter 1 and useful again: Chitin, Ammonia, Formic acid, Vitamin A, Hydrogen peroxide, Creatine, Adrenaline, ATP.
- On land H and O are still not paid for: Water is a colony number (7.2), not atoms in the stock.

## 8. The map

### 8.1 Size and layout

40 × 28 tiles. The sea is in the west, the land in the east, and the Tidal Coast runs between them from north to south. A river comes down from the mountains in the north-east, fills the Swamp in the east, runs west through the forest and meets the sea at the capital. So water armies have a road far into the land, and land armies meet the river as a wall with a few gates.

```
        0         1         2         3
        0123456789012345678901234567890123456789
     0  ########################################
     1  #DDDDDDDDDSSSSSSTTTFFFUUUUUUUUUUUUUUUUU#
     2  #DDDDDDDDDSSSSSSTTTFFFUUUUUUUUUUUUUU##U#
     3  #DDDDDDDDDSSSSSSSTTTFFUUU##UUUUVUUUU##U#
     4  #DDDDDDDDDSSSSSSSTTTFFUUUUUUUUUVUUUUUUU#
     5  #DDDDDDDDD##SSSSSTTTFFUUUUUUUUUVUUUUUUU#
     6  #DDDDDDDDDSSSSSSSTTTFFFFFFFUUUUVUUUUUUU#
     7  #DDDDDDDDSSSSSSSSTTTFFFFFFFUUUUVUUUUUUU#
     8  #DDDDDDDSSSSSSSSTTTFFFFFFFFUUUVVUUUUUUU#
     9  #DDDDDDSSSSSSSSSTTTFFFFF#FFUUUVUUUUUUUU#
    10  #DDDDDDSSSSSSSSTTTFFFFFF#FFFFF=FFFFUUUU#
    11  #DDDDDDSSSSSSSTTTFFFFFFFFFFFFFVFFFFUUUU#
    12  #DDDDDDSSSSSSSTTTFFFFFFFFFFFFFVFFFFUUUU#
    13  #DDDDDDSSSSSSTVVVVVFFFFFFFFFFFVFFFFUUUU#
    14  #DDDDDDSSSSSSTCTFFVVVV=FFFFFVVVFFFFUUUU#
    15  #SSSSSSSSSSSSTTTFFFFFVVVVVVVVVVVVVFUUUU#
    16  #SSSSSSSSSSSSTTTFFFFFFFFFVVVVVVVVVFUUUU#
    17  #SS##SSSSSSSSTTTFFFFFFFFVVVVVVVVVVVUUUU#
    18  #SSSSRRRRRRRRSTTTFFFFFFFFVVVVVVVVVFUUUU#
    19  #SSSSRRRRRRRRSTTTFFF##FFFVVVVVVVVVFUUUU#
    20  #DDDDRRRRRRRRRSTTTFFFFFFFFFFVVVFFFFUUUU#
    21  #DDDDRRRRRRRRSTTTFFFFFFFFFFFFFFFFFFUUUU#
    22  #DDDDRRRRRRRRSTTTFFFFFFFFFFFFFFFFFFFFFF#
    23  #DDDDRRRRRRRRRSTTTFFFFFFFFFFFFFFFFFFFFF#
    24  #DDDDRRRRRRRRRSTTTFFFFUUUUUUUUUUUUUUUUU#
    25  #DDDDRRRRRRRRRSTTTFFFFUUUUUUUUUUU##UUUU#
    26  #DDDDSSSSSSSSSSTTTFFFFUUUUUUUUUUUUUUUUU#
    27  ########################################

  S Shelf Sea   R Great Reef   D Deep Basin   T Tidal Coast   V River and Swamp
  F First Forest   U Dry Upland   = ford   # rocks   C the capital (a Tidal Coast tile, 14,14)
```

- Tile counts: Shelf 157, Reef 68, Deep 133, Coast 76, River and Swamp 77, Forest 243, Upland 216. The water realm (with the coast and the fords) is one connected area of 513 tiles; the land realm is one connected area of 537 tiles. Both were checked with a flood fill on this grid.
- **The river** is one tile wide: for water armies a road (0.75 a tile), for land armies a wall. A land army crosses at the two **fords** (22,14 and 30,10; built: 20,14 and 30,10), along the coast at the river mouth (13,13), or round the river's spring in the far north. Objects never stand on a river tile (they would close the road: a path enters an object only as its end).
- The land is wide and has few objects on purpose: it should feel empty and new. The Upland in the south is the far "expert" corner.

### 8.2 Objects (draft; `map-check` settles the places)

| Kind | Id | Tile | Biome | Note |
|---|---|---|---|---|
| Capital | — | 14,14 | Coast | at the river mouth |
| Source | srcLime | 8,20 | Reef | Limestone Reef |
| Source | srcUp | 9,10 | Shelf | Upwelling |
| Source | srcSilt | 15,12 | Coast | River Silt, no guard: the day 2 target |
| Source | srcLitter | 21,11 | Forest | Plant Litter |
| Source | srcSoil | 24,18 | Forest | Soil Bacteria |
| Source | srcMud | 29,17 | Swamp | Swamp Mud |
| Source | srcRock | 33,6 | Upland | Weathered Rock |
| Blueprint | bpCellulose | 15,17 | Coast | near, weak guard |
| Blueprint | bpUrea | 19,8 | Forest | |
| Blueprint | bpLignin | 25,12 | Forest | guarded |
| Blueprint | bpChloro | 11,23 | Reef | guarded; lost to nobody when the reef dies (a blueprint is not alive) |
| Blueprint | bpHaem | 31,18 | Swamp | guarded |
| Blueprint | bpOzone | 29,5 | Upland | guarded |
| Blueprint | water | — | — | from the mentor, when the first land colony is founded |
| Site | siteShelf, siteReef | 6,16 · 10,22 | Shelf, Reef | rich and doomed; the site's card warns, as in chapter 1 |
| Site | siteDeep1, siteDeep2 | 3,5 · 2,23 | Deep | |
| Site | siteCoastN, siteCoastS | 17,4 · 15,23 | Coast | |
| Site | siteSwamp1, siteSwamp2 | 27,16 · 32,19 | Swamp | reached by the river |
| Site | siteForest1, siteForest2 | 22,8 · 23,21 | Forest | |
| Site | siteUpland1, siteUpland2 | 27,3 · 36,14 | Upland | |
| Lair | lair | 4,15 | Shelf | the Great Dunkleosteus |
| Fossil Bed | bed | 36,8 | Upland | the Rhynie hot spring; hidden until the fossils point to it |
| Fossil | fos1 … fos5 | 11,16 · 18,10 · 26,13 · 25,7 · 7,3 | Shelf, Forest, Forest, Forest, Deep | Eurypterus, Cooksonia, Tiktaalik, Archaeopteris, goniatite |
| Tide Pool | tide1 | 16,8 | Coast | as in chapter 1 |
| Gene Spring | spring1 | 21,22 | Forest | |
| Carcass | carcass1–3 | 10,13 · 20,17 · 33,13 | Shelf, Forest, Forest | on land: "a stranded giant" |
| Dwelling | dwLitter | 20,6 | Forest | Springtail Litter: springtails each week |
| Dwelling | dwShoal | 12,3 | Shelf | Cephalaspis Shoal: jawless fish each week |
| Whirlpool | wp1, wp2 | 2,13 · 8,26 | Deep, Shelf | a pair |
| Humus, Marine Snow | hum1, hum2, snow1, snow2 | 18,16 · 27,11 · 11,11 · 5,9 | Forest, Forest, Shelf, Deep | |
| **Lookout tree** (new) | look1 | about 26,20 | Forest | see 9.3 |
| Hunter spawns | — | 2,2 · 12,26 (water); 37,24 · 38,1 (land) | | |

Every tile in the table was checked against the grid (the right biome, no two things on one tile).

### 8.3 Guards (draft, Medium; × the difficulty)

| Ring | Guard | Tile | Army | Guards |
|---|---|---|---|---|
| Near: weaker than the start army | gUp | 10,10 | 8 Cephalaspis | Upwelling |
| | gCell | 15,18 | 10 springtails | cellulose |
| | gLitter | 21,12 | 12 springtails | Plant Litter |
| | gCoastN | 17,5 | 6 centipedes | Coast site north |
| | gLime | 9,20 | 5 jellyfish, 3 sea cucumbers | Limestone Reef |
| Middle: hard for the start army, easy after two weeks of Nests | gFord1 (built: 21,13, guards no object) | 23,14 | 8 centipedes (alt: 10 Bothriolepis for a water army: see the note) | the west ford and the river road |
| | gUrea | 19,9 | 6 centipedes | urea |
| | gSoil | 24,19 | 6 trigonotarbids (alt: 12 centipedes) | Soil Bacteria |
| | gForest1 | 22,7 | 14 springtails, 4 centipedes | Forest site 1 |
| | gSwamp1 | 26,16 | 8 Bothriolepis | Swamp site 1 |
| | gReef | 10,23 | 3 stromatoporoids | Reef site |
| | gChloro | 11,24 | 3 sea lilies, 4 sea cucumbers | chlorophyll |
| | gShelf | 6,17 | 10 Climatius (alt: 10 Cephalaspis) | Shelf site |
| | gLignin | 25,13 | 8 trigonotarbids (alt: 14 centipedes) | lignin link |
| | gMud | 28,17 | 12 Bothriolepis | Swamp Mud |
| | gShoal, gLitterDw | 12,4 · 20,7 | 10 Cephalaspis · 10 springtails | the dwellings |
| Far: strong | gDeep1 | 3,6 | 6 Stethacanthus | Deep site 1 |
| | gDeep2 | 2,24 | 5 Coccosteus (alt: 5 Eurypterus) | Deep site 2 |
| | gCoastS | 15,24 | 10 trigonotarbids (alt: 16 centipedes) | Coast site south |
| | gForest2 | 23,22 | 12 Eoarthropleura (alt: 14 centipedes) | Forest site 2 |
| | gHaem | 31,19 | 6 Tiktaalik (alt: 14 Bothriolepis) | haem |
| | gSwamp2 | 33,19 | 4 Eurypterus (alt: 5 Coccosteus) | Swamp site 2 |
| | gFord2 (built: guards no object) | 29,10 | 8 Gondwanascorpio (alt: 16 centipedes) | the east ford |
| | gRock | 33,7 | 10 Gondwanascorpio (alt: 20 centipedes) | Weathered Rock |
| | gOzone | 29,6 | 1 Prototaxites (alt: 12 trigonotarbids) | ozone |
| | gUpland1 | 27,4 | 16 centipedes | Upland site 1 |
| | gUpland2 | 36,15 | 2 Prototaxites (alt: 14 Gondwanascorpio) | Upland site 2 |
| | gBed | 36,9 | 20 trigonotarbids, 20 springtails (alt: 30 centipedes) | the Fossil Bed |
| Boss | boss | 4,14 | 1 Great Dunkleosteus | the Lair |

- **A guard and the realms.** A battle starts from a free tile next to the guard that the army can stand on. A guard on a land tile next to the river (gFord1) can be fought by a land army from the bank or by a water army from the river; the neutral army is the same. `map-check` checks that every guard has a free tile of the realm that needs the guarded thing.
- **Battles between realms.** The battle field is not a realm: a water army that attacks a land guard from the river fights it "in the shallows". Nobody gets a realm penalty in battle. The soft conditions of the tile the attacker stands on apply as before.

## 9. New mechanics, in the spirit of HMM3

### 9.1 Two realms (HMM3: land and sea, the boat, the shipyard)

- The hard realm rule of 5.1. The **Tidal Coast** and the **fords** are the "harbours": armies of both realms meet there, and stacks change hands there.
- **Path.** A tap on a tile the army cannot enter draws the path to the nearest meeting tile and says why ("Fish cannot walk. The path stops at the coast."). A mixed army can move only over meeting tiles; the Leader card marks it: "mixed army: moves only along the coast".
- **Leaders.** A Leader has no realm of its own: it goes where its whole army can go. The second Leader is offered early (decision 14). The Leader card shows the army's realm as one icon.
- **Amphibious stacks** are the "boat": an army of Ichthyostega or soil bacteria crosses everything.
- **Settling** is not changed: the creatures left on a site must be able to live there.
- **Hunters** move in their own realm and attack only what is in it; a settlement on the coast can be attacked by both kinds.
- **A retreating or beaten Leader** returns to the capital, which both realms can enter: no dead ends.

### 9.2 Terrain (HMM3: move costs, roads, native terrain)

| Tile | Cost for those who live there | Note |
|---|---|---|
| Shelf Sea, Tidal Coast, ford | 1 | |
| River | 0.75 | the road of the water realm; it flows both ways (no current rule) |
| Swamp, Great Reef, Deep Basin | 1.5 | |
| First Forest | 1.5 | slow; trunks on the battle field |
| Dry Upland | 1.25 | open ground |
| a soft condition the stack does not tolerate | × 1.5 | as in chapter 1 |

The river tiles are part of the River and Swamp biome: a narrow strip of it has the lower cost (`move` per tile kind, or two letters in the grid, decided in 11a).

### 9.3 Small objects

- **Lookout tree** (HMM3's Redwood Observatory): a tall Archaeopteris. A land Leader that visits it sees 8 tiles around. One on the map.
- **Ford gates:** the two fords are guarded: beating the guard opens the way for land armies and the river for water armies at once.
- **The upgraded dwelling.** HMM3 upgrades a dwelling to get a better creature. Here evolving the Nest gives the form with lungs or legs: the Evolution panel of chapter 2 shows the realm change as its first line, with a picture ("Tiktaalik 💧 → Ichthyostega 💧🐾: it can live on land").
- **Later, not in the first build:** a second town on land (decision 13); a fallen trunk as a bridge that a Leader can make for Sugar.

## 10. The catastrophe: Dead Water

### 10.1 Two pulses

| | Explorer | Scientist | Expert |
|---|---|---|---|
| Pulse 1, "The reef dies" (Kellwasser) | day 35 | day 28 | day 28 |
| Pulse 2, "Dead Water" (Hangenberg), the end | day 63 | day 49 | day 49 |

- **Pulse 1.** The Great Reef dies: its settlements are lost, its Algae Gardens stop. The Shelf Sea gets ◌: garrison stacks there without ◌ die, armies without ◌ get the usual penalty there, the capital's Algae Garden makes half. Nothing on land changes. The game goes on.
- **Pulse 2.** The Shelf Sea dies, the Tidal Coast keeps only air-breathers (🐾), the First Forest gets ❄. Then the result.
- **The HUD** shows the next pulse: "🌊 The reef dies in: 9 days", then "🌊 Dead Water in: 21 days". The survival counter always counts for the end; before pulse 1 its list has a second part, "At the first pulse you lose: the Reef settlement; 12 Climatius in the Shelf settlement".
- **The threat map** has two steps, "after pulse 1" and "at the end", with a switch; the default is the next pulse.
- **Warnings:** 7 days and 1 day before each pulse. From day 3 the mentor says the main thing: "The sea will lose its air. Your home on the coast will live only if air-breathers guard it."
- **"Await the catastrophe"** skips to the next pulse.

### 10.2 On the map

- Pulse 1 (about 3 s): the reef turns from gold to grey-white; a green cloud (the algae bloom) spreads over the Shelf Sea from the river mouth and turns dark. The banner: "The reef dies. The sea is short of oxygen."
- Pulse 2 (about 4.5 s, as chapter 1's show): the dark water covers the Shelf Sea and the tide pools; frost comes over the forest from the south; then each settlement shows its fate. The banner: "Dead Water! The sea has no oxygen left." then "Life survived in N biomes, M of them on land."
- The result window adds the picture chain: forest → soil → river → algae → bacteria → no oxygen, with the line "Many scientists think this is how it happened. The same thing happens in the Baltic Sea today, on a small scale."

### 10.3 Data (the style of `data/chapters.js`)

```js
  2: {
    name: 'Onto Land', era: [443, 359], eraName: 'Silurian – Devonian', map: 'ch2',
    cat: {
      name: 'Dead Water', icon: '🌊', deadPassable: true,
      pulses: [
        { name: 'The reef dies', days: { easy: 35, medium: 28, hard: 28 },
          changes: { reef: null, shelf: ['water', 'stagnant'] } },
        { name: 'Dead Water', days: { easy: 63, medium: 49, hard: 49 },
          changes: { shelf: null, coast: ['land'], forest: ['land', 'cold'] } }
      ],
      // biomes not named in a pulse keep their conditions
      why: 'The Late Devonian extinction: the warm seas lose their oxygen, and the climate cools.',
      fact: 'In the Late Devonian about three quarters of all species died out, most of them in warm shallow seas.'
    },
    K: { easy: 2, medium: 3, hard: 3 }, needLand: 1,
    o2Start: 15,
    boss: 'greatDunkleosteus',
    hunters: [{ u: 'stethacanthus', n: 5 }, { u: 'centipede', n: 10 }, { u: 'climatius', n: 20 }, { u: 'trigonotarbid', n: 6, notFor: ['micro'] }],
    kingdoms: ['arthropods', 'sea', 'micro'],
    start: { stock: { C: 80, N: 25, P: 6, sugar: 30, protein: 30, dna: 2 }, buildings: { centre: 1, garden: 1, protein: 1, nest1: 1, nest2: 1 }, leaderLevel: 2 }
  }
```

Chapter 1 keeps `cat.days` and `cat.changes` (one pulse); the code reads a chapter without `pulses` as one pulse.

## 11. Difficulty

| | Explorer | Scientist | Expert |
|---|---|---|---|
| Days before pulse 1 / the end | 35 / 63 | 24 / 42 (11g2; was 28 / 49) | 24 / 42 (11g2; was 28 / 49) |
| Biomes with life needed (K), one of them on land | 2 | 3 | 3 |
| Neutrals' strength | × 0.7 | × 1 | × 1.2 |
| Starting atoms and molecules | × 1.5 | × 1 | × 0.7 |
| Hunters | 1 (water) | 2 (one of each realm) | 3 (built in 11j: `CHAPTERS[2].hunterCount`) |
| Undo the last move | yes | yes | no |

- **The intended ways to win.** Explorer: the capital with air-breathers, and one more biome (the Swamp or the Forest). Scientist: the capital, the Swamp, and the Forest with a cold-tolerant land creature or the Deep Basin. Expert: the same against stronger guards with fewer atoms.
- **Targets for the bot**, the same as chapter 1: the careful player wins Explorer always, Scientist on 65–90 % of the seeds, Expert on 20–50 %; the player who never evolves loses.
- The start (11j): 80 C, 25 N, 6 P, 35 Sugar (was 30), 30 Protein, 2 DNA on Scientist, × the row above. The Microworld's bacteria cost 0.8 🍬 0.8 💪 in this chapter (the soil bacterium 1.05; `CHAPTERS[2].unitCosts`), against 0.6 in chapter 1.
- Chapter 2 was longer than chapter 1 (49 days against 42) because the map is bigger and there are two armies. If the bot shows spare weeks, the days go down, not the map. (11g2: the bot showed them; Medium and Hard are 42 days now, as chapter 1.)

## 12. What the chapter teaches

### 12.1 Lgr22

| Curriculum (Lgr22) | Where in chapter 2 |
|---|---|
| **Bio 4–6:** what life is and how the theory of evolution explains its development | fins become legs over millions of years; Tiktaalik as a form "in between"; the same arm bones in a fish and in us |
| **Bio 4–6:** adaptations of organisms to their environment | water or air; ◌, ☀, ❄; why an amphibian must stay near water |
| **Bio 4–6:** food chains and the cycle of matter | plants → millipedes → centipedes and trigonotarbids on land; Humus; decomposers and fungi |
| **Bio 4–6:** photosynthesis and cellular respiration | the Plant Meadow needs light, CO₂ and water; gills and lungs do the same job in water and in air |
| **Bio 4–6:** how organisms are grouped; names of species | fish groups (jawless, armoured, ray-finned, lobe-finned), arthropod groups, fungi and lichens |
| **Bio 4–6:** people's dependence on and effect on nature | the Baltic Sea: nutrients, algae blooms, sea floor without oxygen (*övergödning*) |
| **Kemi 4–6:** simple particle models | water, ozone, urea by hand; chlorophyll and haem as twins |
| **Kemi 4–6:** the properties of water and its cycle | Water as a number of a land colony; the card "The water cycle" |
| **Kemi 4–6:** the properties of air and what it is made of | O₂ and CO₂ bars; ozone; nitrogen from the air through soil bacteria |
| **Kemi 4–6:** photosynthesis and combustion | the first wildfires need oxygen; wood as stored sunlight (a bridge to coal in chapter 3) |
| **Kemi 4–6:** what food is made of | cellulose is made of sugar, yet we cannot digest it (fibre) |
| **Kemi 7–9:** the carbon atom and its cycle | CO₂ from the air into wood, litter, soil |
| **Bio 7–9:** the mechanisms of evolution; ecosystems | a new use for an old organ (lungs first, land later); partnership (lichen, root fungus) |
| **Geografi 4–6** (a bonus): the land forms of Sweden | Gotland's reefs and *raukar* |

Check against the current Skolverket text before translating, as [learning.md](learning.md) says.

### 12.2 New atlas cards (hand-written; creature, molecule, biome and source cards are made from the data)

| Card | Opens when | One-line fact |
|---|---|---|
| Two worlds: water and air | the first realm refusal or the first land creature | Water holds a body up and brings oxygen to the gills; in air a body is heavy and dries, but air has far more oxygen. |
| Why is land hard? | the first land colony | No water to breathe, a heavy body, a drying skin, drying eggs: four problems, solved one by one. |
| Lungs came first | the first Tiktaalik | Fish had lungs before any of them walked: in warm still water they came up to gulp air. |
| Fins, wrists, toes | the first Ichthyostega | Your arm has one bone, then two, then many small ones. A lobe-finned fish has the same. |
| Who walked first? | the fossil fos3 | Footprints in Poland may be older than Tiktaalik. Scientists still argue about them. |
| Ichthyostega and Sweden | the Ichthyostega card read, or the Fossil Bed | It was found in Greenland in 1931 by a Swedish-Danish expedition; Swedish scientists studied it for 50 years. |
| Gotland was a reef | the first step onto the Great Reef | Gotland's stone is a reef from a warm sea near the equator, 430 million years old. The *raukar* are what is left of it. |
| The first plants | the Plant Meadow built | Cooksonia was as high as a finger: no leaves, no roots, only green stems with spore cups. |
| The first forest | the Archaeopteris Grove | Archaeopteris was the first tree with real wood and deep roots, higher than a five-storey house. |
| Roots make soil | Roots built | Roots break rock, and dead plants mix in. Before plants the land had no soil, only sand and stone. |
| Partners (symbiosis) | the first lichen or root fungus | A lichen is a fungus and an alga living as one. Most plants still trade sugar for water with fungi. |
| The giant nobody understands | the first Prototaxites | A trunk 8 m high among knee-high plants: maybe a fungus, maybe a lost kind of life. |
| Breathing holes | the first millipede or trigonotarbid | Insects and millipedes have no lungs: air goes through tiny holes in their sides into tubes. |
| The first insects | the first springtail | The oldest six-legged animal known is a springtail 407 million years old. Wings came later. |
| The Age of Fishes | the first battle with an armoured fish | In the Devonian, fish in bone armour ruled the sea. Not one of them is alive today. |
| Jaws | the first Climatius or Dunkleosteus | Jaws let a fish bite and hold. The jaw bones were once the supports of the gills. |
| Ammonoids | the first goniatite | Squid relatives in coiled shells: they appear now and stay for 340 million years. |
| The water cycle | the first land colony (with "Why is land hard?", one a day) | Sea, cloud, rain, river, sea: the same water goes round and round. |
| Humus | the first Humus gathered | Dead leaves and animals become dark, rich soil. Bacteria, fungi and millipedes do the work. |
| Nitrogen from the air | the Soil Bacteria source or a soil bacterium | Air is mostly nitrogen, but only some bacteria can take it. All other life gets its nitrogen from them. |
| Fire needs oxygen | planet O₂ reaches 16 % | The oldest charcoal is 420 million years old: from then on the air had enough oxygen for fire. |
| The ozone shield | the ozone molecule | Three oxygen atoms high in the air stop much of the Sun's harmful light. |
| Green and red twins | the second of chlorophyll and haem | The same ring with magnesium is green and catches light; with iron it is red and carries oxygen. |
| Wood | the lignin link | Lignin makes plant walls stiff. Without it nothing could grow higher than your knee. |
| Carbon dioxide and climate | the CO₂ bar first drops, or pulse 2 | Carbon dioxide keeps the Earth warm like a blanket. The forests took much of it, and it got colder. |
| Algae bloom and dead water | pulse 1 | Too much food in the water makes algae bloom. When they die, bacteria eat them and use up the oxygen. |
| The Baltic Sea today | the result | Parts of the Baltic sea floor have no oxygen for the same reason. Less fertiliser in the rivers helps. |
| The Late Devonian extinction | pulse 2 | Not one disaster but several over millions of years. About three quarters of all species were lost. |
| The Rhynie hot spring | the Fossil Bed | A hot spring in Scotland turned a whole tiny world to stone, cell by cell, 407 million years ago. |
| Fossils: Eurypterus, Cooksonia, Tiktaalik, Archaeopteris, goniatite | each fossil | one card each, as in chapter 1 |

At home, with an adult: a plant leaf in a sealed bag in the sun (water drops: plants breathe out water); celery in coloured water (vessels); cress on wet cotton with and without light; a jar of pond water with a pinch of plant food on the window (it turns green: an algae bloom in a jar).

### 12.3 Tutorial, mentors, quests

- **The goal line of chapter 2** does not repeat chapter 1. Its steps: build the Gene Vault → take the River Silt → get your first air-breathers (by kingdom: take the millipedes out of the garrison; hire Tiktaalik and evolve the Nest; evolve the soil bacterium) → put 8 of them into the capital's garrison ("Will survive: 1 · on land: 1") → hatch the second Leader → take the cellulose blueprint and build the Plant Meadow → found the first land colony, assemble water, build Roots → before pulse 1: "your Shelf Sea settlers need ◌" → count the biomes still to settle.
- **New stage hints** (one each): the first realm refusal, the first mixed army, the first ford, the first land colony's Water, pulse 1 a week ahead, pulse 1, the first amphibious stack.
- **Mentors:** Dr. Ada Ammon talks about Tiktaalik and the fossils, Professor Otto Oxy about oxygen and ozone, Dr. Mira Micro about soil and lichens, Dr. Leo Lava about CO₂ and the climate.
- **Quest kinds added:** "Cross the ford", "Found a colony on land", "Put air-breathers into the capital". **Quiz:** about 20 new questions from the cards above.

## 13. What the bot must learn

1. **Realms in the path.** Its path search refuses tiles by the army's realm, and plans a swap of stacks at a meeting tile.
2. **Two armies.** It hatches the second Leader early and keeps one army for each realm (an amphibious army for the Sea Dwellers).
3. **The capital counts.** It keeps `SETTLE_MIN` air-breathers in the capital's garrison before anything else.
4. **The land rule.** It plans K with at least one land biome and reads the reach table of 5.2 from the data.
5. **Pulse 1.** It does not settle the Reef; it settles the Shelf Sea only with ◌ creatures or not at all; it does not count on the Algae Garden after pulse 1.
6. **Water.** It builds Roots when a Meadow is short of Water.
7. **Fords and the river.** It fights a ford guard when a target lies behind it, and uses the river for water armies.
8. **Two-condition biomes.** For the Forest and the Upland it opens the right variant on a land form (as for the smokers in chapter 1).
9. **The boss before pulse 2.** The good profile fights the Great Dunkleosteus only when the estimate wins, and before the end.
10. **Profiles** as in chapter 1 (good, decent, lazy, passive) plus one: **wet**, a player who never leaves the water. It must lose on every difficulty (the land rule), and the game must have told it why.

`docs/balance.md` gets a chapter 2 part with the same tables.

## 14. Build plan (sessions)

Each session is the size of a past one, ends playable, runs the checks of [tech.md](tech.md) and ends with a push. The code first learns to hold more than one chapter; chapter 1 must stay as it is after every session (its checks and its bot table do not change).

| Session | What | Checks at its end |
|---|---|---|
| **11a. Data and the frame** | chapters by number in the state and the save (a save of chapter 1 still loads); lines per chapter (`KINGDOMS[k].lines`); the units, biomes, conditions, sources and the map of chapter 2; `water` in every chapter 1 unit's `tol`; the Earth screen opens chapter 2; `Shift+2`; the start of 4 (legacy, known molecules); the schematic colours and patterns of the new biomes | `data-check` (eras 443–359, the reach table of 5.2, every unit has a realm), `map-check` on both maps (both realms connected, no object on the river, each guard reachable by the realm that needs it), chapter 1's bot table unchanged |
| **11b. Two realms on the map** | the hard rule in the path and in settling; refusals with the way out; meeting tiles and swapping stacks; the river's cost; fords; hunters by realm; the realm on the cards; the Leader Incubator at Centre 1; the Lookout tree | `evolution-check` (realm cases: refusal, mixed army, amphibious, settle), `newbie-check` (no refusal without a way out on days 1–7 of chapter 2, for each kingdom), `ui-check` |
| **11c. Chemistry on land** | Water of a land colony; the Plant Meadow, the Grove, Roots; Humus; the new blueprints with their ready parts; O₂ from 15 %, the CO₂ bar; the capital's Algae Garden and Meadow | `economy-check` for chapter 2 (first air-breathers by day 7, first land colony by day 14 on Medium), `blueprint-check` (at most 8 places, every new blueprint in both modes), `data-check` formulas |
| **11d. Creatures and battle** | the new traits (`crush`, `web`, `fixNitrogen`, `humusDouble`); land battle fields (trunks, rocks, pools); the wild ones; the Great Dunkleosteus; the new silhouettes; battles between realms | `battle-check` (each new trait, 2000 random battles of chapter 2 that all end, auto = quick) |
| **11e. The catastrophe in two pulses** | `cat.pulses`; pulse 1 in play; the threat map's two steps; the counter with "on land"; the show on the map; the result with the land rule and the picture chain; the Fossil Bed and ★★★ as chapter 1 has them | a new `chapter-check` (each pulse changes what the data says; the land rule; a dead biome is passable; the capital's fate), `overlap-shots` of the new windows |
| **11f. Learning and the three languages** | the atlas cards of 12.2; the goal line and hints of 12.3; quests and quiz; the mentors' lines; Russian and Swedish for every new text | `i18n-check`, `quests-check` on chapter 2, `newbie-check` (the goal line leads to the first land colony on Easy), the texts read at 873 × 393 in three languages |
| **11g. The bot and the balance** | the bot of 13; `docs/balance.md` for chapter 2; guards, days and prices tuned to the targets of 11; `mistakes-check` for chapter 2 (a mixed army left stuck, no air-breathers at home, a colony on the Reef, a Meadow without Water, the land colony too late) | the bot table inside its ranges for the three kingdoms; every mistake still winnable on Easy or explained |
| **11h. Playtest and the gallery** | a playtest with real taps on a phone size, the three kingdoms; the UI sweep; READMEs in three languages; the showcase GIF with chapter 2 slides; `sw-build`, versions | `overlap-shots` with 0 problems, `sound-check`, the run order of [tech.md](tech.md) |

- **11a as built** (where it differs from this draft). (1) The River is a biome of its own (`river`, letter `~`, cost 0.75, part of "River and Swamp" for the goal) and the ford too (`ford`, no condition); both are `noSite`: no object and no settlement stands on them. A map has its own `legend` of letters (chapter 2's biomes have none of their own). (2) The west ford stands at 20,14, not 22,14 (22,14 is forest): a ford tile is crossed by the river's line, and the river runs through 20,14; gFord1 stands at 21,13 by it, gFord2 at 29,10; the ford guards guard the crossing, no object. (3) A guard whose army is the player's own kingdom's line uses its `alt` army, as in chapter 1. (4) Not on the map yet: the Fossil Bed and gBed (11e), the Lookout tree (11b), Humus (11c); the blueprints of the land molecules (cellulose, urea, lignin, chlorophyll, haemoglobin, ozone) stay off the map until their molecules exist (11c) — their guards stand. (5) Realms are soft in 11a: a tile of the other realm costs ×1.5 like any condition the army does not tolerate; the battle ignores realms. (6) The intro has no line yet about what survived chapter 1. (7) The legacy (`LEGACY_STARS`): the best stars of chapter 1 of any kingdom (★ Leader level 3, ★★ +50 % starting atoms, ★★★ ATP in the store); the known molecules (glucose, glycine, the DNA link) are assembled, and the artifacts assembled in chapter 1 (the progress keeps them from now on) are added to the Blueprint Book. (8) The tutorial and the mentor's stage hints are chapter 1 only for now (11f). (9) The Jaekelopterus (level 5 of the arthropods in both chapters) now needs O₂ 17 % (the chapter's `o2Need`) and its environment variant is Thrifty Breathing.
- **11b as built** (where it differs from this draft). (1) The realm rule is hard in the path (`sim/realms.js`, `walkable`): a tile one stack cannot breathe on is not entered; 11a's soft × 1.5 for a realm is gone (the soft ◌ ☀ ❄ ⬇ stay × 1.5, so a fish without ◌ pays 1.125 on the river; 0.75 is for those who tolerate it). (2) A refused tap is never a dead end (`realmBlock`): the path with the realms off shows where the army meets the border; the drawn path ends on the tile before it (a second tap walks there), a red dashed step and a red ring with a cross mark the first tile it cannot breathe on, and a toast says one line why ("Phacops cannot walk on land: the path stops at the Tidal Coast.") with one button, picked in this order: a mixed army in a colony leaves the other realm's stacks in the garrison ("Leave the land creatures in the garrison"); a mixed army beside another Leader gives them to it; a one-realm army in a colony takes the garrison's creatures of the needed realm instead ("Take the land creatures instead"); another Leader whose army can go there is sent ("Send Kai"); a land army and the river or a tile beyond it goes round by the ford; a mixed army away from home is led to the nearest colony ("Leave them in the capital"); the Incubator when the capital's garrison holds the right creatures ("A second Leader for the land"); else the Nest to hire them in, the Evolution that gives them (its Nest built first: the Sea Dwellers' "Build the Tiktaalik Nest"), or the way home. The object and neutral cards say the same line with the same button. (3) Stacks never strand a Leader: a hired creature joins the visiting Leader only when it can breathe on its tile and keeps the army of one realm (else the garrison); a weak group offers to join only an army of its realm; a settlement hires only creatures that can breathe in its realm (the way: the capital); a stack goes to a Leader beside only when it can breathe on that Leader's tile. (4) Two Leaders side by side swap stacks on the Leader card (a second row; `moveBetween`); in a colony the garrison and visitor rows as before. (5) The realm is shown only in chapter 2: a small icon on every stack slot, "💧 water" / "🐾 land" / "💧🐾 water and land" first on a Nest's creature line, the army's realm beside "Army" on the Leader card and a warning for a mixed army ("moves only where water and land meet: the coast and the fords"). (6) Hunters move and target only in their realm and start on a spawn of it (the Sea Dwellers' third hunter, a trigonotarbid, now starts on land). (7) The Leader Incubator opens at Colony Centre 1 (`CHAPTERS[2].opens`); chapter 2's goal line (`TUTORIAL_CH2`) asks first for it and then for the second Leader ("one for the sea, one for the land"); the rest of the line is 11f. (8) The Lookout tree `look1` at 26,20 (First Forest): a Leader on it sees `LOOKOUT_SIGHT` = 8 tiles round, every visit. (9) A way to an atom source in a refusal names only a source some Leader's army can breathe at. A tile of the other realm seen beyond the fog (no seen way to it) is refused at once with "… cannot breathe on land: they stay in the water." and the same way out, not "Swim that way". (10) Not in 11b: the bot's realm planning (11g), the stage hints of the first refusal and the first mixed army (11f), the ford gates' "both at once" wording (the ford guards' zones already close the fords until beaten).
- **11c as built** (where it differs from this draft). (1) Water (decision 9, light): `colonyWater(col)` in sim/colony.js = the biome's `water` (First Forest 4, Dry Upland 2) + `WATER_NEAR` 4 when a water tile or a ford is within `WATER_NEAR_R` 2 + Roots (`ROOTS_WATER` 4 / 8); only a colony whose tile has the 🐾 land condition has it (the capital on the Tidal Coast has none: its water is free). A process with `water: 1` (the Meadow) makes at most that much; the town tile says "low 💧", the Meadow's card "Plant Meadow 2 makes 4 of 6: short of Water." with the way out (the Water blueprint, then "Build Roots." / "Raise the Roots."), and a line "Water 8 a day: First Forest 4, Roots +4." The HUD of a land colony's window has a 💧 chip. (2) The Plant Meadow is one building `meadow` with process `landPhotosynthesis` (4 / 8 / 12 Sugar a day × the light, 6 C each, 1 Water each); the **Archaeopteris Grove is its level 3** (`levelNames`, `levelText`, `levelOpens: { 3: lignin }`): twice the O₂ for each Sugar (`o2Mult`) and +5 C a day from its litter (`litterC`, in `dailyIncome`). The Algae Garden has `realm: 'water'`, the Meadow `realm: 'land'`: the wrong one is refused with the way to the other ("Algae need water: the First Forest is dry land. Build the Plant Meadow here."). The Meadow eats C like the garden: in the capital it is worth building only after Colony Centre 2. In a settlement the Meadow and Roots rise without a Colony Centre (`freeLevels`). Forest that grows is not built. (3) The water blueprint is the mentor's gift with the first land colony (`where: 'mentor'`, the pop-up "A gift from your mentor: the Water blueprint"); cellulose opens the Meadow; the six land blueprints lie on the map (cellulose, urea, lignin, chlorophyll, haem, ozone; bone mineral is the Master's, its reward still not granted, like the ATP of chapter 1). (4) The blueprints and their ready parts (the 10a rule): at most `ASM_MAX_SLOTS_CH2` = 8 places, H not counted (they take one double tap). Cellulose: two ready glucose rings and the O that joins them; lignin: the carbon ring is ready (`ready: true` on a block, a new 'part' level of `asmReadyLevel`), and the 10a skeleton rule also places the tail's 4 C, so the child places the 3 O and the H; chlorophyll and haem: the ring (and tail) ready, the Mg / Fe ball goes into the centre (a big place, two bonds to the ring's N); urea 4 places; ozone 3 O with charges (O⁺ in the middle, O⁻ at one end: a place's bonds = its links − its charge); bone mineral: two ready phosphates and the 3 Ca. Mg, Fe, Ca are atoms with `stored: false` (never in the stock). The cost of a molecule with a ready part is a small draft number below its formula (`data-check` allows it). The Blueprint Book shows only the chapter's molecules and those known (`bookMolecules`). (5) The bonuses: chlorophyll +3 Sugar a night when the Leader stands where there is light (`sugarNight`); **haem and urea forgive a condition** (`tolerate: 'stagnant'` / `'drought'`: no penalty on the map nor in battle), not "halved"; ozone +2 Defence in battles on a land tile (`landDef`). (6) Humus: two on the map (`hum1` in the First Forest, `hum2`), and the remains of a battle on a land tile become Humus (the Marine Snow rule); a visit gathers its C and N ("Humus gathered: …"). (7) Air: O₂ starts at 15 % (11a); `G.co2` starts at the chapter's `co2Start` 10 (times today's level) and each Sugar of photosynthesis takes `CO2_PER_SUGAR` 0.01 off it (never below `CO2_MIN` 2). The air card of chapter 2 shows the CO₂ bar with today's mark, the Devonian fact (15–25 % O₂) and, from `FIRE_O2` 16 %, the fire fact. Chapter 1's card is unchanged. (8) `economy-check --ch2` (Medium, each kingdom, the real Nests, evolutions and settling; the Silt captured on day 2 and the Upwelling on day 3): first air-breathers on day 1 (arthropods), 7 (sea), 2 (micro); the first land colony on day 4, 13, 5 (First Forest). Not in 11c: the water-cycle atlas card and the haem-beside-chlorophyll view (11f), the Algae Garden's half after pulse 1 (11e), the bot of chapter 2 (11g), a land settlement raised to a town (decision 13).
- **11d as built** (where it differs from this draft). (1) The new traits live in data and in two small hooks each. `crush` (Dunkleosteus, the Great Dunkleosteus): a strike counts the target's Defence as `CRUSH_DEF` = 3 lower (`attDefFactor(a, t, ign)`), shown in the forecast as its own multiplier "a crushing bite goes through 3 Defence × 1.14" and floated as "crushing bite!" on the field; it does nothing when the attacker's Attack already beats the Defence by far. `web` (the root fungus): an enemy stack next to a living root fungus has `WEB_SLOW` = 1 less Speed (never below 1; `webbed`, `speedOf`), the field draws the threads to it and its card says "Caught in fungus threads". `fixNitrogen` (soil bacteria): a colony whose garrison holds at least `FIX_N_MIN` = 20 of them gets `FIX_N_DAILY` = 2 N a day ("Soil bacteria" in the day's income, a line in the stock card). `humusDouble` (Prototaxites): a gathered pile on a land tile within `HUMUS_DOUBLE_RANGE` = 4 of a land colony with a Prototaxites in its garrison gives `HUMUS_DOUBLE_MULT` = × 2; in 11d it works on the Marine Snow piles of the land (`collectSnow`); **for 11c**: Humus is not built yet, so whatever gathers Humus calls `humusMult(x, y)` from `sim/traits.js` the same way. `spawnBacteria` of the Prototaxites calls soil bacteria (`UNITS.prototaxites.spawn`), not chapter 1's bacteria. The hooks are in `sim/traits.js` (new), guarded with `typeof … === 'function'` where 11c's files call them. A creature card (the Nest, the atlas, the battle) shows the trait lines of chapter 2's creatures only (`Txt.traits`, `TRAIT_TEXT` in data/units.js); chapter 1's cards are as before. (2) Land fields: `BATTLE_OBSTACLES` has the nine biomes of chapter 2 — the First Forest 3–5 trunks, the Uplands 2–4 rocks with lichen, the Tidal Coast 1–3 pools, the Swamp 2–4 reeds and pools, the River and the Ford 1–2 rocks, the Great Reef 4–6 like the reef, the Deep Basin 1–3, the Shelf Sea 0–2. (3) **The boss stands at 3,16 (Shelf Sea), not 4,14**: 4,14 is Deep Basin, which does not die, and the rule is that the boss dies with its biome. Its card and the fight card say its reward (the boss molecule of the chapter, else "a star") and "It lives only in the Shelf Sea: in the Dead Water it dies with it, on day N. Beat it before then." (`Txt.boss`; day N is `G.catDay` now — **for 11e**: the day of the pulse that kills its biome). (4) No hunter and no boss outlives its biome: when the catastrophe takes a biome away (`condAt` null), a hunter or the boss on it is removed with it (`outlivesBiome(n)`; for 11e: call it after each pulse). (5) **A battle between realms** (a Leader on one realm fights a neutral on the other, `shoreOf`): the field is "in the shallows": the battle takes the attacker's tile's conditions and biome strip on its side of the field (`B.shore`, a wavy line and the attacker's biome colour on the left third), the defender's biome for the obstacles. Realms never weaken a stack in battle (as in 11a: `battleStack` drops the realm conditions), and the fight card says so in one line. (6) The new silhouettes (`art/units.js`, `CH2_SHAPES`; `SHAPE_LIKE` is empty now): millipede, centipede, trigonotarbid, springtail, Tiktaalik, Ichthyostega, placoderm (bone armour, blade jaws), Stethacanthus (the ironing-board fin), goniatite, sea lily, lichen crust, root fungus threads, Prototaxites with Cooksonia, chytrid. (7) Checks: battle-check "session 11d" (37 checks: each trait, the shore, the boss in the Shelf Sea and the starting armies unable to beat it, the obstacles per biome, chapter 1 without a shore and with Humus × 1), 2000 random battles of chapter 2 (36 creatures, 9 biomes, the shore at random) that all end, auto = quick on five guards × 3 kingdoms × 3 seeds; chapter 1's battle-check and bot tables are the same as before. Shots `d11-*` (EN RU SV, 873 × 393 and 740 × 360, real taps), overlap-shots `ch2-fight`, `ch2-forest`, `ch2-crush`, `ch2-web`, `ch2-shore`, `ch2-boss`, `ch2-nitrogen`, `ch2-atlas-card`. (8) Not in 11d: Humus itself and its gathering (11c), the pulses (11e), the bot's use of the traits (11g).
- **11e as built** (where it differs from this draft). (1) **The pulses** are `cat.pulses` in `data/chapters.js`: each has a name, its days per difficulty (from day 1; the last pulse's are the chapter's `days`), `changes` (the conditions of a biome from then on; `null`: it dies), a banner line, an atlas card and the show's colour. Pulse 1 "The reef dies" comes on day 29 (Medium, Hard; Easy 36): the Great Reef dies, the Shelf Sea becomes 💧 ◌ (stagnant water, short of oxygen). Pulse 2 "Dead Water" is the end (day 50; Easy 64): the Shelf Sea dies, the Tidal Coast keeps only 🐾, the First Forest gets ❄ (decision 12). A pulse before the end does to the colonies and the neutrals what the end does (the same `colonyFate` with the stage's conditions): a stack that cannot live there dies, a settlement below `SETTLE_MIN` is lost, the capital in a dead biome is dead, and **every neutral on a dead tile is gone** (guards, hunters, the boss), so the Reef's blueprint guards leave their blueprint free; a hunter attacking a colony is called off when it dies. The game goes on: the pulse's show (0.65 of the end's length) and its window (the decision first: Continue / the threat map; the biomes that changed; your colonies' fates; the wild groups gone; the Algae Garden's half; the atlas card). (2) **A dead sea stays water** (`cat.deadPassable`): a water army crosses the dead Reef and Shelf, a land army does not; nothing can settle, hunt or stand there (`deadAt`), and it is drawn as dark still water; the stagnant Shelf is murky green, the coast dry sand, the cold forest frosted. (3) **The Algae Gardens make half after pulse 1** (`garden: 0.5` on the pulse, `gardenMult()`; every process of the water realm, in every colony): the process card says "The water is murky and short of oxygen: the Algae Gardens make half now. The plants on land go on as before." (4) **The land rule** (decision 7, `needLand` 1): at least one of the K biomes must be on land (a biome whose final conditions have 🐾: the Tidal Coast, the First Forest, the Dry Upland). The HUD's counter shows "· 🐾 n" (green when met), the threat card says it under the goal ("At least 1 of them on land: …"), the first star's row says "Life in 3 biomes, 1 of them on land", and a loss by it leads with "Life held on only in the water…" and lists the land biomes first. (5) **The capital counts** for the Tidal Coast (`capitalCounts`): it lives on if its garrison keeps `SETTLE_MIN` air-breathers; its card and the threat card say so, and a dead capital is the loss's first tip. (6) **The threat map has two steps**: the threat card has a switch "After pulse 1: day 29 / At the end: day 50" (a step only while it is still to come), its list marks each biome for that step (red: dies; yellow: changes; dead already), the step of pulse 1 says what it takes from your colonies, the step that kills the boss says so. The Danger layer has the same switch in its legend (`Layers.setStep`). The countdown chip counts to the next pulse with its name, "Await" stops at it ("Skip to day 29"), and the boss's card names the pulse that kills its biome and its day (`Txt.deathPulse`; the Great Dunkleosteus dies with the Shelf Sea at the end). (7) **The picture chain** (decision 8) is `cat.chain` (six steps: forests grow → roots make soil → rivers carry it to the sea → algae bloom → bacteria eat the dead algae → no oxygen is left), drawn small on a canvas (`CHAIN_ART` in `ui/results.js`) under "Why the sea died" in the result (win and loss), with the line "Many scientists think this is how it happened. The same thing happens in the Baltic Sea today, on a small scale." (8) **The fossil bed** is the Rhynie hot spring at 36,8 on the Dry Upland (`bed` in `data/maps/ch2.js`): no guard, reached by a land army; the fossil map shows it after `FOSSIL_MAP_SHOW` = 3 of the chapter's fossils ("go there with a land army and dig"), and its atlas card is `rhynie`. ★★★ is the bed found or the boss beaten, as in chapter 1. (9) New atlas cards (chapter 2 only, `chapter: 2`): `algaeBloom` (pulse 1) and `devonianExtinction` (the end), `rhynie`; chapter 1's catastrophe card is now named in its data (`card: 'glaciation'`). Checks: `tools/chapter-check.js` (new, 160 checks); chapter 1's bot rows the same as before. Shots `e11-*` (EN RU SV, 873 × 393 and 740 × 360, real taps), overlap-shots `pulse-*` and `ch2-fossil-map`. (10) Not in 11e: the mentor's warning before pulse 1 and the hint after it, `daysLeft()` (it still counts to the end, as the mentor's warnings use it), the fossils' atlas cards of chapter 2 (11f), the bot for chapter 2 (11g).
- **11g as built** (where it differs from this draft; the table is in [docs/balance.md](../docs/balance.md) › "The bot: chapter 2 to its end"). (1) `node tools/bot.js --ch 2` plays chapter 2 with chapter 1's four profiles; the chapter-2 blocks of the bot run only when the chapter has realms, so chapter 1's rows are the same as before. What it learned of 13: realms in the path (the game's `findPath`; a site only of its Leader's realm or a meeting tile); two armies (`ROLE`: the first Leader with the starting army is the water one, the Leader hatched at Colony Centre 1's Incubator is the land one; at home each takes the garrison's stacks of its realm and leaves the other realm's there; a hired stack goes to the garrison unless it is of the realm of the first Leader at home; an army of the wrong realm goes home first); the capital counts (the Nest of the first level that lives on the Tidal Coast after the end is built second, and `SETTLE_MIN` air-breathers are hired into the garrison before anything else and never taken out); the land rule (the land Leader's sites are the Forest and the Upland; with the capital that is 2 land biomes); pulse 1 (the Reef is never a site: `stays()`; the Shelf only with creatures that live on ◌); Water (a land colony builds the Plant Meadow, and Roots when `colonyWater` is below the Meadow's need); fords (`ch2Gate`: when the only way seen on the map crosses another guard's zone, the walk goes to that guard and fights it, good only when sure); a site whose Nest is not built yet, or whose creature wants more O₂, waits behind the others, and that Nest comes first in the building plan. Not learned: the boss (never fought), the fossil bed (the land Leader rarely has a free day), the traits of 11d, the river as a road, and the **wet** profile (13.10; note: the Arthropods' start garrison of 8 millipedes already makes the capital count on land, so a wet Arthropods player meets the land rule unless it hires them away). (2) Data changed: the River Silt gives **+4 N** (was 2: chapter 2 is short of nitrogen — the bot's stock held 0–8 N all game, the Protein Factory waited on it); **Eurypterus no longer tolerates ◌** (`tol: ['water']`; ◌ comes with the Mixopterus, as the reach table 5.2 says: the lazy Arthropods won Easy in 42 % of the games with the base form on the coast and in the Swamp). chapter-check's Shelf stacks are Mixopterus now. (3) The table (24 seeds) is not inside the ranges of 11 yet: see the NOTE lines of docs/balance.md. lazy and passive never win, decent and good win Easy; the decent bot plays the Arthropods and the Microworld better than the good one (the good one's extra fights, reserves and fossil errands cost it days), so the prices were not tuned against it: raising the Microworld's land prices (lichen 2 → 2.6, soil bacteria 0.8 → 1.1) cut good Medium from 92 % to 42 % and left decent at 100 %. The guards, days and prices of chapter 2 stay as 11a–11e left them. (4) `node tools/mistakes-check.js --ch 2`: the five mistakes of 11g (a mixed army stuck at the border, no air-breathers at home, a colony on the Reef, a Meadow without Water, the land colony too late) on each kingdom, Medium and Easy, with what the game said; its section of docs/balance.md is `<!-- mistakes ch2 -->`.
- **11g2 as built** (the balance of chapter 2; the numbers and the tried setups are in [docs/balance.md](../docs/balance.md) › "Session 11g2"). (1) **The profiles in order.** The good bot of chapter 2 plays as a careful child: its land Leader studies no fossil and runs no errand (the fossil bed only on a short detour), it fights a side goal or a site's guard when the forecast is sure with a margin, a side goal not sure yet is tried again later, it keeps the second Leader's price until it hatches, and its water Leader hires nothing while the land Leader waits for its settlers. Both profiles walk to a ford guard only to fight it, and a Leader caught in a guard's zone with no way out fights it. good ≥ decent on every row. (2) **Data:** Medium and Hard 42 days (pulse 1 on day 25; was 49 and 29); the Leader Incubator costs 20 🍬 60 C in chapter 2 (`CHAPTERS[2].prices`, read by `buildCost`; was 120 C: the 11h playtest found the goal line's first step waiting on a start of 80 C); per-kingdom guards (`nFor`): the Arthropods' Forest and Upland guards weaker, the first Swamp guard 6 for the Sea Dwellers and 10 for the Microworld, the Limestone guard 3 + 2 and the shark hunter 4 for the Sea Dwellers. (3) **The two silent losses** of 11g got their warnings, two weeks before the end (`LATE_WARN_LEFT`): the mentor's pop-ups `airHome` ("Your capital has only {have} of {n} air-breathers…", the button leads to the Nest of the air-breathers or their Evolution) and `noLand` ("Life would stay in only {will} of {k} biomes, and you have no colony on land yet…", the button sends the Leader whose army walks on land to the nearest land site, or builds the Incubator); the threat card says the capital's fate at the end on the step of pulse 1 too, and, like the survival list, "No colony on land yet…" with the same way out. (4) Not reached: decent Arthropods and Microworld on Medium (81 %, 98 %), good Sea Dwellers on Medium (100 %) and the Microworld on Hard (100 %); the third hunter of Expert (› 11) is not built yet.
- **11j as built** (the balance of chapter 2 again; the numbers and the tried setups are in [docs/balance.md](../docs/balance.md) › "Session 11j"). Data only: Sugar at the start 30 → 35; the Microworld's bacteria cost 0.8 🍬 0.8 💪 in chapter 2 (the soil bacterium 1.05; `CHAPTERS[2].unitCosts`, a new field read by `unitPrice`); the first Swamp guard 16 for the Microworld; Expert has 3 hunters (`CHAPTERS[2].hunterCount`). The bot (24 seeds): good Medium 83 / 92 / 83 % (Arthropods / Sea / Microworld), Hard 42 / 63 / 67 %; decent Medium 63 / 42 / 100 %. Not reached: the decent Microworld (100 %: its "hire everything" army of 40–50 takes the river way; the next lever is a slower Nest in this chapter), the good Sea Dwellers (92 % Medium, 63 % Hard), decent Arthropods (52–63 %), nitrogen once the Upwelling is lost, the Microworld's first land colony on day 26–27.
- **The order can stop early.** After 11c the chapter can be walked and built in; after 11e it can be won and lost.
- **Not in these sessions:** Flora as a kingdom, the second town on land, real graphics.
- **Risk.** The hard realm rule is the one thing that can frustrate a child (an army that "does not go"). So 11b ends with a playtest of only this: every refusal must show in one line why and offer one button that fixes it.

- **11f as built** (where it differs from this draft). (1) **Atlas cards** (`data/atlas.js`, 27 hand-written, `chapter: 2`, each with a fact, a More paragraph for Advanced, the game line, See also, the era and an English source comment; "with an adult" where a home try fits): twoWorlds, whyLandHard, lungsFirst, finsToes, whoWalked, ichthySweden, gotlandReef, firstPlants, firstForest, rootsSoil, partners (lichen), giant (Prototaxites), breathingHoles, firstInsects, ageOfFishes, jaws, ammonoids, **waterCycle**, humusSoil, nitrogenAir, fireOxygen, ozoneShield, **twins** (chlorophyll and haem side by side: the same ring, Mg or Fe in the middle; the card's picture draws both), wood, co2Climate and baltic; merged with 11e (one card a topic): 11e's `algaeBloom` (with See also) and `devonianExtinction` (the Late Devonian extinction) are the cards of the catastrophe, and `rhynie` the fossil bed's. **The five fossils of chapter 2's map** have their cards (`fossilEurypterus`, `fossilCooksonia`, `fossilTiktaalik`, `fossilArchaeopteris`, `fossilGoniatite`: a creature pressed into stone, or a plant drawn as a forked stem or a leafy branch); a card of one date (Tiktaalik 375, Rhynie 407) says "375 million years ago". A card with `chapter` counts only from that chapter (`atlasOfChapter`; a catastrophe or a fossil card only in its own chapter, 11e), so chapter 1's counter is the same. They open by play (`sim/atlas.js`, "chapter 2's openers"): the first land creature met or hired → twoWorlds (also the first realm refusal); the first land colony → whyLandHard, the day after → waterCycle; the Meadow → firstPlants, its level 3 → firstForest; Roots → rootsSoil; ozone, lignin, both chlorophyll and haem assembled → ozoneShield, wood, twins; soil bacteria → nitrogenAir; Humus → humusSoil; the Great Reef → gotlandReef; O₂ ≥ `FIRE_O2` → fireOxygen; CO₂ down by 1 → co2Climate; the day of pulse 1 (`cat.pulses[0]`) → algaeBloom; the chapter's end → devonianExtinction, co2Climate, algaeBloom, baltic; creatures by `CH2_MEET` (Tiktaalik → lungsFirst, finsToes; Ichthyostega → ichthySweden; …). (2) **The goal line** (`TUTORIAL_CH2`): the Incubator → the second Leader → the Gene Vault → the River Silt → **the Upwelling** (new: without its N the DNA of the land Evolution runs out on Easy for the Sea Dwellers) → the first air-breathers → the cellulose blueprint → hire the land settlers → **the first land colony** → its Water → the Meadow → Roots → **8 air-breathers home** → the biomes count. The land colony comes before the home garrison (the order of 12.3 swapped): the land colony is the step a newcomer cannot find alone, and the garrison is one hire in the capital. The land step plans itself (`Mentor.landPlan`: the nearest free land site that stays, the way to live there from `wayToLive`, the Nest to build, the Evolution to open with "{have} of {n} DNA" when DNA is short, the hire); it picks the land Leader ("Send {name}"), swaps the creatures at home, says "Hire more land creatures: the guard of the site is strong" when the guard's estimate loses, and on the way offers the realm refusal's own way out, the ford ("Cross the river at a ford", never back over the ford just crossed) and "Beat the guard that blocks the way" when guards' zones close every way. (3) **Stage hints** (`HINTS`): welcome2 (day 1, with the mentor's own greeting of chapter 2), capital2 (day 3: the capital must keep air-breathers), firstRealm (the first realm refusal), firstMixed (the first mixed army), firstFord, landWater (the first land colony), firstAmphibious (the kingdom's first amphibious stack). After the merge with 11e: **pulseWarn** (a week before pulse 1: what it does), **pulseRisk** (with it, when a colony will not live through pulse 1: "Bring creatures that can live in stagnant water, or settle somewhere else.", its button opens that colony) and **pulse1** (after it: the reef is dead, the gardens make half, the Meadow does not need the sea). The goal line has no step of its own for pulse 1: pulseRisk names the colony at risk instead. The start card's note "This chapter is still being built" now names only the balance (11g). (4) **The intro line** of what survived chapter 1: `Progress.record` keeps `survivor` = the biggest stack of a settlement that lived (`{ u, biome }`), and chapter 2's start card says "Your {unit} held on in the {biome}. Their far descendants are here." (5) **Mentors** (`MENTORS[id].lines[2]`): a greeting and a catastrophe line of chapter 2 for each (Ada: Tiktaalik and fossils, Otto: oxygen and ozone, Mira: soil and lichen, Leo: CO₂ and the climate); `Mentor.line(key)` picks the chapter's line. (6) **Quests** (`QUEST_KINDS`, `ch2: true`): "Cross the river at a ford" (60 exp), "Found a colony on land" (8 Sugar), "Put {n} air-breathers into the capital's garrison" (6 Sugar), "Gather {n} Humus" (6 Sugar); `QUEST_ORDER_CH2`; chapter 1's order and offers are the same. **Quiz:** 18 new questions (worlds1, land1, lungs1, fins1, holes1, plants1, forest1, lichen1, humus1, water1, air1, fire1, ozone1, twins1, co2a, bloom1, devon1, fishes1), each on a card above. (7) Russian and Swedish for every new text; the texts of 11a–11d reviewed (65 RU and 50 SV values: one word for a term — колония / koloni, Вожак, Сухое нагорье, Глубокая впадина, Дерево-вышка / Utkiksträd, водные / сухопутные существа, vattenvarelser / landvarelser — and the Russian plurals). (8) Checks: newbie-check item 9 (on Easy chapter 2's goal line leads each kingdom to its first land colony by day 35 and then to its Water: Arthropods, Sea Dwellers and Microworld), `quests-check --ch2` (at least 15 questions of chapter 2; ford and Humus offered and done in play, the land colony and the air-breathers at home in a set scene: the check's simple player seldom founds a land colony on its own — that is 11g's bot), i18n-check; shots `f11-*` and overlap-shots `f11-*`.
- **11h as built** (where it differs from this draft; the report is [docs/playtest-ch2.md](../docs/playtest-ch2.md)). (1) The playtest was done with real taps (`tools/cdp.js`, a script that follows the goal line and the green buttons like a child, and saves between runs) at 873 × 393 and 740 × 360 on the Arthropods and the Sea Dwellers (Medium), from the Earth screen to the first land battle; chapter 1 had a short pass (the start, glucose in three taps, the layers, the fossil chip). Cheats only to skip days. (2) Fixed: the goal line "Go home: the land settlers wait in the capital" threw an error on each tap (the mentor's `walk` opened the object card for a colony; now it walks there); "Cross the river at a ford" only drew the path (a second tap of the same way now walks); the site card on a ford offered "Hire Phacops" when the real block was a guard (a one-realm army that can breathe on the target now gets "Beat the guard that blocks the way"); the hatched Leader had no word of where it stands and that it has no army (the Incubator says it); the swap of creatures at home was not findable (the capital's advice "{name} takes the land settlers" with one button); the land Evolution did not show which variant the goal line asks for (it glows, the other variant says "Your land settlers need … first."); a hint came back the next day after its button was tapped; the town's resource tiles cut their text at 873 × 393 with 5–7 buildings (smaller icons, wrapping text); an unbuilt building's card repeated its description. (3) READMEs of the game and the gallery (EN, RU, SV) describe two chapters, the map layers, the fossil map, a new map each game and the protists. (4) Not in 11h: pulse 1 and the end in play, the Microworld in play, the showcase GIF (the game has no slides file yet), the colony's top advice that still names chapter 1's steps beside the goal line, the "To the building" way out that raises the Algae Garden when Sugar is short, the refusal's "cannot swim" line when the real block is a guard, the length of one game (not measured: scripted taps do not show how fast a child plays), the forest that grows (7.3).
- **11i as built** (chapter 2 polish after the 11h playtest; the report: [docs/playtest-ch2.md](../docs/playtest-ch2.md) › "Session 11i"). (1) **One "do this" line:** in chapter 2 the capital's advice follows the goal line (`Mentor.tutTarget`). A step done in the town is the advice itself, in the same words, with the button that does it (Build, Hatch a second Leader, Hire {n} — as many as the step still wants, to the garrison for the home step —, Evolution), or "Next: the {b}." with why and the way out when it cannot be done now; a step on the map or in the Blueprint Book is the advice when the town has nothing else to do (in place of End day; its button runs the goal line's own tap); while the goal line plans the settlers (every step but the last, "settle {k} biomes") chapter 1's settler plan (`envNeeded`, `settlerFor`: "Open … for the Deep Basin") stays out of the advice. Chapter 1's advice is as before. (2) **DNA after a wrong variant:** no rule change (an opened variant stays open; a refund would change the balance and the bot). While the DNA of the goal's variant is short, the goal line (and so the advice) names the one thing that brings it sooner: raise the Gene Vault when it can be built now, else answer the question of the week (+1 DNA) or do the quest of the week when it gives DNA, else capture the source of the atom the Gene Vault lacks tonight, else "{have} of {n} DNA, in {d} days"; the capital's advice says the same line (not a hire of another Nest). (3) **Ways out that can be paid:** "short of Sugar" leads to the Algae Garden's next level only when it can be built now (`moleculeWay`, the same for Protein), else to End day; "short of C" leads to the Colony Centre's next level only when the stock pays for it, else "The Colony Centre gives {n} C every day: end the day to get more." (`wayToAtom`); a building way names its building ("Build the {b}" / "Raise the {b}", not "To the building"). (4) **The guard's line:** a realm refusal whose way out is a guard to beat says "A guard blocks the way: beat it first, then the army can go on.", marks the guard, and is not a realm refusal for the firstRealm hint and the twoWorlds card (`guardBlock`). (5) The HUD's survival chip keeps two lines: the words, then "1/3 🐾 1" side by side. (6) Long names in the town tiles break between syllables with a hyphen (`Txt.syll`: soft hyphens in words of 9+ letters — "Пневмо-десмус", "Eurypte-rus"), never in the middle of a syllable; `hyphens: auto` alone does not work in every browser. (7) Found in the real-tap play (see the report) and fixed: a Leader with one stack on a site got "A Leader keeps at least one creature." and no button (the default picked the whole stack): the default now leaves one creature with the Leader, and the refusal has the button "Keep one with the Leader"; "Hire 1 settlers" (a plural); the advice's button for a realm fix says what it does.

## 15. Open questions

Questions 1–16 are in the table of section 2. Smaller ones, with a recommendation:

| Question | Recommended |
|---|---|
| Salt water and fresh water are one realm. A goniatite with Thrifty Breathing can live in the Swamp, which is wrong in nature. | Accept it in chapter 2 and say in the Swamp's card that its water is brackish near the sea. A "fresh water" condition is too much for this chapter. |
| Does the Tidal Coast flood and dry with the tide? | No. It is always open to both realms. The Tide Pool object keeps the tide story. |
| Does the forest that grows (7.3) go into the first build? | No, add it after the balance, in 11h if time allows. |
| Icons 💧 🐾 ☀ for the conditions | Draw them through the Icons engine ([docs/icons.md](../../docs/icons.md)); 🐾 may be confused with "animal", test it with the child; the other choice is a small lung. |
| The name of the Microworld in chapter 2 | Keep "Microworld" on the start screen; the kingdom card of chapter 2 adds "and fungi". |
| Does the Great Dunkleosteus move to a safe place, so the fight is possible to the last day? | No. It dies with its sea, and the threat card says so. No hunter and no boss outlives its biome. |
| Chapter 1's units get `water` in `tol`: does chapter 1 show it? | No: a realm icon is shown only in a chapter that has both realms. |
| How long should one game of chapter 2 take? | About one and a half times chapter 1. Measure it in the 11h playtest; if it is longer, cut days. |
