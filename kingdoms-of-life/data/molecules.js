'use strict';

// Kingdoms of Life — the molecules: blueprints found on the map and assembled by hand (spec/molecules.md). A building
// molecule (`kind: 'building'`) opens a colony building (`opens`, a key of data/buildings.js); an artifact molecule
// (`kind: 'artifact'`) gives the Leader who carries it a `bonus` that matches what it does in living things.
// `formula` is written with plain digits ('C6H12O6'; the screen shows subscripts). A small molecule has a ball
// `model`: atoms [element, x, y] in bond lengths (y down) and bonds [i, j, order]. A large one is made of `blocks`,
// each a small model drawn at `at` (its own frame: the model's coordinates + at):
//   - a whole block (sugar, phosphate, base, a ring) is pre-built and placed in one piece on the assembly screen —
//     phosphorus bonds are not "1–2–3–4", and no screen needs more than ASM_MAX_SLOTS places (spec/molecules.md);
//   - an `open: true` block is assembled atom by atom, like a small model;
//   - `links` [blockA, atomA, blockB, atomB, order] are the bonds between blocks; `ext` [block, atom] are the bonds to
//     the next link of a chain (chitin is one link of a long chain, so two of its atoms have a free bond).
// Every atom's bonds (inside its model, links and ext) add up to its valence (data/atoms.js) — the Advanced assembly
// shows these counts, tools/data-check.js checks them. A block's `color` is the colour of its place in the Basic mode.
// The atoms of a model (or of all its blocks) are exactly its formula. `cost` is the formula's stored atoms (C, N, P:
// H and O come free from the sea in chapter 1; h2s is free, the smoker gives the sulfur). `where` says where its
// blueprint is found. Names, `does` and `bonusText` are English, shown through tr(); `bonus` is read by
// sim/blueprints.js leaderBonus(). Models were laid out by a script from heavy-atom skeletons (hydrogens placed away
// from the other bonds; the base of DNA turned so it faces its sugar). Used by sim/blueprints.js, art/molecules.js,
// the Blueprint Book and the assembly screen (ui/blueprints.js, ui/assembly.js), the object cards and the tools.

// session 16d: one fatty-acid chain of fat (palmitic acid less its OH: C=O and 15 carbons with their H), drawn once
// and placed three times (data/molecules.js fat; laid out by a script, every two atoms apart as blueprint-check asks)
const FAT_CHAIN_MODEL = { atoms: [['C',1.87,0.5], ['C',2.74,0], ['C',3.61,0.5], ['C',4.48,0], ['C',5.35,0.5], ['C',6.22,0], ['C',7.09,0.5], ['C',7.96,0], ['C',8.83,0.5], ['C',9.7,0], ['C',10.57,0.5], ['C',11.44,0], ['C',12.31,0.5], ['C',13.18,0], ['C',14.05,0.5], ['C',14.92,0], ['O',1.87,1.4], ['H',2.38,-0.62], ['H',3.1,-0.62], ['H',3.25,1.12], ['H',3.97,1.12], ['H',4.12,-0.62], ['H',4.84,-0.62], ['H',4.99,1.12], ['H',5.71,1.12], ['H',5.86,-0.62], ['H',6.58,-0.62], ['H',6.73,1.12], ['H',7.45,1.12], ['H',7.6,-0.62], ['H',8.32,-0.62], ['H',8.47,1.12], ['H',9.19,1.12], ['H',9.34,-0.62], ['H',10.06,-0.62], ['H',10.21,1.12], ['H',10.93,1.12], ['H',11.08,-0.62], ['H',11.8,-0.62], ['H',11.95,1.12], ['H',12.67,1.12], ['H',12.82,-0.62], ['H',13.54,-0.62], ['H',13.69,1.12], ['H',14.41,1.12], ['H',14.56,-0.62], ['H',15.28,-0.62], ['H',15.64,0.15]],
        bonds: [[0,1,1], [1,2,1], [2,3,1], [3,4,1], [4,5,1], [5,6,1], [6,7,1], [7,8,1], [8,9,1], [9,10,1], [10,11,1], [11,12,1], [12,13,1], [13,14,1], [14,15,1], [0,16,2], [1,17,1], [1,18,1], [2,19,1], [2,20,1], [3,21,1], [3,22,1], [4,23,1], [4,24,1], [5,25,1], [5,26,1], [6,27,1], [6,28,1], [7,29,1], [7,30,1], [8,31,1], [8,32,1], [9,33,1], [9,34,1], [10,35,1], [10,36,1], [11,37,1], [11,38,1], [12,39,1], [12,40,1], [13,41,1], [13,42,1], [14,43,1], [14,44,1], [15,45,1], [15,46,1], [15,47,1]] };

