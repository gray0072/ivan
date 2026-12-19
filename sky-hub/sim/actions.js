'use strict';

// Sky Hub — the only entry the UI calls to change the airport: place a building, a runway or a terminal, draw a line
// or a rectangle (taxiways, roads, fences, the bulldozer; apron, land, houses), demolish (DEMOLISH_REFUND of its value
// back), move a building (free: MOVE_SHARE is 0), expand a terminal, lengthen a runway, make a road tunnel longer or shorter (a move of
// its ends: the new tiles paid, nothing back), buy an upgrade from a card. Each asks sim/placement.js first, pays
// through sim/finance.js, starts the work in sim/construction.js, returns { ok, reason, cost, … } and emits an event
// (placed, lineBuilt, landBought, housesBought, bulldozed, demolished, moved, expandStarted, runwayExtendStarted, upgraded;
// cantBuild { tool, reason } when it cannot). Session 2 adds the played day's hands — do a task of the tray (one tap
// or a choice), Q for the oldest, drag a plane to a stand — and the terminal's counters, lanes and booths (open, buy),
// its shop places, the charge levels by terminal kind, the answer to an airline's offer and the loan; these return
// { ok, reason, … } too. Session 3: the services' levels (a team, a system, fire or retrain the jobs it frees), the
// chiefs, the unions' talks, drills and training. Session 4: resurface a runway (Safety's worn pavements), say no to an
// owner's ask, continue from a checkpoint (after the bankruptcy or from the pause). Used by ui/ (the build bar, the ghost, the card, the tray, the screens), the cheats and the tools.

