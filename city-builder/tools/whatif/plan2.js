// City Builder — plan 2 (spec/plan-2.md) tried in the bot before it is built: the new buildings and levels, the seven
// titles with their projects, the money they cost and bring, and the ways back from a mistake. Not game code.
//
// One file, two uses:
//
//   node city-builder/tools/whatif/plan2.js                 every case below x medium x 3 seeds, up to 600 months (about 8 minutes)
//   node city-builder/tools/whatif/plan2.js --quick         2 seeds, the main cases only (about 2 minutes)
//   node city-builder/tools/whatif/plan2.js --case builder,thrifty --difficulty easy,medium,hard --seeds 5 --months 700
//   node city-builder/tools/whatif/plan2.js --timeline builder     what is bought in every ten real minutes of one city
//   node city-builder/tools/whatif/plan2.js --tune "M[5].pop = 9000; B.zoo.price = 20000"     other numbers for a run
//   node city-builder/tools/whatif/plan2.js --set HAPPY_TAX=5 --act 5     a constant of the game for a run; the seconds a build takes
//   node city-builder/tools/whatif/plan2.js --list          the cases and what each one does
//
//   node city-builder/tools/bot.js --profile careful --difficulty medium --seeds 3 --months 600 \
//        --set FIRE_SPREAD_GAP=0,FIRE_SPREAD_CHANCE=0.25,HAPPY_TAX=5 --eval @city-builder/tools/whatif/plan2.js
//                                                          the same rules under the bot's own table (the case "builder")
//
// How it works. Run by Node it is the runner: it loads tools/bot.js with this very file as its --eval and plays the
// cases in six processes. Run inside the game's context (by --eval) it is the rules: it replaces monthStep, the effect
// maps and the fire roll, adds the buildings to BUILDINGS, and adds a "mayor" that buys what the bot does not know
// (the new buildings, the levels, the projects of a title) once a month under the policy of a case, or makes a mistake
// first and then repairs it. The bot itself (profile careful, slow, greedy …) still lays the streets and builds the
// homes, the factories, the shops and parks by reach, the schools and the fire stations.
//
// It stands on the game as session S1 left it (the newcomers' flow, tight money, half the price back for a demolished
// building) and carries its own copy of plan 1's rules that are not built yet: crowded services (S2), a title's
// project (S4), fires that grow with the city (S5).
// Not modelled, so not proven: the shore (a harbour, a hotel and a beach stand anywhere here; a hotel's sights are
// counted from the city's buildings, with two taken for the nature round it), nature's bonus, the wishes, the kinds of
// map, moving a building other than a factory, a service built in the wrong place, the trees planted.
// The session that builds one of these rules into the game deletes that rule here, the last one the whole file.

