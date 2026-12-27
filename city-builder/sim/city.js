'use strict';

// City Builder — the city's life, month by month: jobs, happiness, the newcomers (cityDraw) and the
// homes they find, the residents who wait for a repair, houses growing, taxes and upkeep, debt and the region's help, the
// milestones. Also the clock that turns
// game seconds into months. Used by game.js (cityUpdate each frame) and the info / budget panels
// (houseHappiness, the stats) and the People card (cityDraw, averageHappiness, freeHomes, homesShort).

// people come to it: they live, work or set off from there. A park works without a road.
function needsRoad(b) { const d = def(b); return b.type === 'house' || !!d.jobs || !!d.cover; }
function isWorking(b) { return (b.connected || !needsRoad(b)) && !b.damaged && !b.ruin && !b.fire && !b.closed; }
// (an office far from every university fills only a part of its desks: sim/economy.js)
function jobsOf(b) { return !isWorking(b) ? 0 : def(b).wantsUni ? desksOf(b) : def(b).jobs || 0; }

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
const EFFECT_LABELS = { shop: 'Shop nearby', park: 'Park nearby', school: 'School nearby', clinic: 'Doctor nearby', stadium: 'Stadium nearby',
  amusement: 'Amusement park nearby', zoo: 'Zoo nearby', beach: 'Beach nearby', factory: 'Factory smoke', airport: 'Airport noise' };
const effectMaps = {};                                        // type → Int8Array, points
for (const t in EFFECT_LABELS) effectMaps[t] = new Int8Array(MAP_SIZE * MAP_SIZE);
const smokeMap = new Uint8Array(MAP_SIZE * MAP_SIZE);         // factories whose smoke reaches the tile
const coverMap = new Uint8Array(MAP_SIZE * MAP_SIZE);         // 1: covered by a fire station
const uniMap = new Uint8Array(MAP_SIZE * MAP_SIZE);           // universities (`teaches`) whose reach the tile is in: the offices' desks
const towerMap = new Uint8Array(MAP_SIZE * MAP_SIZE);         // 1: a working hospital reaches it: apartment blocks may grow into towers there (sim/towers.js)

// ---------- crowded services ----------
// A service with `serves` is enough for that many visitors. The residents of a house are shared among the services of a
// kind that reach it, by their places (a City Garden takes seven times a park's share), and a service with more visitors
// than places gives each house places / visitors of its happiness.
const placesMaps = {};                                        // type → the places of the working services reaching the tile
let services = [];                                            // the working ones: { b, happy, serves, tiles, homes (those of its
                                                              // tiles with a house), visitors, gives (points) }
const fromMaps = {};                                          // type → which of `services` (+ 1) gives the tile its effect
const serviceOf = new Map();                                  // building → its entry of `services`
const visitLoad = new Float64Array(MAP_SIZE * MAP_SIZE);      // while sharing out: the visitors of a tile for one place

const S_EFFECT = 1, S_COVER = 2, S_LOW = 4;
let effectSources = [], effectCity = null;                    // what the maps were made from: a building and its S_ flags, level and place, by turns
let homeTiles = [], homePeople = [];                          // … the tile of every house, and its residents
const homeAt = new Uint8Array(MAP_SIZE * MAP_SIZE);           // 1: a house stands there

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
const reachTiles = new WeakMap();                             // building → { at, tiles }: the tiles in its reach, until it moves or gets a level
function tilesOf(b, d) {
  const at = idx(b.x, b.y) * 8 + (b.up || 0), had = reachTiles.get(b);
  if (had && had.at === at) return had.tiles;
  const tiles = [];
  eachInReach(b, d, d.effect.radius, (i) => { tiles.push(i); });
  reachTiles.set(b, { at, tiles });
  return tiles;
}
const sameList = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };

