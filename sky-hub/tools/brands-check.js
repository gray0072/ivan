#!/usr/bin/env node
'use strict';

// Sky Hub — the check of data/brands.js and of how the brands are chosen (sim/terminal.js).
//
// Part 1, the data: every brand has its fields in the allowed values (kind, size, fit, countries, a sign of two colours that contrast, a glyph of one or two letters, a unique name),
// and every country has enough brands of each kind and of each place size for a terminal to fill its shop places (sim/terminal.js placeSize: a kiosk place takes only kiosk-size brands, a
// shop place unit- or kiosk-size ones, the big place any). A name longer than BRAND_SHORT_MAX letters has a `short` for the sign, and no two brands of one country have alike signs
// (backgrounds and text colours both close; the generic local businesses are alike on purpose). The traits (BRAND_TIERS, BRAND_HOME, BRAND_POP) name real brands and countries.
//
// Part 2, the places (round 6 · group 6, the owner's "a large international terminal has not enough brands"): for every country and every terminal kind and size (the large international has
// 30 shop places) the places can all be given a different real chain (a matching of places to brands, with SPARE_MIN brands to spare), and the night's fill (Terminal.fillPlaces, 6 seeds)
// fills every place with a real chain, no generic local business, no repeat, even though a place takes a kiosk-size brand and a kiosk place takes nothing bigger.
//
// Part 3, the variety (round 6 · group 6, "Starbucks and Burger King are the best in every airport"): for every country, terminal kind (domestic, international, low-cost), size and size
// of place — a case — the brands are ranked by what each brings a month (Terminal.brandsFor, the order the card and the night's fill use). Criteria: no brand is the best in more than
// BEST_MAX of all the cases; in each kind of shop (café, food, shop, kiosk, kids) no brand is the best of its kind in more than BEST_KIND_MAX of the cases that have one; each country has
// at least COUNTRY_BEST_MIN different best brands; for one kind, size and place size the six countries do not all name the same brand (at least COUNTRY_VARY_MIN different ones); the best
// of a case differs between the terminal kinds somewhere in every country; and, by passengers: the best brand for a domestic passenger is not the best for an international one and for a
// low-cost one in the same country. Prints the table of the best brand by country and terminal kind (a unit place of a medium terminal) and the legacy ranking (the old order: by `spend`
// alone, the 64 brands before the round) for comparison.
//
//   node sky-hub/tools/brands-check.js           (a few seconds)
//   node sky-hub/tools/brands-check.js --table   also the whole table of the best three of every case

const fs = require('fs'), path = require('path');
const { load } = require('./sim-files');

const ctx = load({});
const run = (c) => ctx.run(c);
const j = (c) => JSON.parse(ctx.run('JSON.stringify(' + c + ')'));
const B = j('BRANDS'), SIZES = j('BRAND_PLACE_SIZES'), SHORT_MAX = run('BRAND_SHORT_MAX');
const TIERS = j('BRAND_TIERS'), HOME = j('BRAND_HOME'), POP = j('BRAND_POP');

const COUNTRIES = ['se', 'no', 'fi', 'is', 'es', 'gr'];
const KINDS = ['cafe', 'food', 'kiosk', 'shop', 'kids', 'dutyfree'];
const FITS = ['all', 'business', 'leisure', 'family', 'intl'];
const MIN_PER_KIND = { cafe: 3, food: 3, kiosk: 1, shop: 3, kids: 1, dutyfree: 1 };   // brands of a kind in each country
const MIN_KIOSK_SIZE = 5;     // brands that fit a kiosk place (every third place of a terminal)
const MIN_LOCAL = 3;          // brands of that country alone (the country's own chains)
const SIM_BG = 60, SIM_FG = 100;   // two brands that meet in one country must differ: RGB distance of the backgrounds or of the text colours above these
const MIN_CONTRAST = 2.2;    // sign: background against text, WCAG ratio (the signs are big and bold)
const SPARE_MIN = 2;          // real chains to spare, over the places of the biggest terminal, in every country
const BEST_MAX = 0.35, BEST_KIND_MAX = 0.5, COUNTRY_BEST_MIN = 5, COUNTRY_VARY_MIN = 3;
const GENERIC = { kiosk: 'localkiosk', cafe: 'localcafe', food: 'localfood', shop: 'localshop' };

