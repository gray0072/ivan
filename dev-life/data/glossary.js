'use strict';

// Dev Life — data/glossary.js: the 📖 Dictionary's terms (spec/words.md): every real word of the trade the texts mark
// with [[id]] or [[words|id]], with its name, short text, long text and example in EN, RU and SV inside the entry (not
// in the language tables). Checked by tools/terms-check.js. Owner: session 2 · track B (the University, Money and
// Health groups), session 4 · track B (the others) — one section per owner below.
//
// GLOSSARY[id] = { group: 'uni' | 'work' | 'money' | 'code' | 'pc' | 'health' | 'life', from: 'YYYY-MM' (not in the
//   Dictionary before), codex: a data/codex.js id | null (More › opens it), related: [ids],
//   en: { name, short (≤ 15 words), long (≤ 60 words), example },
//   ru: { name, real: 'junior' | null (the English word in brackets), short, long, example }, sv: { … } }
// ids: lower-case, words joined by '-' ('exam-session', 'net-salary', 'two-factor')

const GLOSSARY = {

  // ── University, Money, Health · owner: session 2 · track B ──



  // ── Work, Programming, Computer, Life · owner: session 4 · track B ──



};
