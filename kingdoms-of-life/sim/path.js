'use strict';

// Kingdoms of Life — a Leader's path on the map (spec/adventure.md › Map, spec/evolution.md › Travel). 8 directions;
// a diagonal costs × DIAG_COST and never cuts the corner of an impassable tile; a step costs the biome's `move`, × the
// travel penalty (NOTOL_MOVE_MULT, smaller with Ecology) when a stack of the army cannot live there. A path goes only
// over seen tiles; a neutral's tile is never entered; a neutral's zone may be entered, but the move ends there (and
// from inside a zone a Leader can only step out of it). Each step is marked with the day it is walked: day 0 is today
// (the Leader's move points left), then a full day's points each. An object a neutral guards is not entered until the
// guard is beaten in battle (sim/battle.js): a path to it, like a path to a neutral, ends next to the guard. Session 15a,
// for the player's map taps only (`meet`, the plan's flag; the bot, quests and the mentor ask without it, as before):
// a path to another Leader of the player's ends next to it (the meeting); a Leader already next to the neutral or the
// Leader it goes to has no path (null), never a way out of the zone and back in.
// Objects block the way as in HMM3 (session 7a): a tile with an object or a colony (a source, a blueprint, Marine Snow,
// a fossil, a spring, a site, a current, a whirlpool, the Lair, the capital, a settlement) is entered only as the path's
// last tile, its target, never passed through — so an object's effect fires only where the player sent the Leader
// (sim/leader.js visit), and a path to a neutral never ends on one. Session 11b: in a chapter with both realms a tile
// one of the army's stacks cannot breathe on is not walkable (sim/realms.js; `anyRealm` turns the rule off for
// realmBlock, which looks where a refused path meets the border). No DOM. Used by sim/leader.js, render/ and ui/.

const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

// the cost of stepping onto (x, y); diag — a diagonal step
function stepCost(leader, x, y, diag) {
  let c = BIOMES[biomeAt(x, y)].move, cond = condAt(x, y);
  // session 12b: Flora's native terrain (forest round its colonies, the swamp) costs NATIVE_MOVE (sim/traits.js)
  if (typeof nativeTile === 'function' && nativeTile(x, y)) c = Math.min(c, NATIVE_MOVE);
  // session 12c: Burnt Ground after a fire week is open land (sim/air.js)
  if (G.burnt && typeof burntAt === 'function' && burntAt(x, y)) c = 1;
  // session 11c: a condition the Leader's molecules forgive (haem ◌, urea ☀) does not slow it
  const tol = leaderTolerates(leader);
  if (tol.length && cond) cond = cond.filter((k) => !tol.includes(k));
  // (session 12d: a flying army over the river pays no travel penalty: it does not touch the water)
  if (!armyCanLive(leader.army, cond) && !flyOnly(leader.army, x, y)) c *= ECOLOGY_MOVE_MULT[leader.skills.ecology || 0];
  return diag ? c * DIAG_COST : c;
}

// can a Leader stand on (x, y) on its way (passable, seen, no neutral, no other Leader, not an object whose guard
// still stands: the guard must be beaten in battle first, sim/battle.js; session 11b: every stack can breathe there)
function walkable(leader, x, y, anyRealm) {
  if (!passable(x, y) || !isSeen(x, y) || neutralAt(x, y)) return false;
  const other = leaderAt(x, y);
  if (other && other !== leader) return false;
  if (!anyRealm && notBreathing(leader.army, x, y).length && !flyOnly(leader.army, x, y)) return false;
  return !guardOf(objectAt(x, y));
}

// the neutral that guards an object, or null
function guardOf(obj) { return obj ? G.neutrals.find((n) => n.guards === obj.id) || null : null; }

// the tiles a path may not pass through: every object and colony (their indices) — entered only as the target
function blockedTiles() {
  const s = new Set();
  for (const o of G.objects) s.add(idx(o.x, o.y));
  for (const c of G.colonies) s.add(idx(c.x, c.y));
  return s;
}
// does an object or a colony stand on (x, y) (a path ends there, never passes)
function objectTile(x, y) { return !!(objectAt(x, y) || colonyAt(x, y)); }