const MOLECULES = {
  // ───────────── building molecules ─────────────
  glucose: { kind: 'building', name: 'Glucose', formula: 'C6H12O6', cost: { C: 6 }, opens: 'garden', where: 'mentor',
    does: 'The sugar of life: algae make it with the energy of light, and every cell burns it for energy.',
    model: { atoms: [['O',0.87,-0.5], ['C',0.87,0.5], ['C',0,1], ['C',-0.87,0.5], ['C',-0.87,-0.5], ['C',0,-1], ['O',1.86,0.36], ['O',0.62,1.79], ['O',-1.25,1.43], ['O',-1.86,-0.36], ['C',0.62,-1.79], ['O',1.36,-2.46], ['H',1.14,1.17], ['H',-0.44,1.57], ['H',-1.58,0.4], ['H',-1.14,-1.17], ['H',-0.44,-1.57], ['H',2.13,-0.31], ['H',0.35,2.46], ['H',-1.96,1.53], ['H',-2.3,-0.93], ['H',0.13,-2.32], ['H',1.1,-1.25], ['H',1.21,-3.16]],
      bonds: [[0,1,1], [1,2,1], [2,3,1], [3,4,1], [4,5,1], [5,0,1], [1,6,1], [2,7,1], [3,8,1], [4,9,1], [5,10,1], [10,11,1], [1,12,1], [2,13,1], [3,14,1], [4,15,1], [5,16,1], [6,17,1], [7,18,1], [8,19,1], [9,20,1], [10,21,1], [10,22,1], [11,23,1]] } },
  glycine: { kind: 'building', name: 'Glycine', formula: 'C2H5NO2', cost: { C: 2, N: 1 }, opens: 'protein', where: 'map',
    does: 'The simplest amino acid. Proteins are long chains of amino acids.',
    model: { atoms: [['N',0,0], ['C',0.87,0.5], ['C',1.73,0], ['O',1.73,-1], ['O',2.6,0.5], ['H',-0.62,-0.36], ['H',-0.36,0.62], ['H',0.87,1.22], ['H',1.49,0.86], ['H',3.22,0.86]],
      bonds: [[0,1,1], [1,2,1], [2,3,2], [2,4,1], [0,5,1], [0,6,1], [1,7,1], [1,8,1], [4,9,1]] } },
  nucleotide: { kind: 'building', name: 'DNA link', formula: 'C10H14N5O6P', cost: { C: 10, N: 5, P: 1 }, opens: 'genes', where: 'map',
    does: 'A link of the DNA chain: a sugar, a phosphate and a base. DNA is the recipe of the body.',
    blocks: [
      { id: 'phosphate', name: 'Phosphate', formula: 'H2O4P', color: '#ff9800', at: [-4, 0], model: { atoms: [['P',0,0], ['O',1,0], ['O',0,1], ['O',-1,0], ['O',0,-1], ['H',-1.72,0], ['H',0,-1.72]],
        bonds: [[0,1,1], [0,2,2], [0,3,1], [0,4,1], [3,5,1], [4,6,1]] } },
      { id: 'sugar', name: 'Sugar', formula: 'C5H8O2', color: '#f2c14e', at: [-0.6, 0], model: { atoms: [['O',0,0.85], ['C',0.81,0.26], ['C',0.5,-0.69], ['C',-0.5,-0.69], ['O',-0.47,-1.69], ['C',-0.81,0.26], ['C',-1.37,1.09], ['H',1.21,0.86], ['H',0.47,-1.41], ['H',1.19,-0.89], ['H',-1.19,-0.89], ['H',-1.08,-2.07], ['H',-1.49,0.01], ['H',-0.8,1.53], ['H',-1.86,1.62]],
        bonds: [[0,1,1], [1,2,1], [2,3,1], [3,4,1], [3,5,1], [5,0,1], [5,6,1], [1,7,1], [2,8,1], [2,9,1], [3,10,1], [4,11,1], [5,12,1], [6,13,1], [6,14,1]] } },
      { id: 'base', name: 'Base', formula: 'C5H4N5', color: '#9575cd', at: [3.05, 0.28], model: { atoms: [['C',0.73,0.39], ['N',1.69,0.08], ['N',0.53,1.37], ['C',-0.42,1.68], ['N',-1.17,1.01], ['C',-0.96,0.03], ['C',-0.01,-0.28], ['N',-0.01,-1.28], ['C',-0.96,-1.58], ['N',-1.55,-0.78], ['H',2.37,-0.14], ['H',1.46,-0.6], ['H',-0.57,2.38], ['H',-1.18,-2.27]],
        bonds: [[0,1,1], [0,2,2], [2,3,1], [3,4,2], [4,5,1], [5,6,2], [6,0,1], [6,7,1], [7,8,2], [8,9,1], [9,5,1], [1,10,1], [1,11,1], [3,12,1], [8,13,1]] } }
    ],
    // the phosphate's free oxygen holds the sugar's CH₂; the sugar's first carbon holds the base's nitrogen
    links: [[0, 1, 1, 6, 1], [1, 1, 2, 9, 1]] },
  h2s: { kind: 'building', name: 'Hydrogen sulfide', formula: 'H2S', cost: {}, opens: 'ventBacteria', where: 'map',
    does: 'The gas of the black smokers. Bacteria get energy from it and make sugar without light.',
    model: { atoms: [['S',0,0], ['H',-0.64,0.33], ['H',0.65,-0.3]],
      bonds: [[0,1,1], [0,2,1]] } },

  // ───────────── artifact molecules: a bonus to the Leader who carries one ─────────────
  chitin: { kind: 'artifact', name: 'Chitin', formula: 'C8H13NO5', cost: { C: 8, N: 1 }, where: 'map', bonus: { def: 2 }, bonusText: '+2 Defence',
    does: 'Long chains of such links make the shells of arthropods.',
    blocks: [
      // the sugar ring (as in glucose), pre-built; its first carbon and its fourth oxygen join the next links of the chain
      { id: 'sugarRing', name: 'Sugar ring', formula: 'C6H9O4', color: '#f2c14e', at: [0, 0], model: { atoms: [['O',0.87,-0.5], ['C',0.87,0.5], ['C',0,1], ['C',-0.87,0.5], ['C',-0.87,-0.5], ['C',0,-1], ['O',-1.25,1.43], ['O',-1.86,-0.36], ['C',0.62,-1.79], ['O',1.36,-2.46], ['H',1.58,0.4], ['H',-0.44,1.57], ['H',-1.58,0.4], ['H',-1.14,-1.17], ['H',-0.44,-1.57], ['H',-1.96,1.53], ['H',0.13,-2.32], ['H',1.1,-1.25], ['H',1.21,-3.16]],
        bonds: [[0,1,1], [1,2,1], [2,3,1], [3,4,1], [4,5,1], [5,0,1], [3,6,1], [4,7,1], [5,8,1], [8,9,1], [1,10,1], [2,11,1], [3,12,1], [4,13,1], [5,14,1], [6,15,1], [8,16,1], [8,17,1], [9,18,1]] } },
      // the nitrogen group, assembled by hand: NH–C(=O)–CH₃
      { id: 'amide', open: true, formula: 'C2H4NO', at: [0, 0], model: { atoms: [['N',0.62,1.79], ['C',1.59,2], ['O',2.48,1.53], ['C',1.56,3], ['H',0.13,2.32], ['H',2.27,2.9], ['H',2,3.56], ['H',1.29,3.66]],
        bonds: [[0,1,1], [1,2,2], [1,3,1], [0,4,1], [3,5,1], [3,6,1], [3,7,1]] } }
    ],
    links: [[0, 2, 1, 0, 1]], ext: [[0, 1], [0, 7]] },
  creatine: { kind: 'artifact', name: 'Creatine', formula: 'C4H9N3O2', cost: { C: 4, N: 3 }, where: 'map', bonus: { att: 2 }, bonusText: '+2 Attack',
    does: 'Stores energy in muscles.',
    model: { atoms: [['N',0,0], ['C',0.87,0.5], ['N',0.87,1.5], ['N',1.73,0], ['C',1.73,-1], ['C',2.6,0.5], ['C',3.46,0], ['O',3.46,-1], ['O',4.33,0.5], ['H',-0.62,-0.36], ['H',-0.36,0.62], ['H',0.87,2.22], ['H',1.73,-1.72], ['H',2.45,-1], ['H',1.01,-1], ['H',2.6,1.22], ['H',3.22,0.86], ['H',4.95,0.86]],
      bonds: [[0,1,1], [1,2,2], [1,3,1], [3,4,1], [3,5,1], [5,6,1], [6,7,2], [6,8,1], [0,9,1], [0,10,1], [2,11,1], [4,12,1], [4,13,1], [4,14,1], [5,15,1], [5,16,1], [8,17,1]] } },
  adrenaline: { kind: 'artifact', name: 'Adrenaline', formula: 'C9H13NO3', cost: { C: 9, N: 1 }, where: 'map', bonus: { firstRoundSpeed: 1 }, bonusText: '+1 Speed to all in the first round',
    does: 'Gets the body ready to fight or flee.',
    model: { atoms: [['C',0,1], ['C',0.87,0.5], ['C',0.87,-0.5], ['C',0,-1], ['C',-0.87,-0.5], ['C',-0.87,0.5], ['O',-1.73,-1], ['O',-1.73,1], ['C',1.73,1], ['O',1.73,2], ['C',2.6,0.5], ['N',3.46,1], ['C',4.33,0.5], ['H',0,1.72], ['H',1.49,-0.86], ['H',0,-1.72], ['H',-2.35,-1.36], ['H',-2.35,1.36], ['H',1.11,1.36], ['H',1.73,2.72], ['H',2.6,-0.22], ['H',3.22,0.14], ['H',3.46,1.72], ['H',4.95,0.14], ['H',4.69,1.12], ['H',3.97,-0.12]],
      bonds: [[0,1,2], [1,2,1], [2,3,2], [3,4,1], [4,5,2], [5,0,1], [4,6,1], [5,7,1], [1,8,1], [8,9,1], [8,10,1], [10,11,1], [11,12,1], [0,13,1], [2,14,1], [3,15,1], [6,16,1], [7,17,1], [8,18,1], [9,19,1], [10,20,1], [10,21,1], [11,22,1], [12,23,1], [12,24,1], [12,25,1]] } },
  vitaminA: { kind: 'artifact', name: 'Vitamin A', formula: 'C20H30O', cost: { C: 20 }, where: 'map', bonus: { sight: 2 }, bonusText: '+2 sight on the map',
    does: 'The eyes need it to see.',
    blocks: [
      // the carbon ring with its three CH₃, pre-built
      { id: 'carbonRing', name: 'Carbon ring', formula: 'C9H15', color: '#7d8a96', at: [0, 0], model: { atoms: [['C',0.87,0.5], ['C',0,1], ['C',-0.87,0.5], ['C',-0.87,-0.5], ['C',0,-1], ['C',0.87,-0.5], ['C',0.69,1.72], ['C',-0.69,1.72], ['C',1.74,-1], ['H',-1.07,1.19], ['H',-1.57,0.32], ['H',-1.57,-0.32], ['H',-1.07,-1.19], ['H',-0.5,-1.52], ['H',0.5,-1.52], ['H',1.29,1.32], ['H',1.34,2.03], ['H',0.74,2.44], ['H',-0.1,2.12], ['H',-0.74,2.44], ['H',-1.34,2.03], ['H',1.38,-1.62], ['H',2.1,-1.62], ['H',2.46,-1]],
        bonds: [[0,1,1], [1,2,1], [2,3,1], [3,4,1], [4,5,1], [5,0,2], [1,6,1], [1,7,1], [5,8,1], [2,9,1], [2,10,1], [3,11,1], [3,12,1], [4,13,1], [4,14,1], [6,15,1], [6,16,1], [6,17,1], [7,18,1], [7,19,1], [7,20,1], [8,21,1], [8,22,1], [8,23,1]] } },
      // the chain of carbons with the –OH at its end, assembled by hand
      { id: 'chain', open: true, formula: 'C11H15O', at: [0, 0], model: { atoms: [['C',1.73,1], ['C',2.6,0.5], ['C',3.46,1], ['C',3.46,2], ['C',4.33,0.5], ['C',5.2,1], ['C',6.06,0.5], ['C',6.93,1], ['C',6.93,2], ['C',7.79,0.5], ['C',8.66,1], ['O',9.53,0.5], ['H',1.73,1.72], ['H',2.6,-0.22], ['H',3.46,2.72], ['H',4.18,2], ['H',2.74,2], ['H',4.33,-0.22], ['H',5.2,1.72], ['H',6.06,-0.22], ['H',6.93,2.72], ['H',7.65,2], ['H',6.21,2], ['H',7.79,-0.22], ['H',8.66,1.72], ['H',8.66,0.28], ['H',10.15,0.14]],
        bonds: [[0,1,2], [1,2,1], [2,3,1], [2,4,2], [4,5,1], [5,6,2], [6,7,1], [7,8,1], [7,9,2], [9,10,1], [10,11,1], [0,12,1], [1,13,1], [3,14,1], [3,15,1], [3,16,1], [4,17,1], [5,18,1], [6,19,1], [8,20,1], [8,21,1], [8,22,1], [9,23,1], [10,24,1], [10,25,1], [11,26,1]] } }
    ],
    links: [[0, 0, 1, 0, 1]] },
  ammonia: { kind: 'artifact', name: 'Ammonia', formula: 'NH3', cost: { N: 1 }, where: 'map', bonus: { body: 'alkaline' }, bonusText: 'the army becomes alkaline: acid attacks on it × 0.5, its attacks on acidic creatures × 1.5',
    does: 'A base: it neutralises acids.',
    model: { atoms: [['N',0,0], ['H',-0.64,0.33], ['H',0.65,-0.3], ['H',-0.3,-0.65]],
      bonds: [[0,1,1], [0,2,1], [0,3,1]] } },
  formicAcid: { kind: 'artifact', name: 'Formic acid', formula: 'CH2O2', cost: { C: 1 }, where: 'map', bonus: { firstRoundAcid: true }, bonusText: 'in the first round the army\'s attacks are acidic',
    does: 'An acid: ants sting with it.',
    model: { atoms: [['C',0,0], ['O',0,1], ['O',0.87,-0.5], ['H',-0.62,-0.36], ['H',1.49,-0.86]],
      bonds: [[0,1,2], [0,2,1], [0,3,1], [2,4,1]] } },
  peroxide: { kind: 'artifact', name: 'Hydrogen peroxide', formula: 'H2O2', cost: {}, where: 'map', bonus: { revive: 0.1 }, bonusText: 'after a victory 10 % of the dead come back',
    does: 'Kills germs in wounds.',
    model: { atoms: [['O',0,0], ['O',1,0], ['H',-0.72,0], ['H',1.72,0]],
      bonds: [[0,1,1], [0,2,1], [1,3,1]] } },
  atp: { kind: 'artifact', name: 'ATP', formula: 'C10H16N5O13P3', cost: { C: 10, N: 5, P: 3 }, where: 'boss', bonus: { instinctSugar: -1, ins: 1 }, bonusText: 'instincts cost 1 Sugar less, +1 Instinct',
    does: 'The battery of every cell.',
    blocks: [
      { id: 'phosphate', name: 'Phosphate', formula: 'H2O4P', color: '#ff9800', at: [-10.6, 0], model: { atoms: [['P',0,0], ['O',1,0], ['O',0,1], ['O',-1,0], ['O',0,-1], ['H',-1.72,0], ['H',0,-1.72]],
        bonds: [[0,1,1], [0,2,2], [0,3,1], [0,4,1], [3,5,1], [4,6,1]] } },
      { id: 'phosphate', name: 'Phosphate', formula: 'HO3P', color: '#ff9800', at: [-7.4, 0], model: { atoms: [['P',0,0], ['O',1,0], ['O',0,1], ['O',0,-1], ['H',0,-1.72]],
        bonds: [[0,1,1], [0,2,2], [0,3,1], [3,4,1]] } },
      { id: 'phosphate', name: 'Phosphate', formula: 'HO3P', color: '#ff9800', at: [-4.2, 0], model: { atoms: [['P',0,0], ['O',1,0], ['O',0,1], ['O',0,-1], ['H',0,-1.72]],
        bonds: [[0,1,1], [0,2,2], [0,3,1], [3,4,1]] } },
      { id: 'sugar', name: 'Sugar', formula: 'C5H8O3', color: '#f2c14e', at: [0, 0], model: { atoms: [['O',0,0.85], ['C',0.81,0.26], ['C',0.5,-0.69], ['C',-0.5,-0.69], ['O',-0.47,-1.69], ['C',-0.81,0.26], ['C',-1.37,1.09], ['O',0.47,-1.69], ['H',1.21,0.86], ['H',1.19,-0.89], ['H',-1.19,-0.89], ['H',-1.08,-2.07], ['H',-1.49,0.01], ['H',-0.78,1.5], ['H',-1.8,1.67], ['H',1.08,-2.07]],
        bonds: [[0,1,1], [1,2,1], [2,3,1], [3,4,1], [3,5,1], [5,0,1], [5,6,1], [2,7,1], [1,8,1], [2,9,1], [3,10,1], [4,11,1], [5,12,1], [6,13,1], [6,14,1], [7,15,1]] } },
      { id: 'base', name: 'Base', formula: 'C5H4N5', color: '#9575cd', at: [3.65, 0.28], model: { atoms: [['C',0.73,0.39], ['N',1.69,0.08], ['N',0.53,1.37], ['C',-0.42,1.68], ['N',-1.17,1.01], ['C',-0.96,0.03], ['C',-0.01,-0.28], ['N',-0.01,-1.28], ['C',-0.96,-1.58], ['N',-1.55,-0.78], ['H',2.37,-0.14], ['H',1.46,-0.6], ['H',-0.57,2.38], ['H',-1.18,-2.27]],
        bonds: [[0,1,1], [0,2,2], [2,3,1], [3,4,2], [4,5,1], [5,6,2], [6,0,1], [6,7,1], [7,8,2], [8,9,1], [9,5,1], [1,10,1], [1,11,1], [3,12,1], [8,13,1]] } }
    ],
    // three phosphates in a row (P–O–P), the last one holds the sugar's CH₂; the sugar's first carbon holds the base
    links: [[0, 1, 1, 0, 1], [1, 1, 2, 0, 1], [2, 1, 3, 6, 1], [3, 1, 4, 9, 1]] },
  // ───────────── chapter 2 "Onto Land" (session 11c, spec/chapter2.md › 7.5): `chapter: 2` — found only on its map;
  // at most ASM_MAX_SLOTS_CH2 places. A whole block with `ready: true` comes placed (the gift of the blueprint: the big
  // part of a big molecule), so a big molecule may cost less than its formula (`cost` ≤ its C, N, P; data-check). An
  // atom with a fourth number has a charge (ozone's O⁺ and O⁻: its bonds are its valence + the charge).
  // ── building molecules ──
  water: { kind: 'building', chapter: 2, name: 'Water', formula: 'H2O', cost: {}, opens: 'roots', where: 'mentor',
    does: 'The molecule every living thing needs. In the sea it is everywhere; on land plants must pull it out of the ground with roots.',
    model: { atoms: [['O',0,0], ['H',-0.57,0.44], ['H',0.57,0.44]],
      bonds: [[0,1,1], [0,2,1]] } },
  cellulose: { kind: 'building', chapter: 2, name: 'Cellulose', formula: 'C12H20O10', cost: { C: 12 }, opens: 'meadow', where: 'map',
    does: 'A long chain of glucose rings. Plants build their walls from it, so a stem can stand. People cannot digest it: it is the fibre in food.',
    blocks: [
      // two glucose rings (the second turned over, as in real cellulose) and the O that joins them
      { id: 'glucoseRing', name: 'Glucose ring', formula: 'C6H10O4', color: '#f2c14e', at: [0, 0], model: { atoms: [['O',0.87,-0.5], ['C',0.87,0.5], ['C',0,1], ['C',-0.87,0.5], ['C',-0.87,-0.5], ['C',0,-1], ['O',0.62,1.79], ['O',-1.25,1.43], ['C',0.62,-1.79], ['O',1.36,-2.46], ['H',1.23,1.12], ['H',-0.48,1.54], ['H',-1.57,0.35], ['H',-1.09,-1.18], ['H',-0.48,-1.54], ['H',1.07,2.35], ['H',-1.51,2.1], ['H',0.08,-2.27], ['H',1.16,-1.31], ['H',1.9,-2.94]],
        bonds: [[0,1,1], [1,2,1], [2,3,1], [3,4,1], [4,5,1], [5,0,1], [2,6,1], [3,7,1], [5,8,1], [8,9,1], [1,10,1], [2,11,1], [3,12,1], [4,13,1], [5,14,1], [6,15,1], [7,16,1], [8,17,1], [8,18,1], [9,19,1]] } },
      { id: 'link', open: true, formula: 'O', at: [0, 0], model: { atoms: [['O',1.73,0]],
        bonds: [] } },
      { id: 'glucoseRing', name: 'Glucose ring', formula: 'C6H10O5', color: '#f2c14e', at: [0, 0], model: { atoms: [['O',4.34,0.5], ['C',4.34,-0.5], ['C',3.47,-1], ['C',2.6,-0.5], ['C',2.6,0.5], ['C',3.47,1], ['O',4.09,-1.79], ['O',2.22,-1.43], ['C',4.09,1.79], ['O',4.83,2.46], ['O',5.33,-0.36], ['H',4.56,-1.18], ['H',2.99,-1.54], ['H',1.9,-0.35], ['H',2.24,1.12], ['H',2.99,1.54], ['H',4.54,-2.35], ['H',1.96,-2.1], ['H',3.55,2.27], ['H',4.63,1.31], ['H',5.37,2.94]],
        bonds: [[0,1,1], [1,2,1], [2,3,1], [3,4,1], [4,5,1], [5,0,1], [2,6,1], [3,7,1], [5,8,1], [8,9,1], [1,10,1], [1,11,1], [2,12,1], [3,13,1], [4,14,1], [5,15,1], [6,16,1], [7,17,1], [8,18,1], [8,19,1], [9,20,1]] } }
    ],
    links: [[0,1,1,0,1], [1,0,2,4,1]], ext: [[0,4], [2,10]] },
  lignin: { kind: 'building', chapter: 2, name: 'Lignin link', formula: 'C10H12O3', cost: { C: 10 }, opens: 'meadow', openLevel: 3, where: 'map',
    does: 'Wood: lignin makes plant walls stiff, so a stem can grow tall. With it the first trees grew 20 m high.',
    blocks: [
      // the carbon ring, ready
      { id: 'ring', name: 'Carbon ring', formula: 'C6H3', color: '#7d8a96', ready: true, at: [0, 0], model: { atoms: [['C',0,-1], ['C',0.87,-0.5], ['C',0.87,0.5], ['C',0,1], ['C',-0.87,0.5], ['C',-0.87,-0.5], ['H',1.49,-0.86], ['H',-1.49,0.86], ['H',-1.49,-0.86]],
        bonds: [[0,1,2], [1,2,1], [2,3,2], [3,4,1], [4,5,2], [5,0,1], [1,6,1], [4,7,1], [5,8,1]] } },
      // the tail (CH=CH–CH₂OH), the –OCH₃ and the –OH, by hand
      { id: 'tail', open: true, formula: 'C4H9O3', at: [0, 0], model: { atoms: [['C',0,-2], ['C',0.87,-2.5], ['C',1.73,-2], ['O',2.6,-2.5], ['O',1.73,1], ['C',2.6,0.5], ['O',0,2], ['H',-0.62,-2.36], ['H',0.87,-3.22], ['H',1.73,-1.28], ['H',1.11,-1.64], ['H',3.22,-2.86], ['H',3.22,0.14], ['H',2.96,1.12], ['H',2.24,-0.12], ['H',0,2.72]],
        bonds: [[0,1,2], [1,2,1], [2,3,1], [4,5,1], [0,7,1], [1,8,1], [2,9,1], [2,10,1], [3,11,1], [5,12,1], [5,13,1], [5,14,1], [6,15,1]] } }
    ],
    links: [[0,0,1,0,1], [0,2,1,4,1], [0,3,1,6,1]] },
  // ── artifact molecules ──
  chlorophyll: { kind: 'artifact', chapter: 2, name: 'Chlorophyll', formula: 'C55H72MgN4O5', cost: { C: 10, N: 4 }, where: 'map', bonus: { sugarNight: 3 }, bonusText: '+3 Sugar a night where there is light',
    does: 'The green of plants: it catches light for photosynthesis. A magnesium atom sits in its centre.',
    blocks: [
      // the ring of four small rings and the long tail, ready: a gift of the blueprint
      { id: 'ringTail', name: 'Ring and tail', formula: 'C55H72N4O5', color: '#66bb6a', ready: true, at: [0, 0], model: { atoms: [['N',0,-1.45], ['C',-0.81,-2.04], ['C',-0.5,-2.99], ['C',0.5,-2.99], ['C',0.81,-2.04], ['N',1.45,0], ['C',2.04,-0.81], ['C',2.99,-0.5], ['C',2.99,0.5], ['C',2.04,0.81], ['N',0,1.45], ['C',0.81,2.04], ['C',0.5,2.99], ['C',-0.5,2.99], ['C',-0.81,2.04], ['N',-1.45,0], ['C',-2.04,0.81], ['C',-2.99,0.5], ['C',-2.99,-0.5], ['C',-2.04,-0.81], ['C',1.77,-1.77], ['C',1.77,1.77], ['C',-1.77,1.77], ['C',-1.77,-1.77], ['C',-1.09,-3.8], ['C',1.09,-3.8], ['C',2,-4.2], ['C',3.8,-1.09], ['C',3.8,1.09], ['C',4.79,1.19], ['C',1.09,3.8], ['C',-3.8,-1.09], ['C',-1.25,3.62], ['O',-1.05,4.6], ['C',-2.2,2.95], ['C',-3.15,3.35], ['O',-3.25,4.35], ['O',-3.95,2.75], ['C',-4.9,3.05], ['C',-3.8,1.09], ['C',-4.66,0.59], ['C',-5.53,1.09], ['O',-5.53,2.09], ['C',-6.39,2.59], ['C',-6.39,3.59], ['C',-5.53,4.09], ['C',-5.53,5.09], ['C',-4.66,5.59], ['C',-3.8,5.09], ['C',-2.93,5.59], ['C',-2.06,5.09], ['C',-1.2,5.59], ['C',-0.33,5.09], ['C',0.54,5.59], ['C',1.4,5.09], ['C',2.27,5.59], ['C',3.13,5.09], ['C',4,5.59], ['C',4.87,5.09], ['O',-6.39,0.59], ['C',-6.39,4.59], ['C',-2.93,6.59], ['C',0.54,6.59], ['C',4,6.59], ['H',-3.63,0.17], ['H',-3.63,-0.17], ['H',2.28,-2.28], ['H',2.28,2.28], ['H',-2.28,-2.28], ['H',-1.51,-4.38], ['H',-1.67,-3.37], ['H',-0.51,-4.22], ['H',0.63,-4.36], ['H',2.66,-4.5], ['H',2.29,-3.55], ['H',4.38,-1.51], ['H',4.22,-0.51], ['H',3.37,-1.67], ['H',3.54,1.76], ['H',4.06,0.42], ['H',5.51,1.27], ['H',4.72,1.91], ['H',4.87,0.48], ['H',1.51,4.38], ['H',0.51,4.22], ['H',1.67,3.37], ['H',-4.38,-1.51], ['H',-4.22,-0.51], ['H',-3.37,-1.67], ['H',-2.71,2.44], ['H',-5.58,3.27], ['H',-5.12,2.37], ['H',-4.68,3.73], ['H',-3.76,1.81], ['H',-4.42,1.45], ['H',-4.66,-0.13], ['H',-4.04,0.23], ['H',-7.01,2.23], ['H',-5.77,2.95], ['H',-7.01,3.95], ['H',-6.15,5.45], ['H',-5.53,5.81], ['H',-4.66,6.31], ['H',-4.04,5.95], ['H',-3.8,4.37], ['H',-4.42,4.73], ['H',-2.93,4.87], ['H',-2.06,4.37], ['H',-1.44,4.73], ['H',-1.2,6.31], ['H',-1.82,5.95], ['H',-0.33,4.37], ['H',-0.33,5.81], ['H',1.16,5.95], ['H',1.4,4.37], ['H',0.78,4.73], ['H',2.27,6.31], ['H',2.89,5.95], ['H',3.13,4.37], ['H',2.51,4.73], ['H',4,4.87], ['H',5.49,4.73], ['H',5.23,5.71], ['H',4.51,4.47], ['H',-7.01,4.95], ['H',-6.03,5.21], ['H',-6.75,3.97], ['H',-2.93,7.31], ['H',-2.21,6.59], ['H',-3.65,6.59], ['H',0.54,7.31], ['H',1.26,6.59], ['H',-0.18,6.59], ['H',4,7.31], ['H',4.72,6.59], ['H',3.28,6.59]],
        bonds: [[0,1,2], [1,2,1], [2,3,2], [3,4,1], [4,0,1], [5,6,1], [6,7,2], [7,8,1], [8,9,2], [9,5,1], [10,11,1], [11,12,1], [12,13,2], [13,14,1], [14,10,2], [15,16,1], [16,17,1], [17,18,1], [18,19,1], [19,15,1], [4,20,2], [20,6,1], [9,21,1], [21,11,2], [14,22,1], [22,16,2], [19,23,2], [23,1,1], [2,24,1], [3,25,1], [7,27,1], [8,28,1], [28,29,1], [12,30,1], [18,31,1], [13,32,1], [32,33,2], [32,34,1], [34,22,1], [34,35,1], [35,36,2], [35,37,1], [37,38,1], [25,26,2], [17,39,1], [39,40,1], [40,41,1], [41,42,1], [42,43,1], [43,44,1], [45,46,1], [46,47,1], [47,48,1], [48,49,1], [49,50,1], [50,51,1], [51,52,1], [52,53,1], [53,54,1], [54,55,1], [55,56,1], [56,57,1], [57,58,1], [41,59,2], [44,45,2], [45,60,1], [49,61,1], [53,62,1], [57,63,1], [17,64,1], [18,65,1], [20,66,1], [21,67,1], [23,68,1], [24,69,1], [24,70,1], [24,71,1], [25,72,1], [26,73,1], [26,74,1], [27,75,1], [27,76,1], [27,77,1], [28,78,1], [28,79,1], [29,80,1], [29,81,1], [29,82,1], [30,83,1], [30,84,1], [30,85,1], [31,86,1], [31,87,1], [31,88,1], [34,89,1], [38,90,1], [38,91,1], [38,92,1], [39,93,1], [39,94,1], [40,95,1], [40,96,1], [43,97,1], [43,98,1], [44,99,1], [46,100,1], [46,101,1], [47,102,1], [47,103,1], [48,104,1], [48,105,1], [49,106,1], [50,107,1], [50,108,1], [51,109,1], [51,110,1], [52,111,1], [52,112,1], [53,113,1], [54,114,1], [54,115,1], [55,116,1], [55,117,1], [56,118,1], [56,119,1], [57,120,1], [58,121,1], [58,122,1], [58,123,1], [60,124,1], [60,125,1], [60,126,1], [61,127,1], [61,128,1], [61,129,1], [62,130,1], [62,131,1], [62,132,1], [63,133,1], [63,134,1], [63,135,1]] } },
      // the magnesium in the centre, placed by hand
      { id: 'metal', open: true, formula: 'Mg', at: [0, 0], model: { atoms: [['Mg',0,0]],
        bonds: [] } }
    ],
    links: [[1,0,0,5,1], [1,0,0,15,1]] },
  haem: { kind: 'artifact', chapter: 2, name: 'Haem', formula: 'C34H32FeN4O4', cost: { C: 8, N: 4 }, where: 'map', bonus: { tolerate: 'stagnant' }, bonusText: 'no harm from stagnant water',
    does: 'The red of blood: it carries oxygen. The same ring as chlorophyll, but with an iron atom in its centre.',
    blocks: [
      // the same ring of four small rings, ready
      { id: 'ring', name: 'Ring', formula: 'C34H32N4O4', color: '#e57373', ready: true, at: [0, 0], model: { atoms: [['N',0,-1.45], ['C',-0.81,-2.04], ['C',-0.5,-2.99], ['C',0.5,-2.99], ['C',0.81,-2.04], ['N',1.45,0], ['C',2.04,-0.81], ['C',2.99,-0.5], ['C',2.99,0.5], ['C',2.04,0.81], ['N',0,1.45], ['C',0.81,2.04], ['C',0.5,2.99], ['C',-0.5,2.99], ['C',-0.81,2.04], ['N',-1.45,0], ['C',-2.04,0.81], ['C',-2.99,0.5], ['C',-2.99,-0.5], ['C',-2.04,-0.81], ['C',1.77,-1.77], ['C',1.77,1.77], ['C',-1.77,1.77], ['C',-1.77,-1.77], ['C',-1.09,-3.8], ['C',1.09,-3.8], ['C',2,-4.2], ['C',3.8,-1.09], ['C',3.8,1.09], ['C',4.79,1.19], ['C',1.09,3.8], ['C',-1.09,3.8], ['C',-2,4.2], ['C',-2.11,5.2], ['O',-3.02,5.61], ['C',-3.8,1.09], ['C',-4.2,2], ['C',-5.2,2.11], ['O',-5.61,3.02], ['C',-3.8,-1.09], ['O',-1.3,5.79], ['O',-5.79,1.3], ['H',2.28,-2.28], ['H',2.28,2.28], ['H',-2.28,2.28], ['H',-2.28,-2.28], ['H',-1.51,-4.38], ['H',-1.67,-3.37], ['H',-0.51,-4.22], ['H',0.63,-4.36], ['H',2.66,-4.5], ['H',2.29,-3.55], ['H',4.38,-1.51], ['H',4.22,-0.51], ['H',3.37,-1.67], ['H',3.54,1.76], ['H',5.51,1.27], ['H',4.72,1.91], ['H',1.51,4.38], ['H',0.51,4.22], ['H',1.67,3.37], ['H',-0.63,4.36], ['H',-1.54,3.24], ['H',-2.58,3.78], ['H',-1.42,4.63], ['H',-3.68,5.9], ['H',-4.36,0.63], ['H',-3.24,1.54], ['H',-3.78,2.58], ['H',-4.5,2.66], ['H',-5.9,3.68], ['H',-4.38,-1.51], ['H',-4.22,-0.51], ['H',-3.37,-1.67]],
        bonds: [[0,1,2], [1,2,1], [2,3,2], [3,4,1], [4,0,1], [5,6,1], [6,7,2], [7,8,1], [8,9,2], [9,5,1], [10,11,1], [11,12,1], [12,13,2], [13,14,1], [14,10,2], [15,16,1], [16,17,1], [17,18,2], [18,19,1], [19,15,1], [4,20,2], [20,6,1], [9,21,1], [21,11,2], [14,22,1], [22,16,2], [19,23,2], [23,1,1], [2,24,1], [3,25,1], [7,27,1], [8,28,1], [12,30,1], [13,31,1], [31,32,1], [32,33,1], [33,34,1], [17,35,1], [35,36,1], [36,37,1], [37,38,1], [18,39,1], [33,40,2], [37,41,2], [25,26,2], [28,29,2], [20,42,1], [21,43,1], [22,44,1], [23,45,1], [24,46,1], [24,47,1], [24,48,1], [25,49,1], [26,50,1], [26,51,1], [27,52,1], [27,53,1], [27,54,1], [28,55,1], [29,56,1], [29,57,1], [30,58,1], [30,59,1], [30,60,1], [31,61,1], [31,62,1], [32,63,1], [32,64,1], [34,65,1], [35,66,1], [35,67,1], [36,68,1], [36,69,1], [38,70,1], [39,71,1], [39,72,1], [39,73,1]] } },
      // the iron in the centre, placed by hand
      { id: 'metal', open: true, formula: 'Fe', at: [0, 0], model: { atoms: [['Fe',0,0]],
        bonds: [] } }
    ],
    links: [[1,0,0,5,1], [1,0,0,15,1]] },
  urea: { kind: 'artifact', chapter: 2, name: 'Urea', formula: 'CH4N2O', cost: { C: 1, N: 2 }, where: 'map', bonus: { tolerate: 'drought' }, bonusText: 'no harm from dry land',
    does: 'Land animals pack their waste nitrogen into urea: it saves water.',
    model: { atoms: [['C',0,0], ['O',0,-1], ['N',-0.87,0.5], ['N',0.87,0.5], ['H',-1.49,0.86], ['H',-1.23,-0.12], ['H',1.49,0.86], ['H',1.23,-0.12]],
        bonds: [[0,1,2], [0,2,1], [0,3,1], [2,4,1], [2,5,1], [3,6,1], [3,7,1]] } },
  ozone: { kind: 'artifact', chapter: 2, name: 'Ozone', formula: 'O3', cost: {}, where: 'map', bonus: { landDef: 2 }, bonusText: '+2 Defence in battles on land',
    does: 'Three oxygen atoms. High in the air ozone stops much of the Sun\'s harmful light, so life can live on land.',
    model: { atoms: [['O',-0.85,0.52], ['O',0,0,1], ['O',0.85,0.52,-1]],
      bonds: [[0,1,2], [1,2,1]] } },
  boneMineral: { kind: 'artifact', chapter: 2, name: 'Bone mineral', formula: 'Ca3P2O8', cost: { P: 2 }, where: 'boss', bonus: { att: 2, def: 1 }, bonusText: '+2 Attack, +1 Defence',
    does: 'Calcium phosphate makes bones and teeth hard.',
    blocks: [
      { id: 'phosphate', name: 'Phosphate', formula: 'O4P', color: '#ff9800', at: [0, 0], model: { atoms: [['P',-2,0], ['O',-2,-1], ['O',-2,1], ['O',-3,0], ['O',-1,0]],
        bonds: [[0,1,1], [0,2,1], [0,3,2], [0,4,1]] } },
      // three calcium atoms hold the two phosphates together
      { id: 'calcium', open: true, formula: 'Ca3', at: [0, 0], model: { atoms: [['Ca',0,0], ['Ca',0,-1.7], ['Ca',0,1.7]],
        bonds: [] } },
      { id: 'phosphate', name: 'Phosphate', formula: 'O4P', color: '#ff9800', at: [0, 0], model: { atoms: [['P',2,0], ['O',2,-1], ['O',2,1], ['O',1,0], ['O',3,0]],
        bonds: [[0,1,1], [0,2,1], [0,3,1], [0,4,2]] } }
    ],
    links: [[1,0,0,4,1], [1,0,2,3,1], [1,1,0,1,1], [1,1,2,1,1], [1,2,0,2,1], [1,2,2,2,1]] },
  // ───────────── chapter 3 "Forests and Giants" (session 12c, spec/chapter3.md › 7.5): `chapter: 3`, at most
  // ASM_MAX_SLOTS_CH2 places, big parts ready as in chapter 2. S and Ca are big atoms (ASM_BIG_ATOMS): their places are
  // bigger, so the Advanced mode tells them from O, which makes as many bonds. `licence: true`: the model is a
  // simplification the card says (coal is not one molecule: one ring of it, checked as C₆H₆).
  // ── building molecules ──
  coal: { kind: 'building', chapter: 3, name: 'Coal', formula: 'C6H6', licence: true, cost: { C: 6 }, opens: 'peatBog', where: 'map',
    does: 'Coal is plants buried in a swamp and pressed for millions of years: almost pure carbon. Here is one ring of it; real coal has many rings joined.',
    model: { atoms: [['C',0,-1], ['C',0.87,-0.5], ['C',0.87,0.5], ['C',0,1], ['C',-0.87,0.5], ['C',-0.87,-0.5], ['H',0,-1.72], ['H',1.49,-0.86], ['H',1.49,0.86], ['H',0,1.72], ['H',-1.49,0.86], ['H',-1.49,-0.86]],
      bonds: [[0,1,2], [1,2,1], [2,3,2], [3,4,1], [4,5,2], [5,0,1], [0,6,1], [1,7,1], [2,8,1], [3,9,1], [4,10,1], [5,11,1]] } },
  starch: { kind: 'building', chapter: 3, name: 'Starch', formula: 'C12H20O10', cost: { C: 12 }, opens: 'meadow', openLevel: 4, where: 'map',
    does: 'The twin of cellulose: the same glucose rings, joined another way. People can eat starch (bread, potatoes), but not cellulose. A seed packs starch as its lunch.',
    blocks: [
      // two glucose rings joined the starch way (the second one not turned over, as in cellulose) and the O between them
      { id: 'glucoseRing', name: 'Glucose ring', formula: 'C6H10O4', color: '#f2c14e', at: [0, 0], model: { atoms: [['O',0.87,-0.5], ['C',0.87,0.5], ['C',0,1], ['C',-0.87,0.5], ['C',-0.87,-0.5], ['C',0,-1], ['O',0.62,1.79], ['O',-1.25,1.43], ['C',0.62,-1.79], ['O',1.36,-2.46], ['H',1.45,0.05], ['H',-0.48,1.54], ['H',-1.57,0.35], ['H',-1.09,-1.18], ['H',-0.48,-1.54], ['H',1.07,2.35], ['H',-1.51,2.1], ['H',0.08,-2.27], ['H',1.16,-1.31], ['H',1.9,-2.94]],
        bonds: [[0,1,1], [1,2,1], [2,3,1], [3,4,1], [4,5,1], [5,0,1], [2,6,1], [3,7,1], [5,8,1], [8,9,1], [1,10,1], [2,11,1], [3,12,1], [4,13,1], [5,14,1], [6,15,1], [7,16,1], [8,17,1], [8,18,1], [9,19,1]] } },
      { id: 'link', open: true, formula: 'O', at: [0, 0], model: { atoms: [['O',1.73,1]],
        bonds: [] } },
      { id: 'glucoseRing', name: 'Glucose ring', formula: 'C6H10O5', color: '#f2c14e', at: [0, 0], model: { atoms: [['O',4.47,0.9], ['C',4.47,1.9], ['C',3.6,2.4], ['C',2.73,1.9], ['C',2.73,0.9], ['C',3.6,0.4], ['O',4.22,3.19], ['O',2.35,2.83], ['C',4.22,-0.39], ['O',4.96,-1.06], ['H',5.05,1.45], ['H',3.12,2.94], ['H',2.03,1.75], ['H',2.51,0.22], ['H',3.12,-0.14], ['H',4.67,3.75], ['H',2.09,3.5], ['H',3.68,-0.87], ['H',4.76,0.09], ['H',5.5,-1.54], ['O',5.33,2.4]],
        bonds: [[0,1,1], [1,2,1], [2,3,1], [3,4,1], [4,5,1], [5,0,1], [2,6,1], [3,7,1], [5,8,1], [8,9,1], [1,10,1], [2,11,1], [3,12,1], [4,13,1], [5,14,1], [6,15,1], [7,16,1], [8,17,1], [8,18,1], [9,19,1], [1,20,1]] } }
    ],
    links: [[0,1,1,0,1], [1,0,2,4,1]], ext: [[0,4], [2,20]] },
  // ── artifact molecules ──
  calciumCarbonate: { kind: 'artifact', chapter: 3, name: 'Calcium carbonate', formula: 'CaCO3', cost: { C: 1 }, where: 'map', bonus: { tolerate: 'acid' }, bonusText: 'no harm from acidic water',
    does: 'Limestone, chalk, sea shells and eggshells are made of it. It neutralises acid: Sweden spreads lime on lakes made sour by acid rain.',
    model: { atoms: [['C',0,-0.2], ['O',0,-1.2], ['O',-0.87,0.3], ['O',0.87,0.3], ['Ca',0,1.1]],
      bonds: [[0,1,2], [0,2,1], [0,3,1], [2,4,1], [3,4,1]] } },
  uricAcid: { kind: 'artifact', chapter: 3, name: 'Uric acid', formula: 'C5H4N4O3', cost: { C: 5, N: 4 }, where: 'map', bonus: { landMove: 1 }, bonusText: '+1 move point a day on land',
    does: 'Insects and reptiles pack their waste nitrogen as a dry paste of uric acid, to save water. Inside an egg with a shell it is kept as crystals.',
    blocks: [
      // the two rings of carbon with their three O, ready; the four N (with their H) by hand
      { id: 'rings', name: 'Rings', color: '#bcaaa4', ready: true, formula: 'C5O3', at: [0, 0], model: { atoms: [['C',-0.87,0.5], ['C',0.87,0.5], ['C',0.87,-0.5], ['C',0,-1], ['C',2.4,0], ['O',-1.73,1], ['O',0,-2], ['O',3.4,0]],
        bonds: [[1,2,2], [2,3,1], [0,5,2], [3,6,2], [4,7,2]] } },
      { id: 'nitrogen', open: true, formula: 'N4H4', at: [0, 0], model: { atoms: [['N',-0.87,-0.5], ['N',0,1], ['N',1.82,-0.81], ['N',1.82,0.81], ['H',-1.49,-0.86], ['H',0,1.72], ['H',2.05,-1.5], ['H',2.05,1.5]],
        bonds: [[0,4,1], [1,5,1], [2,6,1], [3,7,1]] } }
    ],
    links: [[1,0,0,0,1], [0,0,1,1,1], [1,1,0,1,1], [0,3,1,0,1], [0,2,1,2,1], [1,2,0,4,1], [0,4,1,3,1], [1,3,0,1,1]] },
  pinene: { kind: 'artifact', chapter: 3, name: 'Pinene', formula: 'C10H16', cost: { C: 10 }, where: 'map', bonus: { resin: 1 }, bonusText: 'enemy arthropods have −1 Speed in battle',
    does: 'The smell of a pine forest. It is part of resin, which seals a tree\'s wounds and traps insects. Amber is old resin.',
    blocks: [
      // the ring of carbon, ready; the bridge of 3 C across it and the 1 C by hand
      { id: 'ring', name: 'Carbon ring', color: '#7d8a96', ready: true, formula: 'C6H7', at: [0, 0], model: { atoms: [['C',0.87,-0.5], ['C',0.87,0.5], ['C',0,1], ['C',-0.87,0.5], ['C',-0.87,-0.5], ['C',0,-0.3], ['H',-0.25,0.4], ['H',0.25,0.4], ['H',1.55,-0.75], ['H',0,1.72], ['H',-1.49,0.86], ['H',-0.87,1.22], ['H',-1.55,-0.75]],
        bonds: [[0,1,1], [1,2,2], [2,3,1], [3,4,1], [4,5,1], [5,0,1], [5,6,1], [5,7,1], [0,8,1], [2,9,1], [3,10,1], [3,11,1], [4,12,1]] } },
      { id: 'bridge', open: true, formula: 'C4H9', at: [0, 0], model: { atoms: [['C',0,-1.5], ['C',-0.85,-2.1], ['C',0.85,-2.1], ['C',1.73,1], ['H',-1.44,-2.51], ['H',-0.44,-2.69], ['H',-1.31,-1.55], ['H',1.44,-2.51], ['H',0.44,-2.69], ['H',1.31,-1.55], ['H',2.35,1.36], ['H',1.37,1.62], ['H',2.09,0.38]],
        bonds: [[0,1,1], [0,2,1], [1,4,1], [1,5,1], [1,6,1], [2,7,1], [2,8,1], [2,9,1], [3,10,1], [3,11,1], [3,12,1]] } }
    ],
    links: [[0,0,1,0,1], [0,4,1,0,1], [0,1,1,3,1]] },
  cysteine: { kind: 'artifact', chapter: 3, name: 'Cysteine', formula: 'C3H7NO2S', cost: { C: 3, N: 1 }, where: 'boss', bonus: { att: 2, def: 2 }, bonusText: '+2 Attack, +2 Defence',
    does: 'An amino acid with a sulfur atom. Sulfur atoms hold the chains of keratin together: scales, claws, hair and nails.',
    model: { atoms: [['N',0,0], ['C',0.87,0.5], ['C',1.73,0], ['O',1.73,-1], ['O',2.6,0.5], ['C',0.87,1.5], ['S',0,2.05], ['H',-0.62,-0.36], ['H',-0.36,0.62], ['H',1.49,0.86], ['H',3.22,0.86], ['H',1.46,1.91], ['H',0.25,1.14], ['H',-0.62,2.41]],
      bonds: [[0,1,1], [1,2,1], [2,3,2], [2,4,1], [1,5,1], [5,6,1], [0,7,1], [0,8,1], [1,9,1], [4,10,1], [5,11,1], [5,12,1], [6,13,1]] } },
  // ───── chapter 4 "Dawn of the Reptiles" (session 13c, spec/chapter4.md › 7.5): water, salt and the sun. Models laid
  // out by a script from heavy-atom skeletons, as above; every screen has at most 8 places, big molecules come with
  // their large part ready ──
  wax: { kind: 'building', chapter: 4, name: 'Wax', formula: 'C16H32O2', licence: true, cost: { C: 16 }, opens: 'meadow', openLevel: 5, where: 'map',
    does: 'Palmitic acid, a fatty acid of wax and fat. One end likes water, the long tail does not: a coat of wax keeps water in a leaf, an insect or a feather. Real wax joins such an acid to a long alcohol; here is the acid.',
    blocks: [
      // the long tail of carbons with its hydrogens, ready; the head C, O, O and the H of the acid by hand
      { id: 'tail', name: 'Carbon tail', color: '#8d9aa6', ready: true, formula: 'C15H31', at: [0, 0], model: { atoms: [['C',0.87,0.5], ['C',1.74,0], ['C',2.61,0.5], ['C',3.48,0], ['C',4.35,0.5], ['C',5.22,0], ['C',6.09,0.5], ['C',6.96,0], ['C',7.83,0.5], ['C',8.7,0], ['C',9.57,0.5], ['C',10.44,0], ['C',11.31,0.5], ['C',12.18,0], ['C',13.05,0.5], ['H',0.87,1.22], ['H',0.87,-0.22], ['H',1.74,-0.72], ['H',1.74,0.72], ['H',2.61,1.22], ['H',2.61,-0.22], ['H',3.48,-0.72], ['H',3.48,0.72], ['H',4.35,1.22], ['H',4.35,-0.22], ['H',5.22,-0.72], ['H',5.22,0.72], ['H',6.09,1.22], ['H',6.09,-0.22], ['H',6.96,-0.72], ['H',6.96,0.72], ['H',7.83,1.22], ['H',7.83,-0.22], ['H',8.7,-0.72], ['H',8.7,0.72], ['H',9.57,1.22], ['H',9.57,-0.22], ['H',10.44,-0.72], ['H',10.44,0.72], ['H',11.31,1.22], ['H',11.31,-0.22], ['H',12.18,-0.72], ['H',12.18,0.72], ['H',13.67,0.86], ['H',13.41,-0.12], ['H',12.69,1.12]],
        bonds: [[0,1,1], [1,2,1], [2,3,1], [3,4,1], [4,5,1], [5,6,1], [6,7,1], [7,8,1], [8,9,1], [9,10,1], [10,11,1], [11,12,1], [12,13,1], [13,14,1], [0,15,1], [0,16,1], [1,17,1], [1,18,1], [2,19,1], [2,20,1], [3,21,1], [3,22,1], [4,23,1], [4,24,1], [5,25,1], [5,26,1], [6,27,1], [6,28,1], [7,29,1], [7,30,1], [8,31,1], [8,32,1], [9,33,1], [9,34,1], [10,35,1], [10,36,1], [11,37,1], [11,38,1], [12,39,1], [12,40,1], [13,41,1], [13,42,1], [14,43,1], [14,44,1], [14,45,1]] } },
      { id: 'head', open: true, formula: 'CHO2', at: [0, 0], model: { atoms: [['C',0,0], ['O',0,-1], ['O',-0.87,0.5], ['H',-1.49,0.86]],
        bonds: [[0,1,2], [0,2,1], [2,3,1]] } }
    ],
    links: [[1,0,0,0,1]] },
  // ── artifact molecules ──
  trehalose: { kind: 'artifact', chapter: 4, name: 'Trehalose', formula: 'C12H22O11', cost: { C: 12 }, where: 'map', bonus: { tolerate: 'drought' }, bonusText: 'no harm from dry land',
    does: 'A sugar of two glucose rings joined at their first carbons. It lets life dry out and wake again: tardigrades, brine shrimp eggs and baker\'s yeast are full of it.',
    blocks: [
      // two glucose rings joined the trehalose way: C1 to C1, through one O (starch joins C1 to C4)
      { id: 'glucoseRing', name: 'Glucose ring', formula: 'C6H11O5', color: '#f2c14e', at: [0, 0], model: { atoms: [['O',0.87,-0.5], ['C',0.87,0.5], ['C',0,1], ['C',-0.87,0.5], ['C',-0.87,-0.5], ['C',0,-1], ['O',0.62,1.79], ['O',-1.25,1.43], ['O',-1.86,-0.36], ['C',0.62,-1.79], ['O',1.36,-2.46], ['H',1.12,1.18], ['H',-0.46,1.55], ['H',-1.58,0.37], ['H',-1.12,-1.18], ['H',-0.46,-1.55], ['H',1.08,2.34], ['H',-1.5,2.11], ['H',-2.57,-0.23], ['H',0.11,-2.3], ['H',1.13,-1.28], ['H',1.91,-2.92]],
        bonds: [[0,1,1], [1,2,1], [2,3,1], [3,4,1], [4,5,1], [5,0,1], [2,6,1], [3,7,1], [4,8,1], [5,9,1], [9,10,1], [1,11,1], [2,12,1], [3,13,1], [4,14,1], [5,15,1], [6,16,1], [7,17,1], [8,18,1], [9,19,1], [9,20,1], [10,21,1]] } },
      { id: 'link', open: true, formula: 'O', at: [0, 0], model: { atoms: [['O',1.86,0.36]],
        bonds: [] } },
      { id: 'glucoseRing', name: 'Glucose ring', formula: 'C6H11O5', color: '#f2c14e', at: [0, 0], model: { atoms: [['O',2.85,1.22], ['C',2.85,0.22], ['C',3.72,-0.28], ['C',4.59,0.22], ['C',4.59,1.22], ['C',3.72,1.72], ['O',3.1,-1.07], ['O',4.97,-0.71], ['O',5.58,1.08], ['C',3.1,2.51], ['O',2.36,3.18], ['H',2.6,-0.46], ['H',4.18,-0.83], ['H',5.3,0.35], ['H',4.84,1.9], ['H',4.18,2.27], ['H',2.64,-1.62], ['H',5.22,-1.39], ['H',6.29,0.95], ['H',3.61,3.02], ['H',2.59,2], ['H',1.81,3.64]],
        bonds: [[0,1,1], [1,2,1], [2,3,1], [3,4,1], [4,5,1], [5,0,1], [2,6,1], [3,7,1], [4,8,1], [5,9,1], [9,10,1], [1,11,1], [2,12,1], [3,13,1], [4,14,1], [5,15,1], [6,16,1], [7,17,1], [8,18,1], [9,19,1], [9,20,1], [10,21,1]] } }
    ],
    links: [[0,1,1,0,1], [1,0,2,1,1]] },
  // salt is a crystal, not a molecule: the smallest cube of it, 4 Na⁺ and 4 Cl⁻ in its corners, no two of a kind side by
  // side. Its places are ions (sim/blueprints.js `ion`): no bonds, a charge; the lines are the cube's edges (order 0)
  salt: { kind: 'artifact', chapter: 4, name: 'Salt', formula: 'Na4Cl4', show: 'NaCl', crystal: true, cost: {}, where: 'map', bonus: { seaDrink: true }, bonusText: 'drinks sea water: next to the sea, a lake or a river counts as a waterhole',
    does: 'Sodium chloride: the salt of the sea and the kitchen. When salt water dries, the salt stays. Sea turtles and crocodiles cry out the salt of the sea water they drink. Salt is not made of molecules: its formula NaCl says there is one Na⁺ for each Cl⁻. Here is a small piece of its crystal: 4 Na⁺ and 4 Cl⁻.',
    model: { atoms: [['Na',0,0], ['Cl',1.5,0], ['Na',1.5,1.5], ['Cl',0,1.5], ['Cl',0.75,-0.75], ['Na',2.25,-0.75], ['Cl',2.25,0.75], ['Na',0.75,0.75]],
      bonds: [[0,1,0], [1,2,0], [2,3,0], [3,0,0], [4,5,0], [5,6,0], [6,7,0], [7,4,0], [0,4,0], [1,5,0], [2,6,0], [3,7,0]] } },
  vitaminD: { kind: 'artifact', chapter: 4, name: 'Vitamin D', formula: 'C27H44O', cost: { C: 27 }, where: 'boss', bonus: { att: 2, def: 2 }, bonusText: '+2 Attack, +2 Defence',
    does: 'The sun makes it in the skin: its light opens a ring of a molecule like cholesterol. Bones need it. Pet lizards need a UV lamp, and Swedish babies get vitamin D drops because the winter sun is weak.',
    blocks: [
      // the A ring and the C–D rings with the tail come ready; the two C that the sunlight opened and the O of the OH by hand
      // (session 13f: laid out again — the D ring on the C ring's top edge, the methyl and the tail in the gaps, every H
      // placed away from the other atoms: blueprint-check asks every two atoms of a chapter 4 model to stand apart)
      { id: 'ringA', name: 'A ring', color: '#a1887f', ready: true, formula: 'C7H9', at: [0, 0], model: { atoms: [['C',0.87,-0.5], ['C',0,-1], ['C',-0.87,-0.5], ['C',-0.87,0.5], ['C',0,1], ['C',0.87,0.5], ['C',1.74,-1], ['H',0,-1.72], ['H',-0.65,-1.3], ['H',-1.59,-0.5], ['H',-1.28,-1.09], ['H',-0.87,1.22], ['H',0.3,1.65], ['H',-0.36,1.62], ['H',2.29,-1.46], ['H',2.15,-0.41]],
        bonds: [[0,1,1], [1,2,1], [2,3,1], [3,4,1], [4,5,1], [5,0,1], [0,6,2], [1,7,1], [1,8,1], [2,9,1], [2,10,1], [3,11,1], [4,12,1], [4,13,1], [6,14,1], [6,15,1]] } },
      { id: 'opened', open: true, formula: 'C2H3O', at: [0, 0], model: { atoms: [['C',1.74,1], ['C',2.61,0.5], ['O',-1.74,1], ['H',1.61,1.71], ['H',2.97,-0.12], ['H',-2.45,0.87]],
        bonds: [[0,1,1], [0,3,1], [1,4,1], [2,5,1]] } },
      { id: 'ringsCD', name: 'C–D rings and tail', color: '#8d9aa6', ready: true, formula: 'C18H32', at: [0, 0], model: { atoms: [['C',3.48,1], ['C',4.35,0.5], ['C',5.21,1], ['C',5.21,2], ['C',4.35,2.5], ['C',3.48,2], ['C',4.55,-0.48], ['C',5.55,-0.58], ['C',5.96,0.33], ['C',6.31,1.49], ['C',6.93,0.54], ['C',6.93,-0.46], ['C',7.8,1.04], ['C',8.67,0.54], ['C',9.53,1.04], ['C',10.4,0.54], ['C',11.26,1.04], ['C',10.4,-0.46], ['H',6.72,2.08], ['H',7,1.3], ['H',5.95,2.11], ['H',5.27,2.72], ['H',5.67,1.45], ['H',4.04,3.15], ['H',4.71,3.12], ['H',2.83,2.3], ['H',3.42,2.72], ['H',3.76,0.09], ['H',4.31,-1.15], ['H',3.84,-0.6], ['H',5.73,-1.28], ['H',6.24,-0.77], ['H',6.42,0.88], ['H',7.56,0.18], ['H',7.4,-1.01], ['H',6.75,-1.16], ['H',6.28,-0.16], ['H',8.16,1.66], ['H',7.5,1.69], ['H',8.85,-0.16], ['H',8.79,1.25], ['H',9.89,1.66], ['H',9.53,0.32], ['H',11.02,0.18], ['H',11.51,1.72], ['H',11.92,0.73], ['H',10.71,1.5], ['H',10.15,-1.14], ['H',11.05,-0.77], ['H',9.68,-0.46]],
        bonds: [[0,1,1], [1,2,1], [2,3,1], [3,4,1], [4,5,1], [5,0,1], [1,6,1], [6,7,1], [7,8,1], [8,2,1], [2,9,1], [8,10,1], [10,11,1], [10,12,1], [12,13,1], [13,14,1], [14,15,1], [15,16,1], [15,17,1], [9,18,1], [9,19,1], [9,20,1], [3,21,1], [3,22,1], [4,23,1], [4,24,1], [5,25,1], [5,26,1], [1,27,1], [6,28,1], [6,29,1], [7,30,1], [7,31,1], [8,32,1], [10,33,1], [11,34,1], [11,35,1], [11,36,1], [12,37,1], [12,38,1], [13,39,1], [13,40,1], [14,41,1], [14,42,1], [15,43,1], [16,44,1], [16,45,1], [16,46,1], [17,47,1], [17,48,1], [17,49,1]] } }
    ],
    links: [[0,5,1,0,2], [0,3,1,2,1], [1,1,2,0,2]] },
  // ───── chapter 5 "Age of Dinosaurs" (session 14c, spec/chapter5.md › 7.5): light, sugar and the food chain. Laid out by
  // a script from heavy-atom skeletons (hydrogens placed away from the other atoms, every two atoms apart as blueprint-check
  // asks); every screen has at most 8 places, the big parts come ready. Chlorophyll (chapter 2's) comes back on the map ──
  sucrose: { kind: 'artifact', chapter: 5, name: 'Sucrose', formula: 'C12H22O11', cost: { C: 12 }, where: 'map', bonus: { joinMult: SUCROSE_JOIN }, bonusText: 'Nectar: wild groups join for half the Sugar',
    does: 'Table sugar and the sugar of nectar: a glucose ring and a fructose ring joined by one O. Flowers pay insects with sweet nectar, and the insects carry their pollen. Sugar beets in Skåne make it too.',
    // (a glucose ring and the fructose with its five-ring open: the child places the O that joins glucose C1 to fructose
    //  C2, and the fructose ring's own O; trehalose has the same formula, but its O joins C1 to C1)
    blocks: [
      { id: 'glucoseRing', name: 'Glucose ring', formula: 'C6H11O5', color: '#f2c14e', at: [0, 0], model: { atoms: [['O',0.87,-0.5], ['C',0.87,0.5], ['C',0,1], ['C',-0.87,0.5], ['C',-0.87,-0.5], ['C',0,-1], ['O',0.62,1.79], ['O',-1.25,1.43], ['O',-1.86,-0.36], ['C',0.62,-1.79], ['O',1.36,-2.46], ['H',1.12,1.18], ['H',-0.46,1.55], ['H',-1.58,0.37], ['H',-1.12,-1.18], ['H',-0.46,-1.55], ['H',1.08,2.34], ['H',-1.5,2.11], ['H',-2.57,-0.23], ['H',0.11,-2.3], ['H',1.13,-1.28], ['H',1.91,-2.92]],
        bonds: [[0,1,1], [1,2,1], [2,3,1], [3,4,1], [4,5,1], [5,0,1], [2,6,1], [3,7,1], [4,8,1], [5,9,1], [9,10,1], [1,11,1], [2,12,1], [3,13,1], [4,14,1], [5,15,1], [6,16,1], [7,17,1], [8,18,1], [9,19,1], [9,20,1], [10,21,1]] } },
      { id: 'link', open: true, formula: 'O2', at: [0, 0], model: { atoms: [['O',2.1,0.4], ['O',4.19,-0.81]],
        bonds: [] } },
      { id: 'fructose', name: 'Fructose', formula: 'C6H11O4', color: '#ffb74d', at: [0, 0], model: { atoms: [['C',3.6,0.0], ['C',5.14,-0.5], ['C',5.14,0.5], ['C',4.19,0.81], ['C',2.9,-0.71], ['O',2.9,-1.71], ['O',3.88,1.76], ['O',5.95,1.09], ['C',5.64,-1.37], ['O',6.64,-1.37], ['H',5.84,-0.31], ['H',5.01,1.21], ['H',3.48,0.94], ['H',2.25,-0.41], ['H',3.57,-0.99], ['H',3.47,-2.15], ['H',4.39,2.27], ['H',6.67,1.09], ['H',5.18,-1.92], ['H',5.94,-2.02], ['H',7.36,-1.37]],
        bonds: [[1,2,1], [2,3,1], [3,0,1], [0,4,1], [4,5,1], [3,6,1], [2,7,1], [1,8,1], [8,9,1], [1,10,1], [2,11,1], [3,12,1], [4,13,1], [4,14,1], [5,15,1], [6,16,1], [7,17,1], [8,18,1], [8,19,1], [9,20,1]] } }
    ],
    links: [[0,1,1,0,1], [1,0,2,0,1], [2,0,1,1,1], [1,1,2,1,1]] },
  melanin: { kind: 'artifact', chapter: 5, name: 'Melanin link', formula: 'C8H7NO2', cost: { C: 8, N: 1 }, where: 'map', bonus: { waterDef: 2 }, bonusText: '+2 Defence in battles in water',
    does: 'The dark colour of skin, hair, eyes and feathers is melanin: a long chain of such links. Fossils keep it. Scientists in Lund found that mosasaurs were dark on top, so they were hard to see from above.',
    // (the two rings ready; the child places the N of the five-ring with its H and the two –OH groups)
    blocks: [
      { id: 'rings', name: 'Two rings', color: '#5d4037', ready: true, formula: 'C8H4', at: [0, 0], model: { atoms: [['C',0.87,-0.5], ['C',0.87,0.5], ['C',0,-1], ['C',-0.87,-0.5], ['C',-0.87,0.5], ['C',0,1], ['C',1.82,-0.81], ['C',2.41,0.0], ['H',-0.09,-1.71], ['H',0.09,1.71], ['H',1.85,-1.53], ['H',3.13,0.0]],
        bonds: [[0,2,1], [2,3,2], [3,4,1], [4,5,2], [5,1,1], [1,0,2], [7,6,2], [6,0,1], [2,8,1], [5,9,1], [6,10,1], [7,11,1]] } },
      { id: 'groups', open: true, formula: 'H3NO2', at: [0, 0], model: { atoms: [['N',1.82,0.81], ['H',2.21,1.42], ['O',-1.74,-1.0], ['H',-2.29,-0.54], ['O',-1.74,1.0], ['H',-1.65,1.71]],
        bonds: [[0,1,1], [2,3,1], [4,5,1]] } }
    ],
    links: [[1,0,0,1,1], [1,0,0,7,1], [0,3,1,2,1], [0,4,1,4,1]] },
  collagen: { kind: 'artifact', chapter: 5, name: 'Collagen', formula: 'C12H19N3O5', cost: { C: 12, N: 3 }, where: 'boss', bonus: { att: 2, def: 2 }, bonusText: '+2 Attack, +2 Defence',
    does: 'The most common protein of animals: skin, bone and tendons. Every third link of its chain is glycine, the smallest amino acid. Scientists found what may be collagen in a Tyrannosaurus bone 68 million years old; others think it is younger.',
    // (a piece of three links, glycine – proline – hydroxyproline: the two rings ready, the child builds the glycine)
    blocks: [
      { id: 'glycine', open: true, formula: 'C2H4NO', at: [0, 0], model: { atoms: [['N',0,0], ['H',0.09,0.71], ['H',-0.69,-0.22], ['C',0.87,-0.5], ['H',0.78,-1.21], ['H',0.87,0.22], ['C',1.73,0], ['O',1.73,1]],
        bonds: [[0,3,1], [3,6,1], [6,7,2], [0,1,1], [0,2,1], [3,4,1], [3,5,1]] } },
      { id: 'proHyp', name: 'Proline and hydroxyproline', color: '#ef9a9a', ready: true, formula: 'C10H15N2O4', at: [0, 0], model: { atoms: [['N',2.6,-0.5], ['C',3.46,0], ['C',3.96,0.87], ['O',3.46,1.74], ['N',4.96,0.87], ['C',5.46,0], ['C',5.6,-0.99], ['O',5.25,-1.93], ['O',6.55,-1.3], ['C',4.21,-0.67], ['C',3.8,-1.58], ['C',2.81,-1.48], ['C',6.44,0.21], ['C',6.55,1.2], ['C',5.63,1.61], ['O',7.5,1.5], ['H',2.95,0.51], ['H',4.77,-0.22], ['H',7.27,-1.3], ['H',4.93,-0.73], ['H',3.51,-0.83], ['H',3.99,-2.28], ['H',4.52,-1.64], ['H',2.2,-1.87], ['H',3.0,-2.18], ['H',7.08,-0.12], ['H',6.35,-0.5], ['H',6.58,1.92], ['H',5.41,2.3], ['H',4.93,1.77], ['H',8.22,1.5]],
        bonds: [[0,1,1], [1,2,1], [2,3,2], [2,4,1], [4,5,1], [5,6,1], [6,7,2], [6,8,1], [1,9,1], [9,10,1], [10,11,1], [11,0,1], [5,12,1], [12,13,1], [13,14,1], [14,4,1], [13,15,1], [1,16,1], [5,17,1], [8,18,1], [9,19,1], [9,20,1], [10,21,1], [10,22,1], [11,23,1], [11,24,1], [12,25,1], [12,26,1], [13,27,1], [14,28,1], [14,29,1], [15,30,1]] } }
    ],
    links: [[0,6,1,0,1]] },
  // ───── chapter 6 "Age of Mammals" (session 16d, spec/chapter6.md › 7.5–7.6): the cold. Every screen has at most 8 places
  // and a ready part (the owner's rule: a big molecule comes partly built): glycerol's chain of carbons, fat's glycerol
  // (known from the glycerol blueprint) with its three fatty-acid chains as whole pieces, taurine's sulfo group (its S
  // makes six bonds, more than the two of the S the child knows: the fifth number of an atom is such an atom's bonds,
  // allowed only in a whole block, tools/data-check.js) ──
  glycerol: { kind: 'artifact', chapter: 6, name: 'Glycerol', formula: 'C3H8O3', cost: { C: 3 }, where: 'map', bonus: { tolerate: 'severeCold' }, bonusText: 'no harm from hard frost 🧊',
    does: 'A small sweet molecule: three carbons, each with an OH. Insects like the mourning cloak fill their blood with it in autumn, so they do not freeze in winter. It is also the middle part of every fat.',
    // (the chain of three carbons ready; the child places the three O, each with its H)
    blocks: [
      { id: 'chain', name: 'Carbon chain', color: '#7d8a96', ready: true, formula: 'C3H5', at: [0, 0], model: { atoms: [['C',0,0], ['C',0.87,0.5], ['C',1.73,0], ['H',-0.62,-0.36], ['H',-0.62,0.36], ['H',0.87,-0.22], ['H',2.35,0.36], ['H',2.35,-0.36]],
        bonds: [[0,1,1], [1,2,1], [0,3,1], [0,4,1], [1,5,1], [2,6,1], [2,7,1]] } },
      { id: 'groups', open: true, formula: 'H3O3', at: [0, 0], model: { atoms: [['O',0,-1], ['H',-0.62,-1.36], ['O',0.87,1.5], ['H',1.49,1.86], ['O',1.73,-1], ['H',2.35,-1.36]],
        bonds: [[0,1,1], [2,3,1], [4,5,1]] } }
    ],
    links: [[0,0,1,0,1], [0,1,1,2,1], [0,2,1,4,1]] },
  fat: { kind: 'artifact', chapter: 6, name: 'Fat', formula: 'C51H98O6', cost: { C: 20 }, where: 'map', bonus: { warmFree: true, warmHp: 1 }, bonusText: 'the army\'s warm creatures eat nothing at night, +1 Health each',
    does: 'A fat is glycerol with three long fatty-acid chains, joined by O. A gram of fat holds about twice the energy of a gram of sugar. Seals and whales keep warm under thick blubber, and a bear lives on its fat all winter.',
    // (tripalmitin: the glycerol ready; the child places the three O that join it to the chains and the three chains;
    // session 16h: the rows 2.9 apart, so the three chains' outlines do not overlap)
    blocks: [
      { id: 'glycerol', name: 'Glycerol', color: '#f2c14e', ready: true, formula: 'C3H5', at: [0, 0], model: { atoms: [['C',0,0], ['C',0,2.9], ['C',0,5.8], ['H',-0.62,-0.36], ['H',-0.62,0.36], ['H',-0.72,2.9], ['H',-0.62,5.44], ['H',-0.62,6.16]],
        bonds: [[0,1,1], [1,2,1], [0,3,1], [0,4,1], [1,5,1], [2,6,1], [2,7,1]] } },
      { id: 'esterO', open: true, formula: 'O3', at: [0, 0], model: { atoms: [['O',1,0], ['O',1,2.9], ['O',1,5.8]],
        bonds: [] } },
      { id: 'chain', name: 'Fatty acid chain', color: '#8d9aa6', formula: 'C16H31O', at: [0, 0], model: FAT_CHAIN_MODEL },
      { id: 'chain', name: 'Fatty acid chain', color: '#8d9aa6', formula: 'C16H31O', at: [0, 2.9], model: FAT_CHAIN_MODEL },
      { id: 'chain', name: 'Fatty acid chain', color: '#8d9aa6', formula: 'C16H31O', at: [0, 5.8], model: FAT_CHAIN_MODEL }
    ],
    links: [[0,0,1,0,1], [0,1,1,1,1], [0,2,1,2,1], [1,0,2,0,1], [1,1,3,0,1], [1,2,4,0,1]] },
  taurine: { kind: 'artifact', chapter: 6, name: 'Taurine', formula: 'C2H7NO3S', cost: { C: 2, N: 1 }, where: 'boss', bonus: { att: 2, def: 2 }, bonusText: '+2 Attack, +2 Defence',
    does: 'Eyes and the heart need taurine. A cat cannot make enough of it, so it must eat meat: the sabre-toothed cats were hunters too.',
    // (the sulfo group ready; the child places the N and the two carbons with their H)
    blocks: [
      { id: 'chainN', open: true, formula: 'C2H6N', at: [0, 0], model: { atoms: [['N',0,0], ['C',0.87,0.5], ['C',1.73,0], ['H',-0.36,-0.62], ['H',-0.62,0.36], ['H',0.51,1.12], ['H',1.23,1.12], ['H',1.37,-0.62], ['H',2.09,-0.62]],
        bonds: [[0,1,1], [1,2,1], [0,3,1], [0,4,1], [1,5,1], [1,6,1], [2,7,1], [2,8,1]] } },
      { id: 'sulfo', name: 'Sulfo group', color: '#fdd835', ready: true, formula: 'HO3S', at: [0, 0], model: { atoms: [['S',2.6,0.5,0,6], ['O',2.95,1.44], ['O',2.95,-0.44], ['O',3.6,0.5], ['H',4.22,0.86]],
        bonds: [[0,1,2], [0,2,2], [0,3,1], [3,4,1]] } }
    ],
    links: [[0,2,1,0,1]] }
};
