'use strict';

// City Builder — what the game remembers instead of working it out every frame must never be out of date (plain Node,
// run by run-order.sh). Seeded cities (tools/perf-city.js) live for some years while a careless player builds, bulldozes,
// upgrades, repairs, moves, closes, opens, rebuilds and changes the tax, with fires and floods, and a debt now and then. After every step of the clock the caches are compared
// with the same thing worked out the slow way:
//   happiness   sim/city.js's effect maps against asking every building for every house, the crowds of the services too
//   land        the water and the trees near a house, the tint of the House tool (every lot, and a house really built on some), a
//               tree planted, grown up and cut (sim/nature.js)
//   stats       population, jobs and workers against a full count; the newcomers against their rule
//   picture     render/scene.js: nothing on the map may look different without run.rev (or a flood's step) having changed
//   scene       … and what it keeps from one change to the next is what it would be, made from nothing: ground, looks, order
//   ways out    asking for the troubles and their ways (sim/wayout.js) leaves the city as it was
//   order       a building or a tree is drawn after everything behind it (every pair whose pictures touch)
// A failure here after a new rule usually means: the rule changed the city without setting run.linksDirty, happyDirty
// or statsDirty (sim/state.js), or it is missing from slowHappiness below.
//   node city-builder/tools/cache-check.js

const fs = require('fs'), path = require('path'), vm = require('vm');
const { SOURCE } = require('./perf-city.js');
const G = path.join(__dirname, '..');
const store = {};
const ctx = vm.createContext({ console, performance, window: { devicePixelRatio: 1 }, document: { getElementById: () => null },
  localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } } });
for (const f of ['constants.js', 'data/buildings.js', 'data/milestones.js', 'data/festivals.js', 'core/utils.js', 'core/events.js', 'core/storage.js', 'sim/state.js', 'sim/mapgen.js', 'sim/roads.js',
  'sim/build.js', 'sim/titles.js', 'sim/fair.js', 'sim/nature.js', 'sim/city.js', 'sim/economy.js', 'sim/towers.js', 'sim/disasters.js', 'sim/wayout.js', 'sim/stall.js', 'sim/wishes.js', 'sim/festival.js', 'sim/stars.js', 'sim/traffic.js', 'render/sprites.js', 'render/sprites-fair.js', 'render/scene.js']) vm.runInContext(fs.readFileSync(path.join(G, f), 'utf8'), ctx, { filename: f });
vm.runInContext(SOURCE, ctx);
// freshScene(): a scene that remembers nothing yet
const scene = fs.readFileSync(path.join(G, 'render/scene.js'), 'utf8');
vm.runInContext(scene.replace('const Scene = (() => {', 'const freshScene = (() => {').replace(/\}\)\(\);\s*$/, '});'), ctx, { filename: 'render/scene.js (fresh)' });

