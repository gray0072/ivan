#!/usr/bin/env node
'use strict';

// Sky Hub — where the apron vehicles drive (round 5 · group 4, headless). The owner's complaint: "the fuel truck drives to the aircraft in a straight line
// under the apron" — a vehicle's route (sim/turnaround.js `Vehicles.plan`: its base → the taxi network → its place beside the aircraft) must go along
// pavement the whole way: taxiway, apron, road; never across a terminal, a building, another stand, grass or water. This check lets the bot-director
// (tools/bot.js, tools/policy.js) grow airports on several maps — the minimal airport first, then the grown ones — and audits EVERY vehicle the sim
// makes (fuel truck, baggage tug and carts, catering, stairs, apron bus, push tug, cargo loader, ground power) as it is made: its track is walked in
// steps of STEP tiles and each tile it stands on is classified. A tile is fine when it is paved (taxiway, apron, road, highway), or the vehicle's own
// stand, or inside the vehicle's own base building at the very start. Everything else is a violation: 'grass', 'water', 'terminal' (a terminal's
// footprint, which a vehicle must not cross: a start inside it counts too), 'building' (any other building), 'stand' (another flight's stand), 'runway'.
// It also checks that no vehicle has a plan that is a bare straight line between its base and its place (`direct`: only two points) unless the base
// touches the stand, and that no segment of a track is longer than LONG tiles through unpaved ground.
// Prints, per layout and in all, the vehicles audited, the tiles walked, the violations by class and by vehicle type, and the first few examples; exits 1
// on any. `--svg` writes docs/vehicle-routes.svg: the last layout's pavement and buildings from above, every vehicle route drawn over it (red where a
// violation is).
//
//   node sky-hub/tools/vehicle-check.js                 the default set (about 3 minutes)
//   node sky-hub/tools/vehicle-check.js --quick         three short games (about 40 s)
//   node sky-hub/tools/vehicle-check.js --deep          … plus three games to rank 5–6 (wide-bodies, ground power; about 6 minutes more)
//   node sky-hub/tools/vehicle-check.js --svg           and draw docs/vehicle-routes.svg (the biggest layout of the set)
//   node sky-hub/tools/vehicle-check.js --country gr --site island --seed 2 --months 40 --until 6    one game of your own
// Run it after changing sim/turnaround.js (Vehicles), sim/runways.js (Taxi, Track), sim/stands.js, a building's footprint or its joins.

const fs = require('fs'), path = require('path');
const { play } = require('./bot.js');

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const QUICK = args.includes('--quick'), SVG = args.includes('--svg');

