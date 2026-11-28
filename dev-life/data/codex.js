'use strict';

// Dev Life — data/codex.js: the Hardware Codex's cards (spec/computer.md › The Hardware Codex): a card per part kind
// and the topic cards (backups, phishing, ARM vs x86 …). Long texts, so each card carries its three languages inside
// (like data/glossary.js) instead of the language tables. Opened cards are kept across lives (devLife.codex).
// Owner: session 4 · track B.
//
// CODEX[id] = { kind: 'part' | 'topic', part: a part kind | null, from: 'YYYY-MM' (not shown before), art: a drawing
//   id (art/pc-parts.js), terms: [glossary ids it explains],
//   en: { title, what (1 sentence), analogy, numbers: ['GHz — how fast …', …], history, tip }, ru: { … }, sv: { … } }
// ids the data already points at: cpu, board, ram, hdd, ssd, nvme, gpu, psu, case, cooler, monitor, backups

const CODEX = {};
