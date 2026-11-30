#!/usr/bin/env node
'use strict';

// Dev Life — tools/parts-check.js: checks the computer's data (data/parts.js, data/desk.js) through sim/computer.js
// and prints a short table of the sensible builds by year (price, the five numbers). Owner: session 3 · track B
// (computer sim and parts).
//
// Usage (from the repo's root):  node dev-life/tools/parts-check.js [--all]   (--all: every year in the table)
//
// What it checks (an error exits 1, a warning is printed):
//   · ids: unique within and across PARTS, MACHINES, DESK_ITEMS; every kind, tier, slot known; `forecast` exactly on
//     the entries from 2027; machine-only parts used by some machine;
//   · every year 2010–2042 has at least a budget, a mid and a high part in the shop for each main kind (CPU, board,
//     RAM, drive, GPU, PSU, case, cooler), and a sensible build in each budget (Computer.recommend): it boots, budget
//     < mid < high in price, the mid build meets the year's need (build speed, multitasking, load ≥ 1), the cheap one
//     is usable (≥ 0.5), the money magnitudes are sane (a mid build 5 000–60 000);
//   · every part fits into at least one build of its years (a desktop part: a recommended build around it; laptop
//     memory and drives: a laptop of MACHINES whose slot is upgradable);
//   · prices: the keyframes inside the part's years ±1, positive, in sane magnitudes for the kind, no jump of more
//     than +35 % / −45 % a year by mistake (the real spikes are PRICE_SPIKES, checked for shape); the mid build's
//     price does not jump year to year outside a spike;
//   · TYPICAL_PC: every year 2006–2050, the needs never fall;
//   · MACHINES: their parts exist and fit; DESK_ITEMS: slots, mods keys, prices, every slot sold every year, and in
//     every slot and year a dearer item is better on the slot's main number (Back & Eyes; a monitor's and headphones'
//     Focus; a webcam's calls);
//   · the fixtures' part and desk ids exist (spec/contracts.md › Fixtures) and their machines start;
//   · the texts: every desk item's and machine's name and every English key of sim/computer.js (reasons, feed lines)
//     is in both language tables.

const fs = require('fs'), path = require('path');
const { load, root } = require('./sim-files');

const ctx = load({ fixtures: true, texts: true });
const all = process.argv.includes('--all');
const errors = [], warnings = [];
const err = (m) => errors.push(m), warn = (m) => warnings.push(m);
const PARTS = ctx.run('PARTS'), MACHINES = ctx.run('MACHINES'), DESK = ctx.run('DESK_ITEMS');
const TYPICAL = ctx.run('TYPICAL_PC'), SPIKES = ctx.run('PRICE_SPIKES');
const RU = ctx.run('TEXT_RU'), SV = ctx.run('TEXT_SV');
const C = (code) => ctx.run(code);
const J = JSON.stringify;
const Y0 = 2010, Y1 = 2042;
const MAIN = ['cpu', 'board', 'ram', 'storage', 'gpu', 'psu', 'case', 'cooler'];
const KINDS = MAIN.concat(['fans', 'ups', 'backup', 'screen']);
const TIERS = ['budget', 'mid', 'high'];
const BOUNDS = { cpu: [300, 15000], board: [300, 12000], ram: [100, 6000], storage: [150, 10000], gpu: [500, 40000], psu: [300, 6000],
  case: [300, 5000], cooler: [150, 3000], fans: [40, 600], ups: [500, 6000], backup: [0, 20000] };

// ── ids, kinds, flags ──
const seen = new Map();
for (const [list, what] of [[PARTS, 'part'], [MACHINES, 'machine'], [DESK, 'desk']]) {
  for (const e of list) {
    if (seen.has(e.id)) err(`${what} ${e.id}: the id is also a ${seen.get(e.id)}`);
    seen.set(e.id, what);
    if (!!e.forecast !== (e.from >= 2027)) err(`${what} ${e.id}: forecast must be set exactly from 2027 (from ${e.from})`);
    if (e.to !== null && e.to < e.from) err(`${what} ${e.id}: to ${e.to} before from ${e.from}`);
  }
}
for (const p of PARTS) {
  if (!KINDS.includes(p.kind)) err(`part ${p.id}: unknown kind ${p.kind}`);
  if (!TIERS.includes(p.tier)) err(`part ${p.id}: unknown tier ${p.tier}`);
  if (!p.name || !p.codex || typeof p.afr !== 'number') err(`part ${p.id}: name, codex and afr are needed`);
}
const usedByMachine = new Set(MACHINES.flatMap((m) => Object.values(m.parts).flatMap((v) => [].concat(v || []))));
for (const p of PARTS) if (p.machine && !usedByMachine.has(p.id)) warn(`part ${p.id}: inside a machine only, but no machine has it`);

