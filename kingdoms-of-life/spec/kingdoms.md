# 7. Kingdoms and creatures

> Part of [SPEC.md](../SPEC.md). A Russian copy: [kingdoms_RU.md](kingdoms_RU.md) (not kept in sync). All numbers are a draft for `battle-check.js` and the bot. The facts have had a first check; each one gets a source when the atlas is written.

## Kingdoms

| Kingdom | Chapter | Kingdom trait | Play style |
|---|---|---|---|
| **Arthropods** | 1 | Chitin: −20 % damage from shots | tough, a lot of armour |
| **Sea Dwellers** (molluscs, echinoderms, the first fish) | 1 | Swimmers: +2 Leader movement points a day | fast on the map, limestone shells |
| **Microworld** (single-celled life) | 1 | Division: at the start of a round, stacks of levels 1–2 bring back 10 % of those lost in this battle | a swarm: cheap, many, no need for planet O₂ |
| Flora | 3 (session 12b) | Photosynthesis in the Nests: each Nest makes +2 Sugar a day; forest grows round its colonies, where its armies move for 1 | slow and tough, healing, a falling trunk ([chapter3.md](chapter3.md) › 6.5) |
| Fungi | 2 | Decay: Marine Snow (humus on land) gives twice as many atoms | they return resources |
| Reptiles | 4 (session 13b) | Scales: every Reptile tolerates ☀ drought, the desert is home | strong and expensive: few stacks, hard to kill ([chapter4.md](chapter4.md) › 6.2) |
| Mammals (id `warm`, the Warm-blooded) | 6 (session 16b) | Warm blood: every Mammal lives in 🧊 hard frost and eats Sugar every night (the food: session 16c) | team play: Together in battle and the instincts Huddle, Pack Hunt, Alarm Call (session 16d) ([chapter6.md](chapter6.md) › 6.2, 9.4) |

