'use strict';

// City Builder — the next title: the residents and the project it asks for (data/milestones.js: `any`, one of a few, or
// `all`), what each project costs from here, how long it takes to save for it, and where it can stand. No DOM: sim/city.js asks
// titleReached() at every month's end, ui/title.js draws the Next title card, ui/steps.js the line "Saving for", the bot
// buys by it. And the residents' money box (session G2, spec/plan-3-last-stretch.md § 7): while a city has the residents of the next
// title and only its project is missing, they put money by for it.

function nextTitle() { return MILESTONES[city.milestone + 1] || null; }
// the projects of a title, a choice (`any`) or a list (`all`)
function needsOf(title) { return title.any || title.all || []; }
// the building nearest to a need: the one of its kind with the most levels (a working one first), or null
function standing(type) {
  let best = null;
  for (const b of city.buildings) if (b.type === type && (!best || (isWorking(b) - isWorking(best) || (b.up || 0) - (best.up || 0)) > 0)) best = b;
  return best;
}
// it counts when it stands and works: on the road, not damaged, not closed
function needMet(n) { return city.buildings.some((b) => b.type === n.type && (b.up || 0) >= n.up && isWorking(b)); }
function projectDone(title) { const l = needsOf(title); return !l.length || (title.all ? l.every(needMet) : l.some(needMet)); }
function titleReached() { const t = nextTitle(); return !!t && city.stats.population >= t.pop && projectDone(t); }

// A project as it stands: { type, up, name, d (its numbers), done, b (the building it grows from, or the finished one that does
// not work), stop: why a finished one does not count ('ruin', 'fire', 'mends', 'damaged', 'closed', 'road') or '', cost ($ still to
// pay for it, all steps), steps: how many buys that is, short ($ missing, with the box), months: until the balance and the residents
// have covered it (null: at today's balance never), rest: $ until it is done (for the World Fair more than `cost`, the next part of
// it: the grounds, or a hall), halls: its open ones, weak: it has none that could be opened now }
function projectState(n, balance = monthBalance()) {
  const d = LEVELS[n.type][n.up], done = needMet(n);
  const b = done ? city.buildings.find((q) => q.type === n.type && (q.up || 0) >= n.up && isWorking(q)) : standing(n.type);
  const out = { type: n.type, up: n.up, name: d.name, d, done, b, stop: '', cost: 0, steps: 0, short: 0, months: 0, rest: 0 };
  if (done) return out;
  if (b && (b.up || 0) >= n.up || b && b.ruin) out.stop = b.ruin ? 'ruin' : b.fire ? 'fire' : b.mends ? 'mends' : b.damaged ? 'damaged' : b.closed ? 'closed' : 'road';
  if (out.stop) out.cost = out.stop === 'ruin' ? rebuildCost(b) : out.stop === 'damaged' ? repairCost(b) : out.stop === 'closed' ? openCost(b) : 0;
  else { out.cost = d.price - (b ? def(b).price : 0); out.steps = n.up - (b ? b.up || 0 : -1); }
  out.rest = out.cost;
  if (n.type === 'worldFair' && !out.stop) {
    out.cost = b ? hallPrice(b) : BUILDINGS.worldFair.price;
    out.steps = 1;
    out.halls = b ? hallsOf(b).length : 0;
    out.weak = !!b && isWorking(b) && !hallsLeft(b).some((h) => hallDraw(h) >= HALL_LEAST);
  }
  const box = boxShare(n.type, b, out.cost), each = boxEach(), left = out.cost - box, debt = Math.max(0, -city.money);
  out.short = Math.max(0, left - Math.max(0, city.money));
  // (what the residents give does not pay a debt)
  const alone = each ? Math.ceil(left / each) : null, both = balance > 0 ? Math.ceil((out.short + debt) / (balance + each)) : null;
  out.months = !out.short ? 0 : alone === null ? both : both === null ? alone : Math.min(alone, both);
  return out;
}
function monthBalance() { const m = moneyAt(city.tax); return m.income - m.expense; }
// the projects of the next title still to do, as they stand
function projects() { const t = nextTitle(), balance = monthBalance(); return t ? needsOf(t).map((n) => projectState(n, balance)) : []; }

