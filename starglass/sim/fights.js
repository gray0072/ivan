'use strict';

// Starglass — from the map into a battle and back: who fights, what a guard looks like from outside, the talk instead of a
// fight, the result on the map. The battle itself is Battle (sim/battle.js). A fight F is made by setup() without changing
// anything; run(F) fights it at once; a battle played by hand is begin(F) → Battle.create(…) → … → finish(F, Battle.done(B)).

const Fights = {
  // does this thing have to be fought for (guards, a guarded working, a castle with somebody in it)
  guarded(h, o) {
    if (o.garrison) return o.side !== h.side && !Army.isEmpty(this.castleArmy(o));
    return !!(o.guard && !Army.isEmpty(o.guard)) && o.owner !== h.side;
  },
  castleArmy(c) {
    const a = c.guest && World.hero(c.guest) ? deepCopy(World.hero(c.guest).army) : Army.empty(), g = deepCopy(c.garrison);
    Army.merge(g, a);
    return a;
  },

  // how a guard looks to a hero: { word, lo, hi, exact, units }
  look(h, o) {
    const list = (o.guard || []).filter(Boolean), n = Army.count(list), exact = !!h && Heroes.skill(h, 'scouting') > 0;
    let i = GUARD_WORDS.findIndex(([to]) => n <= to);
    const lo = i ? GUARD_WORDS[i - 1][0] + 1 : 1, hi = GUARD_WORDS[i][0] === Infinity ? null : GUARD_WORDS[i][0];
    return { word: GUARD_WORDS[i][1], lo: exact ? n : lo, hi: exact ? n : hi, exact, units: list.map((s) => s.u) };
  },
  // the strength a side may expect from what it sees (never the exact figure): the Regent and the bot decide with this
  guess(h, o) {
    if (o.garrison || o.army) return o.garrison ? Regent.guessCastle(h.side, o) : Heroes.power(o);
    const real = Army.power(o.guard), n = Army.count(o.guard), v = this.look(h, o);
    return n ? real / n * (v.exact ? n : (v.lo + (v.hi || v.lo * 1.5)) / 2) : 0;
  },

  // a card of a hero for the battle: figures with gear, no links into the state
  card(h) {
    if (!h) return null;
    return { id: h.id, who: h.who, name: Heroes.name(h), level: h.level, drill: Heroes.stat(h, 'drill'), cover: Heroes.stat(h, 'cover'), focus: Heroes.stat(h, 'focus'),
      breath: Heroes.stat(h, 'breath'), glow: h.glow, skills: { ...h.skills }, spells: h.spells.slice(), trait: deepCopy(Heroes.data(h).trait || null), spirit: Heroes.bonus(h, 'spirit') };
  },
  // what stands against the hero at `target` (guards or a guarded thing, a castle, a hero). step = the step not yet made
  setup(h, target, step = null) {
    const castle = target.garrison ? target : G.castles.find((c) => target.army && c.guest === target.id) || null;
    const foe = castle ? World.hero(castle.guest) : target.army ? target : null;
    const x = step ? step.x : target.x, y = step ? step.y : target.y;
    const army = castle ? this.castleArmy(castle) : deepCopy(target.army || target.guard);
    const F = { hero: h.id, kind: castle ? 'castle' : foe ? 'hero' : 'guards', target: castle ? castle.id : target.id, step,
      att: { hero: this.card(h), army: deepCopy(h.army), side: h.side, siege: castle && G.castles.some((c) => c.side === h.side && c.built.forge) ? { rammer: 1, cannon: 1 } : null },
      def: { hero: this.card(foe), army, side: castle ? castle.side : foe ? foe.side : 'neutral', castle: castle ? { id: castle.id, walls: Castles.walls(castle) } : null },
      terrain: h.l ? 'under' : Sea.field(h, x, y) || World.terrain(x, y, h.l), phase: Sky.phase(), seed: hashString([G.seed, G.day, h.id, target.id, x, y].join(':')) };
    F.say = Battle.estimate ? Battle.estimate(F.att.army, F.def.army, { attHero: F.att.hero, defHero: F.def.hero, castle: F.def.castle, phase: F.phase, terrain: F.terrain }) : null;
    F.talk = !castle && !foe ? this.parley(h, target) : null;
    return F;
  },

  // a much weaker guard may talk: null | { t:'join', price, room } | { t:'leave' }. The mood is of the place, so asking twice changes nothing
  parley(h, o) {
    const dip = h.skills.diplomacy || 0, mood = hash2(o.x, o.y, G.seed), base = this.guess(h, o);
    if (o.t !== 'guards' || !base || Heroes.power(h) < base * PARLEY_RATIO * (1 - 0.15 * dip)) return null;
    if (mood < PARLEY_JOIN + 0.08 * dip) { const a = deepCopy(h.army); return { t: 'join', price: Math.round(Army.gold(o.guard) * PARLEY_PRICE / 10) * 10, room: Army.merge(deepCopy(o.guard), a) }; }
    return mood < PARLEY_LEAVE + 0.08 * dip ? { t: 'leave' } : null;
  },
  accept(h, o) {
    const p = this.parley(h, o), near = Math.max(Math.abs(h.x - o.x), Math.abs(h.y - o.y)) <= 1 && h.l === o.l;
    if (!p || !near) return { ok: false, why: 'These guards do not want to talk.', params: {}, go: { screen: 'map', x: o.x, y: o.y } };
    if (p.t === 'join') {
      if (!p.room) return { ok: false, why: 'The army is full: {n} stacks.', params: { n: ARMY_SLOTS }, go: { screen: 'hero', hero: h.id } };
      const short = Economy.short(h.side, { gold: p.price });
      if (short) return Economy.refuse(h.side, short);
      Economy.pay(h.side, { gold: p.price });
      Army.merge(deepCopy(o.guard).map((s) => s && { u: s.u, n: s.n }), h.army);
    }
    this.removeThing(o);
    return { ok: true, talk: p };
  },

  removeThing(o) { delete G.objects[o.id]; World.touch(); Fog.touch(); GameEvents.emit('picked', { id: o.id, t: o.t, res: o.res }); },

  // the fight is on: the garrison steps under the guest's command; a hero is remembered by what he brought
  begin(F) {
    if (F.kind === 'castle') { const c = World.castle(F.target), g = World.hero(c.guest); if (g) Army.merge(c.garrison, g.army); }
    F.style = { att: Army.style(F.att.army), def: Army.style(F.def.army) };
    GameEvents.emit('fight', { hero: F.hero, kind: F.kind, target: F.target });
    return Battle.create({ att: F.att, def: F.def, terrain: F.terrain, phase: F.phase, seed: F.seed });
  },
  run(F) {
    const empty = Army.isEmpty(F.att.army) ? 'def' : Army.isEmpty(F.def.army) ? 'att' : null;
    if (empty) { F.style = { att: 'front', def: 'front' }; return this.finish(F, { winner: empty, left: { att: F.att.army, def: F.def.army }, lost: { att: [], def: [] } }); }
    return this.finish(F, Battle.auto(this.begin(F)));
  },

  // the result on the map. R = Battle.done: { winner, left, lost, fled? }. → { won, xp, visit?, captured? }
  finish(F, R) {
    const h = World.hero(F.hero), won = R.winner === 'att', clean = (a) => Army.from((a || []).filter((s) => s && s.n > 0));
    const c = F.kind === 'castle' ? World.castle(F.target) : null, foe = c ? World.hero(c.guest) : F.kind === 'hero' ? World.hero(F.target) : null;
    const thing = F.kind === 'guards' ? G.objects[F.target] : null, out = { won, xp: 0, kind: F.kind, target: F.target };
    const side = (s) => (G.stats[s] = G.stats[s] || { lost: 0, fights: 0 });
    side(F.att.side).fights++; side(F.att.side).lost += Army.gold(R.lost.att);
    if (F.def.side !== 'neutral') { side(F.def.side).fights++; side(F.def.side).lost += Army.gold(R.lost.def); }
    for (const [who, card] of [[h, R.glow && R.glow.att], [foe, R.glow && R.glow.def]]) if (who && card !== undefined) who.glow = clamp(card, 0, Heroes.glowMax(who));

    if (won) {
      h.army = clean(R.left.att);
      out.xp = Heroes.gainXp(h, Army.hp(R.lost.def) * XP_PER_HP);
      if (foe) Heroes.leave(foe, { fled: !!R.fled, winner: h });
      if (foe && foe.side === 'regent') Regent.remember(foe, F.style.att);
      if (F.step && h.oil + 1e-9 >= F.step.cost) h.oil -= F.step.cost;
      if (thing && thing.t === 'guards') this.removeThing(thing);
      else if (thing) { thing.guard = null; Heroes.place(h, thing.x, thing.y); out.visit = Heroes.visit(h, thing); }
      else if (c) {
        // what found no room under the guest's command still holds the castle
        if (!foe) c.garrison = Army.empty();
        // a raid comes for a fee, not for the castle (sim/orders.js)
        if (Army.isEmpty(c.garrison) && !F.raid) { if (F.step) Heroes.place(h, c.x, c.y); Castles.capture(c, h.side); Heroes.place(h, h.x, h.y); out.captured = c.id; }
      }
    } else {
      const left = clean(R.left.def);
      if (foe) { foe.army = left; out.xp = Heroes.gainXp(foe, Army.hp(R.lost.att) * XP_PER_HP); }
      else if (c) c.garrison = left;
      else if (thing) thing.guard = left;
      if (h.side === 'regent') Regent.remember(h, F.style.def);
      Heroes.leave(h, { fled: !!R.fled, winner: foe });
    }
    if (h.side === 'regent') Heroes.autoLevel(h);
    if (foe && foe.side === 'regent') Heroes.autoLevel(foe);
    World.touch(); Fog.touch();
    GameEvents.emit('fightDone', { hero: F.hero, won, kind: F.kind, target: F.target, xp: out.xp });
    Turn.check();
    return out;
  }
};
