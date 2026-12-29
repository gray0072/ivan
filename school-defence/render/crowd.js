'use strict';

// School Defence — everything of S that stands, walks and flies, drawn with the kept frames of Art.fast. What the picture
// needs and the rules do not know (the phase of the steps, a flight after a push, when a post was built) is kept here by id.
// Drawing order: ground() → school() → lane(0…4) → air() → bars(). A zombie that is gone is dropped from here by itself.

const Crowd = (() => {
  const { ease, out, back, clamp, rnd } = Art.kit;
  const TALL = { bucket: 116, jumper: 102, sign: 104, piggy: 138, rider: 60, big: 124, floater: 165, shouter: 100, football: 106, cart: 100, strongman: 178, bus: 158, rockstar: 170, digger: 190, circus: 180, mayor: 200 };
  const STEP = 0.42;                    // cells of one pair of steps
  const HOP = 0.45;                     // s of the flight after a push or a slam
  const HURT = 0.16, POP = 0.36;        // s: the white blink of a hit, a new post springing up
  const BAR = 2.6;                      // s a zombie's health bar is seen after a hit
  const COMING = 0.3;                   // s a zombie takes to come out of its shadow at the gate
  const SEEDS = 6;                      // of a walker (Art.fast): the phase of the blow of a kept figure hangs on it
  let zs = new Map(), ps = new Map(), throwAt = -9, throwLen = 0.5, aim = 0.2;
  let order = [], barList = [];

  // the time of the picture; the rules stop at the end of a day, the picture goes on (the last one lies down to sleep)
  let after = 0;
  const T = () => (S.result ? S.time + after : S.time - (1 - View.blend) * SIM_DT);
  function clear() { zs = new Map(); ps = new Map(); throwAt = -9; aim = 0.2; after = 0; }

  // ---------- after every step of the sim ----------
  function stepped() {
    if (S.result) after += SIM_DT;
    for (const z of S.zombies) {
      let v = zs.get(z.id);
      if (!v) { zs.set(z.id, (v = { x0: z.x, x1: z.x, walk: rnd(z.seed, 3), hop: null, dy: ((z.seed % 5) - 2) * 0.024, flags: {}, live: 0 })); }
      const d = z.x - v.x1;
      // a push, a slam, a pulled pole: the rules move it at once, the picture lets it fly there
      if (d > 0.3 || d < -0.6) { v.hop = { from: place(z).x, at: View.clock }; v.x0 = z.x; } else { v.x0 = v.x1; v.walk += S.phase === 'lost' ? 0.045 : Math.abs(d) / STEP; }
      v.x1 = z.x;
      v.live = S.time;
    }
    if (zs.size > S.zombies.length + 20) for (const [id, v] of zs) if (v.live < S.time - 1) zs.delete(id);
  }
  // where a zombie is seen now, px; the feet
  function place(z) {
    const v = zs.get(z.id), g = View.geo;
    if (!v) return View.toPx(z.lane, z.x);
    const p = View.toPx(z.lane + (z.flags.wide ? 0.72 : v.dy), Util.lerp(v.x0, v.x1, View.blend));
    if (v.hop) {
      const h = (View.clock - v.hop.at) / HOP;
      if (h >= 1) { v.hop = null; Effects.land(p.x, p.y); } else { p.lift = Math.sin(h * Math.PI) * g.ch * 0.7; p.x = Util.lerp(v.hop.from, p.x, out(h)); }
    }
    return p;
  }
  const tall = (z) => TALL[z.kind] || 97;

  // ---------- the ground ----------
  // what lies flat; a pot of soup stands and is drawn in its lane
  function ground() {
    const t = T();
    for (const z of S.zones) {
      if (z.kind === 'soup' || z.kind === 'burst') continue;
      zone(z, t);
    }
    for (const p of S.posts) if (POSTS[p.kind].floor) post(p, t);
    coming();
  }
  function zone(z, t) {
    const p = View.toPx(z.lane, z.x);
    View.at(p.x, p.y - View.geo.ch * 0.16);
    Art.zone(View.ctx, z.kind, { t, k: clamp((t - z.at) / Math.max(0.01, z.until - z.at)), r: z.r });
  }
  // the shadows at the gate: a dark figure in the street walks up to the lane it will take
  const shades = new Map();
  function shade(kind) {
    let c = shades.get(kind);
    if (!c) {
      const big = ZOMBIES[kind].boss, w = big ? 320 : 170, h = big ? 270 : 170;
      c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d');
      g.translate(w / 2, h - 12);
      Art.zombie(g, kind, { t: 0.4, act: 'walk', walk: 0.12, seed: 1, armour: 1, flags: {}, boss: big, noShadow: true, solid: true });
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'source-in'; g.fillStyle = '#4a3a6e'; g.fillRect(0, 0, w, h);
      shades.set(kind, c);
    }
    return c;
  }
  function coming() {
    const g = View.geo, ctx = View.ctx;
    for (const q of S.incoming) {
      const def = ZOMBIES[q.kind], wait = q.in + (1 - View.blend) * SIM_DT, k = 1 - clamp(wait / INCOMING_TIME);
      const x = Math.min(SPAWN_X + wait * Math.min(def.speed, 0.45), 11), p = View.toPx(q.lane + (def.wide ? 0.72 : 0), x), c = shade(q.kind);
      ctx.globalAlpha = 0.16 + 0.44 * k;
      View.at(p.x, p.y - Math.abs(Math.sin(wait * 5)) * 3 * g.s);
      ctx.drawImage(c, -c.width / 2, 12 - c.height);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- the school ----------
  const barricadeLevel = () => (S.up.shutters ? 3 : S.up.lockers ? 2 : S.up.planks ? 1 : 0);
  function school() {
    const ctx = View.ctx, level = barricadeLevel(), t = T(), g = View.geo;
    for (const b of S.barricades) {
      const p = View.toPx(b.lane, 0), hit = Effects.knockOf(b.lane);
      View.at(p.x - hit * 5 * g.s + Math.sin(hit * 40) * hit * 3 * g.s, p.y);
      Art.fast.barricade(ctx, { level, hp: b.broken ? 0 : Math.max(0.02, b.hp / b.hpMax), seed: b.lane });
    }
    // the hero: the arm moves in the frame of the tap
    const h = g.hero, k = clamp((View.clock - throwAt) / throwLen), sling = !!S.up.slingshot || S.def.special === 'slingshot';
    const mood = S.phase === 'won' ? 'happy' : S.phase === 'lost' ? 'sad' : 'calm';
    View.at(h.x, h.y, h.s / g.s);
    Art.hero(ctx, { t: View.clock, look: Prefs.progress.look, throw: k, weapon: sling ? 'slingshot' : 'stone', aim: k < 1 || sling ? aim : 0.2, mood });
  }
  // the hand of the hero, px: the stone starts there
  const hand = () => ({ x: View.geo.hero.x + 20 * View.geo.hero.s, y: View.geo.hero.y - 52 * View.geo.hero.s });
  GameEvents.on('stone', (d) => {
    throwAt = View.clock;
    if (!d.shot || !View.geo) return;
    throwLen = Math.min(0.5, S.hero.reload || 0.5);
    const a = hand(), b = View.toPx(d.shot.tlane, d.shot.tx);
    aim = Math.atan2(b.y - 45 * View.geo.s - a.y, b.x - a.x);
  });

  // ---------- a lane: its posts, then its zombies, then what flies along it ----------
  function lane(n) {
    const t = T();
    for (const p of S.posts) if (p.lane === n && !POSTS[p.kind].floor) post(p, t);
    order.length = 0;
    for (const z of S.zombies) if ((z.flags.wide ? z.lane + 1 : z.lane) === n) order.push(z);
    if (order.length > 1) order.sort(byDepth);
    for (const z of S.zones) if (z.kind === 'soup' && z.lane === n) zone(z, t);
    for (const z of order) zombie(z, t);
    for (const s of S.shots) if (s.straight && s.lane === n) straight(s, t);
  }
  // those lying asleep behind the ones who still walk, then the lower ones in front
  const depth = (z) => { const v = zs.get(z.id); return (z.act === 'ko' ? -1 : 0) + (v ? v.dy : 0) - z.x * 1e-4; };
  const byDepth = (a, b) => depth(a) - depth(b);

  function post(p, t) {
    let v = ps.get(p.id);
    if (!v) ps.set(p.id, (v = { born: S.time < 0.1 ? -9 : View.clock, up: -9 }));
    const def = POSTS[p.kind], g = View.geo, ctx = View.ctx, at = View.toPx(p.lane, p.col + 0.5);
    const rate = postStats(p.kind, p.level, p.mastery).rate || 1, len = Util.clamp(0.9 / rate, 0.24, 0.75);
    const born = (View.clock - v.born) / POP, up = (View.clock - v.up) / POP, hit = t - p.hitAt;
    let sx = 1, sy = 1, dx = 0;
    if (born < 1) { sy = Math.max(0.05, back(clamp(born))); sx = 2 - sy; at.y -= (1 - out(clamp(born * 1.6))) * g.ch * 0.5; }
    else if (up < 1) { const q = Math.sin(up * Math.PI); sy = 1 + q * 0.16; sx = 1 - q * 0.08; }
    if (hit >= 0 && hit < 0.25) dx = -Math.sin((hit / 0.25) * Math.PI) * 5 * g.s;
    View.at(at.x + dx, at.y);
    if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
    Art.fast.post(ctx, p.kind, { t: View.clock + p.id * 0.31, level: p.level, mastery: p.mastery, shoot: clamp((t - p.shotAt) / len), hp: def.floor ? 1 : p.hp / p.hpMax, seed: p.id, off: p.off > S.time, boost: p.boost > S.time });
    if (!def.floor && p.hp < p.hpMax) barList.push(at.x, at.y + 5 * g.s, p.hp / p.hpMax, 0.62, 1, 0);
  }
  GameEvents.on('upgrade', (d) => { const v = ps.get(d.post.id); if (v) v.up = View.clock; });

  function zombie(z, t) {
    const v = zs.get(z.id), g = View.geo, ctx = View.ctx, p = place(z);
    if (!v) return;
    const dark = S.weather.night && !zombieVisible(z), a = t - z.actAt;
    if (dark) { Light.eyes(z, p, v.walk); return; }
    const f = Object.assign(v.flags, z.flags);
    f.wet = z.wetUntil > S.time;
    if (!f.signDown) f.signDown = undefined;             // false would make frames of its own (Art.fast)
    f.slowed = S.zones.length > 0 && S.zones.some((q) => q.slow && inArea(z, q.lane, q.x, q.r));
    if (z.kind === 'bus') f.door = z.phase === 2 ? clamp(1 - Math.abs(z.unloadT - ZOMBIES.bus.unloadEvery + 0.8) / 1) : 0;
    let act = z.act, k = z.actT > 0 ? clamp(a / z.actT) : 0;
    if (act === 'ko') k = clamp(a / KO_TIME);
    if (v.hop) { act = z.act === 'walk' || z.act === 'bang' ? 'fly' : act; }
    const fresh = t - z.bornAt, hurt = 0.6 * clamp(1 - (t - z.hitAt) / HURT);
    if (fresh < COMING && z.x > SPAWN_X - 1) ctx.globalAlpha = 0.5 + 0.5 * clamp(fresh / COMING);
    View.at(p.x, p.y);
    const lift = (p.lift || 0) / (g.s * ART_CELL_H);
    Art.fast.zombie(ctx, z.kind, {
      // the fists of the picture land when the rules count the blow
      t: act === 'bang' ? a + 0.15 - rnd((z.seed % (z.kind === 'walker' ? SEEDS : 2)), 12) + 1 : t,
      act, k, walk: v.walk, seed: z.seed, hurt, armour: z.armourMax > 0 ? z.armour / z.armourMax : act === 'ko' ? 0 : 1,
      flags: f, y: z.y + lift, boss: z.boss, phase: z.boss && z.kind !== 'bus' && z.kind !== 'strongman' ? z.phase : 0
    });
    ctx.globalAlpha = 1;
    if (act === 'ko' || z.boss) return;
    const since = t - z.hitAt;
    if (since < BAR && (z.hp < z.hpMax || z.armour < z.armourMax)) barList.push(p.x, p.y - (z.y + lift) * ART_CELL_H * g.s - (tall(z) + 6) * g.s, z.hp / z.hpMax, 0.4, clamp((BAR - since) * 3), z.armourMax > 0 ? Math.max(0, z.armour / z.armourMax) : 0);
  }

  // ---------- what flies ----------
  const BIG = { stone: 1.15, marble: 1.2, chestnut: 1.2, chalk: 0.95, tennis: 0.95, balloon: 1.05, book: 1.15, dumbbell: 1.1 };
  function thing(s, x, y, t) {
    View.at(x, y, BIG[s.kind] || 1);
    Art.fast.shot(View.ctx, s.kind, { t: t + s.id * 0.13, seed: s.id });
  }
  function straight(s, t) {
    const g = View.geo, x = Math.max(s.x0 + 0.15, s.x - SHOT_SPEED * SIM_DT * (1 - View.blend)), p = View.toPx(s.lane, x);
    thing(s, p.x, p.y - 40 * g.s, t);
  }
  // thrown and dropped things, over everybody's head
  function air() {
    const t = T(), g = View.geo;
    for (const z of S.zones) if (z.kind === 'burst') zone(z, t);
    for (const s of S.shots) {
      if (s.straight) continue;
      const k = clamp((s.t - (1 - View.blend) * SIM_DT) / s.T), target = s.zombieId ? S.zombies.find((z) => z.id === s.zombieId) : null;
      let b;
      if (target) { const h = View.headPx(target); b = { x: h.x, y: h.y - h.tall * 0.62 }; } else { const p = View.toPx(s.tlane, s.tx); b = { x: p.x, y: p.y - 12 * g.s }; }
      if (s.hero && s.from === 'hero') {
        const a = hand(), arc = Math.min(40, Math.abs(b.x - a.x) * 0.1) * Math.sin(k * Math.PI);
        thing(s, Util.lerp(a.x, b.x, k), Util.lerp(a.y, b.y, k) - arc, t);
        continue;
      }
      const from = View.toPx(s.lane, s.x0), low = s.hero ? 50 : s.kind === 'dumbbell' ? 150 : 60, high = s.hero ? 20 : s.kind === 'book' ? 95 : 120;
      const x = Util.lerp(from.x, b.x, k), y = Util.lerp(from.y - low * g.s, b.y, s.kind === 'book' ? k * k : k) - Math.sin(k * Math.PI) * high * g.s;
      // its shadow on the ground tells where it will fall
      if (!s.hero) { View.at(x, Util.lerp(from.y, b.y + (target ? 40 : 12) * g.s, k)); Art.kit.shadow(View.ctx, 13, 4, 0, 0, 0.2); }
      thing(s, x, y, t);
    }
  }

  // ---------- the health bars: x, y, share, width in cells, alpha, armour ----------
  function bars() {
    const ctx = View.ctx, g = View.geo, h = Math.max(3, 5.5 * g.s);
    for (let i = 0; i < barList.length; i += 6) {
      const share = clamp(barList[i + 2]), w = barList[i + 3] * g.cw, x = barList[i] - w / 2, y = barList[i + 1], ar = barList[i + 5];
      ctx.globalAlpha = barList[i + 4];
      ctx.fillStyle = '#35263f'; ctx.fillRect(x - 1.5, y - 1.5, w + 3, h + 3);
      ctx.fillStyle = share > 0.6 ? '#7ed957' : share > 0.3 ? '#ffc83d' : '#ff5a4f'; ctx.fillRect(x, y, w * share, h);
      if (ar > 0) { ctx.fillStyle = '#35263f'; ctx.fillRect(x - 1.5, y - h - 1.5, w + 3, h); ctx.fillStyle = '#c9d6e6'; ctx.fillRect(x, y - h, w * ar, h - 1.5); }
    }
    ctx.globalAlpha = 1;
    barList.length = 0;
    for (const lane of S.lanes) {
      const b = S.barricades[lane];
      if (b.broken || b.hp >= b.hpMax) continue;
      const p = View.toPx(lane, 0), share = b.hp / b.hpMax, w = g.ch * 0.6, x = p.x + 12 * g.s, y = p.y - 6 * g.s;
      ctx.fillStyle = '#35263f'; ctx.fillRect(x - 1.5, y - w - 1.5, h + 3, w + 3);
      ctx.fillStyle = share > 0.6 ? '#7ed957' : share > 0.3 ? '#ffc83d' : '#ff5a4f'; ctx.fillRect(x, y - w * share, h, w * share);
    }
  }
  return { clear, stepped, place, tall, ground, school, lane, air, bars, hand, time: T, ease };
})();