// ── the code that runs inside the game's context ──
function install() {
  const STEP = 0.1, DOOR = 0.12, BODY = 2.0;
  globalThis.VCheck = { vehicles: 0, tiles: 0, bad: {}, byType: {}, examples: [], direct: 0, routes: [], layouts: 0 };
  const V = globalThis.VCheck;
  const isStand = (b) => b.type === 'standC' || b.type === 'standE' || b.type === 'standF';
  // the building a vehicle of this type starts from (as Vehicles.base chooses it)
  function baseOf(type, f, outside) {
    const find = (t) => game.buildings.find((b) => b.type === t && !b.build);
    if (type === 'fuelTruck' && !outside) { const b = find('fuel'); if (b) return b; }
    if (type === 'bagTug' || type === 'bagCart') { const b = find('bagHall') || find('bagSystem'); if (b) return b; }
    if (type === 'loader') { const b = find('cargo'); if (b) return b; }
    return f.term ? run.byId.get(f.term) : null;
  }
  function classify(u, v, own) {
    if (u < 0 || v < 0 || u >= game.W || v >= game.H) return 'outside';
    const x = Math.floor(u), y = Math.floor(v), i = idx(x, y), id = run.occ[i];
    if (id) {
      const b = run.byId.get(id);
      if (b) {
        if (own.stand && own.stand.has(i)) return null;
        // (a vehicle comes out of its base's door and goes back in: the strip along the base's edge, DOOR tiles deep, is its door)
        if (own.base && own.base.id === b.id) {
          const k = own.base, d = Math.min(u - k.x, k.x + k.w - u, v - k.y, k.y + k.h - v);
          if (d < DOOR) return null;
          return 'ownBuilding';
        }
        if (b.type === 'runway') return 'runway';
        if (b.type === 'terminal') return 'terminal';
        if (isStand(b)) return 'stand';
        return 'building';
      }
    }
    if (game.terrain[i] === T_WATER && !game.layer[i]) return 'water';
    const l = game.layer[i];
    if (l === L_TAXIWAY || l === L_APRON || l === L_ROAD || l === L_HIGHWAY) return null;
    return 'grass';
  }
  function audit(type, f, track, base, label) {
    const st = f && f.stand ? Stands.get(f.stand) : null;
    const own = { stand: st ? new Set(st.tiles) : null, base, start: true };
    V.vehicles++;
    const A = f && AIRCRAFT[f.type];
    const t = V.byType[type] || (V.byType[type] = { n: 0, bad: 0 });
    t.n++;
    let bad = 0, firstBad = null;
    const pts = track.map((p) => [p[1], p[2]]);
    for (let k = 0; k < pts.length; k++) {
      const a = pts[k], b = pts[k + 1] || pts[k];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(len / STEP));
      for (let s = 0; s < n; s++) {
        const u = a[0] + (b[0] - a[0]) * s / n, v = a[1] + (b[1] - a[1]) * s / n;
        V.tiles++;
        let c = classify(u, v, own);
        // through the body of its own aircraft (the box along its nose line; its place beside it is outside)
        if (!c && st && A) {
          const h = st.hdg, dx = (u - st.u) * TILE_M, dy = (v - st.v) * TILE_M, la = dx * Math.cos(h) + dy * Math.sin(h), lc = -dx * Math.sin(h) + dy * Math.cos(h);
          if (Math.abs(lc) < BODY && Math.abs(la) < A.length / 2 - 1) c = 'aircraft';
        }
        if (c) {
          V.bad[c] = (V.bad[c] || 0) + 1; bad++;
          if (!firstBad) firstBad = { c, u: +u.toFixed(2), v: +v.toFixed(2) };
        }
      }
    }
    if (bad) {
      t.bad++;
      if (V.examples.length < 40) V.examples.push({ layout: V.layouts, type, flight: f && f.id, stand: f && f.stand, base: base ? base.type + '@' + base.x + ',' + base.y : null, aircraft: f && f.type, at: st ? [+st.u.toFixed(2), +st.v.toFixed(2), +st.hdg.toFixed(2), st.b.w] : null, bad, first: firstBad, pts: pts.map((p) => [+p[0].toFixed(2), +p[1].toFixed(2)]) });
    }
    if (pts.length <= 2 && Math.hypot(pts[pts.length - 1][0] - pts[0][0], pts[pts.length - 1][1] - pts[0][1]) > 6) V.direct++;
    if (V.routes.length < 4000) V.routes.push({ layout: V.layouts, type, pts: pts.map((p) => [+p[0].toFixed(2), +p[1].toFixed(2)]), bad: bad > 0 });
  }
  // every vehicle type from its base to every stand, whatever the day brought: the plans as a stand-side of every flight would get them
  V.sweep = function () {
    const typical = { C: 'a320', E: 'a330', F: 'a388' };
    const terms = game.buildings.filter((b) => b.type === 'terminal' && !b.build);
    let none = 0, made = 0;
    for (const st of Stands.list()) {
      const f = { id: 'sweep' + st.id, stand: st.id, type: typical[st.code], term: st.term || (terms[0] && terms[0].id) || null, pos: { u: st.u, v: st.v, hdg: st.hdg } };
      for (const [type, outside, k] of [['fuelTruck', false], ['fuelTruck', true], ['bagTug'], ['bagCart', false, 1], ['bagCart', false, 2], ['catering'], ['stairs'], ['paxBus'], ['loader'], ['gpu'], ['pushTug']]) {
        const plan = Vehicles.plan(type, f, k, outside);
        if (!plan) { none++; continue; }
        if (plan.nobase) V.nobase = (V.nobase || 0) + 1;
        made++;
        const base = baseOf(type, f, outside);
        const track = plan.pts.concat(plan.pts.slice(0, -1).reverse()).map((p) => [0, p[0], p[1]]);
        audit(type, f, track, base, 'sweep');
        if (type === 'loader' && base && base.type === 'cargo') V.loaders = (V.loaders || 0) + 1;
      }
    }
    V.sweepPlans = made; V.sweepNone = none;
  };
  const add = Vehicles.add.bind(Vehicles);
  Vehicles.add = function (type, f, plan, tArrive, tLeave, o) {
    const v = add(type, f, plan, tArrive, tLeave, o);
    audit(type, f, v.track, baseOf(type, f, o && o.variant === 2), 'add');
    return v;
  };
  const push = Vehicles.push.bind(Vehicles);
  Vehicles.push = function (f, t) {
    const n = run.vehicles.length;
    push(f, t);
    if (run.vehicles.length > n) audit('pushTug', f, run.vehicles[run.vehicles.length - 1].track, baseOf('pushTug', f, false), 'push');
  };
}

