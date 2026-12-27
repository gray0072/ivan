'use strict';

// City Builder — building, upgrading, demolishing and repairing: where each thing may stand, what it
// costs, and the lines of road, embankment or bulldozer drawn with a drag; and what puts a mistake right: undo in the
// month it was built, move, close and open again, rebuild a ruin, repair in part. What the residents' money box pays of a price
// (boxShare, sim/titles.js) never comes back as money: it goes back into the box. Every change is reported
// as a game event (built, upgraded, roadBuilt, planted, bulldozed, moved, closed, opened, rebuilt, repaired, cantBuild). Used by
// game.js, ui/info.js and sim/wayout.js.

function isFlooded(x, y) {
  const f = city.flood;
  return !!f && f.dist[idx(x, y)] >= 0 && f.dist[idx(x, y)] < f.level;
}
function isHighway(x, y) { return y === city.highwayY && x < HIGHWAY_LEN; }
function nextToWater(x, y) {
  return DIRS.some(([dx, dy]) => inMap(x + dx, y + dy) && city.terrain[idx(x + dx, y + dy)] === T_WATER);
}
// a lot on the shore: one of its tiles at least touches water
function onShore(d, x, y) {
  for (let ty = y; ty < y + d.h; ty++) for (let tx = x; tx < x + d.w; tx++) if (nextToWater(tx, ty)) return true;
  return false;
}

// a refusal for want of money: how much is missing goes with it, so every text can say it
function tooDear(cost) { return { ok: false, cost, reason: 'Not enough money', short: cost - city.money }; }
function refuse(c) { GameEvents.emit('cantBuild', { reason: c.reason, short: c.short }); }

// can `type` stand with its top corner on (x, y)? → { ok, cost, reason, short }. moving: the building that is moved there
function placeCheck(type, x, y, moving) {
  const d = BUILDINGS[type];
  if (!moving && !unlocked(type)) return { ok: false, cost: d.price, reason: 'Not unlocked yet' };
  if (!moving && taken(type)) return { ok: false, cost: d.price, reason: 'The city has one already' };
  let cost = moving ? moveCost(moving) : d.price;
  for (let ty = y; ty < y + d.h; ty++) for (let tx = x; tx < x + d.w; tx++) {
    if (!inMap(tx, ty)) return { ok: false, cost, reason: 'Outside the map' };
    const i = idx(tx, ty);
    if (city.terrain[i] === T_WATER) return { ok: false, cost, reason: 'Can\'t build on water' };
    if ((run.occ[i] && !(moving && run.occ[i] === moving.id)) || city.road[i]) return { ok: false, cost, reason: 'Something is already here' };
    if (isFlooded(tx, ty)) return { ok: false, cost, reason: 'Flooded' };
    if (city.terrain[i] === T_FOREST) cost += FOREST_CLEAR_PRICE;
  }
  if (d.shore && !onShore(d, x, y)) return { ok: false, cost, reason: 'Only on the shore, next to water' };
  const own = moving ? cost : cost - boxShare(type, null, cost);
  if (own > 0 && city.money < own) return Object.assign(tooDear(own), { cost });
  return { ok: true, cost };
}

// one per city, and it stands (or its ruins do, which can be rebuilt)
function taken(type) { return !!BUILDINGS[type] && !!BUILDINGS[type].one && city.buildings.some((b) => b.type === type); }

function placeBuilding(type, x, y) {
  const c = placeCheck(type, x, y);
  if (!c.ok) { refuse(c); return null; }
  const d = BUILDINGS[type], box = boxShare(type, null, c.cost);
  const b = {
    id: city.nextId++, type, x, y, level: type === 'house' ? 1 : 0, residents: 0, workers: 0,
    happy: 50, happyMonths: 0, sadMonths: 0, damaged: false, fire: 0, ruin: false, connected: false,
    variant: Math.floor(Math.random() * 8), up: 0, builtAt: city.month
  };
  if (type === 'beach') b.variant = beachLook(x, y);
  for (let ty = y; ty < y + d.h; ty++) for (let tx = x; tx < x + d.w; tx++) {
    const i = idx(tx, ty);
    if (city.terrain[i] === T_FOREST) (b.cut = b.cut || []).push(i);
    else if (city.terrain[i] === T_YOUNG) (b.dug = b.dug || []).push(i);
    city.terrain[i] = T_GRASS;
    run.occ[i] = b.id;
  }
  keepSafe(b);
  city.buildings.push(b);
  run.byId.set(b.id, b);
  payFor(b, c.cost, box);
  run.linksDirty = true;
  GameEvents.emit('built', { b, cost: c.cost, big: d.w * d.h > 1 });
  return b;
}

