'use strict';

// Kingdoms of Life — chapter 6's climate and warm blood (session 16c; spec/chapter6.md › 6.8, 7.2–7.3, 9.2–9.3,
// decisions 3, 8, 15 and 17). No DOM.
//   - Temperature: a planet number that explains and decides nothing (decision 15). `CHAPTERS[n].temp` is the start
//     (°C), each pulse's `temp` the value it sets (chapter 6: 27 → 20 → 16 → 9). tempNow() is the last pulse with `temp`
//     that has come (pulsesDone), so it needs no save field and a save always has it right; tempSteps() lists the start
//     and the pulses with their day, °C and the CO₂ bar's value of the same step (`co2Start`, a pulse's `co2`: sim/air.js
//     pulseAir sets G.co2 from it). A chapter without `temp` has no chip (chapters 1–5 do not change).
//   - Warm blood eats (› 9.2): every stack of `warm: true` creatures (data/units.js: the Mammals, the birds, the seals and
//     whales, the hive; of any kingdom, wild ones that joined too) in a Leader's army or a live colony's garrison eats
//     Sugar each night, after the Sugar of the day came in and the night's molecules were made (sim/economy.js endDay
//     calls feedWarm after runBogs): count × WARM_FOOD by its level (› 6.8: 0.02 … 0.4). An army or a garrison is one
//     "eater": its food is the sum of its warm stacks; the stock stays whole numbers, so each eater keeps the part of a
//     Sugar it ate but did not pay yet (`warmCarry` on the Leader or the colony, between −0.5 and 0.5) and pays
//     Math.round(carry + food) tonight — over the nights it pays exactly its food. The Leaders' armies eat first (in
//     G.leaders order), then the garrisons (the capital first). An eater whose Sugar is not there tonight eats nothing
//     and its warm stacks are **hungry** (`s.hungry`) until a night they eat: −HUNGRY_ATT Attack in battle (sim/combat.js
//     battleStack). Hunger never kills a stack and never takes creatures (the 15b rule). An army whose Leader carries
//     fat (the bonus flag `warmFree`, set by 16d's blueprint) eats nothing and is never hungry.
//     warmPlan(sugar) is the night's plan with no change to G (the stock card's "i" and its net: sim/economy.js
//     dayFlows; the hint: ui/climate.js); feedWarm() applies it and emits `warmFed { used, ate, hungry, free }`.
// Used by sim/economy.js, sim/combat.js, ui/climate.js, ui/hud.js, ui/cards.js, ui/troops.js, ui/creature.js,
// ui/battle.js and the tools (economy-check, evolution-check).

// ── Temperature ──

// does the chapter have the Temperature number (chapter 6)
function tempOn(ch) { const c = CHAPTERS[ch || (G && G.chapter) || 1]; return !!c && typeof c.temp === 'number'; }
// the planet's mean temperature now in °C (null in a chapter without it): the last pulse with `temp` that has come
function tempNow() {
  if (!G || !tempOn()) return null;
  const P = catPulses(), done = Math.min(pulsesDone(), P.length);
  let t = chapterData().temp;
  for (let i = 0; i < done; i++) if (typeof P[i].temp === 'number') t = P[i].temp;
  return t;
}
// the steps of the Temperature card → [{ i (the pulse's index, -1 the start), name, icon, day, temp, co2, done, now }]
function tempSteps() {
  if (!tempOn()) return [];
  const ch = chapterData(), P = catPulses(), done = Math.min(pulsesDone(), P.length);
  const out = [{ i: -1, name: null, icon: null, day: 1, temp: ch.temp, co2: typeof ch.co2Start === 'number' ? ch.co2Start : null, done: true }];
  P.forEach((p, i) => {
    if (typeof p.temp !== 'number') return;
    out.push({ i, name: p.name, icon: p.icon, day: pulseDay(i), temp: p.temp, co2: typeof p.co2 === 'number' ? p.co2 : null, done: i < done });
  });
  let k = 0;
  out.forEach((s, j) => { if (s.done) k = j; });
  out[k].now = true;
  return out;
}

// ── Warm blood eats ──

