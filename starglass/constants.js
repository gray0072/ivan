'use strict';

// Starglass — every tuning number of the game (AGENTS.md › Game constants). Units are in the comments. Tables of content
// (creatures, buildings, spells) live in data/. Used by sim/, render/ and ui/.

const SAVE_VERSION = 1;
const DEFAULT_DIFFICULTY = 'medium';
const DIFFICULTY = {               // spec/../SPEC.md › Difficulty
  easy:   { name: 'Easy',   stock: 1.5, guards: 0.7,  regent: 0.6, firstAttackDay: 21, undo: Infinity },
  medium: { name: 'Medium', stock: 1,   guards: 1,    regent: 1,   firstAttackDay: 14, undo: 1 },
  hard:   { name: 'Hard',   stock: 0.7, guards: 1.25, regent: 1.3, firstAttackDay: 8,  undo: 0 }
};
const SETTINGS_DEFAULTS = { hints: true, battleSpeed: 1, music: true };
const RESOURCES = ['gold', 'timber', 'stone', 'glass', 'copper', 'stardust', 'frostsalt'];
const ARMY_SLOTS = 6;              // stacks of a hero or a garrison
const WEEK = 7;                    // days

// ── the map view ──
const TILE = 32;                   // CSS px of a logic tile at zoom 1 (never drawn as a square: spec/look.md)
const ZOOM_MIN = 0.6, ZOOM_MAX = 1.6;

// ── the page ──
const CURSOR_HIDE_MS = 2000;       // a still mouse hides in fullscreen after this
