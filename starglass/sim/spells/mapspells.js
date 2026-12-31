'use strict';

// Starglass — the spells of the adventure map (SPELLS[id].map): Guiding Lamp shows land, Beacon brings a hero home. The same glow as
// in battle. MapSpells.can(hero, id, at?) → { ok } or a refusal · cast(…) → { ok, say, params, … } · captains(): the Regent's side.
// Used by sim/turn.js, the bot and the screens (ui/ calls can() for a grey button and cast() for the deed).

const MapSpells = {
  list(h) { return h.spells.filter((s) => SPELLS[s] && SPELLS[s].map); },
  // glow and strength as in a battle, from the hero on the map
  cost(h, id) {
    const S = SPELLS[id], sc = SCHOOLS[S.school];
    return Math.max(1, S.glow - (sc.phase === Sky.phase() ? BATTLE.phaseGlow : 0) - (h.skills[sc.skill] || 0));
  },
  power(h, id) {
    const S = SPELLS[id], t = Heroes.trait(h, 'school'), k = 1 + BATTLE.skill.school * (h.skills[SCHOOLS[S.school].skill] || 0) + (t && t.school === S.school ? t.pct / 100 : 0);
    return Math.max(1, Math.min(S.most || Infinity, Math.round((S.base + S.per * Heroes.stat(h, 'focus')) * k)));
  },
  // how far from the hero the lamp may float
  reach(h) { return this.power(h, 'guidingLamp') * LAMP_REACH; },
  // the nearest castle of his side with a free gate
  home(h) {
    const d = (c) => Math.hypot(c.x - h.x, c.y - h.y);
    return G.castles.filter((c) => c.side === h.side && c.l === h.l && !c.guest && !World.heroAt(c.x, c.y, c.l)).sort((a, b) => d(a) - d(b))[0] || null;
  },
  can(h, id, at) {
    const go = { screen: 'hero', hero: h.id }, no = (why, params = {}, to = go) => ({ ok: false, why, params, go: to });
    if (!SPELLS[id] || !SPELLS[id].map || !h.spells.includes(id)) return no('The hero does not know this spell.');
    const c = this.cost(h, id);
    if (h.glow < c) return no('It takes {n} glow, the hero has {have}.', { n: c, have: h.glow });
    if (id === 'guidingLamp' && at) {
      const far = this.reach(h), d = Math.ceil(Math.hypot(at.x - h.x, at.y - h.y));
      if (!World.inside(at.x, at.y, h.l)) return no('The lamp does not leave the map.');
      if (d > far) return no('Too far for the lamp: {n} tiles, it floats {far}.', { n: d, far }, { screen: 'map', hero: h.id });
    }
    if (id === 'beacon') {
      if (G.castles.some((k) => k.guest === h.id)) return no('{name} is at home already.', { name: Heroes.name(h) });
      if (h.oil < BEACON_OIL) return no('The Beacon needs {n} oil: cast it in the morning.', { n: BEACON_OIL });
      if (h.l) return no('The Beacon does not find a way through the ice. Go up first.', {}, { screen: 'map', hero: h.id });
      if (!this.home(h)) return no('No castle of yours has a free gate.', {}, { screen: 'map', hero: h.id });
    }
    return { ok: true };
  },
  cast(h, id, at) {
    const c = this.can(h, id, at);
    if (!c.ok) return c;
    h.glow -= this.cost(h, id);
    GameEvents.emit('mapSpell', { hero: h.id, spell: id });
    if (id === 'guidingLamp') {
      const p = at || h, n = this.power(h, id), fresh = Fog.reveal(h.side, p.x, p.y, h.l, n);
      Fog.touch(h.side);
      return { ok: true, say: 'The lamp shows the land {n} tiles round.', params: { n }, seen: fresh, x: p.x, y: p.y };
    }
    const k = this.home(h);
    Heroes.place(h, k.x, k.y);
    h.oil = 0; h.path = null;
    Fog.step(h); Fog.touch(h.side);
    return { ok: true, say: '{name} stands in {place}.', params: { name: Heroes.name(h), place: k.name }, castle: k.id, x: k.x, y: k.y };
  },

  // in the morning of the Regent, before his captains walk: one who is far goes home by Beacon when a castle of his is in danger,
  // one who is looking round sends a lamp ahead
  captains() {
    for (const h of G.heroes.filter((o) => o.side === 'regent' && this.list(o).length)) {
      const k = this.can(h, 'beacon').ok && this.home(h);
      if (k && Regent.danger(k) && Math.hypot(k.x - h.x, k.y - h.y) > h.oil / ROAD_OIL / 2) { this.cast(h, 'beacon'); Regent.drop(h); continue; }
      const p = Regent.plan(h), full = Heroes.glowMax(h);
      if (p && p.kind === 'scout' && h.glow > full * 0.8) {
        const d = Math.hypot(p.target.x - h.x, p.target.y - h.y), f = Math.min(1, this.reach(h) / Math.max(1, d) * 0.95), at = { x: Math.round(h.x + (p.target.x - h.x) * f), y: Math.round(h.y + (p.target.y - h.y) * f) };
        if (this.can(h, 'guidingLamp', at).ok) this.cast(h, 'guidingLamp', at);
      }
    }
  }
};
