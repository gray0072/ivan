'use strict';

// Hill Courier — the special delivery: makes a road out of a short recipe, the same road for the same recipe on every device. A recipe names a
// region, two or three questions ("asks": a bog, a beam, a scale …), the customer, the level and a seed. No Date and no chance in here: the page gives
// the day (core/daily.js), and only recipes that tools/special-check.js has driven are used (data/special-roads.js). The answer (`needs`, as in
// data/tracks/) is made together with the road. Words and customers are in data/special.js.
//
// A recipe: { region, asks: ['bog', 'light640'], third: 'ice' | null (only on level 3), who, level: 1..3, seed, par }. A number behind an ask is its limit (kg).
// The layout: a soft start, a question, a mailbox, something soft in the style of the region, the next question, … a soft end. Every question is a piece of road
// that was measured for the deliveries (spec/sim.md, "Pieces that ask for a part or a shape"); what lies between them every machine passes.

const Special = (() => {
  const BOG = { valley: 1, forest: 1, snow: 1, summit: 1 }, STONE = { canyon: 1, snow: 1, volcano: 1, summit: 1 }, ALL = null;
  const BASE = { valley: 'grass', forest: 'grass', canyon: 'dirt', snow: 'dirt', volcano: 'rock', summit: 'rock', moon: 'dirt' };
  // every ask: where it may stand (ALL: everywhere), what it needs, parts: what must be open for it, road(q, k): its pieces. q: { base, firm, h: level - 1, r(a, b) }, k: its limit
  const BIG = [{ wheels: [3, 4] }, { gear: ['tracks'] }];
  const ASKS = {
    bog: { where: BOG, parts: ['tracks'], needs: () => ({ gear: ['tracks'] }),
      road: (q) => [['sign', 'mark'], ['flat', 9], ['coins', 7, 24, 0.8], ['on', 'bog'], ['flat', 30 + 2 * q.h], ['on', q.base], ['flat', 9]] },
    beam: { where: ALL, parts: [], needs: () => ({ clearance: [0, 1] }),
      road: (q) => [['sign', 'low'], ['flat', 11], ['beam', 1.4], ['flat', 3], ['coins', 6, 13, 0.6], ['tunnel', 14 + 2 * q.h, 1.5, 5], ['flat', 9]] },
    stumps: { where: { valley: 1, forest: 1, canyon: 1, snow: 1, volcano: 1, summit: 1 }, parts: [], needs: () => ({ clearance: [3, 4] }),
      road: (q) => [['sign', 'bumps'], ['flat', 9], ['on', q.firm], ['stumps', 0.6, 14], ['on', q.base], ['flat', 9]] },
    salt: { where: { canyon: 1 }, parts: [], load: 'wet', needs: () => ({ clearance: [3, 4] }),
      road: () => [['sign', 'water'], ['flat', 12], ['on', 'rock'], ['fall', 1.1, 20], ['pool', 18, 0.05, -0.78], ['climb', 1.1, 20], ['on', 'dirt'], ['flat', 9]] },
    grid: { where: ALL, parts: [], needs: () => ({ any: BIG }),
      road: (q) => [['sign', 'bumps'], ['flat', 9], ['on', q.firm], ['grid', 0.5, q.moon ? 18 : 14], ['on', q.base], ['flat', 9]] },
    sand: { where: { canyon: 1 }, parts: [], needs: () => ({ any: BIG.concat([{ gadget: ['winch'] }]) }),
      road: () => [['sign', 'sand'], ['flat', 9], ['on', 'sand'], ['flat', 30], ['up', 30, 4], ['flat', 14], ['on', 'dirt'], ['flat', 9]] },
    lock: { where: ALL, parts: [], needs: () => ({ maxSize: 2.5 }),
      road: () => [['flat', 7], ['on', 'dirt'], ['gate', { len: 2.5 }], ['flat', 9]] },
    buttons: { where: ALL, parts: [], needs: () => ({ minSize: 3.1 }),
      road: () => [['flat', 7], ['on', 'dirt'], ['gate', { reach: 3.1 }], ['flat', 9]] },
    light: { where: ALL, parts: [], needs: (k, load) => ({ maxMass: k - load }),
      road: (q, k) => [['sign', 'weight'], ['flat', 7], ['gate', { max: k }], ['flat', 5], ['bridge', 13, 'rope', { sag: 0.5, depth: 9 }], ['flat', 9]] },
    thin: { where: { snow: 1 }, parts: [], needs: (k, load) => ({ maxMass: k - load }),
      road: (q, k) => [['sign', 'weight'], ['flat', 12], ['fork', { depth: 3.1, in: 30, out: 30 }, [['pool', 20, 0.3, -2.7]], [['planks', 32, { limit: k, ice: true }]]], ['flat', 9]] },
    heavy: { where: ALL, parts: ['diesel', 'tankL'], needs: (k, load) => ({ minMass: k - load }),
      road: (q, k) => (q.wind ? [['sign', 'wind'], ['flat', 7], ['gate', { min: k }], ['flat', 3], ['zone', 'wind', 44, -1100], ['climb', 4, 22], ['flat', 9], ['hill', 18, 1.6], ['flat', 9]] : [['sign', 'weight'], ['flat', 7], ['gate', { min: k }], ['flat', 9]]) },
    fence: { where: { valley: 1, forest: 1, canyon: 1, snow: 1, volcano: 1, summit: 1 }, parts: ['spring'], needs: () => ({ gadget: ['spring'] }),
      road: (q) => [['flat', 14], ['fence', 1.1], ['flat', 12]].concat(q.h > 1 ? [['coins', 4, 9, 0.8], ['flat', 4], ['fence', 1.1], ['flat', 12]] : []) },
    hook: { where: { valley: 1, forest: 1, canyon: 1, snow: 1, volcano: 1, summit: 1 }, parts: ['winch'], needs: () => ({ gadget: ['winch'] }),
      road: (q) => [['sign', 'up'], ['flat', 8], ['on', 'glaze'], ['flat', 1.5], ['climb', 10, 48], ['on', q.base], ['flat', 3.5], ['hook'], ['flat', 9]] },
    pull: { where: { valley: 1, forest: 1, canyon: 1, volcano: 1, summit: 1 }, parts: ['diesel'], load: 'bell', needs: () => ({ any: [{ engine: ['diesel'], wheels: [3, 4] }, { gear: ['tracks'] }, { gear: ['sticky'], wheels: [3, 4] }] }),
      road: (q) => [['flat', 7], ['on', 'dirt'], ['grid', 0.5], ['flat', 7], ['sign', 'up'], ['gate', {}], ['flat', 2], ['climb', 14, 24], ['on', q.base], ['flat', 9]] },
    gas: { where: { valley: 1, forest: 1, canyon: 1, snow: 1, volcano: 1 }, parts: ['electric'], needs: () => ({ engine: ['electric'] }),
      road: (q) => [['sign', 'tunnel'], ['flat', 7], ['on', q.firm], ['gate', {}], ['flat', 3], ['zone', 'dark', 42], ['zone', 'gas', 36], ['tunnel', 16, 2.1, 5], ['coins', 4, 12, 0.8], ['hill', 16, 1], ['flat', 8], ['on', q.base], ['flat', 7]] },
    wall: { where: STONE, parts: ['sticky'], needs: () => ({ gear: ['sticky'] }),
      road: (q) => [['on', 'rock'], ['flat', 6], ['sign', 'wall'], ['flat', 12], ['wall', 5.5 + 0.5 * q.h], ['coins', 4, 8, 0.8], ['flat', 9], ['on', q.base]] },
    ice: { where: { snow: 1, summit: 1 }, parts: ['studs'], needs: () => ({ gear: ['studs'] }),
      road: (q) => [['sign', 'ice'], ['flat', 7], ['gate', {}], ['on', 'ice'], ['flat', 1.5], ['climb', 9, 32], ['flat', 3], ['on', q.base], ['flat', 4], ['gate', {}], ['on', 'ice'], ['flat', 1.5], ['climb', 9, 32], ['flat', 3], ['on', q.base], ['flat', 9]] },
    river: { where: { valley: 1, forest: 1, canyon: 1, snow: 1 }, parts: ['floats'], needs: () => ({ gadget: ['floats'] }),
      road: () => [['sign', 'water'], ['flat', 14], ['fall', 2.4, 22], ['coins', 6, 26, 2.4], ['pool', 30, 0.4, -1.9], ['climb', 2.4, 22], ['flat', 9]] },
    mirror: { where: { snow: 1, summit: 1 }, parts: ['booster'], needs: () => ({ gadget: ['booster'] }),
      road: (q) => [['sign', 'gap'], ['flat', 9], ['gate', {}], ['flat', 3], ['on', 'glaze'], ['coins', 6, 26, 0.8], ['flat', 6], ['up', 16, 3], ['ramp', 7, 1.2, 0], ['gap', 8, 10], ['on', q.base], ['flat', 3], ['down', 18, 3.4], ['flat', 9]] },
    slide: { where: { summit: 1, snow: 1, canyon: 1 }, parts: ['wing'], needs: () => ({ gadget: ['wing', 'booster'] }),
      road: (q) => [['on', 'rock'], ['climb', 6, 22], ['flat', 9], ['climb', 5, 22], ['flat', 7], ['sign', 'gap'], ['flat', 7], ['gate', {}], ['on', 'glaze'], ['flat', 1], ['fall', 10, 38], ['flat', 2], ['ramp', 8, 1.7, 0], ['on', 'rock'], ['coins', 6, 15, 1, 0.8], ['gap', 16, 9], ['down', 14, 2], ['on', q.base], ['flat', 9]] },
    canyon: { where: { canyon: 1, volcano: 1 }, parts: ['turbo', 'fast'], needs: () => ({ engine: ['turbo'], any: [{ gear: ['fast'] }, { gear: ['plain'], wheels: [3, 4] }] }),
      road: (q) => [['sign', 'gap'], ['flat', 9], ['on', 'rock'], ['gate', {}], ['coins', 6, 26, 0.8], ['flat', 34], ['ramp', 8, 1.3, 0], ['gap', 17, 12], ['flat', 3], ['down', 16, 2], ['on', q.base], ['flat', 9]] }
  };
  const split = (ask) => { const m = /^([a-z]+)(\d*)$/.exec(ask); return [m[1], m[2] ? +m[2] : 0]; };
  const weigh = (cargo) => cargo.reduce((m, k) => m + CARGO[k].mass, 0);

  // ---------- two needs in one machine: the needs of both, or null when no machine can have them ----------
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  function join(a, b) {
    const out = Object.assign({}, a); let pair = null;
    for (const k in b) {
      if (!(k in out)) out[k] = b[k];
      else if (k === 'maxMass' || k === 'maxSize') out[k] = Math.min(out[k], b[k]);
      else if (k === 'minMass' || k === 'minSize') out[k] = Math.max(out[k], b[k]);
      else if (k === 'any') {                            // one of mine and one of yours: every pair that goes together, the simple ones first
        const both = []; for (const x of a.any) for (const y of b.any) { const j = join(x, y); if (j && !j.any && !both.some((q) => same(q, j))) both.push(j); }
        out.any = both.filter((x) => !both.some((y) => y !== x && Object.keys(y).length < Object.keys(x).length && Object.keys(y).every((q) => same(x[q], y[q]))));
        if (!out.any.length) return null;
      } else {
        const l = out[k].filter((v) => b[k].includes(v));
        if (l.length) out[k] = l;
        else if (k === 'gear' && out.gear.length === 1 && b.gear.length === 1) pair = { any: [{ gear: out.gear, spare: b.gear }, { gear: b.gear, spare: out.gear }] };      // two pairs of wheels, one of them in the bed
        else return null;
      }
    }
    if (pair) { delete out.gear; return join(out, pair); }
    // a third pair of wheels does not fit
    if (out.any && out.gear) { out.any = out.any.filter((x) => !x.spare || x.gear.concat(x.spare).some((g) => out.gear.includes(g))); if (!out.any.length) return null; }
    return out.minSize > out.maxSize || out.minMass > out.maxMass ? null : out;
  }
  // what a list of asks needs with this load on board
  function needs(asks, cargo) {
    let out = {};
    for (const a of asks) { const [id, k] = split(a); out = join(out, ASKS[id].needs(k, weigh(cargo))); if (!out) return null; }
    return out;
  }
  const open = (ask, region, parts) => { const a = ASKS[split(ask)[0]]; return (a.where === ALL || !!a.where[region]) && a.parts.every((p) => parts.includes(p)); };

  // ---------- what lies between the questions: a hill, a bump, something of the region; h: 0, 1, 2 ----------
  const SOFT = {
    any: [
      (r, h) => [['hill', r(22, 28), r(1.5, 2.1) + h * 0.3], ['flat', r(6, 9)]],
      (r, h) => [['waves', 2, r(11, 14), r(0.7, 0.9) + h * 0.08], ['flat', r(6, 8)]],
      (r, h) => [['down', r(18, 24), r(2.4, 3.4)], ['flat', r(6, 9)]],
      (r, h) => [['climb', r(2.6, 3.4) + h * 0.6, r(17, 19) + h], ['flat', r(7, 10)]],
      (r, h) => [['up', r(16, 22), r(2.2, 3)], ['flat', r(6, 8)], ['fall', r(2, 3), r(16, 18)], ['flat', r(6, 8)]]
    ],
    valley: [(r) => [['cow'], ['flat', 12]], (r, h) => [['on', 'dirt'], ['log', 0.12 + h * 0.02], ['flat', 9], ['on', 'grass']], (r) => [['dip', r(16, 20), r(1, 1.5)], ['flat', 7]]],
    forest: [(r, h) => [['on', 'mud'], ['flat', 5 + h], ['on', 'grass'], ['flat', 8]], (r) => [['bridge', r(10, 13), 'rope', { sag: 0.5, depth: 9 }], ['flat', 8]], (r, h) => [['on', 'dirt'], ['log', 0.12 + h * 0.03], ['flat', 9], ['on', 'grass']]],
    canyon: [(r, h) => [['on', 'rock'], ['boulder', r(0.15, 0.17) + h * 0.02], ['flat', 9], ['on', 'dirt']], (r, h) => [['on', 'sand'], ['flat', 5 + h], ['on', 'dirt'], ['flat', 8]], (r) => [['bridge', r(11, 14), 'rope', { sag: 0.5, depth: 11 }], ['flat', 8]]],
    snow: [(r, h) => [['on', 'snow'], ['flat', 6 + h], ['on', 'dirt'], ['flat', 8]], (r) => [['on', 'ice'], ['down', r(18, 24), r(2.4, 3.4)], ['flat', 5], ['on', 'dirt'], ['flat', 8]], (r) => [['cow'], ['flat', 12]]],
    volcano: [(r, h) => [['on', 'lava'], ['flat', 6 + h], ['on', 'rock'], ['flat', 7]], (r, h) => [['boulder', r(0.15, 0.17) + h * 0.02], ['flat', 9]], (r, h) => [['on', 'lava'], ['waves', 2, 9, 0.6], ['on', 'rock'], ['flat', 7]]],
    summit: [(r, h) => [['zone', 'wind', 26, -500 - h * 100], ['hill', r(22, 26), r(1.4, 1.9)], ['flat', 7]], (r) => [['bridge', r(12, 15), 'rope', { sag: 0.6, depth: 13 }], ['flat', 8]], (r, h) => [['on', 'grass'], ['dip', r(16, 20), r(1, 1.4)], ['flat', 7], ['on', 'rock']]],
    moon: [(r) => [['ramp', 8, r(0.8, 1), 0], ['coins', 5, 14, 1, 0.7], ['fall', 1, 20], ['flat', 14]], (r, h) => [['on', 'dust'], ['flat', 7 + h], ['on', 'dirt'], ['flat', 9]]]
  };

  // recipe -> the definition of a delivery, like those in data/tracks/, without a name and a number
  function make(o) {
    const R = TRACKS[o.region], rng = Utils.rng(o.seed * 7919 + Utils.hashText(o.region + o.asks.join()) + o.level), r = (a, b) => Math.round((a + rng() * (b - a)) * 10) / 10;
    const base = BASE[o.region], h = o.level - 1, asks = o.asks.concat(o.level > 2 && o.third ? [o.third] : []), want = needs(asks, o.cargo);
    const q = { base, firm: base === 'grass' ? 'dirt' : base, h, r, moon: o.region === 'moon', wind: o.region === 'summit' }, used = [], out = [['flat', r(14, 17)], ['coins', 5, 12, 0.8]];
    // the questions change places with the seed
    for (let i = asks.length - 1; i > 0; i--) { const k = Math.floor(rng() * (i + 1)); [asks[i], asks[k]] = [asks[k], asks[i]]; }
    // never the same filler twice in one road, a local one at least once
    const fill = (local) => {
      const own = SOFT[o.region], list = local ? own : own.concat(SOFT.any), free = list.filter((f) => !used.includes(f)), f = free[Math.floor(rng() * free.length)] || list[0];
      used.push(f); out.push(...f(r, h));
    };
    const coins = () => out.push(['coins', 4 + Math.floor(rng() * 2), 12, 0.8]);
    out.push(...SOFT.any[Math.floor(rng() * 2)](r, h));
    const short = asks.length < 3 && asks.every((a) => ['lock', 'buttons', 'beam', 'stumps', 'grid', 'heavy', 'fence'].includes(split(a)[0]));
    const long = asks.some((a) => split(a)[0] === 'slide');                     // the slide alone is half a road
    const swap = want && want.any && want.any.every((x) => x.spare);
    asks.forEach((a, i) => {
      const [id, k] = split(a);
      if (i === 0 && swap) out.push(['mailbox'], ['flat', 7]);              // who brought the wrong pair on the axles may change it before the first question
      out.push(...ASKS[id].road(q, k));
      if (i === asks.length - 1) return;
      out.push(['mailbox'], ['flat', 8]); coins();
      fill(i === 0);
      if (asks.length < 3 && !long) fill(false);
      if (short) fill(false);                                                // two small gates alone would make a road of 190 m
    });
    coins(); fill(false); if (h && asks.length < 3 && !long) fill(true);
    out.push(['flat', 14]);
    return { region: o.region, cargo: o.cargo, pieces: out, par: o.par || 60, event: null, opens: [], weather: R.weather, mat: base, cold: R.cold, dark: R.dark, hot: R.hot, gravity: R.gravity, airless: R.airless, needs: want, asks };
  }

  return { ASKS, BASE, make, needs, join, open, split, weigh };
})();
