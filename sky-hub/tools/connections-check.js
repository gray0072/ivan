#!/usr/bin/env node
'use strict';

// Sky Hub — the connections check (round 5 · group 3), headless: every building that joins a taxiway, an apron or a road
// (BUILDINGS[type].joins, sim/facing.js) on each of its four sides (tools/connections-cases.js: 17 types × 4 turns, the
// terminal included). For each case it builds the airport round it on a cleared map — a runway at the top, a highway at the
// bottom, the building, the pavement on the side its joins name and a taxiway / road path from there to the runway / the
// highway — and asserts:
//   · the building stands (Actions.place with its turn) and its card has no warning (needsWarnings: the taxiway reaches a
//     runway, the road the highway, the apron is in front) — the sim's connectivity;
//   · the join is in the data: Facing.padLinks of the pavement's first tile holds the side of the building (the stub the map
//     draws into the building; render/airport.js reads nothing else — tools/connections-shots.js reads the pixels), a terminal
//     is joined by a road on its road side only (not by one beside its airside), and an apron pavement touches the front;
//   · Facing.best turns the building to that pavement whatever turn the player held (the ghost's auto-turn);
//   · stands: in front of a terminal's middle, edge and corner they all face it (Stands.nose), beside its flank or road side
//     they are refused with the reason, an apron tile on the road side too; a flank apron tile is fine;
//   · an old save: a fuel farm without `dir` is turned to the taxiway it touches (Facing.migrate).
// Prints each failed check and a count; exits 1 on any failure.
//
//   node sky-hub/tools/connections-check.js
// Run it after changing data/buildings.js' joins, sim/facing.js, sim/placement.js' checks or render/airport.js' joins.

const fs = require('fs'), path = require('path');
const { load } = require('./sim-files');
const ctx = load({ minimal: true });
require('vm').runInContext(fs.readFileSync(path.join(__dirname, 'connections-cases.js'), 'utf8'), ctx, { filename: 'tools/connections-cases.js' });

