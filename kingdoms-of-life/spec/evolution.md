# 4. Evolution and selection

> Part of [SPEC.md](../SPEC.md). A Russian copy: [evolution_RU.md](evolution_RU.md) (not kept in sync).

## The main rule: who can live where

- Every biome has **conditions**: ❄ cold, ⬇ depth, ◌ stagnant water (later: acid water, land, drought). The list is in [world.md](world.md).
- Every creature has **what it tolerates**. Part of it comes from the nature of its species, part from adaptations.
- **A creature can live in a biome if it tolerates all the biome's conditions.** Everything else rests on this one rule:
  - **Settling:** a settlement can be founded only by leaving creatures in it that can live there.
  - **Travel:** an army can cross any biome, but stacks that cannot live in it get a penalty: moving through the biome costs 1.5 times more, and in battle they get −1 Speed and −2 Defence.
  - **Catastrophe:** it changes the conditions. Garrison stacks that can no longer live in their biome die.
- A creature's card shows what it tolerates with condition icons. A biome's card shows who in the army can live in it.

## A kingdom's line

- A kingdom has **5 levels** of creatures, from simple to complex. Every level has a **base form** and a **developed form**: a specialised relative from the same large group, later or better adapted (trilobite → Asaphus). The atlas says honestly how close they are: "descendant", "relative" or "from the same group".
- The developed form always comes in one of **two variants**. One has an **environment adaptation** (it tolerates a new condition), the other a **combat adaptation**. For example: "Asaphus, cold tolerant" and "Asaphus with a limestone shell".
- This is the main choice of evolution: **survive in a new place, or be stronger in battle now**. Later the second variant can be opened too.

## How evolution works

One step, with no separate building:

