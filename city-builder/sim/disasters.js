'use strict';

// City Builder — fires and floods. The more buildings a city has, the more often one catches fire. Where no fire station
// covers it, it burns down, and the fire jumps to buildings that touch it: a row can go one after another; a road, a free lot
// and all that is green (a park, a beach, trees) stop it. In the cover of a working station a fire stays small: it never
// jumps, the truck, driving along the roads, or the helicopter of an upgraded station, flying straight, puts it out, and the
// firefighters mend what is damaged by themselves (b.mends). Nothing is asked of the player there. A spring flood spreads from the water over the shore (an
// embankment stops it) and damages what it reaches; it is announced a month before.
// Used by sim/city.js (monthDisasters, disastersUpdate) and the cheats in game.js.

// (b.safe: the month until which a project of the next title does not burn: keepSafe)
function canBurn(b) { return !!def(b).burns && !b.ruin && !b.fire && !b.mends && !(b.safe > city.month); }
// built, given a level or rebuilt while the next title asks for it: a year without a fire
function keepSafe(b) {
  const t = nextTitle();
  if (t && needsOf(t).some((n) => n.type === b.type && n.up === (b.up || 0))) b.safe = city.month + PROJECT_SAFE;
}
// fires and floods come: not in a village, and not in the first months of a town
function disastersOn() { return city.milestone >= DISASTER_MILESTONE && city.month >= (city.titledAt[DISASTER_MILESTONE] === undefined ? 0 : city.titledAt[DISASTER_MILESTONE] + DISASTER_GRACE); }
// the buildings that share a side with b
function touching(b) {
  const d = def(b), out = new Set();
  const add = (x, y) => { const n = buildingAt(x, y); if (n) out.add(n); };
  for (let x = b.x; x < b.x + d.w; x++) { add(x, b.y - 1); add(x, b.y + d.h); }
  for (let y = b.y; y < b.y + d.h; y++) { add(b.x - 1, y); add(b.x + d.w, y); }
  return [...out];
}

// ---------- who comes when it burns ----------
// the fire stations of the city, looked for again when it has changed
let stationList = [], stationKey = '';
function fireStations() {
  const key = city.seed + ',' + run.rev + ',' + city.buildings.length;
  if (key !== stationKey) { stationKey = key; stationList = city.buildings.filter((b) => b.type === 'fireStation'); }
  return stationList;
}
// how far a station is from a building's nearest tile, tiles
function stationGap(s, b) {
  const d = def(b), sd = def(s);
  return Math.hypot(Math.max(s.x - b.x - d.w + 0.5, 0, b.x + 0.5 - s.x - sd.w), Math.max(s.y - b.y - d.h + 0.5, 0, b.y + 0.5 - s.y - sd.h));
}
// a station that can send its firefighters now
const onDuty = (s) => isWorking(s) && !crewAway(s);
// is b in the cover of a station that would come?
function isProtected(b, without) { return fireStations().some((s) => s !== b && s !== without && onDuty(s) && stationGap(s, b) <= def(s).cover); }
// the buildings that can burn and that no station would come to: the 🔥 marks while a fire station is in the hand
// (without: a station that is being moved does not count where it stands)
let bareList = [], bareKey = '';
function unprotected(without) {
  const key = city.seed + ',' + run.rev + ',' + city.month + ',' + (without ? without.id : 0);
  if (key !== bareKey) { bareKey = key; bareList = city.buildings.filter((b) => def(b).burns && !b.ruin && !isProtected(b, without)); }
  return bareList;
}

// the chance of a fire in a month
function fireChance() { return Math.min(FIRE_CHANCE_MOST, city.buildings.filter(canBurn).length / DIFFICULTY[city.difficulty].fireBuildings); }
// once a month: maybe a fire, maybe (in spring) a flood
function monthDisasters() {
  // (a flood that was announced before a village was spared them does not come: it has no wall to build)
  if (city.milestone < DISASTER_MILESTONE) delete city.floodNext;
  if (!disastersOn() && !city.floodNext) return;
  const dif = DIFFICULTY[city.difficulty];
  if (disastersOn() && Math.random() < fireChance()) startFire();
  // a flood is announced a month before it comes: the player has that month for his walls
  const next = city.floodNext;
  if (next && city.month >= next.month) { delete city.floodNext; startFlood(next.reach); }
  if (disastersOn() && !city.flood && !city.floodNext && SPRING_MONTHS.includes((city.month + 1) % MONTHS_PER_YEAR) && Math.random() < 1 / (dif.floodYears * SPRING_MONTHS.length)) announceFlood();
}

