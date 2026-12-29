'use strict';

// School Defence — what flies and what lies on the ground: Art.shot(ctx, kind, { t, k, seed }) with the origin in the
// middle of the thing, flying to the right; Art.zone(ctx, kind, { t, k, r }) with the origin in the middle of the zone on
// the ground, r in cells. A new one: Art.shotDraw.<id>, Art.zoneDraw.<id>.

Art.shotDraw = {};
Art.zoneDraw = {};
(function () {
  const { TAU, INK, C, dk, lt, ink, cel, line, oval, box, celBox, limb, star, puff, figure, rnd, pick, clamp, num, out } = Art.kit;
  const S = Art.shotDraw,
    Z = Art.zoneDraw;
  const CHALK = ['#ffffff', '#ff8fae', '#ffd24a', '#7fd0f2'];
  // three streaks behind something fast
  const speed = (ctx, x, c, n = 3) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const y = (i - (n - 1) / 2) * 6;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 16 - (i % 2) * 9, y);
    }
    ctx.stroke();
  };

  S.chalk = (ctx, o) => {
    speed(ctx, -14, 'rgba(255,255,255,0.85)', 2);
    ctx.save();
    ctx.rotate(num(o.t, 0) * 16);
    celBox(ctx, -12, -4.5, 24, 9, 4, pick(CHALK, o.seed, 2), 2.5, 2.6);
    ctx.restore();
  };
  S.stone = (ctx, o) => {
    speed(ctx, -9, 'rgba(255,255,255,0.8)');
    ctx.save();
    ctx.rotate(num(o.t, 0) * 14);
    cel(ctx, 'M-10 2C-12-7-5-12 2-10C10-10 13-3 10 4C8 10-8 10-10 2Z', '#b7b3c4', 3);
    ctx.restore();
  };
  S.marble = (ctx) => {
    speed(ctx, -9, 'rgba(180,255,230,0.9)');
    oval(ctx, 0, 0, 9, undefined, '#7fe0c4', 2.8);
    line(ctx, 'M-5 3C-2-4 3-3 5-5', 3, '#3fa88f');
    oval(ctx, 3, -3.5, 2.4, undefined, '#fff', 0);
  };
  S.chestnut = (ctx, o) => {
    if (!o.still) speed(ctx, -15, 'rgba(255,220,140,0.9)');
    ctx.save();
    ctx.rotate(num(o.t, 0) * 9);
    cel(ctx, 'M-15 2C-17-10-7-16 0-17C8-16 17-9 15 3C12 14-12 14-15 2Z', '#a8552f', 5);
    ink(ctx, 'M-13 6C-6 1 6 1 13 6C9 14-9 14-13 6Z', '#f0d2a0', 2);
    oval(ctx, 5, -8, 3.5, 2.4, '#e0966a', 0, -0.5);
    ctx.restore();
  };
  S.balloon = (ctx, o) => {
    const w = Math.sin(num(o.t, 0) * 18) * 0.1;
    ctx.save();
    ctx.scale(1 + w, 1 - w);
    cel(ctx, 'M0 17C-15 14-19-2-14-10C-9-18 9-18 14-10C19-2 15 14 0 17Z', pick(['#4fb4f0', '#ff86a8', '#7d8cf0'], o.seed, 3), 5);
    ink(ctx, 'M-4 21L0 15L4 21Z', '#4fb4f0', 2.2);
    ink(ctx, 'M5-11C9-9 11-5 10-1C7-3 5-7 5-11Z', '#ffffff', 0);
    ctx.restore();
  };
  S.tennis = (ctx) => {
    speed(ctx, -8, 'rgba(226,245,130,0.9)', 2);
    oval(ctx, 0, 0, 8.5, undefined, '#cfe84a', 2.6);
    line(ctx, 'M-6-5C-2-2-2 2-6 5M6-5C2-2 2 2 6 5', 1.8, '#ffffff');
  };
  S.football = (ctx, o) => {
    speed(ctx, -15, 'rgba(255,255,255,0.8)');
    ctx.save();
    ctx.rotate(num(o.t, 0) * 9);
    oval(ctx, 0, 0, 15, undefined, '#ffffff', 3);
    star(ctx, 0, 0, 7, INK, 0, 0, 0.8);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU - Math.PI / 2;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
      ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx.stroke();
    }
    ctx.restore();
  };
  S.book = (ctx, o) => {
    ctx.save();
    ctx.rotate(Math.sin(num(o.t, 0) * 7 + num(o.seed, 0)) * 0.35);
    const c = pick([C.red, C.teal, C.violet, C.blue], o.seed, 4);
    celBox(ctx, -19, -13, 38, 26, 3, c, 4);
    box(ctx, -15, 7, 33, 5, 1, '#fff6dc', 2);
    line(ctx, 'M-13-12L-13 6', 2.4, dk(c, 0.35));
    box(ctx, -6, -7, 18, 8, 2, C.gold, 1.8);
    ctx.restore();
  };
  S.bag = (ctx, o) => {
    ctx.save();
    ctx.rotate(Math.sin(num(o.t, 0) * 9) * 0.12);
    cel(ctx, 'M-12-10L12-10C18 6 12 16 0 16C-12 16-18 6-12-10Z', '#9fdcf5', 5);
    line(ctx, 'M-14 0C-6 4 6-4 14 0', 2.4, '#ffffff');
    ink(ctx, 'M-13-10L-8-16L-3-12L2-17L7-12L13-15L12-9Z', '#cfeffb', 2.4);
    ctx.restore();
  };
  S.dumbbell = (ctx, o) => {
    ctx.save();
    ctx.rotate(num(o.t, 0) * 7);
    limb(ctx, [-16, 0, 16, 0], 8, C.steel, 2.8);
    for (const x of [-22, 14]) {
      celBox(ctx, x - 5, -14, 9, 28, 3, '#6f6a8a', 3);
      celBox(ctx, x + 3, -18, 10, 36, 4, '#7f7a9c', 4);
    }
    ctx.restore();
  };
  S.unknown = (ctx) => {
    oval(ctx, 0, 0, 10, undefined, C.gold, 3);
  };
  Art.shot = function (ctx, kind, o = {}) {
    figure(ctx, false, () => (S[kind] || S.unknown)(ctx, o));
  };

  // ---- zones: flat on the ground (an ellipse 100 r wide, 82 · 0.75 r high) ----
  const born = (k) => out(clamp(k / 0.08)),
    gone = (k) => 1 - clamp((k - 0.88) / 0.12);
  function blob(ctx, rx, ry, seed, n = 14, wave = 0.09) {
    ctx.beginPath();
    const at = (i) => {
      const a = (i / n) * TAU,
        q = 1 + (rnd(seed, i % n) - 0.5) * wave * 2;
      return [Math.cos(a) * rx * q, Math.sin(a) * ry * q];
    };
    let a = at(0),
      b = at(1);
    ctx.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    for (let i = 1; i <= n; i++) {
      a = at(i % n);
      b = at((i + 1) % n);
      ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    ctx.closePath();
  }
  function puddle(ctx, o, c, light, line2) {
    const t = num(o.t, 0),
      k = num(o.k, 0.5),
      r = num(o.r, 1),
      q = born(k),
      rx = 100 * r * q,
      ry = 62 * r * q;
    ctx.globalAlpha *= gone(k);
    blob(ctx, rx, ry, 3, 16);
    ctx.fillStyle = c;
    ctx.fill();
    ctx.strokeStyle = line2;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.save();
    ctx.translate(6, -5);
    blob(ctx, rx * 0.86, ry * 0.82, 5, 14);
    ctx.fillStyle = light;
    ctx.fill();
    ctx.restore();
    return { t, k, r, rx, ry };
  }
  Z.sticky = (ctx, o) => {
    const p = puddle(ctx, o, '#6cc94a', '#93e868', '#3f8a3a');
    for (let i = 0; i < 9; i++) {
      const a = (p.t * 0.5 + i * 0.37) % 1,
        q = Math.sin(a * Math.PI);
      oval(ctx, (rnd(i, 7) - 0.5) * p.rx * 1.4, (rnd(i, 8) - 0.5) * p.ry * 1.2, 7 * q + 1, 5.5 * q + 1, '#c4f79a', 2.2, 0, '#3f8a3a');
    }
    line(ctx, 'M0 0', 0);
  };
  Z.splash = (ctx, o) => {
    const k = num(o.k, 0.4),
      r = num(o.r, 1),
      q = out(clamp(k * 1.6));
    ctx.globalAlpha *= 1 - clamp((k - 0.4) / 0.6);
    blob(ctx, 95 * r * q, 50 * r * q, 9, 18, 0.2);
    ctx.fillStyle = 'rgba(110,200,245,0.75)';
    ctx.fill();
    ctx.strokeStyle = '#3d86c2';
    ctx.lineWidth = 3;
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + 0.2,
        d = 80 * r * q * (0.6 + rnd(i, 4) * 0.6),
        h = Math.sin(clamp(k * 1.3) * Math.PI) * (26 + rnd(i, 5) * 34) * r;
      ctx.save();
      ctx.translate(Math.cos(a) * d, Math.sin(a) * d * 0.55 - h);
      ctx.rotate(Math.cos(a) * 0.6);
      cel(ctx, 'M0-10C5-3 7 1 6 5C4 10-4 10-6 5C-7 1-5-3 0-10Z', '#8fdcff', 2.5, 2.2);
      ctx.restore();
    }
  };
  Z.burst = (ctx, o) => {
    const k = num(o.k, 0.3),
      r = num(o.r, 1.5),
      q = out(clamp(k * 2));
    ctx.globalAlpha *= 1 - clamp((k - 0.45) / 0.55);
    ctx.save();
    ctx.translate(0, -26);
    star(ctx, 0, 0, 105 * r * q * 0.72, '#ffb03a', 4, 0.2 + k * 0.3, 0.62, 11);
    star(ctx, 0, 0, 78 * r * q * 0.72, '#ffe27a', 0, -0.1, 0.62, 11);
    star(ctx, 0, 0, 46 * r * q * 0.72, '#ffffff', 0, 0.3, 0.6, 9);
    ctx.restore();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.3;
      puff(ctx, Math.cos(a) * 95 * r * q, Math.sin(a) * 50 * r * q, 13 * (1 - k * 0.5), 0.9);
    }
    for (let i = 0; i < 6; i++) {
      const a = i * 1.1,
        d = 70 * r * out(k);
      ctx.save();
      ctx.translate(Math.cos(a) * d, -30 + Math.sin(a) * d * 0.7 + k * k * 40);
      ctx.rotate(k * 9 + i);
      ink(ctx, 'M-7-3C-3-8 6-6 8 0C4 5-6 5-7-3Z', C.orange, 2.4);
      ctx.restore();
    }
  };
  Z.soup = (ctx, o) => {
    const t = num(o.t, 0),
      k = num(o.k, 0.5);
    ctx.globalAlpha *= gone(k);
    ctx.save();
    const d = 1 - born(k);
    ctx.translate(0, -d * 60);
    Art.kit.shadow(ctx, 38, 11, -5, 2 + d * 60);
    limb(ctx, [-38, -34, -46, -34], 7, '#6f6a8a', 2.6);
    limb(ctx, [38, -34, 46, -34], 7, '#6f6a8a', 2.6);
    cel(ctx, 'M-37-46L37-46L34-8C32 4-32 4-34-8Z', '#e4574c', 8);
    line(ctx, 'M-35-26L35-26', 3, '#ffd7c9');
    oval(ctx, 0, -46, 38, 10, '#b8453d', 3);
    oval(ctx, 0, -45, 32, 7, '#ffab4f', 0);
    for (let i = 0; i < 4; i++)
      oval(ctx, -20 + i * 13, -45 + Math.sin(t * 3 + i * 2) * 2, 5, 3, ['#ff7a3d', '#8fd05f', '#ffe08a', '#ff7a3d'][i], 1.6);
    ctx.globalAlpha *= 0.7;
    for (let i = 0; i < 3; i++) {
      const w = Math.sin(t * 2 + i) * 6,
        y = (t * 12 + i * 9) % 14;
      limb(ctx, [-18 + i * 18, -56 - y, -24 + i * 18 + w, -70 - y, -14 + i * 18, -84 - y], 6, '#fff4dc', 0);
    }
    ctx.restore();
  };
  Art.zoneKit = { born, gone, blob, puddle, speed }; // for art/shots-late.js
  // not drawn yet: a plain ring
  Z.unknown = (ctx, o) => {
    const r = num(o.r, 1),
      k = num(o.k, 0.5);
    ctx.globalAlpha *= gone(k);
    oval(ctx, 0, 0, 100 * r, 62 * r, 'rgba(255,236,150,0.35)', 4, 0, '#ffd24a');
  };
  Art.zone = function (ctx, kind, o = {}) {
    figure(ctx, false, () => (Z[kind] || Z.unknown)(ctx, o));
  };
})();
