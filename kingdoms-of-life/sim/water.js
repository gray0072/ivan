'use strict';

// Kingdoms of Life — chapter 4's water (session 13c; spec/chapter4.md › 5.1, 7.2, 9.1–9.2, decision 9). No DOM.
//   - The monsoon: CHAPTERS[n].monsoon gives each week's weather by difficulty, 'wet' or 'dry' (a calendar the child
//     sees in the HUD; a game week stands for a season). A week changes three things and nothing else: the rain of a
//     biome with `rain: { wet, dry }` (the Red Desert, the Conifer Upland: a land colony's Water a day), a biome with
//     `byWeek: { wet: cond, dry: cond }` (the wadi: a river tile in a wet week, desert in a dry one — sim/map.js condAt
//     reads it, so the realms, the paths and the flyers follow), and Flora's forest, which grows on desert tiles only in
//     a wet week (sim/traits.js forestable). A chapter without `monsoon` has no weather (null everywhere).
//   - The change at a week's start (economy.js startWeek → monsoonWeek): a Leader or a hunter whose army cannot breathe
//     on its tile any more (a water army on a dried wadi, a land army on a wadi that filled) moves to the nearest tile
//     where it breathes (sim/chapter.js breathFree); the colonies whose Water drops are listed for the week's pop-up.
//     A path never lets a day end on a wadi on the last day of a week whose next week turns it (sim/path.js wadiTrap).
//   - Water a day of a land colony (sim/colony.js colonyWater): the biome's rain of the week + WATER_NEAR near water
//     (a river, a ford, the rift — `nearWater` —, a lake after pulse 1, a waterhole, a wadi in a wet week) + Roots + the
//     root-web fungus (`waterRoots`: WATER_ROOTS_MIN of them in the garrison give WATER_ROOTS).
//   - Waterholes (map objects `waterhole`, HMM3's Oasis): a Leader that steps on one drinks — its army has no ☀
//     penalty (no × move, no −Speed −Defence) for WATERHOLE_DAYS days, through leaderTolerates (sim/blueprints.js).
//     Once per Leader per week (l.drankWeek); l.drink is the last day of the drink. Salt (`seaDrink`) makes a step next
//     to a sea, lake or river tile a drink too.
// Emits `drank`. Used by sim/map.js, sim/colony.js, sim/path.js, sim/realms.js, sim/leader.js, sim/economy.js,
// sim/traits.js, sim/blueprints.js, render/, ui/ and the tools.

// ── the monsoon ──

