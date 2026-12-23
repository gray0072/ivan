'use strict';

// Kingdoms of Life — chapter 5's light and the dark (session 14c; spec/chapter5.md › 7.2, 9.1–9.2, decisions 8–10). No DOM.
//   - Light: a planet number like O₂ (`CHAPTERS[n].light`, the start in %; G.light, kept in the save). A pulse with
//     `light` (by difficulty: chapter 5's asteroid, Easy 10, Medium 5, Hard 0) sets it (pulseLight, called by
//     sim/chapter.js pulse). Every photosynthesis is × Light / 100 (lightMult): the Algae Gardens and the Meadows
//     (sim/processes.js processCap, so their O₂ too), Flora's Nests (sim/traits.js nestSugar), the Sugar an army makes
//     (`sugarDaily`, chlorophyll's `sugarNight`: sim/economy.js armySugar); Flora's forest does not grow under
//     LIGHT_LOW (sim/traits.js growForest), and no new garden or Meadow is built under it (lightRefusal, sim/colony.js
//     canBuild: the way out is the survival list — the creatures of the dark). A chapter without `light` has none:
//     Light 100 everywhere, no chip (chapters 1–4 do not change).
//   - The wild food chain starves in the dark week (a pulse field `starve`: [{ after: days, links: [1, 2] } …]): the
//     pulse remembers its day (G.starve); on that day + `after` (starveCome, called by sim/economy.js endDay) every wild
//     stack — guards, dwellings' guards, hunters, the Master of the Era — of those food chain links that does not
//     tolerate 🌑, on a tile whose biome becomes 🌑 at the end, starves; a group with none left leaves the map (what it
//     guarded is free). The deep was dark already and does not change: its guards stay. **Never the player's
//     stacks**: they change only at the end, by the condition the child was told about from day 1. The Master starving
//     is not a win (G.bossStarved, sim/chapter.js catastrophe). Emits `starve { k, links, day, gone: [{ id, x, y, u,
//     hunter, boss }] }`.
//   - 🌑 Dark, who lives in it: sim/habitat.js darkWhyOf, darkCount (a garrison's 🌑 count) and the reasons' words.
// Used by sim/processes.js, sim/economy.js, sim/traits.js, sim/colony.js, sim/chapter.js, ui/light.js, ui/hud.js,
// ui/cards.js, ui/colony.js and the tools (economy-check, evolution-check, chapter-check).

// does the chapter have the Light number (chapter 5)
function lightOn(ch) { const c = CHAPTERS[ch || (G && G.chapter) || 1]; return !!c && typeof c.light === 'number'; }
// the planet's Light now, in % (100 in a chapter without it)
function lightNow() { return G && lightOn() && typeof G.light === 'number' ? G.light : 100; }
// the factor of every photosynthesis (1 in a chapter without Light)
function lightMult() { return lightNow() / 100; }
// Light is low (the dark week): no forest grows, no new garden or Meadow is built
function lightLow() { return lightOn() && lightNow() < LIGHT_LOW; }
// the pulse that sets the Light (chapter 5's asteroid) → { i, day, light } or null; `light` by this game's difficulty
function lightPulse() {
  if (!lightOn()) return null;
  const P = catPulses(), i = P.findIndex((p) => p.light !== undefined);
  return i < 0 ? null : { i, day: pulseDay(i), light: lightOf(P[i]) };
}
function lightOf(p) { return typeof p.light === 'number' ? p.light : p.light[G.difficulty]; }

// the Sugar a day of every photosynthesis of a colony at a Light → { n, full }: the Algae Garden and the Meadow (their
// capacity) and Flora's Nests — `n` at the Light given, `full` at Light 100 (the Light card, the impact's pop-up)
function colonyPhoto(col, light) {
  const was = G.light;
  let n = 0, full = 0;
  G.light = 100;
  for (const k in col.b) { const B = BUILDINGS[k]; if (B && B.process && PROCESSES[B.process].light) full += processCap(col, k); }
  full += typeof colonyNestSugar === 'function' ? colonyNestSugar(col) : 0;
  G.light = light;
  for (const k in col.b) { const B = BUILDINGS[k]; if (B && B.process && PROCESSES[B.process].light) n += processCap(col, k); }
  n += typeof colonyNestSugar === 'function' ? colonyNestSugar(col) : 0;
  G.light = was;
  return { n, full };
}

