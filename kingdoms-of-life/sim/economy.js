'use strict';

// Kingdoms of Life — the day and the week (spec/adventure.md › Day and week, spec/life.md). endDay: the sources and
// the colonies give atoms, the colony processes run (sim/processes.js), the hunters move (sim/hunters.js), the
// day counter goes on, the Leaders get their move points back, a new week starts every DAYS_PER_WEEK days (the
// mutation of the week: sim/evolution.js), and the catastrophe comes on G.catDay (sim/chapter.js, session 5b). A later
// file adds itself to a hook by defining the function the hook names (runProcesses, moveHunters, mutationOfWeek,
// catastrophe): until then the hook does nothing. No DOM: emits `dayEnd`, `weekStart`. Used by game.js (End day), the cheats and the tools.

// the atoms the player gets each day: { C, N, P } and the list of where they come from
function dailyIncome() {
  const inc = { C: 0, N: 0, P: 0 }, from = [];
  for (const o of G.objects) {
    if (o.t !== 'source' || o.owner !== 'player') continue;
    // (session 12c, `rotWood`: the white-rot fungus near Peat or litter gives its carbon back × ROT_WOOD_MULT, sim/air.js)
    const n = o.amount * (typeof rotMult === 'function' ? rotMult(o) : 1);
    inc[o.atom] += n;
    for (const k in o.extra) inc[k] += o.extra[k];
    from.push({ name: o.name, atom: o.atom, n });
  }
  for (const c of G.colonies) {
    const n = c.capital ? CENTRE_C[(c.b.centre || 1) - 1] : SETTLE_C;
    inc.C += n;
    from.push({ name: c.capital ? 'Capital' : 'Settlement', atom: 'C', n });
    // session 11d, `fixNitrogen`: soil bacteria in the garrison take N from the air (sim/traits.js)
    const fix = typeof colonyFixN === 'function' ? colonyFixN(c) : 0;
    if (fix) { inc.N += fix; from.push({ name: 'Soil bacteria', atom: 'N', n: fix }); }
    // session 12c: a Coal Seam (a Peat Bog after the swamp dried, sim/air.js)
    const seam = typeof coalSeamC === 'function' ? coalSeamC(c) : 0;
    if (seam) { inc.C += seam; from.push({ name: 'Coal Seam', atom: 'C', n: seam }); }
    // session 11c: the litter of the Archaeopteris Grove (PROCESSES[…].litterC by the level)
    for (const k in c.b) {
      const B = BUILDINGS[k], P = B && B.process && PROCESSES[B.process];
      const lit = P && P.litterC ? P.litterC[c.b[k] - 1] || 0 : 0;
      if (lit) { inc.C += lit; from.push({ name: buildingName(k, c.b[k]), atom: 'C', n: lit }); }
    }
  }
  return { inc, from };
}

// the Sugar the Leaders' armies make each day: SUGAR_DAILY for each creature that photosynthesises in the army
// (`sugarDaily`: the stromatolite's cyanobacteria)
// session 11c: and a Leader that carries chlorophyll (`sugarNight`) on a tile with light
function armySugar() {
  let n = 0;
  for (const l of G.leaders) {
    for (const s of l.army) if (UNITS[s.u].traits.includes('sugarDaily')) n += s.n * SUGAR_DAILY;
    const night = leaderBonus(l, 'sugarNight');
    if (night && armyCount(l.army) && photoOf(biomeAt(l.x, l.y)) > 0) n += night;
  }
  // session 14c: × the planet's Light (sim/light.js; a chapter without Light keeps its numbers)
  return typeof lightOn === 'function' && lightOn() ? Math.round(n * lightMult()) : n;
}

function endDay() {
  if (G.result) return null;   // the chapter is over (sim/chapter.js)
  const { inc } = dailyIncome();
  for (const k in inc) G.stock[k] += inc[k];
  // session 12b: Flora's Nests make Sugar too (sim/traits.js nestSugar)
  const sugar = armySugar() + (typeof nestSugar === 'function' ? nestSugar() : 0);
  if (sugar) G.stock.sugar += sugar;
  const made = typeof runProcesses === 'function' ? runProcesses() : null;
  // session 12c: the Peat Bogs bury what carbon they take after the night's molecules (sim/air.js)
  const bog = typeof runBogs === 'function' ? runBogs() : null;
  const hunters = typeof moveHunters === 'function' ? moveHunters() : null;
  G.day++;
  for (const l of G.leaders) l.mp = leaderMaxMp(l);
  let week = null;
  if ((G.day - 1) % DAYS_PER_WEEK === 0) week = startWeek();
  // session 11e: a pulse of the catastrophe before its end (sim/chapter.js pulse; chapter 2's "The reef dies")
  let pulse = null;
  if (!G.after && typeof pulseCome === 'function') pulse = pulseCome();
  // session 14c: the wild food chain starves in the dark week, link by link (sim/light.js)
  const starve = typeof starveCome === 'function' ? starveCome() : null;
  if (!G.after && G.day >= G.catDay && typeof catastrophe === 'function') catastrophe();
  // made: runProcesses() → { made, o2, short }; hunters: moveHunters() → what they did ({ kind: 'source' | 'raid' | 'attack' … })
  const out = { day: G.day, inc, sugar, made, week, hunters, pulse };
  if (bog) out.bog = bog;
  if (starve) out.starve = starve;
  GameEvents.emit('dayEnd', out);
  return out;
}

// a new week: the last week's breathing takes its oxygen (sim/processes.js), neutrals grow, the Nests get their
// growth (sim/colony.js nestGrowth: half in a settlement), the creature dwellings the player owns too (sim/objects.js,
// session 8a), the hunters come out from HUNTER_START_WEEK
function startWeek() {
  const week = weekOf(G.day);
  const breath = typeof breatheWeek === 'function' ? breatheWeek() : null;
  for (const n of G.neutrals) {
    if (n.boss) continue;
    for (const s of n.army) s.n = Math.ceil(s.n * (1 + NEUTRAL_GROWTH));
    if (n.hunter && week >= HUNTER_START_WEEK) n.active = true;
  }
  for (const c of G.colonies) {
    for (const k in c.b) {
      const t = BUILDINGS[k] && BUILDINGS[k].tier;
      if (!t || !c.b[k]) continue;
      c.avail[t] = (c.avail[t] || 0) + nestGrowth(c, t);
    }
  }
  // session 13c: the monsoon's new week first (the wadis turn, the Leaders on them move; sim/water.js)
  const weather = typeof monsoonWeek === 'function' ? monsoonWeek(week) : null;
  const polyps = typeof growDwellings === 'function' ? growDwellings() : 0;
  // session 12b: forest grows round Flora's colonies (sim/traits.js growForest)
  const forest = typeof growForest === 'function' ? growForest() : [];
  const mutation = typeof mutationOfWeek === 'function' ? mutationOfWeek() : null;
  const out = { week, mutation, breath, polyps, forest };
  if (weather) out.weather = weather;
  // session 12c: a fire week (chapter 3, planet O₂ from FIRE_RISK_O2: sim/air.js)
  const fire = typeof fireWeek === 'function' ? fireWeek() : null;
  if (fire) out.fire = fire;
  GameEvents.emit('weekStart', out);
  return out;
}
