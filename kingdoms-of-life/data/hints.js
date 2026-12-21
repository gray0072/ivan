'use strict';

// Kingdoms of Life — the mentor's stage hints (spec/learning.md › Tutorial in chapter 1, docs/game-ui.md rule 14), the
// same for all four mentors. A hint is at most two short sentences for a 10-year-old. `pop`: a queued pop-up of its own
// (one window at a time) with an optional button that leads to the place of the act (`btn`, done by ui/mentor.js);
// `inline`: a line with the mentor's portrait at the top of the window it belongs to (the battle's confirm card, the
// week's pop-up…), so it never opens a second window. {params} are filled from the data by ui/mentor.js — never a
// typed number. A hint shows in every new game and counts as seen (G.hints) only after HINT_READ_MS on screen; all
// can be switched off in the menu. `TUTORIAL` is the next-step line of days 1–TUTORIAL_DAYS: the first step not done
// yet is pointed at (an arrow on the map or a glowing button) and its line leads to the place.
// Used by ui/mentor.js; the texts are checked for Russian by tools/data-check.js.

const HINTS = {
  welcome: { kind: 'pop', btn: 'Assemble glucose',
    text: 'Life is chemistry: atoms make molecules, and molecules make creatures. Let us start with glucose, the sugar of life!' },
  firstBlueprint: { kind: 'inline',
    text: 'A blueprint shows how atoms join into a molecule. Put each ball in its place, like a model kit.' },
  capital: { kind: 'pop', btn: 'Threat map',
    text: 'Your capital stands in the {biome}. In {n} days the {cat} comes and the {biome} vanishes: spread out to places that stay!' },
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
    text: 'Half the time before the {cat} is gone, and life would stay in only {will} of {k} biomes. Found more settlements!' },
  catWarn7: { kind: 'pop', btn: 'Will survive',
    text: 'The {cat} comes in {n} days! Only creatures that can live in the new conditions survive: now {will} of {k} biomes.' },
  catWarn1: { kind: 'pop', btn: 'Will survive',
    text: 'Tomorrow the {cat} comes. Life goes on only in the settlements that can live through it.' },
  resultLoss: { kind: 'inline',
    text: 'Do not give up! See what was missing below, and try again from the start of a week.' }
};

// the tutorial's steps in order: the first one not done is the next step (ui/mentor.js knows how each is done and
// where it points)
const TUTORIAL = [
  { id: 'glucose', text: 'Assemble glucose' },
  { id: 'garden', text: 'Build the Algae Garden' },
  { id: 'lime', text: 'Take the Limestone Rock' },
  { id: 'glycine', text: 'Pick up the glycine blueprint' },
  { id: 'asmGlycine', text: 'Assemble glycine' },
  { id: 'protein', text: 'Build the Protein Factory' }
];
