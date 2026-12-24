# 2. The chemistry of life: atoms, molecules, processes

> Part of [SPEC.md](../SPEC.md). A Russian copy: [life_RU.md](life_RU.md) (not kept in sync).

The economy of the game is real metabolism. It has three floors: **atoms → molecules → creatures**. Reactions here are not magic; they are how the colony makes molecules.

## How chemistry is shown

- **An atom is a coloured ball with a symbol**, as in school ball-and-stick model kits. The colours are standard: C black, H white, O red, N blue, P orange, S yellow.
- **A molecule is a ball model:** water is one red ball and two white ones. The formula (H₂O) is shown on the card next to the model.
- **Reaction equations and atom counts** ("18 O on the left — 18 O on the right") are shown only in the **Advanced** science mode (grades 6–7). In the **Basic** mode (grades 4–5) a reaction is shown as a picture and words: "Light + carbon dioxide + water → sugar + oxygen". The mode is chosen in the settings; details in [learning.md](learning.md).

## Floor 1. Atoms

| Atom | Where from in chapter 1 | Needed for | Atlas fact |
|---|---|---|---|
| **C** carbon | carbon dioxide from water: the capital +60 / 100 / 140 C a day (by the level of the Colony Centre), a settlement +10; sources Limestone Rock and Volcanic CO₂ Vent (+15 each) | the base of all molecules of life | all molecules of life are built on a carbon skeleton |
| **N** nitrogen | Upwelling (+8 N, +2 P), Nitrogen Bacteria on the Muddy Floor (+6 N) | protein, DNA | the air holds more nitrogen than anything else (78 %), but plants and animals cannot take it directly: bacteria and lightning do it |
| **P** phosphorus | Phosphorite Rock in the Depths (+3 P), Upwelling | DNA | the sea has little phosphorus, so life is thicker where currents bring it |
| H, O | water: the sea has as much as you want | everything | water is H₂O: one oxygen atom and two hydrogen atoms |
| S | in chapter 1 only at the Black Smokers, not stored; a resource from chapter 3 (volcanoes) | special proteins, acid rain | — |
| Na⁺, Cl⁻ (chapter 4, session 13c) | not stored: the salt blueprint's crystal only | the salt crystal (8 `ion` places: Basic by the atom, Advanced by the charge) | in salt sodium is an ion with a + charge and chlorine one with a − charge; plus and minus pull at each other and hold the crystal |

**Starting stock** (Medium): 60 C, 20 N, 5 P, 20 sugar, 20 protein, 0 DNA. On the other difficulties it is multiplied ([tech.md](tech.md)).

- A **source** is captured by standing on it (usually a neutral guards it). From then on it gives atoms every day until a hunter takes it back.
- H and O are not counted in the sea: the HUD says "H, O — from water ∞". On land (chapter 2) water becomes a resource, and the child feels at once why moving onto land was hard. As built (session 11c): water is not a stock but a number of each land colony, "Water a day" (the biome, water nearby, the Roots); each Sugar of the Plant Meadow needs 1 Water, so a dry colony makes less until it grows Roots ([chapter2.md](chapter2.md) › 7.2).
- The shortage is real, as in a living ocean: much carbon, less nitrogen, very little phosphorus.