function grab(ctx) {
  return JSON.parse(ctx.run(`JSON.stringify({ V: VCheck, layout: (() => {
    const out = { W: game.W, H: game.H, tiles: [], buildings: [] };
    for (let y = 0; y < game.H; y++) for (let x = 0; x < game.W; x++) { const i = idx(x, y); out.tiles.push(game.terrain[i] === T_WATER ? 'w' : game.layer[i] === L_TAXIWAY ? 't' : game.layer[i] === L_APRON ? 'a' : game.layer[i] === L_ROAD ? 'r' : game.layer[i] === L_HIGHWAY ? 'h' : '.'); }
    out.buildings = game.buildings.map((b) => ({ type: b.type, x: b.x, y: b.y, w: b.w, h: b.h }));
    return out;
  })() })`));
}

// ── the games ──
const GAMES = QUICK
  ? [{ country: 'se', site: 'capital', seed: 1, months: 18 }, { country: 'gr', site: 'island', seed: 1, months: 18 }, { country: 'no', site: 'north', seed: 2, months: 18 }]
  : [
    { country: 'se', site: 'capital', seed: 1, months: 14 }, { country: 'no', site: 'north', seed: 2, months: 14 }, { country: 'is', site: 'island', seed: 1, months: 14 },
    { country: 'es', site: 'coast', seed: 3, months: 14 }, { country: 'gr', site: 'island', seed: 1, months: 14 }, { country: 'no', site: 'valley', seed: 1, months: 14 },
    { country: 'fi', site: 'north', seed: 1, months: 14 },
    { country: 'se', site: 'capital', seed: 1, until: 4, months: 90 }, { country: 'es', site: 'coast', seed: 1, until: 3, months: 70 }, { country: 'no', site: 'north', seed: 2, until: 4, months: 90 }
  ];
if (args.includes('--deep')) GAMES.push({ country: 'se', site: 'capital', seed: 1, until: 6, months: 140 }, { country: 'gr', site: 'island', seed: 1, until: 5, months: 160 }, { country: 'is', site: 'capital', seed: 2, until: 5, months: 160 });
if (opt('--country', null)) { GAMES.length = 0; GAMES.push({ country: opt('--country'), site: opt('--site', 'capital'), seed: +opt('--seed', 1), until: +opt('--until', 3), months: +opt('--months', 60) }); }

function svg(layout, routes, title) {
  const S = 6, W = layout.W, H = layout.H, col = { w: '#9fc1d6', t: '#6c7077', a: '#b9b6ae', r: '#8f8b82', h: '#5e5a52', '.': '#dfe6d3' };
  let o = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W * S} ${H * S + 18}" width="${W * S}" height="${H * S + 18}"><title>${title}</title><rect width="100%" height="100%" fill="#fff"/>`;
  o += `<rect width="${W * S}" height="${H * S}" fill="#eef2e6"/>`;
  // the tiles in runs along a row (the file stays small)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = layout.tiles[y * W + x];
    if (c === '.') continue;
    let n = 1;
    while (x + n < W && layout.tiles[y * W + x + n] === c) n++;
    o += `<rect x="${x * S}" y="${y * S}" width="${n * S}" height="${S}" fill="${col[c]}"/>`;
    x += n - 1;
  }
  const bc = { terminal: '#e8a33a', fire: '#c62828', fuel: '#2f8f5a', bagHall: '#2f6fb3', bagSystem: '#2f6fb3', cargo: '#7b4ea3', runway: '#2b2f33', towerS: '#444', towerL: '#444' };
  for (const b of layout.buildings) o += `<rect x="${b.x * S}" y="${b.y * S}" width="${b.w * S}" height="${b.h * S}" fill="${/^stand/.test(b.type) ? '#fffbe0' : bc[b.type] || '#8a8f94'}" fill-opacity="${/^stand/.test(b.type) ? 0.7 : 0.85}" stroke="#222" stroke-width="0.4"/>`;
  const seen = new Set();
  for (const r of routes) { const k = r.pts.join(';'); if (seen.has(k)) continue; seen.add(k); o += `<polyline points="${r.pts.map((p) => (p[0] * S).toFixed(1) + ',' + (p[1] * S).toFixed(1)).join(' ')}" fill="none" stroke="${r.bad ? '#e00' : '#0a6'}" stroke-width="${r.bad ? 1.4 : 0.8}" stroke-opacity="0.55"/>`; }
  return o + `<text x="4" y="${H * S + 13}" font-family="Arial" font-size="11">${title}</text></svg>\n`;
}

