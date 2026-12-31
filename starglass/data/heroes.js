'use strict';

// Starglass — the heroes: classes, the eight for hire, the Regent's captains, the skills (sim/heroes.js, ui/hero.js).
// Abilities: drill (attack of the army), cover (its defence), focus (strength of spells), breath (glow).

const HERO_ABILITIES = {
  drill:  { name: 'Drill',  text: 'Attack of the whole army' },
  cover:  { name: 'Cover',  text: 'Defence of the whole army' },
  focus:  { name: 'Focus',  text: 'Strength of spells' },
  breath: { name: 'Breath', text: 'Glow for spells' }
};

// start = abilities on level 1; grow = how often an ability is among the two offered at a level (weights)
const CLASSES = {
  lens:  { name: 'Lensmaster',    start: { drill: 0, cover: 1, focus: 2, breath: 2 }, grow: { drill: 2, cover: 3, focus: 5, breath: 4 } },
  watch: { name: 'Watch Captain', start: { drill: 2, cover: 2, focus: 1, breath: 1 }, grow: { drill: 5, cover: 4, focus: 2, breath: 2 } }
};

// trait.k is read by the rules: sight, reroll, unitSpeed (battle), unitHit (battle), gold, school (battle), roads, sieges
// (battle), hire. spells = what a hero knows from the first day. army = [tier, count] of the side's own people, so it holds whatever the creatures are called.
const HEROES = {
  ilva:   { name: 'Ilva Tarn',      cls: 'lens',  skills: { lenscraft: 1, scouting: 1 }, spells: ['kindle'], trait: { k: 'glass', sight: 1, reroll: 1 },
            says: 'Sees {sight} tile further and may ask once for other skills at each level.', army: [[1, 18], [2, 6]] },
  bram:   { name: 'Bram Oke',       cls: 'watch', skills: { shieldwork: 1 }, trait: { k: 'unitSpeed', tier: 3, n: 1 },
            says: 'His rams are {n} faster.', army: [[1, 10], [3, 4]] },
  sefa:   { name: 'Sefa Lindqvist', cls: 'watch', skills: { tactics: 1 }, trait: { k: 'unitHit', tier: 2, pct: 15 },
            says: 'Her kites hit {pct} % harder.', army: [[1, 8], [2, 12]] },
  odo:    { name: 'Odo Pell',       cls: 'lens',  skills: { supply: 1 }, trait: { k: 'gold', n: 250 },
            says: 'Brings {n} gold a day.', army: [[1, 14]] },
  yrsa:   { name: 'Yrsa Vane',      cls: 'lens',  skills: { frostcraft: 1 }, trait: { k: 'school', school: 'frost', pct: 20 },
            says: 'Her frost spells are {pct} % stronger.', army: [[1, 12], [2, 4]] },
  tobias: { name: 'Tobias Quill',   cls: 'watch', skills: { roads: 1 }, trait: { k: 'roads', n: 4 },
            says: 'Has {n} more oil a day.', army: [[1, 12], [2, 5]] },
  maren:  { name: 'Maren Holt',     cls: 'watch', skills: { sieges: 1 }, trait: { k: 'sieges', pct: 25 },
            says: 'The turrets of a castle hit her army {pct} % less.', army: [[1, 10], [3, 3]] },
  junia:  { name: 'Junia Reck',     cls: 'watch', skills: { diplomacy: 1 }, trait: { k: 'hire', pct: 20 },
            says: 'Creatures of the dwellings cost {pct} % less.', army: [[1, 16]] }
};

const CAPTAINS = {
  rusk:   { name: 'Captain Rusk',       cls: 'watch', skills: { shieldwork: 1 }, army: [[1, 16], [3, 3]] },
  crane:  { name: 'Captain Hedda Crane', cls: 'watch', skills: { archery: 1 },   army: [[1, 14], [2, 6]] },
  thole:  { name: 'Captain Osk Thole',  cls: 'watch', skills: { roads: 1 },      army: [[1, 18]] },
  vask:   { name: 'Captain Mirel Vask', cls: 'lens',  skills: { echocraft: 1 },  army: [[1, 14], [2, 5]] },
  quarry: { name: 'Captain Nils Quarry', cls: 'watch', skills: { tactics: 1 },   army: [[1, 12], [3, 4]] },
  imber:  { name: 'Captain Ada Imber',  cls: 'lens',  skills: { frostcraft: 1 }, army: [[1, 15], [2, 5]] }
};

// by[step - 1] = the figure of a step: the text shows it as {n} ({glow} = the step itself), the rules and the battle reckon with the same
// number (Heroes.skill, sim/battle.js). tools/checks/battle-rules.js measures that a battle does what the text says.
const SKILLS = {
  roads:      { name: 'Roads',      by: [12, 21, 30],    text: 'Rough ground takes {n} % less oil.' },
  scouting:   { name: 'Scouting',   by: [1, 2, 4],       text: 'Sees {n} tile further and counts guards exactly.|Sees {n} tiles further and counts guards exactly.' },
  supply:     { name: 'Supply',     by: [110, 230, 380], text: 'Brings {n} gold a day.' },
  diplomacy:  { name: 'Diplomacy',  by: [1, 2, 3],       text: 'Guards are readier to talk; {n} more people marches without a quarrel.|Guards are readier to talk; {n} more peoples march without a quarrel.' },
  tactics:    { name: 'Tactics',    by: [1, 2, 3],       text: 'Before a battle: place the army up to {n} rows further.', battle: true },
  archery:    { name: 'Archery',    by: [10, 20, 30],    text: 'Shots hit {n} % harder.', battle: true },
  shieldwork: { name: 'Shieldwork', by: [5, 10, 15],     text: 'The army takes {n} % less damage.', battle: true },
  sieges:     { name: 'Sieges',     by: [15, 30, 45],    text: 'The turrets of a castle hit {n} % less, and siege tools break its walls sooner.', battle: true },
  lenscraft:  { name: 'Lenscraft',  by: [15, 30, 45],    text: 'Light spells are {n} % stronger and cost {glow} glow less.', battle: true, school: 'light' },
  frostcraft: { name: 'Frostcraft', by: [15, 30, 45],    text: 'Frost spells are {n} % stronger and cost {glow} glow less.', battle: true, school: 'frost' },
  gearcraft:  { name: 'Gearcraft',  by: [15, 30, 45],    text: 'Gear spells are {n} % stronger and cost {glow} glow less.', battle: true, school: 'gears' },
  echocraft:  { name: 'Echocraft',  by: [15, 30, 45],    text: 'Echo spells are {n} % stronger and cost {glow} glow less.', battle: true, school: 'echo' }
};
const SKILL_STEPS = ['First step', 'Second step', 'Third step'];
