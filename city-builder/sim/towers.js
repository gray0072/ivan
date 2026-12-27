'use strict';

// City Builder — towers: a full, happy apartment block (a house of level 3) grows into a tower of 100 residents, but only
// where a working hospital reaches it. So the player draws his centre with the place of the hospital. A tower that
// loses its hospital stays one. The map of the hospitals' reach (towerMap) is made with the other effects in sim/city.js.
// Here: what lets a house grow where it stands, what a hospital at a place would bring (the ghost, the card, the bot), what an
// apartment block still lacks, and whether the land on this side of the water is used up (the People card). Nothing here
// changes the city.

const BLOCK_LEVEL = 3, TOWER_LEVEL = 4;               // a house of this level is an apartment block, a tower

// does the place let the house grow a level: a school for an apartment block (not round the Old Town Square, sim/fair.js), a
// hospital for a tower (updateEffects first)
function placeLetsGrow(h) {
  const i = idx(h.x, h.y);
  return h.level < 2 || (h.level === 2 ? effectMaps.school[i] > 0 && !heldLow(h) : towerMap[i] === 1);
}
// the happiness a house still strives for: what it needs to grow, or a city's fair average when it cannot grow (any more)
function wantsHappy(h) { return h.level >= HOUSE_TOP || (h.level === BLOCK_LEVEL && !placeLetsGrow(h)) || heldLow(h) ? UNHAPPY_CITY : GROW_AT[h.level]; }

// A tower takes its time: every TOWER_MONTHS months each working hospital raises one, the nearest ready block first, so a
// centre grows up from its middle outwards. A burnt tower that was rebuilt as a block grows back beside that: its people wait.
const blockReady = (h) => h.level === BLOCK_LEVEL && h.happyMonths >= GROW_AFTER[BLOCK_LEVEL] && placeLetsGrow(h);
// the ready blocks a hospital reaches, in the order they grow
function towerQueue(b) {
  const d = def(b), far = (h) => distToRect(h.x + 0.5, h.y + 0.5, b.x, b.y, d.w, d.h);
  return homesInReach(b).filter(blockReady).sort((p, q) => far(p) - far(q) || p.id - q.id);
}
// how many blocks grow before this ready one: the shortest line of the hospitals that reach it
function blocksBefore(h) {
  const at = city.buildings.filter((b) => def(b).towers && isWorking(b)).map((b) => towerQueue(b).filter((q) => q === h || !q.away).indexOf(h)).filter((k) => k >= 0);
  return at.length ? Math.min(...at) : 0;
}
function raiseTowers() {
  if (city.stats.unemployment > GROW_MAX_UNEMPLOYMENT) return;
  for (const b of city.buildings) {
    if (!def(b).towers || !isWorking(b)) continue;
    const line = towerQueue(b), back = line.filter((h) => h.away);
    back.forEach(growHouse);
    const next = city.month % TOWER_MONTHS ? null : line.find((h) => !back.includes(h));
    if (next) growHouse(next);
  }
}

const hospitalDef = () => LEVELS.clinic.find((d) => d.towers);
// how many apartment blocks a hospital with its corner on (x, y) would let grow that no other hospital reaches, and the
// residents their towers hold more: { homes, people }. `own`: the building that would be it (a clinic to upgrade, a hospital to move)
function towersAt(x, y, own) {
  updateEffects();
  const d = hospitalDef(), others = city.buildings.filter((b) => b !== own && def(b).towers && isWorking(b));
  const reached = (h) => others.some((b) => { const o = def(b); return distToRect(h.x + 0.5, h.y + 0.5, b.x, b.y, o.w, o.h) <= o.effect.radius; });
  let homes = 0;
  eachInReach({ x, y }, d, d.effect.radius, (i) => {
    const h = run.occ[i] && run.byId.get(run.occ[i]);
    if (h && h.type === 'house' && h.level === BLOCK_LEVEL && !h.ruin && !reached(h)) homes++;
  });
  return { homes, people: homes * (HOUSE_CAPACITY[TOWER_LEVEL] - HOUSE_CAPACITY[BLOCK_LEVEL]) };
}
// the towers in a hospital's reach and the apartment blocks that may still become some: { towers, homes }
function towersOf(b) {
  const list = homesInReach(b);
  return { towers: list.filter((h) => h.level === TOWER_LEVEL).length, homes: list.filter((h) => h.level === BLOCK_LEVEL).length };
}
// The clinic or hospital that could let an apartment block grow and does not yet: { b, stop: 'broken' (a hospital that does not
// work) or 'clinic' (its hospital would reach the house) }, or null when none is near enough
function hospitalNear(h) {
  const d = hospitalDef();
  let best = null, bestD = Infinity;
  for (const b of city.buildings) {
    if (b.type !== 'clinic' || b.ruin) continue;
    const far = distToRect(h.x + 0.5, h.y + 0.5, b.x, b.y, d.w, d.h), stop = def(b).towers ? 'broken' : 'clinic';
    if (far > d.effect.radius) continue;
    const rank = far - (stop === 'broken' ? 100 : 0);
    if (rank < bestD) { bestD = rank; best = { b, stop }; }
  }
  return best;
}

// Is the land by the highway used up? The free tiles of the part of the land the city has reached (over its bridges too), and its size:
// { free, all }. Only flat numbers: whether one big lot is left is hasLot's question.
function landLeft() {
  const N = MAP_SIZE * MAP_SIZE, seen = new Uint8Array(N), queue = [];
  const add = (i) => { if (!seen[i] && city.terrain[i] !== T_WATER) { seen[i] = 1; queue.push(i); } };
  updateLinks();
  for (let i = 0; i < N; i++) if (run.linked[i]) add(i);
  let free = 0;
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q], x = i % MAP_SIZE, y = (i / MAP_SIZE) | 0;
    if (!run.occ[i] && !city.road[i]) free++;
    for (const [dx, dy] of DIRS) if (inMap(x + dx, y + dy)) add(idx(x + dx, y + dy));
  }
  return { free, all: queue.length };
}
// The homes are too few and the land the city has reached is (almost) built over: how it can grow on, for the People card.
// { tall: apartment blocks no hospital reaches yet, clinic: the clinic or hospital nearest to them that could reach some, or null,
// wide: there is land over the water }, or null while there is still room
function outOfRoom() {
  if (!homesShort()) return null;
  const land = landLeft();
  if (land.free > land.all * LAND_FULL) return null;
  updateEffects();
  const list = city.buildings.filter((b) => b.type === 'house' && b.level === BLOCK_LEVEL && !b.ruin && !placeLetsGrow(b));
  let total = 0;
  for (let i = 0; i < city.terrain.length; i++) if (city.terrain[i] !== T_WATER) total++;
  const near = list.map(hospitalNear).find(Boolean);
  return { tall: list.length, clinic: near ? near.b : null, wide: total - land.all >= LAND_OVER };
}
