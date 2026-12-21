# 5. Adventure map: Leaders, colonies, settlements

> Part of [SPEC.md](../SPEC.md). A Russian copy: [adventure_RU.md](adventure_RU.md) (not kept in sync).

## Map

- A top-down map of square tiles. A Leader moves in 8 directions; a diagonal step costs × 1.4. The chapter 1 map is about 32 × 24 tiles.
- A chapter's map is made by hand in `data/maps/ch1.js`: a text grid (one biome letter per tile) and a list of objects with coordinates. A map generator is needed only for free play, later.
- **Fog of war.** Open is what a Leader has seen: a sight radius of 4 tiles (`LEADER_SIGHT`); the molecule Vitamin A increases it. What is open stays open.
- **Path.** A tap on a tile draws the path with arrows. The green part is what the Leader walks today, the grey part tomorrow. Next to it is the number of move points it costs. A second tap — go. The Leader stops if something new comes into view on the way.
- The move cost of each biome and the penalties for conditions a stack does not tolerate are in [world.md](world.md) and [evolution.md](evolution.md).

## Day and week

- **Day:** Leaders get their move points back (`LEADER_MOVE`, about 12 tiles), sources give atoms, colony processes make molecules, hunters move, and each colony can build one building. The game is saved.
- **Week** (7 days): creatures grow in the Nests, the mutation of the week ([evolution.md](evolution.md)), a checkpoint for "Restart the week". Neutrals get 10 % stronger (`NEUTRAL_GROWTH`), so waiting does not pay.
- The countdown to the catastrophe is in days and is always visible in the HUD.

## Leader

- **Why "Leader" and not "alpha":** an alpha is the top animal in a pack, the one with the first right to food and to breed. A Leader is the one who leads. This is more exact: a Leader leads the kingdom to new places.
- A Leader is a large individual of its kingdom, with a portrait and a random name from the kingdom's list (`data/kingdoms.js`).
- **Stats:** **Attack** and **Defence** are added to the creatures' stats in battle; **Instinct** is the strength of instincts; **Move** is move points a day.
- **Army:** up to 5 stacks (`ARMY_SLOTS`). A stack is a number of creatures of one form and one variant.
- **Experience** comes from battles and from Fossil objects. At a new level one stat grows by +1, and the player chooses one of two skills: a new one or the next level of one already taken.
- **Instincts:** the 3 instincts of the kingdom open at levels 1, 3 and 6 ([battle.md](battle.md)).
- **Molecules:** 4 slots for artifact molecules ([molecules.md](molecules.md)).
- **Defeat:** the Leader returns to the capital without an army. The level, skills and molecules stay.
- **Up to two Leaders per chapter.** The second is hired in the capital (the Leader Incubator building).
- **Start of chapter 1:** one Leader of level 1; in the army 20 level 1 and 8 level 2 creatures of the kingdom; in the capital the Colony Centre 1 and Nests 1–2. The starting store is in [life.md](life.md).

### Skills

Six skills, three levels each (I / II / III). Fewer than in HMM, so the choice at a new level is easy to understand.

| Skill | What it gives |
|---|---|
| Anatomy | +1 / +2 / +3 Attack to all creatures |
| Immunity | +1 / +2 / +3 Defence to all creatures |
| Instinct | +1 / +2 / +3 Instinct |
| Biochemistry | processes in the colony where the Leader stands give 15 / 30 / 50 % more |
| Genetics | evolution variants cost 15 / 30 / 50 % less DNA |
| Ecology | the travel penalty of biomes a stack does not tolerate is 50 % smaller / gone / gone and +2 move points |

## Capital

The colony screen follows the rules of [docs/game-ui.md](../../docs/game-ui.md). At the top is the best action now ("Hire 12 trilobites", "Assemble the glycine blueprint: opens the Protein Factory"). Below are the flow diagram of the processes ([life.md](life.md)) and the buildings that can be built. What is not available is in grey lines at the bottom, with the price and what is missing.