// ── TYPICAL_PC ──
let prev = null;
for (let y = 2006; y <= 2050; y++) {
  const t = TYPICAL[y];
  if (!t) { err(`TYPICAL_PC: no ${y}`); continue; }
  if (prev) for (const k of ['cpu', 'ramGB', 'disk', 'gpu', 'vramGB']) if (t[k] < prev[k]) err(`TYPICAL_PC ${y}: ${k} falls (${prev[k]} → ${t[k]})`);
  prev = t;
}

// ── prices ──
const SPIKE_KINDS = KINDS.concat(['laptop', 'mac', 'desktop', 'ready', 'desk']);
for (const s of SPIKES) {
  if (!/^\d{4}-\d\d$/.test(s.from) || !/^\d{4}-\d\d$/.test(s.to) || s.from > s.to) err(`spike ${s.id}: bad dates`);
  if (!(s.x >= 1.05 && s.x <= 3)) err(`spike ${s.id}: x ${s.x} outside 1.05…3`);
  for (const k of s.kinds) if (!SPIKE_KINDS.includes(k)) err(`spike ${s.id}: unknown kind ${k}`);
}
function checkCurve(what, e, lo, hi) {
  const pr = e.price;
  if (!Array.isArray(pr) || !pr.length) { err(`${what}: no price`); return; }
  for (let i = 0; i < pr.length; i++) {
    const [y, kr] = pr[i];
    if (i && y <= pr[i - 1][0]) err(`${what}: price years not rising`);
    if (y < e.from - 1 || (e.to !== null && y > e.to + 1)) err(`${what}: a price in ${y}, outside its years ${e.from}–${e.to}`);
    if (!e.machine && (kr < lo || kr > hi)) err(`${what}: price ${kr} in ${y} outside ${lo}–${hi}`);
    if (i) {
      const [y0, k0] = pr[i - 1];
      const rate = Math.pow(kr / k0, 1 / (y - y0));
      if (k0 > 0 && (rate > 1.35 || rate < 0.55)) err(`${what}: the price jumps ${k0} → ${kr} (${y0}–${y}): a typo? real spikes go to PRICE_SPIKES`);
    }
  }
}
for (const p of PARTS) if (!p.machine) checkCurve('part ' + p.id, p, ...(BOUNDS[p.kind] || [0, 1e6]));
for (const m of MACHINES) checkCurve('machine ' + m.id, m, 3000, 70000);
for (const d of DESK) checkCurve('desk ' + d.id, d, 0, 25000);

// ── the shop: a budget, a mid and a high part of each main kind every year ──
for (let y = Y0; y <= Y1; y++) for (const kind of MAIN) for (const tier of TIERS) {
  if (!PARTS.some((p) => p.kind === kind && p.tier === tier && !p.machine && p.from <= y && y <= p.to)) err(`${y}: no ${tier} ${kind} in the shop`);
}

// ── the sensible builds of every year ──
const rows = [];
let prevMid = null;
const spikeAt = (y) => SPIKES.some((s) => (+s.from.slice(0, 4) <= y + 1 && +s.to.slice(0, 4) >= y));
for (let y = Y0; y <= Y1; y++) {
  const r = {};
  for (const b of TIERS) {
    const rec = C(`Computer.recommend(${y}.5, '${b}')`);
    if (!rec) { err(`${y} ${b}: no build fits`); continue; }
    if (rec.ok === 'no') err(`${y} ${b}: the build does not start: ` + rec.issues.filter((i) => i.ok === 'no').map((i) => i.why).join('; '));
    if (rec.ok === 'cond') warn(`${y} ${b}: the build needs: ` + rec.issues.filter((i) => i.ok === 'cond').map((i) => i.why).join('; '));
    r[b] = rec;
  }
  if (!r.budget || !r.mid || !r.high) continue;
  if (!(r.budget.price < r.mid.price && r.mid.price < r.high.price)) err(`${y}: prices not budget < mid < high (${r.budget.price}, ${r.mid.price}, ${r.high.price})`);
  for (const k of ['build', 'multi', 'load']) {
    if (r.mid.perf[k] < 1) err(`${y} mid: ${k} ${r.mid.perf[k]} below the year's need`);
    if (r.budget.perf[k] < 0.5) err(`${y} budget: ${k} ${r.budget.perf[k]} below 0.5`);
  }
  if (r.high.perf.build < r.mid.perf.build) err(`${y}: the high build is slower than the mid one`);
  if (r.mid.price < 5000 || r.mid.price > 60000) err(`${y} mid: price ${r.mid.price} outside 5 000–60 000`);
  if (prevMid) {
    const q = r.mid.price / prevMid;
    if ((q > 1.6 || q < 0.6) && !spikeAt(y - 1)) err(`${y}: the mid build's price jumps ${prevMid} → ${r.mid.price}`);
  }
  prevMid = r.mid.price;
  rows.push([y, r]);
}

