'use strict';

// Starglass — the orders a mission gives the Regent: MISSIONS[…].script, one entry an order, on the levels it names. An order
// is a real plan of a captain he has (Regent.plan, news, the plans window): he walks the map, burns oil, can be met and
// beaten on the way, and his troops come out of the Regent's own.
//   { id, t: 'raid', levels?: ['easy'], tell: 9, notice: 3, until: 16, target: 'vesper', army: [['duskPage', 6]], fee: 400,
//     hire?: true, passes?: ['gPass'], chart?: [[x, y]…] }
// raid: told on the morning of day `tell` (or the next day a captain can do it, up to `until`), at the castle `notice` days
// later. He brings no more than `army`, takes a fee of gold when the garrison is beaten or nobody is there, and goes home: a
// raid never takes the castle. hire = he takes on a new captain for it and lays his pay aside in time (else, or when that
// fails, the weakest captain who can be at home in time goes). passes = guards who know him and let him by; chart = the
// road that is on his maps.
// G.orders[id] = { day, out: 'told' | 'held' | 'fee' | 'open' | 'met' | 'off' | 'none' }. Used by sim/turn.js, sim/regent.js.

const Orders = {
  entry(id) { return (MISSIONS[G.mission].script || []).find((s) => s.id === id); },
  mark(p, out) { G.orders[p.order].out = out; },

  morning() {
    G.orders = G.orders || {};
    for (const s of MISSIONS[G.mission].script || []) {
      if (G.orders[s.id] || G.day < s.tell || (s.levels && !s.levels.includes(G.difficulty))) continue;
      if (G.day > s.until) G.orders[s.id] = { day: G.day, out: 'none' };
      else if (this[s.t](s)) G.orders[s.id] = { day: G.day, out: 'told' };
    }
    // on the day itself the player hears of it once more
    for (const p of G.plans) if (p.order && p.kind === 'raid' && p.due === G.day && !p.again) { p.again = true; const w = Regent.words(p); Turn.news(w.text, w.params); }
  },

  // gold the Regent lays aside for the captain an order will need in the next days
  saves() { return (MISSIONS[G.mission].script || []).some((s) => s.hire && !(G.orders || {})[s.id] && G.day >= s.tell - ORDER_SAVE && G.day <= s.until && (!s.levels || s.levels.includes(G.difficulty))) ? HERO_PRICE : 0; },

  // the captain hired for it, or the weakest who can be at home in time; false = nobody can today
  raid(s) {
    const c = World.castle(s.target);
    if (!c || c.side !== 'you') return false;
    let best = null;
    const fresh = s.hire ? Regent.recruit() : null;
    for (const h of fresh ? [fresh] : G.heroes) {
      if (h.side !== 'regent' || h.l !== c.l || (Regent.plan(h) || {}).order) continue;
      const reach = Path.flood(h);
      for (const k of G.castles) {
        if (k.side !== 'regent' || k.l !== h.l || (k.guest && k.guest !== h.id)) continue;
        const home = k.guest === h.id ? 0 : reach(k.x, k.y), power = Heroes.power(h);
        if (home < Infinity && (!best || power < best.power)) best = { h, k, power, back: home ? 1 + Path.daysFor(h, home) : 0 };
      }
    }
    if (!best) return false;
    const { h, k, back } = best, before = h.passes;
    this.chart(s, h.l);
    h.passes = (s.passes || []).slice();
    // the way from the castle, as many of his evenings as it takes
    const way = Path.flood({ ...h, x: k.x, y: k.y })(c.x, c.y), days = Math.ceil(way / h.oilMax), leave = G.day + Math.max(back, s.notice - days + 1);
    if (way === Infinity || leave + days - 1 > G.day + s.notice) { h.passes = before; return false; }
    Regent.drop(h);
    const p = Regent.setPlan(h, 'raid', { castle: c.id, x: c.x, y: c.y });
    Object.assign(p, { order: s.id, home: k.id, leave, due: leave + days - 1, known: true });
    const w = Regent.words(p);
    Turn.news(w.text, w.params);
    return true;
  },
  chart(s, l) {
    const at = s.chart || [];
    for (let i = 1; i < at.length; i++) {
      const [ax, ay] = at[i - 1], [bx, by] = at[i], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay), 1);
      for (let k = 0; k <= n; k++) Fog.reveal('regent', Math.round(lerp(ax, bx, k / n)), Math.round(lerp(ay, by, k / n)), l, ORDER_CHART);
    }
  },

  // ── the Regent's evening for a captain with an order (instead of Regent.captain) ──
  *captain(h, p) {
    const s = this.entry(p.order), c = World.castle(p.target.castle), k = World.castle(p.home), at = k && k.guest === h.id;
    // home = in the castle, or beside it when another captain stands in the gate
    if (p.kind === 'home') { if (!k || k.side !== 'regent' || at || (yield* this.walk(h, k, !!(k.guest && !at))) !== 'on') this.end(h); return; }
    if (!p.out) {
      if (!k || k.side !== 'regent') return this.off(h, p);
      if (!at) { const r = yield* this.walk(h, k, false); if (r === 'stop') this.off(h, p); return; }
      if (G.day < p.leave) return;
      if (!this.outfit(h, k, s)) return this.off(h, p);
      p.out = true;
    }
    if (c.side !== 'you' || G.day > p.due + ORDER_LATE) return this.off(h, p);
    const r = yield* this.walk(h, c, true);
    if (r === 'stop') this.off(h, p);
    if (r !== 'there') return;
    if (!Fights.guarded(h, c)) return this.fee(h, p, s, c, 'open');
    // the last step is the storm; without the oil for it he waits for the morning
    const m = Heroes.move(h, [{ x: c.x, y: c.y }]);
    if (m.end !== 'fight') return;
    const F = m.fight;
    F.raid = p.near = true;
    const byHand = yield { t: 'fight', fight: F }, done = byHand ? Fights.finish(F, byHand) : Fights.run(F);
    if (done.won) this.fee(h, p, s, c, 'fee');
    else Turn.news('{place} has held. {name} goes without a fee.', { place: c.name, name: Heroes.name(h) });
    yield { t: 'fought', fight: F, result: done };
  },
  // walks today's part of the way: 'on' (more tomorrow) · 'there' (`beside`: next to it, else in it) · 'stop' (no way) ·
  // 'gone' (he met somebody and lost)
  *walk(h, to, beside) {
    const near = () => (beside ? Math.max(Math.abs(h.x - to.x), Math.abs(h.y - to.y)) <= 1 : h.x === to.x && h.y === to.y);
    for (let act = 0; act < REGENT_ACTS && !near(); act++) {
      const way = Path.find(h, to.x, to.y);
      if (!way || way.stop) return 'stop';
      const r = Heroes.move(h, beside ? way.steps.slice(0, -1) : way.steps);
      yield { t: 'captain', hero: h.id, kind: 'raid', end: r.end, moved: r.moved, seen: Fog.inSight('you', h.x, h.y, h.l) };
      if (r.end === 'fight') {
        // a hero of the player he had not seen stands in the way: only a clear edge makes him strike
        const F = r.fight, foe = F.kind === 'hero' && World.hero(F.target);
        if (!foe || Regent.odds(h, foe) < REGENT_EDGE.hero) return 'on';
        const byHand = yield { t: 'fight', fight: F }, done = byHand ? Fights.finish(F, byHand) : Fights.run(F);
        yield { t: 'fought', fight: F, result: done };
        if (!done.won) return 'gone';
      } else if (r.end === 'oil' || r.end === 'meet' || r.end === 'blocked') return 'on';
    }
    return near() ? 'there' : 'on';
  },
  // what the order says comes out of the troops of the castle and the captain; the rest stays at home. false = there
  // are no such troops, or no room at home for the rest
  outfit(h, k, s) {
    const pool = {}, take = [];
    for (const q of [...h.army, ...k.garrison]) if (q) pool[q.u] = (pool[q.u] || 0) + q.n;
    for (const [u, n] of s.army) { const m = Math.min(n, pool[u] || 0); if (m) { take.push([u, m]); pool[u] -= m; } }
    const rest = Object.entries(pool).filter(([, n]) => n);
    if (!take.length || rest.length > ARMY_SLOTS) return false;
    h.army = Army.from(take);
    k.garrison = Army.from(rest);
    Heroes.morning(h, true);
    return true;
  },
  fee(h, p, s, c, out) {
    const n = Math.min(s.fee, Economy.stock('you').gold);
    Economy.give('you', { gold: -n });
    Economy.give('regent', { gold: n });
    this.mark(p, out);
    Turn.news(out === 'open' ? 'Nobody was at the gate of {place}: {name} took {n} gold as a fee and left a receipt.' : 'The garrison of {place} is beaten: {name} took {n} gold as a fee and left a receipt.', { place: c.name, name: Heroes.name(h), n });
    this.back(h, p);
  },
  // beaten on the road before he reached the castle
  lost(h) { const p = Regent.plan(h); if (p && p.kind === 'raid' && G.orders[p.order].out === 'told') this.mark(p, p.near ? 'held' : 'met'); },
  // no way, no castle, too late: he goes home, and the player hears it
  off(h, p) { this.mark(p, 'off'); Turn.news('{name} has changed his mind.', { name: Heroes.name(h) }); this.back(h, p); },
  back(h, p) { const k = World.castle(p.home); Object.assign(p, { kind: 'home', target: { castle: k.id, x: k.x, y: k.y }, due: G.day + 2 }); },
  // home again: a captain like the others; the guards know him no longer
  end(h) { delete h.passes; Regent.drop(h); }
};