*Session 15c (the owner's note 10):* the stock card (a tap on the HUD's atoms) shows for each atom and molecule its **net a day** — what comes in (the sources, the Colony Centres, the soil bacteria, a Coal Seam, the litter; for Sugar the armies and Flora's Nests) minus what the buildings use at night (the processes, the Peat Bogs) — and its **i** opens the line: who makes how much and who uses how much, with the colony's name, each list from the biggest (`dayFlows()`, sim/economy.js; tools/economy-check.js checks that the net is what the night adds).

## Floor 2. Molecules of life and processes

Three molecules, three roles. Each is made by its own **process** — a colony building. A process opens when the player once **assembles its key molecule by hand from a blueprint** (see [molecules.md](molecules.md)). After that the building makes it by itself.

| Molecule | Role in the game | Process (building) | What happens in nature | In the game, from atoms |
|---|---|---|---|---|
| **Sugar** (glucose C₆H₁₂O₆) | energy: creatures' growth, buildings, the Leader's instincts | **Photosynthesis** (Algae Garden); only in a biome with light | 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂ | 6 C → 1 sugar; the oxygen goes into the planet's water and air |
| | | **Chemosynthesis** (Vent Bacteria); only at the Black Smokers | 6CO₂ + 24H₂S + 6O₂ → C₆H₁₂O₆ + 24S + 18H₂O (bacteria get energy by oxidising hydrogen sulfide) | 6 C → 1 sugar without light; the smoker gives the hydrogen sulfide |
| **Protein** | the body: creatures are built from it | **Protein synthesis** (Protein Factory) | a protein is a chain of amino acids; the simplest is glycine C₂H₅NO₂ | 2 C + 1 N → 1 protein |
| **DNA** | genes, the recipe of the body: evolution | **DNA synthesis** (Gene Vault) | a DNA link (nucleotide) is a sugar, a phosphate (P) and a nitrogen base (N); for example C₁₀H₁₄N₅O₆P | 10 C + 5 N + 1 P → 1 DNA |

- Processes work **by themselves, once a day** (after the day's income), as far as the atoms and the building's capacity allow (levels 1–3: 4 / 8 / 12 sugar or protein, 1 / 2 / 3 DNA). Photosynthesis also depends on the light of the biome (`PHOTO_BY_LIGHT`: much × 1, medium × 0.75, little × 0.5, none — no garden), and the Warm Shallows give × 1.5: the capital's garden makes 6 / 12 / 18 sugar. The Biochemistry skill of a Leader standing in the colony adds 15 / 30 / 50 %.
- If there are not enough atoms for everything, every process that needs the short atom gets the same share of what there is (rounded down), so none stops completely while there is some; the atoms left over go one molecule at a time to the process closest to its next one.
- **Why C is plentiful and N is not:** at level 1 the whole chain takes 54 C a day (garden 36, protein 8, DNA 10), less than the capital's 60 C, so the starting stock and the leftovers pay for the buildings (their price is mostly C). N is the first real limit: the chain at level 1 takes 9 N a day, a little more than the Upwelling gives (8), and at level 2 twice that — the child then looks for Nitrogen Bacteria or trades. Sugar limits growth: hiring the week's creatures and building compete for it, so raising the Algae Garden pays. `tools/economy-check.js` plays this out week by week.
- **A shortage is shown with the way out of it** ([docs/game-ui.md](../../docs/game-ui.md)): "Protein Factory idle: no N. Capture the Upwelling: 10 tiles to the north-east." A tap draws the path to the nearest seen source of the atom not yet captured; with none seen, "Explore the map to find a source of N"; for C, "Raise the Colony Centre"; with the Exchange built, "Trade for N".
- The colony screen shows the whole path for tonight as a **flow chart**: "+60 C a day → C → Algae Garden → Sugar +6 · C N → Protein Factory → Protein +4 · C N P → Gene Vault → DNA +1", a short process outlined in orange with "of 4: short of N".
- The numbers in the game are portions, not billions of molecules. But **the atom proportions in each recipe are real**: sugar needs 6 C because glucose has 6 carbon atoms. `tools/data-check.js` checks each recipe against its formula.

## Floor 3. What is built from molecules

| What | From what | Why |
|---|---|---|
| A creature | Protein (body) + Sugar (energy for growth) | prices in [kingdoms.md](kingdoms.md) |
| Evolution: a new form and variants | DNA | new genes ([evolution.md](evolution.md)) |
| A building | Sugar + C | the energy of building and a carbon "frame" |
| The Leader's instinct in battle | Sugar | muscle energy comes from **cellular respiration**: sugar + oxygen → carbon dioxide + water (C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O) |
| A settlement | settler creatures + Sugar | [adventure.md](adventure.md) |
| A molecule from a blueprint | the atoms of its formula | [molecules.md](molecules.md) |

Photosynthesis and respiration are a pair that the game makes visible: the colony makes sugar and oxygen from light, and the Leader in battle spends sugar and oxygen to get strength.

## Marine Snow: atoms do not disappear

After a battle the dead creatures of both sides sink to the bottom, and **Marine Snow** appears on the battle tile. It holds part of their atoms (`SNOW_SHARE`, about 25 % of the carbon and nitrogen of their protein); any Leader can gather it. The first gathering opens the atlas card "Atoms do not disappear" about the cycle of matter. This is a real thing: marine snow is the main food of the deep sea.

## Planet O₂

- The HUD has a **planet O₂** scale in percent. At the start of chapter 1 it is about 11 % (scientists' estimates differ; today the air holds 21 %). A tap on the scale opens "What air is made of": nitrogen 78 %, oxygen 21 %, the rest 1 %.
- **Photosynthesis adds, respiration uses.** Each sugar made by photosynthesis adds `O2_PER_SUGAR` (+0.015 %: one garden of level 1 in the shallows, 35 sugar a week, gives about +0.5 % a week). At the end of each week the respiration of the kingdom's creatures of levels 3–5 (armies and garrisons) takes `O2_PER_BREATH` each (−0.01 %). Chemosynthesis gives no oxygen. O₂ stays within 5–35 %. The HUD chip shows the week's balance so far ("O₂ 11.5 % +0.45": photosynthesis made minus the breathing still to come); its card has the week's photosynthesis, the breathing at the week's end with the number of big creatures, last week's total, the needs of big creatures and what air is made of. With these rates the planet reaches 12 % (level 4) in week 2 and 13 % (level 5) in week 4 on Medium.
- **A big creature needs oxygen.** Large creatures of levels 4–5 have an O₂ minimum (the field `o2` in the data): 12 % for level 4, 13 % for level 5. Small and single-celled creatures have no threshold. While oxygen is short, the nest says: "Needs O₂ 12 %, now 11.4 %. Photosynthesis raises oxygen: build another Algae Garden."
- **Planet O₂ and stagnant water are different things.** The scale is the oxygen of the air and the ocean as a whole. The ◌ condition "stagnant water" marks places where the water does not mix (mud, smokers), and there is little oxygen there however much the planet has.
- This is the real story: the rise of oxygen is linked to the appearance of large animals, and the giant dragonflies of the Carboniferous lived with oxygen at about 30 %. Chapter 3 starts with high oxygen. The catastrophe of chapter 2 is an ocean without oxygen: ◌ appears in the biomes.
- **Chapter 3 (session 12c; [chapter3.md](chapter3.md) › 7.2–7.3, "12c as built").** O₂ starts at 21 % (today's air); level 4 needs 23 %, level 5 25 %, the giant insects their own `o2` (Arthropleura 25 %, Meganeura 27 %, Meganeuropsis 28 %). Each week dead plants **rot** and take back `o2Rot` = 5 % of the O₂ above the start, so plants alone level off; the **Peat Bog** (a building of a colony in the Coal Swamp, opened by the coal blueprint) buries 6 / 12 C a day from the stock (`PEAT_C`), +0.01 % O₂ for each buried C (`O2_PER_BURIED`): buried carbon does not rot. Its card has the choice in one line and a Pause button. At pulse 1 every Peat Bog becomes a **Coal Seam**: +8 C a day for each of its levels (`COAL_SEAM_C`). From 30 % (`FIRE_RISK_O2`) each week is a **fire week**: the week's pop-up says it and the map marks a patch (radius 2, a swamp or forest round a seen tile, never round the capital) that burns a week later if the air still has 30 %: Burnt Ground for 2 weeks (move cost 1), a colony inside makes no plant Sugar for 7 days unless a Leader stands in it (a firebreak), Leaders are moved out (never hurt), 2 Charcoal piles (10 C each), −1 % O₂. The **Seed Meadow** (the Meadow's level 4, opened by starch) makes 14 Sugar a day with half the Water, twice the oxygen and litter C. **CO₂** of chapter 3 starts at 2 × today's, photosynthesis takes `co2PerSugar` = 0.0015 a Sugar and the bogs 0.001 a buried C, down to the floor `co2Min` = 1 (the ice at the South Pole). The white-rot fungus (`rotWood`) doubles the C of Peat, litter, Humus and Charcoal near its colony (within 4 tiles).
- **Chapter 4 (session 13c; [chapter4.md](chapter4.md) › 7.3, "13c as built").** O₂ starts at 17 % (after the Great Dying); level 4 needs 18 %, level 5 19 %; rotting takes 5 % of the O₂ above the start each week; no Peat Bog and no fire weeks. The CO₂ bar starts at ×5 and goes slowly down with photosynthesis. With the rift's capital and a desert settlement O₂ reaches 18 % on day 10 and 19 % on day 16 (`economy-check --ch4`). The Cycad Garden (the Meadow's level 5, wax) gives O₂ ×2 like the Grove.
- **Water by the season (chapter 4, session 13c).** A land colony's Water a day follows the monsoon: the Red Desert gives 2 in a wet week and 0 in a dry one, the Conifer Upland 4 / 2; a waterhole, the river, the rift's lakes, Roots and the root-web fungus add to it; the Cycad Garden needs only a quarter Water for each Sugar (wax keeps the water in the leaf). Trehalose (two glucose rings joined C1–O–C1, unlike starch's C1–O–C4) lets an army cross dry land without harm; salt lets it drink sea water.
- **Chapter 6: Temperature and warm blood (session 16c; [chapter6.md](chapter6.md) › 6.8, 7.2–7.3, 9.2–9.3, "16c as built").** O₂ as chapter 5 (21 %; level 4 needs 22 %, level 5 23 %). The CO₂ bar starts at ×4 and each step of the ice age sets it (×2.5, ×1.4, ×0.65); **Temperature** is a planet number shown as a HUD chip (a drawn thermometer): 27 °C, then 20, 16 and 9 °C at the three steps. It explains and decides nothing: the steps change the biomes. **Warm blood eats:** every warm-blooded creature (`warm: true`: the Mammals, the birds, the seals and whales, the hive, of any kingdom) in an army or a garrison burns Sugar each night, after the day's Sugar came in and the night's molecules were made: level 1 0.02, level 2 0.04, level 3 0.08, level 4 0.15, level 5 0.4 a creature (20 lemmings and 8 bats 0.72 a night, 8 mammoths 3.2). The stock stays whole: each army and garrison pays its food in whole Sugar over the nights (it keeps the part it owes). The armies eat first, then the garrisons (the capital first). One that finds no Sugar eats nothing and is **hungry** until a night it eats: −2 Attack in battle, a bowl and "−2" on its slot, a line on its card and in the battle panel. Hunger never kills and never takes creatures. Fat on a Leader (chapter 6's blueprint, 16d) feeds its army. The stock card's Sugar "i" lists "Warm blood: <army or colony>" under Uses and the net counts it; the mentor says once when tonight's Sugar will not feed them (its way: the Sugar building).
- **Chapter 5: O₂ and Light (session 14c; [chapter5.md](chapter5.md) › 7.2–7.3, 9.1–9.2, "14c as built").** O₂ starts at 21 %; level 4 needs 22 %, level 5 23 %; rotting as chapter 4; no fire weeks. With the capital's garden O₂ reaches 22 % on day 10 and 23 % on day 17 for every kingdom (`economy-check --ch5`). **Light** is a second planet number (`G.light`, a HUD chip beside O₂, a drawn sun): 100 % until the asteroid, then 10 / 5 / 0 % on Easy / Medium / Hard to the end. Every photosynthesis is × Light / 100 and nothing else is: the Algae Gardens and the Meadows (their Sugar, so their O₂ too), Flora's Nests, chlorophyll's Sugar on a Leader and the algae in an army. Chemosynthesis and the sources do not change. Under 50 % no forest grows and no new garden or Meadow is built (the refusal's one way out is the survival list). In the dark week the O₂ chip goes down a little: breathing goes on, photosynthesis almost stops. The wild food chain starves from the bottom: the plant eaters (links 1–2) the day after the impact, the hunters (3–4) three days later; eaters of dead things and the creatures of the deep stay. The player's creatures change only at the end, by 🌑 (who lives in the dark, and why: its reason in words).

## Metabolism Exchange (market)

A building of the capital. It trades atoms and molecules at a rate worse than the colony's own processes (`TRADE_RATE`): a fallback when something is short. The name is a pun: in Russian "обмен веществ" ("exchange of substances") means metabolism.

- Each good has a value in carbon atoms (`TRADE_VALUE`): C 1, N 2, P 6, Sugar 6, Protein 4 — a molecule is worth the atoms of its recipe. The Exchange gives goods worth `TRADE_RATE` = 2 times less than it takes: 12 C for 1 Sugar, 1 Sugar for 3 C. DNA is not traded.
- The child picks "Give" and "Get"; the buttons are one lot ("Get 1 🍬 for 12 C") and the most the stock allows (rule 13).
