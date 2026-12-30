'use strict';

// Starglass — the Regent on two layers (session 4a). His captains plan on the layer they stand on (sim/regent.js); this file adds
//   · the order 'follow' of a mission's script: { id, t:'follow', notice: { easy, medium, hard }, stay, chart: [[x, y, l, r]…], passes? }: when the player has gone below for the first
//     time, on the next morning a captain is sent after him. It is a real plan with a day; he walks to the ring, can be met on the way, and looks
//     round below for `stay` days. G.orders[id] = { day, out: 'told' | 'down' | 'met' | 'off' }
//   · what lies on the other layer: a captain with nothing better to do goes there for it, one who has stayed below long enough goes home
// It wraps a few functions of Regent and Orders: they are the hooks. Used by sim/turn.js through them.

Orders.follow = function follow(s) {
  if (!G.below || G.day <= G.below.day) return false;
  for (const [x, y, l, r] of s.chart || []) Fog.reveal('regent', x, y, l, r);
  let best = null;
  for (const h of G.heroes) {
    if (h.side !== 'regent' || h.l !== 0 || (Regent.plan(h) || {}).order) continue;
    const before = h.passes; h.passes = s.passes || before;
    const w = Path.find(h, G.below.x, G.below.y, 1);
    h.passes = before;
    if (w && !w.stop && w.gate && (!best || w.gate.day < best.day)) best = { h, day: w.gate.day };
  }
  if (!best) return false;
  Regent.drop(best.h);
  if (s.passes) best.h.passes = s.passes.slice();                      // they know him, from now on
  const p = Regent.setPlan(best.h, 'follow', { hero: G.below.hero, x: G.below.x, y: G.below.y, l: 1 });
  const due = G.day + Math.max(best.day, (s.notice || {})[G.difficulty] || 0);
  Object.assign(p, { order: s.id, due, leave: due - best.day, known: true });       // he packs first: the notice of the level
  const w = Regent.words(p);
  Turn.news(w.text, w.params);
  return true;
};

