# 14. Chapter 5 "Age of Dinosaurs" (Jurassic – Cretaceous): design

> Part of [SPEC.md](../SPEC.md). A short Russian summary for the owner: [chapter5_RU.md](chapter5_RU.md) (not kept in sync).
>
> **Status: a design draft; sessions 14a–14f are built: the data and the frame (chapter 5 opens on the Earth screen after chapter 4, its map can be walked and built in, its three steps run as data and the end is judged; › 14 "14a as built"); and 14b: the dinosaurs (the Reptiles' line of chapter 5 drawn, a sauropod's picture rising above its hex in battle, the start armies' lacewing and bennettite, the creature card's 🌑 chip with its reason; › 14 "14b as built"); and 14c: Light and the dark (the Light chip and card, photosynthesis × Light, 🌑 and its reasons, the wild food chain starving in the dark week, the blueprints sucrose, melanin and collagen; › 14 "14c as built"); and 14e: the catastrophe (the High Sea floods the Lowland and splits the land, the asteroid's show, its crater and the dusk over the map, the dark winter's show, the chain "why the dinosaurs died", the Master of the Era starving before the dark, the warnings; › 14 "14e as built"); and 14d: the creatures, battle and the map's things (every chapter 5 creature drawn, the fields of the new biomes, the dwellings' pictures, the monkey puzzle Lookout, the drift rafts, the crater's picture; › 14 "14d as built"); and 14f: learning and the three languages (the facts of 3.9 checked, 50 atlas cards with their openers and pictures, the goal line `TUTORIAL_CH5` to a capital with 8 🌑 creatures and one more biome, the hints, the mentors' lines, three quest kinds and 26 questions; › 14 "14f as built"); 14g and 14h are not.** It is written the way [chapter4.md](chapter4.md) was: concrete enough to build from, and with every decision the owner must make listed with a recommended answer ([Decisions for the owner](#2-decisions-for-the-owner)). All numbers are a first draft for the bot. It is built on top of what chapters 1–4 made: chapters by number (`CHAPTERS[n]`, `MAPS.chN`), lines per chapter (`KINGDOMS[k].lines[n]`), the two hard realms, flyers (`fly`), the catastrophe in pulses (`cat.pulses`, `wilds`, `drowns`, `breathFree`, `deadPassable`, `capitalCounts`, `cat.dead`), per-kingdom guard numbers (`nFor`), the reshuffle (`shuffle`, `bedSlots`), the fossil map and the fossil bed, the chapter's prices (`prices`, `unitCosts`), the Town Hall, dwellings of other kingdoms, the lookout, O₂ and the CO₂ bar, Water a day, waterholes and the whirlpool pair of chapter 1. Where something new is needed, the text says **new**. Where this file and an older spec file disagree, the difference is listed as a decision; the older files change only when the owner agrees.
>
> **What chapter 4 taught this draft** ([chapter4.md](chapter4.md) › 14 "13g as built", [docs/balance.md](../docs/balance.md) › Session 13g): (1) the good bot of four kingdoms won only 50–63 % of Medium because its **third biome came too late** and **nitrogen was short** all game: here every kingdom has two biomes that stay within the middle ring of the capital, the capital itself can count, and the near ring has two nitrogen sources; (2) **a mechanic that decides no win teaches nothing** (`thirsty` won as often as decent, because Water fed only the Meadow; the Cycad Garden and Roots were never built): here the new rule *is* the end check (who lives in the dark), and the chapter adds **no new building**; (3) a rule a child does not choose must never take its stacks during play: the dark takes only what the catastrophe takes, at the end.

## How to read this file

Top down. Section 1 is the whole chapter on one page. Section 2 is the decisions. The rest is detail in the order of chapter 4's file: science (with Sweden), the step from chapter 4, world, creatures, chemistry, map, mechanics, catastrophe, difficulty, learning, the bot, the build plan, open questions.

## 1. The chapter on one page

> **The dinosaurs rule a world of drifting continents, warm seas full of chalk and the first flowers. At the end a rock from space darkens the sky: no light, no plants, and the food chain falls from the bottom.**

- **Era:** the Jurassic and the Cretaceous, 201–66 million years ago, as [world.md](world.md) plans it. Pangaea breaks apart: the Atlantic opens, the sea floods the low land, and the continents drift away from each other. The dinosaurs grow to the biggest land animals ever (the sauropods), the first birds fly among them, flowers appear and insects visit them, and warm shallow seas cover much of Europe and lay down the chalk that gave the Cretaceous its name. Small mammals hide in burrows and come out at night.
- **The catastrophe in two blows:** in the middle **the High Sea** (the Cretaceous sea rises and floods the land bridge between the two continents: the land splits, the sea joins); at the end **the asteroid**, in two steps: **the impact** (the reef shelf where it falls dies, and dust and soot darken the sky: the Light falls) and, a week later, **the dark winter** (every biome with light becomes 🌑 Dark: only life that does not need fresh food from plants lives on). About three of every four kinds of life die out, among them every dinosaur but the birds.
- **One new idea: light.** Chapter 1 taught that the Algae Garden needs light; chapter 5 takes it away. **Two rules** a child can see: (1) **Light** is a planet number like O₂ (100 % all chapter, 5 % after the impact), and every photosynthesis is multiplied by it: gardens, Meadows, Flora's Nests stop making Sugar; (2) **🌑 Dark** is the condition of the end: a creature lives in the dark if it **eats dead things** (link D), **waits** as a seed, a spore, a resting egg or a cyst, or **hides** in a burrow or a nest underground (its card says which). Big plant eaters starve first, then the big hunters: in the dark week the wild herds and then the wild hunters vanish from the map, link by link.
- **No new kingdom** (decision 1): the five kingdoms go deeper. **The Reptiles become the dinosaurs** (a burrowing dinosaur, Archaeopteryx and the "Wonderchicken", Stegosaurus and Ankylosaurus, Allosaurus and Giganotosaurus, Brachiosaurus and Argentinosaurus); the **Sea Dwellers** get the sturgeon, ammonites and the nautilus, sea turtles, plesiosaurs and mosasaurs; the **Arthropods** the pollinators and the colonies (a lacewing like a butterfly, the first bees, horseshoe crabs and crabs, a giant water bug, termites and ants); the **Microworld and fungi** the chalk and the survivors (a nitrogen-fixing cyanobacterium, diatoms, a decomposer mould, the dinoflagellates of the Swedish *mareld*, a coccolith bloom); **Flora** the first flowers (the Korsaröd royal fern of Skåne, Archaefructus, the monkey puzzle and the Wollemi pine, Magnolia, the redwoods).
- **Biomes (9, with the river):** Delta (the capital), Conifer Forest, Polar Forest, Gondwana Plain, Lowland (the land bridge), Chalk Sea, Polar Sea, Reef Shelf (the impact), Deep Ocean.
- **Chemistry:** light and photosynthesis are the topic. **Chlorophyll** (chapter 2's blueprint) comes back on the map; new are **sucrose** (nectar: table sugar is glucose + fructose, the flowers' pay to insects), **melanin** (dark skin and feathers: Swedish scientists in Lund found it in mosasaur fossils) and the Master's **collagen** (a protein piece; maybe found in a Tyrannosaurus bone, scientists argue). No new building.
- **Goal:** life in K biomes (2 / 3 / 3) after the dark winter. **The capital counts** (`capitalCounts`): the home in the Delta lives on if 8 creatures of its garrison can live in the dark. The deep is already dark, so the dark winter does not change it.
- **The lesson of the catastrophe:** an asteroid about 10 km wide hits a shallow sea → rock, soot and sulfur fly into the air → the sky is dark for months to years, and cold → plants and plankton stop making sugar → plant eaters starve, then hunters → eaters of dead things, seeds and spores, small animals in burrows, life in rivers and in the deep get through → ferns come back first, then the forests; birds and mammals take the empty world. Scientists from Uppsala found in fish bones that the asteroid fell in spring.

## 2. Decisions for the owner

Each decision has a recommendation. The rest of the file is written as if the recommendation is accepted.

| # | Question | Recommended | Why | The other way |
|---|---|---|---|---|
| 1 | A new kingdom? (Fungi were once planned for chapter 2; they now live in the Microworld.) | **None.** The five kingdoms get `lines[5]`. **Fungi stay in the Microworld** ("Microworld and fungi"): its level 3 is the decomposer mould of the "fungal spike" after the asteroid. The stub `KINGDOMS.fungi` and the Fungi in world.md's era table and kingdoms.md's list are dropped when the owner agrees (this file does not edit them). | [world.md](world.md) plans no new kingdom here. Five kingdoms already make the start card full (13b) and the bot slow (33 minutes for chapter 4's table). Fungi are the school's decomposers, and the Microworld already plays them (root fungus, white-rot fungus, root-web fungus). | A Fungi kingdom of decomposers (it would be the best survivor of the dark, and a sixth flag on the start card). |
| 2 | How big are dinosaurs in a phone battle (9 × 7 hexes at 873 × 393)? | **One hex for every stack, as now.** Size is the picture and the numbers: a level 5 silhouette is drawn up to 1.4 × its hex, overflowing upwards (never over the stack's count); a Brachiosaurus stack is 1–3 animals with huge Health, a Compsognathus stack 20. | Two-hex creatures (HMM3's dragons) need new path, reach and AI code, and take a fifth of a narrow field. One hex keeps every rule of chapters 1–4. | Two-hex stacks for level 5 (sauropods, Tyrannosaurus, mosasaurs). |
| 3 | Which line gets the sauropods, the theropods, the birds? | **All dinosaurs are the Reptiles'**, birds too, because birds *are* dinosaurs: level 1 a small plant eater → **Oryctodromeus** (a dinosaur found in its burrow), level 2 **Archaeopteryx → Asteriornis** (the "Wonderchicken", a ground bird from just before the asteroid: birds are the Reptiles' flyers now), level 3 **Stegosaurus → Ankylosaurus**, level 4 **Allosaurus → Giganotosaurus**, level 5 **Brachiosaurus → Argentinosaurus**. **Pterosaurs** are wild (Rhamphorhynchus, Pteranodon, Quetzalcoatlus). The sea reptiles stay the Sea Dwellers' (as chapter 4's decision 1). **Tyrannosaurus is the Master of the Era** (decision 13). | The child plays the dinosaurs it knows, and learns that the bird line is the dinosaur line that lived on. The Reptiles' two 🌑 forms are the burrower and the ground bird: the real survivors' story. | Birds as a sixth line or as the Arthropods' rivals; Tyrannosaurus in the line and Spinosaurus as the Master. |
| 4 | The first flowers and the pollinators? | **Creatures and a molecule, no building.** Flora's level 2 developed form is **Archaefructus** (one of the first flowers, a water plant of China) and its level 4 **Archaeanthus → Magnolia**; the Arthropods' level 2 is **Kalligramma** (a Jurassic lacewing that looked like a butterfly and sipped from cones before flowers existed) → **an early stingless bee**. **Sucrose** (nectar) is an artifact blueprint: "flowers pay insects with sweet nectar", so wild groups join for half the Sugar (9.4). | The lesson of chapter 4: a building nobody needs teaches nothing (the Cycad Garden was never built by the bot). Flowers and insects as creatures and a card pair ("Insects and flowers grew up together") teach the same at no rule cost. | A Flower Meadow (the Meadow's level 6) that makes more Sugar with pollinators in the garrison. |
| 5 | The sea: ichthyosaurs, plesiosaurs, mosasaurs, ammonites; the chalk? | **Plesiosaurs and mosasaurs in the Sea Dwellers' line** (levels 4 and 5: Plesiosaurus → Elasmosaurus; Tylosaurus → Mosasaurus, with *Tylosaurus ivoensis* from Ivö Klack in Skåne on the card), **ammonites → the nautilus** at level 2 (the ammonites die at the end, the nautilus lives in the deep), **ichthyosaurs wild** (they died out about 25 million years before the asteroid). **The chalk is the Microworld's**: coccolithophores (reused) and a **coccolith bloom** (level 5); the Chalk Sea biome and its Chalk Ooze source; the card "Creta means chalk". | Each famous sea reptile has a place. Ichthyosaurs were chapter 4's big ones and were gone before the end: wild guards tell that honestly. The chalk is made by single cells, so it belongs to the Microworld. | Ichthyosaurs in the line again; ammonites to the end. |
| 6 | Small mammals now or in chapter 6? | **Wild now, the kingdom in chapter 6.** Wild **Mesodma** (a multituberculate: a "rodent" of the dinosaur age, 🌑 in its burrow) and **Repenomamus** (a mammal that ate baby dinosaurs), a fossil (the **Purgatorius** tooth: the first relative of primates, just after the asteroid), two cards ("Mammals came out at night", "Small, hidden and alive"). After the end they are among the few wild groups left on the map. | One new kingdom per chapter, and chapter 6 is theirs (world.md). A mouse-sized kingdom would lose every battle against dinosaurs. As wild survivors they *show* the lesson: after the dark, the burrows are still there. | A dwelling of small mammals that every kingdom can hire 🌑 creatures from (it would let any kingdom skip its own survivors). |
| 7 | The map: continents drifting apart | **Two continents and a land bridge**, 40 × 28 (8). The north (Laurasia: the Delta, the Conifer Forest, the Polar Forest) holds the capital and three biomes that stay; the south (Gondwana: the Gondwana Plain) is joined to it by the **Lowland**, which the High Sea floods at pulse 1. After it: the land is two areas, the sea one; a land army crosses only by a **drift raft** (a pair of objects, 9.3: "animals on floating trees"), flyers and water armies as always. **Leaders and towns:** a Leader on the far side stays there and keeps playing; a town there is a second home that can hire (the Town Hall of chapter 3). **K never needs the far side** (★★ and the sucrose do). | It shows the drift in play, not only on a card: the way south is open, then closes. Keeping K on the home continent answers chapter 4's lesson (the third biome too late). The raft is HMM3's boat, and it is real biology (iguanas crossed 300 km of sea on logs in 1995). | One continent (no drift in play); or islands only reached by flyers. |
| 8 | One or two pulses, and what is the capital's fate? | **Two events, three steps in the data:** pulse 1 **the High Sea** (day 29: the Lowland becomes 💧); pulse 2 **the asteroid** in two steps: **the impact** (day 43: the Reef Shelf dies, `light` 5 %, the wild food chain starves link by link) and **the dark winter** (day 50, the end: 🌑 on every lit biome). **The capital counts** (`capitalCounts`, as chapter 2): it lives on with 8 🌑 creatures in its garrison. | Chapter 1 and 4 lost the capital; chapter 2 and 3 kept it if its garrison fitted. "Change who lives at home" fits the asteroid: the survivors were not those who ran far, but the small, the hidden and the dead-eaters, everywhere. A week between the impact and the end lets the child *see* the dark (no Sugar, the herds gone) and still act. The frame (29 / 50, Easy 36 / 64) stays. | One step (the impact is the end: no dark week to see); an ocean anoxic event (OAE 2, 94 million years) as pulse 1 (a repeat of chapter 2's Dead Water). |
| 9 | The new mechanic for "no light → no photosynthesis → the food chain collapses from the bottom" | **Light** (a planet number, HUD chip, × every photosynthesis) and **🌑 Dark** (a soft condition of the end with its reasons on the card); the wild groups of the map starve in the dark week by their food chain link (1–2 the day after the impact, 3–4 three days later): never the player's stacks. **No new adaptation and no new building** (no "Burrows", no "Dark Survival" variant): the 🌑 forms are mostly levels 1–2 of every line, the decomposers and the ant colony's nest. | Two rules on things the child already sees (the O₂ chip, the food chain link on every creature card). The test of the lesson is the win itself: big creatures in the garrison die, small survivors live. A variant or a building would make every big creature a survivor and erase the lesson. | 🌑 as a variant (Burrowing, levels 1–3); a Burrows building; stacks that starve day by day in the dark week. |
| 10 | Which creatures tolerate 🌑? | **Four reasons, each a word on the card** (`darkWhy`): *eats dead things* (link D: bacteria, the mould, termites, a scavenger shark), *waits as a seed / spore / egg / cyst* (ferns, Archaefructus, Triops, diatoms, dinoflagellates, Nostoc), *hides underground* (Oryctodromeus, the ant colony, Mesodma), *eats little and waits* (the ground bird that ate seeds, the sturgeon of the river bottom, crocodiles). `data-check`: every link D creature has 🌑; no level 3–5 creature has it without a reason. | The reasons are the real findings (Sheehan and Fastovsky 1992: rivers fed by dead leaves lost far fewer kinds than the land; Field et al. 2018: only ground birds survived; Robertson et al. 2004: animals in burrows and water lived through the first hours). | One rule only ("levels 1–2 live in the dark"): simpler but not true (a small plant eater starves too). |
| 11 | O₂ and CO₂ | **O₂ starts at 21 %, level 4 needs 22 %, level 5 23 %** (a small gate, as chapter 4); **no fire weeks**; **CO₂** ×4 at the start (the greenhouse), the impact's show sets it to 5. In the dark week no photosynthesis adds O₂: the chip shows it falling. | Scientists argue about the Cretaceous air (charcoal studies say maybe more O₂ than today). Chapter 4's bot showed that O₂ decides nothing; the gate keeps levels 4–5 for the second half. Light, not air, is this chapter's lesson. | O₂ high (25 %) with fire weeks (the Cretaceous had many wildfires). |
| 12 | Map size | **40 × 28**, with `shuffle` groups and `bedSlots` from the first build. | Chapter 4's run time (25 s a game). Five kingdoms × eight profiles is already a long table. | 44 × 30 (more room for two continents). |
| 13 | Third star and the Master of the Era | **The fossil bed of Liaoning (the Jehol beds, China)**: feathered dinosaurs, the first beaked birds, Archaefructus, Repenomamus and Eomaia, all buried by volcanic ash; or **the Great Tyrannosaurus** (Master), whose reward is **collagen**. The Master starves three days after the impact (decision 9): beat it before. | Jehol holds the whole chapter in one place (feathers, birds, flowers, mammals). Tyrannosaurus is the king a child of 10 wants to face. The bed is on the home continent (no crossing needed). | **Korsaröd** (Skåne, the fern with its chromosomes: a Swedish bed, but plants only) or **Tanis** (North Dakota, the day of the impact: scientists argue about parts of the work there). |
| 14 | Days | **Pulse 1 on day 29, the impact on day 43, the end on day 50 (Medium, Hard); Easy 36 / 57 / 64.** | One frame for the bot and the HUD; the dark week is the last week. | A longer dark (impact on day 36): more of the chapter without Sugar. |
| 15 | The Reptiles' trait "Scales" (☀) in a chapter with little desert | **Keep it.** The Gondwana Plain is 🐾 ☀ (the dry south where titanosaurs laid their eggs), so ☀ still matters, and the Reptiles are its natives. | A kingdom trait should not change by chapter. | A new trait for the dinosaurs (feathers: tolerate ❄). |
| 16 | Do the kingdoms keep chapter 4's start army and buildings? | **Yes**, plus 5 N (30 N at the start) and two near nitrogen sources (8.2). | The 13g lesson: nitrogen was short all game. | The same start as chapter 4. |

## 3. The era: the story and the real science

Every fact goes into an atlas card with its source. Where scientists are not sure, the card says so in a child's words ("scientists still argue"). Facts marked **to check** must be checked before 14f writes the cards; if one is wrong, the card drops it, not the creature. (Checked in 14f: the results are in › 14 "14f as built" (1) and in the cards' `src` notes.)

### 3.1 Time line

