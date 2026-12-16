#!/usr/bin/env node
'use strict';

// Sky Hub — assertions for the land and the terrain of playtest round 6 · group 7, headless (the sim only):
//   L1  "Not your land" when lengthening, reproduced: land bought for the runway row only (no safety strip) still refuses, and the refusal now names
//       the tiles of the placement that is NEAREST to working (not of the centred one), with the price; the one-click buys exactly those tiles and
//       lengthens in one action (the land, the runway, one booking each); a refused purchase (no money) changes nothing
//   L2  the same one-click for a new runway (o.buy) and for a moved one: the land outside the plot is bought with the placement
//   W1  water beside a runway (within RUNWAY_STRIP) refuses a new, a moved and a lengthened runway: "Water beside the runway: fill it in first (N tiles)",
//       with the tiles (`water`); the one-click fills it at the Reclaim price from rank RECLAIM_RANK (before: the refusal says the rank); a runway that stands
//       with water in its strip is grandfathered (its card says so, a lengthening counts only the new strip's water)
//   H1  the Level hills tool: a rect tool of the Other tab from rank HILLS_RANK, the price per tile grows in a ridge, the land under it is bought with it,
//       a mountain is refused, the tiles become flat grass you own, Runways.reach and the lengthening that a hill refused now work, the movements an hour
//       come back; the caches follow (run.terrainV); a save and a load keep it; two plays of the same seed agree to the byte
//   G1  (round 7 · Ж) a building on a hill, on water or half off the plot is refused with the way out and its price ("A hill: level it for …",
//       "Water: fill N tiles for …", "Land to buy: N tiles, …", a locked part with the rank it opens at); with o.buy (the ghost's click) it is built
//       and the ground taken with it for the price the check said; a taxiway drawn off the plot buys its land (Actions.tiles(…, buy))
// Prints each failed check and a count; exits 1 on any failure.
//
//   node sky-hub/tools/terrain-check.js
// Run it after changing sim/placement.js (checkRunway, extendCheck, moveCheck, tileStep), sim/actions.js (takeLand, tiles) or the terrain of sim/mapgen.js.

const { load } = require('./sim-files');
const ctx = load({ minimal: true });

