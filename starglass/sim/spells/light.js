'use strict';

// Starglass — the spells of Light in a battle: a lamp that bursts, mending, a shell (sim/spells/spells.js tells the form of a rule).

Object.assign(SpellRules, {
  kindle: {
    cast(B, side, t, p, ev) { SpellKit.hit(t, SpellKit.bolt(t, p), 'kindle', ev); },
    tell: (B, side, t, p) => SpellKit.tellHit(t, SpellKit.bolt(t, p)),
    worth: (B, side, t, p) => BattleAI.taken(t, p * (Battle.has(t, 'glint') && !t.fx.glinted ? 0.5 : 1))
  },
  mend: {
    no(B, side, t) { if (Battle.totalHp(t) >= t.n0 * Battle.maxHp(t)) return SpellKit.no('Nobody here needs mending.'); },
    cast(B, side, t, p, ev) { const r = Battle.mend(t, p); ev.push({ e: 'effect', id: t.id, what: 'mend', n: r.healed, woke: r.woke }); },
    tell: (B, side, t, p) => Battle.healing(t, p),
    worth: (B, side, t, p) => Math.min(p, t.n0 * Battle.maxHp(t) - Battle.totalHp(t)) / Battle.maxHp(t) * BattleAI.worth(t) * 1.15
  },
  lensWard: {
    cast(B, side, t, p, ev, until) { t.fx.ward = { n: p, until }; ev.push({ e: 'effect', id: t.id, what: 'ward', n: p }); },
    worth: (B, side, t, p) => (t.fx.ward ? 0 : Math.min(p, Battle.totalHp(t)) / Battle.maxHp(t) * BattleAI.worth(t) * (SpellKit.near(B, t) <= 6 ? 0.9 : 0.4))
  }
});
