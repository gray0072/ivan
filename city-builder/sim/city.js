'use strict';

// City Builder — the city's life, month by month: jobs, happiness, residents moving in and out,
// houses growing, taxes and upkeep, debt and bankruptcy, the milestones. Also the clock that turns
// game seconds into months. Used by game.js (cityUpdate each frame) and the info / budget panels
// (houseHappiness, the stats).

function isWorking(b) { return b.connected && !b.damaged && !b.ruin && !b.fire; }
function jobsOf(b) { return isWorking(b) ? def(b).jobs || 0 : 0; }

// the fire stations covering a tile, the nearest first: [{ s, d (tiles) }]
function coveringStations(x, y) {
  const out = [];
  for (const s of city.buildings) {
    if (s.type !== 'fireStation' || s.ruin) continue;
    const sd = def(s);
    const d = distToRect(x + 0.5, y + 0.5, s.x, s.y, sd.w, sd.h);
    if (d <= sd.cover) out.push({ s, d });
  }
  return out.sort((a, b) => a.d - b.d);
}
function coveringStation(x, y) { const l = coveringStations(x, y); return l.length ? l[0].s : null; }

// ---------- what reaches each tile ----------
// One map of the tiles per kind of building with an effect: the strongest effect of a working one there (one of
// each kind counts), how many factories reach it, and whether a fire station covers it. Looking a house up in them
// takes the same short time in any city, where asking every building for every house does not.
const EFFECT_LABELS = { shop: 'Shop nearby', park: 'Park nearby', school: 'School nearby', stadium: 'Stadium nearby',
  factory: 'Factory smoke', airport: 'Airport noise' };
const effectMaps = {};                                        // type → Int8Array, points
for (const t in EFFECT_LABELS) effectMaps[t] = new Int8Array(MAP_SIZE * MAP_SIZE);
const smokeMap = new Uint8Array(MAP_SIZE * MAP_SIZE);         // factories whose smoke reaches the tile
const coverMap = new Uint8Array(MAP_SIZE * MAP_SIZE);         // 1: covered by a fire station
const S_UP = 1, S_EFFECT = 2, S_COVER = 4;
let effectSources = [], effectCity = null;                    // what the maps were made from: a building and its S_ flags, by turns

// the tiles whose middle is within `radius` of a w × h building at (0, 0), as [dx, dy, dx, dy, …]
const reachShapes = {};
function reachShape(w, h, radius) {
  const key = w + ',' + h + ',' + radius;
  if (reachShapes[key]) return reachShapes[key];
  const out = [];
  for (let y = -Math.ceil(radius); y < h + radius; y++) for (let x = -Math.ceil(radius); x < w + radius; x++)
    if (distToRect(x + 0.5, y + 0.5, 0, 0, w, h) <= radius) out.push(x, y);
  return reachShapes[key] = out;
}
function eachInReach(b, d, radius, fn) {
  const shape = reachShape(d.w, d.h, radius);
  for (let j = 0; j < shape.length; j += 2) {
    const x = b.x + shape[j], y = b.y + shape[j + 1];
    if (x >= 0 && y >= 0 && x < MAP_SIZE && y < MAP_SIZE) fn(y * MAP_SIZE + x);
  }
}
// makes the maps again when other buildings stand, work or are upgraded than the last time (it compares the list)
function updateEffects() {
  const now = [];
  for (const b of city.buildings) {
    const d = def(b), flags = (d.effect && isWorking(b) ? S_EFFECT : 0) + (d.cover && !b.ruin ? S_COVER : 0);
    if (flags) now.push(b, flags + (b.up ? S_UP : 0));
  }
  if (city === effectCity && now.length === effectSources.length && now.every((v, i) => v === effectSources[i])) return;
  effectSources = now;
  effectCity = city;
  for (const t in effectMaps) effectMaps[t].fill(0);
  smokeMap.fill(0);
  coverMap.fill(0);
  for (let k = 0; k < now.length; k += 2) {
    const b = now[k], d = def(b);
    if (now[k + 1] & S_COVER) eachInReach(b, d, d.cover, (i) => { coverMap[i] = 1; });
    if (!(now[k + 1] & S_EFFECT)) continue;
    const map = effectMaps[b.type], happy = d.effect.happy, smokes = b.type === 'factory';
    eachInReach(b, d, d.effect.radius, (i) => {
      if (Math.abs(happy) > Math.abs(map[i])) map[i] = happy;
      if (smokes) smokeMap[i]++;
    });
  }
}

