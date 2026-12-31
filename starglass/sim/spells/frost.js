'use strict';

// Starglass — the spells of Frost in a battle: slower, colder, harder, and a floor like glass.

Object.assign(SpellRules, {
  rime: {
    no(B, side, t) { if (Battle.has(t, 'halted')) return SpellKit.no('Nothing can slow it down.'); },
    worth: (B, side, t, p) => (t.fx.rime || t.shots || SpellKit.near(B, t) < 2 ? 0 : BattleAI.stackWorth(t) * 0.018 * Math.min(p, Battle.speed(B, t) - 1))
  },
  // who is slowed already freezes through
  icicle: {
    dmg: (t, p) => SpellKit.bolt(t, t.fx.rime || t.fx.static ? Math.round(p * 1.5) : p),
    cast(B, side, t, p, ev) { SpellKit.hit(t, this.dmg(t, p), 'icicle', ev); },
    tell(B, side, t, p) { return SpellKit.tellHit(t, this.dmg(t, p)); },
    worth(B, side, t, p) { return BattleAI.taken(t, this.dmg(t, p)); }
  },
  // less damage, one hex less (Battle.modifiers, Battle.speed)
  glacierShield: {
    worth(B, side, t, p) {
      if (t.fx.glacierShield) return 0;
      let v = 0; for (const e of Battle.alive(B, Battle.other(side))) if (SpellKit.reaches(B, e, t)) v += SpellKit.hitWorth(B, e, t);
      return Math.min(v, BattleAI.stackWorth(t)) * p / 100 * 0.5;
    }
  },
  blackIce: {
    path: (B, side, t, p) => SpellKit.slide(B, t, SpellKit.away(side), p),
    no(B, side, t) { if (Battle.has(t, 'halted')) return SpellKit.no('Nothing can move it.'); if (this.path(B, side, t, 1).length < 2) return SpellKit.no('There is no room behind it to slide.'); },
    cast(B, side, t, p, ev) { SpellKit.moved(t, this.path(B, side, t, p), 'blackIce', ev); },
    tell(B, side, t, p) { return { effect: 'blackIce', n: this.path(B, side, t, p).length - 1 }; },
    // it wins a turn when it takes a walker out of reach, and frees a shooter of ours
    worth(B, side, t, p, s) {
      const n = this.path(B, side, t, p).length - 1, mine = Battle.alive(B, side);
      let v = mine.some((x) => x.shots > 0 && Battle.gap(x, t) === 1) ? BattleAI.stackWorth(t) * 0.04 : 0;
      if (t.shots > 0 || t.acted) return v;
      const near = SpellKit.near(B, t), far = Battle.speed(B, t) + 1;
      if (near <= far && near + n > far && !(s && !s.shots && SpellKit.reaches(B, s, t))) v += SpellKit.best(B, t) * 0.6;
      return v;
    }
  }
});
