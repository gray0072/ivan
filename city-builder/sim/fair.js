'use strict';

// City Builder — the last stretch (session G2, spec/plan-3-last-stretch.md §§ 2, 3.1): the World Fair, whose halls the player opens in
// the order he likes, and the Old Town Square, round which the houses stay small. No DOM: ui/info.js draws the fair's card,
// game.js the square's ghost, sim/city.js adds both to the newcomers (cityDraw) and asks lowMap which houses are held.
//
// A hall shows what the city has (data/buildings.js, FAIR_HALLS) and brings one newcomer a month for every `per` of it, HALL_MOST at
// most; the number follows the city afterwards. It is opened when it would bring HALL_LEAST. The first one costs FAIR_PRICES[0],
// the next one FAIR_PRICES[1] …, whichever it is.
//   b.halls   the ids of the open halls in the order they were opened; b.up is always as many (its price and its upkeep are a level's)
//   b.fresh   those opened this month: [{ id, price, box: the residents' part of it }]: each can be undone until the month ends
// Every figure is counted once in recount() (sim/city.js) and kept in city.stats: halls { id: how much the city has }, square
// (the newcomers of the Old Town Square). whatIf (sim/wayout.js) takes them back with the rest.

// ---------- what the city has ----------
// the land that the highway reaches without a bridge: 1. The water never changes in a city, so it is made once for each
const bankMap = new Uint8Array(MAP_SIZE * MAP_SIZE);
let bankOf = null;
function nearBank() {
  if (bankOf === city.terrain) return bankMap;
  bankOf = city.terrain;
  bankMap.fill(0);
  const queue = [idx(0, city.highwayY)];
  bankMap[queue[0]] = 1;
  for (let q = 0; q < queue.length; q++) for (const [dx, dy] of DIRS) {
    const x = queue[q] % MAP_SIZE + dx, y = ((queue[q] / MAP_SIZE) | 0) + dy, i = idx(x, y);
    if (inMap(x, y) && !bankMap[i] && city.terrain[i] !== T_WATER) { bankMap[i] = 1; queue.push(i); }
  }
  return bankMap;
}
// is there land over the water in this city at all?
function hasOtherBank() { const near = nearBank(); return city.terrain.some((t, i) => t !== T_WATER && !near[i]); }
function hallFigures() {
  // (earners() and all of it in one walk over the buildings: this is part of every month and every buy)
  const near = nearBank(), n = { machines: 0, ideas: 0, guests: 0, towers: 0, shores: 0, gardens: 0 }, e = { goods: 0, trade: 0, sights: {}, hotels: [] };
  for (const b of city.buildings) {
    if (b.type === 'house') {
      if (b.level === TOWER_LEVEL && !b.ruin) n.towers++;
      if (!near[idx(b.x, b.y)]) n.shores += b.residents;
      continue;
    }
    if (b.type === 'office') { n.ideas += jobsOf(b); continue; }
    const d = def(b);
    if (isEarner(d) ? isWorking(b) : b.type === 'park' && b.up > 1 && isWorking(b)) { if (b.type === 'park') n.gardens++; else countIn(e, d, b.type, 1); }
  }
  n.machines = e.goods;
  n.guests = guestsOf(e) * e.hotels.length;
  return n;
}
// (recount) the figures of both, where they can mean something
function countSights() {
  const st = city.stats, square = standing('oldTown');
  st.halls = unlocked('worldFair') || standing('worldFair') ? hallFigures() : null;
  st.square = square && isWorking(square) ? squareDraw(squareHomes(square.x, square.y).lived) : 0;
}