function tests() {
  const results = [];
  const check = (name, cond, detail) => results.push({ name, ok: !!cond, detail: cond ? '' : (detail === undefined ? '' : JSON.stringify(detail)) });
  I18N.set('en', false);
  const fresh = (country, site, seed) => {
    newGame({ country, site, seed: seed || 1, difficulty: 'hard' });
    MinimalAirport.build(); Construction.finishAll();
    game.money = 1e12;
  };
  const owned = () => game.owned.reduce((s, v) => s + (v ? 1 : 0), 0);
  const ALL = { buyLand: true, reclaim: true, ignoreMoney: true, ignoreLock: true };
  const waterIn = (z) => z.strip.filter(([x, y]) => inMap(x, y) && game.terrain[idx(x, y)] === T_WATER);

  // ── L1: "Not your land" when lengthening ──
  fresh('se', 'capital', 1);
  game.rank = 5;
  const r0 = Runways.list()[0];
  const plan = extendCheck(r0, 2500, { buyLand: true, ignoreMoney: true });
  check('L1 the plan: the land of a 2 500 m runway and its strip is partly not yours', plan.ok && plan.buy.length > 0 && plan.land > 0, plan.reason);
  // the owner buys the runway's own row (a line he can see) and nothing of the strip beside it
  const row = plan.zones.tiles.filter(([x, y]) => inMap(x, y) && !game.owned[idx(x, y)]);
  for (const [x, y] of row) game.owned[idx(x, y)] = 1;
  let c = extendCheck(r0, 2500);
  check('L1 land bought for the runway row only: still refused, "Not your land"', !c.ok && c.reason === 'Not your land', c);
  check('L1 … and the refusal says how many tiles (never a bare "Not your land")', /^Not your land: \d+ tiles/.test(c.detail), c.detail);
  const cb = extendCheck(r0, 2500, { buyLand: true, ignoreMoney: true });
  check('L1 … they are the strip beside it: the same tiles the purchase would take', cb.ok && c.buy.length === cb.buy.length && c.soft === true, [c.buy.length, cb.buy.length]);
  check('L1 … with their price, for the card\'s one button', c.land === cb.land && c.land > 0, [c.land, cb.land]);
  // the refusal is the nearest placement's, not the centred one's: buy all of the cheapest placement's land but two tiles
  fresh('se', 'capital', 1); game.rank = 5;
  const q0 = Runways.list()[0], plan2 = extendCheck(q0, 2500, { buyLand: true, ignoreMoney: true });
  const keep = plan2.buy.slice(0, 2);
  for (const [x, y] of plan2.buy.slice(2)) game.owned[idx(x, y)] = 1;
  c = extendCheck(q0, 2500);
  check('L1 land bought for one end but two tiles: the refusal names those two (it named the centred placement\'s, many more, before)', !c.ok && c.buy.length === 2 && /Not your land: 2 tiles/.test(c.detail), [c.buy.length, c.detail]);
  check('L1 … and they are the two that were left', keep.every(([x, y]) => c.buy.some((p) => p[0] === x && p[1] === y)));
  // the one-click is one action
  fresh('se', 'capital', 1); game.rank = 5;
  const a0 = Runways.list()[0], pc = extendCheck(a0, 2500, { buyLand: true, reclaim: true, ignoreMoney: true });
  const own0 = owned(), m0 = game.money, ev = [];
  GameEvents.on('landBought', (e) => ev.push(['land', e.count, e.cost]));
  GameEvents.on('runwayExtendStarted', (e) => ev.push(['extend', e.cost]));
  const r = Actions.extendRunway(a0.id, 2500, true);
  check('L1 the one-click buys the land and lengthens', r.ok && a0.len === 2500 && owned() === own0 + pc.buy.length, [r.ok, a0.len, owned() - own0, pc.buy.length]);
  check('L1 … the money spent is exactly the land + the runway (+ nothing else)', Math.round(m0 - game.money) === Math.round(pc.cost + pc.land + pc.reclaim) && r.cost === Math.round(pc.cost + pc.land + pc.reclaim), [m0 - game.money, pc.cost, pc.land, pc.reclaim, r.cost]);
  check('L1 … one purchase event and one lengthening event', ev.filter((e) => e[0] === 'land').length === 1 && ev.filter((e) => e[0] === 'extend').length === 1, ev);
  // a purchase the money does not cover changes nothing
  fresh('se', 'capital', 1); game.rank = 5;
  const p0 = Runways.list()[0], need = extendCheck(p0, 2500, { buyLand: true, reclaim: true, ignoreMoney: true });
  game.money = Math.round(need.cost + need.land - 1000);
  const own1 = owned(), m1 = game.money;
  const rf = Actions.extendRunway(p0.id, 2500, true);
  check('L1 not enough money: refused as such, with what is short, and nothing was bought or built', !rf.ok && rf.reason === 'Not enough money' && rf.short > 0 && owned() === own1 && game.money === m1 && p0.len === 1800, [rf, owned() - own1]);

  // ── L2: a new runway and a moved one buy the land with them ──
  fresh('se', 'capital', 1); game.rank = 5;
  const axis = Runways.list()[0].axis === 'x' ? 'y' : 'x';
  let spot = null;
  for (let y = 4; y < game.H - 4 && !spot; y += 3) for (let x = 4; x < game.W - 4 && !spot; x += 3) {
    const cc = placeCheck('runway1800', { x, y, axis, buy: true });
    if (cc.ok && cc.buy.length > 0 && cc.water.length === 0 && !placeCheck('runway1800', { x, y, axis }).ok) spot = { x, y, cc };
  }
  check('L2 a spot for a new runway partly outside your land', !!spot);
  if (spot) {
    const plain = placeCheck('runway1800', { x: spot.x, y: spot.y, axis });
    check('L2 without o.buy it is refused: "Not your land: N tiles"', !plain.ok && plain.reason === 'Not your land' && /tiles/.test(plain.detail), plain);
    check('L2 with o.buy it is ok: the tiles and the total are there', spot.cc.ok && spot.cc.total === Math.round(spot.cc.cost + spot.cc.land + spot.cc.reclaim) && spot.cc.land > 0, spot.cc);
    const mm = game.money, oo = owned();
    const pr = Actions.place('runway1800', { x: spot.x, y: spot.y, axis, buy: true });
    check('L2 the click builds it and owns the land, for the total', pr.ok && owned() === oo + spot.cc.buy.length && Math.round(mm - game.money) === spot.cc.total && pr.bought === spot.cc.buy.length, [pr.ok, pr.cost, mm - game.money, spot.cc.total]);
    // moving it somewhere else outside the plot buys that land too
    const rwN = pr.b;
    Construction.finishAll();
    let to = null;
    for (let y = 4; y < game.H - 4 && !to; y += 3) for (let x = 4; x < game.W - 4 && !to; x += 3) {
      const mc = moveCheck(rwN, { x, y, axis: rwN.axis, buy: true });
      if (mc.ok && mc.buy.length > 0 && mc.water.length === 0 && !moveCheck(rwN, { x, y, axis: rwN.axis }).ok) to = { x, y, mc };
    }
    check('L2 a moved runway: a spot outside your land is ok with o.buy (and not without)', !!to);
    if (to) {
      const m2 = game.money, o2 = owned();
      const mv = Actions.move(rwN.id, { x: to.x, y: to.y, axis: rwN.axis, buy: true });
      check('L2 … the move buys the land (the total is the price)', mv.ok && owned() === o2 + to.mc.buy.length && Math.round(m2 - game.money) === to.mc.total && to.mc.total === Math.round(to.mc.cost + to.mc.land + to.mc.reclaim), [mv.ok, mv.cost, m2 - game.money, to.mc.total]);
    }
  }

  // ── W1: water beside a runway ──
  // (a map with a lake or a coast beside dry land: the first one where a 1 800 m runway's tiles are dry and its strip has 2 to 40 water tiles)
  let wet = null, wetMap = '';
  for (const [co, si] of [['is', 'capital'], ['se', 'coast'], ['es', 'coast'], ['fi', 'capital']]) for (let sd = 1; sd <= 6 && !wet; sd++) {
    fresh(co, si, sd);
    game.rank = 2;
    for (const b of game.buildings.slice()) if (b.type === 'runway') Actions.demolish(b.id);     // (the first runway of the airport: no rank of the second one in the way)
    for (let y = 2; y < game.H - 2 && !wet; y++) for (let x = 2; x < game.W - 2 && !wet; x++) {
      for (const ax of ['x', 'y']) {
        const z = runwayZones(ax, x, y, RUNWAY_TILES[1800]);
        if (z.tiles.some(([a, b]) => !inMap(a, b) || (game.terrain[idx(a, b)] !== T_GRASS && game.terrain[idx(a, b)] !== T_FIELD))) continue;
        if (waterIn(z).length < 2 || waterIn(z).length > 40) continue;
        if (z.tiles.concat(z.strip).some(([a, b]) => !inMap(a, b) || game.layer[idx(a, b)] !== L_NONE || run.occ[idx(a, b)])) continue;
        const cc = checkRunway(1800, { axis: ax }, { start: [x, y], ignoreLand: true, ignoreMoney: true });
        if (!cc.ok && cc.soft && cc.water.length >= 2) { wet = { x, y, ax, cc }; wetMap = co + '.' + si + ' seed ' + sd; break; }
      }
    }
  }
  check('W1 a spot beside water (a lake or a coast)', !!wet);
  if (wet) {
    const n = wet.cc.water.length;
    check('W1 a runway with water in its strip is refused: "Water beside the runway: fill it in first (N tiles)"', wet.cc.reason === 'Water beside the runway: fill it in first' && wet.cc.detail === 'Water beside the runway: fill it in first (' + n + (n === 1 ? ' tile)' : ' tiles)'), wet.cc.detail);
    check('W1 … the tiles are listed for the ghost, and they are water inside the strip', wet.cc.water.every(([x, y]) => game.terrain[idx(x, y)] === T_WATER) && n === waterIn(runwayZones(wet.ax, wet.x, wet.y, 36)).length, n);
    const price = Math.round(RECLAIM_PRICE * priceMul());
    check('W1 … and the price of filling it is the Reclaim tool\'s price per tile', wet.cc.reclaimDue === n * price, [wet.cc.reclaimDue, n * price]);
    // before the rank of reclaiming: the one-click says so; at the rank: ok with the total
    const lock = checkRunway(1800, { axis: wet.ax }, { start: [wet.x, wet.y], ignoreLand: true, ignoreMoney: true, reclaim: true });
    check('W1 the one-click before rank ' + RECLAIM_RANK + ': refused, and it says the rank', !lock.ok && lock.soft && lock.reclaimLock === 'Locked: rank ' + RECLAIM_RANK && /Opens at rank/.test(lock.detail), lock.detail);
    game.rank = RECLAIM_RANK;
    const go = checkRunway(1800, { axis: wet.ax }, { start: [wet.x, wet.y], ignoreLand: true, ignoreMoney: true, reclaim: true });
    check('W1 at rank ' + RECLAIM_RANK + ' the one-click is ok: the total is the runway + the water', go.ok && go.reclaim === n * price && go.total === Math.round(go.cost + go.reclaim), [go.ok, go.reclaim, go.total]);
    game.rank = 2;
    const ignoring = checkRunway(1800, { axis: wet.ax }, { start: [wet.x, wet.y], ignoreLand: true, ignoreMoney: true, reclaim: true, ignoreLock: true });
    check('W1 the map-fit questions (ignoreLock) count the reclaiming', ignoring.ok, ignoring.detail);
    // placing it for real, centre of the footprint: the water becomes grass, the money is the total (a new game with no runway: the first one)
    game.rank = RECLAIM_RANK;
    for (const b of game.buildings.slice()) if (b.type === 'runway') Actions.demolish(b.id);
    const cx = wet.ax === 'x' ? wet.x + 18 : wet.x, cy = wet.ax === 'y' ? wet.y + 18 : wet.y;
    const mw = game.money;
    const pw = Actions.place('runway1800', { x: cx, y: cy, axis: wet.ax, buy: true });
    check('W1 placing it with o.buy: the water of its strip is now grass and yours, the money spent is the total', pw.ok && waterIn(runwayZones(wet.ax, wet.x, wet.y, 36)).length === 0 && pw.filled === n && Math.round(mw - game.money) === Math.round(pw.cost) && pw.cost >= n * price, [pw.ok, pw.filled, n, pw.cost, mw - game.money, pw.reason]);
  }
  // a runway that stands with water in its strip is grandfathered
  let old = null;
  for (const [co, si] of [['is', 'capital'], ['se', 'coast'], ['es', 'coast'], ['fi', 'capital']]) for (let sd = 1; sd <= 6 && !old; sd++) {
    fresh(co, si, sd);
    game.rank = 9;
    for (let y = 2; y < game.H - 2 && !old; y++) for (let x = 2; x < game.W - 2 && !old; x++) {
      const ax = 'x', z = runwayZones(ax, x, y, RUNWAY_TILES[1800]);
      if (z.tiles.some(([a, b]) => !inMap(a, b) || (game.terrain[idx(a, b)] !== T_GRASS && game.terrain[idx(a, b)] !== T_FIELD))) continue;
      const w = waterIn(z).length;
      if (w >= 2 && w <= 12 && !z.strip.some(([a, b]) => !inMap(a, b) || game.layer[idx(a, b)] !== L_NONE || run.occ[idx(a, b)])) old = { x, y, ax, w };
    }
  }
  check('W1 a spot for a runway from before the rule (water beside it)', !!old);
  if (old) {
    for (const b of game.buildings.slice()) if (b.type === 'runway') Actions.demolish(b.id);
    for (let i = 0; i < game.owned.length; i++) game.owned[i] = 1;
    const rw = addBuilding({ type: 'runway', x: old.x, y: old.y, w: 36, h: 1, dir: 0, axis: old.ax, len: 1800, value: 1, since: 0 });
    check('W1 grandfathered: no warning that stops it working, one line on its card', !buildingWarnings(rw).some((w) => /Water/.test(w)) && /^Water beside the runway: \d+ tiles\. It works as it is/.test(runwayWaterLine(rw)), [buildingWarnings(rw), runwayWaterLine(rw)]);
    const ext = extendCheck(rw, 2500, ALL);
    const oldStrip = new Set(runwayZones(old.ax, old.x, old.y, 36).strip.map(([x, y]) => idx(x, y)));
    check('W1 lengthening it counts only the water of the strip it did not have', ext.water.length > 0 ? ext.water.every(([x, y]) => !oldStrip.has(idx(x, y))) : true, ext.water);
  }

  // ── H1: the Level hills tool ──
  fresh('no', 'valley', 6);
  game.rank = 5;
  const hillTiles = () => { const out = []; for (let i = 0; i < game.terrain.length; i++) if (game.terrain[i] === T_HILL) out.push([i % game.W, Math.floor(i / game.W)]); return out; };
  const tool = BUILD_TOOLS.find((t) => t.id === 'levelHills');
  check('H1 the tool is in the Other tab, a rect tool, with its words', !!tool && tool.tab === 'other' && tool.drag === 'rect' && !!tool.why && !!tool.gives && tool.unlock === HILLS_RANK, tool);
  const rwH = Runways.list()[0];
  const reach0 = Runways.reach(2500);
  check('H1 valley seed 6: 2 500 m cannot be lengthened to (hills in the way); a new runway fits', reach0 === 'new', reach0);
  const noRoom = extendCheck(rwH, 2500, ALL);
  check('H1 … the lengthening is refused for "Hills"', !noRoom.ok && noRoom.reason === 'Hills', noRoom.reason);
  // the cheapest placement: the one with the fewest hill tiles under it
  const add = RUNWAY_TILES[2500] - RUNWAY_TILES[1800], ux = rwH.axis === 'x' ? 1 : 0, uy = 1 - ux;
  let best = null;
  for (let k = 0; k <= add; k++) {
    const z = runwayZones(rwH.axis, rwH.x - k * ux, rwH.y - k * uy, RUNWAY_TILES[2500]);
    const tiles = z.tiles.concat(z.strip).filter(([x, y]) => inMap(x, y));
    if (tiles.some(([x, y]) => [T_MOUNTAIN, T_TOWN].indexOf(game.terrain[idx(x, y)]) >= 0)) continue;
    const hills = tiles.filter(([x, y]) => game.terrain[idx(x, y)] === T_HILL);
    if (!best || hills.length < best.hills.length) best = { k, hills };
  }
  check('H1 a placement that only hills stop', !!best && best.hills.length > 0, best && best.hills.length);
  if (best) {
    game.rank = HILLS_RANK - 1;
    const h0 = best.hills[0], locked = placeCheck('levelHills', { x0: h0[0], y0: h0[1], x1: h0[0], y1: h0[1] });
    check('H1 below rank ' + HILLS_RANK + ' the tool is locked', !locked.ok && locked.reason === 'Locked: rank ' + HILLS_RANK, locked.reason);
    game.rank = 5;
    const pc1 = placeCheck('levelHills', { x0: h0[0], y0: h0[1], x1: h0[0], y1: h0[1] });
    check('H1 a hill tile: ok, a price per tile (+ the land if it is not yours)', pc1.ok && pc1.steps.length === 1 && pc1.cost === levelPrice(h0[0], h0[1]) + (game.owned[idx(h0[0], h0[1])] ? 0 : landPrice(h0[0], h0[1])), pc1);
    // deeper in a ridge costs more
    const ridge = hillTiles().map(([x, y]) => levelPrice(x, y)).sort((a, b) => a - b);
    check('H1 the price grows in a ridge: the dearest tile costs more than the cheapest, at most (1 + HILLS_DEEP_K) times the base', ridge[ridge.length - 1] > ridge[0] && ridge[ridge.length - 1] <= Math.round(HILLS_PRICE * priceMul() * (1 + HILLS_DEEP_K)), [ridge[0], ridge[ridge.length - 1]]);
    // a mountain is never levelled
    let mt = null;
    for (let i = 0; i < game.terrain.length && !mt; i++) if (game.terrain[i] === T_MOUNTAIN) mt = [i % game.W, Math.floor(i / game.W)];
    const pm = placeCheck('levelHills', { x0: mt[0], y0: mt[1], x1: mt[0], y1: mt[1] });
    check('H1 a mountain is refused: "Mountains cannot be levelled"', !pm.ok && pm.reason === 'Mountains cannot be levelled', pm);
    // the action: flat, yours, paid
    const evs = [], chg = [];
    GameEvents.on('hillsLevelled', (e) => evs.push(e));
    GameEvents.on('mapChanged', (e) => chg.push(e));
    const sx0 = Math.min(...best.hills.map((p) => p[0])), sy0 = Math.min(...best.hills.map((p) => p[1])), sx1 = Math.max(...best.hills.map((p) => p[0])), sy1 = Math.max(...best.hills.map((p) => p[1]));
    const pcAll = placeCheck('levelHills', { x0: sx0, y0: sy0, x1: sx1, y1: sy1 });
    const mH = game.money;
    const res = Actions.tiles('levelHills', sx0, sy0, sx1, sy1);
    check('H1 the rectangle levels the hills in it for the price the check said', res.ok && Math.round(mH - game.money) === Math.round(pcAll.cost) && res.count === pcAll.steps.length, [res, pcAll.cost, mH - game.money]);
    check('H1 … the tiles are flat grass at height 0, owned', pcAll.steps.every((s) => game.terrain[idx(s.x, s.y)] === T_GRASS && game.elev[idx(s.x, s.y)] === 0 && game.owned[idx(s.x, s.y)] === 1), pcAll.steps.length);
    check('H1 … one event for the screen, and the map told where it changed (the ground is drawn again there)', evs.length === 1 && evs[0].count === res.count && chg.some((e) => e.x0 <= sx0 && e.y0 <= sy0 && e.x1 >= sx1 && e.y1 >= sy1), [evs.length, chg.length]);
    const after = extendCheck(rwH, 2500, ALL);
    check('H1 the lengthening that hills refused now fits (and the caches follow: Runways.reach says lengthen, not new)', after.ok && Runways.reach(2500) === 'lengthen', [after.reason, Runways.reach(2500)]);
  }
  // movements an hour: hills under the approach take them off, levelling gives them back
  fresh('gr', 'island', 11);
  game.rank = 5;
  const rg = Runways.list()[0], mv0 = Runways.movesHour(rg), zg = runwayZones(rg.axis, rg.x, rg.y, RUNWAY_TILES[rg.len]);
  const hillsApp = zg.approach.filter(([x, y]) => inMap(x, y) && game.terrain[idx(x, y)] === T_HILL);
  check('H1 (gr.island seed 11 has hills under the first runway\'s approach)', hillsApp.length > 0, hillsApp.length);
  if (hillsApp.length) {
    for (const [x, y] of hillsApp) Actions.tiles('levelHills', x, y, x, y);
    check('H1 hills under the approach: the movements an hour rise when they are levelled', Runways.movesHour(rg) > mv0, [mv0, Runways.movesHour(rg), hillsApp.length]);
    check('H1 … and the hills warning of the ghost and the card is gone', !buildingWarnings(rg).some((w) => /^Hills under the approach/.test(w)), buildingWarnings(rg));
  }
  // the build info
  fresh('no', 'valley', 6);
  const info = BuildInfo.of('levelHills', {});
  check('H1 BuildInfo.of(levelHills): the hills on the map and what a tile costs', info.now.length >= 2 && /^Hills on the map: /.test(info.now[0]) && /^A hill tile costs /.test(info.now[1]) && !!info.more, info);
  fresh('se', 'capital', 1);
  const none = BuildInfo.of('levelHills', {});
  check('H1 … with no hill in the way it says so (only when a hill is in your way / no hills)', !!none.more && none.more.need !== true, none.more);

  // ── G1 (round 7 · Ж, rule 4): every building, terminal and drawn paving takes its ground with it; a refusal names the way out ──
  // a place for a car park (2 × 2) whose footprint passes every other check and has what `pred` asks of its tiles
  const gSpot = (pred) => {
    for (let y = 1; y < game.H - 3; y++) for (let x = 1; x < game.W - 3; x++) {
      const ts = rectTiles(x, y, x + 1, y + 1);
      if (ts.some(([a, b]) => { const i = idx(a, b), t = game.terrain[i]; return t === T_TOWN || t === T_MOUNTAIN || game.layer[i] !== L_NONE || run.occ[i] || run.strip[i] || run.approach[i]; })) continue;
      if (pred(ts)) return { x, y, ts };
    }
    return null;
  };
  const gTerr = (ts, v) => ts.filter(([a, b]) => game.terrain[idx(a, b)] === v).length;
  fresh('no', 'valley', 6); game.rank = 5;
  const hs = gSpot((ts) => gTerr(ts, T_HILL) > 0 && !gTerr(ts, T_WATER));
  check('G1 (no.valley seed 6 has a hill where a car park could stand)', !!hs);
  if (hs) {
    const c0 = placeCheck('parking', { x: hs.x, y: hs.y });
    check('G1 a car park on a hill, without o.buy: refused softly, the reason plain, the detail the price of levelling (never a bare "Hills")', !c0.ok && c0.soft && (c0.reason === 'Hills' || c0.reason === 'Not your land') && /level (it|them) for /.test(c0.detail), c0);
    check('G1 … with the whole price (the car park, the land, the hills) and the act\'s words', c0.total === Math.round(c0.cost + c0.fix.land + c0.fix.level) && /and build$/.test(c0.fix.head), [c0.total, c0.fix && c0.fix.head]);
    game.rank = HILLS_RANK - 1;
    const cl = placeCheck('parking', { x: hs.x, y: hs.y, buy: true });
    check('G1 … below rank ' + HILLS_RANK + ' even o.buy is refused, and the detail says the rank levelling opens at', !cl.ok && !cl.soft && /Opens at rank \d · /.test(cl.detail), cl.detail);
    game.rank = 5;
    const c1 = placeCheck('parking', { x: hs.x, y: hs.y, buy: true }), m0 = game.money, lv = [];
    GameEvents.on('hillsLevelled', (e) => lv.push(e));
    const r1 = Actions.place('parking', { x: hs.x, y: hs.y, buy: true });
    check('G1 with o.buy (the ghost\'s click): built, the land bought and the hills levelled, for the price the check said', c1.ok && r1.ok && Math.round(m0 - game.money) === c1.total && r1.cost === c1.total && r1.levelled === c1.fix.hills.length, [c1.total, m0 - game.money, r1.cost]);
    check('G1 … the tiles are flat ground you own, one event', hs.ts.every(([a, b]) => game.terrain[idx(a, b)] !== T_HILL && game.owned[idx(a, b)] === 1) && lv.length === 1, lv.length);
  }
  fresh('se', 'capital', 1); game.rank = 5;
  const ws = gSpot((ts) => gTerr(ts, T_WATER) > 0 && !gTerr(ts, T_HILL));
  check('G1 (se.capital seed 1 has water where a car park could stand)', !!ws);
  if (ws) {
    const w0 = placeCheck('parking', { x: ws.x, y: ws.y });
    check('G1 a car park on water: "Water: fill N tiles for …" (never a bare "Can\'t build on water")', !w0.ok && w0.soft && /Water: fill \d+ tiles? for /.test(w0.detail), w0.detail);
    const wn = gTerr(ws.ts, T_WATER), w1 = placeCheck('parking', { x: ws.x, y: ws.y, buy: true });
    check('G1 … with o.buy: ok, the water filled at the Reclaim price', w1.ok && w1.fix.fill === wn * Math.round(RECLAIM_PRICE * priceMul()) && (w1.fix.head === 'Fill ' + wn + ' tiles and build' || w1.fix.head === 'Prepare the ground and build' || w1.fix.head === 'Fill 1 tile and build'), [w1.reason, w1.fix && w1.fix.head]);
    game.rank = RECLAIM_RANK - 1;
    const wl = placeCheck('parking', { x: ws.x, y: ws.y, buy: true });
    check('G1 … below rank ' + RECLAIM_RANK + ': refused with the rank filling opens at — the water alone, its reason first (no land line burying it)', !wl.ok && /^Water: fill \d+ tiles? for .* · Opens at rank \d · /.test(wl.detail) && wl.reason === 'Can\'t build on water' && !/Land to buy/.test(wl.detail), [wl.reason, wl.detail]);
    game.rank = 5;
    const r2 = Actions.place('parking', { x: ws.x, y: ws.y, buy: true });
    check('G1 … built: no water left under it', r2.ok && !gTerr(ws.ts, T_WATER), r2.reason);
  }
  // land: a building half off the plot, and a drawn taxiway
  fresh('se', 'capital', 1); game.rank = 5;
  const ls = gSpot((ts) => !gTerr(ts, T_WATER) && !gTerr(ts, T_HILL) && ts.some(([a, b]) => !game.owned[idx(a, b)]) && ts.some(([a, b]) => game.owned[idx(a, b)]));
  check('G1 (a place half on the plot)', !!ls);
  if (ls) {
    const l0 = placeCheck('parking', { x: ls.x, y: ls.y });
    check('G1 off the plot: "Land to buy: N tiles, price" (never a bare "Not your land")', !l0.ok && l0.reason === 'Not your land' && /^Land to buy: \d+ tiles?, /.test(l0.detail) && l0.fix.head === 'Buy the land and build', l0.detail);
    const r3 = Actions.place('parking', { x: ls.x, y: ls.y, buy: true });
    check('G1 … the one click buys it and builds', r3.ok && r3.bought > 0 && ls.ts.every(([a, b]) => game.owned[idx(a, b)] === 1), r3);
    // a taxiway drawn from the plot out of it: without buy the tiles off the plot are skipped, with it they are bought
    let lx = -1, ly = -1;
    for (let y = 2; y < game.H - 2 && lx < 0; y++) for (let x = 2; x < game.W - 6 && lx < 0; x++) {
      const row = lineTiles(x, y, x + 4, y);
      if (row.every(([a, b]) => game.terrain[idx(a, b)] === T_GRASS && game.layer[idx(a, b)] === L_NONE && !run.occ[idx(a, b)] && !run.strip[idx(a, b)]) && row.some(([a, b]) => !game.owned[idx(a, b)])) { lx = x; ly = y; }
    }
    check('G1 (a grass row that leaves the plot)', lx >= 0);
    if (lx >= 0) {
      const off = lineTiles(lx, ly, lx + 4, ly).filter(([a, b]) => !game.owned[idx(a, b)]).length;
      const t0 = placeCheck('taxiway', { x0: lx, y0: ly, x1: lx + 4, y1: ly });
      check('G1 a taxiway without buy: the tiles off the plot are skipped', t0.skipped.length === off, [t0.skipped.length, off]);
      const t1 = placeCheck('taxiway', { x0: lx, y0: ly, x1: lx + 4, y1: ly, buy: true });
      check('G1 … with buy: every tile a step, the land in the price', t1.ok && t1.steps.length === 5 && t1.steps.filter((s) => s.land > 0).length === off, t1.steps.length);
      const mt = game.money, r4 = Actions.tiles('taxiway', lx, ly, lx + 4, ly, true);
      check('G1 … drawn: paved and owned, for the price the check said', r4.ok && r4.bought === off && Math.round(mt - game.money) === Math.round(t1.cost) && lineTiles(lx, ly, lx + 4, ly).every(([a, b]) => game.owned[idx(a, b)] === 1 && game.layer[idx(a, b)] === L_TAXIWAY), [r4, mt - game.money, t1.cost]);
    }
  }

  // save and load, determinism
  const play = () => {
    fresh('no', 'valley', 6); game.rank = 5;
    const rw = Runways.list()[0], hs = [];
    for (let k = 0; k < 4; k++) {
      const z = runwayZones(rw.axis, rw.x - k, rw.y, RUNWAY_TILES[2500]);
      for (const [x, y] of z.tiles.concat(z.strip)) if (inMap(x, y) && game.terrain[idx(x, y)] === T_HILL) hs.push([x, y]);
    }
    for (const [x, y] of hs) Actions.tiles('levelHills', x, y, x, y);
    return { packed: Store.packGame(game), n: hs.length, money: game.money };
  };
  const p1 = play(), p2 = play();
  check('H1 the same seed and the same levelling: the same game to the byte', p1.n > 0 && p1.packed === p2.packed && p1.money === p2.money, [p1.n, p2.n]);
  const back = Store.unpackGame(p1.packed);
  check('H1 a save and a load keep the flat ground', !!back && Store.packGame(back) === p1.packed && Array.from(back.terrain).join('') === Array.from(game.terrain).join(''), back && back.terrain.length);
  setGame(back);
  check('H1 … and the loaded game plays on (reach, checks, caches)', Runways.reach(2500) !== undefined && extendCheck(Runways.list()[0], 2500, ALL).ok, Runways.reach(2500));

  return results;
}

const out = ctx.run('(' + tests.toString() + ')()');
let bad = 0;
for (const r of out) if (!r.ok) { bad++; console.log('FAIL  ' + r.name + (r.detail ? '  ' + r.detail : '')); }
console.log(`${out.length - bad} of ${out.length} checks passed`);
process.exit(bad ? 1 : 0);
