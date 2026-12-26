#!/usr/bin/env node
'use strict';

// City Builder — no mistake is the end of a city (plain Node, run by run-order.sh). Each case makes one, lets it run
// until the player would act (the months given, or the second month in debt, whichever comes first), puts the cause right
// with nothing but the city's own money, then does each month what the People card asks for (advice), and counts the months until the city is well again: as many residents as before
// the mistake (or 40 in a new city), a balance above 0 and money in hand. A case fails when the city goes bankrupt, or is
// not well within LIMIT months. No fires and floods here: only the mistake is measured.
//
//   node city-builder/tools/recover-check.js            a line per case and level (about 5 s)
//   node city-builder/tools/recover-check.js --trace    … and the residents and the money every three months
//
// Add a case for every new rule a player can get wrong.

const load = require('./sim-load');
const { saveAt } = require('./bot');
const LIMIT = 48;
const TRACE = process.argv.includes('--trace');

// ----- the helpers of the cases: s is { g (the game), y (the highway's row), town (a city that stands already) } -----
const of = (g, type) => g.city.buildings.filter((b) => b.type === type && !b.ruin);
const road = (s, x0, x1, dy = 0) => s.g.applyLine('road', s.g.lineTiles(x0, s.y + dy, x1, s.y + dy));
// builds up to n of a kind on free lots by a road, the nearest to (or the farthest from) the homes; as far as the money goes,
// down to the reserve a player keeps once he knows better
function put(s, type, n, far) {
  const g = s.g, N = g.MAP_SIZE, d = g.BUILDINGS[type], hs = of(g, 'house');
  const cx = hs.length ? hs.reduce((a, h) => a + h.x, 0) / hs.length : 12, cy = hs.length ? hs.reduce((a, h) => a + h.y, 0) / hs.length : s.y;
  let done = 0;
  for (; done < n; done++) {
    g.updateLinks();
    if (g.city.money < d.price + s.reserve) break;
    let best = null, bestD = Infinity;
    for (let y = 0; y + d.h <= N; y++) for (let x = 0; x + d.w <= N; x++) {
      if (!g.placeCheck(type, x, y).ok || !g.roadsAround({ type, x, y }).some((i) => g.run.linked[i])) continue;
      const smoke = far && hs.some((h) => g.distToRect(h.x + 0.5, h.y + 0.5, x, y, d.w, d.h) <= g.BUILDINGS.factory.effect.radius);
      const at = Math.hypot(x - cx, y - cy) + (smoke ? 1000 : 0);
      if (at < bestD) { bestD = at; best = [x, y]; }
    }
    if (!best) break;
    s.made.push(g.placeBuilding(type, best[0], best[1]));
  }
  return done;
}
const away = (s, list) => { for (const b of list) if (s.g.city.buildings.includes(b)) s.g.demolish(b); };
const tax = (s, t) => { s.g.city.tax = t; s.g.run.happyDirty = true; };
const street = (s) => { road(s, 7, 24); };
const homes = (s, n) => { for (let i = 0; i < n; i++) s.made.push(s.g.placeBuilding('house', 8 + i, s.y - 1)); };

// one month of a player who reads the People card: homes when people drive on, work when there is too little, a park when
// the residents are not happy; with no money for work, empty homes are pulled down for half their price
function advice(s) {
  const g = s.g, st = g.city.stats;
  g.refreshStats();
  if (g.homesShort()) put(s, 'house', 4);
  if (st.jobs - st.workforce < 8 && !put(s, 'factory', 1, true) && !put(s, 'shop', 1)) {
    // no money for a shop: the empty homes give theirs back
    away(s, of(g, 'house').filter((h) => !h.residents).slice(-Math.ceil((g.BUILDINGS.shop.price + 100 - g.city.money) / 50)));
    put(s, 'shop', 1);
  }
  if (g.averageHappiness() < g.UNHAPPY_CITY) put(s, 'park', 1);
}

