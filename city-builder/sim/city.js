'use strict';

// City Builder — the city's life, month by month: jobs, happiness, the newcomers (cityDraw) and the
// homes they find, the residents who wait for a repair, houses growing, taxes and upkeep, debt and the region's help, the
// milestones. Also the clock that turns
// game seconds into months. Used by game.js (cityUpdate each frame) and the info / budget panels
// (houseHappiness, the stats) and the People card (cityDraw, averageHappiness, freeHomes, homesShort).

// people come to it: they live, work or set off from there. A park works without a road.
function needsRoad(b) { const d = def(b); return b.type === 'house' || !!d.jobs || !!d.cover; }
function isWorking(b) { return (b.connected || !needsRoad(b)) && !b.damaged && !b.ruin && !b.fire && !b.closed; }
function jobsOf(b) { return isWorking(b) ? def(b).jobs || 0 : 0; }

// the fire stations covering a tile, the nearest first: [{ s, d (tiles) }]
function coveringStations(x, y) {
  const out = [];
  for (const s of city.buildings) {
    if (s.type !== 'fireStation' || s.ruin || s.closed) continue;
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
let effectSources = [], effectCity = null;                    // what the maps were made from: a building and its S_ flags and place, by turns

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
    const d = def(b), flags = (d.effect && isWorking(b) ? S_EFFECT : 0) + (d.cover && !b.ruin && !b.closed ? S_COVER : 0);
    if (flags) now.push(b, flags + (b.up ? S_UP : 0) + idx(b.x, b.y) * 8);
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

// a house's happiness by the maps as they are (updateEffects first), at a tax of `tax` %; `parts` (or null) gets
// what it is made of
function happinessOf(h, parts, tax = city.tax) {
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
  if (tax !== TAX_DEFAULT) add(tax > TAX_DEFAULT ? 'High taxes' : 'Low taxes', (TAX_DEFAULT - tax) * HAPPY_TAX);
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
  const happy = run.happyDirty;
  run.statsDirty = run.happyDirty = false;
  run.rev++;
  recount(happy);
}
// … the counting itself, which touches no flag (whatIf in sim/wayout.js asks it about a change that is not made);
// happy: the houses' happiness too
function recount(happy) {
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
  if (happy) {
    updateEffects();
    for (const b of city.buildings) if (b.type === 'house') b.happy = happinessOf(b, null);
  }
  const draw = cityDraw();
  st.draw = draw.total;
  st.thin = draw.thin;
}

// ---------- newcomers ----------
// The city draws people as a whole; the homes only share them out (monthStep). Both functions below change nothing.

// the average happiness, every resident counted once; at a tax of `tax` % if one is given
function averageHappiness(tax = city.tax) {
  let sum = 0, n = 0;
  for (const h of city.buildings) {
    if (h.type !== 'house' || !h.residents) continue;
    sum += (tax === city.tax ? h.happy : happinessOf(h, null, tax)) * h.residents;
    n += h.residents;
  }
  return n ? sum / n : DRAW_HAPPY_EMPTY;
}
// what the highway brings by itself: never less than this moves in, whatever else goes wrong (a city can be slow, not dead)
function highwayShare() { return DRAW_BASE + DIFFICULTY[city.difficulty].draw; }
// how many people want to move in a month as things stand, and why: { total, parts: [{ text, delta }], thin }: only the
// highway's own share is left (its last part says so, and the parts still add up).
// `tax`: the same at another tax rate, for a card that shows what a tax would do
function cityDraw(tax = city.tax) {
  const st = city.stats, parts = [];
  const add = (text, delta) => { if (delta) parts.push({ text, delta }); };
  add('The highway', highwayShare());
  const free = st.jobs - st.workforce;
  add(free >= 0 ? 'Free jobs' : 'Not enough jobs', clamp(Math.round(free / DRAW_JOBS_PER), -DRAW_JOBS_MAX, DRAW_JOBS_MAX));
  const happy = averageHappiness(tax);
  add(happy >= HAPPY_BASE ? 'Happy residents' : 'Unhappy residents', Math.round((happy - HAPPY_BASE) / DRAW_HAPPY_PER));
  add(MILESTONES[city.milestone].name, DRAW_FAME[city.milestone]);
  // the attractions: the strongest working one of each kind
  const best = {};
  for (const b of city.buildings) if (def(b).draw && isWorking(b) && !(best[b.type] && def(best[b.type]).draw >= def(b).draw)) best[b.type] = b;
  for (const type in best) add(def(best[type]).name, def(best[type]).draw);
  if (city.helpUntil > city.month) add('The region had to help', -DIFFICULTY[city.difficulty].rescue.fewer);
  const sum = parts.reduce((s, p) => s + p.delta, 0), thin = sum < highwayShare();
  if (thin) add('Some always come by the highway', highwayShare() - sum);
  return { total: Math.max(highwayShare(), sum), parts, thin };
}
// a home that takes newcomers: on the road, whole, and happy enough
function isOpenHome(b) { return b.type === 'house' && b.connected && !b.damaged && !b.ruin && !b.fire && b.happy >= MOVE_IN_HAPPINESS; }
// the free places: { open: in homes people move into, sad: in homes nobody wants }
function freeHomes() {
  let open = 0, sad = 0;
  for (const b of city.buildings) {
    if (b.type !== 'house' || !b.connected || b.damaged || b.ruin) continue;
    const room = Math.max(0, HOUSE_CAPACITY[b.level] - b.residents);
    if (isOpenHome(b)) open += room; else sad += room;
  }
  return { open, sad };
}

// people drove on last month and there are still too few places for the next ones
function homesShort() { return city.stats.turnedAway > 0 && freeHomes().open < city.stats.draw; }

// what a month brings and costs at a tax of `tax` % with the people and buildings of now (the parts of city.stats); changes nothing
function moneyAt(tax) {
  const st = city.stats, dif = DIFFICULTY[city.difficulty];
  const taxRes = Math.round(st.population * tax / 100 * TAX_PER_RESIDENT * dif.taxMul);
  const taxBiz = Math.round(st.employed * tax / 100 * TAX_PER_WORKER * dif.taxMul);
  let roads = 0;
  for (let i = 0; i < city.road.length; i++) if (city.road[i]) roads += city.terrain[i] === T_WATER ? BRIDGE_UPKEEP : ROAD_UPKEEP;
  const upkeepRoads = Math.round(roads * dif.upkeepMul);
  const upkeepBuildings = Math.round(city.buildings.reduce((s, b) => s + (b.ruin || b.closed ? 0 : def(b).upkeep), 0) * dif.upkeepMul);
  return { taxRes, taxBiz, upkeepRoads, upkeepBuildings, income: taxRes + taxBiz, expense: upkeepRoads + upkeepBuildings };
}

// ---------- the month ----------

// The residents of a house that is damaged, burnt or cut off from the road are not lost at once: they wait. Back in good
// order within RETURN_MONTHS it gets them back at the next month's end, as many as it then holds; those of a burnt house,
// rebuilt a level lower, come as it grows back. waitMonths: how many
// month ends are left for that.
function leaveHome(h) {
  if (!h.residents) return;
  if (!h.away) h.awayTill = city.month + RETURN_MONTHS;
  h.away = (h.away || 0) + h.residents;
  h.residents = 0;
}
function waitMonths(h) { return h.away ? Math.max(0, h.awayTill - city.month) : 0; }
function comeHome() {
  for (const h of city.buildings) {
    if (!h.away) continue;
    const whole = h.connected && !h.damaged && !h.ruin && !h.fire;
    if (city.month < h.awayTill) {
      if (!whole) continue;
      const n = Math.min(h.away, HOUSE_CAPACITY[h.level] - h.residents);
      h.residents += n;
      h.away -= n;
      if (h.level < h.was) continue;           // rebuilt a level lower: the others wait until it has grown back
    }
    forget(h.away);                            // they have found a home elsewhere
    h.away = 0;
  }
}

// the newcomers go to the happiest homes with room (the older one of two alike); who finds none drives on
function moveIn(pool) {
  const homes = city.buildings.filter((b) => isOpenHome(b) && b.residents < HOUSE_CAPACITY[b.level]).sort((a, b) => b.happy - a.happy || a.id - b.id);
  for (const h of homes) {
    if (!pool) break;
    const n = Math.min(pool, HOUSE_CAPACITY[h.level] - h.residents);
    h.residents += n;
    pool -= n;
  }
  city.stats.turnedAway = pool;
}

// the houses: who leaves, which grow a level or go down one
function houseMonth(h) {
  if (!h.connected || h.damaged || h.ruin) {
    if (h.residents) { leaveHome(h); h.awayTill++; }   // counted from the month that begins now
    return;
  }
  const cap = HOUSE_CAPACITY[h.level];
  if (h.happy < LEAVE_HAPPINESS) h.residents -= Math.ceil(h.residents * 0.2);
  if (h.level < 3 && h.residents >= cap && h.happy >= GROW_AT[h.level]) h.happyMonths++;
  else h.happyMonths = 0;
  h.sadMonths = h.happy < SHRINK_HAPPINESS ? h.sadMonths + 1 : 0;
  if (h.level < 3 && h.happyMonths >= GROW_AFTER[h.level] && city.stats.unemployment <= GROW_MAX_UNEMPLOYMENT && (h.level < 2 || effectMaps.school[idx(h.x, h.y)] > 0)) {
    h.level++;
    h.happyMonths = 0;
    GameEvents.emit('houseGrew', { b: h });
  } else if (h.sadMonths >= SHRINK_MONTHS && h.level > 1) {
    h.level--;
    h.sadMonths = 0;
    h.residents = Math.min(h.residents, HOUSE_CAPACITY[h.level]);
  }
}

// ---------- debt: no end of the game ----------

// months in debt, with months that still lose money, before the region steps in (one fewer after each time it did)
function debtAllowed() { return Math.max(DEBT_MONTHS_MIN, DIFFICULTY[city.difficulty].debtMonths - (city.rescues || 0)); }
function debtMonth(balance) {
  if (city.money >= 0) { city.debtMonths = 0; return; }
  if (balance >= 0) return;                    // it is paying back: left alone
  city.debtMonths++;
  const left = debtAllowed() - city.debtMonths;
  if (left > 0) GameEvents.emit('debt', { left }); else regionHelps();
}
// The region pays the debt and leaves a little money (half as much each further time: helping must not be an income),
// closes the dearest buildings until the month is not negative, and its news costs newcomers for a while.
function regionHelps() {
  const r = DIFFICULTY[city.difficulty].rescue, times = city.rescues || 0;
  const grant = Math.round(r.grant / Math.pow(2, times) / 50) * 50, debt = -city.money;
  city.rescues = times + 1;
  city.debtMonths = 0;
  city.money = grant;
  city.helpUntil = city.month + r.months;
  const closed = [];
  for (const b of city.buildings.filter(canClose).sort((a, b) => def(b).upkeep - def(a).upkeep || a.id - b.id)) {
    const m = moneyAt(city.tax);
    if (m.income >= m.expense) break;
    b.closed = true;
    closed.push(b.id);
    recount(false);                            // its workers are out of work: their taxes go too
  }
  run.happyDirty = true;
  city.helped = { debt, grant, closed, fewer: r.fewer, months: r.months };
  GameEvents.emit('rescued', city.helped);
}

function monthStep() {
  run.happyDirty = true;
  refreshStats();
  const st = city.stats, pool = st.draw;
  comeHome();
  moveIn(pool);
  for (const b of city.buildings) {
    if (b.type === 'house') houseMonth(b);
    if (b.cut) delete b.cut;                   // what was built this month can no longer be undone
  }
  run.happyDirty = true;
  refreshStats();
  GameEvents.emit('newcomers', { turnedAway: st.turnedAway });

  // money
  Object.assign(st, moneyAt(city.tax));
  city.money += st.income - st.expense;
  city.month++;
  GameEvents.emit('month', { income: st.income, expense: st.expense });
  debtMonth(st.income - st.expense);

  // milestones
  while (city.milestone + 1 < MILESTONES.length && st.population >= MILESTONES[city.milestone + 1].pop) {
    city.milestone++;
    const m = MILESTONES[city.milestone];
    const record = !Storage.counts(city) ? null : Storage.recordMilestone(city.difficulty, m.id, city.month, city.rescues);
    GameEvents.emit('milestone', { index: city.milestone, months: city.month, record });
  }
  if (Storage.counts(city)) Storage.recordPopulation(city.difficulty, st.population, city.rescues);

  countTroubles();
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
