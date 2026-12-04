'use strict';

// Sky Hub — the only entry the UI calls to change the airport: place a building, a runway or a terminal, draw a line
// or a rectangle (taxiways, roads, fences, the bulldozer; apron, land, houses), demolish (DEMOLISH_REFUND of its value
// back), expand a terminal, lengthen a runway, buy an upgrade from a card. Each asks sim/placement.js first, pays
// through sim/finance.js, starts the work in sim/construction.js, returns { ok, reason, cost, … } and emits an event
// (placed, lineBuilt, landBought, housesBought, bulldozed, demolished, expandStarted, runwayExtendStarted, upgraded;
// cantBuild { tool, reason } when it cannot). Used by ui/ (the build bar, the ghost, the card), the cheats and the tools.

const Actions = {
  // any tool of the build bar: o as placement.js describes (a centre and axis, a top corner and dir, or x0..y1)
  place(toolId, o) {
    const tool = TOOL_BY_ID[toolId];
    if (!tool) return { ok: false, reason: 'No such tool', cost: 0 };
    if (tool.drag) return this.tiles(toolId, o.x0, o.y0, o.x1, o.y1);
    const c = placeCheck(toolId, o);
    if (!c.ok) return this.fail(toolId, c);
    let b;
    if (tool.type === 'runway') {
      b = addBuilding({ type: 'runway', x: c.fp.x, y: c.fp.y, w: c.fp.w, h: c.fp.h, dir: 0, axis: c.fp.axis, len: tool.len,
        value: Math.round(BUILDINGS.runway.price[tool.len] * priceMul()) });
      prepareRunwayGround(c.zones);
    } else if (tool.type === 'terminal') {
      b = addBuilding({ type: 'terminal', kind: tool.kind, size: 0, x: c.fp.x, y: c.fp.y, w: c.fp.w, h: c.fp.h, dir: c.fp.dir,
        value: Math.round(TERMINALS[tool.kind][0].price * priceMul()) });
      prepareGround(c.tiles);
    } else {
      b = addBuilding({ type: tool.type, x: c.fp.x, y: c.fp.y, w: c.fp.w, h: c.fp.h, dir: c.fp.dir,
        value: Math.round(BUILDINGS[tool.type].price * priceMul()) });
      if (!BUILDINGS[tool.type].onApron) prepareGround(c.tiles);
    }
    Finance.spend('build', c.cost);
    const nights = tool.type === 'runway' ? BUILDINGS.runway.nights[tool.len] : tool.type === 'terminal' ? TERMINALS[tool.kind][0].nights : BUILDINGS[tool.type].nights;
    GameEvents.emit('placed', { b, cost: c.cost, nights, tool: toolId });
    Construction.start(b, nights);
    return { ok: true, reason: null, cost: c.cost, b, warnings: c.warnings };
  },

  // a line (taxiway, road, fence, bulldozer: an L) or a rectangle (apron, buyLand, buyHouses), as far as the money goes
  tiles(toolId, x0, y0, x1, y1) {
    const tool = TOOL_BY_ID[toolId];
    const c = placeCheck(toolId, { x0, y0, x1, y1 });
    if (!c.ok) return this.fail(toolId, c);
    let count = 0, spent = 0, refund = 0, short = false;
    let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
    for (const s of c.steps) {
      if (game.money < s.cost) { short = true; break; }
      const i = idx(s.x, s.y);
      switch (tool.type) {
        case 'taxiway': case 'apron': case 'road': case 'fence':
          game.layer[i] = { taxiway: L_TAXIWAY, apron: L_APRON, road: L_ROAD, fence: L_FENCE }[tool.type];
          levelTile(i);
          Finance.spend('build', s.cost);
          break;
        case 'buyLand':
          game.owned[i] = 1;
          Finance.spend('land', s.cost);
          break;
        case 'buyHouses':
          game.terrain[i] = T_GRASS; game.dens[i] = 0; game.owned[i] = 1;
          Finance.spend('land', s.cost);
          break;
        case 'bulldoze':
          if (s.b) {
            if (!run.byId.has(s.b.id)) continue;
            refund += removeBuilding(s.b);
          } else if (game.layer[i] !== L_NONE) {
            const lay = LAYER_NAMES[game.layer[i]], back = Math.round(BUILDINGS[lay].price * priceMul() * DEMOLISH_REFUND);
            game.layer[i] = L_NONE;
            Finance.spend('build', s.cost);
            Finance.earn('refund', back);
            refund += back;
          } else {
            game.terrain[i] = T_GRASS;
            Finance.spend('build', s.cost);
          }
          break;
      }
      spent += s.cost; count++;
      bx0 = Math.min(bx0, s.x); by0 = Math.min(by0, s.y); bx1 = Math.max(bx1, s.x); by1 = Math.max(by1, s.y);
    }
    if (count) mapChanged(bx0, by0, bx1, by1);
    const data = { tool: toolId, count, cost: spent, short };
    if (tool.type === 'buyLand') GameEvents.emit('landBought', data);
    else if (tool.type === 'buyHouses') { run.zonesDirty = true; GameEvents.emit('housesBought', data); }
    else if (tool.type === 'bulldoze') GameEvents.emit('bulldozed', Object.assign(data, { refund }));
    else GameEvents.emit('lineBuilt', data);
    if (short) GameEvents.emit('cantBuild', { tool: toolId, reason: tr('Not enough money') });
    return { ok: count > 0, reason: short ? tr('Not enough money') : null, cost: spent, count, refund };
  },
  line(toolId, x0, y0, x1, y1) { return this.tiles(toolId, x0, y0, x1, y1); },
  rect(toolId, x0, y0, x1, y1) { return this.tiles(toolId, x0, y0, x1, y1); },

  // the card's Demolish: DEMOLISH_REFUND of its value back
  demolish(id) {
    const b = run.byId.get(id);
    if (!b) return { ok: false, reason: 'No such building', cost: 0 };
    const refund = removeBuilding(b);
    return { ok: true, reason: null, cost: 0, refund };
  },

  // the terminal card's Expand: the next size on the same plot, built in nights; half capacity meanwhile
  expand(id) {
    const b = run.byId.get(id), c = expandCheck(b);
    if (!c.ok) return this.fail('expand', c);
    const from = b.size;
    Finance.spend('build', c.cost);
    b.size = c.to;
    b.value += c.cost;
    GameEvents.emit('expandStarted', { b, from, to: c.to, cost: c.cost, nights: c.nights });
    Construction.start(b, c.nights, { from });
    return { ok: true, reason: null, cost: c.cost, b };
  },

  // the runway card's Lengthen: to `len` m where there is room (one end or both)
  extendRunway(id, len) {
    const b = run.byId.get(id), c = extendCheck(b, len);
    if (!c.ok) return this.fail('extendRunway', c);
    const from = { fromLen: b.len, fromX: b.x, fromY: b.y };
    Finance.spend('build', c.cost);
    b.x = c.fp.x; b.y = c.fp.y; b.w = c.fp.w; b.h = c.fp.h; b.len = len;
    b.value += c.cost;
    eachTile(b, (x, y, i) => { run.occ[i] = b.id; });
    prepareRunwayGround(c.zones);
    run.zonesDirty = true; run.linksDirty = true;
    GameEvents.emit('runwayExtendStarted', { b, from: from.fromLen, to: len, cost: c.cost, nights: c.nights });
    Construction.start(b, c.nights, from);
    return { ok: true, reason: null, cost: c.cost, b };
  },

  // an upgrade from the card: runway lights, ILS, fire trucks, ploughs, fuel trucks, a jet bridge
  upgrade(id, key) {
    const b = run.byId.get(id), c = upgradeCheck(b, key);
    if (!c.ok) return this.fail('upgrade', c);
    Finance.spend('build', c.cost);
    b.up = b.up || {};
    b.up[key] = (b.up[key] || 0) + 1;
    b.value += c.cost;
    GameEvents.emit('upgraded', { b, key, level: b.up[key], cost: c.cost });
    return { ok: true, reason: null, cost: c.cost, b, level: b.up[key] };
  },

  fail(tool, c) {
    GameEvents.emit('cantBuild', { tool, reason: c.reason });
    return { ok: false, reason: c.reason, cost: c.cost || 0 };
  }
};