function inContext() {
  const results = [];
  const check = (name, cond, detail) => results.push({ name, ok: !!cond, detail: cond ? '' : (detail === undefined ? '' : JSON.stringify(detail)) });
  I18N.set('en', false);
  newGame({ country: 'se', site: 'capital', seed: 3, difficulty: 'medium' });
  Month.setSpeed(2);

  // a path of free tiles from (sx, sy) to a tile where `goal(x, y)` holds, round the building; laid as `layer`
  const bfs = (sx, sy, goal) => {
    const W = game.W, H = game.H, prev = new Map(), q = [[sx, sy]];
    prev.set(idx(sx, sy), -1);
    for (let h = 0; h < q.length; h++) {
      const [x, y] = q[h];
      if (goal(x, y)) { const out = []; for (let i = idx(x, y); i !== -1; i = prev.get(i)) out.push([i % W, Math.floor(i / W)]); return out.reverse(); }
      for (const [dx, dy] of SIDE_STEP) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || prev.has(idx(nx, ny))) continue;
        if (game.layer[idx(nx, ny)] !== L_NONE || run.occ[idx(nx, ny)]) continue;
        prev.set(idx(nx, ny), idx(x, y)); q.push([nx, ny]);
      }
    }
    return null;
  };
  const RW = { x: 60, y: 3 };      // the runway's centre tile: its tiles y = 3, x 42..77; its strip y 1..5
  const cases = ConnCases.list();
  check('the cases cover every building that joins', cases.length >= 17 * 4 - 4, cases.length);

  for (const c of cases) {
    ConnCases.prepare();
    for (let x = 0; x < game.W; x++) game.layer[idx(x, game.H - 3)] = L_HIGHWAY;
    const rw = Actions.place('runway1800', { x: RW.x, y: RW.y, axis: 'x' });
    check(c.id + ': the test runway stands', rw.ok, rw.reason);
    const cell = ConnCases.size(c), L = ConnCases.layout(c, 50, 20);
    check(c.id + ': stands', L.ok, L.reason);
    if (!L.ok) continue;
    const b = L.b, fp = { x: b.x, y: b.y, w: b.w, h: b.h };
    // the network: from the last pavement tile to the runway (taxiway) or to the highway (road)
    for (const p of L.pave) {
      const last = p.tiles[p.tiles.length - 1];
      const layer = p.kind === 'road' ? L_ROAD : L_TAXIWAY;
      const goal = p.kind === 'road' ? (x, y) => y === game.H - 4 : (x, y) => y === 4 && x >= 42 && x <= 77;
      const path = bfs(last[0], last[1], goal);
      check(c.id + ': a ' + p.kind + ' path from side ' + p.side + ' is found', !!path);
      if (path) for (const [x, y] of path.slice(1)) game.layer[idx(x, y)] = layer;
    }
    run.linksDirty = true;
    const warn = needsWarnings(c.type, fp, b.dir, b);
    check(c.id + ': nothing missing (the taxiway reaches a runway, the road the highway)', !warn.length, warn);
    // the joins in the data
    for (const p of L.pave) {
      const t0 = p.tiles[0], toward = SIDE_STEP[(p.side + 2) % 4];
      if (p.kind === 'apron') {
        check(c.id + ': the apron touches side ' + p.side, Facing.count(fp, p.side, 'apron') > 0);
        continue;
      }
      const links = Facing.padLinks(t0[0], t0[1]);
      check(c.id + ': the ' + p.kind + ' tile at side ' + p.side + ' joins the building (padLinks)', links.some(([dx, dy]) => dx === toward[0] && dy === toward[1]), links);
    }
    // the ghost's auto-turn: whatever turn the player held, the front goes to the pavement
    if (Facing.fronted(c.type) || c.type === 'terminal') {
      ConnCases.prepare();
      const P2 = ConnCases.layout(c, 50, 20, { building: false }), cx = P2.fp.x + P2.fp.w / 2, cy = P2.fp.y + P2.fp.h / 2;
      const held = (c.dir + 1) % 4, best = Facing.best(c.type, c.kind, cx, cy, held);
      check(c.id + ': Facing.best turns it to the pavement', !!best && best.dir === c.dir, best && best.dir);
    }
    // a terminal: a road beside its airside does not join it (only the road side does)
    if (c.type === 'terminal') {
      const air = sideTiles(fp, b.dir)[1];
      const keep = game.layer[idx(air[0], air[1])];
      game.layer[idx(air[0], air[1])] = L_ROAD;
      const lk = Facing.padLinks(air[0], air[1]);
      check(c.id + ': a road beside the airside is not joined', lk.length === 0, lk);
      game.layer[idx(air[0], air[1])] = keep;
    }
  }

  // ── stands and aprons round a terminal ──
  for (let d = 0; d < 4; d++) {
    ConnCases.prepare();
    const tc = ConnCases.list().find((x) => x.type === 'terminal' && x.dir === d);
    const L = ConnCases.layout(tc, 50, 50, { pave: false }), fp = { x: L.b.x, y: L.b.y, w: L.b.w, h: L.b.h };
    const air = sideTiles(fp, d), land = sideTiles(fp, (d + 2) % 4), flankA = sideTiles(fp, (d + 1) % 4), flankB = sideTiles(fp, (d + 3) % 4);
    const step = SIDE_STEP[d];
    const apronAt = (x, y) => { game.layer[idx(x, y)] = L_APRON; };
    // the apron: a band two deep in front of the airside, wider than the plot by two tiles each side
    const along = d % 2 === 0 ? [1, 0] : [0, 1];
    for (let k = -2; k < air.length + 2; k++) for (let r = 0; r < 2; r++) apronAt(air[0][0] + along[0] * k + step[0] * r, air[0][1] + along[1] * k + step[1] * r);
    const at = (k) => [air[0][0] + along[0] * k, air[0][1] + along[1] * k];
    const tryStand = (name, [x, y], ok, reason) => {
      const r = placeCheck('standC', { x, y });
      check('terminal dir ' + d + ' · ' + name + (ok ? ' is allowed' : ' is refused'), r.ok === ok && (ok || r.reason === reason), [r.ok, r.reason]);
      if (ok && r.ok) {
        const pl = Actions.place('standC', { x, y });
        check('terminal dir ' + d + ' · ' + name + ' faces the terminal', pl.ok && Stands.nose(pl.b) === (d + 2) % 4, pl.ok && Stands.nose(pl.b));
      }
    };
    tryStand('a stand in front of the middle', at(Math.floor(air.length / 2)), true);
    // (round 8) a small terminal opens only the middle of its airside edge to contact stands: the ends wait for the large size; grown, they take one
    const tb = game.buildings.find((x) => x.type === 'terminal' && x.x === L.b.x && x.y === L.b.y), was = tb ? tb.size : 0;
    if (tb) { tb.size = 0; tb.build = null; }
    // (2026-12-20) the ends of the first row: a medium size opens them at a domestic terminal; at large they are the lanes between the gates
    const why = (pos) => (tb ? Terminal.standWhy(tb, [{ pos, d: 0 }], 'C') : '');
    tryStand('a stand at the near edge of a small terminal', at(0), false, why(0));
    tryStand('a stand at the far edge of a small terminal', at(air.length - 1), false, why(air.length - 1));
    if (tb) tb.size = 2;
    const lane = tr('A lane between the gates: the aircraft taxi here to the stands, keep it free');
    tryStand('a stand at the near edge of a large terminal (a lane)', at(0), false, lane);
    tryStand('a stand at the far edge of a large terminal (a lane)', at(air.length - 1), false, lane);
    if (tb) tb.size = was;
    tryStand('a stand off the corner (in front of nothing)', at(-1), true);
    tryStand('a stand off the far corner', at(air.length), true);
    // a stand beside the flank needs apron there
    const wrong = tr('Wrong side of the terminal: stands go on its plane side');
    for (const [nm, list] of [['the flank', flankA], ['the other flank', flankB], ['the road side', land]]) {
      const [x, y] = list[Math.floor(list.length / 2)];
      apronAt(x, y);
      tryStand('a stand on ' + nm, [x, y], false, wrong);
    }
    // an apron tile: on the road side refused, on the flank fine
    const ar = placeCheck('apron', { x0: land[0][0], y0: land[0][1], x1: land[0][0], y1: land[0][1] });
    check('terminal dir ' + d + ' · an apron tile on the road side is refused', !ar.ok && ar.reason === tr('The terminal\'s road side: the apron goes on its plane side'), [ar.ok, ar.reason]);
    const af = placeCheck('apron', { x0: flankA[0][0], y0: flankA[0][1], x1: flankA[0][0], y1: flankA[0][1] });
    check('terminal dir ' + d + ' · an apron tile on the flank is fine', af.ok, [af.reason]);
  }
  // the stand's nose with no terminal at all: away from the runway's side of the plot
  newGame({ country: 'se', site: 'capital', seed: 3, difficulty: 'medium' });
  check('no terminal yet: the nose points away from the runway side', Stands.nose({ x: 60, y: 60, w: 1, h: 1 }) === (Facing.plotFace() + 2) % 4);

  // ── an old save: the fuel farm without a turn ──
  ConnCases.prepare();
  const fc = ConnCases.list().find((x) => x.type === 'fuel' && x.dir === 2);
  const FL = ConnCases.layout(fc, 50, 50);
  delete FL.b.dir;
  Facing.migrate(game);
  check('an old fuel farm (no dir) is turned to the taxiway it touches', FL.b.dir === 2, FL.b.dir);
  check('… and keeps its footprint', FL.b.w === 3 && FL.b.h === 2, [FL.b.w, FL.b.h]);
  return results;
}

const results = ctx.run('(' + inContext.toString() + ')()');
let failed = 0;
for (const r of results) if (!r.ok) { failed++; console.log('FAIL ' + r.name + (r.detail ? ': ' + r.detail : '')); }
console.log((results.length - failed) + ' of ' + results.length + ' checks passed');
process.exit(failed ? 1 : 0);
