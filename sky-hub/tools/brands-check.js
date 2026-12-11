#!/usr/bin/env node
'use strict';

// Sky Hub — the check of data/brands.js: every brand has its fields in the allowed values (kind, size, fit, countries,
// a sign of two colours that contrast, a glyph of one or two letters, a unique name), and every country has enough brands
// of each kind and of each place size for a terminal to fill its shop places (sim/terminal.js placeSize: a kiosk place
// takes only kiosk-size brands, a shop place unit- or kiosk-size ones, the big place duty free). Prints the table of the
// brands by country and kind and exits 1 on a problem. Also: a name longer than BRAND_SHORT_MAX letters has a `short`
// for the sign, and no two brands of one country have alike signs (backgrounds and text colours both close). Run it after adding or changing a brand.
//
//   node sky-hub/tools/brands-check.js

const fs = require('fs'), path = require('path'), vm = require('vm');

const ctx = {};
vm.createContext(ctx);
for (const f of ['constants.js', 'data/brands.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ctx, { filename: f });
const B = vm.runInContext('BRANDS', ctx), SIZES = vm.runInContext('BRAND_PLACE_SIZES', ctx), SHORT_MAX = vm.runInContext('BRAND_SHORT_MAX', ctx);

const COUNTRIES = ['se', 'no', 'fi', 'is', 'es', 'gr'];
const KINDS = ['cafe', 'food', 'kiosk', 'shop', 'kids', 'dutyfree'];
const FITS = ['all', 'business', 'leisure', 'family', 'intl'];
const MIN_PER_KIND = { cafe: 3, food: 3, kiosk: 1, shop: 3, kids: 1, dutyfree: 1 };   // brands of a kind in each country
const MIN_KIOSK_SIZE = 5;     // brands that fit a kiosk place (every third place of a terminal)
const MIN_LOCAL = 3;          // brands of that country alone (the country's own chains)
const SIM_BG = 60, SIM_FG = 100;   // two brands that meet in one country must differ: RGB distance of the backgrounds or of the text colours above these
const MIN_CONTRAST = 2.2;    // sign: background against text, WCAG ratio (the signs are big and bold)

const problems = [];
const bad = (id, msg) => problems.push(id + ': ' + msg);
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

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
  if (b.name && b.name.length > SHORT_MAX && b.short === undefined) bad(id, 'the name is longer than ' + SHORT_MAX + ' letters: give it a short');
  if (typeof b.glyph !== 'string' || b.glyph.length < 1 || (b.glyph.length > 2 && !/^[0-9]{3}$/.test(b.glyph))) bad(id, 'glyph of one or two letters (or a number)');
  if (typeof b.check !== 'string') bad(id, 'check');
}

const inCountry = (c) => Object.keys(B).filter((id) => B[id].countries === 'all' || B[id].countries.indexOf(c) >= 0);
console.log(Object.keys(B).length + ' brands');
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const dist = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
for (const c of COUNTRIES) {
  const l = inCountry(c).filter((id) => Array.isArray(B[id].sign));
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const a = B[l[i]].sign, b = B[l[j]].sign;
    if (dist(a[0], b[0]) < SIM_BG && dist(a[1], b[1]) < SIM_FG) bad(c, 'signs of ' + l[i] + ' and ' + l[j] + ' look alike');
  }
}
console.log('country  all  local  '+ KINDS.join('  ') + '  kiosk-size');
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

if (problems.length) { console.log('\nPROBLEMS:\n  ' + problems.join('\n  ')); process.exit(1); }
console.log('\nbrands ok');