// makes the maps again when other buildings stand, work or have another level than the last time (it compares the list),
// and shares the visitors out again when that or the residents of a home changed
let effectCrowds = false;                      // the maps count the crowds (crowdsOn)
// a service has only so much room: from the Town on (before it nothing is said of visitors either)
function crowdsOn() { return city.milestone >= CROWD_MILESTONE; }
function updateEffects() {
  updateNature();                              // sim/nature.js
  const now = [], tiles = [], people = [];
  for (const b of city.buildings) {
    if (b.type === 'house') { tiles.push(idx(b.x, b.y)); people.push(b.residents); continue; }
    const d = def(b), flags = (d.effect && d.effect.happy && isWorking(b) ? S_EFFECT : 0) + (d.cover && !b.ruin && !b.closed ? S_COVER : 0) + (b.type === 'oldTown' && !b.ruin && !b.closed ? S_LOW : 0);
    if (flags) now.push(b, flags + (b.up || 0) * 8 + idx(b.x, b.y) * 64);
  }
  const same = city === effectCity && sameList(now, effectSources) && effectCrowds === crowdsOn(), stay = same && sameList(tiles, homeTiles);
  if (stay && sameList(people, homePeople)) return;
  homePeople = people;
  if (!same) {
    effectSources = now;
    effectCity = city;
    effectCrowds = crowdsOn();
    mapSources(now);
  }
  if (!stay) {
    homeTiles = tiles;
    homeAt.fill(0);
    for (const i of tiles) homeAt[i] = 1;
    for (const s of services) s.homes = s.tiles.filter((i) => homeAt[i]);
  }
  shareVisitors(!stay);
}
// the maps that do not ask how many people live there: smoke, noise, cover, and the places of the services
function mapSources(now) {
  for (const t in effectMaps) effectMaps[t].fill(0);
  for (const t in placesMaps) placesMaps[t].fill(0);
  smokeMap.fill(0);
  coverMap.fill(0);
  uniMap.fill(0);
  towerMap.fill(0);
  lowMap.fill(0);
  services = [];
  serviceOf.clear();
  for (let k = 0; k < now.length; k += 2) {
    const b = now[k], d = def(b);
    if (now[k + 1] & S_COVER) eachInReach(b, d, d.cover, (i) => { coverMap[i] = 1; });
    if (now[k + 1] & S_LOW) eachInReach(b, d, SQUARE_REACH, (i) => { lowMap[i] = 1; });      // sim/fair.js
    if (!(now[k + 1] & S_EFFECT)) continue;
    const map = effectMaps[b.type], happy = d.effect.happy, tiles = tilesOf(b, d);
    if (d.teaches) for (const i of tiles) uniMap[i]++;
    if (d.towers) for (const i of tiles) towerMap[i] = 1;
    if (d.serves) {
      const places = placesMaps[b.type] || (fromMaps[b.type] = new Uint16Array(MAP_SIZE * MAP_SIZE), placesMaps[b.type] = new Uint32Array(MAP_SIZE * MAP_SIZE));
      for (const i of tiles) places[i] += d.serves;
      const s = { b, happy, serves: d.serves, tiles, homes: [], visitors: 0, gives: 0 };
      services.push(s);
      serviceOf.set(b, s);
      continue;
    }
    const smokes = b.type === 'factory';
    for (const i of tiles) {
      if (Math.abs(happy) > Math.abs(map[i])) map[i] = happy;
      if (smokes) smokeMap[i]++;
    }
  }
}
// the visitors of every service and what it gives with so many; a kind's map is written again only when one of them
// gives something else than before (or `all`). These maps are filled in where a house stands, nobody asks elsewhere
function shareVisitors(all) {
  for (const type in placesMaps) {
    const places = placesMaps[type];
    for (let k = 0; k < homeTiles.length; k++) { const i = homeTiles[k]; visitLoad[i] = places[i] ? homePeople[k] / places[i] : 0; }
    let changed = all;
    for (const s of services) {
      if (s.b.type !== type) continue;
      let sum = 0;
      for (const i of s.homes) sum += visitLoad[i];
      s.visitors = sum * s.serves;
      // a half goes down, whatever the order of the sum left in its last digits
      const gives = sum > 1 && effectCrowds ? Math.max(1, Math.round(s.happy / sum - 1e-6)) : s.happy;
      if (gives !== s.gives) { s.gives = gives; changed = true; }
    }
    if (!changed) continue;
    const map = effectMaps[type], from = fromMaps[type];
    for (const i of homeTiles) map[i] = from[i] = 0;
    services.forEach((s, k) => { if (s.b.type === type) for (const i of s.homes) if (s.gives > map[i]) { map[i] = s.gives; from[i] = k + 1; } });
  }
}
// a service as the crowd leaves it: { visitors, serves, gives, happy (what it gives with room for all), crowded }; null for
// what serves nobody or does not work now
function crowdOf(b) {
  updateEffects();
  const s = serviceOf.get(b);
  return s ? { visitors: Math.round(s.visitors), serves: s.serves, gives: s.gives, happy: s.happy, crowded: s.gives < s.happy } : null;
}
// the visitors a service of numbers d would have at (x, y); `moving`: the building that is moved there
function visitorsAt(type, d, x, y, moving) {
  updateEffects();
  const places = placesMaps[type], from = moving && serviceOf.get(moving), own = from && new Set(from.tiles);
  let sum = 0;
  eachInReach({ x, y }, d, d.effect.radius, (i) => {
    const h = run.occ[i] && run.byId.get(run.occ[i]);
    if (h && h.type === 'house' && h.residents) sum += h.residents * d.serves / ((places ? places[i] : 0) - (own && own.has(i) ? from.serves : 0) + d.serves);
  });
  return Math.round(sum);
}
// the service a tile's effect of a kind comes from
function servedBy(type, i) { return effectMaps[type][i] ? services[fromMaps[type][i] - 1] || null : null; }
// What the crowds take: { points: of the average resident's happiness, worst: the building that takes the most }. A
// home that is at 100 anyway loses nothing.
function crowdLoss() {
  updateEffects();
  let worst = null, most = 0, sum = 0;
  const st = city.stats, by = new Map();
  if (services.some((s) => s.gives < s.happy)) for (const h of city.buildings) {
    if (h.type !== 'house' || !h.residents || h.happy >= 100) continue;
    const i = idx(h.x, h.y);
    let left = 100 - h.happy;
    for (const type in placesMaps) {
      const s = servedBy(type, i), lost = s && left ? Math.min(left, s.happy - s.gives) * h.residents : 0;
      if (!lost) continue;
      left -= lost / h.residents;
      sum += lost;
      by.set(s.b, (by.get(s.b) || 0) + lost);
    }
  }
  for (const [b, v] of by) if (v > most) { most = v; worst = b; }
  return { points: sum / Math.max(1, st.population), worst };
}
// The services that get a sign on the map: so crowded that they give CROWD_SIGN of their happiness or less, and that
// CROWD_SIGN_HOMES homes in their reach wait for more of it; of several of a kind near each other only the fullest, and
// CROWD_SIGNS at most.
function crowdSigns() {
  updateEffects();
  const list = [];
  for (const s of services) {
    if (s.gives > s.happy * CROWD_SIGN) continue;
    const map = effectMaps[s.b.type];
    let n = 0;
    for (const i of s.homes) {
      const h = map[i] === s.gives && run.occ[i] ? run.byId.get(run.occ[i]) : null;
      if (h && h.type === 'house' && h.residents && h.happy < wantsHappy(h)) n++;
    }
    if (n >= CROWD_SIGN_HOMES) list.push(s);
  }
  list.sort((p, q) => q.visitors / q.serves - p.visitors / p.serves || p.b.id - q.b.id);
  const out = [];
  for (const s of list) if (out.length < CROWD_SIGNS && !out.some((o) => o.b.type === s.b.type && o.tiles.includes(idx(s.b.x, s.b.y)))) out.push(s);
  return out.map((s) => s.b);
}