// ── helpers that change the game (only Actions call them) ──

function addBuilding(props) {
  const id = nextId();
  const b = Object.assign({ id, type: null, x: 0, y: 0, w: 1, h: 1, dir: 0, variant: Math.floor(hash2(id, game.seed, 91) * 8), value: 0, build: null, up: {} }, props);
  game.buildings.push(b);
  run.byId.set(b.id, b);
  eachTile(b, (x, y, i) => { run.occ[i] = b.id; });
  run.linksDirty = true;
  if (b.type === 'runway') run.zonesDirty = true;
  mapChanged(b.x, b.y, b.x + b.w - 1, b.y + b.h - 1);
  return b;
}
// takes b off the map, gives DEMOLISH_REFUND of its value back → the refund
function removeBuilding(b) {
  eachTile(b, (x, y, i) => { if (run.occ[i] === b.id) run.occ[i] = 0; });
  game.buildings.splice(game.buildings.indexOf(b), 1);
  run.byId.delete(b.id);
  run.linksDirty = true;
  if (b.type === 'runway') run.zonesDirty = true;
  const refund = Math.round(b.value * DEMOLISH_REFUND);
  Finance.earn('refund', refund);
  mapChanged(b.x, b.y, b.x + b.w - 1, b.y + b.h - 1);
  GameEvents.emit('demolished', { b, refund });
  return refund;
}
// the ground under something new: forest cleared, rock levelled, water filled
function levelTile(i) {
  const t = game.terrain[i];
  if (t === T_FOREST || t === T_ROCK || t === T_WATER) game.terrain[i] = T_GRASS;
}
function prepareGround(tiles) { for (const [x, y] of tiles) levelTile(idx(x, y)); }
function prepareRunwayGround(z) {
  for (const [x, y] of z.tiles) if (inMap(x, y)) levelTile(idx(x, y));
  for (const [x, y] of z.strip) if (inMap(x, y) && game.terrain[idx(x, y)] === T_FOREST) game.terrain[idx(x, y)] = T_GRASS;
  const xs = z.strip.map((p) => p[0]), ys = z.strip.map((p) => p[1]);
  mapChanged(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
}