// a beach is drawn with the water where it is on this tile; every second one has another umbrella
function beachLook(x, y) { return waterSides(x, y) + ((x + y) % 2) * 16; }

function removeBuilding(b) {
  const d = def(b);
  for (let ty = b.y; ty < b.y + d.h; ty++) for (let tx = b.x; tx < b.x + d.w; tx++) run.occ[idx(tx, ty)] = 0;
  city.buildings.splice(city.buildings.indexOf(b), 1);
  run.byId.delete(b.id);
  forget((b.residents || 0) + (b.away || 0));
  run.trucks = run.trucks.filter((t) => t.target !== b && t.station !== b);
  run.linksDirty = true;
}

// ---------- lines: road, embankment, trees, bulldozer ----------

// the tiles from (x0, y0) to (x1, y1): first along the longer side, then the shorter one (an L)
function lineTiles(x0, y0, x1, y1) {
  const out = [];
  const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0);
  let x = x0, y = y0;
  const push = () => { if (inMap(x, y)) out.push([x, y]); };
  const alongX = () => { while (x !== x1) { x += dx; push(); } };
  const alongY = () => { while (y !== y1) { y += dy; push(); } };
  push();
  if (Math.abs(x1 - x0) >= Math.abs(y1 - y0)) { alongX(); alongY(); } else { alongY(); alongX(); }
  return out;
}

// built this month and nothing won by it yet: taking it away undoes it, for the whole price. All that counts (jobs,
// happiness, money, titles) is counted at the month's end; a fire station that has sent help is no longer new
// (dispatch in sim/disasters.js), and a rebuilt or repaired ruin never is.
function isNew(b) { return b.builtAt === city.month && !b.ruin && !b.damaged && !b.fire; }
// what it costs to take a building away: less than 0 is what comes back
function demolishCost(b) {
  if (b.ruin || b.damaged || b.fire) return BULLDOZE_PRICE;
  if (isNew(b)) return (b.gone || []).reduce((s, g) => s - g.cost, 0) - (def(b).price - (b.boxed || 0) + (b.cut ? b.cut.length * FOREST_CLEAR_PRICE : 0));
  // (a hall of the fair opened this month comes back whole; the box may have paid for the trees too: that is no debt)
  const fresh = freshPrice(b) - freshBox(b);
  return -Math.round(Math.max(0, def(b).price - (b.boxed || 0) - fresh) * DEMOLISH_REFUND) - fresh;
}
// … and what goes back into the residents' box
function boxBack(b) { return !b.boxed || b.ruin || b.damaged || b.fire ? 0 : isNew(b) ? b.boxed : freshBox(b) + Math.round((b.boxed - freshBox(b)) * DEMOLISH_REFUND); }
// off the map; an undo puts back the trees that were cut for it, and the buildings that made room for it
function takeAway(b) {
  const box = boxBack(b), gone = isNew(b) && b.gone;
  if (box) city.box = (city.box || 0) + box;
  if (isNew(b) && b.cut) for (const i of b.cut) city.terrain[i] = T_FOREST;
  if (isNew(b) && b.dug) for (const i of b.dug) city.terrain[i] = T_YOUNG;     // city.planted still knows when they were planted
  removeBuilding(b);
  if (gone) for (const g of gone) putBack(g.b);
}
// a building that was taken away stands again as it was
function putBack(b) {
  const d = def(b);
  city.buildings.push(b);
  run.byId.set(b.id, b);
  for (let y = b.y; y < b.y + d.h; y++) for (let x = b.x; x < b.x + d.w; x++) { run.occ[idx(x, y)] = b.id; city.terrain[idx(x, y)] = T_GRASS; }
  forget(-((b.residents || 0) + (b.away || 0)));
}
// builds on a lot that is not free: what stands there goes first (clearCheck, sim/titles.js). While the month goes on, Undo puts it back
function placeCleared(type, x, y) {
  const c = clearCheck(type, x, y);
  if (!c.ok) { refuse(c); return null; }
  const gone = c.list.map((b) => ({ b, cost: demolishCost(b) }));
  for (const g of gone) { city.money -= g.cost; takeAway(g.b); }
  const b = placeBuilding(type, x, y);
  if (b) { b.gone = gone; GameEvents.emit('bulldozed', { count: gone.length, cost: c.back }); }
  else for (const g of gone) { city.money += g.cost; putBack(g.b); }      // (it does not happen: clearCheck has asked all of it)
  return b;
}

