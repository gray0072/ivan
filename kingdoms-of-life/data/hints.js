'use strict';

// Kingdoms of Life — the mentor's stage hints (spec/learning.md › Tutorial in chapter 1, docs/game-ui.md rule 14), the
// same for all four mentors. A hint is at most two short sentences for a 10-year-old. `pop`: a queued pop-up of its own
// (one window at a time) with an optional button that leads to the place of the act (`btn`, done by ui/mentor.js);
// `inline`: a line with the mentor's portrait at the top of the window it belongs to (the battle's confirm card, the
// week's pop-up…), so it never opens a second window. {params} are filled from the data by ui/mentor.js — never a
// typed number. A hint shows in every new game and counts as seen (G.hints) only after HINT_READ_MS on screen; all
// can be switched off in the menu. `TUTORIAL` is the next-step line (session 9a: up to the first settlement, then the count of
// biomes): the first step not done and not skipped is pointed at (an arrow on the map or a glowing button) and its line leads to the place.
// Used by ui/mentor.js; the texts are checked for Russian by tools/data-check.js.

const HINTS = {
  welcome: { kind: 'pop', btn: 'Assemble glucose',
    text: 'Life is chemistry: atoms make molecules, and molecules make creatures. Let us start with glucose, the sugar of life!' },
  firstBlueprint: { kind: 'inline',
    text: 'A blueprint shows how atoms join into a molecule. Put each ball in its place, like a model kit.' },
  capital: { kind: 'pop', btn: 'Threat map',
    text: 'Your capital is in the {biome}. In {n} days the {cat} comes and it vanishes: settle places that stay!' },
  firstBattle: { kind: 'inline',
    text: 'A battle! The forecast shows your chances. Win, and what the neutral guards is yours.' },
  firstShortage: { kind: 'pop', btn: 'Show the way',
    text: 'The {b} ran short of {atoms} last night. Capture more sources, or trade at the Metabolism Exchange.' },
  firstHunter: { kind: 'inline',
    text: 'Hunters roam the sea now. The red arrow shows where each one swims tonight: step aside, or beat it.' },
  firstMutation: { kind: 'inline',
    text: 'A mutation is a random change in a gene. Nobody chooses it: the environment decides who survives.' },
  firstEvolve: { kind: 'inline',
    text: 'Only new creatures change, never the old ones. Pick the variant that lets them live where you need them.' },
  firstSettle: { kind: 'inline',
    text: 'Only settlements keep life through the {cat}. Leave creatures that can live here after it, too.' },
  midCheck: { kind: 'pop', btn: 'Will survive',
    text: 'Half the time before the {cat} is gone, and life would stay in only {will} of {k} biomes. Start more settlements!' },
  catWarn7: { kind: 'pop', btn: 'Will survive',
    text: 'The {cat} comes in {n} days! Only creatures that can live in the new conditions survive: life stays in {will} of {k} biomes.' },
  catWarn1: { kind: 'pop', btn: 'Will survive',
    text: 'Tomorrow the {cat} comes. Life goes on only in the settlements that can live through it.' },
  // session 8b (tools/mistakes-check.js): the mistakes that cost a chapter, said when they are seen
  assembleBp: { kind: 'pop', btn: 'Assemble',
    text: 'You have the {mol} blueprint and its atoms. Assemble it: it opens the {b}.' },
  centre: { kind: 'pop', btn: 'Colony Centre',
    text: 'Raise the Colony Centre: it gives more carbon every day, and every building is made of carbon.' },
  sugarFloor: { kind: 'pop', btn: 'Algae Garden',
    text: 'Only {n} Sugar left, and no Algae Garden yet! Build it first: it makes new Sugar every night.' },
  // session 10d: the first piece of the fossil map
  firstFossil: { kind: 'pop', btn: 'Fossil map',
    text: 'Each fossil you study uncovers a piece of the fossil map. Study {n}, and it shows where a whole fossil bed lies hidden!' },
  resultLoss: { kind: 'inline',
    text: 'Do not give up! See what was missing below, and try again from the start of a week.' }
};

// the tutorial's steps in order: the first one not done is the next step (ui/mentor.js knows how each is done and
// where it points)
const TUTORIAL = [
  { id: 'glucose', text: 'Assemble glucose' },
  { id: 'garden', text: 'Build the Algae Garden' },
  { id: 'lime', text: 'Capture the Limestone Rock' },
  { id: 'glycine', text: 'Pick up the glycine blueprint' },
  { id: 'asmGlycine', text: 'Assemble glycine' },
  { id: 'protein', text: 'Build the Protein Factory' },
  // session 9a: on to the first settlement
  { id: 'nitrogen', text: 'Capture the Upwelling: nitrogen for DNA' },
  { id: 'dnaBp', text: 'Win the DNA link blueprint' },
  { id: 'asmDna', text: 'Assemble the DNA link' },
  { id: 'genes', text: 'Build the Gene Vault' },
  { id: 'evolve', text: 'Open {unit} in the Evolution' },
  { id: 'hire', text: 'Hire {n} settlers: {unit}' },
  { id: 'settle', text: 'Swim to the {biome} and start a settlement' },
  { id: 'more', text: 'Now settle {k} biomes that stay: {will} of {k}' }
];

// session 11b: the start of chapter 2's goal line (spec/chapter2.md decision 14 and › 12.3; the rest comes in session
// 11f): two realms need two armies, so the line asks early for the second Leader
const TUTORIAL_CH2 = [
  { id: 'incubator', text: 'Build the Leader Incubator: one Leader for the sea, one for the land' },
  { id: 'leader2', text: 'Hatch the second Leader: one for the sea, one for the land' }
];