// ── every part fits into some build of its years ──
const desktopKinds = ['cpu', 'board', 'ram', 'storage', 'gpu', 'psu', 'case', 'cooler', 'fans'];
const fitsLaptop = (p) => MACHINES.some((m) => {
  if (m.kind === 'ready' || m.from > p.to + 1 || m.to + 6 < p.from) return false;
  if (!m.upgradable.includes(p.kind)) return false;
  const opts = p.kind === 'ram' ? { replace: 'all', count: [].concat(m.parts.ram).length } : { replace: [].concat(m.parts.storage)[0] };
  return C(`Computer.fits(MACHINES.find((m) => m.id === ${J(m.id)}), ${J(p.id)}, ${J(opts)}).ok`) !== 'no';
});
for (const p of PARTS) {
  if (p.machine || !desktopKinds.includes(p.kind)) continue;
  if (p.kind === 'ram' && p.form !== 'dimm') { if (!fitsLaptop(p)) err(`part ${p.id}: fits no laptop of its years`); continue; }
  const years = [];
  const mid = Math.max(Y0, Math.min(Y1, Math.round((p.from + p.to) / 2)));
  for (const y of [mid, Math.max(Y0, p.from), Math.min(Y1, p.to)]) if (!years.includes(y)) years.push(y);
  const order = [p.tier].concat(TIERS.filter((t) => t !== p.tier));
  let ok = false;
  for (const y of years) {
    for (const b of order) {
      const rec = C(`Computer.recommend(${y}.5, '${b}', { with: ${J(p.id)} })`);
      if (rec && rec.ok !== 'no' && Object.values(rec.parts).flat().includes(p.id)) { ok = true; break; }
    }
    if (ok) break;
  }
  if (!ok && p.kind === 'storage' && p.form === '2.5' && fitsLaptop(p)) ok = true;
  if (!ok) err(`part ${p.id}: fits into no build of ${p.from}–${p.to}`);
}

// ── machines ──
for (const m of MACHINES) {
  for (const v of Object.values(m.parts)) for (const id of [].concat(v || [])) if (!PARTS.some((p) => p.id === id)) err(`machine ${m.id}: unknown part ${id}`);
  const c = C(`Computer.check(MACHINES.find((m) => m.id === ${J(m.id)}))`);
  if (c.ok === 'no') err(`machine ${m.id}: does not start: ` + c.issues.filter((i) => i.ok === 'no').map((i) => i.why + ' ' + J(i.params)).join('; '));
  for (const s of m.upgradable) if (!C('Computer.SLOTS').includes(s)) err(`machine ${m.id}: unknown slot ${s}`);
}

// ── the desk ──
const DESK_SLOTS = C('Computer.DESK_SLOTS'), EXTRA_SLOTS = ['plant', 'shelf', 'whiteboard', 'panels', 'rug', 'decor', 'mic'];
const MOD_KEYS = ['day', 'focus', 'learnBooks', 'side', 'noise', 'comfort', 'fitnessAtWork', 'calls', 'winter'];
const METERS = C('METER_IDS');
for (const d of DESK) {
  if (!DESK_SLOTS.includes(d.slot) && !EXTRA_SLOTS.includes(d.slot)) err(`desk ${d.id}: unknown slot ${d.slot}`);
  for (const k of Object.keys(d.mods)) if (!MOD_KEYS.includes(k)) err(`desk ${d.id}: unknown mods key ${k}`);
  for (const k of ['day', 'winter']) for (const m of Object.keys(d.mods[k] || {})) if (!METERS.includes(m)) err(`desk ${d.id}: unknown meter ${m}`);
}
for (let y = Y0; y <= Y1; y++) for (const slot of DESK_SLOTS) if (!DESK.some((d) => d.slot === slot && d.from <= y && (d.to === null || y <= d.to))) err(`${y}: no ${slot} for the desk`);
// a dearer item of a slot is better on the slot's main number, every year (the shop never sells a worse thing for more)
const DESK_MAIN = { desk: 'back', chair: 'back', arm: 'back', keyboard: 'back', mouse: 'back', lamp: 'back', monitor: 'focus', headphones: 'focus', webcam: 'calls' };
const mainOf = (d) => (DESK_MAIN[d.slot] === 'back' ? (d.mods.day && d.mods.day.back) || 0 : d.mods[DESK_MAIN[d.slot]] || 0);
const deskOrder = new Set();
for (let y = Y0; y <= Y1; y++) for (const slot of Object.keys(DESK_MAIN)) {
  const list = C(`Computer.deskShop(${J(slot)}, ${y}.5).map((d) => [d.id, Computer.price(d.id, ${y}.5)])`);
  for (const [a, pa] of list) for (const [b, pb] of list) {
    const da = DESK.find((d) => d.id === a), db = DESK.find((d) => d.id === b);
    if (pb > pa && mainOf(db) <= mainOf(da) && !deskOrder.has(a + b)) { deskOrder.add(a + b); err(`${y}: desk ${b} costs more than ${a} but is not better on ${DESK_MAIN[slot]}`); }
  }
}