// a pulse with `light` (sim/chapter.js pulse) → { was, now, cols: [{ col, was, now }] } or null; with `starve` it
// remembers its day for starveCome
function pulseLight(p) {
  if (!lightOn() || p.light === undefined) return null;
  const was = lightNow(), now = lightOf(p);
  const cols = G.colonies.filter((c) => !c.dead).map((c) => ({ col: c.id, was: colonyPhoto(c, was).n, now: colonyPhoto(c, now).n })).filter((e) => e.was > 0);
  G.light = now;
  if (p.starve) G.starve = { day: G.day, steps: p.starve.map((s) => ({ after: s.after, links: s.links.slice(), done: false })) };
  return { was, now, cols };
}

// the next starving step → { k, day, links } or null (the threat card, the mentor)
function nextStarve() {
  if (!G.starve) return null;
  const k = G.starve.steps.findIndex((s) => !s.done);
  return k < 0 ? null : { k, day: G.starve.day + G.starve.steps[k].after, links: G.starve.steps[k].links };
}
// will a wild stack starve at a step of these links: its link is one of them, it does not live in the dark, and its
// tile's biome becomes 🌑 at the end (the deep was dark already: it lives on what falls from above)
function starves(s, links, x, y) {
  const U = UNITS[s.u], fin = condAfter(biomeAt(x, y));
  return links.includes(U.link) && !tolOf(s).includes('dark') && !!fin && fin.includes('dark');
}
// session 14e: the day a wild group starves away in the dark week (the Master of the Era: "beat it before the dark") →
// the day, or null when it lives through the dark week (the deep's guards, the eaters of dead things) or the chapter
// has no `starve`; before the impact from the pulse's data, after it from G.starve
function starveDayOf(n) {
  if (!n || !lightOn()) return null;
  const P = catPulses(), i = P.findIndex((p) => p.starve);
  if (i < 0) return null;
  const steps = G.starve ? G.starve.steps : P[i].starve, day0 = G.starve ? G.starve.day : pulseDay(i);
  const left = n.army.filter((s) => s.n > 0).slice();
  for (const st of steps) {
    for (let j = left.length - 1; j >= 0; j--) if (starves(left[j], st.links, n.x, n.y)) left.splice(j, 1);
    if (!left.length) return day0 + st.after;
  }
  return null;
}
// the Master of the Era's day of starving, or null (the threat card, its card, the stars)
function bossStarveDay() { return starveDayOf(G.neutrals.find((n) => n.boss)); }

// the steps of the dark week that have come by today (sim/economy.js endDay) → [{ k, links, day, gone }] or null
function starveCome() {
  if (!G.starve || G.after || G.result) return null;
  const out = [];
  G.starve.steps.forEach((st, k) => {
    if (st.done || G.day < G.starve.day + st.after) return;
    st.done = true;
    const gone = [];
    for (const n of G.neutrals) {
      const first = n.army[0] && n.army[0].u;
      n.army = n.army.filter((s) => !starves(s, st.links, n.x, n.y));
      if (!n.army.some((s) => s.n > 0)) gone.push({ n, u: first });
    }
    G.neutrals = G.neutrals.filter((n) => !gone.some((g) => g.n === n));
    if (gone.some((g) => g.n.boss)) G.bossStarved = true;
    if (G.hunterAttack && gone.some((g) => g.n.id === (G.hunterAttack.n && G.hunterAttack.n.id || G.hunterAttack.n))) G.hunterAttack = null;
    const rec = { k, links: st.links.slice(), day: G.day, gone: gone.map((g) => ({ id: g.n.id, x: g.n.x, y: g.n.y, u: g.u, hunter: !!g.n.hunter, boss: !!g.n.boss })) };
    if (!G.starved) G.starved = [];
    G.starved.push(rec);
    GameEvents.emit('starve', rec);
    out.push(rec);
  });
  return out.length ? out : null;
}

// session 14c: no new garden or Meadow in the dark (sim/colony.js canBuild) → a refusal with its one way out (the
// survival list: the creatures that live in the dark), or null
function lightRefusal(col, key) {
  const B = BUILDINGS[key];
  if (!lightLow() || !B || !B.process || !PROCESSES[B.process].light) return null;
  return refuse('Light is {n} %: plants make almost no Sugar in the dark. Keep your Sugar for creatures that live in the dark.', { n: lightNow() }, { go: { kind: 'survival' }, dark: true });
}