// a house's happiness by the maps as they are (updateEffects first); `parts` (or null) gets what it is made of
function happinessOf(h, parts) {
  const i = idx(h.x, h.y);
  let sum = HAPPY_BASE;
  const add = (text, delta) => { sum += delta; if (parts) parts.push({ text, delta }); };
  for (const type in effectMaps) {
    let delta = effectMaps[type][i];
    if (!delta) continue;
    // every factory after the first adds a little more smoke
    if (type === 'factory') delta -= Math.min(HAPPY_FACTORY_MAX + delta, (smokeMap[i] - 1) * HAPPY_EXTRA_FACTORY);
    add(EFFECT_LABELS[type], delta);
  }
  if (coverMap[i]) add('Fire station nearby', HAPPY_FIRE_COVER);
  const u = city.stats.unemployment;
  if (u > 0.02) add('Not enough jobs', -Math.round(u * HAPPY_UNEMPLOYMENT));
  if (city.tax !== TAX_DEFAULT) add(city.tax > TAX_DEFAULT ? 'High taxes' : 'Low taxes', (TAX_DEFAULT - city.tax) * HAPPY_TAX);
  if (h.damaged) add('Damaged', -100);
  return clamp(sum, 0, 100);
}
// a house's happiness and what it is made of: { value, parts: [{ text, delta }] }
function houseHappiness(h) {
  updateEffects();
  const parts = [];
  return { value: happinessOf(h, parts), parts };
}

// population, jobs and happiness from the buildings as they are now (also between the months,
// so the HUD and the overlay follow what is built at once). Called every frame: it does nothing until
// something is dirty (sim/state.js), and it is the only place that counts run.rev up for a change of the city.
function refreshStats() {
  updateLinks();
  if (!run.happyDirty && !run.statsDirty) return;
  run.statsDirty = false;
  run.rev++;
  const st = city.stats;
  let pop = 0, jobs = 0;
  for (const b of city.buildings) {
    if (b.type === 'house') pop += b.residents;
    jobs += jobsOf(b);
  }
  st.population = pop;
  st.jobs = jobs;
  st.workforce = Math.round(pop * WORKER_SHARE);
  st.employed = Math.min(st.workforce, jobs);
  st.unemployment = st.workforce > 0 ? (st.workforce - st.employed) / st.workforce : 0;
  for (const b of city.buildings) b.workers = jobs > 0 ? Math.round(jobsOf(b) * st.employed / jobs) : 0;
  if (run.happyDirty) {
    run.happyDirty = false;
    updateEffects();
    for (const b of city.buildings) if (b.type === 'house') b.happy = happinessOf(b, null);
  }
}

// how strongly new residents are drawn in: free jobs pull them, unemployment holds them back
function demand() {
  const st = city.stats;
  const free = st.jobs - st.workforce;
  const planes = city.buildings.reduce((s, b) => s + (b.type === 'airport' && isWorking(b) ? def(b).arrivals - 1 : 0), 0);
  return clamp(0.5 + free / Math.max(8, st.workforce * 0.25), DEMAND_MIN, DEMAND_MAX) + planes;
}

