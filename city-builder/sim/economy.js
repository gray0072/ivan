'use strict';

// City Builder — what the city lives on: what one percent of tax does, and what comes in besides the taxes (spec/plan-2.md § 3.2, session E1): the harbour sells what the
// factories make, the hotels live on the guests who come for the city's sights, and an office fills all its desks only near
// a university. The Central Station brings people for the jobs nobody of the city has taken (session G3): they move in, or come for the day. The figures of the buildings are in data/buildings.js (goods, trade, sight, perGuest, wantsUni, teaches), the
// others in constants.js. moneyAt (sim/city.js) adds earnings() to the month; the cards, the ghosts, the way-out card and the
// bot ask the same functions, so there is one formula. Nothing here changes the city.

// ---------- the money ----------
// What the earnings are made of, from the working buildings: { goods (all the factories' together), trade ($ for each of them),
// sights: { type → how many stand }, hotels: [$ a guest of each hotel] }
function earners() {
  const e = { goods: 0, trade: 0, sights: {}, hotels: [] };
  for (const b of city.buildings) if (isEarner(def(b)) && isWorking(b)) countIn(e, def(b), b.type, 1);
  return e;
}
function isEarner(d) { return !!(d.goods || d.trade || d.sight || d.perGuest); }
// adds a building of numbers d to e (by = 1) or takes it away (−1)
function countIn(e, d, type, by) {
  if (d.goods) e.goods += by * d.goods;
  if (d.trade) e.trade += by * d.trade;
  if (d.sight) e.sights[type] = (e.sights[type] || 0) + by;
  if (d.perGuest) { if (by > 0) e.hotels.push(d.perGuest); else e.hotels.splice(e.hotels.indexOf(d.perGuest), 1); }
}
// how many sights the guests come for: a big forest, and one of each kind that is built (a beach among them)
function sightsOf(e) { return (forestTiles() >= FOREST_SIGHT ? 1 : 0) + Object.values(e.sights).filter((n) => n > 0).length; }
// the guests of each hotel: all of the city's shared alike, as far as there are rooms
function guestsOf(e) { return Math.min(HOTEL_ROOMS, Math.floor(sightsOf(e) * GUESTS_PER_SIGHT / Math.max(HOTELS_SHARE, e.hotels.length))); }
// $ a month: { harbour, hotels }
function earnings(e = earners()) { return { harbour: e.trade * e.goods, hotels: guestsOf(e) * e.hotels.reduce((s, v) => s + v, 0) }; }
const earnedSum = (e) => { const m = earnings(e); return m.harbour + m.hotels; };
// $ a month more with one more building of numbers d (less than 0: it takes more from the others than it brings)
function earnsMore(d, type, e = earners()) {
  if (!isEarner(d)) return 0;
  const was = earnedSum(e);
  countIn(e, d, type, 1);
  const now = earnedSum(e);
  countIn(e, d, type, -1);
  return now - was;
}
// $ a month the city would no longer earn without b, whatever b is: a harbour, a factory whose goods it sells, a sight
function earnsLess(b, e = earners()) {
  const d = def(b);
  if (!isEarner(d) || !isWorking(b)) return 0;
  const was = earnedSum(e);
  countIn(e, d, b.type, -1);
  const now = earnedSum(e);
  countIn(e, d, b.type, 1);
  return was - now;
}
// what the month saves when b is closed: its upkeep, less what it earns, by itself or through the station
function savedBy(b, e) { return upkeepOf(b) - earnsLess(b, e) - trainsLess(b); }
// what a building of numbers d has to do with the money the city earns, for its card: a harbour or a hotel by itself, a factory
// through the harbour
function earnsOf(d, e = earners()) { return (d.trade || 0) * e.goods + (d.goods || 0) * e.trade + (d.perGuest ? d.perGuest * guestsOf(e) : 0); }

// ---------- the Central Station ----------
// city.trains: what the player has chosen on its card, 'live' (or absent): their people move in, 'day': they come for the day and pay.
// Both follow the jobs that nobody of the city has taken, so either is worth more where there is more work than people.
const trainsFor = () => (city.trains === 'day' ? 'day' : 'live');
function freeJobs() { return Math.max(0, city.stats.jobs - city.stats.workforce); }
function trainsRun() { const s = standing('station'); return !!s && isWorking(s); }
// what the trains bring with so many free jobs: newcomers a month, or $ a month
function trainPeople(free = freeJobs()) { return Math.min(TRAIN_PEOPLE_MOST, Math.floor(free / TRAIN_JOBS_PER)); }
function trainPay(free = freeJobs()) { return Math.round(Math.min(TRAIN_JOBS_MOST, free) * TRAIN_PAYS); }
// what they bring now (cityDraw, moneyAt in sim/city.js)
function trainDraw() { return trainsFor() === 'live' && trainsRun() ? trainPeople() : 0; }
function trainMoney() { return trainsFor() === 'day' && trainsRun() ? trainPay() : 0; }
// $ a month the trains would no longer earn if b were closed: the station itself, or its jobs
function trainsLess(b) { return b.type === 'station' ? (isWorking(b) ? trainMoney() : 0) : def(b).jobs && trainMoney() ? trainPay() - trainPay(Math.max(0, freeJobs() - jobsOf(b))) : 0; }
// the other train, at any time and for nothing
function turnTrains(kind) {
  if (kind === trainsFor()) return false;
  if (kind === 'day') city.trains = 'day'; else delete city.trains;
  run.statsDirty = true;
  return true;
}

