'use strict';

// Starglass — the spells of Gears in a battle: wind a stack up, or take a screw out of the other one.

Object.assign(SpellRules, {
  windUp: {
    // what its turn gains when it goes further, and a little for the next round; a side that shoots better does not hurry
    worth(B, side, t, p, s) {
      if (t !== s || t.fx.windUp || t.shots || SpellKit.near(B, t) < 2 || BattleAI.shotPower(B, side) > BattleAI.shotPower(B, Battle.other(side))) return 0;
      const was = BattleAI.plan(B, s).v;
      return Math.max(0, SpellKit.as(t, 'windUp', p, () => BattleAI.plan(B, s).v) - was) + BattleAI.stackWorth(t) * 0.01 * p;
    }
  },
  // less defence (Battle.defence): worth what our hits of this round gain; no more than there is of the stack
  loosenBolts: {
    worth(B, side, t, p) {
      if (t.fx.loosenBolts) return 0;
      const who = Battle.alive(B, side).filter((a) => !a.acted && SpellKit.reaches(B, a, t)), sum = () => Math.min(BattleAI.stackWorth(t), who.reduce((v, a) => v + SpellKit.hitWorth(B, a, t), 0));
      return Math.max(0, SpellKit.as(t, 'loosenBolts', p, sum) - sum()) * 1.5;
    }
  },
  // more attack, half as much less defence (Battle.attack, Battle.defence)
  overwind: {
    worth(B, side, t, p, s) {
      if (t !== s || t.fx.overwind) return 0;
      return Math.max(0, SpellKit.as(t, 'overwind', p, () => SpellKit.best(B, t)) - SpellKit.best(B, t)) * 0.7;
    }
  },
  grapple: {
    path: (B, side, t, p) => SpellKit.slide(B, t, SpellKit.back(side), p),
    no(B, side, t) { if (Battle.has(t, 'halted')) return SpellKit.no('Nothing can move it.'); if (this.path(B, side, t, 1).length < 2) return SpellKit.no('Something stands in the way of the chain.'); },
    cast(B, side, t, p, ev) { SpellKit.moved(t, this.path(B, side, t, p), 'grapple', ev); },
    tell(B, side, t, p) { return { effect: 'grapple', n: this.path(B, side, t, p).length - 1 }; },
    // a shooter pulled into the reach of the stack on turn: what its turn gains by it, with the answer and the danger there, and the others who
    // come after. A side that shoots better than the other stays where it is: the hook would only draw its front out of the line
    worth(B, side, t, p, s) {
      if (!s || s.shots > 0 || !t.shots || SpellKit.reaches(B, s, t) || BattleAI.shotPower(B, side) > BattleAI.shotPower(B, Battle.other(side))) return 0;
      const path = this.path(B, side, t, p), old = t.h, was = BattleAI.plan(B, s).v;
      t.h = path[path.length - 1];
      try { return SpellKit.reaches(B, s, t) ? Math.max(0, BattleAI.plan(B, s).v - was) * 3 : 0; } finally { t.h = old; }
    }
  }
});
