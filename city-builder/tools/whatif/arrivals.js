// City Builder — a what-if for tools/bot.js: plan-1's first mechanic, "the city draws people", tried before it is built.
// Not game code: it is run inside the bot's vm context after the game's files and replaces monthStep there.
//
//   node city-builder/tools/bot.js --quick --eval @city-builder/tools/whatif/arrivals.js
//
// What it changes (spec/plan-1.md, session S1):
//   - newcomers are one flow for the whole city (cityDraw: the highway, free jobs, happy residents, the title's fame,
//     attractions), shared out to the happiest houses with room; no more "every house fills by itself";
//   - a house grows at happiness 60 (3 months full) to level 2 and at 75 (6 months full, a school) to level 3;
//   - taxes are halved, upkeep is raised, the start money is lowered; the airport opens at City.
// Delete this file when S1 is merged: the game is then its own reference.

var DRAW_BASE = 2, DRAW_JOBS_PER = 5, DRAW_JOBS_MAX = 6, DRAW_HAPPY_PER = 5, DRAW_FAME = [0, 2, 4, 7, 10];
var GROW_AT = [0, 60, 75], GROW_AFTER = [0, 3, 6];
var TAX_CUT = 0.5;                    // TAX_PER_RESIDENT and TAX_PER_WORKER 40 -> 20

BUILDINGS.park.upkeep = 10; BUILDINGS.park.upgrade.upkeep = 25;
BUILDINGS.shop.upgrade.upkeep = 40; BUILDINGS.factory.upgrade.upkeep = 40;
BUILDINGS.fireStation.upkeep = 80; BUILDINGS.fireStation.upgrade.upkeep = 200;
BUILDINGS.school.upkeep = 120; BUILDINGS.school.upgrade.upkeep = 320; BUILDINGS.school.upgrade.draw = 3;
BUILDINGS.stadium.upkeep = 300; BUILDINGS.stadium.draw = 3; BUILDINGS.stadium.upgrade.upkeep = 600; BUILDINGS.stadium.upgrade.draw = 6;
BUILDINGS.airport.upkeep = 1000; BUILDINGS.airport.draw = 8; BUILDINGS.airport.unlock = 3;
BUILDINGS.airport.upgrade.upkeep = 2000; BUILDINGS.airport.upgrade.draw = 16;
DIFFICULTY.easy.startMoney = 8000; DIFFICULTY.medium.startMoney = 5000; DIFFICULTY.hard.startMoney = 3500;
DIFFICULTY.easy.draw = 2; DIFFICULTY.medium.draw = 0; DIFFICULTY.hard.draw = -1;

// how many people want to move in this month, and why: { total, parts: [{ text, delta }] }
cityDraw = function () {
  var st = city.stats, parts = [];
  parts.push({ text: 'The highway', delta: DRAW_BASE + DIFFICULTY[city.difficulty].draw });
  var free = st.jobs - st.workforce;
  parts.push({ text: free >= 0 ? 'Free jobs' : 'Not enough jobs', delta: clamp(Math.round(free / DRAW_JOBS_PER), -DRAW_JOBS_MAX, DRAW_JOBS_MAX) });
  var sum = 0, n = 0;
  for (var i = 0; i < city.buildings.length; i++) { var h = city.buildings[i]; if (h.type === 'house' && h.residents > 0) { sum += h.happy * h.residents; n += h.residents; } }
  var avg = n ? sum / n : HAPPY_BASE + 10;
  parts.push({ text: avg >= HAPPY_BASE ? 'Happy residents' : 'Unhappy residents', delta: Math.round((avg - HAPPY_BASE) / DRAW_HAPPY_PER) });
  if (DRAW_FAME[city.milestone]) parts.push({ text: MILESTONES[city.milestone].name, delta: DRAW_FAME[city.milestone] });
  var seen = {};
  for (var j = 0; j < city.buildings.length; j++) {
    var b = city.buildings[j], d = def(b);
    if (!d.draw || !isWorking(b) || seen[b.type] >= d.draw) continue;      // one of a kind counts, the strongest
    seen[b.type] = d.draw;
  }
  for (var t in seen) parts.push({ text: BUILDINGS[t].name, delta: seen[t] });
  return { total: Math.max(0, parts.reduce(function (s, p) { return s + p.delta; }, 0)), parts: parts };
};

