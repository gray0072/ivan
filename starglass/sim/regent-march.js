'use strict';

// Starglass — the Regent's march on a castle of the player: who goes, with whom, when. One captain who is strong enough goes alone, as
// before. When none is, two who are strong enough together go: both plans are real, known to the player at once (the news, the plans
// window, G.plans) and MARCH.notice days long at least, so that he can leave troops, build a wall, call his hero home or meet one of
// them on the way. A captain with nothing better to do goes after another one's siege in the same way.
//   plan of a pair: { kind: 'besiege', target, with: heroId, leave: day, due: day, known: true }
// They storm one after the other, each only when the other stands beside him (or is beaten). Not on Easy: there one comes alone.
// Used by sim/regent.js.

const March = {
  // the other captain of this siege, while he lives and wants the same castle
  mate(h) {
    const p = Regent.plan(h), q = p && p.with && World.hero(p.with), w = q && Regent.plan(q);
    return w && w.kind === 'besiege' && w.target.castle === p.target.castle ? q : null;
  },
  // how much stronger than the castle those are who go for it: one alone, or both
  odds(h, c) { const q = this.mate(h); return Regent.odds(h, c) + (q ? Regent.odds(q, c) * MARCH.second : 0); },
  // is there any way that brings him nearer to it (an island has none)
  way(h, c) { return Regent.way(h, { kind: 'besiege', target: { castle: c.id, x: c.x, y: c.y } }); },
  near(h, q) { return h.l === q.l && Math.max(Math.abs(h.x - q.x), Math.abs(h.y - q.y)) <= MARCH.beside; },
  // may he set out for this castle: null · {} alone · { mate } with another
  against(h, c) {
    const own = Regent.odds(h, c);
    if (own >= REGENT_EDGE.castle) return {};
    if (!MARCH.notice[G.difficulty]) return null;
    let best = null;
    for (const q of G.heroes) {
      if (q === h || q.side !== 'regent' || q.l !== h.l) continue;
      const p = Regent.plan(q), goes = p && p.kind === 'besiege' && p.target.castle === c.id;
      if ((p && p.order) || (p && p.kind === 'besiege' && (!goes || (p.with && p.with !== h.id))) || Regent.fear(q)) continue;
      const his = Regent.odds(q, c);
      // the weaker one must be worth the way
      if (Math.min(own, his) < Math.max(own, his) * MARCH.least || own + his * MARCH.second < REGENT_EDGE.castle) continue;
      if ((!best || his > best.his) && !((q.skip || {})[c.id] > G.day) && this.way(q, c)) best = { mate: q, his };
    }
    return best;
  },
  // both have their plans, and the player hears of them
  agree(h, mate) {
    const p = Regent.plan(h), notice = MARCH.notice[G.difficulty];
    let w = Regent.plan(mate);
    if (!(w && w.kind === 'besiege' && w.target.castle === p.target.castle)) {
      const reach = Path.flood(mate), t = p.target, oil = reach(t.x, t.y), on = oil === Infinity ? Regent.toward(mate, t, reach) : null;
      w = Regent.setPlan(mate, 'besiege', { ...t }, on ? on.oil + 2 * Math.hypot(on.x - t.x, on.y - t.y) : oil === Infinity ? h.oilMax * notice : oil);
    }
    const due = Math.max(p.due, w.due, G.day + notice);
    for (const [q, other] of [[p, mate], [w, h]]) {
      const was = q.known && !q.fresh;
      Object.assign(q, { with: other.id, leave: due - (q.due - G.day), due, known: true });
      if (!was || q.told !== due) { const s = Regent.words(q); Turn.news(s.text, s.params); q.told = due; }
    }
  },
  // he stands before the gate: 'storm' · 'wait' for the other · 'off'
  before(h, c) {
    const p = Regent.plan(h), q = this.mate(h), alone = Regent.odds(h, c) >= REGENT_EDGE.castle * 0.85;
    if (alone) return 'storm';
    if (!q) return 'off';
    if (this.odds(h, c) < REGENT_EDGE.castle * 0.85) return 'off';
    return this.near(h, q) ? 'storm' : G.day <= p.due + MARCH.wait ? 'wait' : 'off';
  }
};
