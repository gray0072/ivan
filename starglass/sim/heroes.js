'use strict';

// Starglass — heroes: their figures with gear, skills and trait, the walk, levels, gear. What a thing on the map does is in
// sim/visits.js, fights are in sim/fights.js. Both sides use this file. Used by sim/, the bot, ui/.

const Heroes = {
  data(h) { return HEROES[h.who] || CAPTAINS[h.who]; },
  name(h) { return this.data(h).name; },
  make(who, side, x, y, l = 0, extra = {}) {
    const d = HEROES[who] || CAPTAINS[who], cls = CLASSES[d.cls];
    const h = { id: who, who, side, x, y, l, oil: 0, oilMax: 0, level: 1, xp: 0, ...cls.start, glow: 0, skills: { ...d.skills }, spells: (d.spells || []).slice(), gear: {}, bag: [],
      army: Army.from((extra.army || d.army).map(([u, n]) => [typeof u === 'number' ? Army.unitOf(side, u) : u, n])), offers: [], learned: [], path: null };
    for (let v = 2; v <= (extra.level || 1); v++) { h.level = v; this.addOffer(h); this.autoLevel(h); }
    h.xp = this.xpFor(h.level);
    h.glow = this.glowMax(h);
    return h;
  },
  // the morning: oil, a part of the glow
  morning(h, first) {
    h.oilMax = this.oilMax(h);
    h.oil = h.oilMax + (first ? 0 : Math.min(this.carry(h), h.oil));
    const home = G.castles.some((c) => c.side === h.side && c.guest === h.id);
    h.glow = Math.min(this.glowMax(h), h.glow + (first || home ? Infinity : Math.ceil(this.glowMax(h) * GLOW_DAY)));
  },

  // ── figures ──
  bonus(h, key) { let n = 0; for (const s in h.gear) n += (ARTIFACTS[h.gear[s]].bonus[key] || 0); return n; },
  stat(h, a) { return h[a] + this.bonus(h, a); },
  skill(h, id) { return h.skills[id] ? SKILLS[id].by[h.skills[id] - 1] : 0; },
  trait(h, k) { const t = this.data(h).trait; return t && t.k === k ? t : null; },
  week(h, k) { return G.bless && G.bless[h.side] && G.bless[h.side].k === k ? G.bless[h.side].n : 0; },
  sight(h) {
    const glass = this.trait(h, 'glass');
    return Math.max(2, SIGHT.hero + (glass ? glass.sight : 0) + this.skill(h, 'scouting') + this.bonus(h, 'sight') + this.week(h, 'sight') + Sky.sight());
  },
  oilMax(h) {
    const roads = this.trait(h, 'roads');
    return Math.round((OIL_BASE + Army.slowest(h.army) + (roads ? roads.n : 0) + this.bonus(h, 'oil') + this.week(h, 'oil')) * Sky.oil());
  },
  carry(h) { return OIL_CARRY + this.bonus(h, 'carry'); },
  // what a step on a tile costs this hero: a function of the tile's cost
  ground(h) {
    const less = 1 - this.skill(h, 'roads') / 100, cap = this.bonus(h, 'ground') || Infinity;
    return (c) => (c <= ROAD_OIL ? c : Math.max(ROAD_OIL, Math.min(c, cap) * less));
  },
  gold(h) { const t = this.trait(h, 'gold'); return (t ? t.n : 0) + this.skill(h, 'supply') + this.bonus(h, 'gold'); },
  glowMax(h) { return this.stat(h, 'breath') * BREATH_GLOW; },
  power(h) { return Army.power(h.army) * (1 + 0.03 * this.stat(h, 'drill') + 0.03 * this.stat(h, 'cover') + 0.015 * this.stat(h, 'focus')); },

  // ── levels ──
  // experience in all for a level
  xpFor(level) { let sum = 0, step = LEVEL_FIRST; for (let v = 2; v <= level; v++) { sum += Math.round(step); step *= LEVEL_STEP; } return sum; },
  worthXp(h, n) { return Math.round(n * (1 + (this.bonus(h, 'xp') + this.week(h, 'xp')) / 100)); },
  gainXp(h, n) {
    n = this.worthXp(h, n);
    h.xp += n;
    let up = 0;
    while (h.xp >= this.xpFor(h.level + 1)) { h.level++; up++; this.addOffer(h); }
    if (up) GameEvents.emit('levelUp', { hero: h.id, level: h.level });
    return n;
  },
  addOffer(h) {
    const grow = CLASSES[this.data(h).cls].grow, left = Object.keys(grow), abilities = [];
    while (abilities.length < 2) {
      let r = Rng.next() * left.reduce((n, a) => n + grow[a], 0), i = 0;
      while (i < left.length - 1 && r >= grow[left[i]]) r -= grow[left[i++]];
      abilities.push(left.splice(i, 1)[0]);
    }
    h.offers.push({ level: h.level, abilities, skills: this.offerSkills(h), rerolls: (this.trait(h, 'glass') || {}).reroll || 0 });
  },
  offerSkills(h, not = []) {
    const own = Object.keys(h.skills).length;
    const can = Object.keys(SKILLS).filter((s) => (h.skills[s] || 0) < SKILLS[s].by.length && (h.skills[s] || own < SKILL_LIMIT));
    const pool = can.filter((s) => !not.includes(s)).length >= 3 ? can.filter((s) => !not.includes(s)) : can, out = [];
    while (out.length < 3 && pool.length) out.push(pool.splice(Rng.int(0, pool.length - 1), 1)[0]);
    return out;
  },
  reroll(h) {
    const o = h.offers[0];
    if (!o || !o.rerolls) return { ok: false, why: 'Other skills may be asked for once at each level.', params: {}, go: { screen: 'level', hero: h.id } };
    o.rerolls--;
    o.skills = this.offerSkills(h, o.skills);
    return { ok: true, skills: o.skills };
  },
  // the oldest open level: one of its abilities and one of its skills
  pickLevel(h, { ability, skill } = {}) {
    const o = h.offers[0], go = { screen: 'level', hero: h.id };
    if (!o) return { ok: false, why: 'The next level needs {n} more experience.', params: { n: this.xpFor(h.level + 1) - h.xp }, go: { screen: 'hero', hero: h.id } };
    if (!o.abilities.includes(ability)) return { ok: false, why: 'Choose one of the two abilities.', params: {}, go };
    if (o.skills.length && !o.skills.includes(skill)) return { ok: false, why: 'Choose one of the skills offered.', params: {}, go };
    h[ability]++;
    if (o.skills.length) h.skills[skill] = (h.skills[skill] || 0) + 1;
    (h.learned = h.learned || []).push({ ability, skill: o.skills.length ? skill : null });      // Carry reads it
    h.offers.shift();
    this.freshOffers(h);
    return { ok: true };
  },
  // an open offer may hold a skill that is full by now, or a new one when there is no room for it: it is taken out at once,
  // so that what the player sees can always be chosen
  freshOffers(h) {
    for (const o of h.offers) {
      o.skills = o.skills.filter((s) => (h.skills[s] || 0) < SKILLS[s].by.length && (h.skills[s] || Object.keys(h.skills).length < SKILL_LIMIT));
      if (!o.skills.length) o.skills = this.offerSkills(h);
    }
  },
  // for captains and the bot: the first ability offered, a skill he has before a new one
  autoLevel(h) {
    while (h.offers.length) {
      const o = h.offers[0], skill = o.skills.find((s) => h.skills[s]) || o.skills[0];
      if (!this.pickLevel(h, { ability: o.abilities[0], skill }).ok && !this.pickLevel(h, { ability: o.abilities[0], skill: o.skills[0] }).ok) break;
    }
  },
  learn(h, spell) {
    if (h.spells.includes(spell)) return { ok: false, why: '{name} knows this spell.', params: { name: this.name(h) }, go: { screen: 'hero', hero: h.id } };
    if (h.spells.length >= SPELL_LIMIT) return { ok: false, why: 'The spell book is full: {n} spells.', params: { n: SPELL_LIMIT }, go: { screen: 'hero', hero: h.id } };
    h.spells.push(spell);
    return { ok: true };
  },

  // ── gear ──
  // a found piece goes on when its place is free, else into the bag
  takeArtifact(h, id) {
    const slot = Object.keys(GEAR_SLOTS).find((s) => GEAR_SLOTS[s] === ARTIFACTS[id].slot && !h.gear[s]);
    if (slot) h.gear[slot] = id; else h.bag.push(id);
  },
  wear(h, id, slot) {
    const at = h.bag.indexOf(id), go = { screen: 'hero', hero: h.id };
    slot = slot || Object.keys(GEAR_SLOTS).find((s) => GEAR_SLOTS[s] === (ARTIFACTS[id] || {}).slot && !h.gear[s]) || Object.keys(GEAR_SLOTS).find((s) => GEAR_SLOTS[s] === (ARTIFACTS[id] || {}).slot);
    if (at < 0) return { ok: false, why: 'This is not in the bag.', params: {}, go };
    if (GEAR_SLOTS[slot] !== ARTIFACTS[id].slot) return { ok: false, why: '{name} does not fit there.', params: { name: ARTIFACTS[id].name }, go };
    h.bag.splice(at, 1);
    if (h.gear[slot]) h.bag.push(h.gear[slot]);
    h.gear[slot] = id;
    return { ok: true };
  },
  takeOff(h, slot) {
    if (!h.gear[slot]) return { ok: false, why: 'Nothing is worn there.', params: {}, go: { screen: 'hero', hero: h.id } };
    h.bag.push(h.gear[slot]);
    delete h.gear[slot];
    return { ok: true };
  },
  // a piece goes to another hero he meets: from the place it is worn (slot) or from the bag
  give(h, id, to, slot) {
    const go = { screen: 'hero', hero: h.id };
    if (to === h || Math.max(Math.abs(h.x - to.x), Math.abs(h.y - to.y)) > 1 || h.l !== to.l) return { ok: false, why: '{name} is too far away.', params: { name: this.name(to) }, go };
    if (slot ? h.gear[slot] !== id : !h.bag.includes(id)) return { ok: false, why: 'This is not in the bag.', params: {}, go };
    if (slot) delete h.gear[slot]; else h.bag.splice(h.bag.indexOf(id), 1);
    this.takeArtifact(to, id);
    return { ok: true };
  },

  // ── the walk ──
  place(h, x, y) {
    h.x = x; h.y = y;
    for (const c of G.castles) {
      if (c.guest === h.id) c.guest = null;
      if (c.x === x && c.y === y && c.l === h.l && c.side === h.side) c.guest = h.id;
    }
  },
  // walks today's part of a way. → { moved, end, … }:
  //   free (arrived) · oil (over for today) · seen (an enemy hero came into sight) · visit { thing, visit: the result of
  //   Heroes.visit, may hold an `ask` } · meet { hero } (an own hero) · fight { fight: Fights.setup } · blocked
  // A fight has not begun: the hero stands before it and the player may still turn round.
  move(h, steps) {
    const out = { moved: 0, end: 'free' };
    const foes = () => (h.side === 'you' ? G.heroes.filter((o) => o.side !== h.side && Fog.inSight(h.side, o.x, o.y, o.l)).map((o) => o.id) : []);
    const before = foes(), cost = this.ground(h);
    for (let i = 0; i < steps.length; i++) {
      const s = steps[i];
      // through a ring in the ice or an Ice Well: the same place of the other layer (sim/gates.js)
      if (s.l !== undefined && s.l !== h.l) {
        const g = Gates.cross(h);
        if (!g.ok) { out.end = h.oil < GATE_OIL ? 'oil' : 'blocked'; out.why = g; break; }
        out.moved++;
        if (i === steps.length - 1) { out.end = 'free'; out.crossed = true; }
        continue;
      }
      const through = steps[i + 1] && steps[i + 1].l !== undefined && steps[i + 1].l !== h.l;
      if (s.wait) { out.end = 'oil'; out.wait = true; break; }      // the way waits here for tomorrow's sky (sim/phasepath.js)
      const dx = Math.abs(s.x - h.x), dy = Math.abs(s.y - h.y), c0 = World.cost(s.x, s.y, h.l), sea = Sea.step(h, s.x, s.y);      // sea: the oil of a step on, onto or off the water (sim/sea.js), 0 = on land
      if (Math.max(dx, dy) !== 1 || !(c0 || sea) || (World.layer(h.l).occ[s.y * World.w + s.x] < 0)) { out.end = 'blocked'; break; }
      const c = sea || cost(c0) * (dx && dy ? DIAGONAL : 1);
      if (h.oil + 1e-9 < c) { out.end = 'oil'; break; }
      const other = World.heroAt(s.x, s.y, h.l), thing = World.objectAt(s.x, s.y, h.l);
      if (other && other.side === h.side) { out.end = 'meet'; out.hero = other.id; break; }
      if ((thing && Fights.guarded(h, thing)) || other) {
        out.end = 'fight';
        out.fight = Fights.setup(h, thing && Fights.guarded(h, thing) ? thing : other, { x: s.x, y: s.y, cost: c });
        break;
      }
      h.oil = Math.max(0, h.oil - c);
      this.place(h, s.x, s.y);
      const fresh = Fog.step(h);
      out.moved++;
      GameEvents.emit('moved', { hero: h.id, x: h.x, y: h.y, l: h.l });
      if (fresh) GameEvents.emit('seen', { side: h.side, n: fresh });
      if (h.side === 'regent') Regent.look(); else Regent.lookCastles(h.side);
      const guard = World.guardNear(h.x, h.y, h.l, h);
      if (guard && !thing) { out.end = 'fight'; out.fight = Fights.setup(h, guard); break; }
      if (thing && !(through && Gates.other(thing))) { out.end = 'visit'; out.thing = thing.id; out.visit = this.visit(h, thing); break; }
      const now = foes().find((id) => !before.includes(id));
      if (now) { out.end = 'seen'; out.hero = now; break; }
    }
    Fog.touch(h.side);
    return out;
  },
  visit(h, thing, choice) { return Visits.run(h, thing, choice); },

  // a hero leaves the map: beaten (his gear goes to the winner) or fled (he keeps it); he can be hired again
  leave(h, { fled = false, winner = null } = {}) {
    if (!fled && winner) for (const a of [...Object.values(h.gear), ...h.bag]) this.takeArtifact(winner, a);
    if (!fled) { h.gear = {}; h.bag = []; }
    h.army = Army.empty();
    G.heroes = G.heroes.filter((o) => o !== h);
    for (const c of G.castles) if (c.guest === h.id) c.guest = null;
    if (h.side === 'you') G.tavern.out.push(h); else Regent.lost(h);
    Fog.touch();
  }
};
