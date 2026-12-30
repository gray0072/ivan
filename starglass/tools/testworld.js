'use strict';

// Starglass — a small world for the checks of the adventure: the mission t1 (40 × 40) and, only for what the game does not
// have yet, stand-ins: ground kinds, creatures, MapBuild and Battle (a strength formula with a seeded roll). Each stand-in
// steps back as soon as the real thing is loaded, so the same checks then run on the real rules.
//   const ctx = require('./testworld')();   ctx.standins → ['UNITS', …]   ctx.run('Turn.newGame({ mission: "t1" })')

const load = require('./sim-load');

const TERRAIN_T = `const TERRAIN = { snow: { cost: 2.5 }, meadow: { cost: 2 }, wood: { cost: 3 }, mountain: { block: true }, water: { block: true }, ice: { cost: 1.5 }, bog: { cost: 4 } };`;

// test creatures: figures of this file only, made for even fights at equal gold; the game's are in data/units.js
const UNITS_T = `const UNITS = (() => {
  const u = (people, tier, name, att, def, min, max, hp, speed, growth, gold, more = {}) => ({ people, tier, name, att, def, min, max, hp, speed, growth, cost: { gold }, abilities: [], ...more });
  return {
    t_o1: u('observatory', 1, 'Test lamp', 2, 2, 1, 3, 6, 4, 15, 45, { shots: 10, up: 't_o1b' }),   t_o1b: u('observatory', 1, 'Test lamp +', 3, 3, 2, 3, 7, 5, 15, 62, { shots: 14 }),
    t_o2: u('observatory', 2, 'Test kite', 4, 2, 2, 4, 9, 8, 10, 85, { fly: true, up: 't_o2b' }),   t_o2b: u('observatory', 2, 'Test kite +', 5, 3, 3, 4, 11, 9, 10, 115, { fly: true }),
    t_o3: u('observatory', 3, 'Test ram', 5, 7, 3, 5, 22, 5, 7, 165, { up: 't_o3b' }),              t_o3b: u('observatory', 3, 'Test ram +', 7, 8, 4, 6, 27, 6, 7, 220),
    t_o4: u('observatory', 4, 'Test gazer', 8, 6, 5, 8, 26, 5, 5, 290, { shots: 12 }),
    t_o5: u('observatory', 5, 'Test heron', 11, 8, 8, 13, 42, 9, 3, 540, { fly: true }),
    t_o6: u('observatory', 6, 'Test guard', 13, 15, 13, 19, 90, 5, 2, 980), t_o7: u('observatory', 7, 'Test whale', 17, 16, 28, 38, 190, 9, 1, 2300, { fly: true }),
    t_r1: u('regency', 1, 'Test page', 3, 2, 1, 2, 8, 6, 15, 45), t_r2: u('regency', 2, 'Test crow', 4, 3, 2, 4, 9, 8, 10, 85, { fly: true }),
    t_r3: u('regency', 3, 'Test seal', 5, 8, 3, 5, 23, 4, 7, 165), t_r4: u('regency', 4, 'Test fencer', 9, 6, 5, 8, 29, 8, 5, 290),
    t_r5: u('regency', 5, 'Test auditor', 10, 9, 8, 12, 40, 5, 3, 540, { shots: 12 }), t_r6: u('regency', 6, 'Test knight', 14, 13, 14, 20, 84, 8, 2, 980),
    t_r7: u('regency', 7, 'Test colossus', 18, 19, 27, 36, 210, 4, 1, 2300),
    t_m1: u('rootfolk', 1, 'Test hedgehog', 3, 4, 1, 3, 9, 4, 12, 60)
  };
})();`;

const MAPBUILD_T = `const MapBuild = { build(id) {
  const M = MISSIONS[id], kinds = Object.keys(TERRAIN), W = M.w, H = M.h, t = new Uint8Array(W * H).fill(Math.max(0, kinds.indexOf(M.base))), road = new Uint8Array(W * H), pass = new Uint8Array(W * H);
  const line = (pts, w, put) => { for (let k = 1; k < pts.length; k++) { const [ax, ay] = pts[k - 1], [bx, by] = pts[k], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)); for (let i = 0; i <= n; i++) { const x = Math.round(ax + (bx - ax) * i / n), y = Math.round(ay + (by - ay) * i / n); for (let dy = 0; dy < w; dy++) for (let dx = 0; dx < w; dx++) if (x + dx < W && y + dy < H) put((y + dy) * W + x + dx); } } };
  for (const s of M.strokes) {
    const k = kinds.indexOf(s.t);
    if (s.k === 'blob') for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (((x - s.at[0]) / s.r[0]) ** 2 + ((y - s.at[1]) / s.r[1]) ** 2 <= 1) t[y * W + x] = k;
    if (s.k === 'line') line(s.pts, s.w || 1, (i) => { t[i] = k; });
    if (s.k === 'road') line(s.pts, 1, (i) => { road[i] = 1; });
  }
  for (let i = 0; i < pass.length; i++) pass[i] = road[i] || !Object.values(TERRAIN)[t[i]].block ? 1 : 0;
  const layer = { t, road, pass, h: new Float32Array(W * H) };
  return { w: W, h: H, layers: M.layers === 2 ? [layer, { ...layer, road: new Uint8Array(W * H) }] : [layer], strokes: M.strokes };
} };`;