const problems = [];
const bad = (id, msg) => problems.push(id + ': ' + msg);
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// ── part 1: the data ──
const names = {};
for (const id of Object.keys(B)) {
  const b = B[id];
  if (!b.name) bad(id, 'no name');
  if (names[b.name]) bad(id, 'the name of ' + names[b.name]);
  names[b.name] = id;
  if (KINDS.indexOf(b.kind) < 0) bad(id, 'kind ' + b.kind);
  if (SIZES.indexOf(b.size) < 0) bad(id, 'size ' + b.size);
  if (FITS.indexOf(b.fit) < 0) bad(id, 'fit ' + b.fit);
  if (!(b.rent > 0) || !(b.spend > 0)) bad(id, 'rent or spend');
  if (b.kind === 'dutyfree' && (b.size !== 'big' || b.fit !== 'intl')) bad(id, 'duty free is a big place and international');
  if (b.countries !== 'all' && !(Array.isArray(b.countries) && b.countries.length && b.countries.every((c) => COUNTRIES.indexOf(c) >= 0))) bad(id, 'countries');
  if (!Array.isArray(b.sign) || b.sign.length !== 2 || !b.sign.every((c) => /^#[0-9a-f]{6}$/i.test(c))) bad(id, 'sign');
  else if (contrast(b.sign[0], b.sign[1]) < MIN_CONTRAST) bad(id, 'the sign\'s colours do not contrast (' + contrast(b.sign[0], b.sign[1]).toFixed(2) + ')');
  if (b.short !== undefined && (typeof b.short !== 'string' || b.short.length > SHORT_MAX)) bad(id, 'short is up to ' + SHORT_MAX + ' letters');
  if (b.name && b.name.length > SHORT_MAX && b.short === undefined && !b.generic) bad(id, 'the name is longer than ' + SHORT_MAX + ' letters: give it a short');
  if (typeof b.glyph !== 'string' || b.glyph.length < 1 || (b.glyph.length > 2 && !/^[0-9]{3}$/.test(b.glyph))) bad(id, 'glyph of one or two letters (or a number)');
  if (typeof b.check !== 'string') bad(id, 'check');
  if (b.generic && (b.countries !== 'all' || b.kind === 'dutyfree' || b.kind === 'kids')) bad(id, 'a generic local business is for every country and is a café, food, shop or kiosk');
}
for (const k of Object.keys(GENERIC)) if (!B[GENERIC[k]] || !B[GENERIC[k]].generic || B[GENERIC[k]].kind !== k) bad(GENERIC[k], 'the generic fallback of kind ' + k);
for (const t of ['budget', 'premium']) for (const id of TIERS[t] || []) if (!B[id]) bad('BRAND_TIERS', t + ' names no brand ' + id);
for (const id of (TIERS.budget || [])) if ((TIERS.premium || []).indexOf(id) >= 0) bad('BRAND_TIERS', id + ' is both budget and premium');
for (const id of Object.keys(HOME)) if (!B[id] || COUNTRIES.indexOf(HOME[id]) < 0) bad('BRAND_HOME', id);
for (const id of Object.keys(POP)) {
  if (!B[id]) { bad('BRAND_POP', 'no brand ' + id); continue; }
  for (const c of Object.keys(POP[id])) if (COUNTRIES.indexOf(c) < 0 || !(POP[id][c] >= 0.5 && POP[id][c] <= 1.5)) bad('BRAND_POP', id + ' ' + c);
}

const real = Object.keys(B).filter((id) => !B[id].generic);
const inCountry = (c) => real.filter((id) => B[id].countries === 'all' || B[id].countries.indexOf(c) >= 0);
console.log(real.length + ' brands (and ' + (Object.keys(B).length - real.length) + ' generic local businesses)');
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const dist = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
for (const c of COUNTRIES) {
  const l = inCountry(c).filter((id) => Array.isArray(B[id].sign));
  for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) {
    const a = B[l[i]].sign, b = B[l[k]].sign;
    if (dist(a[0], b[0]) < SIM_BG && dist(a[1], b[1]) < SIM_FG) bad(c, 'signs of ' + l[i] + ' and ' + l[k] + ' look alike');
  }
}
console.log('country  all  local  ' + KINDS.join('  ') + '  kiosk-size');
for (const c of COUNTRIES) {
  const l = inCountry(c), local = l.filter((id) => B[id].countries !== 'all');
  const n = (k) => l.filter((id) => B[id].kind === k).length;
  console.log(('  ' + c).padEnd(9) + String(l.length).padEnd(5) + String(local.filter((id) => B[id].countries.length === 1).length).padEnd(7) +
    KINDS.map((k) => String(n(k)).padEnd(k.length + 2)).join('') + l.filter((id) => B[id].size === 'kiosk').length);
  for (const k of KINDS) if (n(k) < MIN_PER_KIND[k]) bad(c, 'only ' + n(k) + ' brands of kind ' + k);
  const kioskSize = l.filter((id) => B[id].size === 'kiosk').length;
  if (kioskSize < MIN_KIOSK_SIZE) bad(c, 'only ' + kioskSize + ' brands fit a kiosk place');
  const own = l.filter((id) => B[id].countries !== 'all' && B[id].countries.length === 1).length;
  if (own < MIN_LOCAL) bad(c, 'only ' + own + ' brands of its own');
}

// ── a terminal that is not in a game: a plain object the sim's functions read (the places, the passport booths) ──
let fakeId = 0;
const MAKE = '(kind, size, booths) => { const b = { id: -(++globalThis.__fake), type: "terminal", kind, size, shops: [], desks: { counters: 0, lanes: 0, booths: booths, size: -1 } }; Terminal.ensure(b); return b; }';
run('globalThis.__fake = 0; globalThis.__mk = ' + MAKE + ';');
const KINDS_T = [['dom', 0], ['intl', 5], ['lcc', 0]];
const SIZE_NAMES = ['small', 'medium', 'large'];

// ── part 2: the places ──
console.log('\nplaces: real chains against the shop places (the matching), then the night\'s fill');
let fillLines = [];
for (const c of COUNTRIES) {
  run(`newGame({ country: '${c}', site: 'capital', seed: 1 })`);
  for (const [kind, booths] of KINDS_T) for (let size = 0; size < 3; size++) {
    const r = j(`(() => {
      const b = __mk('${kind}', ${size}, ${booths}), n = b.shops.length;
      const cand = b.shops.map((x, i) => Object.keys(BRANDS).filter((id) => !BRANDS[id].generic && Terminal.brandOk(b, i, id)));
      const taken = {}; let got = 0;
      const tryp = (i, seen) => { for (const id of cand[i]) { if (seen[id]) continue; seen[id] = 1; if (!(id in taken) || tryp(taken[id], seen)) { taken[id] = i; return true; } } return false; };
      for (let i = 0; i < n; i++) if (tryp(i, {})) got++;
      const usable = new Set([].concat(...cand)).size;
      // the night's fill, 6 seeds: every place a real chain, none twice
      let worst = 0, generic = 0, dup = 0;
      const was = Terminal.list;
      for (let s = 1; s <= 6; s++) {
        const t = __mk('${kind}', ${size}, ${booths});
        Terminal.list = () => [t];
        const rnd = seededRandom(hashString('fill:' + s));
        for (let k = 0; k < n + 2; k++) Terminal.fillPlaces(rnd);
        const open = t.shops.filter((x) => !x).length;
        worst = Math.max(worst, open);
        generic += t.shops.filter((x) => x && BRANDS[x].generic).length;
        dup += t.shops.length - new Set(t.shops).size;
      }
      Terminal.list = was;
      return { n, got, usable, worst, generic, dup };
    })()`);
    const tag = c + ' ' + kind + ' ' + SIZE_NAMES[size];
    if (r.got < r.n) bad(tag, 'only ' + r.got + ' of ' + r.n + ' places can have a real chain');
    if (size === 2 && r.usable < r.n + SPARE_MIN) bad(tag, r.usable + ' chains for ' + r.n + ' places: ' + SPARE_MIN + ' to spare are wanted');
    if (r.worst > 0) bad(tag, 'the night\'s fill left ' + r.worst + ' places empty');
    if (r.generic > 0) bad(tag, 'the night\'s fill used a generic local business ' + r.generic + ' times in 6 seeds although real chains were enough');
    if (r.dup > 0) bad(tag, 'a chain twice in one terminal');
    if (size === 2) fillLines.push('  ' + tag.padEnd(22) + r.n + ' places, ' + r.usable + ' chains can open here, matched ' + r.got);
  }
}
console.log(fillLines.join('\n'));

// ── part 3: the variety ──
// the legacy order (before the round: the first 64 brands by their `spend` alone) for the comparison
const OLD = Object.keys(B).slice(0, Object.keys(B).indexOf('public') + 1);
// the `spend` of the brands whose numbers were lowered in this round (the fast food and the big cafés: the order before the round)
const OLD_SPEND = { starbucks: 0.85, burgerking: 0.8, mcdonalds: 0.8, max: 0.8, espresso: 0.8, hesburger: 0.75, goodys: 0.75, peppes: 0.75, pans: 0.75, roberts: 0.75, lego: 0.6, joe: 0.6, pandora: 0.5 };
const oldSpend = (id) => OLD_SPEND[id] || B[id].spend;
const cases = [];   // { country, kind, size, place, top: [3 ids], legacy: [3 ids] }
for (const c of COUNTRIES) {
  run(`newGame({ country: '${c}', site: 'capital', seed: 1 })`);
  for (const [kind, booths] of KINDS_T) for (let size = 0; size < 3; size++) {
    const places = j(`(() => { const b = __mk('${kind}', ${size}, ${booths}); return b.shops.map((x, i) => Terminal.placeSize(b, i)); })()`);
    for (const place of SIZES) {
      const i = places.indexOf(place);
      if (i < 0) continue;
      const r = j(`(() => { const b = __mk('${kind}', ${size}, ${booths}); const l = Terminal.brandsFor(b, ${i}); return { top: l.slice(0, 3), all: l }; })()`);
      const legacy = OLD.filter((id) => (B[id].countries === 'all' || B[id].countries.indexOf(c) >= 0) && (B[id].fit !== 'intl' || booths > 0) &&
        SIZES.indexOf(B[id].size) <= SIZES.indexOf(place)).sort((x, y) => oldSpend(y) - oldSpend(x) || (x < y ? -1 : 1));
      cases.push({ country: c, kind, size, place, top: r.top, all: r.all, legacy: legacy.slice(0, 3) });
    }
  }
}
const share = (key) => {
  const n = {};
  for (const k of cases) { const id = key(k); if (id) n[id] = (n[id] || 0) + 1; }
  return n;
};
const show = (n, total) => Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 6).map((id) => id + ' ' + n[id] + ' (' + Math.round(100 * n[id] / total) + ' %)').join(', ');
const bestNow = share((k) => k.top[0]), bestOld = share((k) => k.legacy[0]);
console.log('\nvariety: ' + cases.length + ' cases (country × terminal kind × size × size of place)');
console.log('  best brand now    : ' + show(bestNow, cases.length));
console.log('  best brand before : ' + show(bestOld, cases.length) + '   (by `spend` alone)');
const top3Now = {}, top3Old = {};
for (const k of cases) { for (const id of k.top) top3Now[id] = (top3Now[id] || 0) + 1; for (const id of k.legacy) top3Old[id] = (top3Old[id] || 0) + 1; }
console.log('  in the best three now    : ' + show(top3Now, cases.length));
console.log('  in the best three before : ' + show(top3Old, cases.length));
for (const id of Object.keys(bestNow)) if (bestNow[id] / cases.length > BEST_MAX) bad('variety', id + ' is the best brand in ' + Math.round(100 * bestNow[id] / cases.length) + ' % of the cases (at most ' + Math.round(BEST_MAX * 100) + ' %)');
// in each kind: the best brand of that kind
for (const kd of ['cafe', 'food', 'shop', 'kiosk', 'kids']) {
  const n = {}; let total = 0;
  for (const k of cases) { const id = k.all.find((x) => B[x].kind === kd); if (id) { n[id] = (n[id] || 0) + 1; total++; } }
  console.log('  best ' + kd.padEnd(5) + ' now : ' + show(n, total));
  for (const id of Object.keys(n)) if (n[id] / total > BEST_KIND_MAX) bad('variety', id + ' is the best ' + kd + ' in ' + Math.round(100 * n[id] / total) + ' % of the cases (at most ' + Math.round(BEST_KIND_MAX * 100) + ' %)');
}
for (const c of COUNTRIES) {
  const mine = cases.filter((k) => k.country === c), n = new Set(mine.map((k) => k.top[0])).size;
  if (n < COUNTRY_BEST_MIN) bad(c, 'only ' + n + ' different best brands over its ' + mine.length + ' cases (at least ' + COUNTRY_BEST_MIN + ')');
}
// the six countries do not name one brand for the same kind, size and place (a duty free place is the one place where they may: it has one brand per country, by design)
let vary = 0, varyCases = 0;
for (const [kind] of KINDS_T) for (let size = 0; size < 3; size++) for (const place of SIZES) {
  const l = cases.filter((k) => k.kind === kind && k.size === size && k.place === place);
  if (l.length < 6) continue;
  varyCases++;
  const n = new Set(l.map((k) => k.top[0])).size;
  if (n < COUNTRY_VARY_MIN && !(place === 'big' && kind === 'intl')) bad('variety', kind + ' ' + SIZE_NAMES[size] + ' ' + place + ' place: the six countries name ' + n + ' different best brands (at least ' + COUNTRY_VARY_MIN + ')');
  vary += n;
}
console.log('  different best brands across the six countries, for one kind, size and place: ' + (vary / varyCases).toFixed(1) + ' on average (' + varyCases + ' cases)');
// the kinds of terminal differ in every country
for (const c of COUNTRIES) {
  const unit = cases.filter((k) => k.country === c && k.size === 1 && k.place === 'unit');
  const best = unit.map((k) => k.top[0]);
  if (new Set(best).size < 2) bad(c, 'the same best brand in the domestic, international and low-cost terminal (a unit place, medium)');
}
// by the passengers: a domestic, an international and a low-cost crowd rank the brands differently (the crowd of every terminal kind with a place of its own is covered above; here the
// same terminal is read with each crowd in turn through the brand's spend)
for (const c of COUNTRIES) {
  run(`newGame({ country: '${c}', site: 'capital', seed: 1 })`);
  const r = j(`(() => {
    const b = __mk('intl', 1, 5), out = {};
    const place = b.shops.findIndex((x, i) => Terminal.placeSize(b, i) === 'unit');
    for (const [name, intl, leisure] of [['dom', false, false], ['lcc', false, true], ['intl', true, false], ['charter', true, true]]) {
      const l = Object.keys(BRANDS).filter((id) => !BRANDS[id].generic && Terminal.brandOk(b, place, id) && !(BRANDS[id].fit === 'intl' && !intl));
      l.sort((x, y) => Terminal.brandSpend(b, place, y, intl, leisure, false) - Terminal.brandSpend(b, place, x, intl, leisure, false) || (x < y ? -1 : 1));
      out[name] = l.slice(0, 3);
    }
    return out;
  })()`);
  if (new Set([r.dom[0], r.lcc[0], r.intl[0]]).size < 2) bad(c, 'the same best brand for domestic, low-cost and international passengers: ' + r.dom[0]);
  if (process.argv.includes('--table')) console.log('  ' + c + ' by passengers (unit place): domestic ' + r.dom.join('/') + ' · low-cost ' + r.lcc.join('/') + ' · international ' + r.intl.join('/') + ' · charter ' + r.charter.join('/'));
}

// the table for the spec and the eye: the best three of a unit place in a medium terminal, by country and terminal kind
console.log('\nthe best three brands of a unit place in a medium terminal (now · before)');
for (const c of COUNTRIES) {
  const row = [];
  for (const [kind] of KINDS_T) {
    const k = cases.find((x) => x.country === c && x.kind === kind && x.size === 1 && x.place === 'unit');
    row.push((kind + ': ' + k.top.join(', ')).padEnd(54));
  }
  console.log('  ' + c + '  ' + row.join(''));
}
console.log('  before (by spend alone, the same in every kind of terminal but duty free): ' + COUNTRIES.map((c) => { const k = cases.find((x) => x.country === c && x.kind === 'dom' && x.size === 1 && x.place === 'unit'); return c + ': ' + k.legacy.join(', '); }).join(' | '));
if (process.argv.includes('--table')) {
  console.log('\nall cases');
  for (const k of cases) console.log('  ' + k.country + ' ' + k.kind.padEnd(4) + SIZE_NAMES[k.size].padEnd(7) + k.place.padEnd(6) + k.top.join(', '));
}

if (problems.length) { console.log('\nPROBLEMS:\n  ' + problems.join('\n  ')); process.exit(1); }
console.log('\nbrands ok');