vm.runInContext(`var check = (() => {
  const bad = { happiness: 0, land: 0, stats: 0, picture: 0, scene: 0, order: 0, 'ways out': 0 }, done = { happiness: 0, land: 0, stats: 0, picture: 0, scene: 0, order: 0, 'ways out': 0, trains: 0, shows: 0, games: 0 };
  const fail = (what, text) => { if (bad[what]++ < 3) console.log('FAIL ' + what + ': month ' + city.month + ', ' + text); };

  // what a service gives, every house and every service of its kind asked: the residents shared by places, and with more
  // visitors than places the same share less of its happiness
  function slowGives() {
    const out = new Map(), homes = city.buildings.filter((b) => b.type === 'house' && b.residents);
    const reaches = (b, h) => distToRect(h.x + 0.5, h.y + 0.5, b.x, b.y, def(b).w, def(b).h) <= def(b).effect.radius;
    const all = city.buildings.filter((b) => def(b).serves && isWorking(b));
    for (const b of all) out.set(b, 0);
    for (const h of homes) for (const type of new Set(all.map((b) => b.type))) {
      const near = all.filter((b) => b.type === type && reaches(b, h)), places = near.reduce((n, b) => n + def(b).serves, 0);
      for (const b of near) out.set(b, out.get(b) + h.residents * def(b).serves / places);
    }
    for (const b of all) { const v = out.get(b), n = def(b).serves; out.set(b, v > n ? Math.max(1, Math.round(def(b).effect.happy * n / v - 1e-6)) : def(b).effect.happy); }
    return out;
  }
  // the water within 3 tiles, the grown trees in the 5 x 5 round it but its own: every tile asked
  function slowLand(x, y) {
    let water = false, trees = 0;
    for (let v = y - 4; v <= y + 4; v++) for (let u = x - 4; u <= x + 4; u++) {
      if (!inMap(u, v)) continue;
      const t = city.terrain[idx(u, v)];
      if (t === 1 && distToRect(x + 0.5, y + 0.5, u, v, 1, 1) <= 3) water = true;
      if (t === 2 && Math.abs(u - x) <= 2 && Math.abs(v - y) <= 2 && (u !== x || v !== y)) trees++;
    }
    return (water ? NATURE_WATER : 0) + (trees >= 4 ? NATURE_TREES : 0);
  }
  // the tint of the House tool: which lots, and that a house built on one is as happy as the tip says
  function land() {
    const lots = homeLots(), open = [];
    for (let y = 0; y < MAP_SIZE; y++) for (let x = 0; x < MAP_SIZE; x++) if (city.terrain[idx(x, y)] !== T_WATER && !run.occ[idx(x, y)] && !isRoad(x, y) && DIRS.some(([dx, dy]) => inMap(x + dx, y + dy) && run.linked[idx(x + dx, y + dy)])) open.push(x + ',' + y);
    done.land++;
    if (lots.map((l) => l[0] + ',' + l[1]).join(' ') !== open.join(' ')) fail('land', 'the lots tinted for a house are out of date');
    if (forestTiles() !== city.terrain.reduce((n, t) => n + (t === 2), 0)) fail('land', 'the forest is counted wrong');
    city.money = Math.max(city.money, 5000);
    for (let k = 0; k < 3 && lots.length; k++) {
      const [x, y, level, v] = lots[(k * 7919 + city.month) % lots.length], was = city.terrain[idx(x, y)];
      if (isFlooded(x, y)) continue;
      if (lotHappiness(x, y).value !== v || level !== (v >= 75 ? 0 : v >= 60 ? 1 : v >= MOVE_IN_HAPPINESS ? 2 : 3)) fail('land', 'the tip and the tint of ' + x + ',' + y + ' differ');
      const b = placeBuilding('house', x, y);
      if (!b) continue;
      refreshStats();
      if (b.happy !== v) fail('land', 'a house at ' + x + ',' + y + ' has ' + b.happy + ', the tint said ' + v);
      demolish(b);
      refreshStats();
      if (city.terrain[idx(x, y)] !== was) fail('land', 'an undo did not give the tree back');
    }
  }
  let gives = null;
  // the rules of a house's happiness, every building asked
  function slowHappiness(h) {
    const cx = h.x + 0.5, cy = h.y + 0.5, best = {};
    let factories = 0, covered = false, sum = HAPPY_BASE;
    for (const b of city.buildings) {
      const d = def(b), gap = distToRect(cx, cy, b.x, b.y, d.w, d.h);
      if (d.cover && !b.ruin && !b.closed && gap <= d.cover) covered = true;
      if (!d.effect || !isWorking(b) || gap > d.effect.radius) continue;
      if (b.type === 'factory') factories++;
      const n = gives.has(b) ? gives.get(b) : d.effect.happy;
      if (!best[b.type] || Math.abs(n) > Math.abs(best[b.type])) best[b.type] = n;
    }
    for (const t in best) sum += t === 'factory' ? Math.max(-HAPPY_FACTORY_MAX, best[t] - (factories - 1) * HAPPY_EXTRA_FACTORY) : best[t];
    if (covered) sum += HAPPY_FIRE_COVER;
    { const k = slowFestival(); if (k && k.happy) sum += k.happy; }
    sum += slowLand(h.x, h.y);
    sum += Math.max(0, ...city.buildings.filter((b) => def(b).everyHouse && isWorking(b)).map((b) => def(b).everyHouse));      // the TV tower
    if (city.stats.unemployment > 0.02) sum -= Math.round(city.stats.unemployment * HAPPY_UNEMPLOYMENT);
    sum += (TAX_DEFAULT - city.tax) * HAPPY_TAX;
    if (h.level === 2) sum -= 10;                  // a big home expects more (HOUSE_EXPECTS)
    if (h.level === 3) sum -= 20;
    if (h.level === 4) sum -= 30;
    if (h.damaged) sum -= 100;
    return clamp(sum, 0, 100);
  }
  function happiness() {
    gives = slowGives();
    for (const h of city.buildings) if (h.type === 'house') {
      done.happiness++;
      if ((towerMap[idx(h.x, h.y)] === 1) !== city.buildings.some((b) => def(b).towers && isWorking(b) && distToRect(h.x + 0.5, h.y + 0.5, b.x, b.y, def(b).w, def(b).h) <= def(b).effect.radius)) fail('happiness', 'house ' + h.x + ',' + h.y + ': a hospital reaches it or not, the map of the towers is wrong');
      const p = houseHappiness(h), v = slowHappiness(h);
      if (p.value !== v) fail('happiness', 'house ' + h.x + ',' + h.y + ': ' + p.value + ', should be ' + v);
      if (clamp(HAPPY_BASE + p.parts.reduce((s, q) => s + q.delta, 0), 0, 100) !== v) fail('happiness', 'the parts of house ' + h.x + ',' + h.y + ' do not add up');
    }
  }
  // the festival that goes on at a place that works, or null
  function slowFestival() {
    const f = city.festival, held = f && !f.over && city.buildings.find((b) => b.id === f.b);
    return held && isWorking(held) ? FESTIVALS.find((k) => k.id === f.kind) : null;
  }
  // the station's trains by the jobs nobody has taken: [newcomers, $ a month]
  function slowTrains() {
    const st = city.stats, free = Math.max(0, st.jobs - st.workforce);
    if (!city.buildings.some((b) => b.type === 'station' && isWorking(b))) return [0, 0];
    return city.trains === 'day' ? [0, 3 * Math.min(3000, free)] : [Math.min(35, Math.floor(free / 80)), 0];
  }
  // the newcomers by their rule, asked the slow way
  function slowDraw() {
    const st = city.stats, people = city.buildings.filter((b) => b.type === 'house' && b.residents > 0);
    const n = people.reduce((s, h) => s + h.residents, 0);
    const happy = n ? people.reduce((s, h) => s + h.happy * h.residents, 0) / n : DRAW_HAPPY_EMPTY;
    let sum = DRAW_BASE + DIFFICULTY[city.difficulty].draw + DRAW_FAME[city.milestone];
    sum += clamp(Math.round((st.jobs - st.workforce) / DRAW_JOBS_PER), -DRAW_JOBS_MAX, DRAW_JOBS_MAX) + Math.round((happy - HAPPY_BASE) / DRAW_HAPPY_PER);
    for (const t in BUILDINGS) sum += Math.max(0, ...city.buildings.filter((b) => b.type === t && isWorking(b)).map((b) => def(b).draw || 0));
    if (city.helpUntil > city.month) sum -= DIFFICULTY[city.difficulty].rescue.fewer;
    sum += Math.min(WISH_NEWS_MAX, (city.wishes ? city.wishes.news : []).filter((m) => m > city.month).length) * WISH_DRAW;      // granted wishes
    const fest = slowFestival();
    sum += slowFair() + slowSquare() + slowTrains()[0];
    if (fest) sum += fest.draw;
    return Math.max(DRAW_BASE + DIFFICULTY[city.difficulty].draw, sum);      // the highway never stops
  }
  // the open halls of the World Fair, each by what the city has of its own; the bank asked by a walk over the land from the highway
  function slowFair() {
    const f = city.buildings.find((b) => b.type === 'worldFair' && isWorking(b)), on = city.buildings.filter(isWorking), of = (t) => on.filter((b) => b.type === t);
    if (!f || !f.halls) return 0;
    const near = new Set(['0,' + city.highwayY]);
    for (const p of near) { const [x, y] = p.split(',').map(Number); for (const [dx, dy] of DIRS) if (inMap(x + dx, y + dy) && city.terrain[idx(x + dx, y + dy)] !== T_WATER) near.add((x + dx) + ',' + (y + dy)); }
    const homes = city.buildings.filter((b) => b.type === 'house');
    const has = { machines: of('factory').reduce((n, b) => n + (b.up || 0) + 1, 0), ideas: of('office').reduce((n, b) => n + slowJobs(b), 0), guests: guestsOf(earners()) * of('hotel').length,
      towers: homes.filter((b) => b.level === 4 && !b.ruin).length, shores: homes.filter((b) => !near.has(b.x + ',' + b.y)).reduce((n, b) => n + b.residents, 0), gardens: of('park').filter((b) => b.up === 2).length };
    const per = { machines: 6, ideas: 120, guests: 15, towers: 4, shores: 120, gardens: 0.5 };
    if (!of('harbour').length) has.machines = earners().goods;
    return f.halls.reduce((n, id) => n + Math.min(20, Math.floor(has[id] / per[id])), 0);
  }
  function slowSquare() {
    const s = city.buildings.find((b) => b.type === 'oldTown' && isWorking(b));
    return s ? Math.min(12, Math.floor(city.buildings.filter((h) => h.type === 'house' && h.level < 3 && h.residents && !h.ruin && distToRect(h.x + 0.5, h.y + 0.5, s.x, s.y, 1, 1) <= 4).length / 3)) : 0;
  }
  // what the city lives on (sim/economy.js), every building asked: an office's desks by the universities round it, the
  // harbour's and the hotels' money
  function slowJobs(b) {
    const d = def(b), n = isWorking(b) ? d.jobs || 0 : 0;
    if (!d.wantsUni) return n;
    return city.buildings.some((u) => u.type === 'school' && u.up && isWorking(u) && distToRect(b.x + 0.5, b.y + 0.5, u.x, u.y, 2, 2) <= def(u).effect.radius) ? n : Math.round(n / 2);
  }
  function slowEarned() {
    const on = city.buildings.filter(isWorking), of = (t) => on.filter((b) => b.type === t);
    const goods = of('factory').reduce((n, b) => n + (b.up || 0) + 1, 0), hotels = of('hotel');
    const sights = (city.terrain.reduce((n, t) => n + (t === 2), 0) >= 120 ? 1 : 0) + ['beach', 'stadium', 'amusement', 'zoo', 'tvTower', 'oldTown', 'worldFair', 'airport'].filter((t) => of(t).length).length + (of('hall').some((b) => b.up === 2) ? 1 : 0);
    const guests = Math.min(50, Math.floor(sights * 25 / Math.max(2, hotels.length)));
    return of('harbour').reduce((n, b) => n + goods * (b.up ? 35 : 15), 0) + hotels.reduce((n, b) => n + guests * (b.up ? 24 : 8), 0);
  }
  // the tinted tiles of a tool (goodTiles): every tile asked by itself
  function slowGood(type) {
    const open = (x, y) => inMap(x, y) && city.terrain[idx(x, y)] !== T_WATER && !run.occ[idx(x, y)] && !isRoad(x, y), out = [];
    const lot = (x, y) => [0, 1, 2, 3].every((k) => open(x + k % 2, y + (k >> 1))) && [0, 1, 2, 3].some((k) => nextToWater(x + k % 2, y + (k >> 1)));
    for (let y = 0; y < MAP_SIZE; y++) for (let x = 0; x < MAP_SIZE; x++) if (open(x, y) && (type === 'office' ? slowJobs({ type, up: 0, x, y, connected: true }) === 40 : lot(x, y) || lot(x - 1, y) || lot(x, y - 1) || lot(x - 1, y - 1))) out.push([x, y]);
    return out.join(' ');
  }
  function stats() {
    done.stats++;
    if (done.stats % 4 === 0) for (const type of ['harbour', 'office']) if (goodTiles(type).join(' ') !== slowGood(type)) fail('stats', 'the tiles tinted for ' + type + ' are out of date');
    const m = moneyAt(city.tax), more = m.income - m.taxRes - m.taxBiz;
    const fest = slowFestival(), show = Math.round(city.stats.population * ((fest && fest.pays) || 0));
    if (m.earnHarbour + m.earnHotels !== slowEarned() || more !== slowEarned() + slowTrains()[1] + show) fail('stats', 'the harbour, the hotels, the trains and a festival earn ' + more + ', should be ' + (slowEarned() + slowTrains()[1] + show));
    if (m.earnTrains) done.trains++; if (show) done.shows++; if (fest && fest.happy) done.games++;
    for (const b of city.buildings) if (def(b).wantsUni && jobsOf(b) !== slowJobs(b)) fail('stats', 'the office at ' + b.x + ',' + b.y + ' has ' + jobsOf(b) + ' jobs, should be ' + slowJobs(b));
    const was = JSON.stringify(city.stats) + run.rev, now = cityDraw(), slow = slowDraw();
    if (now.total !== slow || city.stats.draw !== slow) fail('stats', 'newcomers ' + city.stats.draw + ' / ' + now.total + ', should be ' + slow);
    if (Math.max(0, now.parts.reduce((s, p) => s + p.delta, 0)) !== now.total) fail('stats', 'the parts of the newcomers do not add up');
    cityDraw(city.tax + 3); freeHomes(); homesShort();
    if (JSON.stringify(city.stats) + run.rev !== was) fail('stats', 'asking for the newcomers changed the city');
    let pop = 0, jobs = 0;
    for (const b of city.buildings) { if (b.type === 'house') pop += b.residents; jobs += slowJobs(b); }
    const st = city.stats, employed = Math.min(Math.round(pop * WORKER_SHARE), jobs);
    if (st.population !== pop || st.jobs !== jobs || st.employed !== employed) fail('stats', JSON.stringify([st.population, st.jobs, st.employed]) + ', should be ' + JSON.stringify([pop, jobs, employed]));
  }
  // the whole city and what is remembered of it, as one text; a service's map holds only where a house stands (a tile whose
  // house is gone keeps its old figure, and nobody asks for it)
  const digest = () => JSON.stringify([city, [...run.linked], [...run.occ], run.rev, run.linksDirty, run.happyDirty, run.statsDirty, Object.keys(effectMaps).map((t) => effectMaps[t].map((v, i) => (!placesMaps[t] || (run.occ[i] && (run.byId.get(run.occ[i]) || {}).type === 'house') ? v : 0)).join())], (k, v) => (ArrayBuffer.isView(v) ? v.join() : v));
  function waysOut() {
    refreshStats();
    updateEffects();
    const was = digest(), all = troubles();
    for (const t of all) { done['ways out']++; wayOut(t); if (digest() !== was) fail('ways out', 'asking for the ways out of ' + t.kind + ' changed the city'); }
  }
  function picture() {
    done.picture++;
    Scene.update();
    run.rev++;
    const late = Scene.update();
    if (late) fail('picture', late.length + ' parts of the map changed without run.rev, the first at ' + late[0]);
  }
  const lookOf = (o) => [o.x, o.y, o.w, o.h, o.height, o.b ? o.b.id + Scene.lookOf(o.b) + o.place + o.look : o.young ? 'young' : 'tree', o.level, o.up, o.variant, o.patch, o.heli, o.closed, o.wet && o.wet.join('/')].join();
  function scene() {
    done.scene++;
    const fresh = freshScene();
    fresh.update();
    for (let i = 0; i < fresh.ground.length; i++) if (fresh.ground[i] !== Scene.ground[i]) { fail('scene', 'the ground at ' + i % MAP_SIZE + ',' + Math.floor(i / MAP_SIZE) + ' is ' + Scene.ground[i] + ', should be ' + fresh.ground[i]); break; }
    const a = Scene.list.map(lookOf), b = fresh.list.map(lookOf), i = b.findIndex((v, k) => v !== a[k]);
    if (i >= 0 || a.length !== b.length) fail('scene', 'object ' + i + ' of ' + a.length + ' / ' + b.length + ' is ' + a[i] + ', should be ' + b[i]);
    if (Scene.list.some((o, k) => o.ord !== k)) fail('scene', 'an object does not know its place in the order');
    for (const what of ['sky', 'marked', 'houses', 'full']) if (Scene[what].map((x) => x.id).join() !== fresh[what].map((x) => x.id).join()) fail('scene', what + ' differs');
  }
  function order() {
    const l = Scene.list;
    const parts = city.buildings.reduce((n, b) => n + Scene.partsOf(b), 0);      // the World Fair is six
    if (l.filter((o) => o.b).length !== parts) fail('order', l.filter((o) => o.b).length + ' buildings drawn of ' + parts);
    const behind = (a, b) => a.x + a.w <= b.x || a.y + a.h <= b.y;
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
      const a = l[i], b = l[j];
      if (a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0) continue;
      done.order++;
      if (behind(b, a) && !behind(a, b)) fail('order', (b.b ? b.b.type : 'a tree') + ' at ' + b.x + ',' + b.y + ' is behind ' + (a.b ? a.b.type : 'a tree') + ' at ' + a.x + ',' + a.y + ' but drawn after it');
    }
  }
  // one careless action
  function act() {
    const x = randInt(1, 46), y = randInt(1, 46), b = city.buildings[randInt(0, city.buildings.length - 1)], r = Math.random();
    city.money = 1e6;
    if (r < 0.3) placeBuilding(pick(Object.keys(BUILDINGS)), x, y);
    else if (r < 0.34) { if (b && canClose(b)) closeBuilding(b); }
    else if (r < 0.36) { if (b && b.closed) openBuilding(b); }
    else if (r < 0.42) { for (let k = 0; b && k < 30; k++) if (moveCheck(b, randInt(1, 46), randInt(1, 46)).ok) { const q = [randInt(1, 46), randInt(1, 46)]; if (moveCheck(b, q[0], q[1]).ok) { moveBuilding(b, q[0], q[1]); break; } } }
    else if (r < 0.5) applyLine('road', lineTiles(x, y, clamp(x + randInt(-6, 6), 0, 47), y));
    else if (r < 0.6) applyLine('bulldoze', lineTiles(x, y, clamp(x + randInt(-3, 3), 0, 47), y));
    else if (r < 0.66) applyLine('trees', lineTiles(x, y, x, clamp(y + randInt(-3, 3), 0, 47)));
    else if (r < 0.67) { for (const p of city.planted || []) p[1] -= 12; }      // they grow up at the month's end
    else if (r < 0.75) { if (b && upgradeCheck(b)) upgrade(b); }
    else if (r < 0.8) { if (b) demolish(b); }
    else if (r < 0.87) repairAll();
    else if (r < 0.9) rebuild(ruins());
    else if (r < 0.95) { city.tax = randInt(5, 14); run.happyDirty = true; }
    else if (r < 0.98) startFire();
    else if (!city.flood) startFlood();
    // the World Fair: a hall is opened, or the last one undone
    const fair = standing('worldFair');
    if (fair && r < 0.3) { const h = hallsLeft(fair)[0]; if (h && r < 0.25) openHall(fair, h.id); else undoHall(fair); }
    if (Math.random() < 0.1) turnTrains(trainsFor() === 'day' ? 'live' : 'day');
    // a festival where one could be: the city begins one, or the clock of its rest is put back
    if (r > 0.3 && r < 0.4) { if (!holdFestival(FESTIVALS[randInt(0, FESTIVALS.length - 1)].id) && city.festival && city.festival.over) city.festival.from -= 4; }
    if (Math.random() < 0.04) city.money = -500;               // until the next action: the troubles of a debt
  }
  // what the city lives on (E1): offices in and out of a university's reach, hotels and a harbour, some with a level; then the university
  // is closed, opened, moved away and sold, and after each the desks are asked for
  function trades() {
    city.cheatUnlockAll = true;
    city.money = 1e7;
    const try1 = (type, n) => { const out = []; for (let k = 0; k < 6000 && out.length < n; k++) { const x = randInt(1, 45), y = randInt(1, 45); if (placeCheck(type, x, y).ok) { const b = placeBuilding(type, x, y); updateLinks(); if (b.connected || type === 'harbour') out.push(b); else demolish(b); } } return out; };
    let near = goodTiles('harbour')[0];
    if (near && placeCheck('harbour', ...near).ok) placeBuilding('harbour', ...near); else try1('harbour', 1);
    for (const h of city.buildings.filter((b) => b.type === 'harbour')) for (let x = h.x; x >= 0 && !isRoad(x, h.y - 1); x--) if (inMap(x, h.y - 1) && !run.occ[idx(x, h.y - 1)]) applyLine('road', [[x, h.y - 1]]);
    for (const [x, y] of goodTiles('beach').filter((_, k) => k % 9 === 0).slice(0, 4)) placeBuilding('beach', x, y);
    const offices = try1('office', 14), hotels = try1('hotel', 4), uni = city.buildings.find((b) => b.type === 'school' && isWorking(b));
    for (const b of offices.concat(hotels)) if (b.id % 2) upgrade(b);
    const ask = () => { refreshStats(); stats(); return offices.map((b) => jobsOf(b)).join(); };
    const seen = new Set([ask()]);
    if (uni) {
      while (nextLevelOf(uni) && upgrade(uni));
      for (const [x, y] of goodTiles('office').slice(0, 3)) { const b = placeBuilding('office', x, y); if (b) offices.push(b); }
      seen.add(ask());
      closeBuilding(uni); seen.add(ask());
      openBuilding(uni); seen.add(ask());
      startFire(uni); seen.add(ask());
      uni.fire = 0; run.happyDirty = true; seen.add(ask());
    }
    if (uni && seen.size < 2) fail('stats', 'the desks of the offices did not follow the university');
  }
  function live(kind, seed, years) {
    perfCity(kind, seed);
    trades();
    perfCity.disasters = true;
    for (let k = 0; k < years * 12 * 20; k++) {
      if (k % 3 === 0) act();
      // the station's two trains in turn, and the festivals that bring money or happiness
      if (k % 11 === 0) turnTrains(k % 2 ? 'day' : 'live');
      if (k % 40 === 20) { const f = festivalKind(k % 80 === 20 ? 'show' : 'games'), at = f.at.map((t) => city.buildings.find((b) => b.type === t && isWorking(b))).find(Boolean); if (at) { city.festival = { kind: f.id, b: at.id, from: city.month, came: 0 }; run.happyDirty = true; } }
      cityUpdate(0.5);
      trafficUpdate(0.5);
      refreshStats();        // as the next frame does
      stats(); picture();
      if (k % 3 === 0) scene();
      if (k % 10 === 0) happiness();
      if (k % 15 === 0) land();
      if (k % 80 === 0) order();
      if (k % 12 === 0) waysOut();
      if (k === 100 && kind === 'town') { city.money = -900; regionHelps(); refreshStats(); }
    }
    order();
  }
  return { live, bad, done };
})();`, ctx);

const t0 = Date.now();
for (const [kind, seed, years] of [['town', 7, 2], ['metropolis', 7, 0.5], ['metropolis', 21, 0.5], ['capital', 7, 0.25]]) vm.runInContext(`check.live('${kind}', ${seed}, ${years})`, ctx);
const { bad, done } = vm.runInContext('check', ctx);
const failed = Object.values(bad).reduce((a, b) => a + b, 0);
console.log(Object.keys(done).map((k) => k + ' ' + done[k] + ' checked' + (bad[k] ? ', ' + bad[k] + ' WRONG' : '')).join(' · ') + ' · ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
console.log(failed ? 'FAIL: ' + failed + ' differences' : 'ok: the caches are never out of date and the drawing order holds');
process.exit(failed ? 1 : 0);
