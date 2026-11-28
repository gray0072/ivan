'use strict';

// Dev Life — data/goals.js: the Life Dreams, the chapter goals, the wheel of life's sectors and the achievements
// (SPEC.md › Goals). The wheel's sector ids are the contract (S.goals.wheel). Texts go through tr() (the `goals`
// sections of the language tables). Owner: the integrator in session 1 (the wheel), session 4 · track B after.
//
// WHEEL = [{ id, name, icon }] — eight sectors 0..10 (S.goals.wheel[id])
// DREAMS = [{ id, name, icon, kind: 'career' | 'health' | 'life', progress: a metric id sim/goals.js computes, target }]
//   ids: lead35, home, family, marathon, dream-pc, cushion, talk, app, abroad, teach, freedom, no-burnout
// CHAPTER_GOALS = [{ id, chapter: 1..7, kind: 'career' | 'health' | 'life', name, test: [conditions] | a metric id,
//   alt: an id used instead when `altIf` holds, altIf: [conditions], helps: a text shown when missed }]
// ACHIEVEMENTS = [{ id, name, text, icon }]

const WHEEL = [
  { id: 'career',  name: 'Career',        icon: '💼' },
  { id: 'money',   name: 'Money',         icon: '💰' },
  { id: 'health',  name: 'Health',        icon: '❤️' },
  { id: 'mind',    name: 'Mind',          icon: '🧘' },
  { id: 'love',    name: 'Love & Family', icon: '💞' },
  { id: 'friends', name: 'Friends',       icon: '🤝' },
  { id: 'growth',  name: 'Growth',        icon: '📚' },
  { id: 'home',    name: 'Home',          icon: '🏠' }
];
const WHEEL_IDS = WHEEL.map((w) => w.id);

const DREAMS = [];
const CHAPTER_GOALS = [];
const ACHIEVEMENTS = [];