// this game's calendar of weeks, or null (a chapter without a monsoon)
function monsoonList() {
  const m = typeof G !== 'undefined' && G && CHAPTERS[G.chapter] && CHAPTERS[G.chapter].monsoon;
  return m ? (m[G.difficulty] || m.medium) : null;
}
// the weather of a week: 'wet' | 'dry' | null (the calendar repeats after its last week)
function weatherOf(week) { const l = monsoonList(); return l ? l[(Math.max(1, week) - 1) % l.length] : null; }
function weatherNow() { return weatherOf(weekOf(G.day)); }
// the next week whose weather is not this week's → { week, day (its first day), left (days until), weather } or null
function weatherChange() {
  const l = monsoonList();
  if (!l) return null;
  const w = weekOf(G.day), now = weatherOf(w);
  for (let k = w + 1; k <= w + l.length; k++) {
    if (weatherOf(k) === now) continue;
    const day = (k - 1) * DAYS_PER_WEEK + 1;
    return { week: k, day, left: day - G.day, weather: weatherOf(k) };
  }
  return null;
}
// the conditions of a biome that changes by the week (the wadi) in a week, or null (it does not)
function weekCond(b, week) {
  const B = BIOMES[b];
  if (!B || !B.byWeek) return null;
  const w = weatherOf(week);
  return w ? B.byWeek[w] : null;
}
// the rain of a biome in a week (a land colony's Water a day from the sky): `rain` by the weather, else its `water`
function biomeRain(b, week) {
  const B = BIOMES[b], w = B.rain ? weatherOf(week) : null;
  return w ? B.rain[w] : (B.water || 0);
}
// a wadi (or any tile of a `byWeek` biome) is a trap for an army on day `d` of a path (0 today): that day is the last of
// its week and the next week makes the tile one a stack of the army cannot breathe on
function wadiTrap(army, x, y, d) {
  const b = biomeAt(x, y);
  if (!BIOMES[b].byWeek || !army.some((s) => s.n > 0)) return false;
  const day = G.day + d;
  if (day % DAYS_PER_WEEK !== 0) return false;
  const c = weekCond(b, weekOf(day) + 1), r = realmConds(c);
  return r.length > 0 && army.some((s) => s.n > 0 && !canLive(s, r));
}
// the new week's weather → { week, weather, was, changed, moved: [{ l, from, to }], hunters, dry: [{ col, was, n }] } or
// null (no monsoon). Called by economy.js startWeek (G.day is the week's first day)
function monsoonWeek(week) {
  const now = weatherOf(week);
  if (!now) return null;
  const was = week > 1 ? weatherOf(week - 1) : now;
  const out = { week, weather: now, was, changed: was !== now, moved: [], hunters: 0, dry: [], wet: [] };
  // only an army on a tile that the week turns (a wadi): one that stands where it cannot breathe for other reasons stays
  const turned = (x, y) => !!BIOMES[biomeAt(x, y)].byWeek;
  for (const l of G.leaders) {
    if (!l.army.some((s) => s.n > 0) || !turned(l.x, l.y) || !notBreathing(l.army, l.x, l.y).length) continue;
    const t = breathFree(l);
    if (!t) continue;
    out.moved.push({ l: l.id, from: { x: l.x, y: l.y }, to: t });
    l.x = t.x; l.y = t.y; l.plan = null;
    reveal(t.x, t.y, leaderSight(l));
  }
  for (const n of G.neutrals) {
    if (!n.hunter || !n.army.some((s) => s.n > 0) || !turned(n.x, n.y) || !notBreathing(n.army, n.x, n.y).length) continue;
    const t = breathFree(n);
    if (t) { n.x = t.x; n.y = t.y; n.path = []; out.hunters++; }
  }
  if (week > 1) for (const c of G.colonies) {
    if (c.dead) continue;
    const a = colonyWater(c, week - 1), b = colonyWater(c, week);
    if (a && b && b.n < a.n) out.dry.push({ col: c.id, was: a.n, n: b.n });
    if (a && b && b.n > a.n) out.wet.push({ col: c.id, was: a.n, n: b.n });
  }
  return out;
}

// ── water near a colony ──

// a waterhole within WATER_NEAR_R of (x, y)
function waterholeNear(x, y) {
  return G.objects.some((o) => o.t === 'waterhole' && Math.abs(o.x - x) <= WATER_NEAR_R && Math.abs(o.y - y) <= WATER_NEAR_R);
}
// `waterRoots` in a land colony's garrison (the root-web fungus) → the Water a day it gives (0 or WATER_ROOTS)
function waterRootsOf(col) {
  let n = 0;
  for (const s of col.garrison || []) if (s.n > 0 && (UNITS[s.u].traits || []).includes('waterRoots')) n += s.n;
  return n >= WATER_ROOTS_MIN ? WATER_ROOTS : 0;
}

// ── waterholes and the drink ──

function waterholeDays() { return WATERHOLE_DAYS[G.difficulty] || WATERHOLE_DAYS.medium; }
// the days of a drink left, today included (0: none)
function drinkLeft(l) { return l && l.drink && l.drink >= G.day ? l.drink - G.day + 1 : 0; }
// may a Leader drink this week (once per Leader per week)
function canDrink(l) { return l.drankWeek !== weekOf(G.day); }
// the drink: no ☀ penalty for waterholeDays() days → { days, how } or null (drunk already this week)
function drink(l, how) {
  if (!canDrink(l)) return null;
  const days = waterholeDays();
  l.drankWeek = weekOf(G.day);
  l.drink = G.day + days - 1;
  G.stats.drinks = (G.stats.drinks || 0) + 1;
  GameEvents.emit('drank', { leader: l, how, days });
  return { days, how };
}
// salt's `seaDrink`: a tile of the water realm (a sea, the lake, the river, a wet wadi) next to the Leader
function seaNear(x, y) {
  for (const [dx, dy] of DIRS8) {
    const tx = x + dx, ty = y + dy;
    if (inMap(tx, ty) && passable(tx, ty) && (condAt(tx, ty) || []).includes('water')) return true;
  }
  return false;
}
// a step of a Leader with salt next to the water → the drink, or null
function trySeaDrink(l) {
  if (!leaderBonus(l, 'seaDrink') || !canDrink(l) || !seaNear(l.x, l.y)) return null;
  return drink(l, 'sea');
}
