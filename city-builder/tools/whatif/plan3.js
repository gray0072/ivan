// City Builder — plan 3 § 4 (spec/plan-3-last-stretch.md) tried in the bot before it is built: the World Fair, the Old
// Town, the Central Station with its two kinds of trains, festivals of three kinds, the pairs of projects, the residents'
// money box and the list of upgrades. Not game code: nothing of the game's files is changed, the rules live only in this run.
//
// One file, two uses:
//
//   node city-builder/tools/whatif/plan3.js                 every case below x medium x 5 seeds (about 40 minutes)
//   node city-builder/tools/whatif/plan3.js --quick         2 seeds, the main cases only (about a minute)
//   node city-builder/tools/whatif/plan3.js --case now,all,noFair --difficulty easy,medium,hard --seeds 5 --months 600
//   node city-builder/tools/whatif/plan3.js --case all --map river,lakes,forest,plain
//   node city-builder/tools/whatif/plan3.js --late now,all          what is bought in the last twenty minutes of one city, month by month
//   node city-builder/tools/whatif/plan3.js --tune "P3.station.per = 40; P3.capital = 14000"     other numbers for a run
//   node city-builder/tools/whatif/plan3.js --list          the cases and what each one does
//   --jobs N    cities at once, each in its own process (default 4)
//
// How it works. Run by Node it is the runner: it loads tools/bot.js with this very file as its --eval and plays the cases in
// worker processes. Run inside the game's context (by --eval) it is the rules: it wraps a few of the game's functions
// (cityDraw, moneyAt, happinessOf, placeLetsGrow, the projects of a title …) and adds a "mayor", who buys once a
// month what the bot does not know. The bot builds the rest of the city. A case with `off` plays today's game through the
// same runner, so before and after are measured alike.