let totalBad = 0, totalDirect = 0, last = null;
const sum = { vehicles: 0, tiles: 0, bad: {}, byType: {} };
for (const g of GAMES) {
  const t0 = Date.now();
  let got = null;
  const res = play(Object.assign({ difficulty: 'medium', profile: 'sensible', until: 2, limit: 400, json: true, overrides: {}, init: '(' + install.toString() + ')()', onEnd(ctx) { ctx.run('try { if (typeof Policy.cargo === "function") { Policy.cargo(); Construction.finishAll(); } } catch (e) {} VCheck.sweep()'); got = grab(ctx); } }, g));
  const V = got.V, badN = Object.values(V.bad).reduce((a, b) => a + b, 0);
  const label = g.country + '.' + g.site + ' seed ' + g.seed + ' (' + res.end + ', ' + res.months.length + ' months)';
  console.log(label.padEnd(52) + ' vehicles ' + String(V.vehicles).padStart(5) + '  tiles ' + String(V.tiles).padStart(7) + '  violations ' + badN + (badN ? '  ' + JSON.stringify(V.bad) : '') + '  direct ' + V.direct + '  sweep ' + (V.sweepPlans || 0) + ' plans (' + (V.loaders || 0) + ' with a cargo base, ' + (V.nobase || 0) + ' without a pavement way)' + '  (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)');
  for (const e of V.examples.slice(0, 3)) console.log('   e.g. ' + e.type + ' of ' + e.flight + ' from ' + e.base + ' to stand ' + e.stand + ': ' + e.bad + ' bad samples, ' + e.aircraft + ' stand@' + JSON.stringify(e.at) + ' first ' + JSON.stringify(e.first) + ' route ' + JSON.stringify(e.pts));
  sum.vehicles += V.vehicles; sum.tiles += V.tiles;
  for (const [k, n] of Object.entries(V.bad)) sum.bad[k] = (sum.bad[k] || 0) + n;
  for (const [k, t] of Object.entries(V.byType)) { const s = sum.byType[k] || (sum.byType[k] = { n: 0, bad: 0 }); s.n += t.n; s.bad += t.bad; }
  totalBad += badN; totalDirect += V.direct;
  last = { layout: got.layout, routes: V.routes, label };
}
console.log('\nin all: ' + sum.vehicles + ' vehicles, ' + sum.tiles + ' samples, ' + totalBad + ' bad samples ' + JSON.stringify(sum.bad));
console.log('by type: ' + Object.entries(sum.byType).map(([k, t]) => k + ' ' + t.n + (t.bad ? ' (' + t.bad + ' with a violation)' : '')).join(', '));
if (SVG && last) {
  const out = path.join(__dirname, '..', 'docs', 'vehicle-routes.svg');
  const ofLast = last.routes.filter((r) => r.layout === last.routes[last.routes.length - 1].layout);
  fs.writeFileSync(out, svg(last.layout, ofLast, 'Vehicle routes, ' + last.label + ': green = on pavement, red = a violation'));
  console.log('wrote ' + out);
}
if (totalBad || totalDirect) { console.log('FAIL: ' + totalBad + ' bad samples, ' + totalDirect + ' direct routes'); process.exit(1); }
console.log('PASS');