// ---------- what the player saves for ----------
// the project he picked on the card, while the next title still needs it; with only one left there is nothing to pick.
// null: nothing is missing, or he has not chosen yet
function savingFor() {
  const t = nextTitle();
  if (!t || projectDone(t)) return null;
  const left = needsOf(t).filter((n) => !needMet(n));
  return (city.goal && left.find((n) => n.type === city.goal.type && n.up === city.goal.up)) || (left.length === 1 ? left[0] : null);
}
function setGoal(n) { city.goal = { type: n.type, up: n.up }; }

// ---------- the residents' money box ----------
// city.box ($, absent: 0) pays only for a project of the next title, never a debt, and is empty when the title is won. What it has paid of
// a building is kept with it (b.boxed) until then: an undo or a sale gives that part back to the box, not to the city.

// are the residents of the next title here, and only its project is missing? → $ a month they put by
function boxEach() { const t = nextTitle(); return t && city.stats.population >= t.pop && !projectDone(t) ? Math.round(city.stats.population * BOX_EACH) : 0; }
// $ the projects of the next title still cost: of a choice the cheapest, of a list all of it; with the trees that may stand on the lots
function boxMost(list = projects()) {
  const t = nextTitle(), left = list.filter((p) => !p.done && !p.stop).map((p) => p.rest + (p.b ? 0 : p.d.w * p.d.h * FOREST_CLEAR_PRICE));
  return !left.length ? 0 : t.all ? left.reduce((s, v) => s + v, 0) : Math.min(...left);
}
// what the box pays of a building of this type (b: null), or of the next level of b, for `cost` $
function boxShare(type, b, cost) {
  const t = city.box > 0 ? nextTitle() : null, n = t && needsOf(t).find((q) => q.type === type);
  if (!n || projectDone(t) || needMet(n) || (b ? (b.up || 0) >= n.up : !!standing(type))) return 0;
  return Math.max(0, Math.min(city.box, cost));
}
// pays `cost` $ for b, `box` of it (boxShare, asked before b stands or has its new level) from the box; → that part
function payFor(b, cost, box) {
  city.money -= cost - box;
  if (box) { city.box -= box; b.boxed = (b.boxed || 0) + box; }
  return box;
}
// `price` $ of a building back, `box` of it into the box
function giveBack(b, price, box) {
  city.money += price - box;
  if (!box) return;
  city.box = (city.box || 0) + box;
  b.boxed -= box;
  if (!b.boxed) delete b.boxed;
}
// at every month's end, after the titles: the residents put their money by, as long as it is missing
function boxMonth() {
  const each = boxEach(), most = each ? boxMost() : 0, had = city.box || 0;
  if (!each || had + Math.max(0, city.money) >= most) return;
  city.box = Math.min(most, had + each);
  if (city.boxTold !== city.milestone) { city.boxTold = city.milestone; GameEvents.emit('box', { each }); }
}
// the title is won: nothing is left over
function emptyBox() {
  delete city.box;
  for (const b of city.buildings) delete b.boxed;
}

