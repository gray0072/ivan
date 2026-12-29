'use strict';

// School Defence — the weather and the light over the yard, by art/weather.js: rings of rain under the figures; the dark with
// its lit places, the eyes of those who walk in it, and the drops over everything.

const Light = (() => {
  let eyesOf = [];      // zombies in the dark, drawn after the night: [z, x, y, walk]

  function under() {
    eyesOf = [];
    if (!S.weather.rain) return;
    const g = View.geo, first = Math.min(...S.lanes), last = Math.max(...S.lanes);
    Art.rainRings(View.ctx, { t: View.clock, x0: g.x0, y0: g.y0 + first * g.ch, w: g.cw * COLS, h: g.ch * (last - first + 1) });
  }
  function eyes(z, p, walk) { eyesOf.push([z, p.x, p.y, walk]); }

  // where the light comes from, as the rules see it (isLit in sim/weather.js): the school, the posts; the lamps are a picture
  function lights() {
    const g = View.geo, list = [], far = upgradeValue('light', NIGHT_LIGHT), h = g.ch * LANES;
    for (let lane = 0; lane < LANES; lane++) for (let x = 0; x < far; x += 1.5) list.push({ x: g.x0 + (x + 0.2) * g.cw, y: g.y0 + (lane + 0.5) * g.ch, r: g.cw * 1.5 });
    list.push({ x: g.hero.x, y: g.hero.y - 30, r: h * 0.6 }, { x: g.x0 - g.cw, y: g.y0 + h * 0.9, r: h * 0.5 });
    for (const p of S.posts) {
      const def = POSTS[p.kind] || {};
      if (def.floor || p.col + 0.5 < far - 1) continue;
      const at = View.toPx(p.lane, p.col + 0.5);
      list.push({ x: at.x, y: at.y - g.ch * 0.4, r: ((def.light || POST_LIGHT) + 0.6) * g.cw });
    }
    for (const l of Art.lampSpots({ x0: g.x0, y0: g.y0, cell: { w: g.cw, h: g.ch } })) list.push({ x: l.x, y: l.y, r: g.cw * 1.1, k: 0.8 });
    return list;
  }
  function over() {
    const ctx = View.ctx, { w, h } = View.size;
    if (S.weather.night) {
      Art.night(ctx, w, h, { lights: lights() });
      for (const [z, x, y, walk] of eyesOf) { View.at(x, y); Art.eyes(ctx, z.kind, { t: View.clock, seed: z.seed, walk, y: z.y, boss: z.boss, act: z.act }); }
      View.flat();
    }
    if (S.weather.rain) Art.rain(ctx, w, h, { t: View.clock, k: 0.8 });
  }
  return { under, over, eyes };
})();