1. A Nest's card has an **Evolution** button: open a variant of the developed form for **DNA**. The second variant costs 1.5 times as much as the first (whichever kind was opened first: the price is by order, not by kind). The panel shows both variants side by side, each named by the new creature with all its signs — "Lichen ☀❄ for new places", "Lichen ☀⚔ for battle" — with its price and, under it, everything it newly tolerates (the developed form's own conditions too), the biomes it can live in now and after the catastrophe, and for the battle variant its adaptation by name ("Spines: …"); then a table of the base form against both variants. An adaptation to the environment is not a variant's name: a variant brings the developed form's conditions as well, so one name told only a part (owner's notes 2). It names only the gene of the mutation of the week. The same signs stand after a variant's name everywhere (`Txt.vmark`). When the settlers need the other variant first, the card says so as a tip with a plain button: it is advice, never a ban. Above them two lines say what the developed form **loses** (red) and **gains** (green) in both variants: the conditions and realms lost, the biomes it can no longer live in, shots, the abilities that do something (`TRAIT_TEXT` and `ABILITY_TEXT` of data/units.js); what only one variant loses stands in its own card. In the table a better number is green, a worse one red, and a variant's number carries its difference ("8 +4"); a variant's signs show those it gains in green and those it loses struck out in red. Owner's notes 2 · evolution (the owner read a step as a loss: "Attack and Defence do not grow, tolerances disappear"): the two lines above the variants (now the gains first) begin with the developed form's own numbers before → after ("Both gain: Defence 4 → 8, Health 10 → 22", "Both lose: Speed 7 → 3"), and under the losses one short line says what they buy ("The trade: a fungus and an alga together leave the water for bare rock: slow, but they make their own Sugar"; `EVO_TRADE` of data/units.js). The town's advice does not offer the mutation of the week for a variant that cannot live in the capital or the next settlers' biome while the base form can (`evoLosesHome`). The Genetics skill of the best Leader takes its share off. The Nest of the level must be built in some colony; the O₂ gate of levels 4–5 still applies to hiring.
2. After the first evolution the Nest raises **only the developed form** (in its opened variants). The developed form costs 30 % more than the base form. So a level has at most two kinds of stacks.
3. **Stacks that are already alive do not change.** An adult trilobite does not become cold tolerant: new generations change. Stacks of different variants are different populations of one species, and they do not merge in an army.

Point 3 is a real lesson: evolution happens in populations from generation to generation, not inside one creature. One population goes to the cold sea, another stays to fight, and over time they drift apart. This is how new species appear.

| Level | First variant (DNA) | Second variant (DNA) |
|---|---|---|
| 1 | 3 | 5 |
| 2 | 5 | 8 |
| 3 | 8 | 12 |
| 4 | 14 | 21 |
| 5 | 24 | 36 |

## What a step may lose (owner's notes 2 · evolution)

A developed form is **never weaker in Attack, Defence or Health** than its base form in a kingdom's line. It may lose **Speed**, **a condition** (always with a move to the other realm: the lichen leaves the water for bare rock, the shelled egg of Hylonomus leaves the swamp, the whale leaves the land) or **an ability** (the Starfish grows back what it loses instead of its spines), and then it has its **trade**: one short line in `EVO_TRADE` (data/units.js) that the Evolution window shows under the losses. Adaptation is a trade, not a ladder. A combat variant never gives what the form has already. `tools/data-check.js` checks all of it; the audit of every step of every chapter and the proposal are in [docs/evolution-audit.md](../docs/evolution-audit.md).

## Mutation of the week: chance and selection

In nature **mutations are random, and the environment chooses**. In the game the player chooses, but there is chance too: at the start of every week there is a **mutation of the week**. A random variant not yet opened, of any level (a level whose Nest is built is preferred, so the offer can be used; never a form of a later era), costs half the DNA this week (rounded up; the pop-up at the week's start names it, and the Nest's Evolution button shows 🎲) ("Mutation! Trilobites have a gene for cold tolerance: open it for 2 DNA instead of 3"). Mutations of the week start from the second week of chapter 1. The atlas card "Mutations and selection" explains honestly: "In nature nobody chooses genes. They change by chance, and the environment decides who survives. In the game you choose, but the catastrophe will still test you."

## Oxygen and size

Large creatures need planet O₂ (the field `o2`, [life.md](life.md)). While there is too little of it, a level 4 or 5 Nest of a kingdom of large creatures does not hire. The Microworld has no such threshold: a cell needs little oxygen. This is also why the Microworld has no large creatures: its top levels are colonies and record-size cells.

## A creature's era

A creature is available only if it lived within the era of the chapter (the field `era` in `data/units.js`; chapter 1 is the Cambrian and Ordovician, 540–445 million years ago). A chapter covers a whole era, so Cambrian and Ordovician creatures meet in it; the atlas says so. If a developed form appeared later, a grey line takes its place: "Jaekelopterus lived later, 400 million years ago: it comes in chapter 2" (on the Nest's row and in the evolution panel; `canEvolve` refuses with `lock: 'era'`). This keeps a kingdom's line true to the real history of life. `data-check.js` checks it.

## Adaptations

### Environment (survival and travel)

| Adaptation | Condition it tolerates | Chapter |
|---|---|---|
| Cold Tolerance | ❄ cold | 1 |
| Deep Dwelling | ⬇ depth | 1 |
| Thrifty Breathing | ◌ stagnant water | 1 |
| Acid Resistance | acid water | 3 |
| Water Saving | drought | 4 |
| Warm Fur or Feathers | the hard cold of the ice age | 6 |

Moving onto land (chapter 2) is not an adaptation but new forms with lungs and legs.

### Combat

| Adaptation | What it gives |
|---|---|
| Spines | a melee attacker takes back 15 % of the damage it dealt |
| Venom | a hit lowers the target's Attack by 2 until the end of the battle (does not stack) |
| Limestone Shell | the creature gets a **limestone body**: +2 Defence, −1 Speed, but acid attacks on it × 1.5 ([battle.md](battle.md)) |
| Acid Secretion | the creature gets an **acidic body** |
| Keen Eyes | +1 Speed |
| Camouflage | in the first round the stack cannot be shot, and neutrals choose it as a target last |
| Swift Movement | +2 Speed |

## Selection in the catastrophe

How garrisons are checked and the result is counted is in [world.md](world.md). From the side of evolution, the chapter teaches three things:

- **There is no "best creature".** A spiny Asaphus is strong in battle but dies in the cold; a cold-tolerant one survives.
- **Diversity saves.** A kingdom spread over different biomes, with different adaptations, loses less.
- **The environment changes, and that is normal.** Every chapter needs a new adaptation, and past winners can die out.