// ---------- room for it ----------
// is the land free for a w x h lot at (x, y)? (forest is; money and titles are not asked)
function lotFree(x, y, w, h) {
  for (let ty = y; ty < y + h; ty++) for (let tx = x; tx < x + w; tx++) {
    if (!inMap(tx, ty)) return false;
    const i = idx(tx, ty);
    if (city.terrain[i] === T_WATER || run.occ[i] || city.road[i] || isFlooded(tx, ty)) return false;
  }
  return true;
}
function hasLot(type) {
  const d = BUILDINGS[type], { w, h } = d;
  for (let y = 0; y + h <= MAP_SIZE; y++) for (let x = 0; x + w <= MAP_SIZE; x++) if (lotFree(x, y, w, h) && (!d.shore || onShore(d, x, y))) return true;
  return false;
}
// The free lot a building does the most good on: by a road that leads to the highway if there is one, with the most residents
// in its reach (a loud one: the fewest), then the nearest to the homes: { x, y, road } or null
function bestLot(type) {
  updateLinks();
  const d = BUILDINGS[type], homes = city.buildings.filter((b) => b.type === 'house' && !b.ruin);
  const n = Math.max(1, homes.length), cx = homes.reduce((s, b) => s + b.x, 0) / n, cy = homes.reduce((s, b) => s + b.y, 0) / n;
  let best = null, bestV = -Infinity;
  for (let y = 0; y + d.h <= MAP_SIZE; y++) for (let x = 0; x + d.w <= MAP_SIZE; x++) {
    if (!lotFree(x, y, d.w, d.h) || (d.shore && !onShore(d, x, y))) continue;
    const road = roadsAround({ type, x, y }).some((i) => run.linked[i]);
    let v = (road ? 1e6 : 0) - Math.hypot(x + d.w / 2 - cx, y + d.h / 2 - cy) * (road ? 1 : 100);
    if (d.effect && (road || !best)) for (const h of homes) if (distToRect(h.x + 0.5, h.y + 0.5, x, y, d.w, d.h) <= d.effect.radius) v += Math.sign(d.effect.happy) * (h.residents + 1);
    if (v > bestV) { bestV = v; best = { x, y, road }; }
  }
  return best;
}

// ----- no free lot is left: the one where the fewest people live -----
// what may go for a project: homes that are no towers, parks and shops that are not the best of their kind
const mayGo = (b) => (b.type === 'park' || b.type === 'shop' ? !(b.up > 1) : b.type === 'house' && b.level < TOWER_LEVEL) && !b.fire;
const livesIn = (b) => (b.residents || 0) + (b.away || 0);
// what would have to go from a lot of this type at (x, y): [buildings]; null: it cannot be cleared
function inTheWay(type, x, y) {
  const d = BUILDINGS[type], list = [];
  for (let ty = y; ty < y + d.h; ty++) for (let tx = x; tx < x + d.w; tx++) {
    if (!inMap(tx, ty)) return null;
    const i = idx(tx, ty), b = run.occ[i] ? run.byId.get(run.occ[i]) : null;
    if (city.terrain[i] === T_WATER || city.road[i] || isFlooded(tx, ty) || (b && !mayGo(b))) return null;
    if (b && !list.includes(b)) list.push(b);
  }
  return list;
}
// { x, y, list, homes, people }, or null: there is none by a road that leads to the highway. Asked again only when the city changed
let clearNow = { city: null };
function clearingFor(type) {
  if (clearNow.city === city && clearNow.rev === run.rev && clearNow.type === type) return clearNow.at;
  updateLinks();
  const d = BUILDINGS[type];
  let best = null, bestV = Infinity;
  if (!d.shore) for (let y = 0; y + d.h <= MAP_SIZE; y++) for (let x = 0; x + d.w <= MAP_SIZE; x++) {
    const list = inTheWay(type, x, y);
    if (!list) continue;
    const v = list.reduce((s, b) => s + 30 + livesIn(b), 0);
    if (v < bestV && roadsAround({ type, x, y }).some((i) => run.linked[i])) { bestV = v; best = { x, y, list }; }
  }
  if (best) { best.homes = best.list.filter((b) => b.type === 'house').length; best.people = best.list.reduce((s, b) => s + livesIn(b), 0); }
  clearNow = { city, rev: run.rev, type, at: best };
  return best;
}
// can it be built there when all that is in the way goes? → { ok, cost (with what comes back for it), back (less than 0: money), list, reason, short }
function clearCheck(type, x, y) {
  const d = BUILDINGS[type], list = inTheWay(type, x, y);
  if (!list || !unlocked(type) || taken(type)) return { ok: false, cost: d.price, back: 0, list: [], reason: 'Something is already here' };
  let price = d.price;
  for (let ty = y; ty < y + d.h; ty++) for (let tx = x; tx < x + d.w; tx++) if (city.terrain[idx(tx, ty)] === T_FOREST) price += FOREST_CLEAR_PRICE;
  const back = list.reduce((s, b) => s + demolishCost(b), 0), cost = price + back, own = cost - boxShare(type, null, price);
  if (own > 0 && city.money < own) return Object.assign(tooDear(own), { cost, back, list });
  return { ok: true, cost, back, list };
}
