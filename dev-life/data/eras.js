'use strict';

// Dev Life — data/eras.js: the seven chapters and the history events by year (spec/timeline.md). The chapters'
// numbers, ids and dates are the contract (S.chapter, the goals, the cheats Shift+1…7); session 4 · track B adds the
// goals' texts and HISTORY. Texts go through tr() (the `timeline` sections of the language tables). Owner: the
// integrator in session 1 (the chapter list), session 4 · track B after.
//
// A chapter: { n, id, name, from: 'YYYY-MM' (inclusive), to: 'YYYY-MM' (inclusive; null = to the 50th birthday),
//   goals: { career, health, life } (ids in data/goals.js CHAPTER_GOALS) }
// A history event (HISTORY): { id, at: 'YYYY-MM-DD', forecast: bool, card: an EVENT_CARDS id (its picture and text),
//   market: { skill: +0.15 … } (demand changes, a step), prices: { gpu: 1.6 … } (price multipliers by part kind, until
//   `until`), until: 'YYYY-MM', opens: ['ai'] (skills / options that open), remote: 0..1 (the share of remote offers) }
// Inflation (Hard: as history): INFLATION = { 2010: 0.012, … } a rate a year, the last one applies after.

const CHAPTERS = [
  { n: 1, id: 'hello-world',    name: 'Hello, World',    from: '2010-09', to: '2014-06', goals: { career: null, health: null, life: null } },
  { n: 2, id: 'stack-overflow', name: 'Stack Overflow',  from: '2014-07', to: '2016-12', goals: { career: null, health: null, life: null } },
  { n: 3, id: 'merge-request',  name: 'Merge Request',   from: '2017-01', to: '2019-12', goals: { career: null, health: null, life: null } },
  { n: 4, id: 'work-from-home', name: 'Work From Home',  from: '2020-01', to: '2022-12', goals: { career: null, health: null, life: null } },
  { n: 5, id: 'ai-era',         name: 'The AI Era',      from: '2023-01', to: '2027-12', goals: { career: null, health: null, life: null } },
  { n: 6, id: 'long-game',      name: 'The Long Game',   from: '2028-01', to: '2034-12', goals: { career: null, health: null, life: null } },
  { n: 7, id: 'legacy',         name: 'Legacy',          from: '2035-01', to: null,      goals: { career: null, health: null, life: null } }
];

const HISTORY = [];

const INFLATION = {};