// a house's happiness by the maps as they are (updateEffects first), at a tax of `tax` %; `parts` (or null) gets
// what it is made of (crowded: the service a part comes from is too full and gives less than it could). `at`: the maps to
// look in, for a house that is not there yet (lotEffects in sim/nature.js)
function happinessOf(h, parts, tax = city.tax, at = effectMaps) {
  const i = idx(h.x, h.y);
  let sum = HAPPY_BASE;
  const add = (text, delta, crowded) => { sum += delta; if (parts) parts.push(crowded ? { text, delta, crowded } : { text, delta }); };
  for (const type in effectMaps) {
    let delta = at[type][i];
    if (!delta) continue;
    // every factory after the first adds a little more smoke
    if (type === 'factory') delta -= Math.min(HAPPY_FACTORY_MAX + delta, (smokeMap[i] - 1) * HAPPY_EXTRA_FACTORY);
    const s = parts && placesMaps[type] ? servedBy(type, i) : null;
    add(EFFECT_LABELS[type], delta, s && s.gives < s.happy ? s.b : null);
  }
  // the land: it costs nothing and is never crowded
  if (byWater[i]) add('By the water', NATURE_WATER);
  if (treesRound(i) >= NATURE_TREES_MIN) add('Trees nearby', NATURE_TREES);
  if (city.stats.everyHouse) add('TV tower', city.stats.everyHouse);
  if (city.stats.festHappy) add(festivalKind(city.festival.kind).name, city.stats.festHappy);      // sim/festival.js: the Games
  if (coverMap[i]) add('Fire station nearby', HAPPY_FIRE_COVER);
  if (HOUSE_EXPECTS[h.level]) add('Big home wants more', HOUSE_EXPECTS[h.level]);
  const u = city.stats.unemployment;
  if (u > 0.02) add('Not enough jobs', -Math.round(u * HAPPY_UNEMPLOYMENT));
  if (tax !== TAX_DEFAULT) add(tax > TAX_DEFAULT ? 'High taxes' : 'Low taxes', (TAX_DEFAULT - tax) * HAPPY_TAX);
  if (h.damaged) add('Damaged', -100);
  return clamp(sum, 0, 100);
}
// a house's happiness and what it is made of: { value, parts: [{ text, delta, crowded }] }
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
  let pop = 0, jobs = 0, every = 0;
  updateEffects();                             // the offices ask which university reaches them
  for (const b of city.buildings) {
    if (b.type === 'house') { pop += b.residents; continue; }
    jobs += jobsOf(b);
    const d = def(b);
    if (d.everyHouse > every && isWorking(b)) every = d.everyHouse;
  }
  st.everyHouse = every;
  const fest = festivalHappy();                // sim/festival.js
  if (fest !== (st.festHappy || 0)) happy = true;      // the Games lost their place: a fire that jumped changes only who works
  st.festHappy = fest;
  st.population = pop;
  st.jobs = jobs;
  st.workforce = Math.round(pop * WORKER_SHARE);
  st.employed = Math.min(st.workforce, jobs);
  st.unemployment = st.workforce > 0 ? (st.workforce - st.employed) / st.workforce : 0;
  for (const b of city.buildings) b.workers = jobs > 0 ? Math.round(jobsOf(b) * st.employed / jobs) : 0;
  if (happy) {
    for (const b of city.buildings) if (b.type === 'house') b.happy = happinessOf(b, null);
  }
  countSights();                               // sim/fair.js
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
  add(BUILDINGS.worldFair.name, fairDraw());   // sim/fair.js: its open halls
  add(BUILDINGS.oldTown.name, city.stats.square);
  add(BUILDINGS.station.name, trainDraw());    // sim/economy.js: its trains, when their people move in
  if (city.helpUntil > city.month) add('The region had to help', -DIFFICULTY[city.difficulty].rescue.fewer);
  add('Good news travels', wishDraw());         // the wishes that were granted (sim/wishes.js)
  if (festivalNow()) add(festivalKind(city.festival.kind).name, festivalDraw());     // sim/festival.js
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