// ---------- the World Fair ----------
const hallOf = (id) => FAIR_HALLS.find((h) => h.id === id);
const hallsOf = (b) => b.halls || [];
// the newcomers a month a hall brings, or would bring, today
function hallDraw(hall) { const st = city.stats; return Math.min(HALL_MOST, Math.floor(((st.halls && st.halls[hall.id]) || 0) / hall.per)); }
function fairDraw(b = standing('worldFair')) { return b && isWorking(b) ? hallsOf(b).reduce((s, id) => s + hallDraw(hallOf(id)), 0) : 0; }
// $ of the hall that is opened next, whichever it is; undefined: all are open
const hallPrice = (b) => FAIR_PRICES[hallsOf(b).length];
// the halls that are not open yet, the one that would bring the most first
function hallsLeft(b) { return FAIR_HALLS.filter((h) => !hallsOf(b).includes(h.id)).sort((p, q) => hallDraw(q) - hallDraw(p)); }
// can this hall be opened now? → { ok, cost, reason, short }; null: it is open
function hallCheck(b, id) {
  const hall = hallOf(id), cost = hallPrice(b);
  if (!hall || b.ruin || hallsOf(b).includes(id)) return null;
  if (hallDraw(hall) < HALL_LEAST) return { ok: false, cost, reason: 'This hall would bring too few people yet' };
  if (b.fire || b.damaged) return { ok: false, cost, reason: notNow(b) };
  if (b.closed) return { ok: false, cost, reason: 'Open it first' };
  const own = cost - boxShare(b.type, b, cost);
  return own > 0 && city.money < own ? tooDear(own) : { ok: true, cost };
}
function openHall(b, id) {
  const c = hallCheck(b, id);
  if (!c) return false;
  if (!c.ok) { refuse(c); return false; }
  const box = payFor(b, c.cost, boxShare(b.type, b, c.cost));
  (b.halls = b.halls || []).push(id);
  (b.fresh = b.fresh || []).push({ id, price: c.cost, box });
  b.up = b.halls.length;
  keepSafe(b);
  run.happyDirty = true;
  GameEvents.emit('upgraded', { b, cost: c.cost, hall: id });
  return true;
}
// the hall opened last, while the month goes on: closed again for its whole price. null: there is none to undo
function freshHall(b) { return b.fresh && b.fresh.length && !b.ruin && !b.damaged && !b.fire ? b.fresh[b.fresh.length - 1] : null; }
function undoHall(b) {
  const last = freshHall(b);
  if (!last) return false;
  b.fresh.pop();
  if (!b.fresh.length) delete b.fresh;
  b.halls.splice(b.halls.indexOf(last.id), 1);
  b.up = b.halls.length;
  giveBack(b, last.price, last.box);
  run.happyDirty = true;
  GameEvents.emit('bulldozed', { count: 1, cost: -last.price });
  return true;
}
// what this month's halls cost: it comes back whole, and moving the fair does not ask for a share of it
const freshPrice = (b) => (b.fresh || []).reduce((s, h) => s + h.price, 0);
const freshBox = (b) => (b.fresh || []).reduce((s, h) => s + h.box, 0);

// ---------- the Old Town Square ----------
// 1: a square that stands (and is not closed) holds the houses here below an apartment block (mapSources in sim/city.js)
const lowMap = new Uint8Array(MAP_SIZE * MAP_SIZE);
// the small houses round a square at (x, y): { homes: all it holds back, lived: how many of them are lived in }
function squareHomes(x, y) {
  const homes = [];
  eachInReach({ x, y }, BUILDINGS.oldTown, SQUARE_REACH, (i) => { const h = run.occ[i] && run.byId.get(run.occ[i]); if (h && h.type === 'house' && h.level < BLOCK_LEVEL && !h.ruin) homes.push(h); });
  return { homes, lived: homes.filter((h) => h.residents > 0).length };
}
function squareDraw(lived) { return Math.min(SQUARE_MOST, Math.floor(lived / SQUARE_PER)); }
// does the square keep this house small? Not one that was more before it burnt: it grows back
function heldLow(h) { return h.level === BLOCK_LEVEL - 1 && lowMap[idx(h.x, h.y)] === 1 && !(h.was > h.level); }
