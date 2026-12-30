'use strict';

// Starglass — the spells of Gears in a battle: wind a stack up, or take a screw out of the other one.

Object.assign(SpellRules, {
  windUp: {
    worth: (B, side, t, p, s) => (t !== s || t.fx.windUp || t.shots || SpellKit.near(B, t) < 2 ? 0 : BattleAI.stackWorth(t) * 0.02 * p)
  },
  // less defence (Battle.defence): worth what our hits of this round gain
  loosenBolts: {
    worth(B, side, t, p) {
      if (t.fx.loosenBolts) return 0;
      const who = Battle.alive(B, side).filter((a) => !a.acted && SpellKit.reaches(B, a, t)), sum = () => who.reduce((v, a) => v + SpellKit.hitWorth(B, a, t), 0);
      return Math.max(0, SpellKit.as(t, 'loosenBolts', p, sum) - sum()) * 1.6;
    }
  },
  // more attack, half as much less defence (Battle.attack, Battle.defence)
  overwind: {
    worth(B, side, t, p, s) {
      if (t !== s || t.fx.overwind) return 0;
      return Math.max(0, SpellKit.as(t, 'overwind', p, () => SpellKit.best(B, t)) - SpellKit.best(B, t)) * 1.3;
    }
  },
  grapple: {
    path: (B, side, t, p) => SpellKit.slide(B, t, SpellKit.back(side), p),
    no(B, side, t) { if (Battle.has(t, 'halted')) return SpellKit.no('Nothing can move it.'); if (this.path(B, side, t, 1).length < 2) return SpellKit.no('Something stands in the way of the chain.'); },
    cast(B, side, t, p, ev) { SpellKit.moved(t, this.path(B, side, t, p), 'grapple', ev); },
    tell(B, side, t, p) { return { effect: 'grapple', n: this.path(B, side, t, p).length - 1 }; },
    // a shooter pulled into the reach of the stack on turn
    worth(B, side, t, p, s) {
      if (!s || s.shots > 0 || !t.shots || SpellKit.reaches(B, s, t)) return 0;
      const path = this.path(B, side, t, p), old = t.h;
      t.h = path[path.length - 1];
      try { return SpellKit.reaches(B, s, t) ? SpellKit.hitWorth(B, s, t) * 0.7 + BattleAI.stackWorth(t) * 0.05 : 0; } finally { t.h = old; }
    }
  }
});