// what one tile of a line costs (less than 0: money back): { cost, ok } (ok = false: this tile is skipped)
function lineTileCost(tool, x, y) {
  const i = idx(x, y);
  if (tool === 'road') {
    if (city.road[i]) return { ok: false, cost: 0, have: true };
    if (run.occ[i] || isFlooded(x, y)) return { ok: false, cost: 0 };
    let cost = city.terrain[i] === T_WATER ? BRIDGE_PRICE : ROAD_PRICE;
    if (city.terrain[i] === T_FOREST) cost += FOREST_CLEAR_PRICE;
    return { ok: true, cost };
  }
  if (tool === 'embankment') {
    if (!unlocked('embankment')) return { ok: false, cost: 0 };
    const c = placeCheck('embankment', x, y);
    return { ok: c.ok || c.reason === 'Not enough money', cost: c.cost };
  }
  if (tool === 'trees') {
    if (city.terrain[i] !== T_GRASS || run.occ[i] || city.road[i] || isFlooded(x, y)) return { ok: false, cost: 0, have: city.terrain[i] === T_FOREST || city.terrain[i] === T_YOUNG };
    return { ok: unlocked('trees'), cost: TREE_PRICE };
  }
  // bulldozer
  const b = buildingAt(x, y);
  if (b) return { ok: true, cost: demolishCost(b), b };
  if (city.road[i] && !isHighway(x, y)) return { ok: true, cost: -Math.round((city.terrain[i] === T_WATER ? BRIDGE_PRICE : ROAD_PRICE) * ROAD_REFUND) };
  if (city.terrain[i] === T_FOREST) return { ok: true, cost: FOREST_CLEAR_PRICE };
  if (city.terrain[i] === T_YOUNG) return { ok: true, cost: plantedNow(i) ? -TREE_PRICE : 0 };
  return { ok: false, cost: 0 };
}

// the cost of the whole line (a building counted once), and the tiles that will change
function linePlan(tool, tiles) {
  let cost = 0;
  const seen = new Set(), steps = [];
  for (const [x, y] of tiles) {
    const c = lineTileCost(tool, x, y);
    if (!c.ok) continue;
    if (c.b) { if (seen.has(c.b.id)) continue; seen.add(c.b.id); }
    cost += c.cost;
    steps.push({ x, y, cost: c.cost, b: c.b });
  }
  return { cost, steps };
}

// builds / clears the line as far as the money goes
function applyLine(tool, tiles) {
  const plan = linePlan(tool, tiles);
  let done = 0, spent = 0, short = false;
  for (const s of plan.steps) {
    if (s.cost > 0 && city.money < s.cost) { short = true; break; }
    const i = idx(s.x, s.y);
    if (tool === 'road') {
      city.road[i] = 1;
      if (city.terrain[i] !== T_WATER) city.terrain[i] = T_GRASS;
      city.money -= s.cost;
    } else if (tool === 'trees') {
      plantTree(i);
      city.money -= s.cost;
    } else if (tool === 'embankment') {
      if (!placeBuilding('embankment', s.x, s.y)) continue;
    } else {
      if (s.b) takeAway(s.b);
      else if (city.road[i]) city.road[i] = 0;
      else city.terrain[i] = T_GRASS;
      city.money -= s.cost;
    }
    spent += s.cost;
    done++;
  }
  if (done) {
    run.linksDirty = true;
    if (tool === 'road') GameEvents.emit('roadBuilt', { count: done, cost: spent });
    else if (tool === 'trees') GameEvents.emit('planted', { count: done, cost: spent });
    else if (tool === 'bulldoze') GameEvents.emit('bulldozed', { count: done, cost: spent });
  }
  if (short) refuse(tooDear(plan.cost - spent));
  else if (!done && tool !== 'embankment') GameEvents.emit('cantBuild', { reason: tool === 'bulldoze' ? 'Nothing to remove here' : tool === 'trees' ? 'Trees need a free tile of grass' : 'Can\'t build a road here' });
  return done;
}

// ---------- the info panel's buttons ----------

