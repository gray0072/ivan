# CHNOPS — game idea

> An idea for the future, not in work (2026-12-21); no code. A Russian copy: [SPEC_RU.md](SPEC_RU.md) (not kept in sync).

## Idea

A chemistry building game for a pupil aged 10–12. The player collects atoms, builds molecules from them, sets up factories that make molecules by themselves, and grows troops from molecules. The name is the six main elements of life: **C, H, N, O, P, S**.

It is a more chemical and more "hands-on" game than [Kingdoms of Life](../kingdoms-of-life/SPEC.md). There, chemistry is built into a strategy game; here, chemistry is the gameplay itself.

## What the player does

1. **Mines atoms.** The map has sources of H, O, C, N (later P, S, Na, Cl): a geyser, the air, coal and so on.
2. **Assembles the first molecule by hand.** Drags atoms onto a workbench and joins them with bonds. The number of bonds of an atom is its valence: H — 1, O — 2, N — 3, C — 4. A molecule is done when every bond of every atom is used. The first water H₂O assembled opens the **Water Factory**.
3. **Sets up a factory and supplies it.** The Water Factory makes H₂O by itself if hydrogen and oxygen are brought to it (2 H + 1 O per molecule). If the supply is short, the factory stops. This way the child sees the proportions in the formula.
4. **Builds chains.** Water → sugars (glucose C₆H₁₂O₆ from CO₂ and H₂O, light needed) → amino acids (N needed) → proteins. Each new molecule is assembled by hand once, and after that the factory makes it.
5. **Grows troops from molecules.** Simple creatures and squads from water and sugars. There are acid squads (HCl, H₂SO₄) and base squads (NaOH, NH₃). A base squad neutralises an acid one: when they meet, they neutralise into salt and water (HCl + NaOH → NaCl + H₂O).

## What it teaches

Elements and valence; how to read a formula (subscripts and coefficients); conservation of atoms (a factory cannot make more than it was given); acids, bases, neutralisation and salt; what living things are made of (water, sugars, proteins).

## Open questions

- Genre: factories and logistics (like Factorio, but very simple), tower defence with squads, or level-by-level puzzles?
- A game of its own or part of Kingdoms of Life? The core has already been taken there: the finds there are molecule blueprints assembled by hand ([molecules.md](../kingdoms-of-life/spec/molecules.md)). CHNOPS makes sense as a game of its own if more chemistry is wanted: factories, chains, neutralisation as the main mechanic.
- Where do atoms outside CHNOPS come from (Na, Cl for salt and base)?