// the part of a tax rate that is really paid. Of every percent over TAX_DEFAULT all comes in from the first TAX_ALL_PAY residents, from
// the others only TAX_OVER_SHARE: in a big city people find ways not to pay. A small town in need gets every dollar
function paidTax(tax) {
  if (tax <= TAX_DEFAULT) return tax;
  const all = Math.min(1, TAX_ALL_PAY / Math.max(1, city.stats.population));
  return TAX_DEFAULT + (tax - TAX_DEFAULT) * (all + (1 - all) * TAX_OVER_SHARE);
}
// what a month brings and costs at a tax of `tax` % with the people and buildings of now (the parts of city.stats); changes nothing
function moneyAt(tax) {
  const st = city.stats, dif = DIFFICULTY[city.difficulty], paid = paidTax(tax);
  const taxRes = Math.round(st.population * paid / 100 * TAX_PER_RESIDENT * dif.taxMul);
  const taxBiz = Math.round(st.employed * paid / 100 * TAX_PER_WORKER * dif.taxMul);
  let roads = 0;
  for (let i = 0; i < city.road.length; i++) if (city.road[i]) roads += city.terrain[i] === T_WATER ? BRIDGE_UPKEEP : ROAD_UPKEEP;
  const upkeepRoads = Math.round(roads * dif.upkeepMul);
  const upkeepBuildings = Math.round(city.buildings.reduce((s, b) => s + (b.ruin || b.closed ? 0 : def(b).upkeep), 0) * dif.upkeepMul);
  const { harbour, hotels } = earnings(), trains = trainMoney(), fest = festivalPays();      // sim/economy.js, sim/festival.js
  return { taxRes, taxBiz, earnHarbour: harbour, earnHotels: hotels, earnTrains: trains, earnFestival: fest, upkeepRoads, upkeepBuildings,
    income: taxRes + taxBiz + harbour + hotels + trains + fest, expense: upkeepRoads + upkeepBuildings };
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
function growHouse(h) {
  h.level++;
  h.happyMonths = 0;
  GameEvents.emit('houseGrew', { b: h });
}
function houseMonth(h) {
  if (!h.connected || h.damaged || h.ruin) {
    if (h.residents) { leaveHome(h); h.awayTill++; }   // counted from the month that begins now
    return;
  }
  const cap = HOUSE_CAPACITY[h.level];
  if (h.happy < LEAVE_HAPPINESS) h.residents -= Math.ceil(h.residents * 0.2);
  if (h.level < HOUSE_TOP && h.residents >= cap && h.happy >= GROW_AT[h.level]) h.happyMonths++;
  else h.happyMonths = 0;
  h.sadMonths = h.happy < SHRINK_HAPPINESS ? h.sadMonths + 1 : 0;
  if (h.level < BLOCK_LEVEL && h.happyMonths >= GROW_AFTER[h.level] && city.stats.unemployment <= GROW_MAX_UNEMPLOYMENT && placeLetsGrow(h)) growHouse(h);
  else if (h.sadMonths >= SHRINK_MONTHS && h.level > 1) {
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
  // … but a city with nobody left in it gets enough for a street of homes every time: it has no other way back
  const grant = Math.max(city.stats.population ? 0 : RESCUE_EMPTY, Math.round(r.grant / Math.pow(2, times) / 50) * 50), debt = -city.money;
  city.rescues = times + 1;
  city.debtMonths = 0;
  city.money = grant;
  city.helpUntil = city.month + r.months;
  const closed = [];
  for (const b of city.buildings.filter(canClose).sort((a, b) => def(b).upkeep - def(a).upkeep || a.id - b.id)) {
    const m = moneyAt(city.tax);
    if (m.income >= m.expense) break;
    if (savedBy(b) <= 0) continue;             // it earns more than it costs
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
  const st = city.stats, pool = st.draw, guests = festivalDraw();
  comeHome();
  moveIn(pool);
  for (const b of city.buildings) {
    if (b.type === 'house') houseMonth(b);
    if (b.cut) delete b.cut;                   // what was built this month can no longer be undone
    if (b.dug) delete b.dug;
    if (b.gone) delete b.gone;
    if (b.fresh) delete b.fresh;
  }
  raiseTowers();                               // sim/towers.js: one for each hospital
  run.happyDirty = true;
  refreshStats();
  GameEvents.emit('newcomers', { turnedAway: st.turnedAway });

  // money
  Object.assign(st, moneyAt(city.tax));
  city.money += st.income - st.expense;
  city.month++;
  if (city.month === city.helpUntil) run.statsDirty = true;        // the region's help has worn off: more newcomers again
  GameEvents.emit('month', { income: st.income, expense: st.expense });
  debtMonth(st.income - st.expense);

  // a title: its residents and its project (sim/titles.js). One a month, so that each has its day
  if (titleReached()) {
    city.milestone++;
    city.titledAt[city.milestone] = city.month;
    delete city.goal;
    emptyBox();                                // sim/titles.js: what the residents put by for it is spent
    run.happyDirty = true;                     // a bigger title draws more people, and from the Town on a service can be crowded
    const m = MILESTONES[city.milestone];
    const record = !Storage.counts(city) ? null : Storage.recordMilestone(city.mapKind, city.difficulty, m.id, city.month, city.rescues);
    GameEvents.emit('milestone', { index: city.milestone, months: city.month, record });
  }
  if (Storage.counts(city)) Storage.recordPopulation(city.mapKind, city.difficulty, st.population, city.rescues);

  boxMonth();                                  // sim/titles.js: the residents put money by for the project that is missing
  growTrees();                                 // sim/nature.js
  mendSaved();                                 // sim/disasters.js
  countTroubles();
  stallMonth();                                // sim/stall.js
  wishMonth();
  festivalMonth(guests);                       // sim/festival.js
  starMonth();                                 // sim/stars.js: once it is a Metropolis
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