const Actions = {
  // any tool of the build bar: o as placement.js describes (a centre and axis, a top corner and dir, or x0..y1)
  place(toolId, o) {
    const tool = TOOL_BY_ID[toolId];
    if (!tool) return { ok: false, reason: tr('No such tool'), cost: 0 };
    if (tool.drag) return this.tiles(toolId, o.x0, o.y0, o.x1, o.y1);
    const c = placeCheck(toolId, o);
    if (!c.ok) return this.fail(toolId, c);
    takeGround(c.fix);    // (round 7 · Ж) o.buy: a building's or a terminal's land bought, its hills levelled, its water filled first
    let b;
    if (tool.type === 'runway') {
      takeLand(c);          // (round 6 · group 7) o.buy: the land and the water beside the runway are bought and filled with it
      b = addBuilding({ type: 'runway', x: c.fp.x, y: c.fp.y, w: c.fp.w, h: c.fp.h, dir: 0, axis: c.fp.axis, len: tool.len,
        value: Math.round(BUILDINGS.runway.price[tool.len] * priceMul()), since: game.month });
      prepareRunwayGround(c.zones);
    } else if (tool.type === 'terminal') {
      b = addBuilding({ type: 'terminal', kind: tool.kind, size: 0, x: c.fp.x, y: c.fp.y, w: c.fp.w, h: c.fp.h, dir: c.fp.dir,
        value: Math.round(TERMINALS[tool.kind][0].price * priceMul()) });
      Terminal.ensure(b);
      prepareGround(c.tiles);
    } else if (tool.type === 'tunnel') {
      takeRoadUnder(c.tiles);      // (a road on an end's tile becomes the tunnel's ramp)
      b = addBuilding({ type: 'tunnel', x: c.fp.x, y: c.fp.y, w: c.fp.w, h: c.fp.h, dir: 0, axis: c.fp.axis, len: c.fp.len, value: Math.round(tunnelPrice(c.fp.len)) });
      prepareGround(c.tiles);
    } else {
      b = addBuilding({ type: tool.type, x: c.fp.x, y: c.fp.y, w: c.fp.w, h: c.fp.h, dir: c.fp.dir,
        value: Math.round(BUILDINGS[tool.type].price * priceMul()) });
      if (!BUILDINGS[tool.type].onApron) prepareGround(c.tiles);
    }
    Finance.spend('build', c.cost);
    const nights = tool.type === 'runway' ? BUILDINGS.runway.nights[tool.len] : tool.type === 'terminal' ? TERMINALS[tool.kind][0].nights : BUILDINGS[tool.type].nights;
    const fx = c.fix && c.fix.go ? c.fix : null;
    const all = c.cost + (c.land || 0) + (c.reclaim || 0) + (fx ? fx.extra : 0);
    GameEvents.emit('placed', { b, cost: all, nights, tool: toolId });
    Construction.start(b, nights);
    return { ok: true, reason: null, cost: all, b, warnings: c.warnings, lacks: c.lacks || [], bought: c.buy ? c.buy.length : fx ? fx.buy.length : 0,
      filled: c.reclaim > 0 ? c.water.length : fx ? fx.water.length : 0, levelled: fx ? fx.hills.length : 0 };
  },

  // a line (taxiway, road, fence, bulldozer: an L) or a rectangle (apron, buyLand, buyHouses), as far as the money goes. (Round 7 · Ж) `buy`:
  // a paving or a fence buys the land under it and levels the hills on its way (the player's drawn line; the bot draws without it)
  tiles(toolId, x0, y0, x1, y1, buy) {
    const tool = TOOL_BY_ID[toolId];
    const c = placeCheck(toolId, { x0, y0, x1, y1, buy: !!buy });
    let bought = 0, levelled = 0;
    if (!c.ok) return this.fail(toolId, c);
    let count = 0, spent = 0, refund = 0, short = false;
    let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
    for (const s of c.steps) {
      if (game.money < s.cost) { short = true; break; }
      const i = idx(s.x, s.y);
      switch (tool.type) {
        case 'taxiway': case 'apron': case 'road': case 'fence':
          // (round 7 · Ж) the land under it bought, a hill levelled, with the line
          if (s.land) { game.owned[i] = 1; Finance.spend('land', s.land); bought++; }
          if (s.level) { game.terrain[i] = T_GRASS; game.elev[i] = 0; game.dens[i] = 0; game.owned[i] = 1; run.terrainV++; levelled++; }
          game.layer[i] = { taxiway: L_TAXIWAY, apron: L_APRON, road: L_ROAD, fence: L_FENCE }[tool.type];
          levelTile(i);
          Finance.spend('build', s.cost - (s.land || 0));
          break;
        case 'buyLand':
          game.owned[i] = 1;
          Finance.spend('land', s.cost);
          break;
        case 'reclaim':
          game.terrain[i] = T_GRASS; game.elev[i] = 0; game.dens[i] = 0; game.owned[i] = 1;
          Finance.spend('build', s.cost - (s.land || 0));
          if (s.land) Finance.spend('land', s.land);
          run.terrainV++;
          break;
        case 'levelHills':
          game.terrain[i] = T_GRASS; game.elev[i] = 0; game.dens[i] = 0; game.owned[i] = 1;
          Finance.spend('build', s.cost - (s.land || 0));
          if (s.land) Finance.spend('land', s.land);
          run.terrainV++;
          break;
        case 'buyHouses':
          game.terrain[i] = T_GRASS; game.dens[i] = 0; game.owned[i] = 1;
          Finance.spend('land', s.cost);
          run.terrainV++;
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
    if (levelled) run.zonesDirty = true;
    const data = { tool: toolId, count, cost: spent, short, bought, levelled };
    if (tool.type === 'buyLand') GameEvents.emit('landBought', data);
    else if (tool.type === 'buyHouses') { run.zonesDirty = true; GameEvents.emit('housesBought', data); }
    else if (tool.type === 'reclaim') GameEvents.emit('reclaimed', data);
    else if (tool.type === 'levelHills') { run.zonesDirty = true; GameEvents.emit('hillsLevelled', data); }
    else if (tool.type === 'bulldoze') GameEvents.emit('bulldozed', Object.assign(data, { refund }));
    else GameEvents.emit('lineBuilt', data);
    if (short) GameEvents.emit('cantBuild', { tool: toolId, reason: tr('Not enough money'), short: Math.max(1, Math.round(c.cost - spent)), cost: Math.round(c.cost) });
    return { ok: count > 0, reason: short ? tr('Not enough money') : null, cost: spent, count, refund, bought, levelled };
  },
  line(toolId, x0, y0, x1, y1) { return this.tiles(toolId, x0, y0, x1, y1); },
  rect(toolId, x0, y0, x1, y1) { return this.tiles(toolId, x0, y0, x1, y1); },

  // the card's Demolish: DEMOLISH_REFUND of its value back
  demolish(id) {
    const b = run.byId.get(id);
    if (!b) return { ok: false, reason: tr('No such building'), cost: 0 };
    const refund = removeBuilding(b);
    return { ok: true, reason: null, cost: 0, refund };
  },

  // the card's Move: the building is picked up and set down at o (as placeCheck's o for its tool) for MOVE_SHARE of its
  // value (0: free; only a new embankment over water costs). Its value, age and fittings go with it: nothing is refunded
  // or charged but that, so a refused or failed move changes nothing
  move(id, o) {
    const b = run.byId.get(id);
    if (!b) return { ok: false, reason: tr('No such building'), cost: 0 };
    const c = moveCheck(b, o);
    if (!c.ok) return this.fail('move', c);
    const from = { x: b.x, y: b.y, w: b.w, h: b.h };
    eachTile(b, (x, y, i) => { if (run.occ[i] === b.id) run.occ[i] = 0; });
    if (b.type === 'runway') takeLand(c);          // (round 6 · group 7) o.buy: the land and the water beside the runway at the new place
    else takeGround(c.fix);                        // (round 7 · Ж) a building's: its land, hills and water at the new place
    b.x = c.fp.x; b.y = c.fp.y; b.w = c.fp.w; b.h = c.fp.h;
    delete b.edgeOld;                              // (round 8) an old save's stand on a closed part of a terminal's edge follows the rule once moved
    // (a moved runway keeps its pavement's age: a free move must not be a free resurfacing)
    if (b.type === 'runway') b.axis = c.fp.axis; else b.dir = c.fp.dir || 0;
    // a tunnel moved, made longer or shorter: its axis and length; what it paid stays its value (made shorter, nothing comes back)
    if (b.type === 'tunnel') { b.axis = c.fp.axis; b.len = c.fp.len; b.value += Math.max(0, c.cost - moveFee(b)); takeRoadUnder(c.tiles); }
    eachTile(b, (x, y, i) => { run.occ[i] = b.id; });
    if (b.type === 'runway') { prepareRunwayGround(c.zones); run.zonesDirty = true; }
    else if (!BUILDINGS[b.type] || !BUILDINGS[b.type].onApron) prepareGround(c.tiles);
    run.linksDirty = true;
    if (c.cost > 0) Finance.spend('build', c.cost);
    const m = b.type === 'tunnel' ? 1 : 0;           // (a tunnel: the roads at its old and new ends redraw their links)
    mapChanged(from.x - m, from.y - m, from.x + from.w - 1 + m, from.y + from.h - 1 + m);
    mapChanged(b.x - m, b.y - m, b.x + b.w - 1 + m, b.y + b.h - 1 + m);
    const all = c.cost + (c.land || 0) + (c.reclaim || 0) + (c.fix && c.fix.go ? c.fix.extra : 0);
    GameEvents.emit('moved', { b, from, cost: all });
    return { ok: true, reason: null, cost: all, b, warnings: c.warnings, moveWarnings: c.moveWarnings || [] };
  },

  // the tunnel card's Longer / Shorter: one tile more or one less under the ground, as a move of its ends (moveCheck): a longer one pays
  // for the new tile, a shorter one gets nothing back. It changes at the end that keeps its roads joined (Longer: an end on a straight
  // road takes the road's next tile, at a corner it would lose it; Shorter: an end may come in only onto a free tile, and the tile it
  // leaves becomes road when a road came to that end, so the road still reaches it), the far end when both do
  resizeTunnel(id, delta) {
    const b = run.byId.get(id);
    if (!b || b.type !== 'tunnel') return { ok: false, reason: tr('No such building'), cost: 0 };
    const [a, e] = tunnelEnds(b), len = b.len + (delta > 0 ? 1 : -1), k = delta > 0 ? -1 : 1;     // k: out (−1) or in (1) along the end's inward step
    const paved = (x, y) => inMap(x, y) && (game.layer[idx(x, y)] === L_ROAD || game.layer[idx(x, y)] === L_HIGHWAY);
    // the ends' tiles that become road when the end leaves them (Shorter only)
    const refill = delta < 0 ? [a, e].filter((t) => paved(t.ox, t.oy)).map((t) => [t.x, t.y]) : [];
    const roadAt = (x, y) => paved(x, y) || refill.some(([u, v]) => u === x && v === y);
    const tries = [[a.x, a.y, e.x + k * e.dx, e.y + k * e.dy], [a.x + k * a.dx, a.y + k * a.dy, e.x, e.y]];
    let best = null, c = null;
    for (const [x0, y0, x1, y1] of tries) {
      c = moveCheck(b, { x0, y0, x1, y1 });
      if (!c.ok) continue;
      const roads = tunnelEnds(c.fp).filter((t) => roadAt(t.ox, t.oy)).length;
      if (!best || roads > best.roads) best = { o: { x0, y0, x1, y1 }, roads };
    }
    if (!best) return this.fail('resizeTunnel', c);
    const r = this.move(id, best.o);
    if (r.ok) {
      for (const [x, y] of refill) {
        const i = idx(x, y);
        if (run.occ[i] !== b.id && game.layer[i] === L_NONE) { game.layer[i] = L_ROAD; mapChanged(x - 1, y - 1, x + 1, y + 1); }
      }
    }
    return Object.assign(r, { len });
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
  // (playtest A40: `buy` — the land under the longer runway and its strip that is not yours is bought with it, one button)
  extendRunway(id, len, buy) {
    const b = run.byId.get(id), c = extendCheck(b, len, buy ? { buyLand: true, reclaim: true } : undefined);
    if (!c.ok) return this.fail('extendRunway', c);
    const from = { fromLen: b.len, fromX: b.x, fromY: b.y };
    takeLand(c);          // (round 6 · group 7) the land and the water beside the longer runway, in the same action
    Finance.spend('build', c.cost);
    b.x = c.fp.x; b.y = c.fp.y; b.w = c.fp.w; b.h = c.fp.h; b.len = len;
    b.since = game.month;           // new pavement
    b.value += c.cost;
    eachTile(b, (x, y, i) => { run.occ[i] = b.id; });
    prepareRunwayGround(c.zones);
    run.zonesDirty = true; run.linksDirty = true;
    GameEvents.emit('runwayExtendStarted', { b, from: from.fromLen, to: len, cost: c.cost, nights: c.nights });
    Construction.start(b, c.nights, from);
    return { ok: true, reason: null, cost: c.cost + (c.land || 0) + (c.reclaim || 0), b, bought: c.buy ? c.buy.length : 0, filled: c.reclaim > 0 ? c.water.length : 0 };
  },

  // an upgrade from the card: runway lights, ILS, fire trucks, ploughs, fuel trucks, a jet bridge
  upgrade(id, key) {
    const b = run.byId.get(id), c = upgradeCheck(b, key);
    if (!c.ok) return this.fail('upgrade', c);
    Finance.spend('build', c.cost);
    b.up = b.up || {};
    b.up[key] = (b.up[key] || 0) + 1;
    b.value += c.cost;
    run.linksDirty = true;          // a jet bridge changes the stands, runway lights the schedule
    GameEvents.emit('upgraded', { b, key, level: b.up[key], cost: c.cost });
    return { ok: true, reason: null, cost: c.cost, b, level: b.up[key] };
  },

  // ── the played day (session 2) ──
  // a task of the tray: one tap does the obvious thing; choice = a stand id for "choose a stand"
  doTask(id, choice) {
    const d = game.day, k = d && d.tasks.find((x) => x.id === id);
    if (!k) return { ok: false, reason: tr('The task is gone') };
    if (Tasks.doTask(id, choice)) return { ok: true, reason: null, task: k };
    return { ok: false, reason: k.kind === 'stand' ? tr('No free stand fits') : tr('Cannot do it now'), task: k };
  },
  // Q: the oldest task, one tap
  doOldest() {
    const k = Tasks.oldest();
    return k ? this.doTask(k.id) : { ok: false, reason: tr('No tasks') };
  },
  // a plane dragged to a stand: before it reaches one (its stand task done by the player, or a stand changed)
  assignStand(flightId, standId) {
    const f = Flights.get(flightId), st = Stands.get(standId);
    if (!f || !st) return { ok: false, reason: tr('No such flight or stand') };
    if (Flights.over(f) || f.inBlock !== null || f.st === 'taxiIn') return { ok: false, reason: tr('It is already on its way to a stand') };
    if (!Stands.fits(st, f.type)) return { ok: false, reason: st.code === 'C' ? tr('{type} does not fit a {code} stand', { type: AIRCRAFT[f.type].name, code: st.code }) : tr('{type} does not fit an {code} stand', { type: AIRCRAFT[f.type].name, code: st.code }) };
    if (!Stands.free(st, f)) return { ok: false, reason: tr('The stand is taken') };
    const k = game.day.tasks.find((x) => x.kind === 'stand' && x.target === f.id);
    if (k) return this.doTask(k.id, st.id);
    Stands.assign(f, st);
    return { ok: true, reason: null };
  },
  // the counters, lanes or booths open in a terminal today (up to those installed)
  setOpen(termId, what, n) {
    const b = run.byId.get(termId);
    if (!b || b.type !== 'terminal' || DESK_KINDS.indexOf(what) < 0 || !game.day) return { ok: false, reason: tr('No such thing') };
    Terminal.setOpen(b, what, n);
    // a queue task for it is done by the player
    const kind = { counters: 'checkin', lanes: 'lane', booths: 'booth' }[what];
    const k = game.day.tasks.find((x) => x.kind === kind && x.target === b.id);
    if (k && !Tasks.valid(kind, b.id)) { game.day.tasks = game.day.tasks.filter((x) => x !== k); game.day.st.tasks.player++; GameEvents.emit('taskDone', { task: k, by: 'player', late: false }); }
    return { ok: true, reason: null, open: Terminal.open(b, what) };
  },
  // one more counter, lane or booth installed (up to the terminal size's most)
  buyDesk(termId, what) {
    const b = run.byId.get(termId), c = Terminal.buyCheck(b, what);
    if (!c.ok) return this.fail('buyDesk', c);
    Finance.spend('build', c.cost);
    b.desks[what]++;
    b.value += c.cost;
    GameEvents.emit('deskBought', { b, what, n: b.desks[what], cost: c.cost });
    return { ok: true, reason: null, cost: c.cost, n: b.desks[what] };
  },
  // (round 6 · group 5: "Buy 10" / "Buy all") several desks at once: `count` a number or Infinity. As many as the money and the terminal's limit allow, in one purchase (one
  // event, one booking): { ok (at least one bought), n, wanted, cost, left, rest, stop: null | 'money' | 'max', room (still to buy), unit } — a partial purchase says why it stopped
  // (Terminal.buyPlan). Nothing is bought, and `cantBuild` says why, when not even one can be.
  buyDesks(termId, what, count) {
    const b = run.byId.get(termId), p = Terminal.buyPlan(b, what, count);
    if (!p.ok) return this.fail('buyDesk', { reason: p.reason, cost: p.stop === 'money' ? p.unit : 0 });
    Finance.spend('build', p.cost);
    b.desks[what] += p.n;
    b.value += p.cost;
    GameEvents.emit('deskBought', { b, what, n: b.desks[what], bought: p.n, cost: p.cost });
    return Object.assign(p, { ok: true, reason: null, room: p.room - p.n });
  },
  // several levels of a card's upgrade in a row (the fuel trucks, fire trucks, ploughs): the same rules (placement.js upgradePlan)
  upgradeMany(id, key, count) {
    const b = run.byId.get(id), p = upgradePlan(b, key, count);
    if (!p.ok) return this.fail('upgrade', { reason: p.reason, cost: p.stop === 'money' ? p.unit : 0, needs: p.needs });
    Finance.spend('build', p.cost);
    b.up = b.up || {};
    b.up[key] = (b.up[key] || 0) + p.n;
    b.value += p.cost;
    run.linksDirty = true;
    GameEvents.emit('upgraded', { b, key, level: b.up[key], bought: p.n, cost: p.cost });
    return Object.assign(p, { ok: true, reason: null, b, level: b.up[key], room: p.room - p.n });
  },
  // jet bridges on a terminal's contact stands, E and F first (Stands.bridgePlan)
  bridges(termId, count) {
    const p = Stands.bridgePlan(termId, count);
    if (!p.ok) return this.fail('upgrade', { reason: p.reason, cost: p.stop === 'money' ? p.unit : 0, needs: p.needs });
    let spent = 0;
    for (const sid of p.ids) {
      const b = run.byId.get(sid), c = upgradeCheck(b, 'bridge');
      if (!c.ok) break;
      Finance.spend('build', c.cost);
      b.up = b.up || {};
      b.up.bridge = (b.up.bridge || 0) + 1;
      b.value += c.cost;
      spent += c.cost;
      GameEvents.emit('upgraded', { b, key: 'bridge', level: b.up.bridge, cost: c.cost });
    }
    run.linksDirty = true;
    return Object.assign(p, { ok: true, reason: null, cost: spent, room: p.room - p.n });
  },
  // a shop place's brand: a brand id, or null to close it (it fills again at a night)
  setShop(termId, place, brandId) {
    const b = run.byId.get(termId);
    if (!b || b.type !== 'terminal') return { ok: false, reason: tr('No such terminal') };
    Terminal.ensure(b);
    if (!(place >= 0 && place < b.shops.length)) return { ok: false, reason: tr('No such place') };
    if (brandId !== null && !Terminal.brandOk(b, place, brandId)) return { ok: false, reason: tr('This brand cannot open here') };
    b.shops[place] = brandId;
    GameEvents.emit('shopSet', { b, place, brand: brandId });
    return { ok: true, reason: null };
  },
  // the charges of a terminal kind: 'low' | 'normal' | 'high'
  setCharges(kind, level) {
    if (!TERMINAL_KINDS[kind] || !CHARGE_LEVELS[level]) return { ok: false, reason: tr('No such level') };
    const from = game.charges[kind];
    game.charges[kind] = level;
    GameEvents.emit('charges', { kind, level, from });
    return { ok: true, reason: null };
  },
  // an airline's offer: 'accept' | 'discount' | 'no'
  answerOffer(choice) { return Airlines.answer(choice); },
  takeLoan(amount) { return Loans.take(amount); },
  repayLoan(amount) { return Loans.repay(amount); },
  // the off-season promotion (sim/calendar.js; Finance)
  startPromo() { return Calendar.startPromo(); },
  // the marketing campaign (round 2 · T2; sim/calendar.js)
  startCampaign() { return Calendar.startCampaign(); },
  // round 3 · LATE: a level of a grand programme (sim/programmes.js)
  buyProgramme(id) { return Programmes.buy(id); },

  // ── people and automation (session 3) ──
  // a service to a level 0..3 (up or down); how = 'retrain' | 'fire' for the jobs it frees → Systems.check's numbers
  // (Systems.check(dom, lv, how) first shows them on the card)
  setLevel(dom, lv, how) { return Systems.setLevel(dom, lv, how); },
  // a team for a service worked by hand (level 1)
  hireTeam(dom) { return Systems.setLevel(dom, 1); },
  // the next system (level 2 from the hands or a team, 3 from a system)
  buySystem(dom, how) { return Systems.setLevel(dom, Math.max(2, Systems.level(dom) + 1), how); },
  // one of the department's two candidates (i 0 | 1) becomes its chief
  hireChief(dept, i) {
    const c = People.hireChief(dept, i);
    return c ? { ok: true, reason: null, chief: c } : { ok: false, reason: tr('No such candidate') };
  },
  // neither candidate: another pair at the next dawn
  passChiefs(dept) { return People.passChiefs(dept) ? { ok: true, reason: null } : { ok: false, reason: tr('No candidates to turn down') }; },
  // the answer to a union's talks: the raise offered (0.03 = 3 %) → { ok, accepted, chance, strike }
  answerUnion(dept, offer) { return People.answer(dept, offer); },
  // a drill day for a system (or every system that needs one)
  drill(dom) { return Systems.drill(dom); },
  drillAll() {
    let n = 0, cost = 0;
    for (const k of Systems.list()) { const r = Systems.drill(k); if (r.ok) { n++; cost += r.cost; } }
    return n ? { ok: true, reason: null, n, cost } : { ok: false, reason: tr('No drill needed') };
  },
  // round 6 · group 8: a level of the technical service (0..3, up or down), the express repair of a failure that has happened
  setService(lv) { return TechService.setLevel(lv); },
  expressRepair(dom) { return TechService.express(dom); },
  // round 7 · Л: the backup servers on or off
  setBackup(on) { return Redundancy.set(on); },
  // training a team: skill up
  train(dept) { return People.train(dept); },

  // ── session 4 ──
  // the runway card's Resurface: new pavement (Safety's wear starts again), RESURFACE_SHARE of its price
  resurfaceCost(id) { const b = run.byId.get(id); return b && b.type === 'runway' ? Math.round(BUILDINGS.runway.price[b.len] * priceMul() * RESURFACE_SHARE) : 0; },
  resurface(id) {
    const b = run.byId.get(id);
    if (!b || b.type !== 'runway' || b.build) return { ok: false, reason: tr('No such runway'), cost: 0 };
    const cost = this.resurfaceCost(id);
    if (game.money < cost) return this.fail('resurface', { reason: tr('Not enough money'), cost });
    Finance.spend('build', cost);
    b.since = game.month;
    b.value += Math.round(cost / 2);
    GameEvents.emit('resurfaced', { b, cost });
    return { ok: true, reason: null, cost, b };
  },
  // say no to an owner's ask: the next one opens
  dismissAsk(id) { return Asks.dismiss(id); },
  takeAsk(id) { return Asks.take(id); },   // (round 3 · LATE) an ask from the later list opens again
  // continue from a checkpoint (the bankruptcy screen, the pause's Saves); difficulty: the screen's choice
  restoreCheckpoint(id, difficulty) {
    const g = Checkpoints.restore(id, difficulty);
    return g ? { ok: true, reason: null } : { ok: false, reason: tr('This checkpoint cannot be loaded') };
  },

  fail(tool, c) {
    // reason: the refusal itself (the same text for one tile or sixteen: the UI tells the strip's from the approach's by it);
    // detail: the same with its tile count ("…: 16 tiles") when there are several (round 5 · H3: the hint never matched it)
    // (round 6 · group 7: a runway's refusal for money names the whole price, the land and the water beside it with the runway: `total`)
    const cost = c.total || c.cost || 0;
    GameEvents.emit('cantBuild', { tool, reason: c.reason, detail: c.detail || c.reason, short: c.short || 0, cost });
    return { ok: false, reason: c.reason, detail: c.detail || c.reason, cost, short: c.short || 0, needs: c.needs || null };
  }
};

// ── helpers that change the game (only Actions call them) ──

// (round 6 · group 7) what a runway's one-click purchase takes with it: every tile of c.buy becomes yours (the land's price), and the water beside the
// runway (c.water, when c.reclaim says it is paid for) becomes flat ground at the Reclaim tool's price. One booking each, one event each; nothing when c has neither
function takeLand(c) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const grow = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
  if (c.buy && c.buy.length) {
    for (const [x, y] of c.buy) { game.owned[idx(x, y)] = 1; grow(x, y); }
    Finance.spend('land', c.land);
    GameEvents.emit('landBought', { tool: 'buyLand', count: c.buy.length, cost: c.land, short: false });
  }
  if (c.reclaim > 0 && c.water && c.water.length) {
    for (const [x, y] of c.water) { const i = idx(x, y); game.terrain[i] = T_GRASS; game.elev[i] = 0; game.dens[i] = 0; game.owned[i] = 1; grow(x, y); }
    Finance.spend('build', c.reclaim);
    run.terrainV++;
    GameEvents.emit('reclaimed', { tool: 'reclaim', count: c.water.length, cost: c.reclaim, short: false });
  }
  if (x0 !== Infinity) mapChanged(x0, y0, x1, y1);
}

// (round 7 · Ж) what a building or a terminal takes with it (f: placement's groundFix with `go`): the land bought, the hills levelled,
// the water filled — the same moves and events as the tools Buy land, Level hills and Reclaim land
function takeGround(f) {
  if (!f || !f.go) return;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const grow = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
  if (f.buy.length) {
    for (const [x, y] of f.buy) { game.owned[idx(x, y)] = 1; grow(x, y); }
    Finance.spend('land', f.land);
    GameEvents.emit('landBought', { tool: 'buyLand', count: f.buy.length, cost: f.land, short: false });
  }
  if (f.hills.length) {
    for (const [x, y] of f.hills) { const i = idx(x, y); game.terrain[i] = T_GRASS; game.elev[i] = 0; game.dens[i] = 0; game.owned[i] = 1; grow(x, y); }
    Finance.spend('build', f.level);
    run.terrainV++; run.zonesDirty = true;
    GameEvents.emit('hillsLevelled', { tool: 'levelHills', count: f.hills.length, cost: f.level, short: false });
  }
  if (f.water.length) {
    for (const [x, y] of f.water) { const i = idx(x, y); game.terrain[i] = T_GRASS; game.elev[i] = 0; game.dens[i] = 0; game.owned[i] = 1; grow(x, y); }
    Finance.spend('build', f.fill);
    run.terrainV++;
    GameEvents.emit('reclaimed', { tool: 'reclaim', count: f.water.length, cost: f.fill, short: false });
  }
  if (x0 !== Infinity) mapChanged(x0, y0, x1, y1);
}

function addBuilding(props) {
  const id = nextId();
  const b = Object.assign({ id, type: null, x: 0, y: 0, w: 1, h: 1, dir: 0, variant: Math.floor(hash2(id, game.seed, 91) * 8), value: 0, build: null, up: {} }, props);
  game.buildings.push(b);
  run.byId.set(b.id, b);
  eachTile(b, (x, y, i) => { run.occ[i] = b.id; });
  run.linksDirty = true;
  if (b.type === 'runway') run.zonesDirty = true;
  const m = b.type === 'tunnel' ? 1 : 0;           // (a tunnel: the roads at its ends draw their link into it)
  mapChanged(b.x - m, b.y - m, b.x + b.w - 1 + m, b.y + b.h - 1 + m);
  return b;
}
// a road on the tiles of a tunnel's ends is taken up: the end is the tunnel's own ramp
function takeRoadUnder(tiles) {
  for (const [x, y] of tiles) { const i = idx(x, y); if (game.layer[i] === L_ROAD) game.layer[i] = L_NONE; }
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
  const m = b.type === 'tunnel' ? 1 : 0;
  mapChanged(b.x - m, b.y - m, b.x + b.w - 1 + m, b.y + b.h - 1 + m);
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
