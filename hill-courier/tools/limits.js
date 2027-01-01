#!/usr/bin/env node
'use strict';

// Hill Courier — how far, how steep, how slick, how long, how low: what every part and shape can do at the most, in tables for those who build
// roads (spec/sim.md holds the last ones). Measured in the sim: a road that asks for a part must lie over the limit of all the others, also with
// every upgrade bought.
//   energy     metres on a hilly road without a can, every engine with every store, with no and with all upgrades (Medium; Easy × 1.3, Hard × 0.9)
//   pull       a hill from a standing start behind a gate: how many of the shapes (2 lengths, 5 wheel sizes, each store) of every engine get up,
//              without and with all upgrades, by load, height and angle
//   big        the same hills with 600 kg for machines on the two biggest wheels (a cattle grid before the barrier lets only them come): where only the diesel is left
//   slick      an icy hill from a gate: studs, sticky wheels, tracks and plain ones, with and without a booster
//   shape      the pieces that let only low, high, short or long machines pass: who passes, of how many
// Usage: bash hill-courier/tools/cpu4.sh node hill-courier/tools/limits.js [energy|pull|big|slick|shape] [--jobs 3] [--only part-of-a-line]
const { Worker, isMainThread, parentPort } = require('worker_threads');
const L = require('./lib.js'), G = L.load(), ALL = L.upgradesFull();
const B = (o) => Object.assign(G.Build.default(), o), ok = (b) => !G.Build.check(b).length, road = (pieces, o) => G.Track.compile(Object.assign({ id: 'limit', region: 'valley', pieces, par: 60 }, o), 1);
const pad = (s, n) => String(s).padEnd(n), STORES = { petrol: ['tankS', 'tankL'], diesel: ['tankS', 'tankL'], turbo: ['tankS', 'tankL'], electric: ['batLight', 'batQuick', 'batSolar', 'batHeavy'] };
// the hands: only the gas, a careful bot, a daring one. A machine passes when one of them arrives
const HANDS = [null, { every: 8, nerve: 0.9 }, { every: 7, nerve: 1.6 }], ONLY_GAS = () => ({ gas: 1, brake: 0, gadget: false });
function passes(track, build, cargo, upgrades, o) {
  let cause = null;
  for (const hand of HANDS) {
    let far = -99, at = 0;
    const r = L.drive(G, Object.assign({ track, build, cargo, upgrades, limit: 60, ...(hand ? { driver: hand } : { input: ONLY_GAS }),
      onStep: (run) => { const x = run.car.body.x; if (x > far + 0.3) { far = x; at = run.t; } else if (run.t - at > 9 && !run.over) { run.over = 'failed'; run.cause = 'slow'; } } }, o));
    if (r.over === 'delivered') return null; cause = r.cause;
  }
  return cause;
}
// how many of the machines pass: 'passed/all' and why the others do not
function share(track, builds, cargo, upgrades, o) {
  let n = 0; const why = {};
  for (const b of builds) { const c = passes(track, b, cargo, upgrades, o); if (c) why[c] = (why[c] || 0) + 1; else n++; }
  return { n, of: builds.length, why };
}

// who passes a piece that looks only at the shape: every length with every clearance, three wheels; by length, by clearance, by wheels
const SHAPES = {
  'tunnel of 1.28 m, 7 m thick': [['flat', 3], ['tunnel', 10, 1.28, 7]], 'tunnel of 1.35 m': [['flat', 3], ['tunnel', 10, 1.35, 7]],
  'beam 1.3': [['flat', 5], ['beam', 1.3]], 'beam 1.4': [['flat', 5], ['beam', 1.4]], 'beam 1.6': [['flat', 5], ['beam', 1.6]],
  'stumps 0.4': [['flat', 5], ['stumps', 0.4, 8]], 'stumps 0.6': [['flat', 5], ['stumps', 0.6, 8]], 'stumps 0.8': [['flat', 5], ['stumps', 0.8, 8]],
  'grid 0.4': [['flat', 5], ['grid', 0.4]], 'grid 0.5': [['flat', 5], ['grid', 0.5]], 'grid 0.6': [['flat', 5], ['grid', 0.6]],
  'lock 2.4 m': [['gate', { len: 2.4 }]], 'lock 2.8 m': [['gate', { len: 2.8 }]], 'lock 3.2 m': [['gate', { len: 3.2 }]],
  'two buttons 3 m': [['gate', { reach: 3 }]], 'two buttons 3.5 m': [['gate', { reach: 3.5 }]], 'two buttons 4 m': [['gate', { reach: 4 }]]
};

