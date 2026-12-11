#!/usr/bin/env node
'use strict';

// Sky Hub — the check of the airlines' liveries (data/airlines.js `livery`, art/emblems.js): on the map at zoom 1–2 only the
// fin's colour, its emblem, the cheatline and the engines tell one airline from another, so two airlines of different names must
// not have the same look. A company's own arms (the same `name`: SAS, Finnair, Iberia, Icelandair — a long-haul or domestic arm)
// may share one livery on purpose; the screens tell them apart by a tag (Airlines.label). Fails (exit 1) on
//   - a livery that is missing a colour or has an emblem that EmblemArt cannot draw,
//   - an emblem that does not show on its fin (its main colour against the tail: contrast < MIN_EMBLEM_CONTRAST; a white fin with a
//     white emblem),
//   - two airlines of different names that are near-identical: tail within NEAR_TAIL, top within NEAR_TOP and cheatline within
//     NEAR_LINE (RGB distance) — the playtest's measure — or whose tail is within SAME_TAIL and whose emblem is the same drawing,
//   - more than MAX_WHITE_TAILS airlines (names) with a white fin.
// and prints how many pairs are still close on the tail alone (information: the cheatline, the engines, the emblem tell those).
//
//   node sky-hub/tools/livery-check.js        (add `-v` to list the close pairs)

const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const NEAR_TAIL = 45, NEAR_TOP = 40, NEAR_LINE = 60;   // the playtest's measure of "almost identical" (RGB distance)
const SAME_TAIL = 30;                                  // a tail this close with the same emblem drawing: the same look
const MIN_EMBLEM_CONTRAST = 1.6;
const MAX_WHITE_TAILS = 8;

const ctx = { Math };
vm.createContext(ctx);
for (const f of ['constants.js', 'data/aircraft.js', 'data/airlines.js', 'art/emblems.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
const A = vm.runInContext('AIRLINES', ctx), Emblem = vm.runInContext('EmblemArt', ctx);

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const dist = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
const lum = (hex) => {
  const c = rgb(hex).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const HEX = /^#[0-9a-f]{6}$/i;
const problems = [];
const bad = (id, msg) => problems.push(id + ': ' + msg);

// a recording canvas context: an emblem drawn by EmblemArt calls it at least once, an unknown kind never does
function draws(emblem) {
  let calls = 0;
  const target = { measureText: () => ({ width: 10 }), createLinearGradient: () => ({ addColorStop() {} }) };
  const c = new Proxy(target, { get: (t, k) => (k in t ? t[k] : (...a) => { calls++; }), set: () => true });
  try { Emblem.drawOnFin(c, emblem, 20, 40); } catch (e) { return false; }
  return calls > 0;
}
// the emblem's main colour (the one that has to show against the fin), or null for the kinds that fill the fin themselves
function mainColour(e) {
  switch (e[0]) {
    case 'text': case 'ring': case 'bird': case 'harp': case 'oryx': case 'swoosh': case 'sun': case 'star': case 'wave': case 'chevron': case 'peak': return e[e[0] === 'text' ? 2 : 1];
    case 'circle': return e[1];
    default: return null;
  }
}
const emblemKey = (e) => JSON.stringify(e);

const ids = Object.keys(A);
for (const id of ids) {
  const a = A[id], L = a.livery;
  if (!L) { bad(id, 'no livery'); continue; }
  for (const k of ['top', 'belly', 'line', 'tail']) if (!HEX.test(L[k] || '')) bad(id, 'livery.' + k);
  for (const k of ['line2', 'engine', 'nose']) if (L[k] !== undefined && !HEX.test(L[k])) bad(id, 'livery.' + k);
  if (!Array.isArray(L.emblem) || !draws(L.emblem)) { bad(id, 'an emblem EmblemArt cannot draw: ' + JSON.stringify(L.emblem)); continue; }
  const m = mainColour(L.emblem);
  if (m && HEX.test(L.tail) && contrast(m, L.tail) < MIN_EMBLEM_CONTRAST) bad(id, 'its emblem (' + m + ') does not show on the fin ' + L.tail + ' (contrast ' + contrast(m, L.tail).toFixed(2) + ')');
}

let closeTails = 0;
const closeList = [];
for (let i = 0; i < ids.length; i++) {
  for (let j = i + 1; j < ids.length; j++) {
    const a = A[ids[i]], b = A[ids[j]];
    if (!a.livery || !b.livery || a.name === b.name) continue;
    const la = a.livery, lb = b.livery;
    const t = dist(la.tail, lb.tail), tp = dist(la.top, lb.top), ln = dist(la.line, lb.line);
    if (t < NEAR_TAIL && tp < NEAR_TOP && ln < NEAR_LINE) bad(ids[i] + ' / ' + ids[j], 'near-identical liveries (tail ' + Math.round(t) + ', top ' + Math.round(tp) + ', line ' + Math.round(ln) + ')');
    else if (t < SAME_TAIL && emblemKey(la.emblem) === emblemKey(lb.emblem)) bad(ids[i] + ' / ' + ids[j], 'the same fin: tail ' + Math.round(t) + ' apart and the same emblem');
    if (t < SAME_TAIL) { closeTails++; closeList.push(ids[i] + ' / ' + ids[j] + ' (tail ' + Math.round(t) + ', line ' + Math.round(ln) + ')'); }
  }
}
const whites = new Set(ids.filter((id) => A[id].livery && lum(A[id].livery.tail) > 0.8).map((id) => A[id].name));
if (whites.size > MAX_WHITE_TAILS) bad('white fins', whites.size + ' airlines have a white fin (at most ' + MAX_WHITE_TAILS + ')');

const names = new Set(ids.map((id) => A[id].name));
console.log(ids.length + ' airlines, ' + names.size + ' names; white fins: ' + whites.size + '; pairs with the tail within ' + SAME_TAIL + ' (told apart by the line, the engines or the emblem): ' + closeTails);
if (process.argv.includes('-v') && closeList.length) console.log('  ' + closeList.join('\n  '));
if (problems.length) { console.log('\nPROBLEMS:\n  ' + problems.join('\n  ')); process.exit(1); }
console.log('liveries ok');
