'use strict';

// Starglass — what a side has seen and what is in its sight. Seen tiles are a bit array per side and layer; G keeps them
// packed as text (G.sides[side].seen) — Fog.pack() before a save, Fog.load() after a load. The Regent's captains use the
// same fog (sim/regent.js). Castles are on everybody's chart: Fog.knows.

const Fog = (() => {
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let bits = {}, lit = {}, stale = {};
  const size = () => World.w * World.h;

  function pack() {
    for (const side in G.sides) {
      const b = bits[side];
      let s = '';
      for (let i = 0; i < b.length; i += 6) {
        let v = 0;
        for (let k = 0; k < 6; k++) v |= (b[i + k] || 0) << k;
        s += B64[v];
      }
      G.sides[side].seen = s;
    }
  }
  function load() {
    bits = {}; lit = {}; stale = {};
    for (const side in G.sides) {
      const b = bits[side] = new Uint8Array(size() * World.depth), s = G.sides[side].seen || '';
      for (let i = 0; i < s.length; i++) { const v = B64.indexOf(s[i]); for (let k = 0; k < 6; k++) if (i * 6 + k < b.length) b[i * 6 + k] = (v >> k) & 1; }
      lit[side] = new Uint8Array(b.length);
      stale[side] = true;
    }
  }
  // a round patch of light; returns how many tiles were new
  function disc(side, x, y, l, r, now) {
    const b = bits[side], v = lit[side], W = World.w, H = World.h, base = l * size(), rr = (r + 0.4) * (r + 0.4);
    let fresh = 0;
    for (let ty = Math.max(0, y - r); ty <= Math.min(H - 1, y + r); ty++) for (let tx = Math.max(0, x - r); tx <= Math.min(W - 1, x + r); tx++) {
      if ((tx - x) * (tx - x) + (ty - y) * (ty - y) > rr) continue;
      const i = base + ty * W + tx;
      if (!b[i]) { b[i] = 1; fresh++; }
      if (now) v[i] = 1;
    }
    return fresh;
  }
  function refresh(side) {
    stale[side] = false;
    lit[side].fill(0);
    for (const c of G.castles) if (c.side === side) disc(side, c.x, c.y, c.l, c.built.lamp ? SIGHT.lamp : SIGHT.castle, true);
    for (const id in G.objects) { const o = G.objects[id]; if (o.owner === side && World.rule(o).sight) disc(side, o.x, o.y, o.l, World.rule(o).sight, true); }
    for (const h of G.heroes) if (h.side === side) disc(side, h.x, h.y, h.l, Heroes.sight(h), true);
    Light.show(bits[side], lit[side]);      // where it is noon on a map of an eternal eclipse (sim/light.js)
  }
  const need = (side) => { if (stale[side]) refresh(side); };

  return {
    pack, load,
    touch(side) { if (side) stale[side] = true; else for (const s in stale) stale[s] = true; },
    refresh(side) { refresh(side); },
    // the light of a hero who walks: quick, without the rest of the side
    step(hero) { need(hero.side); const n = disc(hero.side, hero.x, hero.y, hero.l, Heroes.sight(hero), true); if (n && hero.side === 'you') Links.look(); return n; },
    reveal(side, x, y, l, r) { need(side); const n = disc(side, x, y, l, r, false); if (n && side === 'you') Links.look(); return n; },
    lift(side) { bits[side].fill(1); },
    seen(side, x, y, l = 0) { return World.inside(x, y, l) && !!bits[side][l * size() + y * World.w + x]; },
    inSight(side, x, y, l = 0) { need(side); return World.inside(x, y, l) && !!lit[side][l * size() + y * World.w + x]; },
    // 0 never seen, 1 seen before, 2 in sight
    at(side, x, y, l = 0) { return this.inSight(side, x, y, l) ? 2 : this.seen(side, x, y, l) ? 1 : 0; },
    bits(side) { return bits[side]; },
    // does a side know of this thing: castles always, things once seen, heroes only while in sight
    knows(side, o) {
      if (o.garrison) return true;
      if (o.army) return o.side === side || this.inSight(side, o.x, o.y, o.l);
      return this.seen(side, o.x, o.y, o.l);
    }
  };
})();
