#!/usr/bin/env node
'use strict';

// Hill Courier — the endless roads. The road of a region is the same at every start (its seed is in data/regions.js), so it must be a good
// one: nobody ends in the first metres, the machine of the last delivery passes a flag or two, another shape comes clearly farther (a
// reason to go back to the garage). It also notes a machine that drives (almost) for ever: then the road gets no harder, which is a matter of
// the pieces and the cans in data/tracks/. The bot drives every road with a handful of shapes that are open there.
// It is a good driver: a child comes about half as far. Exit code 1 when a road breaks a rule. A second line for each road: the same machines
// with every upgrade at its last level. It only tells how far they come and which find no end; no rule.
//
// Usage: node hill-courier/tools/endless-check.js            the seeds of the game
//        node hill-courier/tools/endless-check.js --find 30  tries the seeds 1 … 30 and names the best ones of each region
//        --bare           without the line with all upgrades (half the time)
//        --only forest   --diff easy|medium|hard (medium)

const fs = require('fs'), path = require('path'), vm = require('vm');
const L = require('./lib.js'), G = L.load(), args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args.splice(i, 2)[1]; };
const diff = opt('--diff', 'medium'), only = opt('--only', null), find = +opt('--find', 0);
const FIRST = 120, USUAL = 200, SPREAD = 1.35, FAR = 4000;          // m: nobody ends before; the usual machine comes at least; the best one against the usual one; a longer drive is noted
const REGIONS = vm.runInNewContext(fs.readFileSync(path.join(L.ROOT, 'data/regions.js'), 'utf8') + ';REGIONS');

const SHAPES = {
  usual: {}, long: { length: 4, clearance: 1 }, tall: { length: 3, clearance: 4, wheelF: 3, wheelR: 3 }, short: { length: 1, clearance: 1, wheelF: 1, wheelR: 1, bed: 0 },
  bigFeet: { length: 3, wheelF: 3, wheelR: 3 }, grown: { length: 4, clearance: 2, wheelF: 3, wheelR: 3, engine: 'diesel', energy: 'tankL' }, electric: { length: 3, engine: 'electric', energy: 'batHeavy' }, sand: { length: 3, gear: 'sand', wheelF: 3, wheelR: 3 },
};
const lastN = (r) => Math.max(...G.TRACKS[r].deliveries.map((d) => d.n));
function drives(region, seed, upgrades) {
  const open = G.Track.partsAt(lastN(region)), out = {};
  for (const id in SHAPES) {
    const b = Object.assign(G.Build.default(), SHAPES[id]);
    if (G.Build.check(b, open).length) continue;
    const r = L.drive(G, { track: G.Track.endless(region, seed), build: b, cargo: ['crate', 'crate'], difficulty: diff, limit: 900, upgrades });
    out[id] = [Math.round(r.distance), r.cause || 'on'];
  }
  return out;
}
function judge(out) {
  const m = Object.values(out).map((q) => q[0]), best = Math.max(...m), bad = [];
  if (Math.min(...m) < FIRST) bad.push('somebody ends at ' + Math.min(...m) + ' m');
  if (out.usual[0] < USUAL) bad.push('the usual machine ends at ' + out.usual[0] + ' m');
  if (best < out.usual[0] * SPREAD) bad.push('no shape comes farther than the usual one');
  const note = Object.entries(out).filter(([, q]) => q[0] > FAR || q[1] === 'slow').map(([id]) => id);
  return { bad, note, best, ways: new Set(m.map((v) => Math.round(v / 60))).size };
}
const line = (out) => Object.entries(out).map(([id, [m, c]]) => id + ' ' + m + ' ' + c).join(', ');

let failed = 0, n = 0;
for (const reg of REGIONS) {
  if (!G.TRACKS[reg.id] || !G.TRACKS[reg.id].endless || (only && only !== reg.id)) continue;
  if (find) {
    const good = [];
    for (let s = 1; s <= find; s++) { const out = drives(reg.id, s), j = judge(out); if (!j.bad.length) good.push([j.ways * 100 + Math.min(...Object.values(out).map((q) => q[0])), s, out]); }
    console.log(reg.id + ': ' + good.length + ' good ones of ' + find);
    good.sort((a, b) => b[0] - a[0]).slice(0, 6).forEach((g) => console.log('   seed ' + g[1] + ': ' + line(g[2])));
    continue;
  }
  const out = drives(reg.id, reg.seed), j = judge(out); n++;
  console.log((j.bad.length ? 'FAIL ' : 'ok   ') + reg.id + ' (seed ' + reg.seed + '): ' + line(out) + (j.bad.length ? ' — ' + j.bad.join('; ') : '') + (j.note.length ? ' — note: no end in sight for ' + j.note.join(', ') : ''));
  if (j.bad.length) failed++;
  if (!args.includes('--bare')) { const up = drives(reg.id, reg.seed, L.upgradesFull()); console.log('     with all upgrades: ' + line(up) + ((no) => (no.length ? ' — note: no end within 900 s for ' + no.join(', ') : ' — all of them end'))(Object.keys(up).filter((id) => up[id][1] === 'slow'))); }
}
if (!find) console.log('endless: ' + n + ' roads, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
