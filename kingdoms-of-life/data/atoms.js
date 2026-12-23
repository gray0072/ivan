'use strict';

// Kingdoms of Life — the atoms (spec/life.md › Floor 1). The ball colours are the standard ones of school model kits;
// valence is the number of bonds shown in the Advanced assembly mode; `stored` atoms are counted in the stock (H and O
// come free from the sea in chapter 1; S is not stored until chapter 3). Names and facts are English, shown through
// tr(). Used by sim/molecules.js (later), the HUD, the cards, the assembly screen and tools/data-check.js.

const ATOMS = {
  C: { name: 'Carbon', color: '#2b2b2b', text: '#ffffff', valence: 4, stored: true,
    fact: 'All molecules of life are built on a carbon skeleton.' },
  H: { name: 'Hydrogen', color: '#f4f4f4', text: '#222222', valence: 1, stored: false,
    fact: 'Water is H₂O: one oxygen atom and two hydrogen atoms.' },
  O: { name: 'Oxygen', color: '#e53935', text: '#ffffff', valence: 2, stored: false,
    fact: 'Water is H₂O: one oxygen atom and two hydrogen atoms.' },
  N: { name: 'Nitrogen', color: '#3d6fe0', text: '#ffffff', valence: 3, stored: true,
    fact: 'The air is 78 % nitrogen, but plants and animals cannot take it directly: bacteria and lightning do it.' },
  P: { name: 'Phosphorus', color: '#ff9800', text: '#222222', valence: 5, stored: true,
    fact: 'The sea has little phosphorus, so there is more life where currents bring it.' },
  S: { name: 'Sulfur', color: '#fdd835', text: '#222222', valence: 2, stored: false,
    fact: 'Black smokers breathe out hydrogen sulfide, H₂S.' },
  // session 11c, chapter 2: single metal atoms placed by hand in the centre of a ready molecule (chlorophyll, haem) or
  // holding phosphates together (bone mineral); never stored
  Mg: { name: 'Magnesium', color: '#43a047', text: '#ffffff', valence: 2, stored: false,
    fact: 'A magnesium atom sits in the centre of every chlorophyll: it is why plants can catch light.' },
  Fe: { name: 'Iron', color: '#b5532f', text: '#ffffff', valence: 2, stored: false,
    fact: 'An iron atom sits in the centre of haem: it holds the oxygen in your blood.' },
  Ca: { name: 'Calcium', color: '#ece6d2', text: '#222222', valence: 2, stored: false,
    fact: 'Calcium makes bones, teeth and shells hard.' },
  // session 13c, chapter 4: the ions of the salt crystal (sim/blueprints.js `ion` places): no bonds, a charge
  Na: { name: 'Sodium', color: '#8e6fd8', text: '#ffffff', valence: 0, ion: 1, stored: false,
    fact: 'In salt, sodium is an ion with a + charge, Na⁺. Nerves and muscles need it.' },
  Cl: { name: 'Chlorine', color: '#5fc46a', text: '#10240f', valence: 0, ion: -1, stored: false,
    fact: 'In salt, chlorine is an ion with a − charge, Cl⁻. Plus and minus pull at each other: that holds the crystal together.' }
};
// the atoms of the stock, in the HUD's order
const STOCK_ATOMS = ['C', 'N', 'P'];
// the molecules of life in the stock (spec/life.md › Floor 2), in the HUD's order
const STOCK_MOLECULES = {
  sugar: { name: 'Sugar', role: 'energy', color: '#f2c14e' },
  protein: { name: 'Protein', role: 'body', color: '#e57373' },
  dna: { name: 'DNA', role: 'genes', color: '#9575cd' }
};