// the cheapest path to (tx, ty) → { steps: [{ x, y, cost, day, today }], total, days, target } or null.
// A neutral's tile as the target: the path ends on the best tile next to it. anyRealm: the realm rule off (session 11b).
// meet (session 15a): the player's map path — another Leader's tile as a target too, none from beside the target.
function findPath(leader, tx, ty, anyRealm, meet) {
  if (!inMap(tx, ty) || (tx === leader.x && ty === leader.y)) return null;
  // a neutral, or an object it guards: the path ends next to the neutral; session 15a: another Leader of the player's
  // (a meeting, ui/meet.js): the path ends next to it too
  const other = meet && isSeen(tx, ty) ? leaderAt(tx, ty) : null;
  const goalNeutral = neutralAt(tx, ty) || (isSeen(tx, ty) ? guardOf(objectAt(tx, ty)) : null) || (other && other !== leader ? other : null);
  // session 15a (the owner's note 13): a Leader already next to it needs no path — the search went out of the
  // neutral's zone and back in to another tile beside it, a broken line drawn beside the thing
  if (meet && goalNeutral && Math.max(Math.abs(goalNeutral.x - leader.x), Math.abs(goalNeutral.y - leader.y)) <= 1) return null;
  if (!goalNeutral && !walkable(leader, tx, ty, anyRealm)) return null;
  const gx = goalNeutral ? goalNeutral.x : tx, gy = goalNeutral ? goalNeutral.y : ty;
  const w = G.map.w, n = w * G.map.h;
  const dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n);
  const start = idx(leader.x, leader.y), startZone = zoneAt(leader.x, leader.y), blocked = blockedTiles();
  dist[start] = 0;
  const open = [start];
  const isGoal = (x, y) => goalNeutral ? Math.abs(x - gx) <= 1 && Math.abs(y - gy) <= 1 && walkable(leader, x, y, anyRealm) && !blocked.has(idx(x, y)) && !flyOnly(leader.army, x, y) : x === tx && y === ty;
  let found = -1;
  while (open.length) {
    // the open list is small (a 32 × 24 map): a linear pick of the nearest is enough
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (dist[open[i]] < dist[open[bi]]) bi = i;
    const cur = open[bi];
    open.splice(bi, 1);
    if (done[cur]) continue;
    done[cur] = 1;
    const cx = cur % w, cy = (cur - cx) / w;
    if (cur !== start && isGoal(cx, cy)) { found = cur; break; }
    // the move ends on entering a zone: no step goes on from a zone tile (except from the start)
    if (cur !== start && zoneAt(cx, cy)) continue;
    for (const [dx, dy] of DIRS8) {
      const nx = cx + dx, ny = cy + dy;
      if (!walkable(leader, nx, ny, anyRealm)) continue;
      // an object or a colony: only as the target (the path's last tile)
      if (blocked.has(idx(nx, ny)) && (goalNeutral || nx !== tx || ny !== ty)) continue;
      const diag = dx !== 0 && dy !== 0;
      if (diag && (!passable(cx + dx, cy) || !passable(cx, cy + dy))) continue;
      // from inside a neutral's zone a Leader can only step out of it
      if (cur === start && startZone) { const z = zoneAt(nx, ny); if (z === startZone) continue; }
      const ni = idx(nx, ny);
      const d = dist[cur] + stepCost(leader, nx, ny, diag);
      if (d < dist[ni] - 1e-9) { dist[ni] = d; prev[ni] = cur; open.push(ni); }
    }
  }
  if (found < 0) return null;
  const tiles = [];
  for (let i = found; i !== start; i = prev[i]) tiles.push(i);
  tiles.reverse();
  // session 12d: a flying army never stops over the river — a path that would end there ends on the tile before
  const over = (i) => flyOnly(leader.army, i % w, (i - (i % w)) / w);
  while (tiles.length && over(tiles[tiles.length - 1])) tiles.pop();
  if (!tiles.length) return null;
  // the day of each step: today's points first, then a full day's
  const steps = [];
  let left = leader.mp, day = 0, px = leader.x, py = leader.y, total = 0;
  const full = leaderMaxMp(leader);
  for (let k = 0; k < tiles.length; k++) {
    const i = tiles[k], x = i % w, y = (i - x) / w;
    const cost = stepCost(leader, x, y, x !== px && y !== py);
    if (cost > left + 1e-9) { day++; left = full; }
    // session 12d: a flyer starts a crossing only when today's points carry it over to the far bank (a day never ends
    // over the river); a crossing longer than a day's points is flown on as far as it goes
    else if (over(i) && (k === 0 || !over(tiles[k - 1]))) {
      let run = 0, qx = px, qy = py;
      for (let j = k; j < tiles.length; j++) {
        const jx = tiles[j] % w, jy = (tiles[j] - jx) / w;
        run += stepCost(leader, jx, jy, jx !== qx && jy !== qy); qx = jx; qy = jy;
        if (!over(tiles[j])) break;
      }
      if (run > left + 1e-9 && run <= full + 1e-9) { day++; left = full; }
    }
    // session 13c: a day never ends on a wadi on the last day of a week whose next week turns it (sim/water.js
    // wadiTrap): when the day would end there, the step waits for the next day (a new week)
    else if (typeof wadiTrap === 'function' && wadiTrap(leader.army, x, y, day)) {
      const nx = k + 1 < tiles.length ? tiles[k + 1] % w : 0, ny = k + 1 < tiles.length ? (tiles[k + 1] - nx) / w : 0;
      if (k + 1 >= tiles.length || stepCost(leader, nx, ny, nx !== x && ny !== y) > left - cost + 1e-9) { day++; left = full; }
    }
    left -= cost;
    total += cost;
    steps.push({ x, y, cost, day, today: day === 0 });
    px = x; py = y;
  }
  return { steps, total, days: day + 1, target: { x: tx, y: ty } };
}

// a way to a place not seen yet: the seen tile nearest to it (by distance, then by the path's cost) that a path
// reaches → { x, y, path } or null; a place a path reaches already is its own answer. The cards' Go and the ways out of
// refusals use it, so a goal behind the fog (the tutorial's Limestone Rock on day 1) is never a dead end.
function pathToward(leader, tx, ty) {
  const p = findPath(leader, tx, ty);
  if (p) return { x: tx, y: ty, path: p, toward: false };
  const list = [];
  for (let y = 0; y < G.map.h; y++) for (let x = 0; x < G.map.w; x++) {
    if ((x === leader.x && y === leader.y) || !walkable(leader, x, y) || zoneAt(x, y) || objectTile(x, y) || flyOnly(leader.army, x, y)) continue;
    list.push({ x, y, d: Math.max(Math.abs(x - tx), Math.abs(y - ty)) });
  }
  list.sort((a, b) => a.d - b.d);
  let best = null;
  for (const t of list) {
    if (best && t.d > best.d) break;
    const q = findPath(leader, t.x, t.y);
    if (q && (!best || q.total < best.path.total)) best = { x: t.x, y: t.y, d: t.d, path: q, toward: true };
  }
  // only a step that brings the Leader closer
  if (!best || best.d >= Math.max(Math.abs(leader.x - tx), Math.abs(leader.y - ty))) return null;
  return best;
}
