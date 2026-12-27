'use strict';

// City Builder — the next title: the residents and the project it asks for (data/milestones.js: `any`, one of a few, or
// `all`), what each project costs from here, how long it takes to save for it, and where it can stand. No DOM: sim/city.js asks
// titleReached() at every month's end, ui/title.js draws the Next title card, ui/steps.js the line "Saving for", the bot
// buys by it. Nothing here changes the city but setGoal.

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
// pay for it, all steps), steps: how many buys that is, short ($ missing), months: until the balance has covered it (null: at
// today's balance never) }
function projectState(n, balance = monthBalance()) {
  const d = LEVELS[n.type][n.up], done = needMet(n);
  const b = done ? city.buildings.find((q) => q.type === n.type && (q.up || 0) >= n.up && isWorking(q)) : standing(n.type);
  const out = { type: n.type, up: n.up, name: d.name, d, done, b, stop: '', cost: 0, steps: 0, short: 0, months: 0 };
  if (done) return out;
  if (b && (b.up || 0) >= n.up || b && b.ruin) out.stop = b.ruin ? 'ruin' : b.fire ? 'fire' : b.mends ? 'mends' : b.damaged ? 'damaged' : b.closed ? 'closed' : 'road';
  if (out.stop) out.cost = out.stop === 'ruin' ? rebuildCost(b) : out.stop === 'damaged' ? repairCost(b) : out.stop === 'closed' ? openCost(b) : 0;
  else { out.cost = d.price - (b ? def(b).price : 0); out.steps = n.up - (b ? b.up || 0 : -1); }
  out.short = Math.max(0, out.cost - Math.max(0, city.money));
  out.months = !out.short ? 0 : balance > 0 ? Math.ceil((out.cost - city.money) / balance) : null;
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