// can b be given its next level now? → { ok, cost, reason } (null: it has none)
const notNow = (b) => (b.fire ? 'It is on fire.' : b.mends ? 'The firefighters are mending it' : 'Repair it first');
function upgradeCheck(b) {
  const up = nextLevelOf(b);
  if (!up || b.ruin || b.type === 'worldFair') return null;            // (the fair's halls: openHall in sim/fair.js)
  const cost = up.price;
  if (!levelOpen(up)) return { ok: false, cost, reason: 'Not unlocked yet' };
  if (b.fire || b.damaged) return { ok: false, cost, reason: notNow(b) };
  if (b.closed) return { ok: false, cost, reason: 'Open it first' };
  const own = cost - boxShare(b.type, b, cost);
  if (own > 0 && city.money < own) return Object.assign(tooDear(own), { cost });
  return { ok: true, cost };
}
function upgrade(b) {
  const c = upgradeCheck(b);
  if (!c) return false;
  if (!c.ok) { refuse(c); return false; }
  payFor(b, c.cost, boxShare(b.type, b, c.cost));
  b.up++;
  keepSafe(b);
  run.happyDirty = true;
  GameEvents.emit('upgraded', { b, cost: c.cost });
  return true;
}

function repairCost(b) { return Math.round(def(b).price * REPAIR_SHARE); }
function mend(b) { b.damaged = false; b.wet = false; delete b.mends; }
function repair(b) {
  if (!b.damaged || b.fire || b.mends) return false;
  const cost = repairCost(b);
  if (city.money < cost) { refuse(tooDear(cost)); return false; }
  city.money -= cost;
  mend(b);
  run.happyDirty = true;
  GameEvents.emit('repaired', { b, cost });
  return true;
}
// what waits for the player's money (not what the firefighters mend by themselves: mendSaved in sim/disasters.js)
function damagedBuildings() { return city.buildings.filter((b) => b.damaged && !b.fire && !b.ruin && !b.mends); }
function repairAllCost() { return damagedBuildings().reduce((s, b) => s + repairCost(b), 0); }
// The order in which a list of works is done when the money does not cover all: the homes with the most people waiting for them
// first, and with them the work these people had, the cheapest a job first (who comes home to no work leaves again); then the rest,
// the homes first and the cheapest first
function workOrder(list, costOf) {
  const order = list.slice().sort((a, b) => (b.type === 'house') - (a.type === 'house') || (b.away || 0) - (a.away || 0) || costOf(a) - costOf(b) || a.id - b.id);
  const work = order.filter((b) => def(b).jobs).sort((a, b) => costOf(a) / def(a).jobs - costOf(b) / def(b).jobs), out = new Set();
  let people = city.stats.population, jobs = city.stats.jobs;
  for (const b of order) {
    if (b.away) for (people += b.away; work.length && people * WORKER_SHARE > jobs; jobs += def(work[0]).jobs, out.add(work.shift()));
    out.add(b);
  }
  return [...out];
}
// what the money covers of a list of works, in that order (what is too dear is left out, not all that comes after it) → { list, cost, all, rest ($ for the others) }
function affordable(list, costOf, money = city.money) {
  const order = workOrder(list, costOf);
  const out = [];
  let cost = 0, rest = 0;
  for (const b of order) { const c = costOf(b); if (cost + c <= money) { cost += c; out.push(b); } else rest += c; }
  return { list: out, cost, all: list.length, rest };
}
// repairs as many as the money allows; the event says how many are left and what they need
function repairAll() {
  const p = affordable(damagedBuildings(), repairCost);
  for (const b of p.list) mend(b);
  city.money -= p.cost;
  if (p.list.length) {
    run.happyDirty = true;
    GameEvents.emit('repaired', { count: p.list.length, all: p.all, rest: p.rest && p.rest - city.money });
  } else if (p.all) refuse(tooDear(p.rest));
  return p.list.length;
}
function demolish(b) {
  const cost = demolishCost(b);
  // something that gives money back can always go: in debt it is the way out
  if (cost > 0 && city.money < cost) { refuse(tooDear(cost)); return false; }
  city.money -= cost;
  takeAway(b);
  GameEvents.emit('bulldozed', { count: 1, cost });
  return true;
}