monthStep = function () {
  run.happyDirty = true;
  refreshStats();
  var st = city.stats;
  var schoolNear = function (h) {
    return city.buildings.some(function (s) { return s.type === 'school' && isWorking(s) && distToRect(h.x + 0.5, h.y + 0.5, s.x, s.y, def(s).w, def(s).h) <= def(s).effect.radius; });
  };
  var houses = city.buildings.filter(function (b) { return b.type === 'house'; });
  // leaving
  for (var i = 0; i < houses.length; i++) {
    var h = houses[i];
    if (!h.connected || h.damaged || h.ruin) { h.residents = 0; continue; }
    if (h.happy < LEAVE_HAPPINESS) h.residents -= Math.ceil(h.residents * 0.2);
  }
  // the newcomers go to the happiest houses with room, at most half of a house's free room a month
  var pool = cityDraw().total;
  st.draw = pool;
  var open = houses.filter(function (h) { return h.connected && !h.damaged && !h.ruin && h.happy >= MOVE_IN_HAPPINESS && h.residents < HOUSE_CAPACITY[h.level]; })
    .sort(function (a, b) { return b.happy - a.happy || a.id - b.id; });
  for (var k = 0; k < open.length && pool > 0; k++) {
    var room = HOUSE_CAPACITY[open[k].level] - open[k].residents;
    var take = Math.min(pool, Math.max(1, Math.ceil(room * ARRIVE_RATE)));
    open[k].residents += take; pool -= take;
  }
  st.turnedAway = pool;
  // growing and shrinking
  for (var m = 0; m < houses.length; m++) {
    var g = houses[m];
    if (!g.connected || g.damaged || g.ruin) continue;
    var cap = HOUSE_CAPACITY[g.level];
    if (g.level < 3 && g.residents >= cap && g.happy >= GROW_AT[g.level]) g.happyMonths++; else g.happyMonths = 0;
    g.sadMonths = g.happy < SHRINK_HAPPINESS ? g.sadMonths + 1 : 0;
    if (g.level < 3 && g.happyMonths >= GROW_AFTER[g.level] && st.unemployment <= GROW_MAX_UNEMPLOYMENT && (g.level < 2 || schoolNear(g))) {
      g.level++; g.happyMonths = 0;
      GameEvents.emit('houseGrew', { b: g });
    } else if (g.sadMonths >= SHRINK_MONTHS && g.level > 1) {
      g.level--; g.sadMonths = 0; g.residents = Math.min(g.residents, HOUSE_CAPACITY[g.level]);
    }
  }
  run.happyDirty = true;
  refreshStats();

  // money: as the game, with the taxes cut
  var dif = DIFFICULTY[city.difficulty];
  st.taxRes = Math.round(st.population * city.tax / 100 * TAX_PER_RESIDENT * TAX_CUT * dif.taxMul);
  st.taxBiz = Math.round(st.employed * city.tax / 100 * TAX_PER_WORKER * TAX_CUT * dif.taxMul);
  var roads = 0;
  for (var r = 0; r < city.road.length; r++) if (city.road[r]) roads += city.terrain[r] === T_WATER ? BRIDGE_UPKEEP : ROAD_UPKEEP;
  st.upkeepRoads = Math.round(roads * dif.upkeepMul);
  st.upkeepBuildings = Math.round(city.buildings.reduce(function (s, b) { return s + (b.ruin ? 0 : def(b).upkeep); }, 0) * dif.upkeepMul);
  st.income = st.taxRes + st.taxBiz;
  st.expense = st.upkeepRoads + st.upkeepBuildings;
  city.money += st.income - st.expense;
  city.month++;
  GameEvents.emit('month', { income: st.income, expense: st.expense });
  if (city.money < 0) {
    city.debtMonths++;
    if (city.debtMonths >= dif.debtMonths) { GameEvents.emit('bankrupt', {}); return; }
    GameEvents.emit('debt', { left: dif.debtMonths - city.debtMonths });
  } else city.debtMonths = 0;
  while (city.milestone + 1 < MILESTONES.length && st.population >= MILESTONES[city.milestone + 1].pop) {
    city.milestone++;
    GameEvents.emit('milestone', { index: city.milestone, months: city.month, record: null });
  }
  monthDisasters();
};