(() => {
  const { captain, lost } = Orders, { words, choose, way, holds } = Regent, two = () => World.depth > 1;

  Orders.captain = function* (h, p) {
    if (p.kind !== 'follow') return yield* captain.call(Orders, h, p);
    const s = this.entry(p.order), home = G.castles.find((c) => c.guest === h.id);
    if (home) Regent.arm(h, home);
    if (G.day < p.leave) return;
    for (let act = 0; act < REGENT_ACTS; act++) {
      const w = Path.find(h, p.target.x, p.target.y, p.target.l);
      if (!w || (w.stop && Regent.odds(h, G.objects[w.stop]) < REGENT_EDGE.guard)) { this.mark(p, 'off'); Turn.news('{name} has other plans now.', { name: Heroes.name(h) }); return Regent.drop(h); }
      // only as far as the ring: below he is his own man
      const r = Heroes.move(h, w.gate ? w.steps.slice(0, w.steps.findIndex((q) => q.l !== h.l) + 1) : w.steps);
      yield { t: 'captain', hero: h.id, kind: 'follow', end: r.end, moved: r.moved, seen: Fog.inSight('you', h.x, h.y, h.l) };
      if (r.end === 'fight') {
        const F = r.fight, foe = F.kind === 'castle' ? World.castle(F.target) : F.kind === 'hero' ? World.hero(F.target) : G.objects[F.target];
        if (Regent.odds(h, foe) < (F.kind === 'guards' ? REGENT_EDGE.guard : REGENT_EDGE.hero)) return;
        const byHand = F.def.side === 'you' ? yield { t: 'fight', fight: F } : null, done = byHand ? Fights.finish(F, byHand) : Fights.run(F);
        if (F.def.side === 'you') yield { t: 'fought', fight: F, result: done };
        if (!done.won) return;
      }
      if (h.l === 1) {
        h.below = G.day + (s.stay || FOLLOW_STAY);
        this.mark(p, 'down'); Regent.drop(h);
        Turn.news('{name} is under the ice now, with a lantern and a list.', { name: Heroes.name(h) });
        return;
      }
      if (r.end === 'oil' || r.end === 'meet' || r.end === 'blocked') return;
    }
  };
  Orders.lost = function (h) { const p = Regent.plan(h); if (p && p.kind === 'follow' && G.orders[p.order].out === 'told') this.mark(p, 'met'); return lost.call(Orders, h); };

  Regent.words = function (p) {
    if (p.kind !== 'follow') return words.call(Regent, p);
    const h = World.hero(p.hero), days = Math.max(0, p.due - G.day);
    return { text: days < 1 ? '{name} goes down after you today.' : '{name} has heard steps under the ice and follows you below: {days} day.|{name} has heard steps under the ice and follows you below: {days} days.', params: { name: h ? Heroes.name(h) : '', days, place: '' }, days };
  };
  Regent.holds = function (h, p) {
    if (p.kind === 'hunt') { const s = G.regent.seen[p.target.hero]; if (s) p.target.l = s.l; }
    return holds.call(Regent, h, p);
  };
  // the way of a plan whose target lies on the other layer
  Regent.way = function (h, p) {
    const t = p.target;
    if (!two() || t.l === undefined || t.l === h.l) return way.call(Regent, h, p);
    const w = Path.find(h, t.x, t.y, t.l);
    return w && (!w.stop || this.odds(h, G.objects[w.stop]) >= REGENT_EDGE.guard) ? w : null;
  };
  Regent.choose = function (h) {
    if (!two()) return choose.call(Regent, h);
    const home = () => { const reach = Path.flood(h), c = G.castles.filter((k) => k.side === 'regent' && k.l !== h.l && !(k.guest && k.guest !== h.id)).map((k) => ({ k, oil: reach(k.x, k.y, k.l) })).filter((o) => o.oil < Infinity).sort((a, b) => a.oil - b.oil)[0]; return c ? this.setPlan(h, 'guard', { castle: c.k.id, x: c.k.x, y: c.k.y, l: c.k.l }, c.oil) : null; };
    const late = h.l === 1 && (G.day >= (h.below || 0) || this.fear(h) || G.castles.some((c) => c.side === 'regent' && this.danger(c)));
    if (late) { const p = home(); if (p) { delete h.below; return p; } }
    const p = choose.call(Regent, h);
    if (p && p.kind !== 'scout' && p.kind !== 'guard') return p;
    if (h.l === 1) return p || home();
    if (p && p.kind === 'guard' && this.fear(h)) return p;
    // nothing to take up here: what he knows of below
    const reach = Path.flood(h), taken = new Set(G.plans.filter((q) => q.hero !== h.id).map((q) => q.target.obj));
    let best = null;
    for (const id in G.objects) {
      const o = G.objects[id], worth = World.rule(o).worth;
      if (!worth || o.l === h.l || o.owner === 'regent' || taken.has(id) || !Fog.knows('regent', o) || ['keeper', 'dwelling', 'mill', 'grove'].includes(o.t) || (o.by && o.by.includes && (o.by.includes('regent') || o.by.includes(h.id))) || (h.skip || {})[id] > G.day) continue;
      if (Fights.guarded(h, o) && this.odds(h, o) < REGENT_EDGE.guard) continue;
      const oil = reach(o.x, o.y, o.l), days = Path.daysFor(h, oil);
      if (oil === Infinity || days > BELOW_DAYS) continue;
      const v = worth / (2 + days);
      if (!best || v > best.v) best = { o, v, oil };
    }
    if (!best) return p;
    h.below = G.day + Path.daysFor(h, best.oil) + FOLLOW_STAY;
    return this.setPlan(h, best.o.owner === 'you' ? 'retake' : 'collect', { obj: best.o.id, x: best.o.x, y: best.o.y, l: best.o.l }, best.oil);
  };
})();
