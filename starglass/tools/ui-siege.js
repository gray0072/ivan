'use strict';

// Starglass — what tools/ui-play.js does in a city under siege (mission 5), until the ring breaks: BRAIN joins the script in the page (Brain.city), `answer`
// closes the windows of the siege as a player would. It looks only at what the panel and the windows show: who comes, to which gate, when, how it would go.
//   the strongest hero: into the gate of tonight; else out to a captain he can beat; else home for troops, a cold lamp, a camp; the evening in the next gate
//   the second hero: the other gate of tonight, or the lamps

const BRAIN = `Object.assign(window.Brain, { ready: {}, city(heroes) {
  for (let i = 0; i < Math.min(2, heroes.length); i++) {
    const h = heroes[i]; if (this.ready[h.id] === G.day) continue;
    const t = this.post(h, i);
    if (!t || (t.x === h.x && t.y === h.y)) { this.ready[h.id] = G.day; continue; }
    if (h.id !== Play.sel) return { choose: h.id };
    return t;
  }
  return null;
}, post(h, i) {
  const reach = Path.flood(h, h.oil), near = (o) => { let v = Infinity; for (let d = 0; d < 9; d++) v = Math.min(v, reach(o.x + d % 3 - 1, o.y + Math.floor(d / 3) - 1)); return v; };
  const S = Siege.storms(), power = Heroes.power(h), at = (o, id) => ({ x: o.x, y: o.y, l: 0, id }), ok = (o, id) => !this.skip.has(id) && near(o) <= h.oil, c = Play.home()[0];
  const inside = S.find((p) => p.kind === 'inside'); if (inside) { const f = World.hero(inside.hero); if (!i && power > 1.05 * Heroes.power(f) && ok(f, f.id)) return at(f, f.id); return c && !c.guest && ok(c, c.id) ? at(c, c.id) : null; }
  const tonight = S.filter((p) => p.due <= G.day), gate = (p) => { const o = G.objects[p.target.gate]; return ok(o, o.id) && (!World.heroAt(o.x, o.y, 0) || World.heroAt(o.x, o.y, 0) === h) ? at(o, o.id) : null; };
  const wait = c ? Army.power(c.garrison) : 0;
  if (!i && c && wait > 0.12 * power && ok(c, c.id) && near(c) < h.oil * (tonight.length ? 0.5 : 1)) return at(c, c.id);
  if (!i) for (const p of S) { const f = World.hero(p.hero); if ((!tonight.length || tonight.includes(p)) && power > 1.3 * Heroes.power(f) && ok(f, f.id)) return at(f, f.id); }
  if (tonight[i]) return gate(tonight[i]);
  if (i && tonight.length) return null;
  for (const id in Siege.data().works) { const o = G.objects[id]; if (o.owner !== 'you' && o.state !== 'down' && ok(o, id) && !Economy.short('you', SIEGE.relight) && !S.some((p) => p.way.includes(id))) return at(o, id); }
  if (!i) for (const id in Siege.data().camps) { const o = G.objects[id]; if (!G.siege.burnt.includes(id) && ok(o, id) && power > 2 * Fights.guess(h, o)) return at(o, id); }
  if (!i) for (const id in G.objects) { const o = G.objects[id]; if (['pile', 'chest', 'artifact', 'workshop', 'snowmen'].includes(o.t) && !(o.by || []).includes('you') && !(o.by || []).includes(h.id) && Fog.knows('you', o) && ok(o, id) && (!Fights.guarded(h, o) || power > 2 * Fights.guess(h, o)) && !(this.tried[id] > 1)) { this.tried[id] = (this.tried[id] || 0) + 1; return at(o, id); } }
  const next = S.find((p) => p.due > G.day); return next && !i ? gate(next) : null;
} }); 1`;

// the windows of the siege: the masons get what the window advises; → true when it was one of them
async function answer(n, { press, pic, sleep }) {
  if (n === 'city') { await pic('city'); await press('.best .main'); await sleep(200); await press('.win [data-safe]'); return true; }
  if (n === 'gate') { await pic('gate'); await press('.win [data-safe]'); return true; }
  if (n === 'relief') { await pic('relief'); await press('.win [data-safe]'); return true; }
  return false;
}
module.exports = { BRAIN, answer };
