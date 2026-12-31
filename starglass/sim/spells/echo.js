'use strict';

// Starglass — the spells of Echo in a battle: what is said quietly to the other side.

Object.assign(SpellRules, {
  whisper: {
    // a point of spirit is a turn in twenty lost (or not won): little, and nothing below the least spirit there is
    worth(B, side, t, p) {
      if (t.fx.whisper) return 0;
      const less = SpellKit.as(t, 'whisper', p, () => Battle.spirit(B, t));
      return (Battle.spirit(B, t) - less) * BATTLE.spiritChance * SPELLS.whisper.rounds * SpellKit.best(B, t) * 0.15;
    }
  },
  // who hurts the stack takes a part of it back (Battle.mirror)
  mirrorWound: {
    worth(B, side, t, p) {
      if (t.fx.mirrorWound) return 0;
      let v = 0; for (const e of Battle.alive(B, Battle.other(side))) if (SpellKit.reaches(B, e, t)) v = Math.max(v, BattleAI.mid(Battle.range(B, e, t, e.shots > 0 ? 'shoot' : 'strike')) / Battle.maxHp(e) * BattleAI.worth(e));
      return v * p / 100;
    }
  },
  // the other hero, not a stack: B.sides[…].hush = the last round in which he is silent
  hush: {
    no(B, side) {
      const P = B.sides[Battle.other(side)];
      if (!P.hero || !P.spells.length) return SpellKit.no('Nobody there casts spells.');
      if (P.hush > B.round) return SpellKit.no('The enemy hero is silent already.');
    },
    cast(B, side, t, p, ev) { B.sides[Battle.other(side)].hush = B.round + 1; ev.push({ e: 'effect', id: t.id, what: 'hush', n: p }); },
    // the best spell he could still pay for
    worth(B, side) {
      const him = Battle.other(side), P = B.sides[him];
      let v = 0;
      for (const id of P.spells) {
        if (id === 'hush' || P.glow < Battle.glowCost(B, him, id)) continue;
        const p = Battle.spellPower(B, him, id), foe = SPELLS[id].on === 'enemy';
        for (const t of Battle.alive(B, foe ? side : him)) if (!SpellRules[id].no || !SpellRules[id].no(B, him, t)) v = Math.max(v, SpellRules[id].worth(B, him, t, p));
      }
      return v * (P.cast === B.round ? 0.7 : 1.2);
    }
  },
  // Battle.advance passes over a sleeper, any damage wakes him, the blow that does it gets no answer
  sleep: {
    no(B, side, t, p) {
      if (t.fx.sleep) return SpellKit.no('It sleeps already.');
      if (Battle.totalHp(t) > p) return SpellKit.no('Too big to fall asleep: {have} health, the spell takes {n}.', { have: Battle.totalHp(t), n: p });
    },
    cast(B, side, t, p, ev) { t.fx.sleep = { n: 1 }; ev.push({ e: 'effect', id: t.id, what: 'sleep', n: 1 }); },
    worth(B, side, t, p, s) { return t.acted || (s && SpellKit.reaches(B, s, t)) ? 0 : SpellKit.best(B, t) * 0.5; }
  }
});
