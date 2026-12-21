'use strict';

// Kingdoms of Life — the molecules: blueprints found on the map and assembled by hand (spec/molecules.md). A building
// molecule (`kind: 'building'`) opens a colony building (`opens`, a key of data/buildings.js); an artifact molecule
// (`kind: 'artifact'`) gives the Leader who carries it a `bonus` that matches what it does in living things.
// `formula` is written with plain digits ('C6H12O6'; the screen shows subscripts). A small molecule has a ball
// `model`: atoms [element, x, y] in bond lengths (y down) and bonds [i, j, order]; a large one is built from `blocks`
// (sugar, phosphate, base), each a small model placed whole at `at`. The atoms of a model (or of all its blocks) are
// exactly its formula — tools/data-check.js checks it. `cost` is the formula's stored atoms (C, N, P: H and O come
// free from the sea in chapter 1; h2s is free, the smoker gives the sulfur). `where` says where its blueprint is found.
// Names, `does` and `bonusText` are English, shown through tr(). Models were laid out by a script from heavy-atom
// skeletons (hydrogens placed away from the other bonds). Used by sim/molecules.js, the Blueprint Book, the assembly
// screen (session 3), the object cards and the tools.

const MOLECULES = {
  // ───────────── building molecules ─────────────
  glucose: { kind: 'building', name: 'Glucose', formula: 'C6H12O6', cost: { C: 6 }, opens: 'garden', where: 'mentor',
    does: 'The sugar of life: algae make it from light, and every cell burns it for energy.',
    model: { atoms: [['O',0.87,-0.5], ['C',0.87,0.5], ['C',0,1], ['C',-0.87,0.5], ['C',-0.87,-0.5], ['C',0,-1], ['O',1.73,1], ['O',0,2], ['O',-1.73,1], ['O',-1.73,-1], ['C',0,-2], ['O',0.87,-2.5], ['H',1.49,0.14], ['H',0,0.28], ['H',-1.49,0.14], ['H',-1.49,-0.14], ['H',0,-0.28], ['H',2.35,1.36], ['H',0,2.72], ['H',-2.35,1.36], ['H',-2.35,-1.36], ['H',-0.62,-2.36], ['H',-0.62,-1.64], ['H',1.49,-2.86]],
      bonds: [[0,1,1], [1,2,1], [2,3,1], [3,4,1], [4,5,1], [5,0,1], [1,6,1], [2,7,1], [3,8,1], [4,9,1], [5,10,1], [10,11,1], [1,12,1], [2,13,1], [3,14,1], [4,15,1], [5,16,1], [6,17,1], [7,18,1], [8,19,1], [9,20,1], [10,21,1], [10,22,1], [11,23,1]] } },
  glycine: { kind: 'building', name: 'Glycine', formula: 'C2H5NO2', cost: { C: 2, N: 1 }, opens: 'protein', where: 'map',
    does: 'The simplest amino acid. Proteins are long chains of amino acids.',
    model: { atoms: [['N',0,0], ['C',0.87,0.5], ['C',1.73,0], ['O',1.73,-1], ['O',2.6,0.5], ['H',-0.62,-0.36], ['H',-0.36,0.62], ['H',0.87,1.22], ['H',1.49,0.86], ['H',3.22,0.86]],
      bonds: [[0,1,1], [1,2,1], [2,3,2], [2,4,1], [0,5,1], [0,6,1], [1,7,1], [1,8,1], [4,9,1]] } },
  nucleotide: { kind: 'building', name: 'DNA link', formula: 'C10H14N5O6P', cost: { C: 10, N: 5, P: 1 }, opens: 'genes', where: 'map',
    does: 'A link of the DNA chain: a sugar, a phosphate and a base. DNA is the recipe of the body.',
    blocks: [
      { id: 'phosphate', name: 'Phosphate', formula: 'H2O4P', at: [-3.6, 0], model: { atoms: [['P',0,0], ['O',1,0], ['O',0,1], ['O',-1,0], ['O',0,-1], ['H',-1.72,0], ['H',0,-1.72]],
      bonds: [[0,1,1], [0,2,2], [0,3,1], [0,4,1], [3,5,1], [4,6,1]] } },
      { id: 'sugar', name: 'Sugar', formula: 'C5H8O2', at: [-0.6, 0], model: { atoms: [['O',0,0.85], ['C',0.81,0.26], ['C',0.5,-0.69], ['C',-0.5,-0.69], ['O',-0.95,-1.58], ['C',-0.81,0.26], ['C',-1.75,0.6], ['H',1.32,-0.25], ['H',0.91,-1.28], ['H',1.21,-0.56], ['H',-1.22,-0.63], ['H',-1.25,-2.23], ['H',-1.32,-0.25], ['H',-1.88,1.31], ['H',-2.43,0.85]],
      bonds: [[0,1,1], [1,2,1], [2,3,1], [3,4,1], [3,5,1], [5,0,1], [5,6,1], [1,7,1], [2,8,1], [2,9,1], [3,10,1], [4,11,1], [5,12,1], [6,13,1], [6,14,1]] } },
      { id: 'base', name: 'Base', formula: 'C5H4N5', at: [2.4, -0.4], model: { atoms: [['C',0,1], ['N',0,2], ['N',-0.87,0.5], ['C',-0.87,-0.5], ['N',0,-1], ['C',0.87,-0.5], ['C',0.87,0.5], ['N',1.82,0.81], ['C',2.4,0], ['N',1.82,-0.81], ['H',0,2.72], ['H',0.72,2], ['H',-1.49,-0.86], ['H',3.12,0]],
      bonds: [[0,1,1], [0,2,2], [2,3,1], [3,4,2], [4,5,1], [5,6,2], [6,0,1], [6,7,1], [7,8,2], [8,9,1], [9,5,1], [1,10,1], [1,11,1], [3,12,1], [8,13,1]] } }
    ] },
  h2s: { kind: 'building', name: 'Hydrogen sulfide', formula: 'H2S', cost: {}, opens: 'ventBacteria', where: 'map',
    does: 'The gas of the black smokers. Bacteria get energy from it and make sugar without light.',
    model: { atoms: [['S',0,0], ['H',-0.64,0.33], ['H',0.65,-0.3]],
      bonds: [[0,1,1], [0,2,1]] } },

  // ───────────── artifact molecules: a bonus to the Leader who carries one ─────────────
  chitin: { kind: 'artifact', name: 'Chitin', formula: 'C8H13NO5', cost: { C: 8, N: 1 }, where: 'map', bonus: { def: 2 }, bonusText: '+2 Defence',
    does: 'Long chains of such links make the shells of arthropods.',
    model: { atoms: [['O',0.87,-0.5], ['C',0.87,0.5], ['C',0,1], ['C',-0.87,0.5], ['C',-0.87,-0.5], ['C',0,-1], ['N',0,2], ['C',0.87,2.5], ['O',1.73,2], ['C',0.87,3.5], ['O',-1.73,1], ['O',-1.73,-1], ['C',0,-2], ['O',0.87,-2.5], ['H',1.49,0.86], ['H',0,0.28], ['H',-1.49,0.14], ['H',-1.49,-0.14], ['H',0,-0.28], ['H',-0.62,2.36], ['H',0.87,4.22], ['H',1.59,3.5], ['H',0.15,3.5], ['H',-2.35,1.36], ['H',-0.62,-2.36], ['H',-0.62,-1.64], ['H',1.49,-2.86]],
      bonds: [[0,1,1], [1,2,1], [2,3,1], [3,4,1], [4,5,1], [5,0,1], [2,6,1], [6,7,1], [7,8,2], [7,9,1], [3,10,1], [4,11,1], [5,12,1], [12,13,1], [1,14,1], [2,15,1], [3,16,1], [4,17,1], [5,18,1], [6,19,1], [9,20,1], [9,21,1], [9,22,1], [10,23,1], [12,24,1], [12,25,1], [13,26,1]] } },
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
    model: { atoms: [['C',0.87,0.5], ['C',0,1], ['C',-0.87,0.5], ['C',-0.87,-0.5], ['C',0,-1], ['C',0.87,-0.5], ['C',0.5,1.87], ['C',-0.5,1.87], ['C',1.73,-1], ['C',1.73,1], ['C',2.6,0.5], ['C',3.46,1], ['C',3.46,2], ['C',4.33,0.5], ['C',5.2,1], ['C',6.06,0.5], ['C',6.93,1], ['C',6.93,2], ['C',7.79,0.5], ['C',8.66,1], ['O',9.53,0.5], ['H',-1.49,0.86], ['H',-0.87,1.22], ['H',-1.49,-0.86], ['H',-1.49,-0.14], ['H',0,-1.72], ['H',0,-0.28], ['H',0.86,2.49], ['H',-0.12,2.23], ['H',1.12,1.51], ['H',-0.86,2.49], ['H',0.12,2.23], ['H',-1.12,1.51], ['H',2.35,-1.36], ['H',1.37,-1.62], ['H',2.09,-0.38], ['H',1.73,1.72], ['H',2.6,-0.22], ['H',3.46,2.72], ['H',4.18,2], ['H',2.74,2], ['H',4.33,-0.22], ['H',5.2,1.72], ['H',6.06,-0.22], ['H',6.93,2.72], ['H',7.65,2], ['H',6.21,2], ['H',7.79,-0.22], ['H',8.66,1.72], ['H',8.66,0.28], ['H',10.15,0.14]],
      bonds: [[0,1,1], [1,2,1], [2,3,1], [3,4,1], [4,5,1], [5,0,2], [1,6,1], [1,7,1], [5,8,1], [0,9,1], [9,10,2], [10,11,1], [11,12,1], [11,13,2], [13,14,1], [14,15,2], [15,16,1], [16,17,1], [16,18,2], [18,19,1], [19,20,1], [2,21,1], [2,22,1], [3,23,1], [3,24,1], [4,25,1], [4,26,1], [6,27,1], [6,28,1], [6,29,1], [7,30,1], [7,31,1], [7,32,1], [8,33,1], [8,34,1], [8,35,1], [9,36,1], [10,37,1], [12,38,1], [12,39,1], [12,40,1], [13,41,1], [14,42,1], [15,43,1], [17,44,1], [17,45,1], [17,46,1], [18,47,1], [19,48,1], [19,49,1], [20,50,1]] } },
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
      { id: 'phosphate', name: 'Phosphate', formula: 'H2O4P', at: [-6.6, 0], model: { atoms: [['P',0,0], ['O',1,0], ['O',0,1], ['O',-1,0], ['O',0,-1], ['H',-1.72,0], ['H',0,-1.72]],
      bonds: [[0,1,1], [0,2,2], [0,3,1], [0,4,1], [3,5,1], [4,6,1]] } },
      { id: 'phosphate', name: 'Phosphate', formula: 'HO3P', at: [-4.8, 0], model: { atoms: [['P',0,0], ['O',1,0], ['O',0,1], ['O',0,-1], ['H',0,-1.72]],
      bonds: [[0,1,1], [0,2,2], [0,3,1], [3,4,1]] } },
      { id: 'phosphate', name: 'Phosphate', formula: 'HO3P', at: [-3, 0], model: { atoms: [['P',0,0], ['O',1,0], ['O',0,1], ['O',0,-1], ['H',0,-1.72]],
      bonds: [[0,1,1], [0,2,2], [0,3,1], [3,4,1]] } },
      { id: 'sugar', name: 'Sugar', formula: 'C5H8O3', at: [0, 0], model: { atoms: [['O',0,0.85], ['C',0.81,0.26], ['C',0.5,-0.69], ['C',-0.5,-0.69], ['O',-0.95,-1.58], ['C',-0.81,0.26], ['C',-1.75,0.6], ['O',0.95,-1.58], ['H',1.32,-0.25], ['H',1.22,-0.63], ['H',-1.22,-0.63], ['H',-1.25,-2.23], ['H',-1.32,-0.25], ['H',-1.88,1.31], ['H',-2.43,0.85], ['H',1.25,-2.23]],
      bonds: [[0,1,1], [1,2,1], [2,3,1], [3,4,1], [3,5,1], [5,0,1], [5,6,1], [2,7,1], [1,8,1], [2,9,1], [3,10,1], [4,11,1], [5,12,1], [6,13,1], [6,14,1], [7,15,1]] } },
      { id: 'base', name: 'Base', formula: 'C5H4N5', at: [3, -0.4], model: { atoms: [['C',0,1], ['N',0,2], ['N',-0.87,0.5], ['C',-0.87,-0.5], ['N',0,-1], ['C',0.87,-0.5], ['C',0.87,0.5], ['N',1.82,0.81], ['C',2.4,0], ['N',1.82,-0.81], ['H',0,2.72], ['H',0.72,2], ['H',-1.49,-0.86], ['H',3.12,0]],
      bonds: [[0,1,1], [0,2,2], [2,3,1], [3,4,2], [4,5,1], [5,6,2], [6,0,1], [6,7,1], [7,8,2], [8,9,1], [9,5,1], [1,10,1], [1,11,1], [3,12,1], [8,13,1]] } }
    ] }
};
