'use strict';

// Starglass — the ways between the two layers: rings in the ice (t 'portal') and the Ice Well of a castle, whose foot is a 'shaft'. Both ends
// have the same coordinates, one a layer. A ring with `phase: 'eclipse'` is cold on other days; a ring end with a guard and `owner: 'regent'`
// is open for his captains only until the guard is beaten. A shaft works for the side that holds the castle above and has built the well.
//   Gates.other(thing) → the thing at the other end | null · open(thing, hero) → { ok } or a refusal · cross(hero) → the hero goes
//   through what he stands in · list(l?) → the ends · morning(): cold rings wake and sleep. Used by sim/heroes.js, sim/layerpath.js, sim/visits.js.

const Gates = {
  is(o) { return !!o && (o.t === 'portal' || o.t === 'shaft' || (!!o.garrison && !!this.foot(o))); },
  foot(c) { return Object.values(G.objects).find((o) => o.t === 'shaft' && o.x === c.x && o.y === c.y) || null; },
  other(o) {
    if (!o || World.depth < 2) return null;
    if (o.garrison) return this.foot(o);
    if (o.t === 'shaft') return G.castles.find((c) => c.x === o.x && c.y === o.y) || null;
    if (o.t !== 'portal') return null;
    const p = World.objectAt(o.x, o.y, 1 - (o.l || 0));
    return p && p.t === 'portal' ? p : null;
  },
  // every end whose other end stands: [{ o, to }]
  list() {
    const out = [];
    if (World.depth < 2) return out;
    for (const id in G.objects) { const o = G.objects[id]; if (o.t !== 'portal' && o.t !== 'shaft') continue; const to = this.other(o); if (!to) continue; out.push({ o, to }); if (o.t === 'shaft') out.push({ o: to, to: o }); }
    return out;
  },
  awake(o) { return !o.phase || o.phase === Sky.phase(); },
  // the next day after today a cold ring opens (a turned Sky Dial can still move it)
  next(o) { let d = G.day + 1; while (d < G.day + 60 && Sky.phase(d) !== o.phase) d++; return d; },
  // may this hero go through now; nothing is said about oil
  open(o, h) {
    const to = this.other(o), go = { screen: 'map', x: o.x, y: o.y, l: o.l || 0 }, no = (why, params = {}) => ({ ok: false, why, params, go });
    if (!to) return no('The ring is only ice today.');
    const c = o.garrison ? o : to.garrison ? to : null;
    if (c) {
      if (c.side !== h.side) return no('The shaft ends under {place}. The lid is down, and it has a lock.', { place: c.name });
      if (!c.built.well) return no('The shaft under {place} is still full of ice. Build the Ice Well in the castle.', { place: c.name });
    }
    if (!this.awake(o)) return no('This ring is cold. It opens in an eclipse, next on day {day}.', { day: this.next(o) });
    if (Fights.guarded(h, o)) return no('It is guarded: {word} of {name}.', { word: Fights.look(h, o).word, name: UNITS[o.guard.find(Boolean).u].name });
    if (!to.garrison && Fights.guarded(h, to)) return no('Somebody sits on the lid at the other end: {word} of {name}.', { word: Fights.look(h, to).word, name: UNITS[to.guard.find(Boolean).u].name });
    return { ok: true, to };
  },
  cross(h) {
    const o = G.castles.find((c) => c.x === h.x && c.y === h.y && c.l === h.l) || World.objectAt(h.x, h.y, h.l), a = this.is(o) ? this.open(o, h) : { ok: false, why: 'There is no way down here.', params: {}, go: { screen: 'map', hero: h.id } };
    if (!a.ok) return a;
    const l = 1 - h.l, there = World.heroAt(h.x, h.y, l);
    if (there) return { ok: false, why: '{name} stands at the other end.', params: { name: Heroes.name(there) }, go: { screen: 'map', x: h.x, y: h.y, l } };
    if (h.oil + 1e-9 < GATE_OIL) return { ok: false, why: 'The walk takes {n} oil. A new day brings more.', params: { n: GATE_OIL }, go: { screen: 'hero', hero: h.id } };
    h.oil -= GATE_OIL;
    h.l = l;
    Heroes.place(h, h.x, h.y);
    if (l === 1 && h.side === 'you' && !G.below) G.below = { day: G.day, hero: h.id, x: h.x, y: h.y };      // somebody has heard the steps (sim/regent-below.js)
    const fresh = Fog.step(h);
    Fog.touch(h.side);
    GameEvents.emit('moved', { hero: h.id, x: h.x, y: h.y, l });
    if (fresh) GameEvents.emit('seen', { side: h.side, n: fresh });
    GameEvents.emit('crossed', { hero: h.id, side: h.side, x: h.x, y: h.y, l });
    if (h.side === 'regent') Regent.look(); else Regent.lookCastles(h.side);
    return { ok: true, to: a.to };
  },
  // the look of the ends: a cold ring, a shaft full of ice
  morning() {
    for (const id in G.objects) {
      const o = G.objects[id];
      if (o.t === 'portal' && o.phase) { if (this.awake(o)) delete o.state; else o.state = 'cold'; }
      if (o.t === 'shaft') { const c = this.other(o); if (c && c.built.well) delete o.state; else o.state = 'cold'; }
    }
  },
  // the question at a ring; the same for the foot of a shaft
  visit(h, o, choice) {
    const a = this.open(o, h);
    if (!a.ok) return a;
    if (h.side === 'regent') return { ok: true, say: '', params: {} };
    const down = !h.l;
    if (choice !== 'in') return { ok: true, ask: { text: o.phase ? (down ? 'Blue light, and a cold that smells of stone. The way down takes {n} oil. Tonight this ring closes, and until day {day} you must find another way back.' : 'Above it is evening, as always. The way up takes {n} oil. Tonight this ring closes until day {day}.')
      : down ? 'Blue light, and a cold that smells of stone. The way down takes {n} oil.' : 'Above it is evening, as always. The way up takes {n} oil.', params: { n: GATE_OIL, day: o.phase ? this.next(o) : 0 }, options: [{ id: 'in', name: down ? 'Go down' : 'Go up', params: {}, ok: true }] } };
    const r = this.cross(h);
    if (!r.ok) return r;
    h.path = null;
    return { ok: true, say: down ? 'Under the ice. Mind the steps, there are none.' : 'Up again, into the wind.', params: {}, got: { way: a.to.id } };
  }
};

Object.assign(Visits, {
  portal(h, o, choice) { return Gates.visit(h, o, choice); },
  shaft(h, o, choice) { return Gates.visit(h, o, choice); }
});