// sets a random building (factories more often) or `b` on fire
function startFire(b) {
  if (!b) {
    const list = city.buildings.filter(canBurn);
    if (!list.length) return null;
    const w = list.map((x) => (x.type === 'factory' ? FIRE_FACTORY_WEIGHT : 1));
    let r = Math.random() * w.reduce((s, v) => s + v, 0);
    b = list.find((x, i) => (r -= w[i]) < 0) || list[0];
  }
  // calm: the firefighters see to it, and the player has seen them do so within the year: nothing is said of it
  const safe = isProtected(b);
  b.calm = safe && city.firesTold !== undefined && city.month < city.firesTold + FIRE_TOLD_AGAIN;
  if (safe && !b.calm) city.firesTold = city.month;
  light(b);
  run.happyDirty = true;
  GameEvents.emit('fire', { b, safe });
  return b;
}
function light(b) { b.fire = 0.001; b.spreadT = 0; }

function burnDown(b) {
  endFire(b);
  b.ruin = true;
  mend(b);
  if (b.type === 'house') { leaveHome(b); b.was = b.level; }    // they wait for it to be rebuilt
  b.level = Math.min(b.level, 1);
  delete b.gone;                               // no undo of what has burnt
  delete b.fresh;
  run.happyDirty = true;
  // how many in the last twelve months: what the banner says
  city.burnt = (city.burnt || []).filter((m) => m > city.month - MONTHS_PER_YEAR).concat(city.month);
  lossHappened();                              // the Safe star (sim/stars.js)
  GameEvents.emit('burnedDown', { b, year: city.burnt.length });
}
function endFire(b) { b.fire = 0; delete b.calm; }
// the month's end: what the firefighters saved is in good order again
function mendSaved() {
  for (const b of city.buildings) if (b.mends && city.month >= b.mends) { mend(b); run.happyDirty = true; }
}

// a station opened again: its firefighters are still on their way back
function crewAway(st) { return st.openedAt !== undefined && city.month < st.openedAt + CREW_MONTHS; }
function busy(st, kind) { return run.trucks.some((t) => t.station === st && t.kind === kind); }
// the map point over a building's middle, and a station's helicopter pad
function middle(b) { const d = def(b); return { u: b.x + d.w / 2, v: b.y + d.h / 2 }; }
function padOf(st) { return { u: st.x + HELI_PAD.u, v: st.y + HELI_PAD.v }; }

// help for a burning building from the nearest station covering it that has some free: its
// helicopter, which flies straight, or its truck, along the roads within the first version's cover
function dispatch(b) {
  if (run.trucks.some((t) => t.target === b)) return;
  const near = fireStations().filter((s) => s !== b && onDuty(s)).map((s) => ({ s, d: stationGap(s, b) })).filter((n) => n.d <= def(n.s).cover).sort((p, q) => p.d - q.d);
  for (const { s: st, d } of near) {
    if (def(st).heli && !busy(st, 'heli')) {
      const from = padOf(st), to = middle(b);
      run.trucks.push({ kind: 'heli', station: st, target: b, from, to, len: Math.hypot(to.u - from.u, to.v - from.v), pos: 0, z: HELI_PAD.z, state: 'up', t: 0 });
      st.builtAt = -1;   // it has helped: no longer new, so it can't be undone (isNew in sim/build.js)
      run.rev++;   // its pad is empty now
      GameEvents.emit('heliOut', { b, calm: b.calm });
      return;
    }
    if (d <= BUILDINGS.fireStation.cover && !busy(st, 'truck')) {
      const path = roadPath(roadsAround(st), roadsAround(b));
      if (path) {
        st.builtAt = -1;
        run.trucks.push({ kind: 'truck', station: st, target: b, path, pos: 0, state: 'go', t: 0 });
        GameEvents.emit('truckOut', { b });
        return;
      }
    }
  }
}