// ── the fixtures ──
const fixtures = [];
for (const name of C('Object.keys(FIXTURES)')) {
  const s = C(`S = FIXTURES[${J(name)}](); S`);
  for (const m of s.computer.machines) {
    for (const v of Object.values(m.parts)) for (const id of [].concat(v || [])) if (!PARTS.some((p) => p.id === id)) err(`fixture ${name}: unknown part ${id}`);
    const c = C(`Computer.check(S.computer.machines.find((m) => m.id === ${J(m.id)}))`);
    if (c.ok === 'no') err(`fixture ${name} ${m.id}: does not start: ` + c.issues.map((i) => i.why).join('; '));
    fixtures.push(`${name} ${m.id}: ` + J(C(`Computer.perf(S.computer.machines.find((m) => m.id === ${J(m.id)}))`)).replace(/"/g, ''));
  }
  for (const id of Object.values(s.desk.items).concat(s.desk.extras)) if (id && !DESK.some((d) => d.id === id)) err(`fixture ${name}: unknown desk item ${id}`);
}

// ── the texts ──
const keys = new Set(DESK.map((d) => d.name).concat(MACHINES.map((m) => m.name)));
const src = fs.readFileSync(path.join(root, 'sim/computer.js'), 'utf8').split('\n')
  .map((l) => l.replace(/^\s*\/\/.*$/, '').replace(/\s\/\/ .*$/, '')).join('\n');
for (const re of [/'([A-Z{][^'\n]*\s[^'\n]*)'/g, /"([A-Z{][^"\n]*\s[^"\n]*)"/g]) {
  let mm;
  while ((mm = re.exec(src))) keys.add(mm[1]);
}
for (const k of keys) for (const [t, n] of [[RU, 'lang-ru'], [SV, 'lang-sv']]) if (!Object.prototype.hasOwnProperty.call(t, k)) err(`${n}: missing ${J(k)}`);

// ── the report ──
const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const cell = (r) => `${fmt(r.price).padStart(7)} ${r.perf.build.toFixed(2)}/${r.perf.multi.toFixed(2)}/${r.perf.load.toFixed(2)}/${r.perf.gfx.toFixed(2)}/${r.perf.quiet.toFixed(2)}`;
console.log("The sensible builds (price; build/multi/load/gfx/quiet against the year's need):");
console.log('year   ' + TIERS.map((t) => t.padEnd(34)).join(''));
for (const [y, r] of rows) if (all || y % 2 === 0 || y === Y1 || y === 2011) console.log(y + '   ' + TIERS.map((t) => cell(r[t]).padEnd(34)).join(''));
console.log("The fixtures' machines now:");
for (const f of fixtures) console.log('  ' + f);
const count = (k) => PARTS.filter((p) => p.kind === k).length;
console.log(`${PARTS.length} parts (${KINDS.map((k) => k + ' ' + count(k)).join(', ')}; ${PARTS.filter((p) => p.forecast).length} forecast, ` +
  `${PARTS.filter((p) => p.machine).length} inside machines only), ${MACHINES.length} machines, ${DESK.length} desk items, ${SPIKES.length} price spikes`);
for (const w of warnings) console.log('  warning: ' + w);
for (const e of errors) console.log('  ERROR: ' + e);
console.log(errors.length ? errors.length + ' errors' : 'all good' + (warnings.length ? ' (' + warnings.length + ' warnings)' : ''));
process.exit(errors.length ? 1 : 0);