// the stronger army wins; what it loses follows from how close it was
const BATTLE_T = `const Battle = (() => {
  const might = (s, foe) => Army.power(s.army) * (s.hero ? 1 + 0.03 * s.hero.drill + 0.03 * s.hero.cover + 0.015 * s.hero.focus : 1) * (s.castle ? 1 + 0.12 * s.castle.walls : 1);
  const share = (weak, strong) => Math.min(1, Math.pow(weak / strong, 1.6));
  function part(army, k) {
    const left = [], lost = [];
    for (const s of army) if (s) { const gone = Math.min(s.n, Math.round(s.n * k)); if (s.n - gone) left.push({ u: s.u, n: s.n - gone }); if (gone) lost.push({ u: s.u, n: gone }); }
    return { left, lost };
  }
  return {
    create(d) { return deepCopy(d); },
    auto(B) {
      let a = might(B.att), d = might(B.def); const roll = 0.9 + 0.2 * hash2(B.seed | 0, B.seed >>> 9, 7);
      a *= roll;
      const att = a > d, w = part(att ? B.att.army : B.def.army, share(Math.min(a, d), Math.max(a, d)) * 0.8), l = part(att ? B.def.army : B.att.army, 1);
      return { winner: att ? 'att' : 'def', left: att ? { att: w.left, def: [] } : { att: [], def: w.left }, lost: att ? { att: w.lost, def: l.lost } : { att: l.lost, def: w.lost } };
    },
    estimate(a, d, x) { const r = might({ army: a, hero: x.attHero }) / Math.max(1, might({ army: d, hero: x.defHero, castle: x.castle })); return { word: r > 2 ? 'easy' : r > 1.25 ? 'fair' : r > 0.85 ? 'hard' : 'hopeless', lossShare: r > 1 ? share(1, r) * 0.8 : 1 }; }
  };
})();`;

// the test mission: a home valley in the south-west, a ridge with two gaps, the Regent's castle in the north-east
const MISSION_T = `MISSIONS.t1 = { id: 't1', name: 'Test valley', w: 40, h: 40, seed: 11, base: 'snow', sky: ['dawn', 'noon', 'noon', 'dawn', 'noon', 'eclipse', 'dawn'], par: [28, 40], heroes: 3,
  strokes: [
    { k: 'blob', t: 'meadow', at: [9, 30], r: [9, 7] }, { k: 'blob', t: 'wood', at: [6, 16], r: [5, 4] }, { k: 'blob', t: 'bog', at: [30, 30], r: [4, 3] }, { k: 'blob', t: 'ice', at: [22, 34], r: [4, 3] },
    { k: 'line', t: 'mountain', pts: [[0, 10], [9, 13]], w: 2 }, { k: 'line', t: 'mountain', pts: [[13, 12], [24, 25]], w: 2 }, { k: 'line', t: 'mountain', pts: [[28, 28], [39, 38]], w: 2 },
    { k: 'road', pts: [[8, 31], [11, 26], [11, 13], [18, 9], [31, 8]] }, { k: 'road', pts: [[11, 26], [26, 27], [32, 18], [31, 8]] } ],
  things: [
    { t: 'castle', id: 'home', name: 'Test Height', side: 'you', x: 8, y: 31, built: ['hall1', 'home1', 'home2', 'tavern'], garrison: [[1, 10]] },
    { t: 'castle', id: 'dusk', name: 'Test Dusk', side: 'regent', x: 31, y: 8, built: ['hall1', 'home1', 'home2', 'wall1'], garrison: [[1, 45], [2, 22], [3, 11]] },
    { t: 'working', id: 'saw', res: 'timber', x: 4, y: 27 }, { t: 'working', id: 'pit', res: 'stone', x: 15, y: 34, guard: [['t_m1', 9]] }, { t: 'working', id: 'glass', res: 'glass', x: 17, y: 29, guard: [['t_r1', 16]] },
    { t: 'working', id: 'mint', res: 'gold', x: 21, y: 14, guard: [['t_r3', 14]] }, { t: 'working', id: 'copper', res: 'copper', x: 5, y: 21, guard: [['t_r2', 14]] },
    { t: 'working', id: 'saw2', res: 'timber', x: 36, y: 11, owner: 'regent' }, { t: 'working', id: 'pit2', res: 'stone', x: 27, y: 4 }, { t: 'working', id: 'sieve', res: 'stardust', x: 35, y: 22, guard: [['t_m1', 24]] },
    { t: 'pile', res: 'gold', x: 12, y: 32 }, { t: 'pile', res: 'timber', x: 5, y: 33 }, { t: 'pile', res: 'stone', x: 13, y: 28 }, { t: 'pile', res: 'glass', x: 2, y: 24 }, { t: 'pile', res: 'copper', x: 9, y: 18 },
    { t: 'pile', res: 'gold', x: 25, y: 11 }, { t: 'pile', res: 'timber', x: 34, y: 6 }, { t: 'pile', res: 'stone', x: 30, y: 14 }, { t: 'pile', res: 'gold', x: 37, y: 26 }, { t: 'pile', res: 'frostsalt', x: 23, y: 35 },
    { t: 'chest', x: 3, y: 30 }, { t: 'chest', x: 19, y: 32 }, { t: 'chest', x: 14, y: 20 }, { t: 'chest', x: 28, y: 16 }, { t: 'chest', x: 37, y: 4 }, { t: 'chest', x: 33, y: 33 },
    { t: 'artifact', artifact: 'spanner', x: 7, y: 24, guard: [['t_m1', 12]] }, { t: 'artifact', artifact: 'potlid', x: 24, y: 6, guard: [['t_r4', 6]] },
    { t: 'dwelling', unit: 't_m1', x: 3, y: 17 }, { t: 'tower', x: 16, y: 22 }, { t: 'shrine', spell: 'kindle', x: 20, y: 36 }, { t: 'workshop', x: 22, y: 20 }, { t: 'well', x: 10, y: 22 }, { t: 'sign', text: 'North: the ridge.', x: 12, y: 24 },
    { t: 'keeper', id: 'keeper', army: [[3, 6]], x: 12, y: 16 },
    { t: 'guard', id: 'gapW', x: 11, y: 12, guard: [['t_r1', 30], ['t_r2', 12]] }, { t: 'guard', id: 'gapE', x: 26, y: 27, guard: [['t_r3', 16], ['t_r1', 20]] } ],
  start: { hero: 'ilva', x: 9, y: 33, stock: { gold: 6000, timber: 10, stone: 10, glass: 3, copper: 3, stardust: 3, frostsalt: 3 } },
  regent: { stock: { gold: 3000, timber: 8, stone: 8, glass: 3, copper: 3, stardust: 3, frostsalt: 3 }, max: 2, captains: [{ who: 'rusk', x: 30, y: 10 }] },
  script: [] };`;

