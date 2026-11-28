'use strict';

// Dev Life — data/questions.js: the interview questions (spec/career.md › Interviews): short, friendly multiple-choice
// questions by skill, level and year. Texts go through tr() (the `career` sections of the language tables).
// Owner: session 3 · track A.
//
// { id, skill, levels: [min, max] (the job's needed level the question suits), from: 'YYYY', to: 'YYYY' | null,
//   q: the question, a: ['answer', …] (2–4), right: index, why: one sentence shown after the answer }

const QUESTIONS = [];