Session 15d (owner's note 5): every kingdom's Leader is drawn as a creature of its line carrying the kingdom's flag (the trilobite, the nautilus, the amoeba, Flora's Spore Wind as a walking fern sprout with spores blowing behind it, a little dinosaur; the second Leader another creature: [adventure.md](adventure.md) › Leader). The prototype has the first three; Flora is playable from chapter 3 (session 12b: its Leader is the Spore Wind, a flag with a leaf and a swirl of spores; its line, instincts and traits are in [chapter3.md](chapter3.md) › 6.5 and [battle.md](battle.md) › Flora); the Reptiles are playable from chapter 4 (session 13b: a teal flag with a scale emblem and a small sun behind it, names of the desert and the sun; the line and the instincts Bask, Tail Drop, Boom are in [chapter4.md](chapter4.md) › 6.2 and [battle.md](battle.md) › The Reptiles; session 14b: in chapter 5 they are the dinosaurs and the birds — Oryctodromeus, Archaeopteryx and Asteriornis, Stegosaurus and Ankylosaurus, Allosaurus and Giganotosaurus, Brachiosaurus and Argentinosaurus, each drawn, the sauropods' picture taller than a hex; their two 🌑 forms are the burrower and the ground bird, [chapter5.md](chapter5.md) › 6.2, › 14 "14b as built"). The others are listed so that the data structure is built for them from the start.

Session 16b: the Mammals are the sixth kingdom, playable in chapter 6 only (decisions 1–5 of [chapter6.md](chapter6.md) › 2): a deep red flag (`#d32f2f`, not the draft's `#ef5350`, which stood too close to the Arthropods' orange) with a paw; the Leader a small furry Purgatorius holding the flag, the second Leader a Norway lemming under the same flag; names of fur and the cold (Whisker, Tusk, Woolly, Snowpaw, Hoof, Muzzle, Bristle, Snug; RU Усик, Бивень, Пушок, Снеголап, Копытце, Мордашка, Щетинка, Тёплыш; SV Morrhår, Bete, Ullis, Snötass, Hov, Nosis, Borst, Gosig); the start army of the line's two first base forms (20 Purgatorius, 8 Icaronycteris) as every kingdom's. Until session 16d it has no instincts: the start card and the Leader card say that Together and the three instincts come. Birds stay with the Reptiles; seals and whales are the Sea Dwellers'.

## Level template

The base form. The developed form is about 25 % stronger and 30 % more expensive. Each creature differs from the template through its own feature.

| Level | Attack | Defence | Damage | Health | Speed | Growth per week | Price |
|---|---|---|---|---|---|---|---|
| 1 | 3 | 3 | 1–2 | 5 | 5 | 12 | 1 Protein, 1 Sugar |
| 2 | 5 | 5 | 2–4 | 12 | 5 | 8 | 2 Protein, 2 Sugar |
| 3 | 8 | 7 | 4–7 | 25 | 6 | 5 | 4 Protein, 3 Sugar |
| 4 | 11 | 11 | 8–14 | 55 | 6 | 3 | 10 Protein, 6 Sugar |
| 5 | 16 | 15 | 18–30 | 140 | 7 | 1 | 25 Protein, 15 Sugar |

**Legend:**
- **Body:** neutral, limestone, acidic ([battle.md](battle.md)).
- **Tolerates:** ❄ cold, ⬇ depth, ◌ stagnant water. It applies to both forms unless an arrow is shown; the environment variant adds its own condition.
- **Link** in the food chain: 1 producers … 4 top predators, D — decomposers.
- **O₂** — the minimum planet O₂; only large creatures of levels 4–5 need it.

**Data rule:** in every kingdom, levels 1–2 give both ❄ and ⬇, and one of the forms can get ⬇ ◌. So after the glaciation all five biomes where life can remain are reachable ([world.md](world.md)). `tools/data-check.js` checks this.

## Arthropods

| Lvl | Base → developed | Link | Body | Tolerates | O₂ | Feature | Variant: environment / combat |
|---|---|---|---|---|---|---|---|
| 1 | Trilobite → Asaphus kowalewskii (Ordovician, found near Saint Petersburg, eyes on stalks) | 2 | neutral | — | — | rolls up: Defend gives +60 % instead of +30 % | Cold Tolerance / Limestone Shell (trilobites really had a shell of calcite) |
| 2 | Chasmataspis (Ordovician, a relative of horseshoe crabs and sea scorpions) → horseshoe crab Lunataspis (end of the Ordovician; blue blood: copper instead of iron) | 2 | neutral | ◌ | — | fast (Speed 7) → a tough "living fossil" | Deep Dwelling / Spines (tail spine) |
| 3 | Sea scorpion → Megalograptus | 3 | neutral | — | — | grasping claws: the target does not strike back | Thrifty Breathing / Keen Eyes |
| 4 | Anomalocaris (Cambrian) → Aegirocassis (Ordovician, 2 m, a relative; filters water like a whale) | 4 → 2 | neutral | — | 12 % | predator, two strikes → huge health | Deep Dwelling / Camouflage |
| 5 | Pentecopterus → Jaekelopterus (Devonian, 2.5 m: not yet in chapter 1) | 4 | neutral | — | 13 % | a strike hits two hexes in a row | Cold Tolerance / Spines |

## Sea Dwellers

| Lvl | Base → developed | Link | Body | Tolerates | O₂ | Feature | Variant: environment / combat |
|---|---|---|---|---|---|---|---|
| 1 | Pikaia (a chordate, a relative of our ancestors) → conodont (tooth-like elements in the mouth) | 2 → 3 | neutral | — | — | fast and weak | Cold Tolerance / Swift Movement |
| 2 | Sea urchin → starfish (regrows its arms) | 2 → 3 | limestone | ⬇ | — | spines (like Spines) → regenerates 10 % health a turn | Thrifty Breathing / Venom |
| 3 | Arandaspis → Astraspis (jawless fish in armour) | 2 | neutral | — | — | armour: +3 Defence | Cold Tolerance / Keen Eyes |
| 4 | Orthoceras → Actinoceras (bigger, with a heavy straight shell) | 3 | limestone | ⬇ | 12 % | jet propulsion: jumps over stacks and obstacles | Thrifty Breathing / Camouflage |
| 5 | Endoceras → Endoceras giganteum (shell longer than 3 m — one of the largest predators of the Ordovician) | 4 | limestone | ⬇ | 13 % | tentacles: hits two adjacent enemies | Cold Tolerance / Spines |

## Microworld

The ones studied at school: bacteria, Chlamydomonas, Volvox, amoeba, Paramecium. Many of them are known from living species: the atlas says that their ancient relatives already lived then. Microworld does not need planet O₂.

| Lvl | Base → developed | Link | Body | Tolerates | Feature | Variant: environment / combat |
|---|---|---|---|---|---|---|
| 1 | Bacterium (decomposer) → sulfur bacterium (at the smokers it makes sugar from hydrogen sulfide; gives off sulfuric acid) | D → 1 | neutral → acidic | ◌ | cheap, very many | Deep Dwelling / Camouflage |
| 2 | Chlamydomonas → Volvox (a ball of thousands of cells) | 1 | neutral | — | flagella: Speed 7 → a lot of health | Cold Tolerance / Swift Movement |
| 3 | Amoeba → Arcella (an amoeba with a house) | 2 | neutral | ◌ | "eats whole": +50 % damage to stacks with less than half health | Deep Dwelling / Acid Secretion (the amoeba's food vacuole really is acidic) |
| 4 | Paramecium → Stentor (regrows from a small piece) | 2 | neutral | — | shooter (trichocysts — threads it fires) → shooter that brings back 10 % of its lost a turn | Thrifty Breathing / Keen Eyes |
| 5 | Cyanobacterial mat → stromatolite (the oldest traces of life, 3.5 billion years) | 1 | neutral | ◌ | slow (Speed 2) → does not move, each turn spawns a stack of bacteria next to it; in a Leader's army +1 Sugar a day | Cold Tolerance / Limestone Shell (stromatolites really lay down limestone) |

**The prototype (session 6b): what was built differently.**

- **Division** is a trait of the creatures, not of the Leader: a garrison of levels 1–2 divides in a hunter's raid too.
- **Numbers.** Bacterium: Attack 2, Defence 2, Health 4, 0.6 Protein + 0.6 Sugar, 20 a week (cheap and many: the start army of 20 bacteria and 8 Chlamydomonas is a little weaker than the other kingdoms', its strength word over the near guards about 0.1 higher); the other creatures as in `data/units.js`.
- **Decomposers.** The bacterium (link D) has the trait `decomposer`: when bacteria of the army live through a won battle, the Marine Snow is × 1.5 (the atlas card "Decomposers"). The sulfur bacterium is a producer (link 1, chemosynthesis) and loses it.
- **Stentor** heals 10 % of the Health its stack lost at the start of its turn (at least 1).
- **Stromatolite:** at the start of its turn it sends out 3 bacteria for each stromatolite onto a free hex next to it (or into the stack it sent before), only in the first 3 rounds — without the limit a mat that sends bacteria for ever made battles that never end. The bacteria fight for its side and stay in the water afterwards (not part of the army, not counted in the losses). In a Leader's army each stromatolite makes 1 Sugar a night.
- **The virus:** the bacteriophage hits Microworld × 2; the forecast says "a virus attacks cells", the first battle with one opens the card "What a virus is".
- **Hunters:** sea scorpions do not hunt the Microworld (`notFor` in `data/chapters.js`): its hunters are conodonts and jellyfish, as the arthropods'. With sea scorpions the bot's careful player won Medium on 0 % of the seeds: 6 of them beat every Microworld garrison of the depths.
- **Atlas:** besides the creatures, five concept cards: Cells, Microorganisms (Division, and the yeast-and-balloon experiment at home), What a virus is, Decomposers, Chemosynthesis.

## Wild creatures of chapter 1 (neutrals only)

| Creature | Link | Feature |
|---|---|---|
| Jellyfish | 3 | stinging cells: Venom |
| Hallucigenia (Cambrian) | 2 | spines on its back: Spines |
| Wiwaxia (Cambrian) | 2 | armour of scales: +4 Defence |
| Stromatoporoid (a reef-building sponge) | 2 | does not move; guards settlement sites and blueprints |
| Bacteriophage (a virus) | — | damage × 2 against Microworld; cannot live without a cell — atlas card "What a virus is" |
| Foraminifer (session 10f; a single cell, from the Cambrian) | 2 | a shell of chalk (CaCO₃): a limestone body — acid hits it × 1.5; slow (Speed 3), Defence 8; tolerates ⬇ |
| Radiolarian (session 10f; a single cell of the plankton, from the Cambrian) | 2 | a glass (SiO₂) skeleton with long spines: a small shooter (4 shots; really its sticky threads catch food far from the cell — the atlas says the game simplified it); fragile (Health 8); tolerates ❄ |

**Session 10f: the marine single cells with mineral shells.** Foraminifera and radiolarians are real Ordovician protists, so they belong to the Microworld's world, but its five tiers (base and developed form each) stay as they are: they are wild creatures with `kin: 'micro'`. On the map they guard the Radiolarian Swarm (`gSwarm`: 7 foraminifera, 6 radiolarians on Medium, a middle guard — battle-check ratio 0.55–0.64, beside the Jellyfish Polyps' 0.61–0.71), and the swarm is a dwelling of radiolarians that any kingdom can hire from (a weak group of them offers to join like any other). In a Microworld army (or garrison) a kin stack fights as the Microworld's own: Division brings back its dead, a bacteriophage hits it × 2, and the army keeps its comfort; in another kingdom's army it is a stranger. Why so: it reuses the dwelling, join, pH and shooter rules, gives the Microworld a level-2 shooter and the Arthropods' chitin another job, and the chalk shell is the same limestone rule as the shells of the Sea Dwellers (the vinegar experiment). Price 1.5 Protein + 1.5 Sugar each, 8 a week (6 at the swarm).

Creatures of the chapter's other kingdoms can also be neutrals, but only of kingdoms already built: until session 6 (Microworld), the wild ones and the second of the two kingdoms. *Session 6b:* the Microworld always meets each guard's `army` from the map (`alt` replaces it only when it holds creatures of the player's kingdom); Microworld creatures are not neutrals yet.

**Hunters of chapter 1:** a pack of conodonts, sea scorpions, jellyfish — from those not in the player's kingdom (sea scorpions not for the Microworld: they hunted animals).

**Master of the Era of chapter 1 — the Great Anomalocaris** in the Equatorial Sea. One huge stack (link 4): two strikes a turn, every 3 rounds a "Lunge" — an attack across the whole field. Reward — the ATP blueprint and ★.