const TABLES = {
  shape: {
    head: 'shape: who passes behind a gate with the turbo and all upgrades, by length L, clearance H and wheels W (steps 0 to 4)',
    rows: () => Object.keys(SHAPES).map((k) => [k]),
    row([k]) {
      const t = road([['flat', 12], ['gate', {}], ...SHAPES[k], ['flat', 14]]), by = { length: [], clearance: [], wheelF: [] }; let n = 0, all = 0;
      for (let length = 0; length < 5; length++) for (let clearance = 0; clearance < 5; clearance++) for (let w = 0; w < 5; w++) {
        const b = B({ length, clearance, wheelF: w, wheelR: w, engine: 'turbo', energy: 'tankL' }); if (!ok(b)) continue;
        const p = !passes(t, b, ['crate', 'crate'], ALL); all++; if (p) n++;
        for (const q in by) { const c = by[q][b[q]] = by[q][b[q]] || [0, 0]; c[1]++; if (p) c[0]++; }
      }
      return pad(k, 30) + pad(n + '/' + all, 8) + Object.entries(by).map(([q, l]) => pad({ length: 'L', clearance: 'H', wheelF: 'W' }[q] + ' ' + l.map((c) => c.join('/')).join(' '), 38)).join('');
    },
  },
  energy: {
    head: 'energy: metres until nothing is left on a road of hills, usual machine with 3 crates | the long one on big wheels with 300 kg',
    rows: () => Object.keys(STORES).flatMap((e) => STORES[e].map((s) => [e, s])),
    row([e, s]) {
      const p = [['flat', 16]]; for (let i = 0; i < 60; i++) p.push(['hill', 26, 2.4], ['flat', 8], ['up', 16, 2.4], ['flat', 10], ['down', 18, 2.4], ['flat', 8]);
      const t = road(p, { par: 400 });
      const far = (b, cargo, up) => { const r = L.drive(G, { track: t, build: b, cargo, upgrades: up, limit: 800 }); return (r.cause === 'energy' ? '' : r.over === 'delivered' ? '>' : r.cause + ' ') + Math.round((r.distance - t.startX) / 10) * 10; };
      return pad(e, 9) + pad(s, 9) + [[{}, ['crate', 'crate', 'crate']], [{ length: 4, wheelF: 3, wheelR: 3 }, ['anvil', 'anvil']]].map(([o, c]) => pad(far(B({ engine: e, energy: s, ...o }), c, {}), 7) + 'all upgrades ' + pad(far(B({ engine: e, energy: s, ...o }), c, ALL), 9)).join(' | ');
    },
  },
  pull: {
    head: 'pull: machines that get up, of ten shapes, no upgrades > all upgrades',
    rows() { const out = []; for (const load of [['anvil', 'anvil'], ['bell', 'anvil', 'crate', 'crate'], ['bell', 'bell', 'crate', 'crate', 'crate', 'crate']]) for (const h of [7, 14]) for (const a of [20, 25, 30, 35, 40, 45]) out.push([load, h, a]); return out; },
    row([load, h, a]) {
      const t = road([['flat', 12], ['gate', {}], ['on', 'dirt'], ['flat', 2], ['climb', h, a], ['flat', 14]]), kg = load.reduce((m, k) => m + G.CARGO[k].mass, 0);
      return `${pad(kg + ' kg', 7)} ${pad(h + ' m', 5)} ${a}°  ` + ['petrol', 'turbo', 'electric', 'diesel'].map((e) => {
        const list = []; for (const length of [1, 3]) for (const w of [0, 1, 2, 3, 4]) { const b = B({ engine: e, energy: STORES[e][0], length, wheelF: w, wheelR: w, bed: 2, clearance: w > 2 ? 2 : 1 }); if (ok(b)) list.push(b); }
        const none = share(t, list, load, {}), all = share(t, list, load, ALL); return pad(`${e} ${none.n} > ${all.n}/${all.of} ${Object.keys(all.why).join(',')}`, 30);
      }).join('');
    },
  },
  big: {
    head: 'big: 600 kg on big wheels (step 3 | step 4), four lengths, a hill from a gate, no upgrades > all upgrades',
    rows() { const out = []; for (const h of [7, 14, 20]) for (const a of [15, 18, 20, 22, 24]) out.push([h, a]); return out; },
    row([h, a]) {
      const t = road([['flat', 12], ['gate', {}], ['on', 'dirt'], ['flat', 2], ['climb', h, a], ['flat', 14]]), load = ['bell', 'anvil', 'crate', 'crate'];
      return `${pad(h + ' m', 5)} ${a}°  ` + ['petrol', 'turbo', 'electric', 'diesel'].map((e) => pad(e + ' ' + [3, 4].map((w) => {
        const list = [1, 2, 3, 4].map((length) => B({ engine: e, energy: STORES[e][0], length, wheelF: w, wheelR: w, bed: 2, clearance: 2 })).filter(ok);
        return share(t, list, load, {}).n + ' > ' + share(t, list, load, ALL).n + '/' + list.length;
      }).join(' | '), 30)).join('');
    },
  },
  slick: {
    head: 'slick: machines that get up an icy hill from a gate, of nine shapes with the turbo and nine with the electric engine, no upgrades > all upgrades',
    rows() { const out = []; for (const h of [5, 7, 9]) for (const a of [25, 30, 33, 36, 40]) out.push([h, a]); return out; },
    row([h, a]) {
      const t = road([['flat', 12], ['gate', {}], ['on', 'ice'], ['flat', 1.5], ['climb', h, a], ['on', 'snow'], ['flat', 14]]);
      const list = (o) => { const out = []; for (const e of ['turbo', 'electric']) for (const length of [0, 2, 4]) for (const w of [1, 2, 3]) { const b = B({ engine: e, energy: STORES[e][0], length, wheelF: w, wheelR: w, clearance: w > 2 ? 2 : 1, ...o }); if (ok(b)) out.push(b); } return out; };
      const c = (name, o) => { const l = list(o), none = share(t, l, ['crate', 'crate'], {}), all = share(t, l, ['crate', 'crate'], ALL); return pad(`${name} ${none.n} > ${all.n}/${all.of} ${Object.keys(all.why).join(',')}`, 34); };
      return `${h} m at ${a}°  ` + c('studs', { gear: 'studs' }) + ['tracks', 'sticky', 'plain'].map((gear) => c(gear + '+booster', { gear, gadget: 'booster' })).join('');
    },
  },
};

if (!isMainThread) parentPort.on('message', ([table, i]) => parentPort.postMessage([i, TABLES[table].row(TABLES[table].rows()[i])]));
else (async () => {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, jobs = +arg('jobs', 3), only = arg('only', ''), want = process.argv.slice(2).filter((a) => TABLES[a]);
  const workers = Array.from({ length: jobs }, () => new Worker(__filename));
  for (const name of want.length ? want : Object.keys(TABLES)) {
    const rows = TABLES[name].rows(), todo = rows.map((r, i) => i).filter((i) => !only || JSON.stringify(rows[i]).includes(only)), out = {}; let next = 0, shown = 0;
    console.log(TABLES[name].head);
    await Promise.all(workers.map((w) => new Promise((done) => {
      const give = () => { if (next >= todo.length) { w.removeAllListeners('message'); done(); } else w.postMessage([name, todo[next++]]); };
      w.on('message', ([i, line]) => { out[i] = line; while (shown < todo.length && out[todo[shown]] !== undefined) console.log('  ' + out[todo[shown++]]); give(); }); give();
    })));
  }
  for (const w of workers) w.terminate();
})();
