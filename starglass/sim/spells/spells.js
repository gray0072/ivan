'use strict';

// Starglass — what the spells of a battle do. Battle (sim/battle.js) counts glow and strength, asks a rule here, and shows its events;
// BattleAI asks the same rule what a cast is worth. One file for each school: light, frost, gears, echo; map spells: mapspells.js.
//   SpellRules[id] = {
//     no(B, side, t)              why it may not be cast on t: { ok: false, why, params }, or nothing
//     cast(B, side, t, p, ev, until)   does it and tells it in ev; without it the spell leaves its mark t.fx[id] = { n: p, until }
//     tell(B, side, t, p)         the forecast; without it { effect: id, n: p }
//     worth(B, side, t, p, s)     gold it is worth to `side` now (s = the stack on turn, may be missing): the health a bolt takes now = 1.
//                                 The factors in the rules bring the others to that measure: battles played on from the same place
//                                 with the cast and without it (tools/spell-truth.js; run it after a change of a rule or a spell)
//   }

const SpellRules = {};

const SpellKit = {
  no: (why, params = {}) => ({ ok: false, why, params }),
  // the damage of a bolt on t: the glass shell of a fresh heron halves it
  bolt: (t, p) => (Battle.has(t, 'glint') && !t.fx.glinted ? Math.round(p * ABILITIES.glint.n) : p),
  hit(t, dmg, what, ev) {
    const x = Battle.hurt(t, dmg);
    ev.push({ e: 'effect', id: t.id, what, dmg: x.dmg, fell: x.fell, ward: x.ward });
    if (!t.n) ev.push({ e: 'fell', id: t.id });
  },
  tellHit: (t, d) => ({ min: d, max: d, fallMin: Battle.fallen(t, d), fallMax: Battle.fallen(t, d), mods: [], answer: null }),

  // the places a stack slides over, straight along its row towards `d` (0 = right, 3 = left), at most n
  slide(B, t, d, n) {
    const path = [t.h], m = Battle.blocked(B, t);
    if (Battle.has(t, 'halted')) return path;
    for (let h = t.h; path.length <= n;) { h = Hex.step(h, d); if (h < 0 || !Battle.fits(t, h, m)) break; path.push(h); }
    return path;
  },
  // away from the side of the caster, and towards it
  away: (side) => (side === 'att' ? 0 : 3),
  back: (side) => (side === 'att' ? 3 : 0),
  moved(t, path, what, ev) {
    t.h = path[path.length - 1];
    ev.push({ e: 'effect', id: t.id, what, n: path.length - 1 });
    ev.push({ e: 'moved', id: t.id, path: path.map(Hex.at), pushed: true });
  },

  // ── for the AI ──
  near: (B, t) => Math.min(...Battle.alive(B, Battle.other(t.side)).map((e) => Battle.gap(t, e))),
  // can a hit t this turn, by hand or by shot
  reaches: (B, a, t) => (a.shots > 0 && !Battle.crowded(B, a)) || Battle.gap(a, t) <= Battle.speed(B, a) + 1,
  hitWorth: (B, a, t) => BattleAI.taken(t, BattleAI.mid(Battle.range(B, a, t, a.shots > 0 && !Battle.crowded(B, a) ? 'shoot' : 'strike'))),
  // the best hit a stack has now, in gold
  best(B, a) { let v = 0; for (const t of Battle.alive(B, Battle.other(a.side))) if (this.reaches(B, a, t)) v = Math.max(v, this.hitWorth(B, a, t)); return v; },
  // the same question with a mark on a stack, which is taken off again
  as(t, id, n, ask) { const old = t.fx[id]; t.fx[id] = { n, until: 0 }; try { return ask(); } finally { if (old) t.fx[id] = old; else delete t.fx[id]; } }
};