// where a helicopter is now: { u, v, z, du, dv }
function heliPos(h) {
  const k = h.len > 0 ? clamp(h.pos / h.len, 0, 1) : 1;
  return { u: lerp(h.from.u, h.to.u, k), v: lerp(h.from.v, h.to.v, k), z: h.z, du: h.to.u - h.from.u || 1, dv: h.to.v - h.from.v };
}
// the helicopter turns back to its pad from wherever it is
function heliHome(h) {
  const p = heliPos(h);
  h.from = { u: p.u, v: p.v };
  h.to = padOf(h.station);
  h.len = Math.hypot(h.to.u - p.u, h.to.v - p.v);
  h.pos = 0;
  h.state = 'back';
}
function putOut(t) { if (t.target.fire) saveFromFire(t.target, t.kind); }
// saved: only damaged, and the firefighters mend it (what a flood had damaged before still waits for the player)
function saveFromFire(b, kind) {
  const calm = b.calm;
  endFire(b);
  if (!b.damaged) { b.damaged = true; b.mends = city.month + FIRE_MEND_MONTHS; }
  run.happyDirty = true;
  GameEvents.emit('extinguished', { b, kind, calm });
}

// up from the pad, across to the fire, water on it, back, down; true when it has landed
function heliUpdate(h, dt) {
  if ((h.state === 'up' || h.state === 'go') && !h.target.fire) heliHome(h);
  if (h.state === 'up') {
    h.z = Math.min(HELI_ALT, h.z + HELI_CLIMB * dt);
    if (h.z >= HELI_ALT) h.state = 'go';
  } else if (h.state === 'go' || h.state === 'back') {
    h.z = Math.min(HELI_ALT, h.z + HELI_CLIMB * dt);
    h.pos += HELI_SPEED * dt;
    if (h.pos >= h.len) {
      h.pos = h.len;
      if (h.state === 'go') { h.state = 'work'; h.t = 0; } else h.state = 'down';
    }
  } else if (h.state === 'work') {
    h.t += dt;
    if (h.t >= EXTINGUISH_TIME) { putOut(h); heliHome(h); }
  } else if (h.state === 'down') {
    h.z -= HELI_CLIMB * dt;
    if (h.z <= HELI_PAD.z) return true;
  }
  return false;
}

function fireUpdate(dt) {
  for (const b of city.buildings) {
    if (!b.fire) continue;
    const before = b.fire;
    b.fire += dt;
    // four times a second is soon enough to look for a truck
    if (before < 0.01 || Math.floor(before * 4) !== Math.floor(b.fire * 4)) dispatch(b);
    b.spreadT = (b.spreadT || 0) + dt;
    if (b.spreadT >= FIRE_SPREAD_EVERY) {
      b.spreadT = 0;
      if (Math.random() < FIRE_SPREAD_CHANCE && !isProtected(b)) {
        const near = touching(b).filter(canBurn);
        if (near.length) { const n = pick(near); light(n); run.statsDirty = true; GameEvents.emit('fireSpread', { b: n, safe: isProtected(n) }); }
      }
    }
    // (every truck was busy, or the way was long: in a station's cover it is saved all the same)
    if (b.fire >= FIRE_BURN_TIME) { if (isProtected(b)) saveFromFire(b, 'truck'); else burnDown(b); }
  }
  for (let i = run.trucks.length - 1; i >= 0; i--) {
    const t = run.trucks[i];
    if (t.kind === 'heli') { if (heliUpdate(t, dt)) { run.trucks.splice(i, 1); run.rev++; } continue; }
    if (t.state === 'go' && !t.target.fire) {
      // burnt down (or out) before the truck got there: turn back
      t.path = t.path.slice(0, Math.floor(t.pos) + 1).reverse();
      t.pos = 0;
      t.state = 'back';
    }
    if (t.state === 'go' || t.state === 'back') {
      t.pos += TRUCK_SPEED * dt;
      if (t.pos >= t.path.length - 1) {
        t.pos = t.path.length - 1;
        if (t.state === 'back') { run.trucks.splice(i, 1); continue; }
        t.state = 'work';
        t.t = 0;
      }
    } else if (t.state === 'work') {
      t.t += dt;
      if (t.t >= EXTINGUISH_TIME) {
        putOut(t);
        t.path = t.path.slice().reverse();
        t.pos = 0;
        t.state = 'back';
      }
    }
  }
}