// ----- the mistakes: what is done wrong, for how long, and what puts it right -----
const CASES = [
  { name: 'all the money into homes, no work', months: 4,
    wrong: (s) => { street(s); road(s, 7, 24, 3); s.g.applyLine('road', s.g.lineTiles(7, s.y, 7, s.y + 3)); put(s, 'house', 99); },
    right: (s) => { away(s, s.made.filter((h) => !h.residents).slice(-10)); put(s, 'shop', 1); } },
  { name: 'all the money into roads and parks', months: 12,
    wrong: (s) => { street(s); for (const dy of [-6, -3, 3, 6]) { s.g.applyLine('road', s.g.lineTiles(7, s.y, 7, s.y + dy)); road(s, 7, 40, dy); } put(s, 'park', 99); },
    right: (s) => { away(s, s.made); for (const dy of [-6, -3, 3, 6]) s.g.applyLine('bulldoze', s.g.lineTiles(8, s.y + dy, 40, s.y + dy)); put(s, 'house', 5); put(s, 'shop', 1); } },
  { name: 'three factories across the street', months: 24,
    wrong: (s) => { street(s); homes(s, 6); for (const x of [8, 10, 12]) s.made.push(s.g.placeBuilding('factory', x, s.y + 1)); },
    right: (s) => { away(s, of(s.g, 'factory')); s.g.placeBuilding('factory', 21, s.y + 1); } },
  { name: 'a street with no work at all', months: 24,
    wrong: (s) => { street(s); homes(s, 12); },
    right: (s) => { put(s, 'shop', 1); } },
  { name: 'a town at a 20 % tax with no park or shop', town: true, months: 12,
    wrong: (s) => { tax(s, 20); away(s, [...of(s.g, 'park'), ...of(s.g, 'shop')]); },
    right: (s) => { tax(s, 9); put(s, 'park', 3); put(s, 'shop', 2); } },
  { name: 'five factories in the middle of a town', town: true, months: 12,
    wrong: (s) => { const hs = of(s.g, 'house'), m = hs[Math.floor(hs.length / 3)]; s.g.city.money = 2500; away(s, s.g.city.buildings.filter((b) => ['house', 'park', 'shop'].includes(b.type) && Math.hypot(b.x - m.x, b.y - m.y) < 5)); s.mid = m; put(s, 'factory', 5); },
    right: (s) => { away(s, s.made); put(s, 'factory', 2, true); put(s, 'house', 12); put(s, 'park', 2); } },
  { name: 'a town\'s homes far ahead of its jobs', town: true, months: 12,
    wrong: (s) => { away(s, [...of(s.g, 'factory'), ...of(s.g, 'shop')]); put(s, 'house', 30); s.g.city.money = 0; },
    right: (s) => { put(s, 'factory', 2, true); } },
  { name: 'a town in debt: stations it cannot keep', town: true, months: 12,
    wrong: (s) => { s.g.city.money = 25000; put(s, 'fireStation', 20); s.g.city.money = 0; },
    right: (s) => away(s, s.made) },
  { name: 'everybody gone: no work, no services, 20 %', town: true, months: 36,
    wrong: (s) => { tax(s, 20); away(s, s.g.city.buildings.filter((b) => b.type !== 'house')); s.g.city.money = 300; },
    right: (s) => { tax(s, 9); away(s, of(s.g, 'house').filter((h) => !h.residents).slice(0, 12)); put(s, 'factory', 1, true); put(s, 'park', 1); } }
];

const saves = {};
function play(c, level) {
  const ctx = load(), g = ctx.api;
  ctx.seed(5);
  ctx.run('monthDisasters = () => {};');
  if (c.town) {
    const save = saves[level] = saves[level] || saveAt('careful', level, 2, 30).save;
    ctx.run('localStorage.setItem(SAVE_KEY, ' + JSON.stringify(save) + '); city = Storage.loadCity(); city.flood = null; for (const b of city.buildings) b.fire = 0; reindex(); refreshStats();');
    g.repairAll();
  } else g.newCity(level, 3);
  const s = { g, y: g.city.highwayY, town: c.town, made: [], reserve: 0 };
  const st = () => g.city.stats, log = [];
  let bust = false;
  g.GameEvents.on('bankrupt', () => { bust = true; });
  const month = () => { for (let i = 0; i < 40; i++) g.cityUpdate(0.25); if (TRACE && g.city.month % 3 === 0) log.push(st().population + '/$' + Math.round(g.city.money)); };
  const before = c.town ? st().population : 40;
  c.wrong(s);
  let ran = 0;
  if (TRACE) log.push('start $' + Math.round(g.city.money) + ' parks ' + of(g, 'park').length);
  while (ran < c.months && g.city.debtMonths < 2 && !bust) { month(); ran++; }
  const low = st().population, owed = g.city.money;
  if (TRACE) log.push('RIGHT $' + Math.round(owed));
  s.reserve = 100;
  c.right(s);
  if (TRACE) log.push('then $' + Math.round(g.city.money));
  let took = null;
  for (let m = 1; m <= LIMIT && took === null && !bust; m++) {
    advice(s);
    month();
    if (st().population >= before && st().income > st().expense && g.city.money > 0) took = m;
  }
  return { before, low, owed, ran, took, bust, end: st().population, log };
}

const t0 = Date.now();
let failed = 0;
console.log('the mistake'.padEnd(52) + 'level    residents before -> after it   money then   months wrong   months to recover');
for (const c of CASES) for (const level of ['easy', 'medium', 'hard']) {
  const r = play(c, level), ok = r.took !== null && !r.bust;
  if (!ok) failed++;
  console.log(c.name.padEnd(52) + level.padEnd(9) + (r.before + ' -> ' + r.low).padStart(26) + ('$' + Math.round(r.owed)).padStart(13) + String(r.ran).padStart(15) + '   ' +
    (ok ? String(r.took).padStart(17) : 'FAIL: ' + (r.bust ? 'bankrupt' : 'only ' + r.end + ' residents after ' + LIMIT + ' months')));
  if (TRACE) console.log('    ' + r.log.join(' '));
}
console.log((failed ? 'FAIL: ' + failed + ' mistakes a city cannot get over' : 'ok: every city gets over every mistake') + ' (' + CASES.length + ' mistakes x 3 levels, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
process.exit(failed ? 1 : 0);
