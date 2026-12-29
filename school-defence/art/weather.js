'use strict';

// School Defence — the weather over the whole canvas, in CSS px (w × h), called once a frame by render/:
//   Art.rainRings(ctx, o)    before the figures: rings on the paving; o: { t, x0, y0, w, h } the open lanes
//   Art.rain(ctx, w, h, o)   after them: { t, k: how strong 0–1 }; pink with o.vaccine, then drops and hearts
//   Art.night(ctx, w, h, o)  the dark with soft holes: { lights: [{ x, y, r, soft }], dark: 0–1 (0.82), warm: 0–1 }, r in px
//   Art.eyes(ctx, kind, o)   the eyes of a zombie in the dark, in art units like Art.zombie: { t, seed, walk, y, boss, act },
//                            drawn after Art.night; the figure itself is not drawn there, or its outline tells the kind
//   Art.dawn(ctx, w, h, o)   the morning of day 30: { k: 0 night – 1 day }, over the yard and under the figures
// Rain and night are cheap: a tile drawn many times; a dark picture at a sixth of the size, scaled up. After art/style.js.

(function () {
  const { TAU, C, HEART, rnd, num, clamp, lerp, ink, oval, figure, BEAT } = Art.kit;
  const canvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  };

  // ---- rain ----
  const TILE = 380;
  const tiles = new Map();
  // a tile of drops near and far, all along the wind; at the pixel ratio s
  function tile(vaccine, s) {
    const key = (vaccine ? 'v' : 'r') + s;
    let c = tiles.get(key);
    if (c) return c;
    if (tiles.size > 6) tiles.clear();
    c = canvas(TILE * s, TILE * s);
    const g = c.getContext('2d');
    g.scale(c.width / TILE, c.height / TILE);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const n = vaccine ? 54 : 100;
    for (let i = 0; i < n; i++) {
      const near = i % 3 === 0,
        x = rnd(i, 81) * TILE,
        y = ((i + rnd(i, 82)) / n) * TILE,
        l = vaccine ? (near ? 12 : 8) : near ? 25 : 15;
      // a drop that leaves the tile on one side comes in on the other
      for (const dx of [-TILE, 0, TILE])
        for (const dy of [-TILE, 0, TILE]) {
          const px = x + dx,
            py = y + dy;
          if (px < -30 || px > TILE + 30 || py < -30 || py > TILE + 30) continue;
          if (vaccine && i % 5 === 0) {
            g.save();
            g.translate(px, py);
            g.scale(0.62, 0.62);
            ink(g, HEART, '#ff8fc0', 2.4, '#c9467f');
            g.restore();
            continue;
          }
          const ink2 = vaccine ? 'rgba(201,70,127,0.75)' : 'rgba(70,104,160,0.5)',
            c2 = vaccine ? (near ? '#ffb3d6' : '#ff8fc0') : near ? 'rgba(235,247,255,0.95)' : 'rgba(205,228,248,0.7)';
          for (const [col, w] of near
            ? [
                [ink2, vaccine ? 5.4 : 3.8],
                [c2, vaccine ? 3 : 1.9],
              ]
            : [[c2, vaccine ? 2.6 : 1.5]]) {
            g.strokeStyle = col;
            g.lineWidth = w;
            g.beginPath();
            g.moveTo(px, py);
            g.lineTo(px - l * 0.24, py + l);
            g.stroke();
          }
        }
    }
    tiles.set(key, c);
    return c;
  }
  Art.rain = function (ctx, w, h, o = {}) {
    const m = ctx.getTransform(),
      s = Math.min(2, Math.max(1, Math.round(Math.hypot(m.a, m.b) * 2) / 2)),
      c = tile(!!o.vaccine, s),
      t = num(o.t, 0),
      v = o.vaccine ? 170 : 620;
    const oy = (t * v) % TILE,
      ox = (((-t * v * 0.24) % TILE) + TILE) % TILE;
    ctx.save();
    ctx.globalAlpha *= clamp(num(o.k, 1));
    for (let y = oy - TILE; y < h; y += TILE) for (let x = ox - TILE; x < w; x += TILE) ctx.drawImage(c, x, y, TILE, TILE);
    ctx.restore();
  };
  // 24 rings, each grows and fades and comes back elsewhere
  Art.rainRings = function (ctx, o = {}) {
    const t = num(o.t, 0),
      n = num(o.n, 24);
    ctx.save();
    ctx.strokeStyle = o.vaccine ? '#ff9fc8' : '#f2fbff';
    ctx.lineWidth = 1.7;
    for (let q = 0; q < 3; q++) {
      ctx.globalAlpha = [0.95, 0.6, 0.25][q];
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = t * 1.7 + rnd(i, 91),
          k = a - Math.floor(a),
          turn = Math.floor(a);
        if (Math.floor(k * 3) !== q) continue;
        const x = o.x0 + rnd(i * 31 + turn, 92) * o.w,
          y = o.y0 + rnd(i * 31 + turn, 93) * o.h,
          r = 2 + k * 11;
        ctx.moveTo(x + r, y);
        ctx.ellipse(x, y, r, r * 0.42, 0, 0, TAU);
        if (q === 0) {
          for (const d of [-1, 1]) {
            ctx.moveTo(x + d * 4, y - 3);
            ctx.lineTo(x + d * (6 + k * 12), y - 6 - k * 8);
          }
        }
      }
      ctx.stroke();
    }
    ctx.restore();
  };

  // ---- the night ----
  const DOWN = 6; // the dark is this many times smaller than the canvas
  let dark = null,
    dg = null,
    hole = null,
    glow = null;
  function spots() {
    const make = (stops) => {
      const c = canvas(64, 64),
        g = c.getContext('2d'),
        r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      for (const [q, col] of stops) r.addColorStop(q, col);
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
      return c;
    };
    hole = make([
      [0, 'rgba(0,0,0,1)'],
      [0.55, 'rgba(0,0,0,0.97)'],
      [0.75, 'rgba(0,0,0,0.7)'],
      [0.9, 'rgba(0,0,0,0.22)'],
      [1, 'rgba(0,0,0,0)'],
    ]);
    glow = make([
      [0, 'rgba(255,214,120,1)'],
      [0.5, 'rgba(255,200,110,0.6)'],
      [1, 'rgba(255,190,110,0)'],
    ]);
  }
  Art.night = function (ctx, w, h, o = {}) {
    const W = Math.ceil(w / DOWN),
      H = Math.ceil(h / DOWN),
      k = clamp(num(o.dark, 0.82)),
      lights = o.lights || [];
    if (k <= 0) return;
    if (!hole) spots();
    if (!dark || dark.width !== W || dark.height !== H) {
      dark = canvas(W, H);
      dg = dark.getContext('2d');
    }
    dg.globalCompositeOperation = 'source-over';
    dg.globalAlpha = 1;
    dg.clearRect(0, 0, W, H);
    dg.fillStyle = 'rgba(24,24,66,' + k + ')';
    dg.fillRect(0, 0, W, H);
    dg.globalCompositeOperation = 'destination-out';
    for (const l of lights) {
      const r = (l.r * 1.22) / DOWN;
      dg.globalAlpha = clamp(num(l.k, 1));
      dg.drawImage(hole, l.x / DOWN - r, l.y / DOWN - r * num(l.flat, 0.86), r * 2, r * 2 * num(l.flat, 0.86));
    }
    // a warm tint where it is light: put under the dark, so it never lightens it
    const warm = num(o.warm, 0.2);
    if (warm > 0) {
      dg.globalCompositeOperation = 'destination-over';
      for (const l of lights) {
        const r = (l.r * 1.1) / DOWN;
        dg.globalAlpha = warm * clamp(num(l.k, 1));
        dg.drawImage(glow, l.x / DOWN - r, l.y / DOWN - r * num(l.flat, 0.86), r * 2, r * 2 * num(l.flat, 0.86));
      }
    }
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'low';
    ctx.drawImage(dark, 0, 0, W * DOWN, H * DOWN);
    ctx.restore();
  };

  // the same pair of eyes for every kind: in the dark nobody can tell who comes; a boss has bigger and redder ones
  Art.eyes = function (ctx, kind, o = {}) {
    const t = num(o.t, 0),
      sd = num(o.seed, 1),
      big = o.boss || Art.BOSS_IDS.includes(kind),
      s = big ? 1.9 : 1,
      blink = (t / BEAT + rnd(sd, 8)) % 1 > 0.94,
      bob = Math.sin(num(o.walk, 0) * TAU) * 1.6,
      out = o.act === 'stumble' || o.act === 'stun';
    figure(ctx, true, () => {
      ctx.translate(bob, -(big ? 108 : 66) - num(o.y, 0) * 82 - Math.abs(bob));
      ctx.scale(s, s);
      ctx.fillStyle = big ? 'rgba(255,150,90,0.12)' : 'rgba(226,255,140,0.11)';
      for (const q of [1, 0.84, 0.68]) {
        ctx.beginPath();
        ctx.ellipse(8, 0, 28 * q, 19 * q, 0, 0, TAU);
        ctx.fill();
      }
      for (const [x, r] of [
        [0, 8],
        [16, 6.6],
      ]) {
        if (blink) {
          ctx.strokeStyle = '#dff29a';
          ctx.lineWidth = 2.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x - r * 0.8, 1);
          ctx.lineTo(x + r * 0.8, 1);
          ctx.stroke();
          continue;
        }
        oval(ctx, x, 0, r, r, big ? '#ffd08a' : '#f0ffb0', 0);
        oval(
          ctx,
          x + 2 + (out ? Math.cos(t * 9 + x) * 2.4 : Math.sin(t * 3 + sd)),
          out ? Math.sin(t * 9 + x) * 2.4 : 1.5,
          2.6,
          undefined,
          '#23204a',
          0,
        );
        // the sleepy lid
        if (!out) {
          ctx.fillStyle = '#23204a';
          ctx.beginPath();
          ctx.ellipse(x, 0, r + 0.6, r + 0.6, 0, Math.PI, TAU);
          ctx.fill();
        }
      }
    });
  };
  Art.BOSS_IDS = ['strongman', 'bus', 'rockstar', 'digger', 'circus', 'mayor'];

  // ---- dawn ----
  let sky = null,
    skyKey = '';
  Art.dawn = function (ctx, w, h, o = {}) {
    const k = clamp(num(o.k, 0.5)),
      t = num(o.t, 0),
      a = Math.sin(clamp(k * 1.1) * Math.PI);
    if (a <= 0.01) return;
    const key = w + 'x' + h;
    if (key !== skyKey) {
      // at a quarter of the size: only soft colours, the sun rises over the street
      skyKey = key;
      sky = canvas(w / 4, h / 4);
      const g = sky.getContext('2d'),
        W = sky.width,
        H = sky.height,
        r = g.createRadialGradient(W * 0.97, H * 0.12, 0, W * 0.97, H * 0.12, W * 1.05);
      r.addColorStop(0, 'rgba(255,240,170,0.95)');
      r.addColorStop(0.14, 'rgba(255,200,120,0.7)');
      r.addColorStop(0.42, 'rgba(255,140,130,0.42)');
      r.addColorStop(0.75, 'rgba(240,120,170,0.22)');
      r.addColorStop(1, 'rgba(150,110,210,0.2)');
      g.fillStyle = r;
      g.fillRect(0, 0, W, H);
    }
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.drawImage(sky, 0, 0, w, h);
    // slow rays from the sun
    ctx.globalAlpha *= 0.16;
    ctx.fillStyle = '#fff3b8';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const b = Math.PI * 0.55 + i * 0.17 + Math.sin(t * 0.3 + i) * 0.02,
        R = w * 1.1;
      ctx.moveTo(w * 0.97, h * 0.12);
      ctx.lineTo(w * 0.97 + Math.cos(b) * R, h * 0.12 + Math.sin(b) * R);
      ctx.lineTo(w * 0.97 + Math.cos(b + 0.07) * R, h * 0.12 + Math.sin(b + 0.07) * R);
    }
    ctx.fill();
    ctx.restore();
  };
})();