/* eslint-disable no-undef, no-var */
if (typeof BUILDINGS !== 'undefined') {
  // =====================================================================================================
  // the rules, run in the game's context
  // =====================================================================================================
  var NN = MAP_SIZE * MAP_SIZE, BIG = 4, METRO = 5;
  // ---------- the numbers (start values of the plan; --tune changes them) ----------
  var P3 = {
    fair: { price: 30000, upkeep: 500, halls: [30000, 50000, 70000, 100000, 140000, 190000], hallUpkeep: 400, need: 3, least: 5, most: 20 },     // need: halls the Capital asks for; least / most: newcomers of a hall
    halls: { machines: 6, ideas: 120, guests: 15, towers: 4, shores: 120, gardens: 0.5 },     // one newcomer a month for so many
    oldTown: { price: 15000, upkeep: 200, reach: 4, per: 3, most: 12, opens: BIG },          // one newcomer a month for so many little homes round it
    station: { price: 30000, upkeep: 800, per: 80, most: 35, pays: 3, jobs: 3000 },       // the Central Station: its people move in (one newcomer for so many free jobs) or come for the day ($ a month for a free job, for so many jobs)
    fest: { show: { each: 0.5, min: 500, pays: 0.6 }, games: { each: 2, min: 10000, draw: 8, happy: 12 } },
    jar: { each: 0.5, wait: 0 },                                                             // the residents' money box: $ a month of every resident, after so many months of waiting for the project
    landmarks: false,                                                                       // does the Capital still ask for all three landmarks?
    capital: 15000                                                                          // residents
  };
  var cfg3 = function () { return (typeof console !== 'undefined' && console.__p3cfg) || { off: true }; };

  BUILDINGS.fair = { name: 'World Fair', w: 6, h: 2, price: 0, upkeep: 0, jobs: 60, unlock: 99, burns: true, one: true, sight: true, desc: '', levels: [] };
  BUILDINGS.oldTown = { name: 'Old Town Square', w: 1, h: 1, price: 0, upkeep: 0, jobs: 5, unlock: 99, burns: true, one: true, sight: true, desc: '' };
  BUILDINGS.station = { name: 'Central Station', w: 4, h: 2, price: 0, upkeep: 0, jobs: 40, unlock: 99, burns: true, one: true, desc: '' };
  if (typeof console !== 'undefined' && console.__p3tune) console.__p3tune(P3, BUILDINGS, MILESTONES, DIFFICULTY);   // the runner's --tune
  Object.assign(BUILDINGS.fair, { price: P3.fair.price, upkeep: P3.fair.upkeep });
  for (var k3 = 1; k3 <= 6; k3++) BUILDINGS.fair.levels.push({ name: 'Hall ' + k3, price: P3.fair.halls[k3 - 1], unlock: METRO, upkeep: P3.fair.upkeep + k3 * P3.fair.hallUpkeep, desc: '' });
  Object.assign(BUILDINGS.oldTown, { price: P3.oldTown.price, upkeep: P3.oldTown.upkeep });
  Object.assign(BUILDINGS.station, { price: P3.station.price, upkeep: P3.station.upkeep });
  makeLevels();

  var CAPITAL_ALL = MILESTONES[6].all.slice(), FEST_WAS = FESTIVALS.map(function (f) { return Object.assign({}, f); }), POP_WAS = MILESTONES[6].pop;
  // the tables as the case plays them, before every new city
  var newCityWas = newCity;
  newCity = function (difficulty, seed, kind) {
    var c = cfg3(), on = !c.off;
    BUILDINGS.fair.unlock = on && c.fair !== 'none' ? METRO : 99;
    BUILDINGS.oldTown.unlock = on && c.oldTown !== false ? P3.oldTown.opens : 99;
    BUILDINGS.station.unlock = on && c.station !== false ? METRO : 99;
    MILESTONES[6].all = on && c.fair !== 'none' ? (P3.landmarks ? CAPITAL_ALL : CAPITAL_ALL.slice(0, 1)).concat({ type: 'fair', up: P3.fair.need }) : CAPITAL_ALL;
    MILESTONES[6].pop = on ? P3.capital : POP_WAS;
    BUILDINGS.airport.sight = on && !c.noPairs;
    FESTIVALS.length = 0;
    FEST_WAS.forEach(function (f) { FESTIVALS.push(Object.assign({}, f)); });
    if (on && !c.noKinds) {
      var s = P3.fest.show, m = P3.fest.games;
      FESTIVALS.splice(1, 0, { id: 'show', name: 'Inventors\' Show', at: ['school'], up: 1, draw: 0, each: s.each, min: s.min, pays: s.pays, kind: 'money' });
      FESTIVALS.splice(3, 0, { id: 'games', name: 'The Games', at: ['stadium'], up: 1, draw: m.draw, each: m.each, min: m.min, happy: m.happy, kind: 'happy' });
    }
    makeLevels();
    hallCache = null;
    var made = newCityWas(difficulty, seed, kind);
    city.p3 = { log: [], buys: [], acts: 0, halls: [], stats: {}, town: 0, trace: '' };
    console.__p3last = city.p3;
    return made;
  };

  // ---------- the World Fair: what a hall shows and whom it brings ----------
  var hallCache = null;
  function hallStats() {
    if (hallCache && hallCache.rev === run.rev && hallCache.month === city.month) return hallCache.s;
    var e = earners(), s = { machines: e.goods, ideas: 0, guests: guestsOf(e) * e.hotels.length, towers: 0, shores: 0, gardens: 0 };
    // the land that is reached without a bridge
    var land = new Uint8Array(NN), queue = [idx(0, city.highwayY)];
    land[queue[0]] = 1;
    for (var q = 0; q < queue.length; q++) { var x = queue[q] % MAP_SIZE, y = (queue[q] / MAP_SIZE) | 0; DIRS.forEach(function (dd) { var j = idx(x + dd[0], y + dd[1]); if (inMap(x + dd[0], y + dd[1]) && !land[j] && city.terrain[j] !== T_WATER) { land[j] = 1; queue.push(j); } }); }
    city.buildings.forEach(function (b) {
      if (b.type === 'house') { if (b.level === TOWER_LEVEL && !b.ruin) s.towers++; if (!land[idx(b.x, b.y)]) s.shores += b.residents; return; }
      if (!isWorking(b)) return;
      if (b.type === 'office') s.ideas += jobsOf(b);
      if (b.type === 'park' && b.up > 1) s.gardens++;
    });
    hallCache = { rev: run.rev, month: city.month, s: s };
    return s;
  }
  function hallDraw(id) { return Math.min(P3.fair.most, Math.floor(hallStats()[id] / P3.halls[id])); }
  function fairOf() { var b = standing('fair'); return b && isWorking(b) ? b : null; }
  // the halls that may be opened now, the one the case wants first
  function hallsOpen(b) {
    var c = cfg3(), have = b ? b.halls || [] : [], left = Object.keys(P3.halls).filter(function (h) { return have.indexOf(h) < 0 && hallDraw(h) >= P3.fair.least; });
    left.sort(function (p, q) { return hallDraw(q) - hallDraw(p); });
    if (c.halls === 'worst') left.reverse();
    if (Array.isArray(c.halls)) left.sort(function (p, q) { return (c.halls.indexOf(p) + 99) % 99 - (c.halls.indexOf(q) + 99) % 99; });
    return left;
  }
  var stateWas = projectState;
  projectState = function (n, balance) {
    var out = stateWas(n, balance === undefined ? monthBalance() : balance);
    if (n.type !== 'fair' || out.done || out.stop) return out;
    // the card shows the next part, not the whole: that is what is saved for
    out.cost = out.b ? P3.fair.halls[out.b.up] : P3.fair.price;
    if (cfg3().fair === 'last') out.cost += 200000;
    out.short = Math.max(0, out.cost - Math.max(0, city.money));
    return out;
  };

  // ---------- the Old Town: the houses round its square stay small, and people come to see them ----------
  function littleHomes(b) {
    var n = 0, d = def(b);
    eachInReach(b, d, P3.oldTown.reach, function (i) { var h = run.occ[i] && run.byId.get(run.occ[i]); if (h && h.type === 'house' && h.level < BLOCK_LEVEL && h.residents && !h.ruin) n++; });
    return n;
  }
  var growWas = placeLetsGrow;
  placeLetsGrow = function (h) {
    var o = city.p3 && city.p3.town && run.byId.get(city.p3.town);
    if (o && !o.ruin && h.level < BLOCK_LEVEL && distToRect(h.x + 0.5, h.y + 0.5, o.x, o.y, 1, 1) <= P3.oldTown.reach) return false;
    return growWas(h);
  };

  // ---------- newcomers, money and happiness with all of it ----------
  var drawWas = cityDraw;
  cityDraw = function (tax) {
    var out = drawWas(tax === undefined ? city.tax : tax);
    if (!city.p3 || cfg3().off) return out;
    var more = 0, f = fairOf(), o = city.p3.town && run.byId.get(city.p3.town);
    if (f) (f.halls || []).forEach(function (h) { more += hallDraw(h); });
    if (o && isWorking(o)) more += Math.min(P3.oldTown.most, Math.floor(littleHomes(o) / P3.oldTown.per));
    var t = standing('station');
    if (t && isWorking(t) && !city.p3.day) more += clamp(Math.floor((city.stats.jobs - city.stats.workforce) / P3.station.per), 0, P3.station.most);
    if (more) { out.parts.push({ text: 'World Fair, Old Town, Central Station', delta: more }); out.total += more; }
    return out;
  };
  var moneyWas = moneyAt;
  moneyAt = function (tax) {
    var m = moneyWas(tax);
    if (!city.p3 || cfg3().off) return m;
    var f = festivalNow(), k = f && festivalKind(f.kind), b = k && festivalPlace(f), t = standing('station');
    if (t && isWorking(t) && city.p3.day) m.income += Math.round(clamp(city.stats.jobs - city.stats.workforce, 0, P3.station.jobs) * P3.station.pays);
    if (k && k.pays && b && isWorking(b)) m.income += Math.round(city.stats.population * k.pays);
    return m;
  };
  var happyWas = happinessOf;
  happinessOf = function (h, parts, tax, at) {
    var v = happyWas(h, parts, tax === undefined ? city.tax : tax, at === undefined ? effectMaps : at);
    var f = festivalNow(), k = f && festivalKind(f.kind);
    return k && k.happy ? clamp(v + k.happy, 0, 100) : v;
  };

  // ---------- the pairs: a case that takes one side for good ----------
  var banned = function (type, up) { var b = cfg3().ban; return !!b && b.indexOf(type + up) >= 0; };
  var unlockedWas = unlocked, levelWas = levelOpen, needsWas = needsOf;
  unlocked = function (type) { return unlockedWas(type) && !banned(type, 0); };
  levelOpen = function (l) { return levelWas(l) && !(cfg3().ban && Object.keys(BUILDINGS).some(function (t) { var k = (BUILDINGS[t].levels || []).indexOf(l); return k >= 0 && banned(t, k + 1); })); };
  needsOf = function (title) { return needsWas(title).filter(function (n) { return !banned(n.type, n.up); }); };

  // ---------- the festivals ----------
  var atWas = festivalAt, stopWas = festivalStop;
  festivalAt = function (k) { if (!k.up) return atWas(k); var b = standing(k.at[0]); return b && isWorking(b) && (b.up || 0) >= k.up ? b : null; };
  // which kind this mayor wants now; the bot holds the dearest it can pay of those
  function wantKind() {
    var c = cfg3();
    return c.fest === 'money' || c.fest === 'people' || c.fest === 'happy' ? c.fest : wantMoney() ? 'money' : 'people';
  }
  // money is what this city waits for: its homes are full, or the next project is more than half a year away
  function wantMoney() {
    var c = cfg3(), st = city.stats, next = nextTitle();
    if (freeHomes().open < 2 * st.draw) return true;                          // nobody could move in
    var left = next && !projectDone(next) ? projects().filter(function (p) { return !p.done; }).sort(function (a, b) { return a.cost - b.cost; })[0] : null;
    var bal = monthBalance();
    return !!left && bal > 0 && (left.cost - city.money) / bal > (c.saves || 6) && st.population > next.pop * 0.5;
  }
  // the trains: the same question, and near the title the money of the projects against the people that are missing
  function trainsEarn() {
    var next = nextTitle(), st = city.stats, bal = Math.max(1, monthBalance());
    if (!next) return true;
    if (freeHomes().open < 2 * st.draw) return true;
    var cost = projects().reduce(function (s, p) { return s + (p.done || p.stop ? 0 : p.type === 'fair' ? fairLeft() : p.cost); }, 0);
    return (cost - city.money) / bal > Math.max(0, next.pop - st.population) / Math.max(1, st.draw);
  }
  function fairLeft() { var f = fairOf(), s = f ? 0 : P3.fair.price; for (var i = f ? f.up : 0; i < P3.fair.need; i++) s += P3.fair.halls[i]; return s; }
  festivalStop = function (k) {
    var s = stopWas(k), c = cfg3();
    if (s && s !== 'money' || c.off || c.noKinds || !city.p3 || !city.p3.pick) return s;
    var want = city.p3.pick, have = function (kind) { return FESTIVALS.some(function (q) { return (q.kind || 'people') === kind && !stopWas(q); }); };
    if ((k.kind || 'people') !== want && have(want)) return 'place';
    return (k.kind || 'people') !== want && k.kind ? 'place' : s;
  };

  // ---------- "What can be upgraded now": the list of the card ----------
  // one row for each kind and level: the building of it that needs it the most; what it brings by the month's own formulas; the order:
  // the months until it has paid for itself, a newcomer a month counted as NEWCOMER $
  var NEWCOMER = 400;
  function upgradeList() {
    var seen = {}, rows = [];
    city.buildings.forEach(function (b) {
      var up = nextLevelOf(b);
      if (b.type === 'fair' || !up || !levelOpen(up) || b.ruin || b.damaged || b.fire || b.closed) return;
      var key = b.type + b.up, s = serviceOf.get(b), full = s ? s.visitors / s.serves : 0;
      if (!seen[key]) rows.push(seen[key] = { b: b, full: full, n: 0, up: up });
      seen[key].n++;
      if (full > seen[key].full) { seen[key].b = b; seen[key].full = full; }
    });
    rows.forEach(function (r) {
      var towers = r.up.towers ? towersAt(r.b.x, r.b.y, r.b).homes : 0;
      var w = whatIf(setLevel(r.b, r.b.up + 1));
      r.draw = w.draw; r.month = w.month; r.jobs = LEVELS[r.b.type][r.b.up + 1].jobs - (def(r.b).jobs || 0) || 0; r.glad = w.glad; r.towers = towers;
      var worth = w.draw * NEWCOMER + w.month + towers * 8;
      r.pay = worth > 0 ? r.up.price / worth : 999;
    });
    return rows.filter(function (r) { return r.pay < 999; }).sort(function (a, b) { return a.pay - b.pay || a.up.price - b.up.price; });
  }

  // ---------- the mayor: once a month, what the bot does not know ----------
  function spare3() { return city.money - Math.min(1500, Math.max(200, 5 * city.stats.population)); }
  function hold3() {
    var next = nextTitle();
    if (!next || projectDone(next)) return 0;
    var left = projects().filter(function (p) { return !p.done; }).sort(function (a, b) { return a.cost - b.cost; })[0], pop = city.stats.population;
    return left ? left.cost * (pop >= next.pop ? 1 : clamp((pop / next.pop - 0.4) / 0.5, 0, 1)) : 0;
  }
  function bought3(name, price) { city.p3.buys.push([name, Math.round(price)]); }
  function mayor() {
    var c = cfg3(), p = city.p3, bal = monthBalance();
    if (c.off || city.money < 0) return;
    p.pick = wantKind();
    // the residents' money box: with it the project can be paid, and the player picks the place
    if (p.jar > 0) payFromJar();
    // the player who taps the quiet chip of a stall (sim/stall.js): one place of work a month while it stands there
    var chip = c.chip && stallShown();
    if (chip && (chip.kind === 'work' || chip.kind === 'lots') && city.money >= BUILDINGS.factory.price + 40) {
      var at = bestLot('factory');
      if (at && at.road && placeBuilding('factory', at.x, at.y)) { p.acts++; p.chips = (p.chips || 0) + 1; refreshStats(); }
    }
    // no lot of the fair's size is left: the one where the fewest people live makes way, as the card would show it
    if (nextTitle() && nextTitle().all && unlocked('fair') && !standing('fair') && spare3() >= P3.fair.price && (city.stats.population > nextTitle().pop * 0.75 || freeHomes().open < city.stats.draw)) {
      if (!(bestLot('fair') || {}).road) clearFor('fair');
      var lot = bestLot('fair');
      if (lot && lot.road && placeBuilding('fair', lot.x, lot.y)) p.acts++;
    }
    // the fair: more halls than the title asks for, when nothing else waits for the money
    var f = fairOf();
    if (f && (f.up >= P3.fair.need || !nextTitle()) && f.up < 6 && c.more !== false && spare3() - hold3() >= P3.fair.halls[f.up] && hallsOpen(f).length) { if (upgrade(f)) p.acts++; }
    // the Old Town
    if (unlocked('oldTown')) {
      var o = p.town && run.byId.get(p.town);
      if (!o && !p.noTown && spare3() - hold3() * 0.5 >= P3.oldTown.price) {
        var best = null, bestV = 0;
        for (var y = 1; y < MAP_SIZE - 1; y++) for (var x = 1; x < MAP_SIZE - 1; x++) {
          if (!placeCheck('oldTown', x, y).ok || !roadsAround({ type: 'oldTown', x: x, y: y }).some(function (i) { return run.linked[i]; })) continue;
          var v = 0;
          eachInReach({ x: x, y: y }, BUILDINGS.oldTown, P3.oldTown.reach, function (i) {
            var h = run.occ[i] && run.byId.get(run.occ[i]), hx = i % MAP_SIZE, hy = (i / MAP_SIZE) | 0;
            if (h) { if (h.type === 'house' && h.level < BLOCK_LEVEL && h.residents) v += 1; }
            else if (city.terrain[i] !== T_WATER && !city.road[i] && roadsAround({ type: 'house', x: hx, y: hy }).some(function (j) { return run.linked[j]; })) v += 0.2;
          });
          if (v > bestV) { bestV = v; best = { x: x, y: y }; }
        }
        if (best && bestV >= P3.oldTown.per * 3) { o = placeBuilding('oldTown', best.x, best.y); if (o) { p.town = o.id; p.acts++; p.trace += ' town@' + city.month + ' ' + littleHomes(o) + ' homes'; } }
        else if (city.month % 12 === 0 && city.milestone >= METRO) p.noTown = true;
      }
      // … and a street of cottages round it
      if (o && !o.ruin && littleHomes(o) < P3.oldTown.per * P3.oldTown.most) {
        var free = [];
        eachInReach(o, BUILDINGS.oldTown, P3.oldTown.reach, function (i) { var hx = i % MAP_SIZE, hy = (i / MAP_SIZE) | 0; if (!run.occ[i] && !city.road[i] && placeCheck('house', hx, hy).ok && roadsAround({ type: 'house', x: hx, y: hy }).some(function (j) { return run.linked[j]; })) free.push([hx, hy]); });
        for (var q = 0; q < 4 && q < free.length; q++) if (placeBuilding('house', free[q][0], free[q][1])) { p.acts++; p.cottages = (p.cottages || 0) + 1; }
      }
    }
    // the Central Station, and work ahead of the people for it
    if (unlocked('station')) {
      var t = standing('station');
      if (!t && !p.noRoom && spare3() - hold3() * 0.5 >= P3.station.price) {
        var l = bestLot('station');
        t = l && l.road ? placeBuilding('station', l.x, l.y) : null;
        if (t) { p.acts++; p.trace += ' station@' + city.month; } else p.noRoom = true;
      }
      if (t) { var day = c.trains ? c.trains === 'day' : trainsEarn(); if (day !== !!p.day) { p.day = day; p.turns = (p.turns || 0) + 1; } if (day) p.dayMonths = (p.dayMonths || 0) + 1; }
      if (t && isWorking(t) && c.work !== false) for (var w3 = 0; w3 < 3; w3++) {
        refreshStats();
        if (city.stats.jobs - city.stats.workforce >= P3.station.per * P3.station.most) break;
        var job = null, jobV = 120;                                       // $ for a job in two years at most
        city.buildings.forEach(function (b) {
          var up = nextLevelOf(b);
          if ((b.type !== 'factory' && b.type !== 'office') || !levelOpen(up) || b.ruin || b.damaged || b.fire || b.closed || (b.type === 'office' && !uniMap[idx(b.x, b.y)])) return;
          var v = (up.price + 24 * (up.upkeep - def(b).upkeep)) / (up.jobs - def(b).jobs);
          if (v < jobV) { jobV = v; job = b; }
        });
        if (!job || spare3() - hold3() * 0.5 < nextLevelOf(job).price || !upgrade(job)) break;
        p.acts++; p.ahead = (p.ahead || 0) + 1;
      }
    }
    // the player who buys by the card
    if (c.card && city.milestone >= 3) for (var r = 0; r < 2; r++) {
      refreshStats();
      var row = upgradeList()[0];
      if (!row || row.pay > (c.cardPay || 60) || spare3() - hold3() < row.up.price || !upgrade(row.b)) break;
      p.acts++;
    }
    refreshStats();
  }

  // ---------- the residents' money box: people enough for the next title, and only its project is missing ----------
  function fillJar() {
    var p = city.p3, c = cfg3(), next = nextTitle();
    if (c.off || c.jar === false) return;
    if (!next || projectDone(next) || city.stats.population < next.pop) { if (!next || projectDone(next)) p.jar = 0; p.jarWait = 0; return; }
    if ((p.jarWait = (p.jarWait || 0) + 1) <= P3.jar.wait) return;
    var left = projects().filter(function (q) { return !q.done && !q.stop; }), most = left.reduce(function (s, q) { return next.all ? s + q.cost : Math.min(s, q.cost); }, next.all ? 0 : 1e9);
    var add = Math.max(0, Math.min(Math.round(city.stats.population * P3.jar.each), most + 100 - (p.jar || 0)));
    p.jar = (p.jar || 0) + add; p.jarAll = (p.jarAll || 0) + add;
  }
  function payFromJar() {
    var p = city.p3, left = projects().filter(function (q) { return !q.done && !q.stop; }).sort(function (a, b) { return a.cost - b.cost; })[0];
    if (!left) return;
    var b = left.b, up = b ? nextLevelOf(b) : null, price = b ? up.price : BUILDINGS[left.type].price, own = Math.max(0, city.money);
    if (b && !levelOpen(up) || p.jar + own < price + 60) return;
    var from = Math.min(p.jar, price + 60), was = city.money;
    city.money = own + from;
    var l = b ? null : bestLot(left.type), ok = b ? upgrade(b) : l && l.road && placeBuilding(left.type, l.x, l.y);
    if (!ok) { city.money = was; p.jarStuck = (p.jarStuck || 0) + 1; return; }
    var spent = own + from - city.money, paid = Math.min(p.jar, spent);
    p.jar -= paid; city.money = was - (spent - paid); p.acts++; p.trace += ' jar:' + left.type + '@' + city.month;
  }

  function clearFor(type) {
    var d = BUILDINGS[type], best = null, bestV = 1e9;
    for (var y = 0; y + d.h <= MAP_SIZE; y++) for (var x = 0; x + d.w <= MAP_SIZE; x++) {
      var there = [], v = 0;
      for (var k = 0; k < d.w * d.h && v < 1e9; k++) {
        var i = idx(x + (k % d.w), y + ((k / d.w) | 0)), b = run.occ[i] && run.byId.get(run.occ[i]);
        if (city.terrain[i] === T_WATER || city.road[i] || b && (['house', 'park', 'shop'].indexOf(b.type) < 0 || b.up > 1 || b.level === TOWER_LEVEL)) v = 1e9;
        else if (b && there.indexOf(b) < 0) { there.push(b); v += 30 + (b.residents || 0); }
      }
      if (v < bestV && roadsAround({ type: type, x: x, y: y }).some(function (j) { return run.linked[j]; })) { bestV = v; best = there; }
    }
    if (!best) return;
    best.forEach(function (b) { demolish(b); city.p3.acts++; });
    city.p3.trace += ' cleared ' + best.length + '@' + city.month;
    updateLinks(); refreshStats();
  }

  // what is bought, by the bot and by the mayor
  var placeWas = placeBuilding, upWas = upgrade, holdWas = holdFestival;
  placeBuilding = function (type, x, y) { var b = placeWas(type, x, y); if (b && city.p3) bought3(BUILDINGS[type].name, BUILDINGS[type].price); return b; };
  upgrade = function (b) {
    var up = nextLevelOf(b), hall = null;
    if (b.type === 'fair') { hall = hallsOpen(b)[0]; if (!hall) return false; }
    if (!upWas(b)) return false;
    if (hall) { (b.halls = b.halls || []).push(hall); city.p3.halls.push(hall + '+' + hallDraw(hall) + '@' + city.month); run.happyDirty = true; }
    if (city.p3) bought3(hall ? 'Hall: ' + hall : up.name, up.price);
    return true;
  };
  holdFestival = function (id) { var k = festivalKind(id), price = k ? festivalPrice(k) : 0, ok = holdWas(id); if (ok && city.p3) bought3(k.name, price); return ok; };

  // The big things a player could do now or save for within half a year, each kind once: how many choices lie on the table
  function onTable() {
    var out = [], bal = Math.max(1, monthBalance()), can = function (price) { return city.money + 6 * bal >= price; }, next = nextTitle(), small = Math.max(3000, bal * 0.5);
    var add = function (name, price) { if (price >= small && can(price) && out.indexOf(name) < 0) out.push(name); };
    if (next && !projectDone(next)) projects().forEach(function (p) { if (!p.done && !p.stop && p.type !== 'fair') add(p.name, p.cost); });
    Object.keys(BUILDINGS).forEach(function (t) { var d = BUILDINGS[t]; if (d.draw && unlocked(t) && !standing(t)) add(d.name, d.price); });
    upgradeList().forEach(function (r) { if (r.pay <= 60) add(r.up.name, r.up.price); });
    FESTIVALS.forEach(function (k) { var s = stopWas(k); if (!s || s === 'money') add(k.name, festivalPrice(k)); });
    if (unlocked('fair')) { var f = fairOf(); if (!f) add('World Fair', P3.fair.price); else hallsOpen(f).forEach(function (h) { add('Hall: ' + h, P3.fair.halls[f.up]); }); }
    if (unlocked('oldTown') && !city.p3.town) add('Old Town', P3.oldTown.price);
    if (unlocked('station') && !standing('station')) add('Central Station', P3.station.price);
    return out;
  }

  var monthWas = monthStep;
  monthStep = function () {
    var p = city.p3;
    if (!p) return monthWas();
    var table = city.milestone >= 3 ? onTable() : [];
    p.acts = 0;
    mayor();
    monthWas();
    fillJar();
    var st = city.stats;
    // the card "What can be upgraded now" as it stands a year after each title
    if (city.milestone >= 3 && city.month === city.titledAt[city.milestone] + 12) (p.cards = p.cards || {})[MILESTONES[city.milestone].name] = upgradeList().map(function (r) { return { name: r.up.name, of: r.n, price: r.up.price, draw: r.draw, month: Math.round(r.month), jobs: r.jobs, glad: r.glad, towers: r.towers, pay: Math.ceil(r.pay) }; });
    if (city.milestone >= METRO && !p.stats.metro) p.stats.metro = Object.assign({}, hallStats());
    if (city.milestone > METRO && !p.stats.capital) p.stats.capital = Object.assign({}, hallStats());
    p.log.push({ m: city.month, pop: st.population, money: Math.round(city.money), net: st.income - st.expense, title: city.milestone, acts: p.acts, buys: p.buys, table: table, draw: st.draw, open: freeHomes().open, away: st.turnedAway, little: p.town && run.byId.get(p.town) ? littleHomes(run.byId.get(p.town)) : 0, happy: Math.round(averageHappiness()) });
    p.buys = [];
  };
} else {
  // =====================================================================================================
  // the runner (Node)
  // =====================================================================================================
  const path = require('path');
  const { fork } = require('child_process');
  const args = process.argv.slice(2);
  const flag = (n) => args.includes(n);
  const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
  const ACT = 3;                                  // s a build (tools/bot.js counts 3)

  // a case: the bot's profile that builds the city, fields of it that differ (prof), and what the mayor does (cfg)
  const CASES = {
    now:       { bot: 'careful', cfg: { off: true }, note: 'today\'s game, the bot\'s careful' },
    nowTall:   { bot: 'tall', cfg: { off: true }, note: 'today\'s game, tall' },
    nowAcross: { bot: 'across', cfg: { off: true }, note: 'today\'s game, wide' },
    nowIndustry: { bot: 'industry', cfg: { off: true }, note: 'today\'s game, factories' },
    nowOffices: { bot: 'offices', cfg: { off: true }, note: 'today\'s game, offices' },
    nowTourism: { bot: 'tourism', cfg: { off: true }, note: 'today\'s game, sights' },
    nowHighTax: { bot: 'highTax', cfg: { off: true }, note: 'today\'s game, a 14 % tax' },
    nowOneBank: { bot: 'oneBank', cfg: { off: true }, note: 'today\'s game, one bank' },
    all:       { bot: 'careful', cfg: {}, note: 'careful with everything of the design' },
    tall:      { bot: 'tall', cfg: {}, note: 'one bank and towers' },
    across:    { bot: 'across', cfg: {}, note: 'both banks, no clinic' },
    industry:  { bot: 'industry', cfg: {}, note: 'factories and a port' },
    offices:   { bot: 'offices', cfg: {}, note: 'offices round universities' },
    tourism:   { bot: 'tourism', cfg: {}, note: 'landmarks and hotels' },
    oneBank:   { bot: 'oneBank', cfg: {}, note: 'careful that never crosses the river' },
    // one thing left out, or its other side
    noFair:    { bot: 'careful', cfg: { fair: 'none' }, note: 'the Capital asks for no fair' },
    fairLast:  { bot: 'careful', cfg: { fair: 'last' }, note: 'the City Hall and the landmarks before the fair' },
    hallsWorst: { bot: 'careful', cfg: { halls: 'worst' }, note: 'opens the halls that bring the fewest people first' },
    noOldTown: { bot: 'careful', cfg: { oldTown: false }, note: 'no Old Town' },
    noStation: { bot: 'careful', cfg: { station: false }, note: 'no Central Station' },
    trainsHome: { bot: 'careful', cfg: { trains: 'home' }, note: 'the trains always bring people who move in' },
    trainsDay: { bot: 'careful', cfg: { trains: 'day' }, note: 'the trains always bring people for the day' },
    offHome:   { bot: 'offices', cfg: { trains: 'home' }, note: 'offices, trains of people who move in' },
    offDay:    { bot: 'offices', cfg: { trains: 'day' }, note: 'offices, trains for the day' },
    tallHome:  { bot: 'tall', cfg: { trains: 'home' }, note: 'tall, trains of people who move in' },
    tallDay:   { bot: 'tall', cfg: { trains: 'day' }, note: 'tall, trains for the day' },
    stationOnly: { bot: 'careful', cfg: { work: false }, note: 'a Central Station and no work ahead of the people for it' },
    noBoth:    { bot: 'careful', cfg: { oldTown: false, station: false }, note: 'neither Old Town nor Central Station' },
    noJar:     { bot: 'careful', cfg: { jar: false }, note: 'the residents collect no money' },
    greedy:    { bot: 'greedy', cfg: {}, note: 'spends all the money on homes as it comes' },
    greedyNoJar: { bot: 'greedy', cfg: { jar: false }, note: 'greedy, and the residents collect no money' },
    greedyChip: { bot: 'greedy', cfg: { chip: true }, note: 'greedy that builds work when the chip of a stall asks for it' },
    greedyChipOnly: { bot: 'greedy', cfg: { chip: true, jar: false }, note: 'the same, and the residents collect no money' },
    recklessChip: { bot: 'reckless', cfg: { chip: true }, note: 'reckless that builds work when the chip of a stall asks for it' },
    reckless:  { bot: 'reckless', cfg: {}, note: 'spends every dollar at once' },
    recklessNoJar: { bot: 'reckless', cfg: { jar: false }, note: 'reckless, and the residents collect no money' },
    leaveIt:   { bot: 'careful', prof: { projects: 'none' }, cfg: {}, note: 'careful that never pays for a project: the residents do' },
    noSave:    { bot: 'noSave', cfg: {}, note: 'careful that looks at a project only when the residents are there' },
    lazy:      { bot: 'careful', cfg: { oldTown: false, station: false, more: false, halls: 'worst' }, note: 'buys only what the Capital asks for' },
    tallNoOld: { bot: 'tall', cfg: { oldTown: false }, note: 'tall without an Old Town' },
    tallNoStation: { bot: 'tall', cfg: { station: false }, note: 'tall without a Central Station' },
    festPeople: { bot: 'careful', cfg: { fest: 'people' }, note: 'only festivals that bring newcomers, the dearest first' },
    festMoney: { bot: 'careful', cfg: { fest: 'money' }, note: 'the Inventors\' Show whenever it can' },
    festHappy: { bot: 'careful', cfg: { fest: 'happy' }, note: 'the Games whenever it can' },
    sport:     { bot: 'sport', cfg: { ban: ['school1', 'airport0'] }, note: 'a stadium and an arena, never a university nor an airport' },
    science:   { bot: 'science', cfg: { ban: ['stadium0'] }, note: 'a university and an airport, never a stadium' },
    highTax:   { bot: 'highTax', cfg: {}, note: 'a 14 % tax' },
    tax12:     { bot: 'careful', prof: { tax: 12 }, cfg: {}, note: 'a 12 % tax' },
    tax10:     { bot: 'careful', prof: { tax: 10 }, cfg: {}, note: 'a 10 % tax' },
    tax8:      { bot: 'careful', prof: { tax: 8 }, cfg: {}, note: 'an 8 % tax' },
    tax7:      { bot: 'careful', prof: { tax: 7 }, cfg: {}, note: 'a 7 % tax' },
    lowTax:    { bot: 'lowTax', cfg: {}, note: 'a 5 % tax' },
    // the same question in another city: does the best answer change?
    offFestPeople: { bot: 'offices', cfg: { fest: 'people' }, note: 'offices, festivals for newcomers' },
    offFestMoney: { bot: 'offices', cfg: { fest: 'money' }, note: 'offices, the Inventors\' Show' },
    tallFestPeople: { bot: 'tall', cfg: { fest: 'people' }, note: 'tall, festivals for newcomers' },
    tallFestMoney: { bot: 'tall', cfg: { fest: 'money' }, note: 'tall, the Inventors\' Show' },
    taxFestHappy: { bot: 'highTax', cfg: { fest: 'happy' }, note: 'a 14 % tax and the Games' },
    taxFestPeople: { bot: 'highTax', cfg: { fest: 'people' }, note: 'a 14 % tax and festivals for newcomers' },
    offTax12:  { bot: 'offices', prof: { tax: 12 }, cfg: {}, note: 'offices, a 12 % tax' },
    offTax7:   { bot: 'offices', prof: { tax: 7 }, cfg: {}, note: 'offices, a 7 % tax' },
    tallTax12: { bot: 'tall', prof: { tax: 12 }, cfg: {}, note: 'tall, a 12 % tax' },
    tallTax7:  { bot: 'tall', prof: { tax: 7 }, cfg: {}, note: 'tall, a 7 % tax' },
    noCard:    { bot: 'careful', prof: { polish: false }, cfg: {}, note: 'spare money buys no level' },
    card:      { bot: 'careful', prof: { polish: false }, cfg: { card: true }, note: 'spare money goes to the first row of the card "What can be upgraded now"' }
  };
  const MAIN = ['now', 'all', 'tall', 'across'];
  const TUNE = opt('--tune', '');

  if (flag('--worker')) {
    process.argv = [process.argv[0], path.join(__dirname, '..', 'bot.js'), '--eval', '@' + __filename].concat(opt('--set') ? ['--set', opt('--set')] : []);
    if (TUNE) console.__p3tune = new Function('P3', 'B', 'M', 'D', TUNE);
    const bot = require('../bot.js');
    process.on('message', (msg) => {
      const j = msg.job, c = CASES[j.name];
      console.__p3cfg = c.cfg;
      bot.PROFILES.p3 = Object.assign({}, bot.PROFILES[c.bot], { capital: true }, c.prof || {});
      const r = bot.playCity('p3', j.difficulty, j.seed, j.maxMonths, false, false, j.kind), p3 = console.__p3last;
      const log = p3.log.map((l, i) => Object.assign({}, l, { bot: r.months[i] ? r.months[i].acts : 0 }));
      process.send({ i: msg.i, result: { name: j.name, difficulty: j.difficulty, seed: j.seed, kind: j.kind, titles: r.titles, log, pile: r.pile, rescues: r.rescues.length, built: r.built, land: r.land, stalled: r.stalled, popEnd: r.popEnd, halls: p3.halls, stats: p3.stats, trace: (p3.trace || '') + (p3.chips ? ' chip x' + p3.chips : '') + (p3.ahead ? ' ahead ' + p3.ahead : '') + (p3.turns ? ' turned x' + p3.turns + ', day ' + p3.dayMonths : ''), cottages: p3.cottages || 0, cards: p3.cards || {}, town: p3.town } });
    });
  } else {
    const median = (list) => { const v = list.filter((x) => x !== null && x !== undefined && !Number.isNaN(x)).sort((a, b) => a - b); return v.length ? v[Math.floor((v.length - 1) / 2)] : null; };
    const avg = (list) => (list.length ? list.reduce((s, x) => s + x, 0) / list.length : 0);
    const km = (v) => v === null || v === undefined ? '-' : Math.abs(v) >= 10000 ? Math.round(v / 1000) + 'k' : Math.abs(v) >= 1000 ? (v / 1000).toFixed(1) + 'k' : String(Math.round(v));
    const cell = (v, w) => String(v === null || v === undefined ? '-' : v).padStart(w);
    const METRO = 5, CAP = 6;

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

    // one city's figures; `late`: the last twenty minutes before the Capital (or before its end)
    function figures(r) {
      const secs = r.log.map((l) => Math.max(10, (l.acts + l.bot) * ACT)), at = [];
      let sum = 0;
      for (const s of secs) at.push((sum += s) / 60);
      const cap = r.titles[CAP] === undefined ? null : r.titles[CAP], metro = r.titles[METRO] === undefined ? null : r.titles[METRO], n = cap || r.log.length;
      const isIdle = (l) => !(l.acts + l.bot);
      // the thinnest ten minutes
      let from = 0, t = 0, idle = 0, thin = { share: 0, at: 0 };
      for (let i = 0; i < n; i++) {
        t += secs[i]; idle += isIdle(r.log[i]) ? 1 : 0;
        while (t - secs[from] >= 600) { t -= secs[from]; idle -= isIdle(r.log[from]) ? 1 : 0; from++; }
        if (t >= 600 && idle / (i - from + 1) > thin.share) thin = { share: idle / (i - from + 1), at: r.log[from].m };
      }
      const end = at[n - 1], late = r.log.slice(0, n).filter((l, i) => at[i] > end - 20);
      const big = late.flatMap((l) => l.buys.filter((b) => b[1] >= 5000).map((b) => ({ name: b[0], price: b[1], others: l.table.filter((q) => q !== b[0]).length })));
      let quiet = 0, q = 0;
      for (const l of late) { q = isIdle(l) ? q + 1 : 0; quiet = Math.max(quiet, q); }
      const capL = cap === null ? null : r.log[cap - 1];
      return { metro, cap, min: cap === null ? null : at[cap - 1], minMetro: metro === null ? null : at[metro - 1], thin, acts: r.log.slice(0, n).reduce((s, l) => s + l.acts + l.bot, 0), pile: r.pile, titles: r.titles,
        late: { months: late.length, acts: late.reduce((s, l) => s + l.acts + l.bot, 0), big: big.length, kinds: new Set(big.map((b) => b.name)).size, chosen: big.filter((b) => b.others >= 2).length, table: avg(late.map((l) => l.table.length)), idle: late.filter(isIdle).length / Math.max(1, late.length), quiet, spent: big.reduce((s, b) => s + b.price, 0) },
        money: capL ? capL.money : null, net: capL ? capL.net : null };
    }

    function table(results, names, difficulties, kinds) {
      console.log('case         level   Town  City  Big Metro   Cap  M→C   n   min   later  thin 10 min    builds  pile T/C/B/M/Cap    $@Cap  $/mo | last 20 min: builds  big kinds chosen  table  idle quiet  spent | halls (newcomers) · Old Town and Central Station, two cities');
      const base = {};
      for (const n of names) for (const k of kinds) for (const d of difficulties) {
        const rs = results.filter((r) => r.name === n && r.difficulty === d && r.kind === k);
        if (!rs.length) continue;
        const fs = rs.map(figures), md = (f) => median(fs.map(f)), t = (i) => md((f) => (f.titles[i] === undefined ? null : f.titles[i])), cap = md((f) => f.cap);
        if (n === 'all' || base[d + k] === undefined) base[d + k] = cap;
        const later = cap && base[d + k] ? (cap >= base[d + k] ? '+' : '') + ((cap / base[d + k] - 1) * 100).toFixed(0) + '%' : '-';
        const pile = [2, 3, 4, 5, 6].map((i) => { const v = md((f) => f.pile[i]); return v === null ? '-' : v.toFixed(0); }).join('/');
        const hallsN = {};
        for (const r of rs) for (const h of r.halls) { const [id, rest] = h.split('+'); (hallsN[id] = hallsN[id] || []).push(+rest.split('@')[0]); }
        console.log((n + (kinds.length > 1 ? '/' + k : '')).padEnd(12) + ' ' + d.padEnd(6) + cell(t(2), 6) + cell(t(3), 5) + cell(t(4), 5) + cell(t(5), 6) + cell(cap, 6) + cell(md((f) => (f.cap === null || f.metro === null ? null : f.cap - f.metro)), 5) + cell(fs.filter((f) => f.cap !== null).length + '/' + fs.length, 5) + cell(md((f) => f.min) === null ? '-' : md((f) => f.min).toFixed(0), 5) + cell(later, 8) +
          cell(Math.round(md((f) => f.thin.share) * 100) + '% ' + md((f) => f.thin.at), 12) + cell(md((f) => f.acts), 10) + cell(pile, 18) + cell(km(md((f) => f.money)), 9) + cell(km(md((f) => f.net)), 6) + ' |' +
          cell(md((f) => f.late.acts), 20) + cell(md((f) => f.late.big), 5) + cell(md((f) => f.late.kinds), 6) + cell(md((f) => f.late.chosen), 7) + cell(md((f) => f.late.table).toFixed(1), 7) + cell(Math.round(md((f) => f.late.idle) * 100) + '%', 6) + cell(md((f) => f.late.quiet), 6) + cell(km(md((f) => f.late.spent)), 7) + ' | ' +
          Object.keys(hallsN).sort((a, b) => hallsN[b].length - hallsN[a].length).map((h) => h + ' ' + hallsN[h].length + 'x+' + Math.round(avg(hallsN[h]))).join(', ') + ' ·' + rs.slice(0, 2).map((r) => r.trace).join(' /'));
      }
      console.log('\nmonths of the titles (medians); M→C: months from the Metropolis to the Capital; min: real minutes to the Capital at ▶, 3 s a build; later: the Capital against the case "all" (or the first one); thin: the ten minutes with the most months without a build, their share and the month they begin;');
      console.log('pile: money in hand in months of the balance at Town/City/Big City/Metropolis/Capital; last 20 min: the twenty minutes before the Capital: builds, purchases of $5 000 or more, of how many kinds, how many of them with two or more other big things on offer,');
      console.log('table: big things a player could buy at once or within half a year (average a month), idle: months without a build, quiet: the longest run of them.');
    }

    // the last twenty minutes of one city, month by month
    function lateList(r) {
      const f = figures(r);
      console.log(`\n${r.name}, ${r.difficulty}, seed ${r.seed}: Metropolis ${f.metro}, Capital ${f.cap} (${f.min ? f.min.toFixed(0) : '-'} min); halls ${r.halls.join(', ') || '-'};${r.trace}; at the Metropolis ${JSON.stringify(r.stats.metro)}, at the Capital ${JSON.stringify(r.stats.capital)}`);
      const n = f.cap || r.log.length;
      for (const l of r.log.slice(Math.max(0, n - f.late.months), n)) {
        const got = {};
        for (const b of l.buys) got[b[0]] = (got[b[0]] || 0) + 1;
        console.log(cell(l.m, 5) + cell(l.pop, 7) + cell('+' + l.draw, 5) + cell('$' + km(l.money), 8) + cell('+' + km(l.net), 6) + '  ' + (Object.keys(got).map((k) => k + (got[k] > 1 ? ' x' + got[k] : '')).join(', ') || '-').padEnd(60) + ' | ' + l.table.join(', '));
      }
    }

    const both = (r) => { lateList(r); cardList(r); };
    // … and what the card "What can be upgraded now" showed a year after each title
    function cardList(r) {
      for (const t in r.cards) {
        console.log(`\n  "What can be upgraded now", a year after ${t}:`);
        for (const c of r.cards[t]) console.log('    ' + (c.name + (c.of > 1 ? ' (one of ' + c.of + ')' : '')).padEnd(34) + cell('$' + km(c.price), 8) + '  ' + [c.draw ? '+' + c.draw + ' newcomers' : '', c.month ? (c.month > 0 ? '+' : '-') + '$' + km(Math.abs(c.month)) + ' a month' : '', c.jobs ? '+' + c.jobs + ' jobs' : '', c.glad ? c.glad + ' homes happier' : '', c.towers ? c.towers + ' homes may be towers' : ''].filter(Boolean).join(', ') + '  [' + c.pay + ' months]');
      }
    }

    (async () => {
      if (flag('--list')) { for (const n in CASES) console.log(n.padEnd(12) + '[' + CASES[n].bot + '] ' + CASES[n].note); return; }
      const quick = flag('--quick');
      const names = (opt('--case') || opt('--late') || (quick ? MAIN.join(',') : Object.keys(CASES).join(','))).split(',');
      for (const n of names) if (!CASES[n]) { console.error('no case "' + n + '" (see --list)'); process.exit(2); }
      const seeds = opt('--seed') ? opt('--seed').split(',').map(Number) : Array.from({ length: +opt('--seeds', quick ? 2 : 5) }, (_, i) => i + 1);
      const difficulties = opt('--difficulty', 'medium').split(','), kinds = opt('--map', 'river').split(','), maxMonths = +opt('--months', 480);
      const jobs = [];
      for (const n of names) for (const k of kinds) for (const d of difficulties) for (const s of seeds) jobs.push({ name: n, difficulty: d, seed: s, maxMonths, kind: k });
      const t0 = Date.now(), results = await playAll(jobs, +opt('--jobs', 4));
      console.log(`City Builder, plan 3 § 4 as a what-if: ${names.length} cases x ${difficulties.length} levels x ${seeds.length} seeds${kinds.length > 1 ? ' x ' + kinds.length + ' maps' : ''}, up to ${maxMonths} months${TUNE ? '; tuned: ' + TUNE : ''}${opt('--set') ? '; set: ' + opt('--set') : ''}`);
      table(results, names, difficulties, kinds);
      if (opt('--late')) for (const n of names) both(results.filter((r) => r.name === n && r.difficulty === difficulties[0]).sort((a, b) => (a.titles[CAP] || 1e9) - (b.titles[CAP] || 1e9))[Math.floor((seeds.length - 1) / 2)]);
      if (opt('--json')) require('fs').writeFileSync(opt('--json'), JSON.stringify(results));
      console.log(`\n${jobs.length} cities in ${((Date.now() - t0) / 1000).toFixed(0)} s.`);
    })().catch((e) => { console.error(e); process.exit(1); });
  }
}
