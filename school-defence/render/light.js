'use strict';

// School Defence — the weather and the light over the yard, by art/weather.js: rings of rain under the figures; the dark with
// its lit places, the eyes of those who walk in it, and the drops over everything. The lit places are those of the rules
// (schoolLight and yardLights in sim/weather.js): what is seen can be shot at. Also the dusk of day 15 (a picture only) and
// the dawn of day 30, when the dark goes and the pink rain comes.
//
//   under()          under the figures: rings, the sunrise         over()      over them: the dark, the eyes, the rain
//   eyes(z, p, walk) this zombie is in the dark: only its eyes     flash(z, s) a stone reached it: it is seen for a moment
//   shown(z)         is it seen now, by the light or by a flash

const Light = (() => {
  const NIGHT = 0.8, PLAN = 0.56;       // how dark it is, and while the player looks for a place
  const DUSK = [0.05, 0.42];            // day 15: from the first wave to the last
  const FLASH = 0.55;                   // s a zombie hit in the dark is seen
  const DAWN = 3.2, SUN = 9;            // s: the dark goes, the sun comes up
  const EDGE = 0.3;                     // cells: the light fades just past the edge of the rules
  const { clamp } = Art.kit;
  let eyesOf = [], dark = 0, plan = 0, flashes = new Map(), glow = null;

  function clear() { flashes.clear(); eyesOf = []; plan = 0; }
  const since = () => (S.dawnAt ? Crowd.time() - S.dawnAt : 0);
  const morning = () => S.dawnAt > 0;

  function under() {
    eyesOf = [];
    const g = View.geo, ctx = View.ctx;
    if (morning()) { const { w, h } = View.size; Art.dawn(ctx, w, h, { k: Math.min(0.62, 0.1 + since() / SUN), t: View.clock }); }
    if (dark > 0.01) shine(clamp(dark * 1.4));
    if (!S.weather.rain && !morning()) return;
    const first = Math.min(...S.lanes), last = Math.max(...S.lanes);
    Art.rainRings(ctx, { t: View.clock, x0: g.x0, y0: g.y0 + first * g.ch, w: g.cw * COLS, h: g.ch * (last - first + 1), vaccine: morning() });
  }
  function eyes(z, p, walk) { eyesOf.push([z, p.x, p.y, walk]); }
  function flash(z, time = FLASH) { flashes.set(z.id, Math.max(View.clock + time, flashes.get(z.id) || 0)); }
  function shown(z) {
    if (!S.weather.night || zombieOut(z) || zombieVisible(z)) return true;
    const until = flashes.get(z.id);
    if (until === undefined) return false;
    if (until > View.clock) return true;
    flashes.delete(z.id);
    return false;
  }

  // the lit places as soft holes: { x, y, r, flat }
  function lights() {
    const g = View.geo, list = [], far = schoolLight(), flat = g.ch / g.cw;
    const hole = (lane, x, r, k = 1) => { const p = View.toPx(lane, x); list.push({ x: p.x, y: p.y - g.ch * 0.36, r: (r + EDGE) * g.cw, flat, k }); };
    // the school: a wall of light as far as it reaches; without it only the hero's own lamp
    if (far > 0) {
      const r = 1.25;
      for (let lane = 0; lane < LANES; lane++) for (let x = far - r; x > -1.2; x -= 1.4) hole(lane, x, r);
      list.push({ x: g.x0 - g.cw, y: g.y0 + g.ch * LANES * 0.5, r: g.ch * LANES * 0.62 });
    }
    list.push({ x: g.hero.x, y: g.hero.y - 30 * g.s, r: g.ch * (far > 0 ? 2.6 : 1.15) });
    for (const l of yardLights()) hole(l.lane, l.x, l.r);
    // the lamps of the gate shine on nobody
    if (far > 0) for (const l of Art.lampSpots({ x0: g.x0, y0: g.y0, cell: { w: g.cw, h: g.ch } })) list.push({ x: l.x, y: l.y, r: g.cw * 0.75, k: 0.7 });
    // where a stone has just landed; where the picked post would give light
    for (const [z, x, y] of flashing()) list.push({ x, y: y - 48 * g.s, r: g.cw * (z.boss ? 1.5 : 0.85), k: Math.min(1, (flashes.get(z.id) - View.clock) / FLASH * 1.6) });
    const m = View.mark, def = m.build && POSTS[m.build];
    if (m.hover && def && m.ok && (!def.floor || def.light)) hole(m.hover.lane, m.hover.x, (def.light || POST_LIGHT) + 0.5, 0.85);
    return list;
  }
  function flashing() {
    const list = [];
    for (const z of S.zombies) if (flashes.has(z.id)) { const p = Crowd.place(z); list.push([z, p.x, p.y]); }
    return list;
  }

  // a warm shine around what burns: lanterns, lamps, the sparks of a generator; most of it lies on the ground, under the
  // figures, so that nobody is bleached by it
  function shine(strength) {
    const g = View.geo, ctx = View.ctx;
    if (!glow) {
      glow = document.createElement('canvas'); glow.width = glow.height = 64;
      const c = glow.getContext('2d'), r = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      for (const [q, a] of [[0, 0.85], [0.25, 0.42], [0.6, 0.13], [1, 0]]) r.addColorStop(q, 'rgba(255,196,96,' + a + ')');
      c.fillStyle = r; c.fillRect(0, 0, 64, 64);
    }
    const one = (lane, x, r, up, a) => { const p = View.toPx(lane, x), q = r * g.cw * (1 + 0.03 * Math.sin(View.clock * 7 + x * 9 + lane)); ctx.globalAlpha = a * strength; ctx.drawImage(glow, p.x - q, p.y - up * g.s - q * 0.86, q * 2, q * 1.72); };
    ctx.globalCompositeOperation = 'lighter';
    for (const l of S.lamps) one(l.lane, l.col + 0.5, 1.5, 96, 0.5);
    for (const p of S.posts) if (POSTS[p.kind].light && p.kind !== 'drone') one(p.lane, p.col + 0.5, p.kind === 'lantern' ? 1.9 : 1.5, 40, p.kind === 'lantern' ? 0.6 : 0.35);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }

  // how dark it should be now
  function level(dt) {
    plan = clamp(plan + (View.mark.build || View.mark.teacher ? dt : -dt) * 5);
    if (S.weather.night) return Util.lerp(NIGHT, PLAN, plan);
    if (morning()) return NIGHT * clamp(1 - since() / DAWN);
    if (S.def.dusk) { const k = Util.lerp(DUSK[0], DUSK[1], clamp((S.wave - (S.phase === 'break' ? S.breakLeft / WAVE_BREAK : 0)) / S.waves)); return dark + clamp(k - dark, -dt * 0.05, dt * 0.05); }
    return 0;
  }
  // the balloons of the Mayor have little lamps in them: they are seen in the dark before the one who hides behind them
  function partyLights(z, x, y) {
    const ctx = View.ctx, n = z.flags.balloons || 0;
    if (!n) return;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 + 0.08 * Math.sin(View.clock * 5);
    ctx.drawImage(glow, -40, -190, 280, 230);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.92;
    View.at(x, y); Art.mayorBalloons(ctx, n, View.clock);
    ctx.globalAlpha = 1;
  }
  function over(dt) {
    const ctx = View.ctx, { w, h } = View.size;
    if (S.time < 0.1) dark = S.def.dusk ? DUSK[0] : 0;
    dark = level(dt);
    if (dark > 0.01) {
      Art.night(ctx, w, h, { lights: lights(), dark, warm: 0 });
      shine(clamp(dark * 1.4) * 0.22);
    }
    for (const [z, x, y, walk] of eyesOf) { View.at(x, y); Art.eyes(ctx, z.kind, { t: View.clock, seed: z.seed, walk, y: Crowd.fit(z).y, boss: z.boss, act: z.act }); if (z.kind === 'mayor' && z.phase === 1) partyLights(z, x, y); }
    View.flat();
    if (S.weather.rain) Art.rain(ctx, w, h, { t: View.clock, k: S.weather.night ? 0.55 : 0.8 });
    if (morning()) Art.rain(ctx, w, h, { t: View.clock, k: 0.75 * clamp((since() - 1.6) / 1.5), vaccine: true });
  }
  return { under, over, eyes, flash, shown, clear, get dark() { return dark; } };
})();
