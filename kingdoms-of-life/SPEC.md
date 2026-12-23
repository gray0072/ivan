# Kingdoms of Life — SPEC

Spec of the game `kingdoms-of-life`. Shared repo rules live in the root `SPEC.md` and `AGENTS.md`; only this game is here. A Russian copy is in [SPEC_RU.md](SPEC_RU.md) (not kept in sync).

> **Status (2026-12-22): spec agreed; prototype session 1 done — the map, the Leader, fog, atom sources, day and week, the start screen, saving, cheats, English and Russian, chapter 1 data and checks; session 2 done — the capital window, the colony processes and the flow diagram, Sugar, Protein, DNA, planet O₂, Nests and hiring, the garrison, the Metabolism Exchange, the Leader Incubator, the science mode; session 3 done — the Blueprint Book, the assembly screen in two modes (drag and tap, big molecules from blocks), building molecules open their buildings, artifact molecules on the Leaders; session 4 done — the hex battle (turn order, damage with pH and the food chain, instincts paid with Sugar, the neutrals' AI, auto and quick battle, the estimate on the map, Marine Snow, skills on a new level); session 5a done — evolution from the Nest (two variants, DNA, the era rule), who can live where (travel warnings, settling, the survival counter), settlements, moving hunters with their way on the map, the mutation of the week; session 5b done — the catastrophe and its window, the result with its stars and checkpoints, the progress, the Earth screen, the Atlas of Life, four mentors with their hints, the tutorial of the first days, the bot (`tools/bot.js`, docs/balance.md); session 6a done — balance (a careful player wins Medium on most seeds and Hard sometimes), labels kept clear of the HUD, opaque HUD chips, Russian templates with names in the nominative; session 6b done — the third kingdom, the Microworld: its five levels and traits in battle, five atlas cards about cells, microorganisms, viruses, decomposers and chemosynthesis, balanced with the bot like the other two; session 6c done — polish: toasts that do not cover what matters nor crowd, equal kingdom cards on the start screen, Hard evened out for the three kingdoms, new UI checks (`tools/ui-check.js`, `tools/newbie-check.js`, `tools/overlap-shots.js`) and the bugs they found fixed; session 6d done — a member of the gallery: an installable PWA that works offline (icons, manifest, `core/update.js`, `sw.js`), READMEs in English, Russian and Swedish, the screenshot and the gallery card, the switcher EN · RU · SV with SV greyed until Swedish comes; the Earth button labelled, the ATP phosphates spaced out, "Victory, but costly" on the battle card, the pop-up kept off the Leader button on a small phone; session 7a done — the town and the troops as in HMM3: the colony screen as a drawn town with a card per building and the garrison and visitor rows, the Leader enters a colony by swimming onto it (the Town button, key C), stacks split, merged and moved on the Leader card and in the town, a settlement founded with part of a stack, a path that goes round objects and enters only its target; session 7b done — shooters seen at a glance (a target badge with the shots left, aims on the enemies they can shoot, "shooter / melee" in the panel and on the cards) and the side of a melee attack chosen by tapping one of the arrows around the enemy; session 7c done — a playtest with real taps and the UI sweep: opaque windows and battle panel, a process tile that says which atom it lacks, whole words in the town, a battle panel that does not scroll on a small phone, a warning on a site whose biome will not last; session 8a done — more of HMM3: a weak group offers to join the army for Sugar (or goes away), Sunken Carcasses with a choice of atoms or experience, the Jellyfish Polyps (a creature dwelling: captured, weekly growth, hiring, hunters take it back), a Tide Pool that trains Attack or Defence once, the Shell Wall of a settlement (+3 Defence against hunters). session 8b done — a newcomer's mistakes: a Sugar floor against the hire-all soft-lock, warnings on the Nest, Exchange and Evolution cards, advice that follows a winning plan, mistake hints, every hint and way out reachable on three difficulties, the texts reviewed in English and Russian; session 8c done — sound: soft synthesized effects for the map, the town, the assembly and the battle through one shared volume, the Sound On / Off switch on the start screen and in the menu; session 8d done — Swedish: every text translated with the school terms, the SV switch active; session 9a done — the goal line leads to the first settlement (the Upwelling, the DNA link, the Gene Vault, the cold variant, the settlers, the site), Max keeps the settlement's Sugar, no End day where Hire was, the walk stops only for what is near the way, the difficulties Explorer / Scientist / Expert with Explorer first, Nests named by their creature, instincts explained before use, the creature cards in a child's words; session 9c done — the glaciation spreads over the map before its window, surviving settlements glow and the dead fade, a win with its stars, biomes and atlas cards, a gentle loss with one tip and its atlas card, chapter 2 as a locked era on the Earth screen; session 9d done — the mentor's quest of the week (like HMM3's Seer's Hut, always doable that week, small rewards) and a question of the week from the opened atlas cards; session 9b done — richer battles as in HMM3: neutral groups split into 2–4 stacks, the sea cucumber shoots (so Chitin matters), comfort gives a stack of one kingdom at home a chance to act again, the Shell Wall drawn on the field; session 10a done — molecules partly ready: day 1's glucose opens with only its five –OH groups left, later big molecules with their carbon skeleton, an "all N" button beside each tray ball that pulses until used, day 1's glucose in 3 taps; session 10c done — map layers: Danger (guards by strength, the hunters' ways and grounds, the biomes the catastrophe takes) and Life (where my army or my Nests' creatures can live, the biomes that still need life), with a legend; session 10d done — the fossil map and the fossil bed (each studied fossil lifts a piece of the map; with 3 of 5 the bed is marked; digging there gives the third star: the fossil bed found or the Master of the Era beaten); session 10f done — marine protists: foraminifera (a chalk shell that acid hurts) and radiolarians (a small shooter), a Radiolarian Swarm dwelling with its guard, kin of the Microworld, atlas cards on rocks made of tiny shells and plankton; chapter 2 session 11a done — the data and the frame of "Onto Land": chapters by number, 34 creatures, 9 biomes, the realms 💧 Water and 🐾 Land as data, the 40 × 28 map, the start card with a small legacy, opened from the Earth screen (Shift+2); session 10b done — Medium balance through the mid-chapter neutral groups (the Nitrogen guard 7 Wiwaxia, the jellyfish hunter 12, the sea scorpion hunter 4): good bot Medium on 96 seeds Sea 70 %, Microworld 76 %; chapter 2 session 11b done — two realms on the map: the hard realm rule (fish do not walk), every refusal with one line why and one button that fixes it, Leaders swapping stacks, hunters by realm, the Leader Incubator at Centre 1, the Lookout tree; chapter 2 session 11d done — creatures and battle: the traits crush, web, fixNitrogen, humusDouble; land battle fields with trunks, rocks and pools; battles in the shallows between realms; 14 new silhouettes; the Great Dunkleosteus dies with its sea; chapter 2 session 11c done — chemistry on land: Water a day of a land colony, the Plant Meadow, the Archaeopteris Grove, Roots, Humus, 8 new molecule blueprints with ready parts, O₂ from 15 % and the CO₂ bar; session 10e done — a new map every game: chapter 1's sources, sites, finds, blueprints, fossils and the fossil bed take new spots by the game's seed (the biomes, the capital and the guard zones stay); map-check over 200 seeds; the bot reads the placed map; chapter 2 session 11e done — the catastrophe in two pulses (the reef dies mid-chapter, the Dead Water at the end), one K biome must be on land, two threat steps, the picture chain "why the sea died", the Rhynie fossil bed and ★★★; chapter-check; session 10g done — Medium balance on the shuffled maps through the mid-chapter neutral groups, per kingdom (`nFor`): good bot Medium on 96 seeds arthropods 73 %, Sea 71 %, Microworld 66 %; chapter 2 session 11f done — learning: 30 atlas cards of chapter 2 (the water cycle, chlorophyll and haem as twins, its fossils), the goal line to the first land colony, stage hints for realms and pulses, 4 new quest kinds and 18 quiz questions, the mentors' lines, all texts reviewed in RU and SV; chapter 2 session 11g done — the bot plays chapter 2 (two Leaders by realm, land colonies, the pulses) and mistakes-check covers its 5 mistakes; its balance is not tuned yet; chapter 2 session 11h done — a playtest with real taps (9 places where a child was stuck or misled fixed), READMEs and the gallery for two chapters, docs/playtest-ch2.md; chapter 2 session 11g2 done — chapter 2 balance: a careful good bot (good ≥ decent on every row), 42 days on Medium and Hard, the Incubator 60 C, per-kingdom guards, warnings for no air-breathers at home and no land colony; chapter 3 session 12a done — the data and the frame of "Forests and Giants" (Carboniferous – Permian): 44 creatures (Flora as data), 8 biomes with ⚗ acid water, the 40 × 28 map with shuffle groups, the harbour capital, two pulses as data, opened from the Earth screen (Shift+3); chapter 2 session 11i done — polish from the playtest: the town advice follows the goal line, what brings DNA sooner, ways out the child can pay for, the guard named when it blocks, settling with one stack, hyphenated long names, the full UI sweep at 0 problems. Chapter 3 session 12b done — Flora, the fourth kingdom: rooted and slow plants, the standoff when no one can reach, the falling trunk, Seed Rain, the forest that grows round its colonies, plant silhouettes. Chapter 3 session 12c done — air and carbon: O₂ from 21 % and its rotting, the Peat Bog that buries carbon and becomes a Coal Seam, fire weeks with Burnt Ground and Charcoal, the CO₂ bar, the Seed Meadow, six new blueprints (coal, starch, calcium carbonate, uric acid, pinene, cysteine). Chapter 3 session 12e done — the catastrophe in two pulses: the swamp dries (the capital stands, its swamp creatures die, the bogs turn to coal), then the Great Dying (dead warm seas, acid in the Cold Sea); the shows on the map, the picture chain, the stars, the boss gives cysteine: chapter 3 can now be won and lost. Chapter 3 session 12d done — flyers cross the river (on the map and over stacks in battle), the sail, 16 new animal silhouettes, battle fields of the 7 new biomes, dwellings of other kingdoms, the Town Hall that makes a settlement a second town. Chapter 2 session 11j done — balance follow-up: 35 Sugar at the start, dearer Microworld bacteria in chapter 2 (`unitCosts`), a stronger Swamp guard for the Microworld, three hunters on Expert; Hard is now harder than Medium for every kingdom (the decent Microworld and the good Sea Dwellers are still above their goals, see docs/balance.md). Chapter 3 session 12f done — learning in three languages: 38 atlas cards (the five plant groups, the seed and the egg, coal, the sour sea, Joggins; six "at home" tries), the goal line that brings creatures of dry land home before pulse 1 for all four kingdoms, seven stage hints, the mentors, four quest kinds, 24 quiz questions. Chapter 3 session 12g done — the bot plays chapter 3 for four kingdoms (the egg or the seed home before pulse 1, the Peat Bog, fire, the town) and a first balance (good Medium 56 / 79 / 85 / 73 %, Hard 48 / 27 / 33 / 46 % on 48 seeds; the good Arthropods and the decent Flora are still out, see docs/balance.md); `mistakes-check --ch 3`. Chapter 3 session 12h done — the playtest with real taps (Flora and the Sea Dwellers through pulse 1), its fixes (the hire count, the goal line's hires, the Exchange opening on what is short, the second home that took the first one's creatures), the UI sweep at 0 problems in three sizes and three languages, READMEs for three chapters: **chapter 3 "Forests and Giants" is done.** Chapter 4 session 13a done — the data and the frame of "Dawn of the Reptiles" (Triassic): 58 creatures (the Reptiles as data), 8 biomes and the wadi, the 40 × 28 map with shuffle groups, two pulses as data (the Long Rain, the rift's volcanoes), opened from the Earth screen (Shift+4). Chapter 3 session 12i done — two fixes of the good bot (the town keeps the creatures that live there after the end; a site whose guard is not sure is skipped for a week): good Medium 79 / 83 / 100 / 88 %; good Hard now above its goal for three kingdoms and decent Flora too high (see docs/balance.md). Chapter 4 session 13b done — the Reptiles, the fifth kingdom: Scales (every Reptile lives in ☀), the scale flag, the instincts Bask, Tail Drop and Boom, five kingdom cards in one row, six reptile silhouettes, kin guards. Chapter 4 session 13c done — water: the monsoon (a calendar of wet and dry weeks the child sees, the wadi that is a river or a desert by the week), waterholes, salt that lets a Leader drink at the shore, the Cycad Garden, four blueprints (wax, trehalose, salt with charged ions, vitamin D), O₂ from 17 %. Open `index.html`.** All numbers are a first draft; the final values will be in `constants.js` and `data/` after balancing with the bot.

## How to read the spec

Top down. This file is the overall picture on one page. The files in `spec/` hold the details, in order; each builds on the ones before it.

| # | File | About |
|---|---|---|
| 1 | [spec/world.md](spec/world.md) | the world: eras, biomes and their conditions, catastrophes, the goal of a chapter and of the whole game |
| 2 | [spec/life.md](spec/life.md) | the chemistry of life: atoms → molecules → creatures, colony processes, planet O₂ |
| 3 | [spec/molecules.md](spec/molecules.md) | molecule blueprints: assembly by hand, building molecules and artifact molecules |
| 4 | [spec/evolution.md](spec/evolution.md) | evolution: who can live where, forms and variants, mutations, selection |
| 5 | [spec/adventure.md](spec/adventure.md) | the map, Leaders, the capital and settlements, objects, neutrals, day and week |
| 6 | [spec/battle.md](spec/battle.md) | battle: the field, damage, acids and bases, the food chain, instincts |
| 7 | [spec/kingdoms.md](spec/kingdoms.md) | tables: the three kingdoms of the prototype, creatures, wild ones, the Master of the Era |
| 8 | [spec/learning.md](spec/learning.md) | the school curriculum (Lgr22) and where it is in the game; science mode, atlas, mentors, tutorial |
| 9 | [spec/tech.md](spec/tech.md) | controls, difficulty, cheats, saving, languages, graphics, code, checks, prototype plan |
| 10 | [spec/code.md](spec/code.md) | code contracts: the state `G`, the data tables, module APIs, events, windows (for developers) |
| 11 | [spec/chapter2.md](spec/chapter2.md) | chapter 2 "Onto Land" (Silurian – Devonian): a design draft with the decisions for the owner; nothing of it is built |
| 12 | [spec/chapter3.md](spec/chapter3.md) | chapter 3 "Forests and Giants" (Carboniferous – Permian): a design draft with the decisions for the owner (Flora as the 4th kingdom, the Peat Bog and O₂, the Rainforest Collapse and the Great Dying); nothing of it is built |
| 13 | [spec/chapter4.md](spec/chapter4.md) | chapter 4 "Dawn of the Reptiles" (Triassic): a design draft with the decisions for the owner (the Reptiles as the 5th kingdom, water and the monsoon, waterholes, the Long Rain and the end-Triassic volcanoes); nothing of it is built |

## The picture of the game

> **Life is chemistry.** From the atoms of its environment it builds molecules, from molecules it builds bodies, and DNA lets bodies change. When the environment changes, those who changed in time survive.

```
   ENVIRONMENT: biomes with conditions (light, cold, depth, oxygen)
     │                                              ▲
     │ sources give atoms                           │ a catastrophe changes conditions
     ▼                                              │
   ATOMS  C · N · P        (H and O from water)     │
     │                                              │
     │ colony processes — real reactions            │
     │ (each opens by assembling its molecule)      │
     ▼                                              │
   MOLECULES OF LIFE                                │
     Sugar — energy    Protein — body   DNA — genes │
     │                                  │           │
     │ Protein + Sugar                  │ DNA       │
     ▼                                  ▼           │
   CREATURES  ◄─────────────────  EVOLUTION         │
     │                    new forms and adaptations │
     │                                              │
     └─► settle the biomes they tolerate ───────────┘
             catastrophe → the adapted survive
```

Every creature in the game is literally made of what the player gathered and processed:
- a stack of trilobites is protein (the body) and sugar (energy for growth);
- cold-tolerant trilobites are also DNA spent on a new gene;
- the decision to take them to the cold sea and found a settlement there is what saves the kingdom when the glaciation comes.

**Finds on the map are molecule blueprints.** The child assembles a molecule by hand from atom balls. A key molecule opens a process: for example, assembled glycine opens the Protein Factory. An artifact molecule gives the Leader a bonus, and the bonus is what the molecule does in living things: chitin gives defence, vitamin A gives keen sight.

## The seven laws of the game

The child learns them while playing. Each law is a card in the atlas that opens when the law works for the first time.

1. **Atoms do not disappear.** Atoms go into molecules, and dead creatures sink to the bottom as "marine snow", where their atoms can be gathered again.
2. **The body is made of protein, energy comes from sugar, change comes from DNA.** These are the three molecules of life; the whole economy rests on them.
3. **Photosynthesis needs light, the body needs breathing.** The colony makes sugar and oxygen from light, and the Leader spends sugar in battle to get strength.
4. **A big body needs oxygen.** Large creatures appear when the planet has enough oxygen. The player's photosynthesis adds oxygen, the creatures' breathing uses it.
5. **You can live only where you tolerate the conditions.** Cold, depth, stagnant water — each condition has its own adaptation, and evolution gives adaptations.
6. **A predator is stronger than its prey. Acid dissolves limestone, a base neutralises acid.** Battle rules that are visible in the damage forecast; the same limestone rule returns in chapter 3, when acidic water starts to dissolve shells.
7. **The environment changes — the adapted survive.** A catastrophe changes the conditions of the biomes. The more diverse the kingdom, the better its chances.

## Goal

- **The goal of a chapter is to survive the catastrophe.** From the first day the countdown is visible ("❄ Glaciation in: 42 days") and so is the threat map: what will happen to each biome. The chapter is passed if after the catastrophe life remains in at least **K biomes** (K depends on difficulty).
- **The goal of the game is to lead life through six eras and settle the whole Earth.** At the end of each era comes its real catastrophe: the Ordovician glaciation, the Devonian ocean without oxygen, the Permian volcanoes, the Triassic volcanoes, the asteroid, the ice age. The Earth screen fills with life chapter after chapter.
- **There are no computer opponents.** Pressure comes from the time left before the catastrophe, from neutrals that guard sources, blueprints and settlement sites, and from roaming hunters with one simple movement rule.

## How a chapter goes

1. The mentor gives the glucose blueprint. The child assembles the first molecule and builds the Algae Garden: the colony starts making sugar.
2. The Leader captures atom sources (C, N, P) and finds blueprints. The capital assembles their molecules and builds processes and nests, and hires creatures.
3. The threat map shows: "the shallows will dry up, the muddy floor will freeze, the depths will not change". The player decides where to spread.
4. Creatures evolve for DNA. The new form gets a variant: an environment adaptation (survive the cold) or a combat adaptation (spines).
5. The Leader defeats the guards and founds settlements in different biomes, leaving there creatures that tolerate the local conditions.
6. The catastrophe comes. The result shows who survived and why. The atlas grows, and an era is added on the Earth screen.

## Prototype

- Chapter 1 "First Seas" (Cambrian – Ordovician, catastrophe: glaciation) on one hand-made map.
- Schematic graphics.
- Languages: English and Russian.
- Kingdoms: Arthropods, Sea Dwellers and Microworld (added in session 6b).
- After the prototype: sound, real graphics, the other chapters. The structure of the code and data is built for all of this from the start.
- The plan by sessions is in [spec/tech.md](spec/tech.md).

## Decisions (agreed with the user 2026-12-21)

1. **Name:** *Kingdoms of Life*, folder `kingdoms-of-life`, keys `kingdomsOfLife.*`.
2. **Direction A + B:** mechanics — kingdoms of life, chemistry as the economy, evolution as development; story — six eras with catastrophes.
3. **No computer opponents.**
4. **Chemistry lives where it happens in nature:**
   - in the colony processes (photosynthesis, chemosynthesis, protein and DNA synthesis);
   - in planet O₂;
   - in the acids and bases of creatures' bodies;
   - in breathing, which gives instincts their strength;
   - in the causes of catastrophes.

   There are no reaction spells.
5. **Finds are molecule blueprints** that are assembled by hand: building molecules open processes, artifact molecules give the Leader a bonus that matches their real role.
6. **The hero is the Leader** (in Russian *Вожак*), up to two per chapter. In battle the Leader uses the instincts of its kingdom.
7. **The mentor** is one of four scientists, picked at random in each new game.
8. **Audience:** grades 4–7 of the Swedish school, starting with grade 4. The reference is the Lgr22 curriculum. Science mode: Basic (pictures and words) and Advanced (formulas, atom counts, valence).
9. **Languages of the prototype:** English, Russian and Swedish (with the school terms of grades 4–7).
10. **The CHNOPS idea** is a separate game for the future: [../chnops/SPEC.md](../chnops/SPEC.md). Its core — assembling a molecule by hand — Kingdoms of Life took into its blueprints.