| Million years ago | What happened | In the game |
|---|---|---|
| 201 | The end-Triassic extinction (chapter 4). The Jurassic begins. Its name comes from the Jura Mountains between France and Switzerland, whose limestone it is (Alexandre Brongniart, 1829). | the intro; card "Why 'Jurassic'?" |
| about 200–190 | **Heterodontosaurus** (South Africa): a small plant-eating dinosaur with fangs. In **Skåne** the coast has deltas and coal (the Höganäs and Rya rocks); dinosaurs leave footprints (chapter 4's fossil). | Reptiles level 1 |
| 199–175 | **Lyme Regis** (England): Mary Anning finds an ichthyosaur (1811–12), the first whole **Plesiosaurus** (1823) and a pterosaur (1828). | Sea Dwellers level 4; fossil; card "Mary Anning" |
| about 190–180 | The **Central Atlantic** starts to open where chapter 4's lava flowed; Pangaea breaks into Laurasia (north) and Gondwana (south). | the map; card "The Atlantic is born" |
| about 183 | **The Toarcian ocean event:** the sea floor loses its oxygen; the black shale of **Holzmaden** (Germany) keeps ichthyosaurs with babies inside and around them (Stenopterygius). | wild Stenopterygius; card |
| about 180 | **Korsaröd** (Skåne, near Höör): a royal fern buried by a volcanic mudflow keeps its cells, nuclei and **chromosomes** in stone (Bomfleur, McLoughlin and Vajda 2014; named *Osmunda pulchella* in 2015). Skåne then had volcanoes. | Flora level 1; fossil; card "A fern with chromosomes" |
| 165–150 | Insects visit plants before flowers: **Kalligramma**, a lacewing with eyespots like a butterfly's, and long-snouted scorpionflies sip sweet drops from the cones of gymnosperms (Labandeira et al. 2016; Ren et al. 2009). | Arthropods level 2 |
| 156–146 | The **Morrison** rocks of the American West: **Brachiosaurus**, Diplodocus, **Allosaurus**, **Stegosaurus**. The sauropods are the biggest land animals ever. | Reptiles levels 3–5 |
| about 150 | **Solnhofen** (Germany): a fine lagoon limestone keeps **Archaeopteryx** (a feather in 1861, then about a dozen skeletons), **Compsognathus**, Rhamphorhynchus, and a horseshoe crab at the end of its own 10-m track (the "death march", Lomax and Racay 2012). | Reptiles level 2; wild; Arthropods level 3; fossil |
| 145 | The Cretaceous begins. Its name is Latin *creta*, chalk (d'Omalius d'Halloy, 1822). | card "Creta means chalk" |
| about 135–125 | The first flowers: the oldest pollen of flowering plants (about 135–130), **Montsechia** (Spain, a water plant, about 130) and **Archaefructus** (China, about 125: Sun et al. 2002). Darwin called their sudden rise "an abominable mystery". | Flora level 2 |
| about 130–120 | **Jehol** (Liaoning, China): volcanic ash buries lakes and forests: **Sinosauropteryx** (1996, the first dinosaur found with feather-like fuzz; its colour: ginger with a striped tail), Microraptor (four wings), **Confuciusornis** (a beak, no teeth), Yutyrannus (a 9 m tyrannosaur relative with feathers), **Repenomamus** (a mammal with a baby dinosaur in its stomach), Eomaia, Archaefructus. | the fossil bed; wild |
| about 130–110 | The **South Atlantic** opens; South America and Africa part. | the map |
| about 112 | **Santanachelys** (Brazil): one of the oldest sea turtles, with big salt glands by its eyes (Hirayama 1998). | Sea Dwellers level 3 |
| about 100 | Bees appear with the flowers (the oldest bee fossils are about 100 million years old: scientists argue which one is the first). The first ants in amber (**Sphecomyrma**, about 92, New Jersey; Wilson et al. 1967). | Arthropods levels 2 and 5 |
| about 99–93 | **Spinosaurus** (North Africa: did it swim? scientists argue, Ibrahim et al. 2020; Sereno et al. 2022). **Giganotosaurus** and **Argentinosaurus** (Argentina). | wild; Reptiles levels 4–5 |
| about 95 | **Oryctodromeus** (Montana): a small dinosaur found inside its burrow with two young (Varricchio et al. 2007). | Reptiles level 1 |
| about 94 | **Ocean anoxic event 2**; the last ichthyosaurs are gone by about 90 (Fischer et al. 2016). The sea is at its highest: maybe 100–250 m above today (scientists differ). Seaways split North America in two and cover most of Europe, Skåne too. | pulse 1 "The High Sea"; cards |
| 100–66 | **The chalk seas:** coccolithophores pile up their tiny plates into chalk hundreds of metres thick: the White Cliffs of Dover, Møns Klint and Stevns Klint in Denmark. | the Chalk Sea; Microworld |
| about 81–80 | **Skåne, the Kristianstad basin:** a warm sea round granite islands. At **Ivö Klack** and **Åsen**: the mosasaur ***Tylosaurus ivoensis*** (named from teeth by Per Ove Persson, 1963; Lindgren and Siverson 2002), plesiosaurs, many sharks, belemnites, oysters; the only dinosaur bones of Sweden (teeth of a small horned dinosaur, a leptoceratopsid, the first horned dinosaur of Europe: Lindgren et al. 2007; a theropod's shin bone, 2016: to check). At Åsen tiny charred **flowers** (Friis and Skarby 1981: to check). | Sea Dwellers level 5; wild Leptoceratops; fossil; card "Skåne under the sea" |
| about 80 | **Auca Mahuevo** (Argentina): thousands of titanosaur eggs, some with embryos and their skin (Chiappe et al. 1998). **Maiasaura** ("good mother lizard", Montana, about 77: nests with young, Horner and Makela 1979). | the Gondwana Plain; dwelling; fossil |
| about 75–66 | **Polar dinosaurs** in Alaska nest and live through months of winter darkness every year (Druckenmiller et al. 2021). | the Polar Forest; card "Dinosaurs in the polar night" |
| 68–66 | **Hell Creek** (Montana and the Dakotas): **Tyrannosaurus**, **Triceratops**, Edmontosaurus, **Ankylosaurus**, crocodiles, turtles, gars and sturgeons, small mammals (Didelphodon). **Asteriornis** ("Wonderchicken", Belgium and the Netherlands, about 66.7: a ground bird close to the ancestor of chickens and ducks; Field et al. 2020). **Mosasaurus** in the chalk sea of **Maastricht**. | the Delta; the Master; Reptiles levels 2–3 |
| 66.3–65.5 | The **Deccan Traps** (India): huge lava flows, before and after the asteroid. | card "Volcanoes in India" |
| 66.0 | **The asteroid**: a rock about 10 km wide hits a shallow carbonate sea at **Chicxulub** (Yucatán, Mexico) and leaves a crater about 180 km wide. | pulse 2: the impact and the dark winter |
| 66.0 | **Tanis** (North Dakota): fish of a river with glass beads of the impact in their gills; scientists of **Uppsala University** read in their bones that the asteroid fell in **spring** (During et al. 2022). | fossil; card |
| 66–65 | The fern spike (ferns cover the burnt land first), the fungal spike, the first relatives of primates (**Purgatorius**, Montana) and the Danian limestone on the chalk (Stevns Klint; Limhamn in Malmö: to check). | the chain; fossil |

### 3.2 Pangaea breaks: the continents drift apart

- **Known:** the Atlantic opened from the middle (about 190–180 million years ago) to the south (about 130–110); Gondwana broke into South America, Africa, India, Antarctica and Australia; India sailed north. The plates still move: the Atlantic widens about 2–3 cm a year, as fast as a fingernail grows. Animals on the parts drifted apart in their evolution too: by the Late Cretaceous the dinosaurs of the north (tyrannosaurs, horned dinosaurs, duckbills) differ from those of the south (titanosaurs, abelisaurs, Spinosaurus).
- **The sea rose:** in the warm Cretaceous there was no ice on the poles and the sea floor spread fast, so the sea stood much higher than today (estimates from about 100 to about 250 m: Haq 2014; scientists differ) and flooded the low land: the Western Interior Seaway split North America; most of Europe was a sea of islands.
- **The game:** a land bridge floods at pulse 1 (a licence: the real rise took millions of years; the card says "in the game a week stands for a long time"). Drift rafts (9.3): animals really cross seas on floating trees (green iguanas reached Anguilla in 1995 on a raft of logs after a hurricane: Censky et al. 1998); it is how monkeys and rodents later reached South America. A licence: no Mesozoic raft is known; the card says the rafts are a modern observation.

### 3.3 The Jurassic giants

- **Known:** sauropods (Brachiosaurus, Diplodocus, Argentinosaurus) were the biggest land animals ever: Argentinosaurus maybe 30–35 m and 65–80 tonnes (estimates from a few bones; scientists argue). Air sacs in their bones (as in birds) made them lighter and helped breathing; they laid many small eggs; they swallowed leaves whole. **Stegosaurus** (plates and a spiked tail) and **Ankylosaurus** (armour and a club tail) were armoured plant eaters; **Allosaurus** was the Jurassic's big hunter.
- **Debated:** how a sauropod held its neck; whether Diplodocus cracked its tail like a whip (Myhrvold and Currie 1997 said supersonic, Conti et al. 2022 say not); the true sizes.
- **The game:** the Reptiles' level 5 line, Health over 200; the card "The biggest land animals ever"; a dead sauropod is a carcass on the map (the land's "whale fall").

### 3.4 Feathers and the first birds

- **Known:** Archaeopteryx (1861) had feathered wings and teeth and a long bony tail: Thomas Huxley used it to argue that birds came from reptiles. Since **Sinosauropteryx** (1996) dozens of feathered dinosaurs have been found, most in Liaoning; the colours of some are known from their **melanosomes** (tiny pigment bags of melanin): Sinosauropteryx was ginger with a striped tail and a "bandit mask" (Zhang et al. 2010; Smithwick et al. 2017), Anchiornis black and white with a red crest (Li et al. 2010). Birds are living dinosaurs. After the asteroid **only ground birds survived**, because the forests were gone (Field et al. 2018); beaked birds that ate seeds did better (Larson et al. 2016).
- **Debated:** whether all dinosaurs had some fuzz (Kulindadromeus, a plant eater with filaments, 2014) or only the bird side; what the first feathers were for (warmth, show, then flight); whether Tyrannosaurus had feathers (skin patches show scales: Bell et al. 2017).
- **The game:** the Reptiles' level 2 is Archaeopteryx (`fly`) → Asteriornis (`fly`, 🌑 "eats seeds, nests on the ground"). Cards "Feathers before flight", "Birds are dinosaurs", "The colours of a dinosaur" (melanin, the blueprint of 7.5).

### 3.5 Flowers and the insects that visit them

- **Known:** flowering plants (angiosperms) appear in the Early Cretaceous and spread fast from about 125 to 80 million years ago (the "Cretaceous Terrestrial Revolution": Lloyd et al. 2008). Before them, insects already visited the cones of seed plants for sugar drops (Kalligramma, scorpionflies) and beetles carried cycad pollen (Peris et al. 2017, Spanish amber). Flowers pay insects with **nectar** (sugar water) and pollen; bees, ants, butterflies' ancestors and many beetles grew with them. **Swedish science:** Else Marie Friis (Swedish Museum of Natural History) studies tiny charred Cretaceous flowers, some of the first found at Åsen in Skåne (to check).
- **Debated:** where flowers came from (Darwin's "abominable mystery" is still open); whether Archaefructus is one of the first or a later water plant; which fossil is the oldest bee. Grass already grew in India: its silica bits were found in titanosaur dung (Prasad et al. 2005).
- **The game:** Archaefructus and Magnolia (Flora), Kalligramma and the bee (Arthropods), the sucrose blueprint (nectar) and the card pair "Insects and flowers grew up together".

### 3.6 The Cretaceous greenhouse and the chalk seas

- **Known:** the Cretaceous was warm: no ice caps, forests near the poles, CO₂ maybe 2–6 times today's (Foster et al. 2017). Warm shallow seas covered the continents; coccolithophores (Microworld, chapter 4) grew in such numbers that their plates made **chalk** (calcium carbonate, CaCO₃: the blackboard chalk of old was this). Reefs were built by **rudists** (clams shaped like cups), not by corals. Mosasaurs (sea lizards, relatives of monitor lizards), plesiosaurs, sharks, giant turtles and ammonites lived there. **Swedish science:** Johan Lindgren (Lund University) showed with colleagues that mosasaurs had a tail fin like a shark's and were dark on top (melanin in their skin: Lindgren et al. 2010, 2014).
- **Debated:** how much CO₂; how the ocean events (OAE 1a, OAE 2) started (volcanoes under the sea, many think).
- **The game:** the Chalk Sea (Chalk Ooze: +15 C), the Reef Shelf of rudists, the Sea Dwellers' line, the Microworld's coccolith bloom, cards "Creta means chalk", "Chalk is made of algae" (a piece of chalk in vinegar: chapter 4's experiment again), "Reefs of clams".

### 3.7 The asteroid and the Deccan Traps

- **Known:** in 1980 Luis and Walter Alvarez and colleagues found far too much **iridium** (a metal rare on Earth and common in asteroids) in a thin clay layer at the end of the Cretaceous in Italy, Denmark (Stevns Klint) and New Zealand. The crater was found under Yucatán (geologists of the oil company Pemex in the 1970s–80s; Hildebrand et al. 1991): **Chicxulub**, about 180 km wide, from a rock about 10 km wide (estimates differ), 66.0 million years ago. Glass beads (spherules) and **shocked quartz** fell over the whole world; a huge tsunami crossed the Gulf of Mexico. The rock it hit was rich in sulfur (gypsum) and carbonate.
- **What killed:** dust, soot from fires and sulfur in the air darkened and cooled the Earth for months to a few years (models: Brugger et al. 2017; Senel et al. 2023 think fine rock dust mattered most; others soot: Lyons et al. 2020). **Photosynthesis stopped** on land and in the sea; the food chains that started with living plants and plankton collapsed. Chains that started with dead things (rivers and lakes full of fallen leaves, the sea floor) held better (Sheehan and Fastovsky 1992: most river and lake animals of Montana survived, most land animals did not). About three of every four kinds died out (estimates differ), among them all non-bird dinosaurs, pterosaurs, mosasaurs and plesiosaurs, ammonites and belemnites, and most kinds of coccolithophores and floating forams.
- **Debated:** how long the dark lasted and how cold it got; whether wildfires burned the whole world (Robertson et al. 2013) or only parts; and the **Deccan Traps**: huge lava flows in India at the same time. Most scientists think the asteroid was the main cause (Schulte et al. 2010; Hull et al. 2020); some think the volcanoes had already weakened life (Keller), and the dating of the lava pulses is argued (Schoene et al. 2019; Sprain et al. 2019).
- **The game:** the impact (pulse 2: the Reef Shelf where it falls dies, Light 5 %), the dark week, the dark winter (🌑). The picture chain says "Most scientists think …"; the card "Volcanoes in India" says the other side.

### 3.8 Who lived through the dark

- **Survivors:** eaters of dead things (bacteria, fungi: the "fungal spike", Vajda and McLoughlin 2004; termites; scavengers); seeds and spores in the soil (the **fern spike**: ferns covered the land first, Vajda et al. 2001 in New Zealand; Tschudy et al. 1984 in North America); resting stages (diatoms, dinoflagellate cysts, crustacean eggs); small animals in burrows (mammals, lizards, snakes); cold-blooded animals of rivers that can wait months for food (crocodiles, turtles, sturgeons and gars, frogs); ground birds that ate seeds; the deep sea (it was dark already and lives on what falls from above); the nautilus (its eggs hatch slowly, deep down) while the ammonites (whose babies floated in the plankton) died (Kruta et al. 2011).
- **Mammals:** before the asteroid they were small and active at night (Maor et al. 2017); after it they grew fast and many came out in the day. Purgatorius, a relative of primates, lived within about 100,000 years after it.
- **The game:** the `darkWhy` reasons of decision 10, and the cards "Who lived through the dark", "The fern spike", "Mammals came out at night".

### 3.9 Sweden in the age of dinosaurs

| Place or person | What | Confidence |
|---|---|---|
| **Korsaröd**, near Höör (Skåne) | the royal fern *Osmunda pulchella*, about 180 million years, buried by a volcanic mudflow, with nuclei and chromosomes (Bomfleur, McLoughlin and Vajda 2014, Science; Bomfleur, Grimm and McLoughlin 2015). Its living relatives: the royal fern (*kungsbräken*) of the Swedish west coast (to check) and the cinnamon fern | sure (the place, the paper); the living Swedish fern: to check |
| **The volcanoes of central Skåne** | about a hundred old volcanic necks from the Jurassic (to check the number and ages) | to check |
| **Höganäs, Bjuv** | coal and plants of the Early Jurassic; dinosaur footprints (chapter 4's fossil) | sure (chapter 4 checked) |
| **Ivö Klack, Åsen** (the Kristianstad basin) | a Cretaceous sea round granite islands (about 80 million years): *Tylosaurus ivoensis* (Persson 1963; Lindgren and Siverson 2002), plesiosaurs, sharks (Mikael Siverson), belemnites, oysters; sea birds (to check) | sure for the mosasaur |
| **Sweden's only dinosaurs** | teeth and bones of a small horned dinosaur (a leptoceratopsid, Lindgren et al. 2007: the first horned dinosaur of Europe) and a theropod's shin bone (2016), from the Kristianstad basin | sure for 2007; the 2016 find: to check |
| **Åsen's flowers** | tiny charred flowers of the Late Cretaceous (Friis and Skarby 1981, Nature: *Scandianthus*) | to check |
| **Stevns Klint, Møns Klint** (Denmark, seen from Skåne) | the chalk and the clay with the iridium of the asteroid (Stevns: UNESCO, and one of the three places of Alvarez et al. 1980) | sure (to check that Alvarez used Stevns) |
| **Limhamn** (Malmö) | the limestone quarry: the sea floor of the first million years after the asteroid (the Danian) | to check |
| **Belemnites** | Swedish folk names *vätteljus* ("elf candles") or *åskviggar* ("thunderbolts") | to check |
| **Mareld** | the blue light of the Swedish sea in late summer: dinoflagellates (Noctiluca and others) | sure |
| **Uppsala University** | Melanie During, Per Ahlberg and colleagues: the asteroid fell in spring (Tanis fish, During et al. 2022, Nature); Benjamin Kear: sea reptiles; Carl Wiman described *Euhelopus*, a Chinese sauropod, in 1929; its skeleton stands in the Museum of Evolution in Uppsala (to check) | sure for During 2022; Euhelopus: to check |
| **Lund University** | Johan Lindgren: mosasaur tail fins, dark skin from melanin (2010, 2014, 2018) | sure |
| **Swedish Museum of Natural History** (Stockholm) | Vivi Vajda: the fern spike (2001), the fungal spike (2004), the Korsaröd fern (2014); Else Marie Friis: Cretaceous flowers | sure |
| **Siljan** (Dalarna) | Sweden's own big crater: about 380 million years old, about 50 km wide, the biggest known in Europe; Chicxulub is about four times wider | sure (to check the sizes) |
| **NordGen** (Alnarp, Skåne) | runs the seed vault on Svalbard: seeds kept for a dark day, as the soil kept them in the dark winter | to check |

## 4. From chapter 4 to chapter 5

- **Unlocking.** Chapter 5 opens on the Earth screen when chapter 4 is passed with ★ by any kingdom. The cheat `Shift+5` starts it at once. The Earth screen's locked card (`ERAS[4]`: "Age of Dinosaurs", 💥, "the continents") becomes a real one, with a teaser before it: "Jurassic – Cretaceous: giants, feathers and the first flowers".
- **The start card** puts the decision first, as chapter 4 does, with the five kingdom cards (13b's row). The kingdom that last won chapter 4 is pre-selected.
- **The intro** (three sentences): "The volcanoes are quiet and the dinosaurs are everywhere. Pangaea is breaking apart, and warm seas cover the land. Far away, a rock from space is already on its way." The survivor line of chapter 4 as chapter 4 has it ("Your Clevosaurus held on in the Red Desert. Their far descendants are here.").
- **Legacy by the best stars of chapter 4** (any kingdom), the same steps as `LEGACY_STARS`: ★ the Leader starts at level 3; ★★ and +50 % starting atoms; ★★★ and chapter 4's Master molecule, **vitamin D**, in the store (`legacy.mol: 'vitaminD'`).
- **Known molecules:** glucose, glycine, the DNA link, water, cellulose, lignin, starch and **wax** (`legacy: { from: 4, known: [...] }`): the Meadow up to level 5 (the Cycad Garden) and Roots need no assembly.
- **The start** (Medium): 90 C, **30 N**, 6 P, 35 Sugar, 30 Protein, 2 DNA (decision 16); Colony Centre 1, the Algae Garden 1, the Plant Meadow 1, the Protein Factory 1, Nests 1–2; the Incubator open at Colony Centre 1 for 60 C (`prices`, chapter 4's); a Leader of level 2 with 20 creatures of level 1 and 8 of level 2. The capital's tile is in the Delta, which is of both realms (as chapter 4's rift).

## 5. The world of chapter 5

### 5.1 Conditions

| Condition | Icon | Id | Kind | What it means | Who tolerates it |
|---|---|---|---|---|---|
| Water | 💧 | `water` | realm, hard | as chapters 2–4 | gills |
| Land | 🐾 | `land` | realm, hard | as chapters 2–4 | lungs, roots |
| Dry | ☀ | `drought` | soft | the Gondwana Plain | every Reptile (Scales); Water Saving |
| Cold | ❄ | `cold` | soft | the polar biomes: no ice, but long dark winters | Cold Tolerance |
| Depth | ⬇ | `depth` | soft | as before | Deep Dwelling |
| Stagnant water | ◌ | `stagnant` | soft | rivers and the delta's backwaters | Thrifty Breathing |
| Acidic water | ⚗ | `acid` | soft | not in chapter 5 | — |
| **Dark** (new) | 🌑 | `dark` | soft | **only at the end**: no light reaches the ground or the sea's surface; nothing makes fresh food | creatures with `dark` in `tol`: eaters of dead things, seeds, spores, resting eggs and cysts, burrowers, waiters (`darkWhy`, decision 10). **No adaptation gives it.** |

- **🌑 is a condition like ❄**, read by the same code (`habitat.js`, the survival counter, the threat card, the result). Its only special: it has **no adaptation** (`CONDITIONS.dark.adaptation` is null), so the creature card says why it tolerates it ("🌑 eats dead things") and the threat card says who can ("Only creatures that eat dead things, wait as seeds, spores or eggs, or hide underground live on here."). The icon is a dark disc with a thin bright rim, drawn by the icon system (never the ☀ of Dry).
- **No ⚗** in chapter 5 (Acid Resistance stays a variant of some forms; it helps nowhere here, and `data-check` does not ask it).
- **Light** is not a condition but a planet number (9.1).

### 5.2 Biomes

| Biome | Id | Letter | Realm | Conditions | Move | Light | Water a day (land) | What it gives | After pulse 1 | After the impact | After the dark winter (the end) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **Delta** | `delta` | E | both | — | 1.25 | much | free (`nearWater`) | Delta Mud (N, P), Swamp Cypress Litter (C); the capital; Hell Creek | no change | no change | **🌑** |
| **Conifer Forest** | `conifer5` | F | land | 🐾 | 1.25 | much | 4 | Dung Field (N, P), Conifer Litter (C); sauropod country (Morrison); the Master's lair | no change | no change | **🐾 🌑** |
| **Polar Forest** | `polar5` | P | land | 🐾 ❄ | 1.5 | medium | 4 | the Jehol bed; polar dinosaurs | no change | no change | **🐾 ❄ 🌑** |
| **Gondwana Plain** | `gondwana` | G | land | 🐾 ☀ | 1.5 | much | 2 | Weathered Rock (P); titanosaur nests; sucrose | no change (now cut off) | no change | **🐾 ☀ 🌑** |
| **Lowland** | `lowland` | L | land | 🐾 | 1 | much | 4 | the land bridge; a site | **💧**: the High Sea floods it | no change | **💧 🌑** |
| **Chalk Sea** | `chalkSea` | S | water | 💧 | 1 | much | — | Chalk Ooze (C); mosasaurs; Skåne's sea | no change | no change | **💧 🌑** |
| **Polar Sea** | `polarSea` | Q | water | 💧 ❄ | 1 | medium | — | Polar Upwelling (N, P) | no change | no change | **💧 ❄ 🌑** |
| **Reef Shelf** | `shelf5` | R | water | 💧 | 1.25 | much | — | Rudist Reef (C); the richest sea | no change | **dies**: the asteroid falls here (`deadPassable`) | dead |
| **Deep Ocean** | `deep5` | D | water | 💧 ⬇ | 1.5 | none | — | Phosphorite (P); the young Atlantic | no change | no change | **no change**: it was dark already |
| River | `river` | ~ | water | 💧 ◌ | 0.75 | — | near water | the water road into the forest; `noSite` | — | — | — |
| Ford | `ford` | = | both | — | 1 | — | near water | as chapter 2; `noSite` | — | — | — |
| Rocks | `rock` | # | — | impassable | — | — | — | the ridge | — | — | — |

(The Delta has no condition: it is a meeting place like chapter 4's rift, and both realms stand there.)

- **The tension:** the Delta is home, rich, and safe until the end, where it needs 🌑 creatures in its garrison. The Reef Shelf is the richest sea and dies at the impact. The Lowland is the way south now and a sea later: a land settlement there drowns, water creatures get a new home. The Gondwana Plain is the dry far south, open only before pulse 1 (or by raft). The Deep is the one biome the dark does not touch, and the hardest to reach.
- **After the end life can remain in eight biomes:** Delta, Conifer Forest, Polar Forest, Gondwana Plain, Lowland, Chalk Sea, Polar Sea, Deep Ocean. Five of them are on the home side without crossing (Delta, Conifer, Polar Forest, Chalk Sea, Polar Sea).
- **Data rule** (`data-check`, the 12a way: a biome counts if a form lives in its final conditions and in its conditions at some stage before the end): every kingdom reaches at least K + 1 = 4 of the eight, from native conditions plus one environment variant per form, **and at least three of them on the home side** (the 13g lesson).

| Kingdom | Delta → 🌑 | Conifer 🐾 🌑 | Polar F. 🐾 ❄ 🌑 | Gondwana 🐾 ☀ 🌑 | Lowland 🐾 → 💧 🌑 | Chalk Sea 💧 🌑 | Polar Sea 💧 ❄ 🌑 | Deep 💧 ⬇ | Reachable (home side) |
|---|---|---|---|---|---|---|---|---|---|
| Reptiles | Oryctodromeus, Asteriornis | the same | the same + Cold Tolerance | the same (☀: Scales) | — | — | — | — | 4 (3) |
| Sea Dwellers | the sturgeon | — | — | — | the sturgeon | the sturgeon | the sturgeon + Cold Tolerance | Eutrephoceras | 5 (3) |
| Arthropods | Triops; the termite mound, the ant colony | termites, ants | termites + Cold Tolerance | the ant colony | Triops | Triops | — | the crab + Deep Dwelling | 7 (4) |
| Microworld | bacterium, Nostoc, the mould | Nostoc, the mould | Nostoc + Cold Tolerance | Nostoc | bacterium, diatom | diatom, dinoflagellate | diatom + Cold Tolerance | — | 7 (5) |
| Flora | the ferns | the ferns | Tempskya + Cold Tolerance | — | Archaefructus | Archaefructus | — | — | 5 (4) |

The Microworld and the Arthropods reach the most, as in life (microbes and insects were the great survivors); their guards and prices balance it (13g's way, `nFor`).

### 5.3 The goal, K and the stars

- **Passed:** after the dark winter life remains in at least K biomes (Explorer 2, Scientist 3, Expert 3). No land rule.
- **The capital counts** (`capitalCounts`, chapter 2's flag): it counts for the Delta when `SETTLE_MIN` creatures of its garrison live in 🌑. A town (the Town Hall) is a second home as before; it is useful on the far side.
- **Stars:** ★ passed; ★★ K + 1 biomes; ★★★ the Jehol fossil bed dug or the Great Tyrannosaurus beaten (before it starves, three days after the impact).
- **The most likely tip of a loss** (`capitalTip`): "In the dark your home kept only creatures that need fresh food. Put {n} that eat dead things, sleep as seeds or eggs, or hide underground into its garrison."

## 6. Kingdoms and creatures of chapter 5

### 6.1 What changes for all kingdoms

- **A line per chapter** (`KINGDOMS[k].lines[5]`), the era rule `[201, 66]` (or `kinEra`), five levels with a base and a developed form, one environment and one combat variant each (developed forms only).
- **🌑 in the data** (decision 10): a creature that lives in the dark has `dark` in `tol` and a `darkWhy`: `'deadEater'`, `'seed'`, `'spore'`, `'egg'`, `'cyst'`, `'burrow'`, `'nest'` or `'waits'`. The card's tolerance chip says it ("🌑 eats dead things", "🌑 its seeds wait in the soil"). `data-check`: every link D creature of chapter 5 has `dark`; a level 3–5 creature has it only with `deadEater`, `nest` or `waits`; every kingdom has a 🌑 form at level 1 or 2. Reused units get `dark` (the bacterium, Triops): no biome of chapters 1–4 has 🌑, so nothing changes there.
- **Planet O₂:** `o2Need: { 4: 22, 5: 23 }`; Microworld and Flora have no threshold.
- **No new adaptation, no new battle trait** (13d's finding: the old traits are enough). Used: `fly`, `crush`, `fast`, `tough`, `spines`, `pierce`, `jet`, `rollUp`, `doubleStrike`, `lunge`, `venom`, `decomposer`, `immobile`, `regrow`, `resinHeal`, `fallingTrunk`, `shooter`, `fixNitrogen`, `spawnBacteria`.
- **Kingdom traits** stay (the Reptiles' Scales ☀, Flora's Nests that make Sugar — × Light now, 9.1).

### 6.2 Reptiles: the dinosaurs

| Lvl | Base → developed | Realm | Link | Tolerates | O₂ | Feature | Variant: environment / combat |
|---|---|---|---|---|---|---|---|
| 1 | **Heterodontosaurus** (a small plant eater with fangs, South Africa) → **Oryctodromeus** (found in its burrow with two young) | 🐾 | 2 | ☀ → ☀ 🌑 (burrow) | — | fast → tough | Cold Tolerance / Camouflage |
| 2 | **Archaeopteryx** (feathers, teeth and a bony tail) → **Asteriornis** (the "Wonderchicken", a ground bird of 66.7 million years) | 🐾 | 3 → 2 | ☀ → ☀ 🌑 (eats seeds, nests on the ground) | — | `fly` → `fly`, tough | Cold Tolerance / Keen Eyes |
| 3 | **Stegosaurus** (plates and a spiked tail) → **Ankylosaurus** (armour and a club tail) | 🐾 | 2 | ☀ | — | spines → crushing club, tough | Cold Tolerance (Alaska's armoured dinosaurs) / Spines |
| 4 | **Allosaurus** (the Jurassic's big hunter) → **Giganotosaurus** (as long as Tyrannosaurus, Argentina) | 🐾 | 4 | ☀ | 22 % | fast → crushing bite, fast | Cold Tolerance / Keen Eyes |
| 5 | **Brachiosaurus** (the giraffe-necked sauropod) → **Argentinosaurus** (maybe the biggest land animal ever) | 🐾 | 2 | ☀ | 23 % | tough, huge Health → and crush (it treads) | Cold Tolerance / Spines (titanosaurs had bony plates in the skin) |

- **Play style** as chapter 4: strong and expensive. New: the line's two 🌑 forms are its smallest; a careful Reptile player keeps a garrison of burrowers and ground birds while the giants fight.
- **Silhouettes (new):** small ornithopod, Archaeopteryx (wings with claws, long tail), ground bird, stegosaur, ankylosaur, big theropod (reuse chapter 4's with a bigger head), sauropod (long neck, 1.4 × hex); wild: ceratopsian, hadrosaur, raptor, pterosaur with a crest (reuse chapter 4's pterosaur), Spinosaurus (sail), Tyrannosaurus (the Master).

### 6.3 Sea Dwellers: chalk seas and sea reptiles

| Lvl | Base → developed | Realm | Link | Body | Tolerates | O₂ | Feature | Variant: environment / combat |
|---|---|---|---|---|---|---|---|---|
| 1 | **Leptolepis** (a small fish of Solnhofen, an early teleost) → **Sturgeon** (`kinEra`: Hell Creek and Tanis had sturgeons; it eats from the bottom mud) | 💧 | 2 → 3 | neutral | — → ◌ 🌑 (waits) | — | fast → tough (bony plates) | Cold Tolerance / Camouflage |
| 2 | **Dactylioceras** (an ammonite of the Jurassic, common on English beaches) → **Eutrephoceras** (a nautilus that lived through the asteroid) | 💧 | 3 | limestone | — → ⬇ | — | `jet` → `jet`, tough | Thrifty Breathing / Camouflage |
| 3 | **Santanachelys** (one of the first sea turtles, salt glands) → **Archelon** (a sea turtle 4 m long) | 💧🐾 | 3 | neutral | — | — | rolls up (pulls in its head) → and tough | Cold Tolerance / Spines |
| 4 | **Plesiosaurus** (Mary Anning's, 1823) → **Elasmosaurus** (a neck of 72 bones; Cope first put its head on the tail) | 💧 | 4 | neutral | — | 22 % | fast → `pierce` (the neck reaches two hexes) | Cold Tolerance / Camouflage |
| 5 | **Tylosaurus** (a mosasaur; *T. ivoensis* lived in Skåne's sea) → **Mosasaurus** (the "great animal of Maastricht") | 💧 | 4 | neutral | — | 23 % | fast → crushing bite | Cold Tolerance / Keen Eyes |

Play style: the sea is huge and connected all chapter. Its survivors are the sturgeon (the river and the chalk sea) and the nautilus (the deep). The card "Sea Dwellers: fish, shells and reptiles of the sea" says the mosasaur is a lizard and the turtle a reptile ("a team of where you live", chapter 4's open question).

### 6.4 Arthropods: pollinators and colonies

| Lvl | Base → developed | Realm | Link | Tolerates | O₂ | Feature | Variant: environment / combat |
|---|---|---|---|---|---|---|---|
| 1 | **Eosestheria** (a clam shrimp of the Jehol lakes) → **Triops** (reused; `dark` added) | 💧 | 2 | ◌ ☀ → ◌ ☀ 🌑 (eggs wait in dry mud) | — | rolls up → and tough | (Triops' own: Acid Resistance / Spines) |
| 2 | **Kalligramma** (a Jurassic lacewing with eyespots like a butterfly's) → **Stingless bee** (an early bee in amber; which is the oldest, scientists argue) | 🐾 | 2 | — → ☀ | — | `fly` → `fly`, fast | Water Saving / Venom (bees that bite with a burning spit: to check) |
| 3 | **Mesolimulus** (a horseshoe crab of Solnhofen: the "death march") → **Callichimaera** (a strange swimming crab of 95 million years) | 💧🐾 → 💧 | 3 | ◌ | — | rolls up → crushing claws | Deep Dwelling / Spines |
| 4 | **A Jurassic giant water bug** (to check the genus: Mesobelostomum?) → **Lethocerus** (`kinEra`: a water bug 12 cm long that catches fish and frogs) | 💧 | 4 | ◌ | 22 % | `fly` (they fly between ponds) → `fly`, venom (its spit digests prey) | Cold Tolerance / Keen Eyes |
| 5 | **Termite mound** (Cretaceous termites eat dead wood) → **Ant colony** (*Sphecomyrma*, the first known ants) | 🐾 | D → 3 | 🌑 (eats dead things) → ☀ 🌑 (a nest underground) | 23 % | rooted (`immobile`), tough, decomposer → rooted, venom (formic acid), tough | Cold Tolerance / Spines |

Play style: the cheap kingdom of many stacks; new is the **colony** at level 5: a rooted stack like Flora's trees ("one colony, a million small bodies"), which makes the Arthropods the best land survivors of the dark at the top of the line. Formic acid links to chapter 1's blueprint.

### 6.5 Microworld and fungi: chalk, glass and the survivors

| Lvl | Base → developed | Realm | Link | Body | Tolerates | Feature | Variant: environment / combat |
|---|---|---|---|---|---|---|---|
| 1 | Bacterium (reused; `dark` added: link D) → **Nostoc** (a cyanobacterium with nitrogen cells, `kinEra`) | 💧 → 💧🐾 | D → 1 | neutral | ◌ 🌑 → ☀ 🌑 (resting cells) | cheap → `fixNitrogen` (the 13g lesson: N) | Cold Tolerance / Camouflage |
| 2 | Coccolithophore (chapter 4's, reused as the base) → **Diatom** (a cell in a box of glass, SiO₂; from the Cretaceous) | 💧 | 1 | limestone → neutral | — → 🌑 (resting spores) | tough → tough | Cold Tolerance / Spines |
| 3 | Root-web fungus (chapter 4's, reused as the base) → **Decomposer mould** (the "fungal spike" after the asteroid) | 🐾 | D | neutral | ❄ → 🌑 (eats dead things) | `waterRoots` → `decomposer` | Cold Tolerance / Acid Secretion |
| 4 | Paramecium (reused) → **Dinoflagellate** (the Swedish *mareld*: it glows when the sea moves; its cysts sleep in the mud) | 💧 | 2 | neutral | — → 🌑 (cysts) | shooter → shooter (flashes of light) | Cold Tolerance / Camouflage |
| 5 | Cyanobacterial mat (reused) → **Coccolith bloom** (a white sea seen from space; the chalk) | 💧 | 1 | limestone | ◌ → — | as chapter 1 → rooted, sends out coccolithophores in the first rounds (`spawnBacteria` with a unit), +1 Sugar a night in a Leader's army (× Light) | Cold Tolerance / Limestone Shell |

The lesson in one line: **the coccolith bloom dies in the dark, the diatom and the dinoflagellate sleep through it** (Kitchell et al. 1986; Bown 2005).

### 6.6 Flora: ferns, monkey puzzles and the first flowers

| Lvl | Base → developed | Realm | Link | Tolerates | Feature | Variant: environment / combat |
|---|---|---|---|---|---|---|
| 1 | **Korsaröd royal fern** (*Osmunda pulchella*, Skåne, 180 million years) → **Tempskya** (a Cretaceous fern with a false trunk of roots) | 🐾 | 1 | 🌑 (spores) | `regrow` → `regrow`, tough | Cold Tolerance / Thick Bark |
| 2 | **Williamsonia** (a bennettite: a cycad-like plant with flower-like cones that insects visited) → **Archaefructus** (one of the first flowers, a water plant) | 🐾 → 💧🐾 | 1 | ☀ → 🌑 (seeds) | rooted → `regrow` | Cold Tolerance / Thick Bark |
| 3 | **Monkey puzzle** (Araucaria, `kinEra`: sharp leaves against sauropods) → **Wollemi pine** (found alive in 1994 in Australia) | 🐾 | 2 | — → ☀ | rooted, spines → rooted, resin heals | Cold Tolerance / Spines |
| 4 | **Archaeanthus** (an early magnolia relative, Kansas, 98 million years) → **Magnolia** (`kinEra`: beetles pollinated it before bees existed) | 🐾 | 2 | — | rooted, tough → rooted, seed shots | Cold Tolerance / Thick Bark |
| 5 | **Dawn redwood** (Metasequoia: known from fossils before it was found alive in China in the 1940s) → **Sequoia** (`kinEra`) | 🐾 | 3 | ❄ → — | rooted, tough → rooted, falling trunk | Cold Tolerance / Thick Bark |

Play style: as chapters 3–4. The dark hits Flora hardest in the economy (its Nests make no Sugar), and its survivors are its two smallest: the fern spike and the seeds of the first flowers.

### 6.7 Wild creatures and the Master of the Era

- **Land:** Compsognathus (tier 1, kin Reptiles), Mesodma (tier 1, 🌑 burrow), Confuciusornis (tier 2, `fly`, kin Reptiles), Leptoceratops (tier 2, Skåne's horned dinosaur, kin Reptiles), Rhamphorhynchus (tier 2, `fly`), Repenomamus (tier 3, 🌑 burrow), Velociraptor (tier 3, `fast`, kin Reptiles; the hunter), Triceratops (tier 3, `pierce`, tough; kin Reptiles), Edmontosaurus (tier 3, kin Reptiles), Maiasaura (tier 3, the dwelling's), Spinosaurus (tier 4, 💧🐾), Quetzalcoatlus (tier 4, `fly`; the flying hunter).
- **Water:** Hoploscaphites (tier 2, an ammonite with a hook-shaped shell, kin Sea; the dwelling's), Hesperornis (tier 2, 💧🐾, a diving bird with teeth), Stenopterygius (tier 2, an ichthyosaur), Pteranodon (tier 3, 💧🐾 `fly`), Cretoxyrhina (tier 3, the "Ginsu shark", `fast`), Squalicorax (tier 3, a scavenger shark, link D, 🌑), Hybodus (reused, tier 3), Deinosuchus (tier 3, 💧🐾 ◌ 🌑 "waits", crush: crocodiles lived through), Liopleurodon (tier 4, a pliosaur).
- **The Master of the Era: the Great Tyrannosaurus** (`greatTyrannosaurus`, boss, 🐾 ☀, crush and `lunge`): "The Master of the Era: the king of the Hell Creek delta, with the strongest bite of any land animal known. It lived until the very end." It starves on the third day after the impact (9.2): "★★★ by the Master: before day 46".

### 6.8 Draft numbers (the style of `data/units.js`)

Only new units. Reused units keep their data (the bacterium and Triops get `dark`; the coccolithophore, the root-web fungus, Paramecium, the mat, Hybodus); each one's `era` overlaps `[201, 66]` or has `kinEra`. The Reptiles are about 10 % above the template and cost more; each developed form costs × `DEV_COST_MULT`. The compact lines leave out the fields every unit has (as chapter 4's 6.7).

```js
  // ───────────── Reptiles, chapter 5: the dinosaurs ─────────────
  heterodontosaurus: { tier: 1, form: 'base', era: [201, 190], link: 2, tol: ['land', 'drought'], att: 4, def: 3, dmg: [1, 2], hp: 6, speed: 7, growth: 11, cost: { protein: 1.5, sugar: 1 }, traits: ['fast'], shape: 'smallOrnithopod',
    fact: 'A small plant eater from South Africa with fangs in its beak. Scientists still argue what the fangs were for.' },
  oryctodromeus: { tier: 1, form: 'dev', base: 'heterodontosaurus', rel: 'group', era: [96, 94], link: 2, tol: ['land', 'drought', 'dark'], darkWhy: 'burrow', att: 5, def: 4, dmg: [1, 3], hp: 8, speed: 6, growth: 11, cost: { protein: 1.95, sugar: 1.3 }, traits: ['tough'], shape: 'smallOrnithopod',
    variants: { env: 'coldTolerance', combat: 'camouflage' }, fact: 'A dinosaur that dug burrows. One was found inside its burrow with two young.' },
  archaeopteryx: { tier: 2, form: 'base', era: [151, 149], link: 3, tol: ['land', 'drought'], att: 6, def: 5, dmg: [2, 4], hp: 13, speed: 7, growth: 8, cost: { protein: 2.5, sugar: 2.5 }, traits: ['fly'], shape: 'archaeopteryx',
    fact: 'Feathered wings, but also teeth and a long bony tail: half bird, half dinosaur. Found in Germany in 1861.' },
  asteriornis: { tier: 2, form: 'dev', base: 'archaeopteryx', rel: 'group', era: [67, 66], link: 2, tol: ['land', 'drought', 'dark'], darkWhy: 'seed', att: 7, def: 6, dmg: [3, 5], hp: 16, speed: 8, growth: 8, cost: { protein: 3.25, sugar: 3.25 }, traits: ['fly', 'tough'], shape: 'groundBird',
    variants: { env: 'coldTolerance', combat: 'keenEyes' }, fact: 'The "Wonderchicken": a small ground bird that lived just before the asteroid, close to the ancestor of chickens and ducks.' },
  stegosaurus: { tier: 3, form: 'base', era: [155, 145], link: 2, tol: ['land', 'drought'], att: 8, def: 10, dmg: [4, 7], hp: 30, speed: 4, growth: 5, cost: { protein: 5, sugar: 4 }, traits: ['spines'], shape: 'stegosaur',
    fact: 'Big plates on its back and four spikes on its tail. Its brain was small for its size.' },
  ankylosaurus: { tier: 3, form: 'dev', base: 'stegosaurus', rel: 'group', era: [68, 66], link: 2, tol: ['land', 'drought'], att: 10, def: 13, dmg: [5, 9], hp: 38, speed: 4, growth: 5, cost: { protein: 6.5, sugar: 5.2 }, traits: ['crush', 'tough'], shape: 'ankylosaur',
    variants: { env: 'coldTolerance', combat: 'spines' }, fact: 'Armour of bone plates and a heavy club at the end of its tail.' },
  allosaurus: { tier: 4, form: 'base', era: [155, 145], link: 4, tol: ['land', 'drought'], o2: 22, att: 14, def: 11, dmg: [10, 16], hp: 62, speed: 7, growth: 3, cost: { protein: 12, sugar: 7 }, traits: ['fast'], shape: 'theropod',
    fact: 'The big hunter of the Jurassic, 9 m long. Bones of Stegosaurus with its bite marks are known.' },
  giganotosaurus: { tier: 4, form: 'dev', base: 'allosaurus', rel: 'relative', era: [99, 97], link: 4, tol: ['land', 'drought'], o2: 22, att: 17, def: 14, dmg: [12, 20], hp: 78, speed: 7, growth: 3, cost: { protein: 15.6, sugar: 9.1 }, traits: ['crush', 'fast'], shape: 'theropod',
    variants: { env: 'coldTolerance', combat: 'keenEyes' }, fact: 'A hunter from Argentina as long as Tyrannosaurus, with thin teeth like blades.' },
  brachiosaurus: { tier: 5, form: 'base', era: [154, 150], link: 2, tol: ['land', 'drought'], o2: 23, att: 17, def: 18, dmg: [20, 34], hp: 190, speed: 5, growth: 1, cost: { protein: 30, sugar: 18 }, traits: ['tough'], shape: 'sauropod',
    fact: 'Its front legs were longer than its back legs, so it held its head high, like a giraffe as tall as a house.' },
  argentinosaurus: { tier: 5, form: 'dev', base: 'brachiosaurus', rel: 'group', era: [97, 93], link: 2, tol: ['land', 'drought'], o2: 23, att: 20, def: 22, dmg: [24, 40], hp: 240, speed: 5, growth: 1, cost: { protein: 39, sugar: 23.4 }, traits: ['tough', 'crush'], shape: 'sauropod',
    variants: { env: 'coldTolerance', combat: 'spines' }, fact: 'Maybe the biggest land animal ever: 30–35 m long. Only a few bones are known, so scientists argue.' },

  // ───────────── Sea Dwellers, chapter 5 ─────────────
  leptolepis:      { tier: 1, form: 'base', era: [190, 145], link: 2, tol: ['water'], att: 3, def: 3, dmg: [1, 2], hp: 5, speed: 7, growth: 12, cost: { protein: 1, sugar: 1 }, traits: ['fast'], shape: 'fish' },
  sturgeon:        { tier: 1, form: 'dev', base: 'leptolepis', rel: 'group', era: [100, 0], kinEra: true, link: 3, tol: ['water', 'stagnant', 'dark'], darkWhy: 'waits', att: 4, def: 5, dmg: [1, 3], hp: 8, speed: 5, growth: 12, cost: { protein: 1.3, sugar: 1.3 }, traits: ['tough'], shape: 'sturgeon', variants: { env: 'coldTolerance', combat: 'camouflage' } },
  dactylioceras:   { tier: 2, form: 'base', era: [183, 178], link: 3, body: 'limestone', tol: ['water'], att: 5, def: 5, dmg: [2, 4], hp: 12, speed: 5, growth: 8, cost: { protein: 2, sugar: 2 }, traits: ['jet'], shape: 'ammonite' },
  eutrephoceras:   { tier: 2, form: 'dev', base: 'dactylioceras', rel: 'relative', era: [100, 30], link: 3, body: 'limestone', tol: ['water', 'depth'], att: 6, def: 7, dmg: [3, 5], hp: 15, speed: 5, growth: 8, cost: { protein: 2.6, sugar: 2.6 }, traits: ['jet', 'tough'], shape: 'nautilus', variants: { env: 'thriftyBreathing', combat: 'camouflage' } },
  santanachelys:   { tier: 3, form: 'base', era: [113, 110], link: 3, tol: ['water', 'land'], att: 7, def: 10, dmg: [3, 6], hp: 28, speed: 4, growth: 5, cost: { protein: 4, sugar: 3 }, traits: ['rollUp'], shape: 'seaTurtle' },
  archelon:        { tier: 3, form: 'dev', base: 'santanachelys', rel: 'relative', era: [80, 74], link: 3, tol: ['water', 'land'], att: 9, def: 12, dmg: [4, 8], hp: 36, speed: 5, growth: 5, cost: { protein: 5.2, sugar: 3.9 }, traits: ['rollUp', 'tough'], shape: 'seaTurtle', variants: { env: 'coldTolerance', combat: 'spines' } },
  plesiosaurus:    { tier: 4, form: 'base', era: [199, 175], link: 4, tol: ['water'], o2: 22, att: 11, def: 11, dmg: [8, 14], hp: 55, speed: 7, growth: 3, cost: { protein: 10, sugar: 6 }, traits: ['fast'], shape: 'plesiosaur' },
  elasmosaurus:    { tier: 4, form: 'dev', base: 'plesiosaurus', rel: 'relative', era: [81, 79], link: 4, tol: ['water'], o2: 22, att: 14, def: 13, dmg: [10, 17], hp: 69, speed: 6, growth: 3, cost: { protein: 13, sugar: 7.8 }, traits: ['pierce'], shape: 'plesiosaur', variants: { env: 'coldTolerance', combat: 'camouflage' } },
  tylosaurus:      { tier: 5, form: 'base', era: [88, 78], link: 4, tol: ['water'], o2: 23, att: 16, def: 15, dmg: [18, 30], hp: 140, speed: 8, growth: 1, cost: { protein: 25, sugar: 15 }, traits: ['fast'], shape: 'mosasaur' },
  mosasaurus:      { tier: 5, form: 'dev', base: 'tylosaurus', rel: 'relative', era: [82, 66], link: 4, tol: ['water'], o2: 23, att: 20, def: 19, dmg: [22, 37], hp: 175, speed: 8, growth: 1, cost: { protein: 32.5, sugar: 19.5 }, traits: ['crush'], shape: 'mosasaur', variants: { env: 'coldTolerance', combat: 'keenEyes' } },

  // ───────────── Arthropods, chapter 5 (Triops reused, with 'dark' and darkWhy 'egg') ─────────────
  eosestheria:     { tier: 1, form: 'base', era: [135, 120], link: 2, tol: ['water', 'stagnant', 'drought'], att: 3, def: 4, dmg: [1, 2], hp: 5, speed: 4, growth: 13, cost: { protein: 1, sugar: 1 }, traits: ['rollUp'], shape: 'clamShrimp' },
  kalligramma:     { tier: 2, form: 'base', era: [165, 125], link: 2, tol: ['land'], att: 5, def: 4, dmg: [2, 4], hp: 11, speed: 7, growth: 8, cost: { protein: 2, sugar: 2 }, traits: ['fly'], shape: 'lacewing' },
  stinglessBee:    { tier: 2, form: 'dev', base: 'kalligramma', rel: 'group', name: 'Stingless bee', era: [70, 0], kinEra: true, link: 2, tol: ['land', 'drought'], att: 6, def: 6, dmg: [3, 5], hp: 14, speed: 8, growth: 8, cost: { protein: 2.6, sugar: 2.6 }, traits: ['fly', 'fast'], shape: 'bee', variants: { env: 'waterSaving', combat: 'venom' } },
  mesolimulus:     { tier: 3, form: 'base', era: [155, 145], link: 3, tol: ['water', 'land', 'stagnant'], att: 7, def: 9, dmg: [4, 7], hp: 26, speed: 4, growth: 5, cost: { protein: 4, sugar: 3 }, traits: ['rollUp'], shape: 'horseshoeCrab' },
  callichimaera:   { tier: 3, form: 'dev', base: 'mesolimulus', rel: 'group', era: [96, 94], link: 3, tol: ['water', 'stagnant'], att: 10, def: 10, dmg: [5, 9], hp: 32, speed: 6, growth: 5, cost: { protein: 5.2, sugar: 3.9 }, traits: ['crush'], shape: 'crab', variants: { env: 'deepDwelling', combat: 'spines' } },
  waterBug:        { tier: 4, form: 'base', name: 'Jurassic water bug', era: [160, 140], link: 4, tol: ['water', 'stagnant'], o2: 22, att: 12, def: 10, dmg: [8, 14], hp: 52, speed: 6, growth: 3, cost: { protein: 10, sugar: 6 }, traits: ['fly'], shape: 'waterBug' },
  lethocerus:      { tier: 4, form: 'dev', base: 'waterBug', rel: 'relative', era: [100, 0], kinEra: true, link: 4, tol: ['water', 'stagnant'], o2: 22, att: 15, def: 13, dmg: [10, 17], hp: 66, speed: 6, growth: 3, cost: { protein: 13, sugar: 7.8 }, traits: ['fly', 'venom'], shape: 'waterBug', variants: { env: 'coldTolerance', combat: 'keenEyes' } },
  termiteMound:    { tier: 5, form: 'base', name: 'Termite mound', era: [130, 0], kinEra: true, link: 'D', tol: ['land', 'dark'], darkWhy: 'deadEater', o2: 23, att: 13, def: 19, dmg: [16, 26], hp: 160, speed: 0, growth: 1, cost: { protein: 25, sugar: 15 }, traits: ['immobile', 'tough', 'decomposer'], shape: 'termiteMound' },
  antColony:       { tier: 5, form: 'dev', base: 'termiteMound', rel: 'group', name: 'Ant colony', era: [100, 0], kinEra: true, link: 3, tol: ['land', 'drought', 'dark'], darkWhy: 'nest', o2: 23, att: 17, def: 23, dmg: [20, 32], hp: 200, speed: 0, growth: 1, cost: { protein: 32.5, sugar: 19.5 }, traits: ['immobile', 'venom', 'tough'], shape: 'antColony', variants: { env: 'coldTolerance', combat: 'spines' } },

  // ───────────── Microworld, chapter 5: the developed forms (the bases reused) — × 1.25 of the base, cost × DEV_COST_MULT ─────────────
  nostoc:          { tier: 1, form: 'dev', base: 'bacterium', rel: 'group', era: [2000, 0], kinEra: true, link: 1, tol: ['water', 'land', 'drought', 'dark'], darkWhy: 'cyst', traits: ['fixNitrogen'], shape: 'nostoc', variants: { env: 'coldTolerance', combat: 'camouflage' } },
  diatom:          { tier: 2, form: 'dev', base: 'coccolith', rel: 'group', era: [120, 0], kinEra: true, link: 1, body: 'neutral', tol: ['water', 'dark'], darkWhy: 'spore', traits: ['tough'], shape: 'diatom', variants: { env: 'coldTolerance', combat: 'spines' } },
  mould:           { tier: 3, form: 'dev', base: 'rootWeb', rel: 'group', name: 'Decomposer mould', era: [400, 0], kinEra: true, link: 'D', tol: ['land', 'dark'], darkWhy: 'deadEater', traits: ['decomposer'], shape: 'mould', variants: { env: 'coldTolerance', combat: 'acidSecretion' } },
  dinoflagellate:  { tier: 4, form: 'dev', base: 'paramecium', rel: 'group', era: [240, 0], kinEra: true, link: 2, tol: ['water', 'dark'], darkWhy: 'cyst', traits: ['shooter'], shots: 6, shotWord: 'flashes', shape: 'dinoflagellate', variants: { env: 'coldTolerance', combat: 'camouflage' } },
  coccolithBloom:  { tier: 5, form: 'dev', base: 'cyanoMat', rel: 'group', name: 'Coccolith bloom', era: [100, 0], kinEra: true, link: 1, body: 'limestone', tol: ['water'], traits: ['immobile', 'spawnBacteria'], spawn: 'coccolith', shape: 'bloom', variants: { env: 'coldTolerance', combat: 'limestoneShell' } },

  // ───────────── Flora, chapter 5 ─────────────
  osmundaPulchella:{ tier: 1, form: 'base', name: 'Korsaröd royal fern', era: [183, 178], link: 1, tol: ['land', 'dark'], darkWhy: 'spore', att: 3, def: 5, dmg: [1, 2], hp: 7, speed: 2, growth: 12, cost: { protein: 1, sugar: 1 }, traits: ['regrow'], shape: 'fern' },
  tempskya:        { tier: 1, form: 'dev', base: 'osmundaPulchella', rel: 'group', era: [125, 90], link: 1, tol: ['land', 'dark'], darkWhy: 'spore', att: 4, def: 6, dmg: [1, 3], hp: 9, speed: 2, growth: 12, cost: { protein: 1.3, sugar: 1.3 }, traits: ['regrow', 'tough'], shape: 'treeFern', variants: { env: 'coldTolerance', combat: 'thickBark' } },
  williamsonia:    { tier: 2, form: 'base', era: [190, 100], link: 1, tol: ['land', 'drought'], att: 4, def: 8, dmg: [2, 4], hp: 15, speed: 0, growth: 8, cost: { protein: 2, sugar: 2 }, traits: ['immobile'], shape: 'bennettite' },
  archaefructus:   { tier: 2, form: 'dev', base: 'williamsonia', rel: 'group', era: [125, 122], link: 1, tol: ['water', 'land', 'dark'], darkWhy: 'seed', att: 5, def: 9, dmg: [3, 5], hp: 17, speed: 2, growth: 8, cost: { protein: 2.6, sugar: 2.6 }, traits: ['regrow'], shape: 'waterFlower', variants: { env: 'coldTolerance', combat: 'thickBark' } },
  araucaria:       { tier: 3, form: 'base', name: 'Monkey puzzle', era: [200, 0], kinEra: true, link: 2, tol: ['land'], att: 7, def: 10, dmg: [3, 6], hp: 30, speed: 0, growth: 5, cost: { protein: 4, sugar: 3 }, traits: ['immobile', 'spines'], shape: 'araucaria' },
  wollemia:        { tier: 3, form: 'dev', base: 'araucaria', rel: 'relative', name: 'Wollemi pine', era: [90, 0], kinEra: true, link: 2, tol: ['land', 'drought'], att: 9, def: 12, dmg: [4, 8], hp: 37, speed: 0, growth: 5, cost: { protein: 5.2, sugar: 3.9 }, traits: ['immobile', 'resinHeal'], shape: 'araucaria', variants: { env: 'coldTolerance', combat: 'spines' } },
  archaeanthus:    { tier: 4, form: 'base', era: [98, 96], link: 2, tol: ['land'], att: 10, def: 14, dmg: [8, 13], hp: 64, speed: 0, growth: 3, cost: { protein: 10, sugar: 6 }, traits: ['immobile', 'tough'], shape: 'magnolia' },
  magnolia:        { tier: 4, form: 'dev', base: 'archaeanthus', rel: 'relative', era: [95, 0], kinEra: true, link: 2, tol: ['land'], att: 13, def: 17, dmg: [10, 16], hp: 80, speed: 0, growth: 3, cost: { protein: 13, sugar: 7.8 }, traits: ['immobile', 'shooter'], shots: 8, shotWord: 'seeds', shape: 'magnolia', variants: { env: 'coldTolerance', combat: 'thickBark' } },
  metasequoia:     { tier: 5, form: 'base', name: 'Dawn redwood', era: [100, 0], kinEra: true, link: 3, tol: ['land', 'cold'], att: 14, def: 18, dmg: [16, 26], hp: 160, speed: 0, growth: 1, cost: { protein: 25, sugar: 15 }, traits: ['immobile', 'tough'], shape: 'redwood' },
  sequoia:         { tier: 5, form: 'dev', base: 'metasequoia', rel: 'relative', era: [100, 0], kinEra: true, link: 3, tol: ['land'], att: 18, def: 23, dmg: [20, 32], hp: 200, speed: 0, growth: 1, cost: { protein: 32.5, sugar: 19.5 }, traits: ['immobile', 'fallingTrunk'], shape: 'redwood', variants: { env: 'coldTolerance', combat: 'thickBark' } },

  // ───────────── Wild, chapter 5 ─────────────
  compsognathus:   { tier: 1, kin: 'reptiles', era: [151, 149], link: 3, tol: ['land', 'drought'], att: 4, def: 2, dmg: [1, 2], hp: 5, speed: 8, growth: 12, traits: ['fast'], shape: 'smallTheropod' },
  mesodma:         { tier: 1, era: [75, 60], link: 2, tol: ['land', 'dark'], darkWhy: 'burrow', att: 3, def: 4, dmg: [1, 2], hp: 6, speed: 6, growth: 13, traits: ['rollUp'], shape: 'multituberculate' },
  confuciusornis:  { tier: 2, kin: 'reptiles', era: [125, 120], link: 2, tol: ['land'], att: 5, def: 4, dmg: [2, 4], hp: 11, speed: 7, growth: 8, traits: ['fly'], shape: 'groundBird' },
  leptoceratops:   { tier: 2, kin: 'reptiles', era: [83, 66], link: 2, tol: ['land'], att: 5, def: 7, dmg: [2, 4], hp: 14, speed: 4, growth: 8, traits: ['tough'], shape: 'ceratopsian' },
  rhamphorhynchus: { tier: 2, era: [151, 148], link: 3, tol: ['land'], att: 6, def: 4, dmg: [2, 4], hp: 11, speed: 8, growth: 8, traits: ['fly'], shape: 'pterosaur' },
  hoploscaphites:  { tier: 2, kin: 'sea', era: [72, 66], link: 3, body: 'limestone', tol: ['water'], att: 5, def: 6, dmg: [2, 4], hp: 12, speed: 5, growth: 8, traits: ['jet'], shape: 'ammonite' },
  hesperornis:     { tier: 2, era: [84, 78], link: 3, tol: ['water', 'land', 'cold'], att: 6, def: 4, dmg: [2, 5], hp: 12, speed: 7, growth: 8, traits: ['fast'], shape: 'divingBird' },
  stenopterygius:  { tier: 2, era: [183, 180], link: 3, tol: ['water', 'cold'], att: 6, def: 5, dmg: [2, 4], hp: 13, speed: 7, growth: 8, traits: ['fast'], shape: 'ichthyosaur' },
  repenomamus:     { tier: 3, era: [125, 123], link: 3, tol: ['land', 'dark'], darkWhy: 'burrow', att: 8, def: 6, dmg: [4, 7], hp: 22, speed: 6, growth: 5, traits: ['lunge'], shape: 'mammal' },
  velociraptor:    { tier: 3, kin: 'reptiles', era: [75, 71], link: 4, tol: ['land', 'drought'], att: 10, def: 6, dmg: [4, 8], hp: 22, speed: 9, growth: 5, traits: ['fast', 'doubleStrike'], shape: 'raptor' },
  triceratops:     { tier: 3, kin: 'reptiles', era: [68, 66], link: 2, tol: ['land'], att: 9, def: 11, dmg: [5, 8], hp: 36, speed: 5, growth: 5, traits: ['pierce', 'tough'], shape: 'ceratopsian' },
  edmontosaurus:   { tier: 3, kin: 'reptiles', era: [73, 66], link: 2, tol: ['land', 'cold'], att: 7, def: 9, dmg: [4, 7], hp: 34, speed: 6, growth: 5, traits: ['tough'], shape: 'hadrosaur' },
  maiasaura:       { tier: 3, kin: 'reptiles', era: [77, 76], link: 2, tol: ['land'], att: 7, def: 9, dmg: [4, 7], hp: 32, speed: 5, growth: 6, traits: ['tough'], shape: 'hadrosaur' },
  pteranodon:      { tier: 3, era: [86, 84], link: 3, tol: ['water', 'land'], att: 9, def: 6, dmg: [4, 7], hp: 24, speed: 8, growth: 5, traits: ['fly'], shape: 'pterosaur' },
  cretoxyrhina:    { tier: 3, era: [107, 73], link: 4, tol: ['water'], att: 10, def: 7, dmg: [5, 9], hp: 26, speed: 8, growth: 5, traits: ['fast'], shape: 'shark' },
  squalicorax:     { tier: 3, era: [105, 66], link: 'D', tol: ['water', 'dark'], darkWhy: 'deadEater', att: 8, def: 7, dmg: [4, 7], hp: 24, speed: 7, growth: 5, traits: ['decomposer'], shape: 'shark' },
  deinosuchus:     { tier: 3, era: [82, 73], link: 4, tol: ['water', 'land', 'stagnant', 'dark'], darkWhy: 'waits', att: 11, def: 10, dmg: [6, 10], hp: 34, speed: 5, growth: 4, traits: ['crush'], shape: 'crocodile' },
  liopleurodon:    { tier: 4, era: [166, 155], link: 4, tol: ['water'], att: 14, def: 12, dmg: [10, 17], hp: 66, speed: 7, growth: 3, traits: ['crush'], shape: 'pliosaur' },
  spinosaurus:     { tier: 4, era: [99, 93], link: 4, tol: ['water', 'land'], att: 15, def: 12, dmg: [10, 18], hp: 70, speed: 6, growth: 3, traits: ['pierce'], shape: 'spinosaur' },
  quetzalcoatlus:  { tier: 4, era: [68, 66], link: 4, tol: ['land', 'drought'], att: 14, def: 10, dmg: [9, 16], hp: 58, speed: 9, growth: 3, traits: ['fly', 'lunge'], shape: 'azhdarchid' },
  greatTyrannosaurus: { tier: 5, boss: true, name: 'Great Tyrannosaurus', era: [68, 66], link: 4, tol: ['land', 'drought'], att: 27, def: 22, dmg: [34, 55], hp: 1200, speed: 7, growth: 0, traits: ['crush', 'lunge'], shape: 'tyrannosaur',
    fact: 'The Master of the Era: the king of the Hell Creek delta, 12 m long, with the strongest bite of any land animal known.' }
```

## 7. Chemistry: light, sugar and the food chain

### 7.1 Atoms and sources

The stored atoms stay **C, N, P**. Mg (chlorophyll, chapter 2) and Ir (only on a card) are not stored.

| Source | Biome | Gives a day | Atlas fact |
|---|---|---|---|
| Delta Mud | Delta | +8 N, +2 P | rivers bring the land's nitrogen to the delta |
| Swamp Cypress Litter | Delta | +15 C | the needles of the swamp cypress (Hell Creek had them) |
| Dung Field | Conifer Forest | +6 N, +1 P | a herd of sauropods left tonnes of dung; dung beetles buried it (Chin and Gill 1996) |
| Conifer Litter | Conifer Forest | +15 C | as chapter 4 |
| Chalk Ooze | Chalk Sea | +15 C | coccolith plates on the sea floor: tomorrow's chalk |
| Polar Upwelling | Polar Sea | +8 N, +2 P | as chapters 1–4 |
| Rudist Reef | Reef Shelf | +15 C | reefs of cup-shaped clams |
| Weathered Rock | Gondwana Plain | +4 P | as chapters 2–4 |
| Phosphorite | Deep Ocean | +3 P | as before |

- **Two N sources in the near ring** (Delta Mud free, the Dung Field behind a weak guard; decision 16) and Nostoc's `fixNitrogen` (Microworld): the 13g lesson.
- Sources keep giving in the dark (rock is rock, dung is dung); the Reef Shelf's dies with it (a crater gives nothing: `cat.dead` words).

### 7.2 Light and photosynthesis: the chapter's topic

- **What the child already knows:** chapter 1's garden ("light + carbon dioxide + water → sugar + oxygen", 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂ in Advanced), the biome's light (`PHOTO_BY_LIGHT`: much, medium, little, none), chlorophyll (chapter 2's blueprint: the green molecule with Mg in its middle that catches the light), the food chain links (1 producers … 4 top hunters, D decomposers) in battle.
- **What is new:** the **Light** number (9.1) multiplies every photosynthesis of the chapter: the Algae Garden, the Meadow (all levels), Flora's Nests (+2 Sugar a day per Nest), chlorophyll's bonus, the mat's and the bloom's Sugar in an army, and the O₂ they add. Chemosynthesis (Vent Bacteria) is the only Sugar without light (chapter 1's smokers: not on this map; a card says "deep-sea vents did not care about the dark").
- **The food chain's energy** (an atlas card, no rule): of the light a plant catches, only about a tenth reaches the plant eater as food, and about a tenth of that the hunter (Lindeman 1942): that is why there are many plants, fewer plant eaters, and very few Tyrannosaurus; and why **the dark kills from the bottom**: when the producers stop, the plant eaters run out first, the hunters next. Eaters of dead things have *more* food for a while.
- **What the child sees:** the Light chip on the HUD (9.1), the garden's and the Meadow's numbers going to 0 on the impact day ("Light 5 %: your Algae Garden makes 0 Sugar. Plants need light."), the O₂ chip falling, the wild herds and then the hunters vanishing, the threat card's "🌑" lines.

### 7.3 Planet O₂ and CO₂

- **O₂ starts at 21 %**; level 4 needs 22 %, level 5 23 % (`o2Need`); rotting 5 % a week of what is above the start (`o2Rot`). Chapter 4's numbers reached the gates on day 10–16; the same is expected here (14c measures it). No fire weeks (no `fire`). The air card: "Scientists argue how much oxygen the Cretaceous air had: maybe a little more than today."
- **In the dark week** photosynthesis adds nothing; breathing still takes: the chip goes down a little (a lesson, not a gate: the gates are not asked again after a creature is hired).
- **CO₂ bar:** starts at ×4 (`co2Start`, the greenhouse); photosynthesis takes it slowly down; the impact's show sets it to 5 (the asteroid hit carbonate rock).

### 7.4 Processes and buildings

| Building | Where | What it does | Opens with |
|---|---|---|---|
| Algae Garden, Protein Factory, Gene Vault, Exchange, Nests, Incubator, Town Hall | as chapter 4 | as chapter 4; every photosynthesis × Light | known |
| Plant Meadow 1–2, Grove (3), Seed Meadow (4), Cycad Garden (5), Roots | a land colony; the capital | as chapter 4; × Light | known (the legacy) |
| Peat Bog | — | not in chapter 5 | — |

- **No new building** (the 13g lesson; decision 4 and 9). The dark week tests what the child saved: the Sugar in the store is its "seed bank".

### 7.5 Blueprints

At most 8 places on a screen (chapter 2's rule); big molecules come with their large part ready.

| Molecule | Kind | The child places | What it does in nature | Bonus to the Leader | Costs | Where |
|---|---|---|---|---|---|---|
| **Chlorophyll** C₅₅H₇₂MgN₄O₅ (chapter 2's, reused) | artifact | as chapter 2 (the ring ready; Mg and the 4 N) | catches the light for photosynthesis; Mg in its middle, as Fe in our blood's haem | chapter 2's `sugarNight` 3, **× Light** | 10 C, 4 N | Conifer Forest, near, weak guard: the first blueprint of the chapter |
| **Sucrose** C₁₂H₂₂O₁₁ (new) | artifact | a ready glucose ring (6 corners) and a ready fructose ring (5 corners), the O that joins them **glucose C1 to fructose C2**, and the fructose ring's own O (2 pieces) | **table sugar and nectar**: flowers pay insects with it; sugar beets of Skåne make it | **"Nectar": wild groups join for half the Sugar** (`joinMult` 0.5: HMM3's Diplomacy) | 12 C | Gondwana Plain, far, guarded (across the bridge: take it before day 29, or by raft) |
| **Melanin** link (DHI, 5,6-dihydroxyindole, C₈H₇NO₂) (new) | artifact | the benzene ring ready; the child places the N of the five-ring with its H and the two OH (O, H, O, H): 6 pieces | the dark colour of skin, hair, eyes and feathers: a long chain of such links. Fossils keep it: mosasaurs and ichthyosaurs were dark on top (Lindgren et al. 2014, **Lund**); Sinosauropteryx' stripes | **+2 Defence in battles in water** (`waterDef`, the twin of ozone's `landDef`: "dark on top, hard to see from above") | 8 C, 1 N | Chalk Sea, middle, guarded by mosasaurs |
| **Collagen** piece (Gly-Pro-Hyp, C₁₂H₁₉N₃O₅) (new) | artifact (the Master's) | the proline and hydroxyproline rings ready; the child builds the **glycine** link between them: N, H, C, H, H, C, O (7 places) | the most common protein of animals: skin, bone, tendons; every third link is glycine, the smallest amino acid (chapter 1's). Pieces of it may have been found in a 68-million-year-old Tyrannosaurus bone (Schweitzer et al. 2007; scientists argue whether it is really that old) | +2 Attack, +2 Defence (the Master's pattern) | 12 C, 3 N | the Master of the Era |

- **The sugar family** (the TWINS / TRIPLETS view of 12f and 13f, now four): starch, cellulose and trehalose are glucose + glucose joined in three ways; **sucrose is glucose + fructose**. Sucrose and trehalose have the same formula, C₁₂H₂₂O₁₁; `blueprint-check` tells them apart by their join (C1–O–C2 against C1–O–C1). The card "Sugars of a sugar" opens with the fourth.
- `data-check` checks every model against its formula (C₁₂H₂₂O₁₁, C₈H₇NO₂, C₁₂H₁₉N₃O₅); `blueprint-check` the atoms' spacing (13f's rule).
- **Not a blueprint:** iridium (an element, on the card "The iridium clue"), the glass spherules and shocked quartz (cards), sulfuric acid from the gypsum the asteroid hit (a step of the chain).

## 8. The map

### 8.1 Size and layout

40 × 28 tiles (decision 12). **Laurasia** in the north: the Polar Sea in the north-west, the Polar Forest along the north behind a ridge (row 6) with two passes (16,6 and 27,6), the **Delta** with the capital (10,10) on the coast of the **Chalk Sea**, the **Conifer Forest** east of it with the river from its spring (28,10) west to the Delta, two fords (18,10 and 24,10). **Gondwana** in the south: the **Gondwana Plain**. Between them the **Lowland**, a land bridge (x 15–22, rows 13–15). The **Reef Shelf** fills the south-west (the asteroid falls at 6,25), the **Deep Ocean** the east and the strait along the south.

```
          0         1         2         3
          0123456789012345678901234567890123456789
       0  ########################################
       1  #QQQQQQQQQPPPPPPPPPPPPPPPPPPPPPPPPPPPPP#
       2  #QQQQQQQQQPPPP#PPPPPPPPPPPPPPPPPPPPPPPP#
       3  #QQQQQQQQQPPPPPPPPPPPPPPP##PPPPPPPPPPPP#
       4  #QQQQQQQQQPPPPPPPPPPPPPPPPPPPPPPPPPPPPP#
       5  #SSSSSSSSSPPPPPPPPPPPPPPPPPPPPPPPPDDDDD#
       6  #SSSSSSSEEE#####F##########F######DDDDD#
       7  #SSSSSSSEEEEEFFFFFFFFFFFFFFFFFFFFFDDDDD#
       8  #SSSSSSSEEEEEFFFFFFFFFFFFFFFFF#FFFDDDDD#
       9  #SS#SSSSEEEEEFFFFFFFFFFFFFFFFFFFFFDDDDD#
      10  #SSSSSSSEECEE~~~~~=~~~~~=~~~FFFFFFDD#DD#
      11  #SSSSSSSEEEEEFFFFFFFFFFFFFFFFFFFFFDDDDD#
      12  #SSSSSSSEEEEEFFFFFFFFFFFFFFFFFFFFFDDDDD#
      13  #SSSSSSSSSSSSSSLLLLLLLLDDDDDDDDDDDDDDDD#
      14  #SSSSSSSSSSSSSSLLLLLLLLDDDDDDDDDDDDDDDD#
      15  #SSSSSSSSSSSSSSLLLLLLLLDDDDDDDDDDDDDDDD#
      16  #SSSSSSSSSGGGGGGGGGGGGGGGGGGGGGGGGDDDDD#
      17  #SSSSSSSSSGGGGGGGGGGGGGGGGGGGGGGGGDDDDD#
      18  #RRRRRRRRRGGGGGGGGGG##GGGGGGGGGGGGDDDDD#
      19  #RRRRRRRRRGGGGGGGGGGGGGGGGGGGGGGGGDDDDD#
      20  #RRRRRRRRRGGGGGGGGGGGGGGGGGGG#GGGGDD#DD#
      21  #RRRRRRRRRGGGGGGG#GGGGGGGGGGGGGGGGDDDDD#
      22  #RRRR#RRRRGGGGGGGGGGGGGGGGGGGGGGGGDDDDD#
      23  #RRRRRRRRRRRRRRDDDDDDDDDDDDDDDDDDDDDDDD#
      24  #RRRRRRRRRRRRRRDDDDDDDDDDDDDDDDDDDDDDDD#
      25  #RRRRRRRRRRR#RRDDDDDDDDDDDDDDDDDDDDDDDD#
      26  #RRRRRRRRRRRRRRDDDDDDDDDDDDDDDDDDDDDDDD#
      27  ########################################
```

Legend: `E` Delta, `C` the capital (in the Delta), `F` Conifer Forest, `P` Polar Forest, `G` Gondwana Plain, `L` Lowland, `S` Chalk Sea, `Q` Polar Sea, `R` Reef Shelf, `D` Deep Ocean, `~` river, `=` ford, `#` rocks.

- **Tile counts** (checked with a script on this grid): Deep Ocean 217, Gondwana Plain 164, Polar Forest 137, Chalk Sea 117, Conifer Forest 112, Reef Shelf 99, Polar Sea 36, Delta 32 (+ the capital), Lowland 24, river 13, fords 2, rocks 166.
- **Realms, by a 4-way flood fill (the Delta, the fords and the capital count for both):** before pulse 1 the water is one area of 517 tiles and the land one area of 472; after pulse 1 (the Lowland is sea) the water is one area of 541 and the land **two areas, 284 (the north, with the capital) and 164 (Gondwana)**. This split is the chapter's point (decision 7); `map-check` must accept a land realm of two areas after pulse 1 for chapter 5 only (`splitAt: 1` in the map data, **new**: today it asks one area at every stage) and check that the drift rafts join them.
- **The bridge:** before day 29 a land army walks south over the Lowland in about 6–8 tiles from the Conifer Forest; after it only by raft (9.3) or by water (flyers cross river tiles only, as 12d: the new sea is wide).
- **After the impact** the Reef Shelf is dead but passable (`deadPassable`), so the water ring round Gondwana stays one area.
- **The ridge** (row 6, x 11–33) has two passes; the Polar Forest beyond is the far north (and the Jehol bed).

### 8.2 Objects (draft; checked against the grid by the same script: the right biome, no two on one tile, none on a river, ford or rock)

| Kind | Id | Tile | Biome | Ring | Note |
|---|---|---|---|---|---|
| Capital | — | 10,10 | Delta | | both realms; counts at the end with 8 🌑 creatures |
| Source | srcMud | 9,7 | Delta | near | Delta Mud (N), no guard: the day 2 target |
| Source | srcCypress | 11,12 | Delta | near | Swamp Cypress Litter (C), no guard |
| Source | srcChalk | 5,11 | Chalk Sea | near | Chalk Ooze, weak guard |
| Source | srcDung | 15,8 | Conifer | near | Dung Field (N), weak guard |
| Blueprint | bpChloro | 14,12 | Conifer | near | chlorophyll (reused) |
| Site | siteDelta | 11,7 | Delta | near | the home biome's second site |
| Site | siteF1, siteF2 | 20,8 · 26,12 | Conifer | middle | |
| Site | siteS1, siteS2 | 4,7 · 6,15 | Chalk Sea | middle | |
| Site | siteQ1 | 5,2 | Polar Sea | middle | |
| Site | siteLow | 18,14 | Lowland | middle | a land site before pulse 1, a water site after (the card warns) |
| Site | siteP1, siteP2 | 15,3 · 30,2 | Polar Forest | middle · far | siteP1 is the land kingdoms' third biome, just behind the west pass |
| Site | siteG1, siteG2 | 13,18 · 27,19 | Gondwana | far | across the bridge |
| Site | siteR1, siteR2 | 5,20 · 10,24 | Reef Shelf | far | rich and doomed (its card: "the asteroid falls here") |
| Site | siteD1, siteD2 | 36,8 · 25,24 | Deep Ocean | far | |
| Source | srcLitter | 24,8 | Conifer | middle | Conifer Litter |
| Source | srcUp | 3,3 | Polar Sea | middle | Polar Upwelling |
| Source | srcReef, srcPhos, srcRock | 3,24 · 30,25 · 22,20 | Reef, Deep, Gondwana | far | |
| Blueprint | bpMelanin | 3,14 | Chalk Sea | middle | guarded by mosasaurs |
| Blueprint | bpSucrose | 24,17 | Gondwana | far | |
| Dwelling | dwAmmo | 2,6 | Chalk Sea | middle | Ammonite Shoal: Hoploscaphites (kin of the Sea Dwellers) |
| Dwelling | dwAmber | 22,11 | Conifer | middle | Amber Tree: Kalligramma (kin of the Arthropods) |
| Dwelling | dwMareld | 7,1 | Polar Sea | middle | Mareld Bay: dinoflagellates (kin of the Microworld) |
| Dwelling | dwMaia | 18,20 | Gondwana | far | Maiasaura Nests (kin of the Reptiles) |
| Dwelling | dwMagnolia | 31,11 | Conifer | far | Magnolia Grove: Archaeanthus (kin of Flora) |
| Gene Spring | spring1 | 17,4 | Polar Forest | | |
| Lookout | look1 | 19,12 | Conifer | | a monkey puzzle tree on a hill (the 11b object) |
| Fossil | fos1 … fos5 | 13,7 · 28,11 · 2,16 · 15,19 · 12,11 | Conifer, Conifer, Chalk Sea, Gondwana, Delta | | the Korsaröd fern, an Archaeopteryx feather, Mary Anning's plesiosaur, a Maiasaura egg, a Tanis fish |
| Fossil Bed | `bedSlots` | 28,4 · 32,7 · 22,2 | Polar, Conifer, Polar | | Jehol; each slot out of every guard's zone; on the home side |
| Lair | lair | 31,9 | Conifer | | the Great Tyrannosaurus stands at 32,9 |
| Drift raft | raft1 ↔ raft2 | 33,12 ↔ 33,16 | Conifer ↔ Gondwana | | 9.3 |
| Crater | crater | 6,25 | Reef Shelf | | a picture from the impact on (no stop) |
| Carcass | carcass1, carcass2 | 27,7 · 37,23 | Conifer, Deep | | a dead sauropod; a mosasaur on the sea floor |
| Hunter spawns | — | 37,2 · 30,21 (land); 37,25 · 2,17 (water) | | | one land spawn on each continent |

### 8.3 Guards (draft, Medium; × the difficulty; `nFor` per kingdom set by the bot in 14g)

| Ring | Guard | Tile | Army | Guards | 🌑 (lives through the dark) |
|---|---|---|---|---|---|
| Near | gChalk | 5,12 | 8 Hesperornis | Chalk Ooze | — |
| | gDung | 16,8 | 10 Compsognathus | the Dung Field | — |
| | gChloro | 15,12 | 8 Confuciusornis | chlorophyll | — |
| | gDelta | 12,7 | 6 Leptoceratops | the Delta site | — |
| | gAmmoDw | 2,7 | 12 Hoploscaphites | the Ammonite Shoal | — |
| Middle | gF1 | 21,8 | 6 Edmontosaurus | Conifer site 1 | — |
| | gF2 | 26,11 | 5 Triceratops | Conifer site 2 | — |
| | gS1 | 4,8 | 6 Stenopterygius | Chalk Sea site 1 | — |
| | gS2 | 6,14 | 8 Squalicorax | Chalk Sea site 2 | yes |
| | gQ1 | 5,3 | 8 Stenopterygius | Polar Sea site | — |
| | gLow | 18,13 | 6 Leptoceratops | the Lowland site (dies at pulse 1: `wilds`) | — |
| | gLitter | 24,9 | 8 Compsognathus, 4 Velociraptor | Conifer Litter | — |
| | gUp | 3,4 | 6 Hybodus | Polar Upwelling | — |
| | gMelanin | 3,13 | 3 Tylosaurus (alt: 8 Cretoxyrhina) | melanin | — |
| | gAmberDw | 22,12 | 10 Rhamphorhynchus | the Amber Tree | — |
| | gMareldDw | 7,2 | 6 Cretoxyrhina | Mareld Bay | — |
| | gP1 | 15,4 | 6 Edmontosaurus | Polar site 1 | — |
| Far | gP2 | 30,3 | 4 Velociraptor, 4 Edmontosaurus | Polar site 2 | — |
| | gG1 | 13,17 | 6 Velociraptor | Gondwana site 1 | — |
| | gG2 | 27,18 | 2 Spinosaurus (alt: 8 Velociraptor) | Gondwana site 2 | — |
| | gR1, gR2 | 5,19 · 10,23 | 8 Cretoxyrhina; 2 Liopleurodon | the reef sites (die at the impact) | — |
| | gD1, gD2 | 36,9 · 25,23 | 3 Liopleurodon; 3 Mosasaurus (alt: 8 Cretoxyrhina) | the deep sites | the deep is not dark: they stay |
| | gReef | 3,23 | 10 Hybodus | Rudist Reef | — |
| | gPhos | 30,24 | 8 Eutrephoceras (alt: 6 Liopleurodon) | Phosphorite | stays (deep) |
| | gRock | 22,19 | 6 Triceratops | Weathered Rock | — |
| | gSucrose | 24,16 | 4 Velociraptor, 4 Confuciusornis | sucrose | — |
| | gMaiaDw | 18,19 | 8 Maiasaura | Maiasaura Nests | — |
| | gMagnoliaDw | 31,12 | 2 Brachiosaurus (alt: 6 Triceratops) | Magnolia Grove | — |
| | gRaft | 32,12 | 6 Deinosuchus | raft1 | yes |
| Boss | boss | 32,9 | 1 Great Tyrannosaurus | the lair | — (starves 3 days after the impact) |

- **`alt`** as chapters 3–4 (an army of the player's own line, or of its kin: Leptoceratops, Edmontosaurus, Triceratops, Velociraptor, Compsognathus and Confuciusornis are kin of the Reptiles).
- 30 guards (5 near, 12 middle, 13 far) and the boss. The guard tiles were checked with the objects (the right biome, no two on a tile).
- **The reshuffle** (`shuffle`): the sources and blueprints of a ring among their slots, the sites of a biome with each other, the dwellings among three slots each, the three `bedSlots`. The capital, the biomes, the river, the fords, the ridge, the Lowland's things, the rafts, the lair and the spawns never move. `map-check` checks 200 seeds.
- **Guards and the pulses:** the Lowland's guard dies at pulse 1 (`wilds`); the reef guards at the impact; in the dark week every wild group without 🌑 starves (9.2): the map opens, and only Squalicorax, Deinosuchus, the deep's guards and the wild mammals are left.

## 9. New mechanics

Two rules for the lesson (Light, the dark winter) and one in the spirit of HMM3 (the drift raft); sucrose's Diplomacy is a blueprint bonus. Everything else is chapter 4's (without its monsoon and waterholes: no `monsoon` field, no waterhole objects).

### 9.1 Light (the lesson's first rule)

- **Data:** `CHAPTERS[5].light: 100` (the start, %); a pulse may set `light` by difficulty (the impact: Easy 10, Medium 5, Hard 0). `G.light` is kept in the save. A chapter without `light` has no chip and Light 100 everywhere (chapters 1–4 do not change).
- **What it does, and nothing else:** every photosynthesis (`PHOTO_BY_LIGHT` × the biome's light × **`G.light` / 100**): Algae Gardens, Meadows, Flora's Nests' Sugar, chlorophyll's `sugarNight`, the mat's, the stromatolite's and the coccolith bloom's Sugar in an army, and their O₂. Flora's forest does not grow while Light is below 50.
- **What the child sees:** a HUD chip beside O₂ ("Light 100 %", drawn sun; after the impact a sun behind a grey cloud and "5 %"); its card: "Plants and algae make sugar from light. Dust from the asteroid hides the sun: no light, no sugar." The colony's flow chart shows "× Light 5 %" on its gardens; the day's pop-up of the impact lists the colonies whose Sugar stopped.
- **Why a planet number:** the child knows O₂ as one; the sun is the same everywhere on the map. A licence: in reality the dark came within days and lasted months to years; in the game it falls at once and stays to the end.

### 9.2 The dark winter (the lesson's second rule)

- **🌑 at the end:** the last pulse adds 🌑 to every biome with light (its `changes` say it, 10.3). The end check is chapter 1's: stacks that do not tolerate the new conditions die; a settlement with fewer than `SETTLE_MIN` is lost; the capital counts for the Delta.
- **The wild food chain starves in the dark week** (**new**, a pulse field `starve`): after the impact, on its day + 1 every wild group (guards, hunters, dwellings' guards, the Master) whose creatures are of link 1 or 2 and do not tolerate 🌑 starves and leaves the map; on day + 3 those of links 3 and 4. A toast and the day's pop-up say it with the picture chain's step ("The plant eaters are starving: the herds are gone." / "Now the hunters starve."). **Never the player's stacks**: the child's stacks change only at the end, by the condition it was told about from day 1.
- **What the child sees before:** the threat card from day 1 has three steps (pulse 1, the impact, the dark winter) with the 🌑 line for every lit biome; the survival counter counts for the end, its list says "Delta (capital): 🌑 — your Ankylosaurus need fresh plants: put 8 creatures that live in the dark into the garrison"; each creature card has its 🌑 chip or "🌑 no: needs fresh food". The mentor says it on day 3 and in week 5 (12.3).
- **Why it is right for grade 4:** one condition, its reasons in words, and a visible order on the map (first the plant eaters, then the hunters). The win is decided by the lesson itself (the 13g lesson).

### 9.3 Drift rafts (HMM3: the boat and the whirlpool)

- **An object pair on two coasts** (raft1 on the Conifer Forest's east coast, raft2 on the Gondwana Plain's), drawn as a tangle of floating trunks with a green crown. It uses chapter 1's **whirlpool pair** (`OBJECT_TYPES.whirlpool`: a teleport to its pair) with `realm: 'land'`: a Leader whose army stands on one with its day's move left drifts to the other; it takes the rest of the day. Once per Leader per week (`l.raftWeek`, the waterhole's pattern).
- **Why:** after pulse 1 the land splits; the raft is the one land way south (★★ and the sucrose), guarded on the north side by crocodiles (gRaft: Deinosuchus, which also survive the dark). The card "Rafts of trees": "After a storm in 1995, green iguanas drifted 300 km on fallen trees to a new island. Animals reached far coasts this way."
- **Flyers and water armies** cross the sea as before (no new rule).

### 9.4 Nectar (sucrose's bonus)

- The **join offer** of 8a (a weak group offers to join for `JOIN_PRICE` × its price in Sugar) costs half (`joinMult` 0.5) for a Leader with sucrose. HMM3's Diplomacy, and the lesson "flowers pay insects with sugar to work for them". One line in `joinPrice`.

## 10. The catastrophe: the High Sea, then the asteroid

### 10.1 The pulses

| | Explorer | Scientist | Expert |
|---|---|---|---|
| Pulse 1, "The High Sea" | day 36 | day 29 | day 29 |
| Pulse 2, "The asteroid" (the impact) | day 57 | day 43 | day 43 |
| The end, "The dark winter" | day 64 | day 50 | day 50 |

- **Pulse 1.** The Lowland becomes 💧 (the sea floods the bridge). A settlement of land creatures there is lost; one of creatures of both realms (the sea turtles, the horseshoe crab, Archaefructus) lives on; its guard dies (`wilds`); a blueprint on it is lost (`drowns`: none in the draft); a Leader whose army cannot breathe there moves (`breathFree`). The land is two areas from now on.
- **Pulse 2, the impact.** The Reef Shelf dies (`deadPassable`, `cat.dead`: "dies: the asteroid falls here" / "The asteroid fell here" / "crater"); its guards die (`wilds`); **Light 5 %** (`light: 5`); `co2: 5`; the crater object appears; the wild food chain starts to starve (`starve`, 9.2). The game goes on for a week.
- **The end, the dark winter.** Every lit biome gets 🌑 (the Deep does not change). Then the result.
- **The HUD:** "🌊 The High Sea in: 9 days", then "💥 The asteroid in: 14 days", then "🌑 The dark winter in: 7 days". From day 3 the survival list says "At the end: everything with light becomes 🌑".
- **Warnings:** day 3 the mentor (12.3); 7 days and 1 day before each step (12e's hints with this chapter's words); on the impact day a pop-up: "The asteroid fell. Dust hides the sun: Light 5 %. In 7 days the dark winter: only creatures that live in 🌑 stay in your settlements." "Await the catastrophe" skips to the next step.

### 10.2 On the map

- **Pulse 1** (about 3 s): the sea rises from the west and the east over the Lowland; the banner "The sea rises. The bridge between the continents is gone." The land border between north and south is drawn with surf.
- **The impact** (about 4.5 s): a bright streak from the top-right corner to 6,25, a white flash over the whole map, a ring of water (the tsunami) running out from the crater over the sea tiles, the reef turning grey, then the map darkens to a dusk tint (the render's overlay × Light) that stays to the end. The banner "The asteroid! Dust and smoke hide the sun." (Chapter 4's `glow` at `from`, a new `show: 'impact'`.)
- **The dark week:** the herds of the map fade on day + 1, the hunters on day + 3 (each with a small grey puff), the Master's lair goes dark.
- **The dark winter** (about 3 s): the dusk tint goes almost black for a moment, frost glitters on the land, then each settlement's fate; "Life survived in N biomes."
- **The picture chain** (`cat.chain`): the asteroid hits → dust and soot hide the sun → plants and plankton stop making sugar → plant eaters starve, then hunters → eaters of the dead, seeds and the small in burrows live on → ferns first, then birds and mammals take the world. The line: "Most scientists think this is how it happened. Some think the volcanoes of India helped. Scientists from Uppsala found that the asteroid fell in spring."

### 10.3 Data (the style of `data/chapters.js`)

```js
  5: {
    name: 'Age of Dinosaurs', era: [201, 66], eraName: 'Jurassic – Cretaceous', map: 'ch5', realms: true,
    light: 100, // new (9.1): the planet's Light at the start, %; a pulse may set it
    cat: {
      name: 'The asteroid', icon: '🌑', deadPassable: true, capitalCounts: true, card: 'darkWinter',
      dead: { shelf5: { will: 'dies: the asteroid falls here', did: 'The asteroid fell here', short: 'crater' } },
      days: { easy: 64, medium: 50, hard: 50 },
      // the final state of every biome where life can be at the end (the 12a / 13a rule): 🌑 on every lit one
      changes: { delta: ['dark'], conifer5: ['land', 'dark'], polar5: ['land', 'cold', 'dark'], gondwana: ['land', 'drought', 'dark'],
        lowland: ['water', 'dark'], chalkSea: ['water', 'dark'], polarSea: ['water', 'cold', 'dark'], shelf5: null, deep5: ['water', 'depth'] },
      pulses: [
        { name: 'The High Sea', icon: '🌊', days: { easy: 36, medium: 29, hard: 29 }, changes: { lowland: ['water'] }, wilds: true, drowns: true,
          banner: 'The sea rises. The bridge between the continents is gone.', card: 'highSea', show: 'rain', from: { x: 18, y: 14 } },
        { name: 'The asteroid', icon: '💥', days: { easy: 57, medium: 43, hard: 43 }, changes: { shelf5: null }, wilds: true,
          light: { easy: 10, medium: 5, hard: 0 }, co2: 5, starve: [{ after: 1, links: [1, 2] }, { after: 3, links: [3, 4] }], // new (9.1, 9.2)
          banner: 'The asteroid! Dust and smoke hide the sun.', card: 'asteroid', show: 'impact', glow: true, from: { x: 6, y: 25 } },
        { name: 'The dark winter', icon: '🌑', days: { easy: 64, medium: 50, hard: 50 },
          changes: { delta: ['dark'], conifer5: ['land', 'dark'], polar5: ['land', 'cold', 'dark'], gondwana: ['land', 'drought', 'dark'],
            lowland: ['water', 'dark'], chalkSea: ['water', 'dark'], polarSea: ['water', 'cold', 'dark'] },
          banner: 'The dark winter. Nothing grows.', card: 'darkWinter', show: 'dark' }
      ],
      chainTitle: 'Why so much life died',
      chain: [{ pic: 'asteroid', text: 'An asteroid hits the Earth' }, { pic: 'dust', text: 'Dust and smoke hide the sun' },
        { pic: 'noSugar', text: 'Plants and plankton stop making sugar' }, { pic: 'starve', text: 'Plant eaters starve, then hunters' },
        { pic: 'burrow', text: 'Eaters of the dead, seeds and the small in burrows live on' }, { pic: 'fernSpike', text: 'Ferns come back first; birds and mammals take the world' }],
      chainNote: 'Most scientists think this is how it happened. Some think the volcanoes of India helped. Scientists from Uppsala found that the asteroid fell in spring.',
      capitalTip: 'In the dark your home kept only creatures that need fresh food. Put {n} that eat dead things, sleep as seeds or eggs, or hide underground into its garrison.',
      why: 'An asteroid hit the Earth. Dust and smoke hid the sun, and without light plants could not make food.',
      fact: 'About three of every four kinds of living things died out, all the dinosaurs but the birds among them.'
    },
    K: { easy: 2, medium: 3, hard: 3 },
    o2Start: 21, o2Need: { 4: 22, 5: 23 }, o2Rot: 0.05, co2Start: 4, co2Min: 1, co2PerSugar: 0.0015,
    boss: 'greatTyrannosaurus',
    hunters: [{ u: 'cretoxyrhina', n: 5, notFor: ['flora'] }, { u: 'velociraptor', n: 6, notFor: ['flora'] },
      { u: 'quetzalcoatlus', n: 3, notFor: ['micro', 'flora'] }, { u: 'triceratops', n: 5, for: ['flora'] }],
    kingdoms: ['arthropods', 'sea', 'micro', 'flora', 'reptiles'],
    start: { stock: { C: 90, N: 30, P: 6, sugar: 35, protein: 30, dna: 2 }, buildings: { centre: 1, garden: 1, meadow: 1, protein: 1, nest1: 1, nest2: 1 }, leaderLevel: 2 },
    legacy: { from: 4, known: ['glucose', 'glycine', 'nucleotide', 'water', 'cellulose', 'lignin', 'starch', 'wax'], mol: 'vitaminD' },
    opens: { incubator: { centre: 1 } },
    prices: { incubator: [{ sugar: 20, C: 60 }] }
  }
```

New fields: `light` (chapter and pulse), `starve` (pulse), the show names `impact` and `dark`, the chain pictures `asteroid`, `dust`, `noSugar`, `starve`, `burrow` (`fernSpike` is chapter 4's). `ERAS[4]` already names chapter 5. `unitCosts` and `hunterCount` are 14g's, if the bot asks. The cards `highSea`, `asteroid` and `darkWinter` are written in 14f; until then the fields stay off, as 13a did.

## 11. Difficulty

| | Explorer | Scientist | Expert |
|---|---|---|---|
| Days: pulse 1 / the impact / the end | 36 / 57 / 64 | 29 / 43 / 50 | 29 / 43 / 50 |
| Biomes with life needed (K) | 2 | 3 | 3 |
| Light after the impact | 10 % | 5 % | 0 % |
| Neutrals' strength | × 0.7 | × 1 | × 1.2 |
| Starting atoms and molecules | × 1.5 | × 1 | × 0.7 |
| Hunters | 1 | 2 | 3 |
| Undo the last move | yes | yes | no |

- **The intended ways to win.** Explorer: the capital with 8 ferns, bacteria or burrowers in its garrison, and one more biome (the Chalk Sea or the Conifer Forest). Scientist: the capital and two more of the home side (for the land kingdoms the Conifer Forest and the Polar Forest; for the Sea Dwellers the Chalk Sea and the Polar Sea), each with 8 🌑 creatures. Expert: the same against stronger guards, with no light at all in the dark week.
- **Targets for the bot:** good 70–90 % Medium and 25–50 % Hard per kingdom, decent 20–50 % Medium, lazy and passive 0 %; the new profiles `bigGarrison` and `lateDark` (13) 0–20 % on Medium.

## 12. What the chapter teaches

### 12.1 Lgr22

| Curriculum (Lgr22) | Where in chapter 5 |
|---|---|
| **Kemi 4–6:** photosynthesis and combustion as chemical reactions | the Light number; every garden stops in the dark; chlorophyll; the soot of the fires |
| **Kemi 4–6:** what food is made of | sucrose (table sugar, nectar) beside glucose, starch, cellulose and trehalose; collagen, a protein |
| **Kemi 4–6:** simple particle models | sucrose, melanin, collagen and chlorophyll by hand |
| **Kemi 4–6:** the properties of air | O₂ falls in the dark week (no photosynthesis); CO₂ of the greenhouse; dust and sulfur in the air |
| **Kemi 4–6:** acidic and basic substances (a bonus) | chalk (CaCO₃) is limestone: chalk in vinegar again; formic acid of the ants |
| **Fysik 4–6:** light: light sources and how light spreads; the solar system | the sun as the source of all food; dust and soot stop light; an asteroid; craters (Chicxulub, Siljan) |
| **Bio 4–6:** food chains, food webs and the cycle of matter | the dark kills from the bottom of the chain; decomposers survive; the tenth of energy at each link |
| **Bio 4–6:** photosynthesis and cellular respiration | Light × photosynthesis; the Leader's instincts still burn sugar in the dark |
| **Bio 4–6:** adaptations to the environment | feathers, burrows, seeds and spores, resting eggs and cysts, nests underground, the polar night |
| **Bio 4–6:** how organisms are grouped | dinosaurs: the bird side and the plant eaters with beaks; birds are dinosaurs; pterosaurs are not; flowering plants and seed plants without flowers; ferns; insects that live in colonies |
| **Bio 4–6:** life cycles | eggs and nests (Maiasaura, titanosaur eggs); flowers, pollen and seeds; pollination |
| **Bio 4–6:** what life is and evolution | birds from dinosaurs; flowers and insects together; mammals before and after the asteroid |
| **Bio 7–9:** ecosystems, energy flow, mass extinctions | the K–Pg extinction; who survived and why; the fern spike |
| **Geografi 4–6** (a bonus) | the continents drift; the Atlantic opens; the sea rose; chalk cliffs of Denmark and the rocks of Skåne |

Check against the current Skolverket text before translating, as [learning.md](learning.md) says (the Lgr28 consultation of November 2026).

### 12.2 New atlas cards (hand-written; creature, molecule, biome and source cards come from the data)

| Card | Opens when | One-line fact |
|---|---|---|
| Why "Jurassic"? | the chapter starts | The Jurassic is named after the Jura Mountains between France and Switzerland. |
| Creta means chalk | the Chalk Sea | The Cretaceous is named after chalk, made of the plates of tiny algae. |
| The Atlantic is born | the map, first seen to the bridge | Pangaea broke apart, and the Atlantic opened between America and Europe. It still grows a few cm a year. |
| The sea rose | pulse 1 | With no ice on the poles the sea stood much higher, and covered most of Europe. |
| Rafts of trees | the first raft | Animals can cross the sea on floating trees: green iguanas did it in 1995. |
| The biggest land animals ever | the first sauropod | The sauropods were longer than three buses. Air sacs in their bones made them lighter. |
| A dinosaur that dug | the first Oryctodromeus | One was found in its burrow with two young. |
| Feathers before flight | the first Sinosauropteryx (fossil) or Archaeopteryx | Many dinosaurs had feathers long before any flew. |
| Birds are dinosaurs | the first Asteriornis | The birds are the dinosaurs that lived on. |
| The colours of a dinosaur | the melanin blueprint | Tiny bags of melanin in fossil feathers show colours: Sinosauropteryx had a striped ginger tail. |
| Dark sea lizards | melanin, first used, or the first mosasaur | Scientists in Lund found that mosasaurs were dark on top, like many whales. |
| Skåne under the sea | the first Tylosaurus | 80 million years ago Skåne was a warm sea with islands, and mosasaurs swam there. |
| Sweden's dinosaurs | the first Leptoceratops | The only dinosaur bones of Sweden are teeth and bones of a small horned dinosaur from Skåne. |
| A fern with chromosomes | the first Korsaröd fern | A volcano in Skåne buried a fern so fast that its chromosomes are still seen in the stone. |
| Mary Anning | the plesiosaur fossil | A girl on the English coast found the first ichthyosaur and plesiosaur 200 years ago. |
| Neck on the wrong end | the first Elasmosaurus | A famous scientist put Elasmosaurus' head on its tail. |
| Ammonites and the nautilus | the first Eutrephoceras | The ammonites died with the dinosaurs; their cousin the nautilus lives today. |
| Vätteljus | the Rudist Reef or a belemnite | Belemnites were squid with a stone-like tip, found in Skåne. (to check the folk name) |
| Reefs of clams | the Reef Shelf | In the Cretaceous, clams shaped like cups built the reefs. |
| Chalk is made of algae | the Chalk Ooze | White cliffs are made of the plates of tiny algae. Drop chalk into vinegar and watch it fizz. |
| The first flowers | the first Archaefructus | The first flowers were small, maybe water plants. Darwin called their sudden rise a mystery. |
| Insects and flowers grew up together | the first stingless bee | Flowers pay insects with nectar; the insects carry the pollen. |
| A butterfly that was not | the first Kalligramma | A Jurassic lacewing had eyespots like a butterfly's, long before butterflies. |
| Sugars of a sugar | the fourth of starch, cellulose, trehalose, sucrose | Table sugar is glucose and fructose joined. Starch, cellulose and trehalose are two glucoses. |
| Living fossils | the first Wollemi pine or Metasequoia | Trees known only from fossils were later found alive. |
| Colonies | the first ant colony | Ants and termites live as one big family, with stores underground. |
| Mareld | the first dinoflagellate | The sea of the Swedish west coast glows blue in late summer: dinoflagellates. |
| Glass houses | the first diatom | Diatoms live in boxes of glass. Their resting spores sleep through bad times. |
| Fungi eat the dead | the first decomposer mould | After the asteroid, fungi grew everywhere on the dead plants. |
| Nests and good mothers | the Maiasaura Nests | Some dinosaurs fed their young in nests, like birds. |
| Dinosaurs in the polar night | the Polar Forest | Some dinosaurs lived where the sun did not rise for months. |
| The king | the Master | Tyrannosaurus had the strongest bite of any land animal known. |
| A protein 68 million years old? | the collagen blueprint | Scientists found what may be collagen in a T. rex bone. Others think it is younger. |
| The food chain's energy | the first battle after the Light chip opens | Only about a tenth of the energy goes up each link: few hunters, many plants. |
| The asteroid | the impact | A rock 10 km wide hit Mexico and left a crater 180 km wide. |
| The iridium clue | the impact or the crater | A metal from space lies in a thin clay layer all over the world, also in Denmark. |
| The dark winter | the end | Dust hid the sun for months. No light, no plants, no food. |
| Who lived through the dark | the end | Eaters of the dead, seeds and spores, small animals in burrows, river and deep-sea life. |
| The fern spike | the end or the Korsaröd fern | After the asteroid, ferns covered the land first. A Swedish scientist found it in New Zealand. |
| Spring in Tanis | the Tanis fish fossil | Fish bones show the asteroid fell in spring: a study from Uppsala. |
| Volcanoes in India | the impact or the end | Huge volcanoes in India erupted at the same time. Scientists argue how much they did. |
| Mammals came out at night | the first Mesodma or Repenomamus | Early mammals were small and active at night. |
| Small, hidden and alive | the Purgatorius fossil | Just after the asteroid lived the first relative of monkeys and you. |
| Sweden's own crater | the crater | Siljan in Dalarna is the crater of an older asteroid, about 50 km wide. |
| Fossils: the Korsaröd fern, an Archaeopteryx feather, Mary Anning's plesiosaur, a Maiasaura egg, a Tanis fish, Purgatorius | each fossil | one card each, as chapters 1–4 |
| Jehol | the fossil bed | Volcanic ash buried lakes full of feathered dinosaurs, birds, flowers and mammals. |

At home, with an adult: a plant in a dark cupboard for a week beside one at the window (no light, no growth); chalk in vinegar; sugar from a beet or a cube under a magnifier (crystals of sucrose); a jar of soil left dark and wet (moulds grow: decomposers); a torch through flour dust in the air (dust stops light); walking on a sandy shore at night in August to see mareld.

### 12.3 Tutorial, mentors, quests

- **The goal line of chapter 5** (`TUTORIAL_CH5`): the Light chip ("plants need light") → the Delta Mud (N) → the chlorophyll blueprint → the Gene Vault → **the creature card's 🌑** ("who lives in the dark?") → the first site of the home side with 8 🌑 creatures → the Incubator and the second Leader → **"Your capital's garrison: 8 that live in the dark"** (week 4) → the second and third biomes → before pulse 1: "the bridge will flood: cross now or stay" → the count of biomes.
- **New stage hints:** `welcome5` (day 1, opens the Light card), `dark5` (day 3: "At the end, a dark winter: only creatures that eat dead things, sleep as seeds or eggs, or hide underground will live. Look for 🌑 on their cards."), `bridge5` (7 days before pulse 1), `impact5` (the impact day), `starve5` (the first starving), `capital5` (week 5 when the capital has fewer than 8 🌑 creatures).
- **Mentors:** Dr. Ada Ammon about the dinosaurs, Mary Anning, Jehol, Skåne's mosasaur and Sweden's dinosaurs; Professor Otto Oxy about light, photosynthesis, the food chain's energy, the dark; Dr. Mira Micro about chalk, diatoms, mareld, the fungal spike, the fern spike; Dr. Leo Lava about the drift, the High Sea, the asteroid, the Deccan Traps, Siljan.
- **Quest kinds added:** "Put {n} creatures that live in the dark into one garrison", "Cross to Gondwana before the sea rises", "Drift on a raft", "Find a fossil with feathers". **Quiz:** about 24 new questions from the cards above.

## 13. What the bot must learn

1. **The dark:** count 🌑 creatures per settlement; from week 3 hire the line's 🌑 forms (their Nest and DNA first) and keep `SETTLE_MIN` + 4 of them in every settlement it counts on, and in the capital; take the big ones out of the garrisons into the Leaders' armies.
2. **Light:** keep Sugar for the dark week (at least the price of 8 🌑 creatures per settlement still short); do not start a building that needs Sugar in its last days before the impact.
3. **The bridge:** a land Leader that targets Gondwana crosses before pulse 1, or uses the raft after; settle nothing on the Lowland with land creatures.
4. **The dark week:** the starving guards free the map: a Leader with 🌑 settlers walks to the freed sites (the deep's and the 🌑 guards stay).
5. **The Master:** beat it before the impact + 3 days or not at all.
6. **The O₂ gate** as chapter 4 (plants first).
7. **Profiles** as chapter 4 plus **bigGarrison** (fills its garrisons with its biggest creatures and never hires a 🌑 form on purpose: it must lose most games, 0–20 % on Medium, and the game must have told it why: the threat card, the creature card's 🌑, `capital5`) and **lateDark** (does nothing about the dark until the impact: it may win Easy, not Medium). `thirsty` and `stayHome` are chapter 4's and are not run here.
8. **`mistakes-check --ch 5`:** bigGarrison, lowlandLand (land settlers on the Lowland before pulse 1), shelfOnly (the water Leader settles only the Reef Shelf), spendAll (no Sugar left on the impact day), noRaft (never crosses after pulse 1).

`docs/balance.md` gets a chapter 5 part with the same tables, five kingdoms.

## 14. Build plan (sessions)

Each session is the size of a past one, ends playable, runs the checks of [tech.md](tech.md); chapters 1–4 stay as they are after every session (their checks and `--quick` bot tables do not change).

| Session | What | Checks at its end |
|---|---|---|
| **14a. Data and the frame** | `CHAPTERS[5]` (the three pulses as data; `light` read only from 14c), `MAPS.ch5` with `legend`, `shuffle` and `bedSlots`, `splitAt`; `lines[5]` of the five kingdoms; the units of 6.8 (borrowed shapes until 14b/14d, as 13a); the biomes (`delta`, `conifer5`, `polar5`, `gondwana`, `lowland`, `chalkSea`, `polarSea`, `shelf5`, `deep5`), sources; `CONDITIONS.dark` (no adaptation) and `tol`/`darkWhy` in the data; the legacy from chapter 4 (`mol: 'vitaminD'`); the Earth screen opens chapter 5; `Shift+5` | `data-check` (era 201–66, the reach table of 5.2 with "three on the home side", the 🌑 rules of 6.1, every unit has a realm), `map-check` on all five maps (the water one area at every stage; the land one area before pulse 1 and two after it, joined by the rafts; 200 seeds), chapters 1–4 bot tables unchanged |
| **14b. The dinosaurs** | the Reptiles' `lines[5]` playable with their silhouettes (sauropod at 1.4 ×, Archaeopteryx, the ground bird, stegosaur, ankylosaur); the other kingdoms' new shapes that 14a borrowed for the start armies; the creature card's 🌑 chip with its reason in three languages | `battle-check` (the five kingdoms against every guard tier of chapter 5; 2000 random battles that all end; a level 5 picture never covers the count), `ui-check`, overlap-shots of the card and a battle at 873 × 393 and 740 × 360 in EN, RU, SV |
| **14c. Light and the dark** | `G.light`, the HUD chip and its card, photosynthesis × Light everywhere (gardens, Meadows, Flora's Nests, `sugarNight`, army Sugar, O₂), the forest's stop; 🌑 in `habitat.js`, the survival counter, the threat card and the result; the pulse field `starve` (wild groups by link, never the player's); the blueprints chlorophyll (placed), sucrose (`joinMult`), melanin (`waterDef`), collagen | `economy-check --ch5` (Sugar and O₂ by day with Light 100 and 5; the gates by day 14 and 28), `blueprint-check` (≤ 8 places in both modes; sucrose and trehalose told apart), `evolution-check` (a garrison's 🌑 count; the starving order on day + 1 and + 3; a player's stack never removed by `starve`), `chapter-check` (the dark at the end) |
| **14d. Creatures, battle and the map's things** | every chapter 5 silhouette, the wild ones and the Great Tyrannosaurus; battle fields of the new biomes (delta reeds and logs, conifers and ferns, polar trees, dry plain with egg mounds, chalk shallows, rudist reef, floes, the deep's stones); the dwellings of 8.2; the lookout (a monkey puzzle); the drift rafts (the whirlpool pair on land, once a week); the crater | `battle-check` (each trait, 2000 random battles of chapter 5, auto = quick), `evolution-check` (the raft: a land army crosses, once a week; the dwellings), `ui-check` |
| **14e. The catastrophe** | pulse 1 (the Lowland floods, the land splits, `wilds`), the impact (the shelf dies, Light 5 %, the crater, the dark tint, `starve` with its toasts), the dark winter (🌑, the capital counts), the shows (`rain` reused for the sea, `impact`, `dark`), the chain's new pictures, the Jehol bed and ★★★, the Master starving, collagen | `chapter-check` for chapter 5 (each step changes what the data says; the capital lives with 8 🌑 creatures and dies without; the guards that die at each step; ★★★ with the bed; the Master gone after day + 3), `overlap-shots` of the new windows |
| **14f. Learning and the three languages** | the atlas cards of 12.2 after the "to check" facts of 3.9 are checked; the goal line and hints of 12.3; quests and quiz; the mentors' lines; Russian and Swedish for every new text (Swedish school words: *fotosyntes*, *näringskedja*, *nedbrytare*, *pollinering*) | `i18n-check`, `quests-check --ch5`, `newbie-check` (the goal line leads each of the five kingdoms to a capital with 8 🌑 creatures and one more biome on Easy before the impact), texts read at 873 × 393 |
| **14g. The bot and the balance** | the bot of 13 (`tools/bot.js --ch 5`); `bigGarrison` and `lateDark`; `docs/balance.md` for chapter 5; guards (`nFor`), prices, `unitCosts`, Light by difficulty tuned; `mistakes-check --ch 5` | the bot table inside its ranges for five kingdoms; `bigGarrison` 0–20 % on Medium; every mistake winnable on Easy or explained |
| **14h. Playtest and the gallery** | a playtest with real taps of the Reptiles and one other kingdom through pulse 1, the impact and the dark week; the UI sweep; READMEs in three languages; the gallery card; `sw-build`, versions | `overlap-shots` with 0 problems, `sound-check`, the run order of [tech.md](tech.md) |

- **The order can stop early.** After 14c the chapter can be played with its lesson; after 14e it can be won and lost.
- **Risk 1: everything gets 🌑 by accident.** If the 🌑 forms are too cheap, every garrison is full of them by week 3 and the lesson costs nothing. The answer is in the data (most 🌑 forms are developed forms, so they need the Gene Vault and DNA; the base ones are the weakest: the bacterium and the fern), and 14g measures `bigGarrison` against good.
- **Risk 2: the land split.** `map-check`, the bot's paths and `breathFree` have always had one land area. 14a's `splitAt` and the raft must be checked before 14c builds on them. Fallback: keep the bridge as a ford of both realms (no split; the drift as a card only).
- **Risk 3: the dark week feels empty.** With no Sugar the child may only wait. The answer: the starving guards open the map (settle with 🌑 creatures), the Master is gone, and "Await" skips it. The 14h playtest must show that the child acts in it.
- **Risk 4: chapter 4's balance is still out of range** in places (good Medium 50–63 % for four kingdoms, thirsty). Chapter 5's bot builds on chapter 4's; fix or accept that first (the owner's call of chapter 4 › 15).
- **Not in these sessions:** the Warm-blooded kingdom (chapter 6), two-hex creatures, a Flower Meadow, fire weeks, a random raft, a neutral town of another kingdom, real graphics.
- **14a as built** (where it differs from this draft; the decisions of 2 are taken as recommended). (1) `CHAPTERS[5]` is 10.3 with these changes: the catastrophe is named "Cretaceous extinction" (as chapter 4's "Triassic extinction"; the texts say "before the {cat}", and "the the asteroid" read badly), its pulse 2 stays "The asteroid"; no atlas `card` on the catastrophe or its pulses (14f); `homeSide` (new, data): the five biomes of the capital's side, for `data-check`; the pulses' shows `impact` and `dark` fall back to the plain front, and the chain's pictures `asteroid`, `dust`, `noSugar`, `starve`, `burrow` to the plain picture until 14e; `light` and a pulse's `light` and `starve` are data that nothing reads (14c / 14e). The legacy is `{ from: 4, known: [glucose, glycine, nucleotide, water, cellulose, lignin, starch, wax], mol: 'vitaminD' }`; the start has chapter 4's buildings, so the known line names every level of the Meadow (Roots, the Grove, the Seed Meadow and the Cycad Garden need no new assembly). As data alone the chapter runs to its end: the High Sea floods the Lowland (day 37 / 30), the asteroid kills the Reef Shelf and a settlement there (day 58 / 44), the dark winter puts 🌑 on every lit biome and judges the end (day 65 / 51 on Easy / Hard); the capital in the Delta counts with `SETTLE_MIN` creatures of its garrison that tolerate 🌑 and not without them (`chapter-check`, each of the five kingdoms). (2) **The units** of 6.8 with the draft numbers, each with `chapter: 5`, a realm and a child's fact; 🌑 as `dark` in `tol` with `darkWhy`. Where the draft broke a rule of `data-check`, the rule won: the mould keeps the root-web fungus' ❄ (`tol: land, cold, dark`, its variant Water Saving, not Cold Tolerance), the coccolith bloom keeps the mat's ◌ and has no 🌑 (a level 5 microbe colony; the reach table does not need it), the sequoia keeps the dawn redwood's ❄ (its variant Water Saving), the stingless bee's variant is Cold Tolerance (it has ☀ already), Elasmosaurus' combat variant is Camouflage. Reused units get 🌑: the bacterium and the root-web fungus (`deadEater`), Triops (`egg`) — no biome of chapters 1–4 has 🌑, and a creature card shows 🌑 only in a chapter that has it (`shownConds`, `darkChapter` in sim/habitat.js). Spinosaurus is kin of the Reptiles (as the dinosaurs of the map). The new silhouettes borrow drawn ones (`SHAPE_LIKE` in art/units.js: the theropods and the raptor → theropod, the sauropod and the hadrosaur → prosauropod, the ornithopod and the birds → archosaur, Archaeopteryx and the azhdarchid → pterosaur, the stegosaur and the ankylosaur → aetosaur, the ceratopsian → dicynodont, the sea turtle → turtle, the plesiosaur → long neck, the mosasaur and the pliosaur → nothosaur, the sturgeon → pike fish, the lacewing → griffinfly, the bee and the water bug → beetle, the termite mound and the ant colony → mound, Nostoc → colony, the diatom → radiolarian, the mould → fungus, the dinoflagellate → cell, the bloom → mat, the bennettite → cycad, the water flower → quillwort, the monkey puzzle and the redwood → conifer, the magnolia → ginkgo, the small mammals → cynodont, the crocodile → phytosaur; Tempskya uses the tree fern) until 14b / 14d; `data-check` accepts a borrowed shape of chapter 5 only and prints the list. (3) **The 🌑 rules** of 6.1 in `data-check`: every creature with `dark` names its reason and no other has one; in a chapter with 🌑 every link D creature of its lines and map has it (so the root-web fungus, chapter 5's base of the mould, got it); a level 3–5 creature of a line has it only as `deadEater`, `nest` or `waits` — **for animals**: the dinoflagellate (level 4) sleeps as a cyst, as decision 10 says, so microbes and plants are not asked; every kingdom has a 🌑 form at level 1 or 2; a developed form may drop 🌑 in a chapter without it (chapter 1's sulphur bacteria). The reach table (5.2) also asks three biomes of the home side: Arthropods 7 (home 4), Sea Dwellers 5 (3), Microworld 7 (5), Flora 6 (5: Archaefructus with Cold Tolerance also reaches the Polar Sea), Reptiles 4 (3). (4) **The biomes** of 5.2 with the letters of the map's `legend` and `CONDITIONS.dark` (🌑, no adaptation). The renderer draws the new patterns (`drawLand5`: the Delta's channels, the Polar Forest's tall trees with frost, the Gondwana Plain's dry tufts, the Lowland's small ferns, the Chalk Sea's white flecks, the Reef Shelf's rudist cones; the Conifer Forest, the Polar Sea and the Deep reuse conifers, floes and light dots); the battle fields reuse chapter 4's obstacles (`BATTLE_OBSTACLES`, `drawObstacle`) until 14d. New sources: Delta Mud, Swamp Cypress Litter, Dung Field, Chalk Ooze, Rudist Reef; new dwellings: Ammonite Shoal, Amber Tree, Mareld Bay, Maiasaura Nests, Magnolia Grove. (5) **The map** is 8.1–8.3 (`data/maps/ch5.js`), 20 `shuffle` groups, the Jehol bed at 28,4 (`bedSlots` 28,4 · 32,7 · 22,2), `splitAt: 1`. Off the map until their sessions: the drift rafts and the crater (14d; `newGame` skips a type not in `OBJECT_TYPES`; the raft's guard Deinosuchus stands) and the blueprints of melanin and sucrose (14c; their guards stand); chlorophyll is placed (it is in the data since chapter 2). Until 14c the far side (Gondwana, the young Atlantic) is reached only before pulse 1 or by water. (6) The Earth screen opens chapter 5 when chapter 4 has a star ("Chapter 4 is passed … Now lead it into the age of dinosaurs.", "Play chapter 5" next to "Play chapter 4"; a locked teaser "Jurassic – Cretaceous: giants, feathers and the first flowers" before; a line for chapter 5 passed). The start card has the intro of 4 and the line "This chapter is still being built: you can explore its map and play it to the end, but its dinosaurs, light and dark, rafts and balance come in the next versions." `Shift+5` starts it. No goal line yet (the mentor's tutorial stops after chapter 4; 14f). All new texts are in English, Russian and Swedish. (7) **Checks**: `map-check` checks the realms at every stage before the end (water 517 → 541 tiles after pulse 1, one area at every stage; land 472 tiles, one area before pulse 1, then two — 284 with the capital and 164 on the far side — joined only by the pair of drift rafts, one on each side), chapter 5's guard tiers, first needs (the Delta Mud, the Swamp Cypress Litter) and next needs (the Dung Field, chlorophyll), 200 seeds; `chapter-check` the three steps for five kingdoms. Chapters 1–4 bot tables (`--quick`) are unchanged. Shots: `SHOTS_PART=a14` (tools/shots.js) and `earth-ch5`, `ch5-start`, `ch5-start-bottom`, `ch5-map`, `ch5-delta`, `ch5-gondwana` (tools/overlap-shots.js).
- **14b as built** (decisions 2, 3 and 10 as recommended; 6.2's Reptiles with the draft numbers of 6.8). (1) **No new battle trait** (6.1): the Reptiles' line uses `fast`, `tough`, `fly`, `spines` and `crush`; battle-check checks that every trait of chapter 5's creatures is one the battle knows (19 traits). Nothing of the sim changed. (2) **The silhouettes** (`CH5_DINOS` in art/units.js, out of `SHAPE_LIKE`): the small ornithopod (Heterodontosaurus, Oryctodromeus: a small plant eater on two legs, a beak with a fang, bristles on its back), Archaeopteryx (from above: feathered wings with three clawed fingers, a long bony tail with a feather on each side of every bone, teeth), the ground bird (Asteriornis and the wild Confuciusornis: a plump bird with a folded wing, a beak without teeth), the stegosaur (two rows of plates over the arched back, four tail spikes), the ankylosaur (a low armoured body with knobs, flank spikes, horns at the back of the head, a tail club), the big theropod (**new shape `bigTheropod`** for Allosaurus and Giganotosaurus, as 6.2's "chapter 4's with a bigger head": a deep head with blade teeth and a horn over the eye, thick legs, tiny arms), the sauropod (Brachiosaurus, Argentinosaurus: four pillar legs, the front ones longer, a long tail and a neck held high). The other kingdoms' start armies (the line's two first base forms) had two borrowed shapes; both are drawn: Kalligramma's **lacewing** (four broad wings with eyespots, long feelers) and Williamsonia's **bennettite** (a forked trunk, tufts of stiff leaves round a flower-like cone). The other borrowed shapes wait for 14d (`data-check` prints their list). (3) **The level 5 picture** (decision 2): `TALL` in art/units.js names the pictures taller than their box (the sauropod: 1.4 boxes; the extra is above it, so the feet stay on the hex's floor); in battle (`render/battle.js`) it rises above its hex, never wider nor lower than the box, and is lowered only as far as the field's top edge needs (`Art.unit(…, { tall })`, `Art.tallOf`); everywhere else (cards, the map, the atlas) it is scaled into its box. **The field now draws in two passes**: every picture first (the top rows first, so a lower stack stands in front), then every badge (the pH dot, the count, the shots, the claw, the comfort heart), so the neck of a sauropod never covers a count of the stack above it. (4) **The 🌑 chip** (decision 10): `Txt.darkWhy(u)` gives a creature's reason in a few words and `Txt.darkChip(u)` the chip "🌑 …" — `deadEater` "eats dead things", `seed` "its seeds wait in the soil" for a plant and "eats seeds and nests on the ground" for an animal (Asteriornis), `spore` "its spores wait for the light", `egg` "its eggs wait in dry mud", `cyst` "sleeps as a cyst until the light comes back", `burrow` "hides in a burrow underground", `nest` "its nest is underground", `waits` "eats little and waits" (Russian and Swedish too). The chip is on the three creature cards — the Nest's and a dwelling's numbers line (`ColonyUI.statsLine`), the battle panel (`stackLine`), the atlas — and only in a chapter that has the dark (`shownConds`): chapter 4's Triops shows none. (5) **Checks**: battle-check "session 14b" (the Reptiles' and the start armies' shapes drawn; no new trait; the level 5 pictures of chapter 5 measured by a canvas that only measures: the sauropods 1.4 boxes high, never wider nor lower than the box, the other level 5 pictures in it; the field's two passes), the five kingdoms against every guard tier of chapter 5 with their line's base and developed forms (640 battles, none by the round limit; won near / middle / far / boss: Arthropods 100 / 92 / 86 / 0 and 100 / 100 / 93 / 0, Sea 100 / 100 / 93 / 0 and 100 / 100 / 100 / 0, Micro 100 / 92 / 89 / 0 and 100 / 100 / 93 / 0, Flora 100 / 92 / 86 / 0 and 100 / 100 / 93 / 0, Reptiles 100 / 100 / 93 / 0 and 100 / 100 / 93 / 0), 2000 random battles of chapter 5 (1200 of the Reptiles with random instincts; all end, 0 by the round limit), auto = quick 16 of 16 for the Reptiles on seven guards and the Master; `ui-check` (every `darkWhy` of the data has its words, the three creature cards show the chip). Chapters 1–4 bot tables (`--quick`) are unchanged. Shots: `SHOTS_PART=b14` (real taps: the start card with the Reptiles, a battle with the sauropod and the ground bird, an Oryctodromeus stack's card with its chip, the Level 1 Nest with Oryctodromeus), overlap-shots `b14-start`, `b14-battle`, `b14-unit`, `b14-nest` (EN, RU, SV at 873 × 393 and 740 × 360).
- **14c as built** (where it differs from this draft; decisions 8–11 as recommended). (1) **Light** (`sim/light.js`, new): `G.light` starts at `CHAPTERS[5].light` (100) and is kept in the save (an old save gets it back: the pulse's value if the impact has passed, else the start); the impact's `light` sets it by difficulty (Easy 10, Medium 5, Hard 0; `pulseLight`, called by `pulse` in sim/chapter.js). `lightMult()` = Light / 100 multiplies every photosynthesis and nothing else: `processCap` of a process with `light` (the Algae Garden, the Meadow's levels, so their O₂ too), Flora's Nests (`nestSugar`, `colonyNestSugar`), the army's Sugar (`sugarDaily` and chlorophyll's `sugarNight`, `armySugar`). Under `LIGHT_LOW` (50, constants.js) the forest does not grow, and — **new, not in the draft** — no new Algae Garden or Meadow is built: `canBuild` refuses with "Light is {n} %: plants make almost no Sugar in the dark. Keep your Sugar for creatures that live in the dark." and its one way out, the survival list; a molecule's way that leads to a garden leads to the Light card. A chapter without `light` has Light 100 and no chip (chapters 1–4 unchanged: their bot tables are the same). The HUD chip (`#cLight`, beside O₂) is a drawn sun (inline SVG, no new icon) and "100 %"; after the impact a sun behind a grey cloud and "5 %". Its card (`UI.views.light`, ui/light.js): the Sugar a day from light of each colony, each Leader with chlorophyll and each army with algae ("{n} of {full}" when Light is low), the impact's day before it, the forest line for Flora, the starving steps and "the Sugar in your store is your seed bank now" after it, the equation in Advanced, a fact, the buttons to the survival list and the threat map. The colony's flow chart has no "× Light" label: its numbers are already × Light, and the Nest card says "Light 5 %." (2) **The impact's window** (`UI.views.pulse`) adds "Light 100 % → 5 %: plants and algae stop making sugar.", the colonies' Sugar from light before and after, the starving order and a Light button; the threat card's step of the impact says the Light falls and the wild food chain starves, the dark winter's step lists who lives in 🌑 ("only creatures that eat dead things, wait as seeds, spores or eggs, or hide underground"). (3) **🌑** (sim/habitat.js): `DARK_WHY_WORDS` (the eight reasons of the data as words: eats dead things, seeds / spores get it through, its eggs wait in the mud, sleeps as a cyst, hides in a burrow, its nest is underground, eats little and waits), `darkWhyOf`, `darkCount` (a garrison's 🌑 count), `darkReasons`. The survival list leads with the dark from day 3, and a settlement whose end has 🌑 says who needs fresh food with its one way (Evolution, or the Nest of a 🌑 creature); the result's lines say "{list} lived through the dark: {why}." / "{list} starved in the dark: they need fresh food."; the Nest card says "Lives through the dark winter: {why}." or "Dies in the dark winter: it needs fresh food." (the creature card's 🌑 chip is 14b's). (4) **`starve`** (`starveCome`, called by `endDay`): the impact remembers its day (`G.starve`); on day + 1 every wild stack of links 1–2, on day + 3 of links 3–4 that does not tolerate 🌑 **on a tile whose biome becomes 🌑 at the end** is removed (the deep's guards stay: the deep was dark already and its end has no 🌑); a group with none left leaves the map (a hunter's attack on it is dropped), `G.starved` keeps the steps and the event `starve` carries what went. **Never the player's stacks.** The Master starving sets `G.bossStarved`: not a win (the third star needs the bed then). A toast says why: "No light, no plants: the wild plant eaters are starving." / "Now the hunters starve: no plant eaters are left to eat." + "Wild groups gone from the map: {n}." (+ "The Master of the Era starved too."). On Medium (seed 3) the plant eaters' step takes 8 groups and the hunters' 16; 4 guards of the deep stay. (5) **Blueprints** (data/molecules.js, ≤ 8 places in both modes): **sucrose** — the glucose ring and the fructose ring are two whole pieces the child places (not ready), plus the bridge O (glucose C1 – fructose C2) and the fructose ring's O: 4 places; "Nectar": `joinMult` `SUCROSE_JOIN` (0.5) in `joinOffer` (the fight card says "Nectar: your Leader carries sucrose, so they join for half the Sugar."). **Melanin link** — the two rings ready (C₈H₄), the child places N with its H and the two –OH: 3 places in Basic (the H are not counted), `waterDef` 2 in `battleStack` when the battle's conditions have 💧. **Collagen** (the Master's) — the proline and hydroxyproline rings ready, the child builds the glycine: N with **two** H (its free end), C with two H, C, O: 8 atoms, 4 places in Basic; +2 Attack, +2 Defence. **Chlorophyll** as chapter 2 (1 place, the ring ready); its `sugarNight` × Light. Each has its `does` text (what the child learns); melanin and sucrose are now on the map (14a placed their objects). (6) **Checks**: `economy-check --ch5` (each kingdom on Medium: O₂ 22 % by day 10 and 23 % by day 17, inside the gates of day 14 and 28; the impact on day 44 takes the Sugar from light 96 → 0 (Flora 120 → 0) against the run with Light 100, and O₂ falls 28.57 → 28.19); `blueprint-check` (the places of the four, the atoms' spacing, sucrose's C1–O–C2 told apart from trehalose's C1–O–C1); `evolution-check` (every 🌑 creature has its reason's words, a garrison's 🌑 count, the garden × Light, the refusal in the dark, the starving order and a player's stack kept, Nectar half the Sugar, melanin in water only); `chapter-check` (Medium, Easy and Hard: Light 100 → 5 / 10 / 0, the steps on day + 1 and + 3 and none on + 2, the deep's guards, the player's stacks, the Master starving not a win, a save in the dark week, the end in the dark). Shots: `SHOTS_PART=c14` (tools/shots.js) and the `l14-*` screens (tools/overlap-shots.js). **Left for later:** the impact's show, the crater and the dark tint (14e), the mentor's lines (14f), the bot's use of sucrose and the Light by difficulty tuned (14g).
- **14e as built** (section 10, decisions 7, 8 and 13 as recommended; it follows 13e). (1) **The High Sea** (pulse 1, `rain` reused for the sea, `wilds`, `drowns`): the Lowland is sea, a land settlement on it is lost and one with creatures of both realms lives, its guard (Leptoceratops) dies, a Leader with a land army moves to the nearest tile where it breathes. Its window says "Land creatures cannot live in the Lowland now: it is sea. Water creatures can settle it." and, because the map's `splitAt` is this pulse, "The land is two parts now. The far side is reached only by the drift raft, by water armies and by flyers." (the raft is 14d's). (2) **The asteroid** (pulse 2): the Reef Shelf dies with its settlement and its three guards, Light falls (14c's `pulseLight`), the wild food chain starves with its toasts (14c's `starve`), and **the crater is placed** (`placeCrater` in sim/chapter.js: the map's object of type `crater`, 6,25 — never on the map before the impact, `newGame` skips it; a save keeps one). 14d draws the crater and adds its object type; until it is merged the map draws a guarded placeholder (`drawCraterStub` in render/adventure.js, only while `OBJECT_TYPES.crater` is missing) and the object card has its own name and fact ("Crater": about 180 km wide). Its window adds "The asteroid fell into the Reef Shelf and left a huge crater there." and the Master of the Era's day of starving. The banners of 10.3 were changed so the head no longer says "The asteroid!" twice: "A rock from space hit the sea. Dust and smoke hide the sun." and "No light reaches the ground for months. Nothing grows.". (3) **The shows** (render/adventure.js, as 12e / 13e): the impact (`show: 'impact'`): a streak from the north-east to `from`, a white flash, a fireball over the crater, a tsunami ring across the water tiles and the dusk coming in (`IMPACT_HIT`, `IMPACT_DUSK`); the dark winter (`show: 'dark'`): the dusk deepening in waves and frost glinting on the land that turns 🌑. **The dusk over the map** (new): while Light is below 100 the whole map has a dark blue veil (`duskAlpha`: 0.46 × (1 − Light / 100), a little more after the end), and a 🌑 tile has its own darker tint with frost specks (`darkened`, the changed-tile overlay). (4) **The dark winter** judges the end as 14a: the capital counts with `SETTLE_MIN` 🌑 creatures and dies without. (5) **The Master of the Era** (the Great Tyrannosaurus) starves on the impact's day + 3 (14c sets `G.bossStarved`; `starveDayOf(n)` and `bossStarveDay()` in sim/light.js give the day from the pulse's `starve` steps before it comes). Its card, the threat card of the asteroid ("The Master of the Era starves on day {d}, {n} days after the asteroid: beat it before the dark.") and the impact's window say it; the ★★★ row of a chapter with starving reads "The fossil bed found or the Master of the Era beaten before the dark" (and only the part that was done when it is done); the result's tip for ★★★ adds "Or beat the Master of the Era before the dark."; beaten before the dark it gives collagen (14c). The Jehol bed gives ★★★ as chapter 4's bed (no atlas card yet: 14f). (6) **The chain** "why the dinosaurs died" (the data of 10.4) has its five pictures drawn in `CHAIN_ART` (ui/results.js): `asteroid`, `dust`, `noSugar`, `starve`, `burrow`. (7) **Warnings** as 13e (ui/mentor.js, data/hints.js): `dark5` from day 3 (the dark winter: only 🌑 creatures will live, with the survival list), `bridge5` a week before the High Sea (cross now or stay), `pulseNear5` the day before, `pulseRisk5` for a colony on the Lowland that will not live, `pulse1Sea5` after it, `impactWarn5` a week before the asteroid (keep Sugar; the Light card), `impactNear5` the day before, `impactRisk5` for a colony on the Reef Shelf; the HUD's countdown chip shows 🌊, then 💥. (8) **Fixes**: the O₂ chip's week balance now counts the rotting of the week's end in a chapter with Light, so right after the impact (the first day of a week, no photosynthesis) it shows a fall, not "+0.12"; the air card lists the rotting for chapter 5 too and says in the dark "In the dark plants make almost no oxygen, and breathing and rotting go on: the oxygen falls."; the threat card's head on the eve of a pulse says "The asteroid tomorrow" (it said "in 1 days"); at 740 × 360 with the quest chip the HUD hides the Light chip's "100 %" at its tightest step (the sun alone; the number shows again in the dark). Every new text is in English, Russian and Swedish. (9) **Checks**: `chapter-check` "session 14e" for the five kingdoms (the next pulse and its signs; the Master's day of starving = the impact's day + 3; pulse 1: the Lowland's land settlement lost, the both-realm one living, gLow gone, the Leader moved, no crater yet, a land army that reached Gondwana in 2 days before it and not after; the asteroid: the Reef Shelf's guards gone, the crater at 6,25, one crater after a save; the Master gone on day + 3 with no ★★★ row and the "before the dark" text; the capital with 8 🌑 creatures counting, with creatures without 🌑 lost; ★★★ with the bed) and for the chapter (the Jehol bed on a slot reached by a land army, the Master beaten gives collagen and then has no day of starving). Shots `e14-*` (`SHOTS_PART=e14`, real taps), overlap-shots `e14-*`. Chapters 1–4 unchanged (their `--quick` bot tables the same).
- **14d as built** (6, 8.2, 9.3; the decisions of 2 as recommended). (1) **Every creature drawn** (`SHAPE_LIKE` is empty again; `data-check` fails on a borrowed shape of any chapter): 30 new shapes in art/units.js — `CH5_ANIMALS` (the small theropod, the raptor, Spinosaurus, the **tyrannosaur** of the Great Tyrannosaurus, the ceratopsian, the hadrosaur, the crocodile, the azhdarchid, the diving bird, the multituberculate and the small mammal), `CH5_LINES` (the sturgeon, the sea turtle, the plesiosaur, the mosasaur, the pliosaur, the stingless bee, the horseshoe crab, the water bug, the termite mound, the ant colony, Nostoc, the diatom, the mould, the dinoflagellate, the coccolith bloom), `CH5_PLANTS` (the water flower, the monkey puzzle, the magnolia, the redwood). (2) **No new battle trait** (6.1): the traits of chapter 5's creatures are the battle's (Elasmosaurus pierces, the Great Tyrannosaurus crushes and lunges, the Wollemi pine heals with resin, the sequoia's trunk falls, the coccolith bloom sends out coccolithophores); the dinoflagellate's shots are "flashes of light" (`shotWord: 'flashes'`). (3) **The fields** (`drawObstacle`, the numbers of 14a): the Delta's swamp cypress logs and reeds, the Conifer Forest's ferns and conifers, the Polar Forest's tall frosted trees, the Gondwana Plain's dry rocks and egg mounds, the Lowland's ferns and reeds, the Chalk Sea's white shallows, the Reef Shelf's rudist cones, the Polar Sea's floes; the Deep keeps the sea's stones. (4) **The dwellings** of 8.2 each with its own picture (`DWELLING_KINDS[u].look`): the Ammonite Shoal (`shells`), the Amber Tree (`amber`: a tree with resin drops), Mareld Bay (`mareld`: dark water that glows blue), the Maiasaura Nests (`nests`: mud nests with eggs), the Magnolia Grove (`blossom`). (5) **The Lookout** of chapter 5 is a monkey puzzle on a hill (its text and its picture). (6) **The drift rafts** (9.3): chapter 1's whirlpool pair on land (`OBJECT_TYPES.raft`, `raft1` 33,12 ↔ `raft2` 33,16). A Leader whose walk ends on a raft drifts to the other one at once (`raftDrift`): its move points are 0 (the drift takes the rest of the day), and it drifts again only in the next week (`l.raftWeek`). The raft's card says where it goes; with the Leader on it the button "Drift to the far coast". Refusals with one way out (`canRaft`): "drifted on a raft this week already: the next drift in week N" → End day; no army → the capital; creatures that cannot live on land → the Leader card; another Leader on the far raft → pick it; wild animals on the far raft. A land army's walk to the far side is refused by the realm rule with the way "To the drift raft" ("Beat the guard of the raft" while Deinosuchus guards it; `raftWay` in sim/realms.js). A water army never needs it. (7) **The crater** (`OBJECT_TYPES.crater`, `later: true`): drawn, its card's fact (an asteroid about 10 km wide, a crater about 180 km wide), not on the map: `newGame` skips a type marked `later`; 14e's impact places it. (8) All new texts are in English, Russian and Swedish. (9) **Checks**: battle-check "session 14d" (the shapes, the fields' pictures, numbers and open sides in 30 seeds, the shooters' words, the Master at 32,9 by its Lair at 31,9, each trait of chapter 5 at work in battles of its realm's fields — `pierce`, `resinHeal` and `fallingTrunk` also by hand —, the coccolith bloom's coccolithophores, auto = quick 28 of 28 for four kingdoms on seven guards of the new fields); the 14b part still passes (640 ring battles, 2000 random battles of chapter 5 with none by the round limit, auto = quick 16 of 16); evolution-check "session 14d" (23 checks: the raft pair, the crater `later`, the guard; after pulse 1 the refusal leads to the raft's guard, then the raft; the drift, mp 0; the same week refused with End day, the next week back; a water army refused; the far raft taken → pick; the monkey puzzle's text; the five dwellings: own and kin with comfort, a stranger's without; their looks); ui-check item 8 (every dwelling look has its picture, the raft's button and action, the way's label); data-check with an empty `SHAPE_LIKE`. Chapters 1–4 bot tables (`--quick`) are unchanged. Shots: `SHOTS_PART=d14` (real taps: the Amber Tree, the Great Tyrannosaurus, the Lookout, the refusal with "To the drift raft", the raft's card, the drift, the refusal of a second drift with End day, battles in the Conifer Forest, on the Gondwana Plain and on the Reef Shelf), overlap-shots `d14-dwelling`, `d14-boss`, `d14-lookout`, `d14-raft`, `d14-raftno`, `d14-battle`, `d14-reef` (EN, RU, SV at 873 × 393 and 740 × 360). Left: the coccolith bloom's Sugar by Light (14c), the crater placed by the impact (14e).
- **14f as built** (section 12 and the "to check" facts of 3.9; it follows 13f). (1) **The facts of 3.9**, checked with web searches before the cards were written: the Korsaröd fern is *Osmundastrum pulchellum* now (Bomfleur, Grimm and McLoughlin 2017); its closest living relative is the cinnamon fern; the royal fern of the Swedish west coast (*Osmunda regalis*, *safsa* or *kungsbräken*) is a cousin; the Swedish name of the creature was "Korsarödsträjon" (*träjon* is the male fern), now "Korsarödssafsa"; central Skåne has about a hundred volcanic necks (Jurassic, true); *Tylosaurus ivoensis* and the hesperornithid sea birds of Ivö: true; the leptoceratopsid (Lindgren et al. 2007) is the first neoceratopsian of Europe; the theropod's leg bone was described by Poropat et al. 2016 from an older find, so the card says "a leg bone", not "a 2016 find"; the charcoal flowers of Åsen were found by Friis and Skarby (1981), *Scandianthus* was named in 1982; Alvarez et al. 1980 did use Stevns Klint (UNESCO 2014); Limhamn's limestone is "the first few million years" after the asteroid (the Danian), not the first million; *vätteljus* and *åskviggar* are real folk names of belemnites; the Tanis study is During and colleagues of Uppsala (2022), not Ahlberg; Wiman named *Euhelopus* as *Helopus* in 1929 and its skeleton stands in Uppsala; Siljan is about 377–380 million years old and about 52 km wide; NordGen runs the Svalbard seed vault; collagen in dinosaur bone is "maybe, still debated"; Tyrannosaurus' bite "the strongest of any land animal we know". The Rudist Reef gives carbon (the game's source), and its card says so. (2) **The atlas cards** of 12.2 (`data/atlas.js`, `chapter: 5`, 50 cards, every fact ≤ 25 words, `see` and `src` for each, "with an adult" home tries on lightNeeded, sugarsOfSugar, fungiDead, mareld and asteroidCard): Light, the food chain from the bottom, the energy tenth, the asteroid, iridium, the Deccan Traps, the dark winter, who lived, the fern spike, mammals of the night, the small and hidden, the High Sea ("The sea rose", the pulse's card), the young Atlantic, drift rafts, the Jurassic and the Cretaceous names, chalk, sauropods, the digging dinosaur, feathers first, birds are dinosaurs, dinosaur colours, the dark sea lizards, Skåne's sea, Sweden's dinosaurs, the fern's chromosomes, Mary Anning, a head on the wrong end, the nautilus, elf candles, clam reefs, the first flowers, pollinators, the fake butterfly, the sugar in your bowl, living fossils, colonies, mareld, glass houses, fungi eat the dead, good mothers, the polar night, the king, old protein, Siljan; the fossils of the Korsaröd fern, a feather, Mary Anning's plesiosaur, a dinosaur egg, Spring in Tanis, and the Jehol bed. Two rows of 12.2 became one card each ("The sea rose" is `highSea`, "Spring in Tanis" is `fossilTanis`); "Chalk is made of algae" is chapter 4's `chalkAlgae`, linked from `cretaChalk`. `CHAPTERS[5]` now names the cards: the catastrophe `darkWinter`, pulse 1 `highSea`, pulse 2 `asteroidCard`. **Pictures** (ui/atlas.js): a creature, a molecule, a biome or the chain's picture for each card, the dug bed for Jehol. **Openers** (sim/atlas.js, "chapter 5"): meeting, hiring or evolving a creature opens its concept card (`CH5_MEET`), a chapter 5 dwelling opens its card (`DWELLING_CARDS_5`), a blueprint (melanin, sucrose, collagen), a captured source (Chalk Ooze, Rudist Reef), a visited raft or crater, a fossil, entering a biome (Chalk Sea, Polar Forest, Reef Shelf, Lowland or Gondwana), the Light card, the pulses, the first starving, the first battle after the Light card, day 2 and the chapter's end. (3) **The goal line** `TUTORIAL_CH5` (data/hints.js, ui/mentor.js `target5`): the Light chip → the Delta Mud → the chlorophyll blueprint (skipped when no Leader can breathe on its tile: the land blueprint for a water army) → the Gene Vault → the creature card's 🌑 ("Who lives in the dark? See 🌑 on the card of {unit}": opens that card) → {n} settlers that live in the dark for a biome of the home side → the colony there → the Incubator and the second Leader → "Put {n} creatures that live in the dark into the capital's garrison: {have} of {n}" (re-checked each day: its way is chapter 3's way to a dry home: the Evolution of a 🌑 variant, the Nest, then the garrison) → "Now settle {k} biomes that stay". The home plan skips biomes off the home side and the capital's own biome. New hints: `welcome5` (day 1, button Light), `starve5` (the first starving, button Will survive), `capital5` (from week 5 while the capital has fewer than 8 🌑, button Show the way). 14e's `dark5`, `bridge5`, `pulseNear5` and `impact*5` are reused, not duplicated. **New, not in the draft:** a kingdom with no creature of a realm (the Reptiles never swim) gets the survival list as a refusal's way out (`realmWayOut`). (4) **Mentors:** `lines[5]` (greeting and the catastrophe line) for Ada, Otto, Mira and Leo. (5) **Quests** (`QUEST_ORDER_CH5`): `darkHome` ("Put {n} creatures that live in the dark into the capital's garrison", 8 Sugar), `cross` ("Cross to Gondwana before the sea rises", offered only before pulse 1 when the Gondwana Plain is far, its place the nearest reachable tile of it), `feather` ("Find the fossil with feathers", an unguarded fossil). "Drift on a raft" is left for 14d (the raft is its object). **Quiz:** 26 questions of chapter 5. (6) **A loss with no biome** (every chapter): the result says "Life held on in no biome: {k} were needed.", not "Almost!". (7) **Checks:** `i18n-check` (ru + sv: all translated; the Swedish school words *fotosyntes*, *näringskedja*, *nedbrytare*, *pollinering*), `quests-check --ch5` (26 questions, the order, the three new kinds in scenes, five kingdoms × three difficulties; its doer of a settlement now takes a Leader with enough settlers first), `newbie-check` item 12 (on Easy each of the five kingdoms reaches, by the goal line alone, a capital with 8 🌑 creatures and one more biome that stays, before the impact), chapters 1–4 bot tables unchanged. Shots: `SHOTS_PART=f14` (tools/shots.js, real taps: the welcome's Light button, the 🌑 step opening its card) and the `f14-*` screens (tools/overlap-shots.js, EN, RU and SV at 873 × 393 and 740 × 360). **Left for later:** the raft quest and the raft's card opener on the object (14d), the bot's use of the goal line (14g), the playtest of the texts with a child (14h).

## 15. Open questions

Questions 1–16 are in the table of section 2. Smaller ones, with a recommendation:

| Question | Recommended |
|---|---|
| Does 🌑 need its own icon colour on the threat map (red, yellow, green)? | Yellow ("the conditions will change"), as any added condition; the threat card's first line says "becomes 🌑 Dark". |
| Should the Light fall step by step (the Deccan haze before the impact)? | No: one fall at the impact. The Deccan Traps are a card. |
| Is "eats dead things" true for a level 5 termite mound? | Yes: termites eat dead wood; the mound is the colony. |
| The Microworld and the Arthropods reach seven biomes: too easy? | Accept as true biology; balance with `nFor` and `unitCosts` in 14g, as 13g did. |
| Ichthyosaurs as wild guards of the polar sea, though they died out before the asteroid? | Accept: the era is 135 million years; the card says when they died. The same for Allosaurus and Brachiosaurus in a game that ends at 66. |
| Mesozoic amber from Myanmar | The cards avoid it (its trade funded a war since 2017, and many scientists stopped using it); the bee and ant cards use New Jersey and Spanish amber. |
| Should Light hurt the Leaders' armies (no Sugar for instincts)? | No: instincts are paid from the store as before. The store is the lesson. |
| Facts marked "to check" | **Checked in 14f** (› 14 "14f as built" (1)). Was: check in 14f: the Swedish royal fern, the Skåne volcano count, the 2016 theropod, Friis and Skarby 1981 (Åsen), Alvarez' use of Stevns, Limhamn's Danian limestone, *vätteljus*, Euhelopus in Uppsala, Siljan's size, NordGen, the stingless bee's age and bite, the Jurassic water bug's genus. If a fact is wrong, the card drops the Swedish link, not the creature. |
| Fungi as a kingdom | No (decision 1): the stub and the old lines in world.md and kingdoms.md go when the owner agrees. |
| How long is a game of chapter 5? | About as long as chapter 4. Measure it in 14h; if longer, cut days. |

Sources for the science (for the atlas cards' source comments): Alvarez et al. 1980 (*Science*) on iridium; Hildebrand et al. 1991 (*Geology*) on the Chicxulub crater; Renne et al. 2013 (*Science*) on the date; Schulte et al. 2010 (*Science*) and Hull et al. 2020 (*Science*) on the asteroid as the main cause; Schoene et al. 2019 and Sprain et al. 2019 (*Science*) on the Deccan pulses; Keller on the Deccan side; Brugger, Feulner and Petri 2017 (*Geophysical Research Letters*), Lyons et al. 2020 (*PNAS*) and Senel et al. 2023 (*Nature Geoscience*) on the impact winter; Robertson et al. 2004 (*GSA Bulletin*) and 2013 on survival and fires; Sheehan and Fastovsky 1992 (*Geology*) on river survivors; Field et al. 2018 (*Current Biology*) on ground birds; Larson et al. 2016 (*Current Biology*) on seed-eating birds; Maor et al. 2017 (*Nature Ecology & Evolution*) on night-active mammals; Wilson Mantilla et al. 2021 (*Royal Society Open Science*) on Purgatorius; Vajda, Raine and Hollis 2001 (*Science*) on the fern spike; Vajda and McLoughlin 2004 (*Science*) on the fungal spike; Tschudy et al. 1984 (*Science*); Kitchell et al. 1986 (*Paleobiology*) on diatom resting spores; Bown 2005 (*Geology*) on nannoplankton; Kruta et al. 2011 (*Science*) on ammonite larvae; DePalma et al. 2019 (*PNAS*) and During et al. 2022 (*Nature*) on Tanis; Bomfleur, McLoughlin and Vajda 2014 (*Science*) and Bomfleur, Grimm and McLoughlin 2015 on the Korsaröd fern; Lindgren and Siverson 2002 (*Transactions of the Royal Society of Edinburgh*) on *Tylosaurus ivoensis*; Lindgren et al. 2007 on the leptoceratopsid of Skåne; Lindgren et al. 2010 (*PLoS ONE*), 2014 (*Nature*) and 2018 (*Nature*) on mosasaur fins and melanin; Friis and Skarby 1981 (*Nature*) on Åsen's flowers (to check); Sun et al. 2002 (*Science*) on Archaefructus; Gomez et al. 2015 (*PNAS*) on Montsechia; Lloyd et al. 2008 (*Proceedings B*) on the Cretaceous Terrestrial Revolution; Labandeira et al. 2016 (*Proceedings B*) on kalligrammatids; Ren et al. 2009 (*Science*) on scorpionflies; Peris et al. 2017 (*PNAS*) on beetle pollinators; Wilson, Carpenter and Brown 1967 (*Science*) on Sphecomyrma; Prasad et al. 2005 (*Science*) on grass in dinosaur dung; Chin and Gill 1996 (*Palaios*) on dung beetles; Lomax and Racay 2012 (*Ichnos*) on the horseshoe crab's death march; Luque et al. 2019 (*Science Advances*) on Callichimaera; Hirayama 1998 (*Nature*) on Santanachelys; Varricchio et al. 2007 (*Proceedings B*) on Oryctodromeus; Field et al. 2020 (*Nature*) on Asteriornis; Zhang et al. 2010 (*Nature*), Li et al. 2010 (*Science*) and Smithwick et al. 2017 (*Current Biology*) on dinosaur colours; Bell et al. 2017 (*Biology Letters*) on Tyrannosaurus skin; Godefroit et al. 2014 (*Science*) on Kulindadromeus; Hu et al. 2005 (*Nature*) on Repenomamus; Chiappe et al. 1998 (*Nature*) on Auca Mahuevo; Horner and Makela 1979 (*Nature*) on Maiasaura; Druckenmiller et al. 2021 (*Current Biology*) on Arctic nesting; Ibrahim et al. 2020 (*Nature*) and Sereno et al. 2022 (*eLife*) on Spinosaurus; Fischer et al. 2016 (*Nature Communications*) on the ichthyosaurs' end; Myhrvold and Currie 1997 (*Paleobiology*) and Conti et al. 2022 (*Scientific Reports*) on sauropod tails; Schweitzer et al. 2007 (*Science*) on collagen; Haq 2014 (*Global and Planetary Change*) on Cretaceous sea level; Foster et al. 2017 (*Nature Communications*) on CO₂; Censky et al. 1998 (*Nature*) on rafting iguanas; Lindeman 1942 (*Ecology*) on the tenth of energy; Stevns Klint (UNESCO) for the place.