module.exports = function testworld() {
  const ctx = load();
  ctx.standins = [];
  const need = (name, code) => { if (ctx.run('typeof ' + name) === 'undefined') { ctx.run(code); ctx.standins.push(name); } };
  need('TERRAIN', TERRAIN_T); need('UNITS', UNITS_T); need('MapBuild', MAPBUILD_T); need('Battle', BATTLE_T);
  let mission = MISSION_T;
  // with the real creatures the test names become the real ones of the same people and tier
  if (!ctx.standins.includes('UNITS')) {
    const real = (side, tier) => ctx.run(`Army.unitOf('${side}', ${tier})`);
    mission = mission.replace(/'t_r(\d)'/g, (m, t) => `'${real('regent', +t)}'`).replace(/'t_m1'/g, `'${real('you', 1)}'`);
  }
  // the real ground: its own names of the kinds, and a footprint for the test's keeper
  if (!ctx.standins.includes('TERRAIN')) mission = mission.replace(/'meadow'/g, `'${ctx.run("TERRAIN.meadow ? 'meadow' : 'heath'")}'`);
  ctx.run("if (typeof OBJECTS !== 'undefined' && !OBJECTS.keeper) OBJECTS.keeper = { name: 'Keeper', block: [], clear: 0.4, size: [1, 1] };");
  ctx.run(mission);
  // a bigger open field with random rocks for the way-finding checks: MISSIONS.big (128 × 128 × 2)
  const soft = ctx.run("TERRAIN.meadow ? 'meadow' : 'heath'");
  ctx.run(`MISSIONS.big = { id: 'big', name: 'Big', w: 128, h: 128, layers: 2, seed: 3, base: 'snow', strokes: Array.from({ length: 260 }, (_, i) => ({ k: 'blob', t: ['mountain', 'wood', 'bog', '${soft}', 'ice'][i % 5], at: [Math.floor(hash2(i, 1) * 128), Math.floor(hash2(i, 2) * 128)], r: [1 + Math.floor(hash2(i, 3) * 5), 1 + Math.floor(hash2(i, 4) * 5)] })).concat([{ k: 'road', pts: [[4, 4], [60, 70], [120, 120]] }, { k: 'blob', t: '${soft}', at: [4, 4], r: [3, 3] }]),
    things: [{ t: 'castle', id: 'a', side: 'you', x: 4, y: 4 }, { t: 'castle', id: 'b', side: 'regent', x: 120, y: 120, built: ['hall1', 'home1', 'home2', 'tavern'] }], start: { hero: 'ilva', at: [6, 5], stock: { gold: 5000 } }, regent: { stock: { gold: 9000 }, max: 3, captains: [{ who: 'rusk', at: [118, 123] }, { who: 'crane', at: [121, 122] }, { who: 'thole', at: [116, 121] }] }, script: [] };`);
  return ctx;
};