// ---------- ruins: rebuilt as they were, a house one level lower and empty (its residents may still be waiting) ----------
function rebuildCost(b) { return Math.round(def(b).price * REBUILD_SHARE); }
function rebuildLevel(b) { return b.type === 'house' ? Math.max(1, (b.was || 1) - 1) : b.level; }
function ruins() { return city.buildings.filter((b) => b.ruin); }
function raise(b) {
  b.level = rebuildLevel(b);
  b.ruin = b.closed = false;
  b.sadMonths = 0;
  b.happyMonths = b.type === 'house' ? Math.max(Math.floor(GROW_AFTER[b.level] / 2), GROW_AFTER[b.level] - 3) : 0;   // it grows back sooner than a new one, within RETURN_MONTHS
  b.builtAt = -1;                              // half the price was paid: an undo must not give the whole price
  keepSafe(b);
}
function rebuild(list) {
  const p = affordable(list.filter((b) => b.ruin), rebuildCost);
  p.list.forEach(raise);
  city.money -= p.cost;
  if (p.list.length) {
    run.linksDirty = true;
    GameEvents.emit('rebuilt', { count: p.list.length, all: p.all, rest: p.rest && p.rest - city.money });
  } else if (p.all) refuse(tooDear(p.rest));
  return p.list.length;
}

// Ruins and damaged buildings put right on credit: the money goes below zero for it. Only the way-out card offers it, and only for
// what pays it back soon (creditWay in sim/wayout.js)
function workCost(b) { return b.ruin ? rebuildCost(b) : repairCost(b); }
function workOnCredit(list) {
  const burnt = list.some((b) => b.ruin), cost = list.reduce((s, b) => s + workCost(b), 0);
  for (const b of list) if (b.ruin) raise(b); else mend(b);
  city.money -= cost;
  run.linksDirty = true;
  GameEvents.emit(burnt ? 'rebuilt' : 'repaired', { count: list.length, all: list.length, rest: 0 });
}

// ---------- closed: no upkeep, no jobs, no effect; nothing paid for it is lost ----------
function upkeepOf(b) { return Math.round(def(b).upkeep * DIFFICULTY[city.difficulty].upkeepMul); }
function canClose(b) { return def(b).upkeep > 0 && b.type !== 'embankment' && !b.ruin && !b.closed; }
function openCost(b) { return upkeepOf(b) * REOPEN_MONTHS; }
function closeBuilding(b) {
  if (!canClose(b)) return false;
  b.closed = true;
  run.happyDirty = true;
  GameEvents.emit('closed', { b });
  return true;
}
function openBuilding(b) {
  if (!b.closed || b.ruin) return false;
  const cost = openCost(b);
  if (city.money < cost) { refuse(tooDear(cost)); return false; }
  city.money -= cost;
  b.closed = false;
  b.openedAt = city.month;
  run.happyDirty = true;
  GameEvents.emit('opened', { b, cost });
  return true;
}

// ---------- moving: the building with its levels to another place, for a fifth of its price ----------
function moveCost(b) { return isNew(b) ? 0 : Math.round((def(b).price - freshPrice(b)) * MOVE_SHARE); }
// why it can't be moved now, or '' (a house: its people would have to follow, and a cottage is cheap)
function moveBlocked(b) {
  if (b.type === 'house' || b.ruin) return 'It can\'t be moved';
  if (b.fire || b.damaged) return notNow(b);
  if (run.trucks.some((t) => t.station === b)) return 'Its firefighters are out at a fire';
  const d = def(b), f = city.flood;            // moving out of the water's way would be cheaper than the repair
  if (f) for (let y = b.y; y < b.y + d.h; y++) for (let x = b.x; x < b.x + d.w; x++) if (f.dist[idx(x, y)] >= 0) return 'Wait until the water has gone down';
  return '';
}
function moveCheck(b, x, y) {
  const no = moveBlocked(b);
  if (no) return { ok: false, cost: moveCost(b), reason: no };
  if (x === b.x && y === b.y) return { ok: false, cost: moveCost(b), reason: 'Pick a new place' };
  return placeCheck(b.type, x, y, b);
}
function moveBuilding(b, x, y) {
  const c = moveCheck(b, x, y);
  if (!c.ok) { refuse(c); return false; }
  const d = def(b);
  const each = (fn) => { for (let ty = b.y; ty < b.y + d.h; ty++) for (let tx = b.x; tx < b.x + d.w; tx++) fn(idx(tx, ty)); };
  each((i) => { run.occ[i] = 0; });
  b.x = x; b.y = y;
  each((i) => { run.occ[i] = b.id; city.terrain[i] = T_GRASS; });
  delete b.cut;                                // the trees of its first place stay cut
  delete b.dug;
  delete b.gone;                               // … and what made room for it is gone
  if (b.type === 'beach') b.variant = beachLook(x, y);
  city.money -= c.cost;
  run.linksDirty = true;
  GameEvents.emit('moved', { b, cost: c.cost });
  return true;
}