function monthStep() {
  run.happyDirty = true;
  refreshStats();
  const st = city.stats;
  const dem = demand();
  const schoolNear = (h) => effectMaps.school[idx(h.x, h.y)] > 0;

  // residents and houses
  for (const h of city.buildings) {
    if (h.type !== 'house') continue;
    const cap = HOUSE_CAPACITY[h.level];
    if (!h.connected || h.damaged || h.ruin) { h.residents = 0; continue; }
    if (h.happy < LEAVE_HAPPINESS) {
      h.residents -= Math.ceil(h.residents * 0.2);
    } else if (h.happy >= MOVE_IN_HAPPINESS && h.residents < cap) {
      const free = cap - h.residents;
      const want = free * ARRIVE_RATE * dem * (0.5 + h.happy / 100);
      h.residents = Math.min(cap, h.residents + Math.max(1, Math.floor(want + Math.random())));
    }
    // growing up a level, or down
    if (h.residents >= cap && h.happy >= GROW_HAPPINESS) h.happyMonths++;
    else h.happyMonths = 0;
    h.sadMonths = h.happy < SHRINK_HAPPINESS ? h.sadMonths + 1 : 0;
    if (h.happyMonths >= GROW_MONTHS && h.level < 3 && st.unemployment <= GROW_MAX_UNEMPLOYMENT && (h.level < 2 || schoolNear(h))) {
      h.level++;
      h.happyMonths = 0;
      GameEvents.emit('houseGrew', { b: h });
    } else if (h.sadMonths >= SHRINK_MONTHS && h.level > 1) {
      h.level--;
      h.sadMonths = 0;
      h.residents = Math.min(h.residents, HOUSE_CAPACITY[h.level]);
    }
  }
  run.happyDirty = true;
  refreshStats();

  // money
  const dif = DIFFICULTY[city.difficulty];
  st.taxRes = Math.round(st.population * city.tax / 100 * TAX_PER_RESIDENT * dif.taxMul);
  st.taxBiz = Math.round(st.employed * city.tax / 100 * TAX_PER_WORKER * dif.taxMul);
  let roads = 0;
  for (let i = 0; i < city.road.length; i++) if (city.road[i]) roads += city.terrain[i] === T_WATER ? BRIDGE_UPKEEP : ROAD_UPKEEP;
  st.upkeepRoads = Math.round(roads * dif.upkeepMul);
  st.upkeepBuildings = Math.round(city.buildings.reduce((s, b) => s + (b.ruin ? 0 : def(b).upkeep), 0) * dif.upkeepMul);
  st.income = st.taxRes + st.taxBiz;
  st.expense = st.upkeepRoads + st.upkeepBuildings;
  city.money += st.income - st.expense;
  city.month++;
  GameEvents.emit('month', { income: st.income, expense: st.expense });

  // debt
  if (city.money < 0) {
    city.debtMonths++;
    if (city.debtMonths >= dif.debtMonths) { GameEvents.emit('bankrupt', {}); return; }
    GameEvents.emit('debt', { left: dif.debtMonths - city.debtMonths });
  } else {
    city.debtMonths = 0;
  }

  // milestones
  while (city.milestone + 1 < MILESTONES.length && st.population >= MILESTONES[city.milestone + 1].pop) {
    city.milestone++;
    const m = MILESTONES[city.milestone];
    const record = city.cheated ? null : Storage.recordMilestone(city.difficulty, m.id, city.month);
    GameEvents.emit('milestone', { index: city.milestone, months: city.month, record });
  }
  if (!city.cheated) Storage.recordPopulation(city.difficulty, st.population);

  monthDisasters();
}

// advances the clock by dt game seconds (already multiplied by the speed)
function cityUpdate(dt) {
  run.time += dt;
  city.tick += dt;
  while (city.tick >= MONTH_SECONDS) {
    city.tick -= MONTH_SECONDS;
    monthStep();
  }
  refreshStats();
  disastersUpdate(dt);
}

// the date as { month: 0..11, year: 1.. }
function cityDate() { return { month: city.month % MONTHS_PER_YEAR, year: Math.floor(city.month / MONTHS_PER_YEAR) + 1 }; }