const r3 = (x) => Math.round(x * 1000) / 1000;
// is a stack (or a creature id) warm-blooded
function isWarm(s) { const U = UNITS[typeof s === 'string' ? s : s && s.u]; return !!(U && U.warm); }
// the Sugar one warm creature of this kind eats a night (0 for a cold-blooded one)
function warmFoodOf(u) { const U = UNITS[u]; return U && U.warm ? WARM_FOOD[U.tier - 1] || 0 : 0; }
// the Sugar a stack eats a night
function stackFood(s) { return s && s.n > 0 ? s.n * warmFoodOf(s.u) : 0; }
// the Sugar an army or a garrison eats a night (a fraction: › 6.8)
function armyFood(army) { return r3((army || []).reduce((a, s) => a + stackFood(s), 0)); }
// does the Leader carry fat: its army's warm creatures eat nothing (16d's blueprint sets the flag `warmFree`)
function warmFree(l) { return !!(l && typeof leaderBonus === 'function' && leaderBonus(l, 'warmFree')); }

// every army and garrison with warm creatures → [{ leader | col, who, ref, stacks, food, free, pay }]: `food` the
// Sugar a night (a fraction), `pay` the whole Sugar it takes tonight (its carry counted), `who` an English name for
// tr() (a Leader's name) or the colony's name
function warmEaters() {
  const out = [];
  for (const l of G.leaders) {
    const stacks = l.army.filter((s) => stackFood(s) > 0);
    if (!stacks.length) continue;
    const free = warmFree(l), food = free ? 0 : armyFood(stacks);
    out.push({ leader: l.id, who: l.name, ref: l, stacks, food, free, pay: free ? 0 : Math.max(0, Math.round((l.warmCarry || 0) + food + 1e-9)) });
  }
  const cols = G.colonies.filter((c) => !c.dead).sort((a, b) => (b.capital ? 1 : 0) - (a.capital ? 1 : 0));
  for (const c of cols) {
    const stacks = (c.garrison || []).filter((s) => stackFood(s) > 0);
    if (!stacks.length) continue;
    const food = armyFood(stacks);
    out.push({ col: c.id, who: typeof colonyName === 'function' ? colonyName(c) : (c.capital ? 'Capital' : 'Settlement'), ref: c, stacks, food, free: false,
      pay: Math.max(0, Math.round((c.warmCarry || 0) + food + 1e-9)) });
  }
  return out;
}
// the night's meal from this much Sugar (no change to G) → { list: [eater + { ate }], used, food (the Sugar a night of
// them all), hungry: [eater] }; an eater that pays 0 tonight eats (its carry grows), one whose Sugar is not left is hungry
function warmPlan(sugar) {
  const list = warmEaters();
  let left = Math.max(0, sugar || 0);
  for (const e of list) {
    e.ate = e.free || e.pay <= left;
    if (e.ate) left -= e.pay;
  }
  return { list, used: list.reduce((a, e) => a + (e.ate ? e.pay : 0), 0), food: r3(list.reduce((a, e) => a + e.food, 0)), hungry: list.filter((e) => !e.ate) };
}
// tonight's meal (sim/economy.js endDay, after the night's molecules) → { used, ate, hungry, free } or null when no
// warm creature is in the player's armies and garrisons; sets `hungry` on the stacks that did not eat and clears it on
// every other stack of the player
function feedWarm() {
  for (const l of G.leaders) for (const s of l.army) if (s.hungry) delete s.hungry;
  for (const c of G.colonies) for (const s of c.garrison || []) if (s.hungry) delete s.hungry;
  const plan = warmPlan(G.stock.sugar || 0);
  if (!plan.list.length) return null;
  const rec = { used: plan.used, ate: [], hungry: [], free: [] };
  const name = (e) => (e.leader ? { leader: e.leader, who: e.who } : { col: e.col, who: e.who });
  for (const e of plan.list) {
    if (e.free) { rec.free.push(name(e)); continue; }
    if (e.ate) {
      e.ref.warmCarry = r3((e.ref.warmCarry || 0) + e.food - e.pay);
      rec.ate.push(Object.assign(name(e), { n: e.pay, food: e.food }));
    } else {
      // (a skipped meal is not owed: the next night starts from nothing)
      e.ref.warmCarry = 0;
      for (const s of e.stacks) s.hungry = true;
      rec.hungry.push(Object.assign(name(e), { n: e.pay, food: e.food, stacks: e.stacks.map((s) => ({ u: s.u, n: s.n })) }));
    }
  }
  G.stock.sugar = (G.stock.sugar || 0) - plan.used;
  GameEvents.emit('warmFed', rec);
  return rec;
}
// the warm creatures of the player now → { food (Sugar a night of all of them, fat counted), stacks, hungry (stacks) }
function warmNow() {
  const list = warmEaters();
  const stacks = list.flatMap((e) => e.stacks);
  return { food: r3(list.reduce((a, e) => a + e.food, 0)), stacks, hungry: stacks.filter((s) => s.hungry), eaters: list };
}