// ---------- one percent of tax ----------
// what a tax `by` percent higher (or lower) changes a month: { tax, month ($), draw (newcomers) }; null: there is no such rate.
// (the same as whatIf(setTax(…)) of sim/wayout.js says, for a tenth of the time: a slider asks it while it moves)
function taxStep(by) {
  const tax = city.tax + by, left = (t) => { const m = moneyAt(t); return m.income - m.expense; };
  return tax < 0 || tax > TAX_MAX ? null : { tax, month: left(tax) - left(city.tax), draw: cityDraw(tax).total - cityDraw().total };
}
// the full homes that would grow at a tax of `tax` %, and do not at today's: they are not happy enough
function homesHeld(tax = TAX_DEFAULT) {
  if (city.tax <= tax) return 0;
  let n = 0;
  for (const h of city.buildings) {
    if (h.type !== 'house' || h.level >= HOUSE_TOP || h.residents < HOUSE_CAPACITY[h.level] || !h.connected || h.damaged || h.ruin || h.happy >= GROW_AT[h.level]) continue;
    if (happinessOf(h, null, tax) >= GROW_AT[h.level] && placeLetsGrow(h)) n++;
  }
  return n;
}
// Over the normal tax: does the next title wait for people and not for money? Then a lower tax is the way to it (the budget card
// says so). From the Town on: a smaller place needs every dollar
function taxKeepsPeople() {
  const next = nextTitle();
  if (city.tax <= TAX_DEFAULT || !next || city.milestone < 2) return false;
  const left = projects().filter((p) => !p.done && !p.stop).map((p) => p.rest), rest = !left.length || projectDone(next) ? 0 : next.all ? left.reduce((s, v) => s + v, 0) : Math.min(...left);
  const balance = monthBalance(), people = next.pop - city.stats.population;
  return balance > 0 && people > 0 && Math.max(0, rest - city.money) / balance < people / Math.max(1, city.stats.draw);
}

// ---------- the desks ----------
// the jobs an office fills where it stands; at (x, y): one that is not there yet, or is being moved
function desksAt(d, x, y) { return uniMap[idx(x, y)] ? d.jobs : Math.round(d.jobs * DESKS_ALONE); }
function desksOf(b) { return desksAt(def(b), b.x, b.y); }
// the jobs that are filled only because of the university b
function desksBy(b) {
  if (!def(b).teaches || !isWorking(b)) return 0;
  let n = 0;
  for (const i of tilesOf(b, def(b))) {
    const o = uniMap[i] === 1 && run.occ[i] ? run.byId.get(run.occ[i]) : null;
    if (o && def(o).wantsUni && isWorking(o)) n += def(o).jobs - Math.round(def(o).jobs * DESKS_ALONE);
  }
  return n;
}
// The school that can fill an office's desks: a university in reach that does not work now, else the nearest school that
// would reach it as a university; null: a new one has to be built
function schoolFor(o) {
  const i = BUILDINGS.school.levels.findIndex((l) => l.teaches) + 1, uni = LEVELS.school[i];
  let best = null, bestV = Infinity;
  for (const b of city.buildings) {
    if (b.type !== 'school') continue;
    const gap = distToRect(o.x + 0.5, o.y + 0.5, b.x, b.y, uni.w, uni.h), v = gap - (b.up >= i ? 100 : 0) + (b.ruin ? 50 : 0);
    if (gap <= uni.effect.radius && v < bestV) { bestV = v; best = b; }
  }
  return best;
}

// ---------- where a tool does well ----------
// The tiles tinted on the map while a tool is in the hand: for what stands on the shore those of every lot where it may stand (a flood
// apart), for an office those in reach of a university; null: the tool has no such place. Asked again only when the city changed
const goodAt = {};              // type → { city, rev, list }: the toolbar asks for the harbour while an office may be in the hand
function goodTiles(type) {
  const d = BUILDINGS[type];
  if (!d || !(d.shore || d.wantsUni)) return null;
  const had = goodAt[type];
  if (had && had.city === city && had.rev === run.rev) return had.list;
  const on = new Uint8Array(MAP_SIZE * MAP_SIZE), free = (i) => city.terrain[i] !== T_WATER && !run.occ[i] && !city.road[i];
  if (d.wantsUni) { updateEffects(); for (let i = 0; i < on.length; i++) on[i] = uniMap[i] && free(i) ? 1 : 0; }
  else for (let y = 0; y + d.h <= MAP_SIZE; y++) for (let x = 0; x + d.w <= MAP_SIZE; x++) {
    let ok = true;
    for (let k = 0; k < d.w * d.h && ok; k++) ok = free(idx(x + k % d.w, y + ((k / d.w) | 0)));
    if (ok && onShore(d, x, y)) for (let k = 0; k < d.w * d.h; k++) on[idx(x + k % d.w, y + ((k / d.w) | 0))] = 1;
  }
  const list = [];
  for (let i = 0; i < on.length; i++) if (on[i]) list.push([i % MAP_SIZE, (i / MAP_SIZE) | 0]);
  goodAt[type] = { city, rev: run.rev, list };
  return list;
}
// a building of the shore with no lot left there
function noShore(type) { const d = BUILDINGS[type]; return !!d && !!d.shore && d.w > 1 && !goodTiles(type).length; }
