# 3. Molecule blueprints: buildings and artifacts

> Part of [SPEC.md](../SPEC.md). A Russian copy: [molecules_RU.md](molecules_RU.md) (not kept in sync).

Everything valuable the player finds on the map is a **molecule blueprint**. A blueprint must be **assembled from atoms by hand** once, and then the molecule is "opened". There are two kinds of molecules:

- **building molecules** open a colony process, after which the building makes the molecule by itself;
- **artifact molecules** give the Leader a permanent bonus, and the bonus is what the real molecule does in living things.

So the child assembles every important molecule of the game by hand and sees which atoms it is made of.

## Where blueprints come from

- **The glucose blueprint** is given by the mentor on the first day: it is the first assembly of the tutorial.
- The others lie on the map as "Blueprint" objects (a scroll with a ball model). Simple ones lie in the open near the capital; valuable ones are guarded by neutrals. The ATP blueprint is the reward of the Master of the Era.
- Found blueprints are kept in the **Blueprint Book** (a button in the HUD). A blueprint the stock has enough atoms for is marked with a dot.

## Assembly

The assembly screen opens from the Blueprint Book anywhere on the map; the atoms come from the kingdom's stock.

- **On the left** is the molecule's model with empty places for atoms. **On the right** are the atom balls from the stock and their counts.
- **Basic mode** (grades 4–5): each empty place has the colour of its atom. The child drags balls onto the places; a tap on a ball puts it into all free places of its colour at once, so glucose (24 atoms) is assembled in three taps: C, H, O.
- **Advanced mode** (grades 6–7): the places are grey, each shows its number of bonds (H — 1, O — 2, N — 3, C — 4). The child finds the atom by the number of bonds. The formula grows at the bottom: "C₂H₅NO₂ — 7 of 10 assembled".
- **Large molecules** (the DNA link, ATP) are assembled **from blocks**: "sugar", "phosphate", "base". Each block is a small ball model that is placed whole. Phosphate is always a block, even in Advanced mode: phosphorus bonds are more complex than "1–2–3–4".
- **What assembly costs:** the atoms of the formula. H and O are free in the sea, so the cost in chapter 1 is C, N, P. The atoms go into the molecule — one more lesson in "atoms do not disappear".
- After assembly: the molecule's atlas card (model, formula, what it does in nature) and what it opened.

**As built in the prototype (session 3)** — where it differs from the above:

- The screen also opens from the colony's best action ("Assemble the glucose blueprint"; closing it returns to the colony), from the blueprint pop-up on the map and from the Leader card. The mode (Basic / Advanced) can be switched on the screen itself.
- **Hydrogens** are small places: in both modes a second tap on H fills every free bond. In the Advanced mode a second tap on C, N, O, P or S does **not** fill: each heavy atom is placed by its number of bonds (one short line says so). A tap on a place with nothing picked cycles its pieces.
- A **wrong atom stays** in its place, ringed red, with one short line why ("O makes 2 bonds, but this place has 4."); the molecule is finished when every place holds the right atom. Nothing is paid before that; Space/Enter never spends.
- **Chitin and Vitamin A** also use a ready-made block: chitin = a whole "sugar ring" + the acetyl group (N, C, C, O) placed atom by atom, with the two free bonds of the chain link drawn as dashed stubs; Vitamin A = a whole "carbon ring" + the chain (11 C and the O) atom by atom. So no screen has more than 16 atom and block places.
- **Blocks fit by their outline** in both modes (a block on the wrong outline is refused: "This place is shaped for the Sugar."). The tray shows each block as a small ball model.
- After assembly the screen shows the fact ("what it does") and the atoms paid, and leads to the building or to the Leader card; there is no separate atlas card yet (session 5).
- **Artifacts:** an assembled artifact goes onto the selected Leader when it has a free slot and no such molecule, else into a **store**. From the store any Leader takes it on its card (anywhere on the map, not only when two Leaders stand side by side); "Take off" puts it back. The kingdom never has more of one artifact than it has Leaders. The bonus is read by `leaderBonus(l, stat)` (spec/code.md › Blueprints).

## Building molecules (chapter 1)

| Molecule | Model | Opens | Costs |
|---|---|---|---|
| Glucose C₆H₁₂O₆ | 24 atoms (a ring) | Algae Garden — photosynthesis | 6 C |
| Glycine C₂H₅NO₂ | 10 atoms | Protein Factory | 2 C, 1 N |
| DNA link (nucleotide) | 3 blocks | Gene Vault | 10 C, 5 N, 1 P |
| Hydrogen sulfide H₂S | 3 atoms | Vent Bacteria — chemosynthesis (in a settlement at the smokers) | free: the smoker gives the sulfur |

In later chapters: chlorophyll, cellulose (plant walls, chapter 2), lignin (wood, chapter 3) and others.

## Artifact molecules (chapter 1)

A Leader has **4 slots** for molecules (`MOLECULE_SLOTS`). An assembled molecule can be handed to another Leader when they stand next to each other. Once a blueprint is open, the molecule can be assembled again for the same atoms, but one Leader never holds two identical molecules.

The main price of an artifact is not the atoms but the **guards of the blueprint**: strong molecules lie under strong guard. The atoms are the lesson "the molecule is made of this": ammonia is cheap because it has only four atoms.

| Molecule | Formula | What it does in nature | Bonus to the Leader | Costs |
|---|---|---|---|---|
| Chitin (chain link) | C₈H₁₃NO₅ | long chains of such links make the shells of arthropods | +2 Defence | 8 C, 1 N |
| Creatine | C₄H₉N₃O₂ | stores energy in muscles | +2 Attack | 4 C, 3 N |
| Adrenaline | C₉H₁₃NO₃ | gets the body ready to "fight or flee" | +1 Speed to all in the first round | 9 C, 1 N |
| Vitamin A | C₂₀H₃₀O | the eyes need it to see | +2 sight on the map | 20 C |
| Ammonia | NH₃ | a base | the army becomes **alkaline**: acid attacks on it × 0.5, its attacks on acidic creatures × 1.5 | 1 N |
| Formic acid | CH₂O₂ | an acid (ants sting with it) | in the first round the army's attacks are acidic | 1 C |
| Hydrogen peroxide | H₂O₂ | kills germs in wounds | after a victory 10 % of the dead come back | free |
| ATP | C₁₀H₁₆N₅O₁₃P₃ | the "battery" of every cell | instincts cost 1 sugar less, +1 Instinct | 10 C, 5 N, 3 P |

ATP is the reward of the Master of the Era and the hardest assembly of the chapter (from blocks: base, sugar, three phosphates).

## Checks

`tools/data-check.js` checks that:
- the number of atoms in each model matches the formula;
- each atom of an assembly layout has as many bonds as its valence (inside its block, the links between blocks, the free chain bonds), at most 16 places, and the atoms of one molecule have distinct valences;
- the assembly cost is the atoms of the formula without H and O while the chapter is in the sea;
- each molecule has an atlas card.

`tools/blueprint-check.js` assembles every blueprint in both modes through the same functions as the screen and checks the refusals, the payment and the artifact slots.