| Building | What it gives | Opens with |
|---|---|---|
| Colony Centre 1–3 | +50 / 80 / 110 C a day from the water; buildings cannot be of a higher level than the centre | there from the start (level 1) |
| Algae Garden 1–3 | photosynthesis: 3 / 6 / 9 Sugar a day × the light (the capital in the Warm Shallows: 5 / 9 / 14); only in a biome with light | the glucose blueprint |
| Protein Factory 1–3 | 3 / 6 / 9 Protein a day | the glycine blueprint |
| Gene Vault 1–3 | 1 / 2 / 3 DNA a day | the DNA link blueprint |
| Nest of level 1–5 | hiring creatures of the level, weekly growth (and one week's growth when it is built); the Evolution button opens variants of the developed form for DNA ([evolution.md](evolution.md)) | Nests 1 and 2 are there from the start; Nest 3 with Colony Centre 1, Nest 4 with 2, Nest 5 with 3 |
| Metabolism Exchange | trades atoms and molecules at a rate | Colony Centre 2 |
| Leader Incubator | a second Leader (30 Sugar + 30 Protein), hatched with no army in the colony (next to it when a Leader stands there) | Colony Centre 2 |

- Buildings cost Sugar + C, mostly C (the numbers are in `data/buildings.js`; level 1 of the garden, the factory and the vault: 5 + 30, 10 + 30, 15 + 50). One building a day per colony.
- **Hiring** follows rule 13 of game-ui: "Hire all (N)" when the Protein and Sugar cover it, otherwise as many as they cover ("Hire 7"). Creatures go to the army of the Leader standing in the colony (the selected one first), or to the garrison when there is none or its army has no free slot. Levels 4–5 need planet O₂ ("Needs O₂ 12 %, now 11.4 %. Photosynthesis raises oxygen: grow the Algae Garden.").
- **The garrison:** a Leader standing in the colony moves a whole stack between its army and the garrison with one button (→ / ←); it keeps at least one stack, and each side holds up to 5 stacks.
- **The capital's garrison** is the creatures that stand in it without a Leader. In the catastrophe the capital is checked like a settlement ([world.md](world.md)).

## Settlements

- A **settlement site** is marked on the map with an icon. Each biome has 1–2 of them; a neutral usually guards them.
- **To found a settlement:** the Leader stands on the site and leaves stacks there with at least `SETTLE_MIN` creatures together (for example, 10), all of which **can live in this biome**, and pays 10 Sugar. The site's card lists the army's stacks (a stack that cannot live there is grey, "needs ❄"); all that can live there are picked, but the Leader keeps at least one stack. Whole stacks only. If there are no creatures that can live here, the button is grey: "The Cold Sea needs ❄. There are no cold-tolerant creatures in the army — open the variant in the level 1 Nest's Evolution".
- **A settlement gives:** +10 C a day and one "biome with life" for the chapter's result. It can build one process building that fits its biome (an Algae Garden where there is light; Vent Bacteria at the vents) and a **Nest** of levels 1–2 with half the growth.
- Any Leader can add stacks to the **garrison** or take them out, but at least `SETTLE_MIN` creatures that can live there stay. The settlement's window is the colony window with its own top line: will it live through the catastrophe, and if not, the way out (Evolution, or hire the right creature).
- **A settlement is lost** if a hunter beats its garrison (the battle is resolved by itself, by the auto battle rules) or if fewer than `SETTLE_MIN` creatures are left in it after the catastrophe. The site can be taken again.

## Map objects (chapter 1)

| Object | What it does |
|---|---|
| Atom source | gives atoms every day ([life.md](life.md)) |
| Blueprint | a molecule blueprint for the Blueprint Book ([molecules.md](molecules.md)) |
| Marine Snow | atoms (lies on the map from the start and appears after battles) |
| Fossil | experience and an atlas card about an extinct creature |
| Gene Spring | +1 to a stat (once per Leader) |
| Current | a fast way in one direction |
| Whirlpool | a teleport to its paired whirlpool |
| Settlement site | see above |
| Lair of the Master of the Era | a boss battle; the reward is the ATP blueprint and ★ |

## Neutrals and hunters

- **A neutral stack** stands on a tile and guards it and the tiles around it: the only way past is through a battle. Above the stack is a label "Jellyfish · about 20 · stronger than you". Weak neutrals may **step out of the way by themselves** if the Leader's army is much stronger (`FLEE_RATIO`): this saves the child's time.
- **A hunter** is a wandering neutral stack with a mark. Hunters come out from the second week of chapter 1. Once a day a hunter takes up to `HUNTER_STEPS` steps towards the nearest settlement or source of the player within `HUNTER_RANGE`. Its path for tomorrow is always drawn with an arrow. If it reaches a settlement, the battle with the garrison is resolved by itself (a toast tells the result and leads to the place); if it reaches a source, the source goes to the neutrals: the hunter stays next to it as its guard and roams no more (beat it to take the source back). A beaten hunter does not come back. This is not an AI opponent, only one movement rule.
- Hunters go for settlements and sources, **never for the capital**. The way is a breadth-first search in a fixed order, so the arrow on the map is exactly the night's move. A Leader does not block the way: **a Leader with an army standing on the arrow is attacked** in the night — the battle opens at once (Fight or Quick battle; a retreat is still possible inside it). A Leader next to the arrow is safe: stepping aside is the careful answer to a hunter that is too strong. The hunter's card says where it goes and in how many steps. Chapter 1, Medium: two hunters (`CHAPTERS[1].hunters`, `HUNTER_STEPS` 3 a night, `HUNTER_RANGE` 10).