// ---------- floods ----------

// how far the water would come over the land: per tile the steps from the water, −1 where it does not get to within
// `reach` steps. An embankment stops it, and so would one on the tiles of `walls` (a Set, or none)
function floodDist(reach, walls) {
  const N = MAP_SIZE * MAP_SIZE;
  const dist = new Int8Array(N).fill(-1);
  const blocked = (i) => { const b = run.byId.get(run.occ[i]); return (b && b.type === 'embankment') || (walls && walls.has(i)); };
  let ring = [];
  for (let i = 0; i < N; i++) if (city.terrain[i] === T_WATER) ring.push(i);
  const seen = new Uint8Array(N);
  for (const i of ring) seen[i] = 1;
  for (let step = 0; step < reach; step++) {
    const next = [];
    for (const i of ring) {
      const x = i % MAP_SIZE, y = (i / MAP_SIZE) | 0;
      for (const [dx, dy] of DIRS) {
        if (!inMap(x + dx, y + dy)) continue;
        const j = idx(x + dx, y + dy);
        if (seen[j]) continue;
        seen[j] = 1;
        if (blocked(j)) continue;
        dist[j] = step;
        next.push(j);
      }
    }
    ring = next;
  }
  return dist;
}

// the water will rise next month, and it is known how far
function announceFlood() {
  city.floodNext = { month: city.month + 1, reach: randInt(FLOOD_REACH_MIN, FLOOD_REACH_MAX) };
  GameEvents.emit('floodNext', { n: inDanger().length });
}
const floodable = (b) => !b.ruin && b.type !== 'embankment' && !def(b).dry;
function reachesBuilding(dist, b) { const d = def(b); for (let y = b.y; y < b.y + d.h; y++) for (let x = b.x; x < b.x + d.w; x++) if (dist[idx(x, y)] >= 0) return true; return false; }
// the buildings the announced flood would damage as the shore is now; none is announced: an empty list
function inDanger() {
  if (!city.floodNext || city.milestone < DISASTER_MILESTONE) return [];
  const dist = floodDist(city.floodNext.reach);
  return city.buildings.filter((b) => floodable(b) && !b.damaged && reachesBuilding(dist, b));
}

function startFlood(reach = randInt(FLOOD_REACH_MIN, FLOOD_REACH_MAX)) {
  const dist = floodDist(reach);
  city.flood = { reach, level: 0, phase: 'rise', t: 0, dist, hit: 0 };
  GameEvents.emit('flood', {});
}

let wetAt = '';       // the buildings are looked at only when the water has come a tile further or the city has changed
function floodUpdate(dt) {
  const f = city.flood;
  if (!f) return;
  f.t += dt;
  if (f.phase === 'rise') {
    f.level = f.reach * Math.min(1, f.t / FLOOD_RISE_TIME);
    let hit = 0;
    const now = city.seed + ',' + Math.ceil(f.level) + ',' + run.rev + ',' + city.buildings.length, look = now !== wetAt;
    wetAt = now;
    if (look) for (const b of city.buildings) {
      if (b.damaged && !b.mends || !floodable(b)) continue;
      const d = def(b);
      let wet = false;
      for (let y = b.y; y < b.y + d.h && !wet; y++) for (let x = b.x; x < b.x + d.w && !wet; x++) wet = isFlooded(x, y);
      if (wet) { b.damaged = b.wet = true; delete b.mends; endFire(b); hit++; }
    }
    if (hit) { f.hit += hit; lossHappened(); run.happyDirty = true; GameEvents.emit('floodDamage', { count: hit }); }
    if (f.t >= FLOOD_RISE_TIME) { f.phase = 'hold'; f.t = 0; }
  } else if (f.phase === 'hold') {
    if (f.t >= FLOOD_HOLD) { f.phase = 'fall'; f.t = 0; }
  } else {
    f.level = f.reach * Math.max(0, 1 - f.t / FLOOD_RISE_TIME);
    if (f.t >= FLOOD_RISE_TIME) { city.flood = null; GameEvents.emit('floodOver', { hit: f.hit }); }
  }
}

function disastersUpdate(dt) {
  fireUpdate(dt);
  floodUpdate(dt);
}
