'use strict';

// Starglass — sums over stacks: counts, strength, prices, putting creatures into slots. An army is an array of ARMY_SLOTS
// places, each { u: unitId, n } or null (spec/code.md › State). Knows nothing of heroes. Used by sim/, the bot, the screens.

const Army = {
  empty() { return new Array(ARMY_SLOTS).fill(null); },
  // any list of stacks ([{u,n}] or [[unit, n]]) → six places
  from(list) {
    const a = this.empty();
    for (const s of list || []) if (s) this.add(a, Array.isArray(s) ? s[0] : s.u, Array.isArray(s) ? s[1] : s.n);
    return a;
  },
  count(a) { return (a || []).reduce((n, s) => n + (s ? s.n : 0), 0); },
  isEmpty(a) { return !this.count(a); },
  hp(a) { return (a || []).reduce((n, s) => n + (s ? s.n * UNITS[s.u].hp : 0), 0); },
  // the oil of a day depends on it; an empty army is quick
  slowest(a) { let v = Infinity; for (const s of a || []) if (s) v = Math.min(v, UNITS[s.u].speed); return v === Infinity ? 8 : v; },
  room(a, u) { return a.some((s) => !s || s.u === u); },
  add(a, u, n) {
    if (n <= 0) return true;
    let i = a.findIndex((s) => s && s.u === u);
    if (i < 0) i = a.findIndex((s) => !s);
    if (i < 0) return false;
    if (a[i]) a[i].n += n; else a[i] = { u, n };
    return true;
  },
  // the creature a side's castle gives for a tier (up = the upgraded one, null when there is none)
  unitOf(side, tier, up) {
    const people = SIDE_PEOPLE[side], ids = Object.keys(UNITS);
    const later = new Set(ids.map((id) => UNITS[id].up).filter(Boolean));
    const base = ids.find((id) => UNITS[id].people === people && UNITS[id].tier === tier && !later.has(id));
    return up ? (base && UNITS[base].up) || null : base || null;
  },
  baseOf(u) { return Object.keys(UNITS).find((id) => UNITS[id].up === u) || u; },
  // how much one creature is worth in a fight: hits × health under a root (two equal halves are as good as the whole)
  unitPower(id) {
    const u = UNITS[id];
    const hit = (u.min + u.max) / 2 * (1 + u.att * 0.05), last = u.hp * (1 + u.def * 0.05);
    return Math.sqrt(hit * last) * (1 + (u.shots ? 0.2 : 0) + (u.fly ? 0.08 : 0) + (u.speed - 5) * 0.02);
  },
  power(a) { let p = 0; for (const s of a || []) if (s) p += s.n * this.unitPower(s.u); return p; },
  gold(a) { let g = 0; for (const s of a || []) if (s) g += s.n * (UNITS[s.u].cost.gold || 0); return g; },
  // what an army mostly is, for the Regent's memory: 'shooters' | 'flyers' | 'front'
  style(a) {
    const k = { shooters: 0, flyers: 0, front: 0 };
    for (const s of a || []) if (s) k[UNITS[s.u].shots ? 'shooters' : UNITS[s.u].fly ? 'flyers' : 'front'] += s.n * this.unitPower(s.u);
    return Object.keys(k).sort((x, y) => k[y] - k[x])[0];
  },
  peoples(a) { return new Set((a || []).filter(Boolean).map((s) => UNITS[s.u].people)).size; },
  // moves all of `from` that fits into `to`; true when nothing is left behind
  merge(from, to) {
    for (let i = 0; i < from.length; i++) if (from[i] && this.add(to, from[i].u, from[i].n)) from[i] = null;
    return this.isEmpty(from);
  }
};