/* eslint-disable no-undef, no-var */
if (typeof BUILDINGS !== 'undefined') {
  // =====================================================================================================
  // the rules, run in the game's context
  // =====================================================================================================
  var NN = MAP_SIZE;
  var P2 = {
    fame: [0, 2, 4, 7, 9, 12, 15],                // newcomers a month for the title (DRAW_FAME, seven titles)
    growAt: [0, 60, 75, 85], growAfter: [0, 3, 6, 9],   // a full house grows at this happiness after this many months
    expects: [0, 0, -10, -20, -30],                // a bigger home expects more: points of happiness by the house's level
    fireBuildings: { easy: 900, medium: 500, hard: 300 },
    // what bankruptcy becomes: the region pays the debt, gives a little, closes what the city cannot carry,
    // and the news costs newcomers for a while
    rescue: { easy: { grant: 3000, shame: 2, months: 6 }, medium: { grant: 1500, shame: 4, months: 12 }, hard: { grant: 500, shame: 6, months: 24 } },
    returnMonths: 6,                              // a repaired home gets its people back within this many months
    rebuildShare: 0.5,                            // a ruin is rebuilt as it was, one level lower, for this share of its price
    moveShare: 0.2,                               // moving a building costs this share of its price
    reopenMonths: 3,                              // opening a closed building again costs this many months of its upkeep
    harbourPer: [0, 15, 40],                      // $ a month per level of every working factory: a harbour, a container port
    hotelPer: [0, 80, 220]                        // $ a month per sight: a hotel, a grand hotel
  };

  // ---------- the titles ----------
  MILESTONES.length = 0;
  [{ id: 'hamlet', name: 'Hamlet', pop: 0 },
    { id: 'village', name: 'Village', pop: 50 },
    { id: 'town', name: 'Town', pop: 300, needs: [['school', 0]] },
    { id: 'city', name: 'City', pop: 1500, needs: [['stadium', 0], ['school', 1]] },
    { id: 'bigcity', name: 'Big City', pop: 4000, needs: [['amuse', 0], ['zoo', 0], ['tvTower', 0]] },
    { id: 'metropolis', name: 'Metropolis', pop: 8000, needs: [['airport', 0], ['stadium', 1]] },
    // the last title asks for all of these: the City Hall and the three landmarks
    { id: 'capital', name: 'Capital', pop: 12000, all: [['hall', 3], ['amuse', 0], ['zoo', 0], ['tvTower', 0]] }
  ].forEach(function (m) { MILESTONES.push(m); });

  // ---------- the buildings: plan 1's numbers that are not in the game yet (S2, S4), then plan 2's ----------
  HOUSE_CAPACITY[4] = 100;                        // the fourth level: a tower
  var B = BUILDINGS;
  B.shop.serves = 120;
  Object.assign(B.shop.upgrade, { serves: 500,
    up3: { name: 'Department Store', price: 12000, unlock: 4, upkeep: 150, jobs: 80, effect: { radius: 12, happy: 18 }, serves: 1500 } });
  B.factory.upgrade.up3 = { name: 'High-Tech Plant', price: 7000, unlock: 4, upkeep: 160, jobs: 130, effect: { radius: 0, happy: 0 } };   // no smoke at all
  B.park.serves = 100;
  Object.assign(B.park.upgrade, { serves: 300,
    up3: { name: 'City Garden', price: 5000, unlock: 3, upkeep: 80, effect: { radius: 8, happy: 24 }, serves: 900 } });
  B.school.unlock = 1; B.school.serves = 400; B.school.upgrade.serves = 1200;
  B.stadium.serves = 2000; B.stadium.sight = true;
  Object.assign(B.stadium.upgrade, { serves: 5000, unlock: 3, price: 30000 });
  B.airport.price = 60000;
  Object.assign(B.airport.upgrade, { unlock: 5, price: 100000 });
  // new
  B.hall = { name: 'Village Hall', w: 2, h: 2, price: 800, upkeep: 30, jobs: 5, unlock: 1, burns: true, draw: 2,
    upgrade: { name: 'Town Hall', price: 3500, unlock: 2, upkeep: 100, jobs: 15, draw: 4,
      up3: { name: 'City Hall', price: 100000, unlock: 5, upkeep: 500, jobs: 40, draw: 7 } } };
  B.clinic = { name: 'Clinic', w: 2, h: 2, price: 3000, upkeep: 150, jobs: 15, unlock: 2, burns: true, effect: { radius: 8, happy: 5 }, serves: 600,
    upgrade: { name: 'Hospital', price: 20000, unlock: 3, upkeep: 450, jobs: 60, effect: { radius: 12, happy: 8 }, serves: 2500, towers: true } };
  B.office = { name: 'Office', w: 1, h: 1, price: 2000, upkeep: 60, jobs: 40, unlock: 3, burns: true, wantsUni: true,
    upgrade: { name: 'Office Tower', price: 8000, unlock: 4, upkeep: 200, jobs: 120,
      up3: { name: 'Skyscraper', price: 30000, unlock: 5, upkeep: 600, jobs: 300, draw: 2 } } };
  B.harbour = { name: 'Harbour', w: 2, h: 2, price: 4000, upkeep: 100, jobs: 50, unlock: 2, burns: true, trade: 1,
    upgrade: { name: 'Container Port', price: 25000, unlock: 4, upkeep: 300, jobs: 120, trade: 2 } };
  B.hotel = { name: 'Hotel', w: 1, h: 1, price: 3000, upkeep: 80, jobs: 15, unlock: 3, burns: true, guests: 1,
    upgrade: { name: 'Grand Hotel', price: 20000, unlock: 4, upkeep: 250, jobs: 40, guests: 2 } };
  B.amuse = { name: 'Amusement Park', w: 3, h: 3, price: 60000, upkeep: 500, jobs: 40, unlock: 3, burns: true, draw: 6, effect: { radius: 10, happy: 6 }, serves: 4000, sight: true };
  B.zoo = { name: 'Zoo', w: 3, h: 3, price: 45000, upkeep: 400, jobs: 30, unlock: 3, burns: true, draw: 3, effect: { radius: 12, happy: 10 }, serves: 4000, sight: true };
  B.tvTower = { name: 'TV Tower', w: 1, h: 1, price: 50000, upkeep: 450, jobs: 10, unlock: 3, burns: true, draw: 2, everyHouse: 3, sight: true };
  // land kept free for a big building, as a player who plans would keep it (the bot's streets would cut it up): not a
  // thing of the game, it costs nothing and does nothing
  B.site3 = { name: 'Land kept free 3 x 3', w: 3, h: 3, price: 0, upkeep: 0, unlock: 0 };
  B.site48 = { name: 'Land kept free 4 x 8', w: 4, h: 8, price: 0, upkeep: 0, unlock: 0 };
  if (typeof console !== 'undefined' && console.__p2tune) console.__p2tune(P2, B, MILESTONES, DIFFICULTY);   // the runner's --tune
  DRAW_FAME.length = 0; P2.fame.forEach(function (v) { DRAW_FAME.push(v); });
  P2.growAt.forEach(function (v, i) { GROW_AT[i] = v; GROW_AFTER[i] = P2.growAfter[i]; });

  ['clinic', 'amuse', 'zoo'].forEach(function (t) { effectMaps[t] = new Int8Array(NN * NN); });
  EFFECT_LABELS.clinic = 'Clinic nearby'; EFFECT_LABELS.amuse = 'Amusement park'; EFFECT_LABELS.zoo = 'Zoo nearby';

  // ---------- levels: b.up is false, true (the second) or 3 ----------
  var p2Up3 = {};
  def = function (b) {
    if (!b.up) return BUILDINGS[b.type];
    var u = UPGRADED[b.type];
    if (b.up !== 3) return u;
    return p2Up3[b.type] || (p2Up3[b.type] = Object.assign({}, u, u.up3, { price: u.price + u.up3.price, up3: null }));
  };
  isWorking = function (b) { return (b.connected || !needsRoad(b)) && !b.damaged && !b.ruin && !b.fire && !b.closed; };

  // ---------- crowded services (plan 1, S2) in the effect maps ----------
  var p2Count = {};                               // type -> the places (serves) of the working services of the type that reach a tile:
                                                  // the people of a house are shared among them by their places, not one share each
  var p2Res = new Uint16Array(NN * NN);           // residents on a tile
  var p2Hosp = new Uint8Array(NN * NN);           // a hospital reaches the tile
  var p2Uni = new Uint8Array(NN * NN);            // a university reaches the tile
  var p2Every = 0;                                // the TV tower: points for every house
  updateEffects = function () {
    var t, k, b, d, list = [];
    for (t in effectMaps) effectMaps[t].fill(0);
    for (t in p2Count) p2Count[t].fill(0);
    smokeMap.fill(0); coverMap.fill(0); p2Res.fill(0); p2Hosp.fill(0); p2Uni.fill(0); p2Every = 0;
    for (k = 0; k < city.buildings.length; k++) {
      b = city.buildings[k]; d = def(b);
      if (b.type === 'house') { p2Res[idx(b.x, b.y)] = b.residents; continue; }
      if (d.cover && !b.ruin && !b.closed) eachInReach(b, d, d.cover, function (i) { coverMap[i] = 1; });
      if (!isWorking(b)) continue;
      if (d.everyHouse) p2Every = Math.max(p2Every, d.everyHouse);
      if (d.effect && d.effect.happy) list.push(b);
    }
    list.forEach(function (b) {
      var d = def(b);
      if (!d.serves) return;
      var c = p2Count[b.type] || (p2Count[b.type] = new Uint32Array(NN * NN));
      eachInReach(b, d, d.effect.radius, function (i) { c[i] += d.serves; });
      if (d.towers) eachInReach(b, d, d.effect.radius, function (i) { p2Hosp[i] = 1; });
      if (b.type === 'school' && b.up) eachInReach(b, d, d.effect.radius, function (i) { p2Uni[i] = 1; });
    });
    list.forEach(function (b) {
      var d = def(b), f = 1;
      if (d.serves) {
        var v = 0, c = p2Count[b.type];
        eachInReach(b, d, d.effect.radius, function (i) { if (p2Res[i]) v += p2Res[i] * d.serves / c[i]; });
        b.visitors = Math.round(v);
        if (v > d.serves) f = d.serves / v;
      }
      var happy = Math.round(d.effect.happy * f) || (d.effect.happy > 0 ? 1 : -1), map = effectMaps[b.type], smokes = b.type === 'factory';
      eachInReach(b, d, d.effect.radius, function (i) {
        if (Math.abs(happy) > Math.abs(map[i])) map[i] = happy;
        if (smokes) smokeMap[i]++;
      });
    });
  };
  happinessOf = function (h, parts, tax) {
    if (tax === undefined) tax = city.tax;
    var i = idx(h.x, h.y), sum = HAPPY_BASE;
    var add = function (text, delta) { sum += delta; if (parts) parts.push({ text: text, delta: delta }); };
    for (var type in effectMaps) {
      var delta = effectMaps[type][i];
      if (!delta) continue;
      if (type === 'factory') delta -= Math.min(HAPPY_FACTORY_MAX + delta, (smokeMap[i] - 1) * HAPPY_EXTRA_FACTORY);
      add(EFFECT_LABELS[type], delta);
    }
    if (coverMap[i]) add('Fire station nearby', HAPPY_FIRE_COVER);
    if (p2Every) add('TV tower', p2Every);
    if (P2.expects[h.level]) add('A big home expects more', P2.expects[h.level]);
    var u = city.stats.unemployment;
    if (u > 0.02) add('Not enough jobs', -Math.round(u * HAPPY_UNEMPLOYMENT));
    if (tax !== TAX_DEFAULT) add(tax > TAX_DEFAULT ? 'High taxes' : 'Low taxes', (TAX_DEFAULT - tax) * HAPPY_TAX);
    if (h.damaged) add('Damaged', -100);
    return clamp(sum, 0, 100);
  };
  houseHappiness = function (h) { updateEffects(); var parts = []; return { value: happinessOf(h, parts), parts: parts }; };
  // an office far from every university fills only half of its desks
  jobsOf = function (b) {
    if (!isWorking(b)) return 0;
    var d = def(b), j = d.jobs || 0;
    return d.wantsUni && !p2Uni[idx(b.x, b.y)] ? Math.round(j / 2) : j;
  };

  // ---------- newcomers: the game's cityDraw, and two rules of plan 2 ----------
  cityDraw = function (tax) {
    if (tax === undefined) tax = city.tax;
    var st = city.stats, parts = [], p2 = city.p2;
    var add = function (text, delta) { if (delta) parts.push({ text: text, delta: delta }); };
    var base = DRAW_BASE + DIFFICULTY[city.difficulty].draw;
    add('The highway', base);
    var free = st.jobs - st.workforce;
    add(free >= 0 ? 'Free jobs' : 'Not enough jobs', clamp(Math.round(free / DRAW_JOBS_PER), -DRAW_JOBS_MAX, DRAW_JOBS_MAX));
    var happy = averageHappiness(tax);
    add(happy >= HAPPY_BASE ? 'Happy residents' : 'Unhappy residents', Math.round((happy - HAPPY_BASE) / DRAW_HAPPY_PER));
    add(MILESTONES[city.milestone].name, DRAW_FAME[city.milestone]);
    var best = {};
    for (var i = 0; i < city.buildings.length; i++) { var b = city.buildings[i]; if (def(b).draw && isWorking(b) && !(best[b.type] && def(best[b.type]).draw >= def(b).draw)) best[b.type] = b; }
    for (var type in best) add(def(best[type]).name, def(best[type]).draw);
    // plan 2: the news of a rescue costs newcomers for a while; the highway never stops (its share always comes)
    if (p2 && p2.shameUntil > city.month) add('The region had to help', -P2.rescue[city.difficulty].shame);
    return { total: Math.max(base, parts.reduce(function (s, p) { return s + p.delta; }, 0)), parts: parts };
  };

  // ---------- fires that grow with the city (plan 1, S5) ----------
  monthDisasters = function () {
    if (city.milestone < DISASTER_MILESTONE) return;
    var dif = DIFFICULTY[city.difficulty], n = 0;
    for (var i = 0; i < city.buildings.length; i++) if (canBurn(city.buildings[i])) n++;
    if (Math.random() < Math.min(0.9, n / P2.fireBuildings[city.difficulty])) startFire();
    if (!city.flood && SPRING_MONTHS.includes(cityDate().month) && Math.random() < 1 / (dif.floodYears * SPRING_MONTHS.length)) startFlood();
  };

  // the people of a burnt home wait for it as those of a flooded one do
  var p2BurnDown = burnDown;
  burnDown = function (b) {
    if (b.type === 'house' && b.residents && city.p2 && city.p2.rules.noReturn !== true) { b.away = b.residents; b.awayAt = city.month; }
    p2BurnDown(b);
  };

  // a case may keep the player from repairing for some months (he notices late): the bot asks these two
  var p2RepairAll = repairAll, p2Damaged = damagedBuildings;
  var p2Blocked = function () { return city.p2 && city.p2.noRepairUntil > city.month; };
  repairAll = function () { return p2Blocked() ? 0 : p2RepairAll(); };
  damagedBuildings = function () { return p2Blocked() ? [] : p2Damaged(); };

  // ---------- the state of the what-if, kept on the city ----------
  p2Init = function () {
    var cfg = (typeof console !== 'undefined' && console.__p2cfg) || {};
    var water = new Uint8Array(NN * NN);
    for (var y = 0; y < NN; y++) for (var x = 0; x < NN; x++) {
      for (var dy = -3; dy <= 3 && !water[idx(x, y)]; dy++) for (var dx = -3; dx <= 3; dx++)
        if (inMap(x + dx, y + dy) && city.terrain[idx(x + dx, y + dy)] === T_WATER) { water[idx(x, y)] = 1; break; }
    }
    city.p2 = { cfg: cfg, pol: cfg.policy || {}, rules: cfg.rules || {}, log: [], cur: { acts: 0, buys: [], short: false }, rescues: 0, shameUntil: -1,
      debtAll: 0, events: [], water: water, titles: [0], flags: {}, built: {}, goal: '' };
    if (typeof console !== 'undefined') console.__p2last = city.p2;
  };

  // what a building brings in a month besides taxes
  p2Income = function (b, facLevels, sights, hotels) {
    var d = def(b);
    if (!isWorking(b)) return 0;
    if (d.trade) return P2.harbourPer[d.trade] * facLevels;
    if (d.guests) return Math.round(P2.hotelPer[d.guests] * Math.min(5, sights * 2 / Math.max(2, hotels)));
    return 0;
  };

  // the game's monthStep (S1) with: the people of a damaged home who wait for the repair, a fourth house level behind a
  // hospital, the money of harbours and hotels, closed buildings, the rescue in place of bankruptcy, a title's project
  monthStep = function () {
    if (!city.p2) p2Init();
    var p2 = city.p2, st = city.stats, i, h;
    run.happyDirty = true;
    refreshStats();
    var houses = city.buildings.filter(function (b) { return b.type === 'house'; });
    // the people of a repaired home come back before anybody new moves in
    for (i = 0; i < houses.length; i++) {
      h = houses[i];
      if (h.away && !h.damaged && !h.ruin && h.connected) {
        if (city.month - h.awayAt <= P2.returnMonths) h.residents = Math.min(HOUSE_CAPACITY[h.level], h.residents + h.away);
        h.away = 0;
      }
    }
    // the newcomers go to the happiest homes with room; who finds none drives on
    var pool = cityDraw().total;
    var open = houses.filter(function (b) { return isOpenHome(b) && b.residents < HOUSE_CAPACITY[b.level]; }).sort(function (a, b) { return b.happy - a.happy || a.id - b.id; });
    for (i = 0; i < open.length && pool > 0; i++) {
      var n = Math.min(pool, HOUSE_CAPACITY[open[i].level] - open[i].residents);
      open[i].residents += n; pool -= n;
    }
    st.turnedAway = pool;
    // who leaves, which grow; level 3 wants a school in reach, level 4 a hospital
    for (i = 0; i < houses.length; i++) {
      var g = houses[i];
      if (!g.ruin) g.was = g.level;
      if (!g.connected || g.damaged || g.ruin) {
        if (g.damaged && g.residents && p2.rules.noReturn !== true) { g.away = g.residents; g.awayAt = city.month; }
        g.residents = 0;
        continue;
      }
      if (g.happy < LEAVE_HAPPINESS) g.residents -= Math.ceil(g.residents * 0.2);
      var cap = HOUSE_CAPACITY[g.level], at = idx(g.x, g.y);
      if (g.level < 4 && g.residents >= cap && g.happy >= GROW_AT[g.level]) g.happyMonths++; else g.happyMonths = 0;
      g.sadMonths = g.happy < SHRINK_HAPPINESS ? g.sadMonths + 1 : 0;
      var gate = g.level < 2 || (g.level === 2 ? !!p2Count.school && p2Count.school[at] > 0 : p2Hosp[at] === 1);
      if (g.level < 4 && g.happyMonths >= GROW_AFTER[g.level] && st.unemployment <= GROW_MAX_UNEMPLOYMENT && gate) {
        g.level++; g.happyMonths = 0;
        GameEvents.emit('houseGrew', { b: g });
      } else if (g.sadMonths >= SHRINK_MONTHS && g.level > 1) {
        g.level--; g.sadMonths = 0; g.residents = Math.min(g.residents, HOUSE_CAPACITY[g.level]);
      }
    }
    run.happyDirty = true;
    refreshStats();

    // money: the taxes, what the harbours and hotels bring, the upkeep of what is open
    var dif = DIFFICULTY[city.difficulty], fac = 0, sights = 2, hotels = 0, up = 0, earned = 0, seenSight = {};
    for (i = 0; i < city.buildings.length; i++) {
      var b = city.buildings[i], d = def(b);
      if (b.ruin) continue;
      if (!b.closed) up += d.upkeep || 0;
      if (!isWorking(b)) continue;
      if (b.type === 'factory') fac += b.up === 3 ? 3 : b.up ? 2 : 1;
      if (d.guests) hotels++;
      if ((d.sight || (b.type === 'hall' && b.up === 3)) && !seenSight[b.type]) { seenSight[b.type] = 1; sights++; }
    }
    for (i = 0; i < city.buildings.length; i++) earned += p2Income(city.buildings[i], fac, sights, hotels);
    st.taxRes = Math.round(st.population * city.tax / 100 * TAX_PER_RESIDENT * dif.taxMul);
    st.taxBiz = Math.round(st.employed * city.tax / 100 * TAX_PER_WORKER * dif.taxMul);
    var roads = 0;
    for (i = 0; i < city.road.length; i++) if (city.road[i]) roads += city.terrain[i] === T_WATER ? BRIDGE_UPKEEP : ROAD_UPKEEP;
    st.upkeepRoads = Math.round(roads * dif.upkeepMul);
    st.upkeepBuildings = Math.round(up * dif.upkeepMul);
    st.income = st.taxRes + st.taxBiz + earned;
    st.expense = st.upkeepRoads + st.upkeepBuildings;
    city.money += st.income - st.expense;
    city.month++;
    GameEvents.emit('month', { income: st.income, expense: st.expense });

    // debt: no end of the game. After the level's months in debt with a month that still loses money the region steps
    // in; a city in debt whose month is positive is paying back and is left alone.
    if (city.money < 0) {
      p2.debtAll++;
      if (st.income - st.expense < 0) {
        city.debtMonths++;
        if (city.debtMonths >= dif.debtMonths) p2Rescue();
        else GameEvents.emit('debt', { left: dif.debtMonths - city.debtMonths });
      }
    } else city.debtMonths = 0;

    // a title: its residents and its project
    while (city.milestone + 1 < MILESTONES.length && st.population >= MILESTONES[city.milestone + 1].pop && p2Has(MILESTONES[city.milestone + 1].needs) && p2HasAll(MILESTONES[city.milestone + 1].all)) {
      city.milestone++;
      p2.titles[city.milestone] = city.month;
      GameEvents.emit('milestone', { index: city.milestone, months: city.month, record: null });
    }
    monthDisasters();
    p2Mayor();
    refreshStats();

    // the month's line for the runner
    var c = p2.cur;
    p2.log.push({ m: city.month, pop: st.population, money: Math.round(city.money), inc: st.income, exp: st.expense, earned: earned, title: city.milestone, flow: st.draw,
      away: st.turnedAway, acts: c.acts, buys: c.buys, short: c.short, goal: p2.goal, happy: Math.round(averageHappiness()), debt: city.money < 0 ? 1 : 0, bld: city.buildings.length });
    p2.cur = { acts: 0, buys: [], short: false };
  };

  // does the city have one of the alternatives of a title's project: [[type, level 0 | 1 | 3], …]
  p2Has = function (needs) {
    if (!needs) return true;
    return needs.some(function (n) {
      return city.buildings.some(function (b) { return b.type === n[0] && !b.ruin && (n[1] === 0 || (n[1] === 1 ? !!b.up : b.up === 3)); });
    });
  };

  p2HasAll = function (all) { return !all || all.every(function (n) { return p2Has([n]); }); };

  // the region steps in: the debt is paid, a small grant, the dearest buildings closed until the month balances
  p2Rescue = function () {
    var p2 = city.p2, st = city.stats, dif = DIFFICULTY[city.difficulty], r = P2.rescue[city.difficulty];
    p2.rescues++;
    p2.events.push({ name: 'rescue', m: city.month, pop: st.population });
    city.money = r.grant;
    city.debtMonths = 0;
    p2.shameUntil = city.month + r.months;
    var net = st.income - st.expense;
    var list = city.buildings.filter(function (b) { return !b.ruin && !b.closed && (def(b).upkeep || 0) > 0 && b.type !== 'embankment'; })
      .sort(function (a, b) { return def(b).upkeep - def(a).upkeep; });
    for (var i = 0; i < list.length && net < 0; i++) { list[i].closed = true; net += def(list[i]).upkeep * dif.upkeepMul; }
    run.happyDirty = true;
  };

  // =====================================================================================================
  // the mayor: buys what the bot does not know, once a month, under the policy of the case
  // =====================================================================================================
  p2Mayor = function () {
    var p2 = city.p2, pol = p2.pol, st = city.stats, dif = DIFFICULTY[city.difficulty], cur = p2.cur;
    if (pol.none) return;
    var hy = city.highwayY, side = hy >= NN / 2 ? -1 : 1;
    var mod = function (a, m) { return ((a % m) + m) % m; };
    var street = function (x, y) { return mod(y - hy, 3) === 0 || mod(x - HIGHWAY_LEN, 10) === 0; };   // the bot's street plan
    var rel = function (y) { return (y - hy) * side; };
    var netNow = st.income - st.expense;
    var reserve = Math.max(300, st.expense * 0.5);
    var goalHold = 0, holdAll = false;             // holdAll: the residents are there, only the project is missing: every dollar is kept for it
    var all = city.buildings, houses = all.filter(function (b) { return b.type === 'house' && !b.ruin; });
    var count = function (t, lvl) { var n = 0; for (var i = 0; i < all.length; i++) if (all[i].type === t && !all[i].ruin && (!lvl || (lvl === 1 ? all[i].up : all[i].up === 3))) n++; return n; };
    var cx = 0, cy = 0;
    houses.forEach(function (h) { cx += h.x; cy += h.y; });
    if (houses.length) { cx /= houses.length; cy /= houses.length; } else { cx = HIGHWAY_LEN + 5; cy = hy; }

    function note(name, price, upkeep) {
      cur.acts++; cur.buys.push([name, Math.round(price)]);
      netNow -= (upkeep || 0) * dif.upkeepMul;
      p2.built[name] = (p2.built[name] || 0) + 1;
    }
    // optional: something the city can do without; money being saved for a title's project is not touched for it
    function can(price, upkeep, optional) {
      upkeep = (upkeep || 0) * dif.upkeepMul;
      if (city.money - reserve - (optional || holdAll ? goalHold : 0) < price) { cur.short = true; return false; }
      if (pol.guard === false || upkeep <= 0) return true;
      if (netNow - upkeep >= 0.05 * st.income) return true;
      cur.short = true;
      return false;
    }
    // the best free lot of w x h next to a connected road. zone: 'res' (among the homes), 'ind' (the factories' side), 'any'
    function lot(w, h, zone, score) {
      var best = null, bs = -1e9;
      for (var y = 0; y + h <= NN; y++) for (var x = 0; x + w <= NN; x++) {
        var ok = true, road = false, tx, ty;
        for (ty = y; ty < y + h && ok; ty++) for (tx = x; tx < x + w; tx++) {
          var i = idx(tx, ty);
          if (city.terrain[i] === T_WATER || run.occ[i] || city.road[i] || p2.water[i] || (w <= 2 && street(tx, ty))) { ok = false; break; }
        }
        if (!ok) continue;
        if (zone === 'res' && !(rel(y) <= 5 && rel(y + h - 1) <= 5)) continue;
        if (zone === 'ind' && !(rel(y) >= 10 && rel(y + h - 1) >= 10)) continue;
        for (tx = x; tx < x + w && !road; tx++) road = (inMap(tx, y - 1) && run.linked[idx(tx, y - 1)] === 1) || (inMap(tx, y + h) && run.linked[idx(tx, y + h)] === 1);
        for (ty = y; ty < y + h && !road; ty++) road = (inMap(x - 1, ty) && run.linked[idx(x - 1, ty)] === 1) || (inMap(x + w, ty) && run.linked[idx(x + w, ty)] === 1);
        if (!road) continue;
        var s = score(x, y);
        if (s > bs) { bs = s; best = { x: x, y: y }; }
      }
      return best;
    }
    var near = function (px, py) { return function (x, y) { return -Math.hypot(x - px, y - py); }; };
    function place(type, zone, score, optional, force) {
      var d = BUILDINGS[type];
      if (!unlocked(type)) return null;
      if (!force && !can(d.price + 60, d.upkeep, optional)) return null;
      if (city.money < d.price + 60) return null;
      var kept = d.w > 2 ? all.find(function (b) { return b.type === (d.h > 3 ? 'site48' : 'site3'); }) : null, l;
      if (kept) { l = { x: kept.x, y: kept.y }; removeBuilding(kept); all = city.buildings; }
      else l = lot(d.w, d.h, zone, score) || (zone !== 'any' ? lot(d.w, d.h, 'any', score) : null);
      if (!l) return null;
      var before = city.money, b = placeBuilding(type, l.x, l.y);
      if (!b) return null;
      updateLinks();
      note(d.name, before - city.money, d.upkeep);
      return b;
    }
    function nextLevel(b) {
      var d = BUILDINGS[b.type], nx = !b.up ? d.upgrade : (b.up !== 3 ? d.upgrade && d.upgrade.up3 : null);
      return nx && nx.unlock <= city.milestone && !b.damaged && !b.fire && !b.ruin && !b.closed ? nx : null;
    }
    function levelUp(b, optional, force) {
      var nx = nextLevel(b);
      if (!nx) return false;
      var more = (nx.upkeep || 0) - (def(b).upkeep || 0);
      if (!force && !can(nx.price, more, optional)) return false;
      if (city.money < nx.price) return false;
      city.money -= nx.price;
      b.up = b.up ? 3 : true;
      run.happyDirty = true;
      note(nx.name, nx.price, more);
      return true;
    }
    var once = function (key) { if (p2.flags[key] !== undefined) return false; p2.flags[key] = city.month; return true; };
    var lockTax = function (t) { Object.defineProperty(city, 'tax', { get: function () { return t; }, set: function () {}, configurable: true, enumerable: true }); run.happyDirty = true; };
    var freeTax = function () { delete city.tax; city.tax = TAX_DEFAULT; run.happyDirty = true; };

    // land for the big buildings is kept free from the Village on: one site of 4 x 8 far from the homes, four of 3 x 3
    if (pol.plans !== false && city.milestone >= 1 && !p2.flags.sites) {
      var keep = function (type, score) {
        var d = BUILDINGS[type], l = lot(d.w, d.h, 'any', score), m0 = city.money;
        if (!l) return false;
        var b = placeBuilding(type, l.x, l.y);
        city.money = m0;                           // the trees on it stand until the real building comes
        return !!b;
      };
      var n3 = count('site3'), n48 = count('site48');
      if (!n48 && city.milestone >= 2) keep('site48', function (x, y) { var dd = Math.hypot(x - cx, y - cy); return dd < 12 ? -100 + dd : -dd; });
      else if (n3 < 4) keep('site3', function (x, y) { var dd = Math.hypot(x - cx, y - cy); return dd < 4 + n3 * 3 ? -100 + dd : -dd; });
      if (count('site48') && count('site3') >= 4) p2.flags.sites = city.month;
      all = city.buildings;
      updateLinks();
    }

    // ----- 1. the mistakes of a case, made at their moment and repaired later -----
    var mis = pol.mistake;
    if (mis === 'early' && city.milestone >= 2 && !p2.flags.early) {
      // a stadium, a university and a clinic as soon as their price is in hand, whatever they cost a month
      if (!count('stadium')) place('stadium', 'any', near(cx, cy), false, true);
      var sc0 = all.find(function (b) { return b.type === 'school' && !b.up && !b.ruin; });
      if (!count('school', 1) && sc0) levelUp(sc0, false, true);
      if (!count('clinic')) place('clinic', 'res', near(cx, cy), false, true);
      if (count('fireStation') < 4) place('fireStation', 'res', near(cx, cy), false, true);
      if (count('stadium') && count('school', 1) && count('clinic') && count('fireStation') >= 4 && once('early')) p2.events.push({ name: 'early', m: city.month, pop: st.population });
    }
    if ((mis === 'broke') && p2.titles[3] !== undefined && city.month === p2.titles[3] + 6) {
      // the money gone on an airport, clinics and every level on offer: the month ends a third of the income short
      p2.events.push({ name: 'broke', m: city.month, pop: st.population });
      var short = function () { return netNow <= -0.33 * st.income; };
      city.money = 1e6;
      place('airport', 'any', near(cx, cy), false, true);
      for (var z = 0; z < 4 && !short(); z++) if (!place('clinic', 'res', near(cx, cy), false, true)) break;
      all = city.buildings;
      for (var z2 = 0; z2 < all.length && !short(); z2++) if (all[z2].type !== 'house') while (!short() && levelUp(all[z2], false, true)) { /* the next level too */ }
      city.money = 0;
    }
    if (mis === 'taxShock') {
      if (city.month === 30) { p2.events.push({ name: 'taxShock', m: city.month, pop: st.population }); lockTax(17); }
      if (city.month === 54) { freeTax(); cur.acts++; }
    }
    if (mis === 'exodus' && city.milestone >= 3) {
      if (once('exodus')) {
        // a 20 % tax and most of the work closed: everybody starts to leave
        p2.events.push({ name: 'exodus', m: city.month, pop: st.population });
        lockTax(20);
        all.filter(function (b) { return (def(b).jobs || 0) > 0 && !b.ruin; }).forEach(function (b, i) { if (i % 5 !== 0) { b.closed = true; b.p2x = true; } });
      } else if (city.month === p2.flags.exodus + 10) {
        freeTax();
        all.forEach(function (b) { if (b.p2x) { b.closed = false; b.p2x = false; } });
        cur.acts += 2;
      }
    }
    if (mis === 'smoke') {
      if (city.month === 10) {
        p2.events.push({ name: 'smoke', m: city.month, pop: st.population });
        for (var q = 0; q < 3; q++) { var fb = place('factory', 'res', near(cx, cy), false, true); if (fb) fb.p2x = true; }
      }
      if (city.month === 34) {
        // moved away: the price of moving is paid, and the bot builds the factory again where it belongs
        all.filter(function (b) { return b.p2x; }).forEach(function (b) {
          removeBuilding(b);
          city.money += Math.round(BUILDINGS.factory.price * (1 - P2.moveShare));
          note('Move a factory', BUILDINGS.factory.price * P2.moveShare, 0);
        });
        all = city.buildings;
        run.happyDirty = true;
      }
    }
    if ((mis === 'burnt' || mis === 'flood') && p2.titles[3] !== undefined && city.month === p2.titles[3] + 12) {
      var top = houses.slice().sort(function (a, b) { return b.residents - a.residents; })[0];
      if (top) {
        var hit = (mis === 'burnt' ? houses : all.filter(function (b) { return !b.ruin && b.type !== 'embankment'; }))
          .slice().sort(function (a, b) { return Math.hypot(a.x - top.x, a.y - top.y) - Math.hypot(b.x - top.x, b.y - top.y); }).slice(0, mis === 'burnt' ? 25 : 45);
        p2.events.push({ name: mis, m: city.month, pop: st.population });
        hit.forEach(function (b) { if (mis === 'burnt') burnDown(b); else { b.damaged = true; b.fire = 0; } });
        if (mis === 'flood') p2.noRepairUntil = city.month + 3;      // noticed three months later
        run.happyDirty = true;
        if (mis === 'flood' || p2.rules.noRebuild) return;
      }
    }

    // ----- 2. debt: close what the city cannot carry; open it again when it can -----
    if (pol.learns !== false) {
      if (city.money < 0 && netNow < 0) {
        var dear = all.filter(function (b) { return !b.ruin && !b.closed && (def(b).upkeep || 0) > 0 && b.type !== 'embankment'; })
          .sort(function (a, b) { return def(b).upkeep - def(a).upkeep; });
        for (var k = 0; k < dear.length && netNow < 0; k++) { dear[k].closed = true; note('Close: ' + def(dear[k]).name, 0, -def(dear[k]).upkeep); run.happyDirty = true; }
      }
      all.forEach(function (b) {
        if (!b.closed || b.p2x) return;
        var u = def(b).upkeep, fee = u * P2.reopenMonths;
        if (city.money - reserve >= fee && netNow - u * dif.upkeepMul >= 0.1 * st.income) { b.closed = false; city.money -= fee; note('Open again: ' + def(b).name, fee, u); run.happyDirty = true; }
      });
    }

    // ----- 3. ruins come back as they were, one level lower, for half the price -----
    if (p2.rules.noRebuild !== true) all.forEach(function (b) {
      if (!b.ruin) return;
      var lower = b.type === 'house' ? Math.max(1, (b.was || 1) - 1) : 0;
      var price = Math.round((b.type === 'house' ? BUILDINGS.house.price : def(b).price) * P2.rebuildShare);
      if (city.money - reserve < price) { cur.short = true; return; }
      city.money -= price;
      b.ruin = false; b.damaged = false; b.fire = 0;
      if (b.type === 'house') { b.level = lower; b.was = lower; b.residents = 0; } else if (b.up) b.up = b.up === 3;
      run.happyDirty = true; run.linksDirty = true;
      note('Rebuild', price, 0);
    });
    if (damagedBuildings().length && city.money > reserve) { if (repairAll()) cur.acts++; }
    if (city.money < 0) { p2.goal = ''; return; }

    // ----- 4. the next title's project -----
    var next = MILESTONES[city.milestone + 1];
    var far = function (x, y) { return Math.hypot(x - cx, y - cy); };
    p2.goal = '';
    if (next && next.needs && !p2Has(next.needs)) {
      var want = pol.project === 'science' ? ['school', 'airport'] : pol.project === 'sport' ? ['stadium'] : [];
      var alts = next.needs.slice().sort(function (a, b) {
        var r = function (n) { return (pol.landmarks || ['amuse'])[0] === n[0] || want.indexOf(n[0]) >= 0 ? 0 : 1; };
        return r(a) - r(b);
      });
      var price = function (alt) {
        var base = all.find(function (b) { return b.type === alt[0] && !b.ruin && !b.up; });
        return alt[1] ? (base ? BUILDINGS[alt[0]].upgrade.price : BUILDINGS[alt[0]].price + BUILDINGS[alt[0]].upgrade.price) : BUILDINGS[alt[0]].price;
      };
      var progress = clamp((st.population / next.pop - 0.4) / 0.5, 0, 1);
      p2.goal = alts[0][1] ? BUILDINGS[alts[0][0]].upgrade.name : BUILDINGS[alts[0][0]].name;
      if (pol.save !== false) goalHold = price(alts[0]) * progress;
      if (st.population >= next.pop * (pol.projectAt || 0.5)) {
        var must = st.population >= next.pop;
        // the first choice; when the map has no room for it (an airport is 4 x 8), the other one
        for (var a = 0; a < alts.length && !p2Has(next.needs); a++) {
          var alt = alts[a], base = all.find(function (b) { return b.type === alt[0] && !b.ruin && !b.up; });
          if (city.money < price(alt) && a === 0) break;
          if (alt[1] && base) levelUp(base, false, must);
          else place(alt[0], alt[0] === 'school' ? 'res' : 'any', alt[0] === 'airport' ? far : near(cx, cy), false, must);
        }
        if (p2Has(next.needs)) { goalHold = 0; p2.goal = ''; } else if (must) { goalHold = price(alts[0]); holdAll = true; }
      }
    }
    // the last title asks for several things: each is bought as the money allows, and at any price once the residents are there
    if (next && next.all && !p2HasAll(next.all) && st.population >= next.pop * (pol.projectAt || 0.5)) {
      var due = st.population >= next.pop;
      next.all.forEach(function (n) {
        if (p2Has([n])) return;
        var have = all.find(function (b) { return b.type === n[0] && !b.ruin; }), ok;
        if (have) ok = levelUp(have, false, due);
        else ok = place(n[0], n[0] === 'tvTower' || n[0] === 'hall' ? 'res' : 'any', near(cx, cy), false, due);
        if (ok || p2.goal) return;
        // the first thing still missing is what the city saves for
        var nx = have ? nextLevel(have) : BUILDINGS[n[0]];
        p2.goal = nx ? nx.name : BUILDINGS[n[0]].name;
        if (pol.save !== false || due) goalHold = (nx ? nx.price : 0) * (due ? 1 : clamp((st.population / next.pop - 0.4) / 0.5, 0, 1));
        holdAll = due;
      });
    }
    if (pol.only === 'projects') return;

    // ----- 5. crowded services: a level more (tall) or one more of them (wide), where a house still wants more -----
    // a house wants more while it could grow and is not happy enough for it, or is not happy at all
    var wants = function (h) { return h.residents > 0 && (h.happy < (pol.happyAim || 70) || (h.level < 4 && h.happy < GROW_AT[h.level] + 2 && (h.level < 3 || p2Hosp[idx(h.x, h.y)]))); };
    if (pol.crowd !== 'none') {
      var needy = houses.filter(wants);
      var crowded = all.filter(function (b) {
        var d = def(b);
        if (!d.serves || !isWorking(b) || b.visitors <= d.serves * 1.05) return false;
        return needy.some(function (h) { return distToRect(h.x + 0.5, h.y + 0.5, b.x, b.y, d.w, d.h) <= d.effect.radius; });
      }).sort(function (a, b) { return b.visitors / def(b).serves - a.visitors / def(a).serves; });
      var places = {};
      all.forEach(function (b) { var d = def(b); if (d.serves && !b.ruin) places[b.type] = (places[b.type] || 0) + d.serves; });
      for (var c = 0, fixes = 0; c < crowded.length && fixes < (pol.fixes || 2); c++) {
        var s = crowded[c], small = s.type === 'park' || s.type === 'shop';
        if (places[s.type] > st.population * 1.4) continue;      // places enough in the city: one more here would not be used
        if (pol.crowd !== 'wide' && nextLevel(s)) { if (levelUp(s, false)) fixes++; continue; }
        if (def(s).w <= 2 && (small || s.visitors > def(s).serves * 1.5)) { if (place(s.type, 'res', near(s.x, s.y), false)) fixes++; }
      }
    }

    // ----- 6. the town hall and its levels -----
    if (pol.hall !== false) {
      var hall = all.find(function (b) { return b.type === 'hall' && !b.ruin; });
      if (!hall) place('hall', 'res', near(cx, cy), true);
      else levelUp(hall, true);
    }

    // ----- 7. a clinic, then a hospital: homes in its reach may grow into towers -----
    if (pol.clinic !== false && unlocked('clinic')) {
      var noHosp = houses.filter(function (h) { return h.level >= 3 && !p2Hosp[idx(h.x, h.y)]; });
      var cl = all.filter(function (b) { return b.type === 'clinic' && !b.ruin; });
      var plain = cl.find(function (b) { return !b.up; });
      if (!cl.length) { if (st.population >= 500) place('clinic', 'res', near(cx, cy), true); }
      else if (plain && nextLevel(plain)) levelUp(plain, true);
      else if (noHosp.length >= 12 && !plain && cl.length < Math.ceil(st.population / 1500) + 1) {
        var hx = 0, hy2 = 0;
        noHosp.forEach(function (h) { hx += h.x; hy2 += h.y; });
        place('clinic', 'res', near(hx / noHosp.length, hy2 / noHosp.length), true);
      }
    }

    // ----- 8. what brings people: the attractions a title did not ask for, the landmarks -----
    if (pol.attract !== false) {
      if (unlocked('stadium') && !count('stadium')) place('stadium', 'any', near(cx, cy), true);
      var sch = all.find(function (b) { return b.type === 'school' && !b.up && !b.ruin; });
      if (!count('school', 1) && sch) levelUp(sch, true);
      var std = all.find(function (b) { return b.type === 'stadium' && !b.ruin; });
      if (std) levelUp(std, true);
      var air = all.find(function (b) { return b.type === 'airport' && !b.ruin; });
      if (!air) { if (unlocked('airport')) place('airport', 'any', far, true); } else levelUp(air, true);
    }
    (pol.landmarks || ['amuse', 'zoo', 'tvTower']).some(function (t) {
      if (count(t) || !unlocked(t)) return false;
      return !!place(t, t === 'tvTower' ? 'res' : 'any', near(cx, cy), true);
    });

    // ----- 9. what earns: a harbour for a city of factories, hotels for a city with sights -----
    if (pol.harbour !== false && unlocked('harbour')) {
      var hb = all.find(function (b) { return b.type === 'harbour' && !b.ruin; });
      if (!hb) { if (count('factory') >= 5) place('harbour', 'any', near(cx, cy), true); }
      else levelUp(hb, true);
    }
    if (pol.hotel !== false && unlocked('hotel')) {
      var sightN = 2 + ['stadium', 'amuse', 'zoo', 'tvTower'].filter(function (t) { return count(t) > 0; }).length + (count('hall', 3) ? 1 : 0);
      var hotels = all.filter(function (b) { return b.type === 'hotel' && !b.ruin; });
      var plainH = hotels.find(function (b) { return nextLevel(b); });
      if (hotels.length < Math.floor(sightN / 2)) place('hotel', 'res', near(cx, cy), true);
      else if (plainH) levelUp(plainH, true);
    }

    // ----- 10. work: offices near a university, or more levels for the factories, ahead of the bot's new factories -----
    var capAll = houses.reduce(function (s, h) { return s + HOUSE_CAPACITY[h.level]; }, 0);
    // 'late': only when the bot has no room left for a new factory (it keeps 25 % above the workers); else ahead of it.
    // From Big City on the land is worth more than the money: levels and offices first for everybody.
    var needJobs = Math.ceil(capAll * WORKER_SHARE * (pol.jobsLate && city.milestone < 4 ? 1.12 : 1.25 * 1.06));
    var potential = function () { return city.buildings.reduce(function (s, b) { return s + (b.ruin ? 0 : def(b).jobs || 0); }, 0); };
    if (pol.jobs && city.milestone >= 2) {
      for (var j = 0; j < 4 && potential() < needJobs; j++) {
        var done = false;
        if (pol.jobs === 'office' || pol.jobs === 'mix') {
          var uni = all.find(function (b) { return b.type === 'school' && b.up && !b.ruin; });
          var off = all.find(function (b) { return b.type === 'office' && nextLevel(b); });
          if (off && city.money > 3 * nextLevel(off).price) done = levelUp(off, false);
          if (!done && unlocked('office') && uni) done = !!place('office', 'res', near(uni.x, uni.y), false);
          if (!done && off) done = levelUp(off, false);
        }
        if (!done && (pol.jobs === 'factory' || pol.jobs === 'mix')) {
          var fu = all.find(function (b) { return b.type === 'factory' && !b.up && nextLevel(b); }) || all.find(function (b) { return b.type === 'factory' && nextLevel(b); });
          if (fu) done = levelUp(fu, false);
        }
        if (!done) break;
      }
    }

    // ----- 11. the levels nobody is waiting for: wider reach, more happiness -----
    if (pol.levels !== false) {
      var skip = { hall: 1, harbour: 1, hotel: 1, stadium: 1, airport: 1, factory: 1, office: 1, clinic: 1 };
      for (var m = 0, spare = 0; m < all.length && spare < 2; m++) {
        var bb = all[m], nx = nextLevel(bb);
        if (!nx || skip[bb.type] || city.money - goalHold < nx.price * 2.5) continue;
        if (levelUp(bb, true)) spare++;
      }
    }
  };
} else {
  // =====================================================================================================
  // the runner (Node)
  // =====================================================================================================
  const path = require('path');
  const os = require('os');
  const { fork } = require('child_process');
  const args = process.argv.slice(2);
  const flag = (n) => args.includes(n);
  const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
  // plan 1, S5: a fire jumps only to a building that touches. Plan 2: a tax point costs 5 points of happiness, not 3 (with
  // more to buy, money is worth more, and at 3 the city of a 14 % tax was the fastest and the richest). --set adds to these.
  const SETS = 'FIRE_SPREAD_GAP=0,FIRE_SPREAD_CHANCE=0.25,HAPPY_TAX=5' + (opt('--set') ? ',' + opt('--set') : '');
  const ACT = +opt('--act', 3);                   // s a build (tools/bot.js counts 3)

  // a case: the bot's profile that lays the city out, and the mayor's policy for what the bot does not know
  const CASES = {
    builder:   { bot: 'careful', note: 'buys everything as it opens and answers a crowd with a level: the halls, the levels of the services, clinics, a harbour, hotels, all three landmarks, every attraction; work from new factories while there is room, then from levels and offices', policy: { jobs: 'mix', jobsLate: true } },
    thrifty:   { bot: 'bridges', note: 'wide: only what a title asks for, one more park, shop or school where they are crowded, no level, no tower; streets over the river when the near bank is full', policy: { hall: false, crowd: 'wide', clinic: false, harbour: false, hotel: false, landmarks: ['zoo'], attract: false, levels: false } },
    plan1:     { bot: 'careful', note: 'ignores plan 2 and the crowds: the projects of the titles only', policy: { only: 'projects', crowd: 'none', landmarks: ['zoo'] } },
    wide:      { bot: 'careful', note: 'builder that answers a crowd with one more park or shop, and buys no level it does not need', policy: { jobs: 'mix', jobsLate: true, crowd: 'wide', levels: false } },
    industry:  { bot: 'careful', note: 'a city of factories: their levels, a harbour and a port; no office, no hotel; the amusement park, the stadium and the arena', policy: { jobs: 'factory', hotel: false, landmarks: ['amuse'], project: 'sport' } },
    offices:   { bot: 'careful', note: 'a city of offices round its universities; no harbour, no hotel; the TV tower, the university and the airport', policy: { jobs: 'office', harbour: false, hotel: false, landmarks: ['tvTower'], project: 'science' } },
    tourism:   { bot: 'careful', note: 'a city of sights: all three landmarks early, hotels, the stadium and the arena; no harbour; work from levels and offices', policy: { jobs: 'mix', harbour: false, landmarks: ['zoo', 'amuse', 'tvTower'], project: 'sport' } },
    noSave:    { bot: 'careful', note: 'builder that never saves for a project: it looks at the title only when the residents are there', policy: { jobs: 'mix', jobsLate: true, save: false, projectAt: 1 } },
    slow:      { bot: 'slow', note: 'builder on the bot that builds one home a month', policy: { jobs: 'mix', jobsLate: true } },
    greedy:    { bot: 'greedy', note: 'builder on the bot that builds homes as fast as the money comes', policy: { jobs: 'mix', jobsLate: true } },
    lowTax:    { bot: 'lowTax', note: 'builder at a 5 % tax', policy: { jobs: 'mix', jobsLate: true } },
    highTax:   { bot: 'highTax', note: 'builder at a 14 % tax', policy: { jobs: 'mix', jobsLate: true } },
    across:    { bot: 'bridges', note: 'builder whose streets cross the river when the near bank is full', policy: { jobs: 'mix', jobsLate: true } },
    // builder without one thing of plan 2: what does ignoring it lose?
    noHall:    { bot: 'careful', note: 'builder without a town hall (the Capital asks for one: it is bought only then)', policy: { jobs: 'mix', jobsLate: true, hall: false } },
    noTowers:  { bot: 'careful', note: 'builder without a clinic or a hospital: no home grows into a tower', policy: { jobs: 'mix', jobsLate: true, clinic: false } },
    noEarn:    { bot: 'careful', note: 'builder without a harbour and without hotels: taxes are the only income', policy: { jobs: 'mix', jobsLate: true, harbour: false, hotel: false } },
    oneSight:  { bot: 'careful', note: 'builder with one landmark only (the Capital asks for all three: the others are bought only then)', policy: { jobs: 'mix', jobsLate: true, landmarks: ['amuse'] } },
    noOffice:  { bot: 'careful', note: 'builder whose work comes from factories and their levels only', policy: { jobs: 'factory', jobsLate: true } },
    stageT1:   { bot: 'bridges', note: 'the game as it is after session T1 (titles, hall, landmarks; no clinic, tower, office, harbour or hotel yet): wide over the river', policy: { clinic: false, harbour: false, hotel: false, jobs: 'factory', jobsLate: true } },
    // a mistake first, then the way back
    early:     { bot: 'careful', note: 'MISTAKE dear things too early: a stadium, a university and a clinic at Town, whatever they cost a month; closes them when the debt comes', policy: { jobs: 'mix', jobsLate: true, mistake: 'early' } },
    spender:   { bot: 'reckless', note: 'MISTAKE never learns: every dollar spent at once, no look at the upkeep, nothing closed: the region has to step in', policy: { jobs: 'mix', jobsLate: true, guard: false, learns: false, save: false } },
    taxShock:  { bot: 'careful', note: 'MISTAKE a 17 % tax from month 30 to 54, then back to 9 %', policy: { jobs: 'mix', jobsLate: true, mistake: 'taxShock' } },
    broke:     { bot: 'careful', note: 'MISTAKE upkeep above income: half a year after City the money is gone on an airport, clinics and levels the city cannot keep (the month ends a third of the income short); it closes them when the debt comes', policy: { jobs: 'mix', jobsLate: true, mistake: 'broke' } },
    brokeWait: { bot: 'careful', note: '… the same, and the player does nothing about it: the region steps in', policy: { jobs: 'mix', jobsLate: true, mistake: 'broke', learns: false } },
    exodus:    { bot: 'careful', note: 'MISTAKE everybody leaves: at City a 20 % tax and four fifths of the work closed for ten months, then put right', policy: { jobs: 'mix', jobsLate: true, mistake: 'exodus' } },
    smoke:     { bot: 'careful', note: 'MISTAKE three factories among the first homes in month 10, moved away in month 34', policy: { jobs: 'mix', jobsLate: true, mistake: 'smoke' } },
    burnt:     { bot: 'careful', note: 'MISTAKE a quarter of 25 homes burns down a year after City; rebuilt one level lower for half the price, and the people come home', policy: { jobs: 'mix', jobsLate: true, mistake: 'burnt' } },
    burntOld:  { bot: 'careful', note: '… the same fire under today\'s rule: ruins cleared and built again as cottages', policy: { jobs: 'mix', jobsLate: true, mistake: 'burnt' }, rules: { noRebuild: true, noReturn: true } },
    flood:     { bot: 'careful', note: 'MISTAKE 45 buildings flooded a year after City; repaired, and the people come home', policy: { jobs: 'mix', jobsLate: true, mistake: 'flood' } },
    floodOld:  { bot: 'careful', note: '… the same flood under today\'s rule: the people are gone and come back with the newcomers', policy: { jobs: 'mix', jobsLate: true, mistake: 'flood' }, rules: { noReturn: true } }
  };
  const MAIN = ['builder', 'across', 'thrifty', 'plan1', 'industry', 'offices', 'tourism', 'highTax'];
  const TUNE = opt('--tune', '');

  if (flag('--worker')) {
    process.argv = [process.argv[0], path.join(__dirname, '..', 'bot.js'), '--eval', '@' + __filename, '--set', SETS];
    if (TUNE) console.__p2tune = new Function('P2', 'B', 'M', 'D', TUNE);
    const bot = require('../bot.js');
    bot.PROFILES.bridges = { note: 'careful, and its streets may cross the water', bridges: true };
    process.on('message', (msg) => {
      const j = msg.job, c = CASES[j.name];
      console.__p2cfg = { policy: c.policy, rules: c.rules || {} };
      const r = bot.playCity(c.bot, j.difficulty, j.seed, j.maxMonths, false);
      const p2 = console.__p2last;
      const log = p2.log.map((l, i) => Object.assign({}, l, { bot: r.months[i] ? r.months[i].acts : 0 }));
      process.send({ i: msg.i, result: { name: j.name, difficulty: j.difficulty, seed: j.seed, titles: p2.titles, log, rescues: p2.rescues, debtAll: p2.debtAll, events: p2.events,
        builtNew: p2.built, built: r.built, land: r.land, burnt: r.burnt, flooded: r.flooded, stalled: r.stalled, popEnd: r.popEnd } });
    });
  } else {
    const median = (list) => { const v = list.filter((x) => x !== null && x !== undefined && !Number.isNaN(x)).sort((a, b) => a - b); return v.length ? v[Math.floor((v.length - 1) / 2)] : null; };
    const km = (v) => v === null || v === undefined ? '-' : Math.abs(v) >= 10000 ? Math.round(v / 1000) + 'k' : Math.abs(v) >= 1000 ? (v / 1000).toFixed(1) + 'k' : String(Math.round(v));
    const cell = (v, w) => String(v === null || v === undefined ? '-' : v).padStart(w);
    const LAST = 5;

    function playAll(jobs, workers) {
      return new Promise((resolve, reject) => {
        const out = new Array(jobs.length);
        let next = 0, done = 0;
        for (let w = 0; w < Math.min(workers, jobs.length); w++) {
          const child = fork(__filename, ['--worker'].concat(TUNE ? ['--tune', TUNE] : [], opt('--set') ? ['--set', opt('--set')] : []));
          const give = () => { if (next < jobs.length) { const i = next++; child.send({ i, job: jobs[i] }); } else child.kill(); };
          child.on('message', (m) => { out[m.i] = m.result; if (++done === jobs.length) resolve(out); give(); });
          child.on('exit', (code) => { if (code) reject(new Error('a worker stopped with code ' + code)); });
          child.on('error', reject);
          give();
        }
      });
    }

    // one city's figures up to Metropolis (or to its end)
    function figures(r) {
      const metro = r.titles[LAST] === undefined ? null : r.titles[LAST];
      const upto = r.log.slice(0, metro === null ? r.log.length : metro);
      let play = 0, fast = 0, acts = 0, buys = 0, wait = 0, runIdle = 0, idle = 0, lastShort = 0;
      const secs = [];
      let all = 0;
      const minAt = r.log.map((l) => (all += Math.max(10, (l.acts + l.bot) * ACT)) / 60);
      const cap = r.titles[LAST + 1] === undefined ? null : r.titles[LAST + 1];
      for (const l of upto) {
        const a = l.acts + l.bot;
        play += Math.max(10, a * ACT); fast += 2.5 + a * ACT; acts += a; buys += l.buys.length;
        secs.push(play);
        if (a) runIdle = 0; else { runIdle++; idle++; wait = Math.max(wait, runIdle); }
        if (l.short) lastShort = l.m;
      }
      const at = (t) => (r.titles[t] === undefined ? null : r.log[r.titles[t] - 1]);
      const m = at(LAST);
      // months of the monthly balance in hand at each title: does the money pile up?
      const pile = [1, 2, 3, 4, 5].map((t) => { const l = at(t); return l && l.inc - l.exp > 0 ? l.money / (l.inc - l.exp) : null; });
      const kinds = new Set();
      for (const l of upto) for (const b of l.buys) kinds.add(b[0].replace(/^(Close|Open again): .*/, '$1'));
      // a mistake: the worst fall of the residents after it, and the months until they are back where they were
      let rec = null, fall = null;
      const ev = r.events.find((e) => e.name !== 'rescue') || r.events[0];
      if (ev) {
        const after = r.log.slice(ev.m);
        const low = Math.min(...after.slice(0, 60).map((l) => l.pop).concat([ev.pop]));
        fall = ev.pop ? Math.round((1 - low / ev.pop) * 100) : 0;
        const back = after.findIndex((l, i) => l.pop >= ev.pop * 0.98 && after.slice(0, i).some((x) => x.pop < ev.pop * 0.98));
        rec = fall <= 2 ? 0 : back < 0 ? null : back;
      }
      const end = r.log[r.log.length - 1];
      return { metro, titles: r.titles, play: metro === null ? null : play / 60, fast: metro === null ? null : fast / 60, acts, buys, kinds: kinds.size, wait, idle: upto.length ? idle / upto.length : 0, lastShort,
        moneyM: m ? m.money : null, netM: m ? m.inc - m.exp : null, upShare: m ? m.exp / m.inc : null, earnedShare: m ? m.earned / m.inc : null, pile, rescues: r.rescues, debt: r.debtAll, rec, fall,
        pop: end.pop, bld: end.bld, land: r.land, secs, minAt, cap, capMin: cap === null ? null : minAt[cap - 1], firstMin: r.titles[1] === undefined ? null : minAt[r.titles[1] - 1] };
    }

    function table(results, names, difficulties) {
      console.log('case       level   Vil Town City  Big Metro  n/N  min ▶/⏸   Cap  n min  acts  buys kinds  wait idle%  $last    $@M   $/mo  upk% earn%  pile (months)  resc debt  fall% back   pop  bld land%');
      const base = {};
      for (const n of names) {
        for (const d of difficulties) {
          const rs = results.filter((r) => r.name === n && r.difficulty === d);
          if (!rs.length) continue;
          const fs = rs.map(figures), reached = fs.filter((f) => f.metro !== null);
          const t = (i) => median(fs.map((f) => (f.titles[i] === undefined ? null : f.titles[i])));
          const md = (k) => median(reached.map((f) => f[k]));
          const metro = reached.length * 2 > fs.length ? md('metro') : null;
          if (n === 'builder') base[d] = metro;
          const late = base[d] && metro && n !== 'builder' ? '  ' + (metro >= base[d] ? '+' : '') + Math.round((metro / base[d] - 1) * 100) + '%' : '';
          const pile = [0, 1, 2, 3, 4].map((i) => { const v = median(fs.map((f) => f.pile[i])); return v === null ? '-' : v.toFixed(0); }).join('/');
          console.log(n.padEnd(10) + ' ' + d.padEnd(6) + cell(t(1), 5) + cell(t(2), 5) + cell(t(3), 5) + cell(t(4), 5) + cell(metro, 6) + cell(reached.length + '/' + fs.length, 5) +
            cell(metro === null ? '-' : Math.round(md('play')) + '/' + Math.round(md('fast')), 9) +
            cell(median(fs.map((f) => f.cap)), 6) + cell(fs.filter((f) => f.cap !== null).length, 3) + cell(median(fs.map((f) => f.capMin)) === null ? '-' : Math.round(median(fs.map((f) => f.capMin))), 4) + cell(median(fs.map((f) => f.acts)), 6) + cell(median(fs.map((f) => f.buys)), 6) + cell(median(fs.map((f) => f.kinds)), 6) +
            cell(median(fs.map((f) => f.wait)), 6) + cell(Math.round(median(fs.map((f) => f.idle)) * 100), 6) + cell(median(fs.map((f) => f.lastShort)), 7) + cell(km(md('moneyM')), 7) + cell(km(md('netM')), 7) +
            cell(metro === null ? '-' : Math.round(md('upShare') * 100), 6) + cell(metro === null ? '-' : Math.round(md('earnedShare') * 100), 6) + cell(pile, 15) +
            cell(Math.max(...fs.map((f) => f.rescues)), 6) + cell(median(fs.map((f) => f.debt)), 5) + cell(median(fs.map((f) => f.fall)), 7) + cell(median(fs.map((f) => f.rec)), 5) +
            cell(median(fs.map((f) => f.pop)), 6) + cell(median(fs.map((f) => f.bld)), 5) + cell(Math.round(median(fs.map((f) => f.land)) * 100), 6) + late);
        }
      }
      console.log('\nCap, n, min: the month of the last title, Capital, the cities that reached it, and its real minutes at ▶. The other figures are counted up to Metropolis.');
      console.log('min ▶/⏸: real minutes to Metropolis at ▶ (a month is 10 s, or its builds at ' + ACT + ' s each when they take longer) / building under ⏸ and the months at ▶▶▶.');
      console.log('acts: the builds of the bot and the mayor; buys: the mayor\'s (the projects and what plan 2 adds); kinds: different things bought; wait: the longest run of months with nothing built or bought;');
      console.log('$last: the last month something wanted was too dear; upk%: upkeep / income at Metropolis; earn%: harbours and hotels / income;');
      console.log('pile: the money in hand in months of the balance at Village/Town/City/Big City/Metropolis; resc: the most rescues in one city; debt: months in debt; fall%: the worst loss of residents after the');
      console.log('mistake; back: months until they were back; the last figure: Metropolis against builder.');
    }

    // what one city buys in every ten real minutes of play at ▶
    function timeline(r) {
      const f = figures(r), win = 600, names = ['Hamlet', 'Village', 'Town', 'City', 'Big City', 'Metropolis', 'Capital'];
      console.log(`\n${r.name}, ${r.difficulty}, seed ${r.seed}: Metropolis in month ${f.metro}, ${f.play ? f.play.toFixed(0) : '-'} real minutes; Capital in month ${f.cap}, ${f.capMin ? f.capMin.toFixed(0) : '-'} minutes. Titles in months ${r.titles.slice(1).join(', ')}.`);
      console.log('minutes   months  title                    residents    balance a month  in hand builds buys idle  the dearest buy = months of the balance    saving for');
      const n = f.cap || f.metro || r.log.length, secs = f.minAt.map((v) => v * 60);
      for (let w = 0; w * win < secs[n - 1]; w++) {
        const idxs = [];
        for (let i = 0; i < n; i++) if (secs[i] > w * win && secs[i] <= (w + 1) * win) idxs.push(i);
        if (!idxs.length) continue;
        const a = r.log[idxs[0]], b = r.log[idxs[idxs.length - 1]];
        const got = {}, goals = new Set();
        let dear = null, acts = 0, buys = 0, idle = 0;
        for (const i of idxs) {
          const l = r.log[i];
          acts += l.acts + l.bot; buys += l.buys.length; if (!(l.acts + l.bot)) idle++;
          if (l.goal) goals.add(l.goal);
          for (const [name, price] of l.buys) {
            const key = name.replace(/^(Close|Open again): .*/, '$1');
            got[key] = got[key] || { n: 0, sum: 0 }; got[key].n++; got[key].sum += price;
            if (!dear || price > dear.price) dear = { name, price, months: price / Math.max(1, l.inc - l.exp) };
          }
        }
        console.log(cell(w * 10 + '-' + (w + 1) * 10, 7) + cell(a.m + '-' + b.m, 9) + '  ' + (names[a.title] + (b.title !== a.title ? ' > ' + names[b.title] : '')).padEnd(22) + cell(a.pop + ' > ' + b.pop, 13) +
          cell('$' + km(a.inc - a.exp) + ' > $' + km(b.inc - b.exp), 18) + cell('$' + km(b.money), 8) + cell(acts, 7) + cell(buys, 5) + cell(idle, 5) + '  ' +
          (dear ? `${dear.name} $${km(dear.price)} = ${dear.months.toFixed(1)}` : '-').padEnd(42) + [...goals].join(', '));
        console.log('          ' + Object.keys(got).sort((x, y) => got[y].sum - got[x].sum).map((k) => `${k}${got[k].n > 1 ? ' x' + got[k].n : ''} $${km(got[k].sum)}`).join(', '));
      }
    }

    (async () => {
      if (flag('--list')) { for (const n in CASES) console.log(n.padEnd(10) + '[' + CASES[n].bot + '] ' + CASES[n].note); return; }
      const quick = flag('--quick');
      const names = (opt('--case') || opt('--timeline') || (quick ? MAIN.join(',') : Object.keys(CASES).join(','))).split(',');
      for (const n of names) if (!CASES[n]) { console.error('no case "' + n + '" (see --list)'); process.exit(2); }
      const seeds = opt('--seed') ? [+opt('--seed')] : Array.from({ length: +opt('--seeds', quick ? 2 : 3) }, (_, i) => i + 1);
      const difficulties = (opt('--difficulty', 'medium')).split(',');
      const maxMonths = +opt('--months', 600);
      const jobs = [];
      for (const n of names) for (const d of difficulties) for (const s of seeds) jobs.push({ name: n, difficulty: d, seed: s, maxMonths });
      const t0 = Date.now();
      const results = await playAll(jobs, +opt('--jobs', Math.max(1, Math.min(6, os.availableParallelism() - 1))));
      console.log(`City Builder, plan 2 as a what-if: ${names.length} cases x ${difficulties.length} levels x ${seeds.length} seeds, up to ${maxMonths} months${TUNE ? '; tuned: ' + TUNE : ''}${opt('--set') ? '; set: ' + opt('--set') : ''}`);
      table(results, names, difficulties);
      if (opt('--timeline')) for (const n of names) {
        const rs = results.filter((r) => r.name === n && r.difficulty === difficulties[0]).sort((a, b) => (a.titles[LAST] || 1e9) - (b.titles[LAST] || 1e9));
        timeline(rs[Math.floor((rs.length - 1) / 2)]);
      }
      if (opt('--json')) require('fs').writeFileSync(opt('--json'), JSON.stringify(results));
      console.log(`\n${jobs.length} cities in ${((Date.now() - t0) / 1000).toFixed(0)} s.`);
    })().catch((e) => { console.error(e); process.exit(1); });
  }
}
