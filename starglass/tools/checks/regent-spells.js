'use strict';

// Starglass — the map spells of the Regent's captains (MapSpells.captains): every cast is allowed by the player's own rules (known,
// paid with glow, Beacon with enough oil and to a castle of his with a free gate, the lamp within its reach), for a reason he may
// know (Beacon only for a castle with an enemy in his sight near it, the lamp only when he looks round), and once a day at most.
const load = require('../sim-load');
module.exports = { name: 'regent-spells', run() {
  const c = load(), need = (ok, text) => { if (!ok) throw new Error(text); };
  c.run(`var CASTS = [], cast0 = MapSpells.cast;
    MapSpells.cast = function (h, id, at) {
      const row = { game: G.mission + ':' + G.seed, id, side: h.side, day: G.day, hero: h.id, knows: h.spells.includes(id), glow: h.glow, cost: this.cost(h, id), oil: h.oil, legal: this.can(h, id, at).ok, plan: (Regent.plan(h) || {}).kind || '' };
      if (id === 'beacon') { const k = this.home(h); row.home = k && k.id; row.own = !!k && k.side === h.side && !k.guest; row.danger = !!k && G.heroes.some((o) => o.side === 'you' && Fog.inSight('regent', o.x, o.y, o.l) && Math.max(Math.abs(o.x - k.x), Math.abs(o.y - k.y)) < 12); }
      else if (at) { row.far = Math.hypot(at.x - h.x, at.y - h.y); row.reach = this.reach(h); row.inside = World.inside(at.x, at.y, h.l); }
      const r = cast0.call(this, h, id, at);
      Object.assign(row, { ok: r.ok, after: h.glow, there: id !== 'beacon' || G.castles.some((k) => k.id === row.home && k.guest === h.id && k.x === h.x && k.y === h.y), oilAfter: h.oil });
      CASTS.push(row);
      return r;
    };`);
  const count = {};
  for (const [mission, seed] of [['m2', 1], ['m2', 2], ['m1', 3]]) {
    c.run(`Turn.newGame({ mission: '${mission}', difficulty: 'medium', seed: ${seed} }); World.castle(G.castles.find((k) => k.side === 'you').id).garrison = Army.from([[Army.unitOf('you', 1), 900]]);`);
    for (let d = 0; d < 20; d++) {
      // from day 8 on an own hero stands in sight of his castle: a reason to go home
      c.run(`for (const h of G.heroes) if (h.side === 'regent') { for (const s of ['guidingLamp', 'beacon']) if (!h.spells.includes(s)) h.spells.push(s); }
        if (G.day > 7) { const k = G.castles.find((q) => q.side === 'regent'), h = G.heroes.find((q) => q.side === 'you'); if (k && h) { h.army = Army.from([[Army.unitOf('you', 1), 900]]); for (let r = 4; r < 9; r++) { const y = k.y + r; if (World.passable(k.x, y, k.l, h) && !World.heroAt(k.x, y, k.l) && !World.objectAt(k.x, y, k.l)) { Heroes.place(h, k.x, y); break; } } } }
        Fog.touch(); if (!G.over) Turn.endDay();`);
    }
  }
  const all = JSON.parse(c.run('JSON.stringify(CASTS)')), seen = new Set();
  for (const r of all) {
    const t = r.id + ' of ' + r.hero + ' on day ' + r.day + ' ' + JSON.stringify(r), once = r.game + ':' + r.hero + ':' + r.day;
    need(r.side === 'regent' && r.legal && r.ok && r.knows, 'not allowed: ' + t);
    need(r.after === r.glow - r.cost && r.after >= 0, 'glow not paid: ' + t);
    need(!seen.has(once), 'two map spells on one day: ' + t); seen.add(once);
    if (r.id === 'beacon') need(r.own && r.danger && r.there && r.oil >= c.run('BEACON_OIL') && r.oilAfter === 0, 'Beacon: ' + t);
    else need(r.plan === 'scout' && r.inside && Math.ceil(r.far) <= r.reach, 'the lamp: ' + t);
    count[r.id] = (count[r.id] || 0) + 1;
  }
  need(count.guidingLamp > 0 && count.beacon > 0, 'he never casts ' + (count.beacon ? 'the lamp' : 'Beacon') + ' ' + JSON.stringify(count));
  return all.length + ' map spells of his captains in 60 days, all allowed and paid: lamp ' + count.guidingLamp + ', Beacon ' + count.beacon;
} };
if (require.main === module) console.log(module.exports.run());
