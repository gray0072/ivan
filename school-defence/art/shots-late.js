'use strict';

// School Defence — the shots and the zones of the last weeks: the eraser, the paint balloon, the dictionary, the net and
// the foam in the air; on the ground the net, the power surge, the zap, the sound wave, the school bell, foam, glue,
// paint, chalk dust, the cola geyser, confetti and the target of the cannon. Art.zap(ctx, points, { k, t }) joins points with one lightning.
// After art/shots.js (the origins are the same) and the posts, whose pieces they reuse.

(function () {
  const {
    TAU,
    INK,
    C,
    HEART,
    dk,
    lt,
    ink,
    cel,
    inside,
    line,
    oval,
    box,
    celBox,
    limb,
    star,
    puff,
    at,
    rnd,
    pick,
    clamp,
    lerp,
    ease,
    out,
    num,
    BEAT,
    figure,
  } = Art.kit;
  const S = Art.shotDraw,
    Z = Art.zoneDraw,
    { born, gone, blob, puddle, speed } = Art.zoneKit;
  const step = (t, n) => Math.floor((((t / BEAT) % 1) + 1) * n) % n;
  const PAINT = [C.red, C.yellow, '#5fd06a', C.violet];

  // ---- what flies ----
  S.eraser = (ctx, o) => {
    const t = num(o.t, 0);
    if (!o.still)
      for (let i = 0; i < 3; i++) puff(ctx, -20 - i * 11, 3 - i * 2 + Math.sin(t * 9 + i) * 2, 8 - i * 1.6, 0.8 - i * 0.22, '#ffffff');
    at(ctx, 0, 0, t * 6, 1.05, Art.eraser);
  };
  S.paint = (ctx, o) => {
    const c = pick(PAINT, o.seed, 3),
      w = Math.sin(num(o.t, 0) * 18) * 0.1;
    for (let i = 0; i < 3; i++) oval(ctx, -20 - i * 9, (i - 1) * 4, 4.5 - i, undefined, c, 1.7);
    ctx.save();
    ctx.scale(1 + w, 1 - w);
    Art.postKit.waterBalloon(ctx, 0, 0, 16, c);
    Art.splat(ctx, -3, 3, 5, PAINT[(PAINT.indexOf(c) + 1) % 4], 4);
    ctx.restore();
  };
  S.dictionary = (ctx, o) => {
    speed(ctx, -30, 'rgba(255,226,130,0.95)');
    at(ctx, 0, 0, Math.sin(num(o.t, 0) * 6) * 0.25, 1, (g) => {
      celBox(g, -27, -18, 54, 36, 4, '#3f7f68', 5, 3);
      box(g, -21, 9, 47, 7, 1, '#fff6dc', 2);
      line(g, 'M-18-17L-18 8', 3, C.gold);
      star(g, 3, -5, 9, C.gold, 2.2);
      for (const y of [-18, 9]) ink(g, `M18 ${y}L27 ${y}L27 ${y + (y < 0 ? 10 : 9)}Z`, C.gold, 1.9);
    });
  };
  const MESH = 'M-24-6C-12-20 12-20 24-6L15 16C6 11-6 11-15 16Z';
  S.net = (ctx, o) => {
    const w = Math.sin(num(o.t, 0) * 12) * 0.08;
    ctx.save();
    ctx.scale(1 + w, 1 - w);
    ink(ctx, MESH, 'rgba(255,243,214,0.75)', 0);
    inside(ctx, MESH, () => line(ctx, 'M-26-14L6 20M-14-20L20 16M0-20L26 4M26-14L-6 20M14-20L-20 16M0-20L-26 4', 2.2, '#b9956a'));
    ink(ctx, MESH, null, 2.6);
    for (const [x, y] of [
      [-24, -6],
      [24, -6],
      [-15, 16],
      [15, 16],
      [0, 12],
    ])
      oval(ctx, x, y, 4.2, undefined, '#8a85a8', 2);
    ctx.restore();
  };
  S.foam = (ctx, o) => {
    const n = step(num(o.t, 0), 12);
    Art.foamHeap(ctx, [
      [-13, 2, 7],
      [-3, -3, 10],
      [9, 1, 11 + (n % 3)],
      [2, 7, 8],
    ]);
  };
  S.cannonball = (ctx, o) => S.football(ctx, o);
  S.note = (ctx, o) =>
    Art.musicNote(
      ctx,
      0,
      2,
      pick([C.red, C.teal, C.violet, C.orange], o.seed, 5),
      1.4,
      num(o.seed, 1) % 2 > 0,
      Math.sin(num(o.t, 0) * 6) * 0.2,
    );

  // a drop of the vaccine in a small bottle with a heart: no needles
  S.vaccine = (ctx, o) => {
    speed(ctx, -12, 'rgba(255,190,220,0.95)');
    at(ctx, 0, 0, Math.sin(num(o.t, 0) * 9) * 0.35 + 0.3, 1, (g) => {
      const D = 'M-6-10L6-10C6-5 12-4 12 4C12 13 7 16 0 16C-7 16-12 13-12 4C-12-4-6-5-6-10Z';
      ink(g, D, '#fff4fa', 0);
      inside(g, D, () => {
        g.fillStyle = '#ff8fc0';
        g.fillRect(-14, -1, 28, 20);
      });
      ink(g, D, null, 2.6);
      celBox(g, -7, -16, 14, 7, 2.5, C.teal, 2, 2.4);
      at(g, 0, 6, 0, 0.62, (h) => ink(h, HEART, '#ffffff', 0));
    });
  };

  // ---- the lightning over the zombies: points [[x, y], …] in the units of ctx; k 0–1 ----
  Art.zap = function (ctx, points, o = {}) {
    const k = clamp(num(o.k, 0)),
      n = Math.floor(k * 9) + num(o.seed, 0);
    if (k >= 1) return;
    figure(ctx, false, () => {
      ctx.globalAlpha *= 1 - clamp((k - 0.6) / 0.4);
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1],
          b = points[i];
        if (k < 0.7) Art.bolt(ctx, a[0], a[1], lerp(a[0], b[0], 0.5) + 14, Math.min(a[1], b[1]) - 26, n + i * 3, 2.5, '#d9c9ff');
        Art.bolt(ctx, a[0], a[1], b[0], b[1], n + i, 5.5 * (1 - k * 0.5));
      }
      for (let i = 1; i < points.length; i++) star(ctx, points[i][0], points[i][1], 20 * (1 - k * 0.6), '#fff6b0', 2.4, n, 0.45, 8);
    });
  };
  Z.zap = (ctx, o) => {
    const k = num(o.k, 0.3),
      r = num(o.r, 0.6),
      n = Math.floor(k * 10);
    ctx.globalAlpha *= 1 - clamp((k - 0.5) / 0.5);
    ctx.fillStyle = 'rgba(255,236,130,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 90 * r, 52 * r, 0, 0, TAU);
    ctx.fill();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + n;
      Art.bolt(ctx, 0, -34, Math.cos(a) * 70 * r, -34 + Math.sin(a) * 52 * r, n + i, 3);
    }
    star(ctx, 0, -34, 34 * r * (1.2 - k * 0.6), '#fff6b0', 3, n, 0.5, 9);
  };

  // ---- the net on the ground, thrown over something ----
  Z.net = (ctx, o) => {
    const k = num(o.k, 0.5),
      r = num(o.r, 0.6),
      q = out(clamp(k / 0.12)),
      w = 70 * r * q + 6;
    ctx.globalAlpha *= gone(k);
    ctx.translate(0, -(1 - q) * 60);
    const p = new Path2D();
    p.moveTo(-w, 0);
    p.bezierCurveTo(-w * 0.95, -w * 0.9, -w * 0.4, -w * 1.35, 0, -w * 1.35);
    p.bezierCurveTo(w * 0.4, -w * 1.35, w * 0.95, -w * 0.9, w, 0);
    for (let i = 0; i < 6; i++) p.quadraticCurveTo(w - (i + 0.5) * (w / 3), i % 2 ? 4 : 12, w - (i + 1) * (w / 3), 0);
    p.closePath();
    ink(ctx, p, 'rgba(255,243,214,0.28)', 0);
    ctx.save();
    ctx.clip(p);
    ctx.strokeStyle = '#a9825a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = -8; i < 9; i++) {
      ctx.moveTo(i * 15 - 60, 20);
      ctx.lineTo(i * 15 + 60, -110);
      ctx.moveTo(i * 15 + 60, 20);
      ctx.lineTo(i * 15 - 60, -110);
    }
    ctx.stroke();
    ctx.restore();
    ink(ctx, p, null, 3);
    for (let i = 0; i <= 6; i++) oval(ctx, -w + (i * w) / 3, 1, 5, undefined, '#8a85a8', 2.2);
  };

  // ---- the physics teacher's surge: the ground hums ----
  Z.surge = (ctx, o) => {
    const t = num(o.t, 0),
      k = num(o.k, 0.5),
      r = num(o.r, 1.5) * born(k),
      n = step(t, 12);
    ctx.globalAlpha *= gone(k);
    oval(ctx, 0, 0, 100 * r, 62 * r, 'rgba(255,224,90,0.3)', 0);
    for (let i = 0; i < 2; i++) {
      const q = (((t / BEAT) * 2 + i / 2) % 1) ** 0.8;
      ctx.save();
      ctx.globalAlpha *= 1 - q;
      oval(ctx, 0, 0, 100 * r * q, 62 * r * q, null, 5, 0, '#ffd24a');
      ctx.restore();
    }
    ctx.setLineDash([26, 14]);
    ctx.lineDashOffset = -(((t / BEAT) * 6) % 1) * 40;
    oval(ctx, 0, 0, 97 * r, 60 * r, null, 8);
    oval(ctx, 0, 0, 97 * r, 60 * r, null, 4, 0, '#ffe45e');
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.4,
        up = (((t / BEAT) * 3 + i * 0.37) % 1) * 26;
      ctx.save();
      ctx.globalAlpha *= 1 - up / 32;
      at(ctx, Math.cos(a) * 92 * r, Math.sin(a) * 56 * r - 8 - up, 0, 0.95, (g) =>
        ink(g, 'M5-15L-9 2L-1 2L-5 15L9-3L1-3Z', '#ffe45e', 2.4),
      );
      ctx.restore();
    }
    for (let i = 0; i < 2; i++) {
      const a = ((n + i * 6) / 12) * TAU;
      Art.bolt(ctx, Math.cos(a) * 97 * r, Math.sin(a) * 60 * r, Math.cos(a + 0.5) * 97 * r, Math.sin(a + 0.5) * 60 * r, n, 2.6);
    }
  };

  // ---- the band: a wave of sound that runs to the right, from -r to r ----
  Z.wave = (ctx, o) => {
    const k = clamp(num(o.k, 0.3)),
      r = num(o.r, 1.5),
      cs = [C.red, C.teal, C.violet, C.orange];
    ctx.globalAlpha *= 1 - clamp((k - 0.7) / 0.3);
    ctx.translate(-100 * r, -26);
    for (let i = 0; i < 4; i++) {
      const q = clamp(k * 1.25 - i * 0.1);
      if (q <= 0) continue;
      const x = 200 * r * out(q),
        h = 26 + 62 * r * 0.62 * q;
      const arc = (w, c) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.ellipse(x - h * 0.5, 0, h * 0.5, h, 0, -1.15, 1.15);
        ctx.stroke();
      };
      arc(9 - i, 'rgba(53,38,63,0.8)');
      arc(5.4 - i * 0.8, '#fffaf0');
    }
    for (let i = 0; i < 5; i++) {
      const q = clamp(k * 1.2 - i * 0.07);
      if (q > 0)
        Art.musicNote(
          ctx,
          190 * r * out(q) - 20 - i * 9,
          (i - 2) * 24 * r * q + Math.sin(q * 9 + i) * 6,
          cs[i % 4],
          1.25,
          i % 2,
          Math.sin(q * 8 + i) * 0.3,
        );
    }
  };

  // ---- the head teacher's bell: heard everywhere ----
  Z.bell = (ctx, o) => {
    const k = clamp(num(o.k, 0.3)),
      r = num(o.r, 2),
      a = Math.sin(k * 26) * 0.45 * (1 - k);
    ctx.globalAlpha *= 1 - clamp((k - 0.75) / 0.25);
    for (let i = 0; i < 4; i++) {
      const q = clamp(k * 1.4 - i * 0.14);
      if (q <= 0) continue;
      ctx.save();
      ctx.globalAlpha *= 1 - q;
      oval(ctx, 0, -30, 100 * r * q, 66 * r * q, null, 10 - i * 1.5, 0, i % 2 ? '#fffaf0' : '#ffd24a');
      ctx.restore();
    }
    const s = 0.55 + 0.45 * out(clamp(k / 0.1));
    at(ctx, 0, -62, a, s * 1.35, (g) => {
      oval(g, 0 - a * 18, 27, 7, 7, dk(C.gold, 0.4), 2.8);
      cel(g, 'M-27 22C-20 13-21 3-19-9C-17-24-9-30 0-30C9-30 17-24 19-9C21 3 20 13 27 22C10 27-10 27-27 22Z', C.gold, 7, 3);
      line(g, 'M-20 9C-8 13 8 13 20 9', 3, dk(C.gold, 0.25));
      line(g, 'M9-20C13-14 13-8 13-2', 4, '#fff2b8');
      limb(g, [-6, -32, 0, -42, 6, -32], 5, C.red, 2.4);
    });
    for (const x of [-1, 1])
      for (let i = 0; i < 2; i++)
        at(ctx, x * (58 + i * 15), -66, 0, 1, (g) => line(g, x > 0 ? 'M0-14C6-6 6 6 0 14' : 'M0-14C-6-6-6 6 0 14', 5, '#fffaf0'));
  };

  // ---- foam three cells long, in one lane ----
  Z.foam = (ctx, o) => {
    const t = num(o.t, 0),
      k = num(o.k, 0.5),
      r = num(o.r, 1.5),
      q = born(k),
      l = [],
      c = o.cola ? '#f0d9c0' : '#fff8ff';
    ctx.globalAlpha *= gone(k);
    blob(ctx, 104 * r * q, 26, 4, 18, 0.12);
    ctx.fillStyle = o.cola ? 'rgba(150,90,60,0.4)' : 'rgba(170,205,240,0.5)';
    ctx.fill();
    const n = Math.round(9 * r);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        y = (rnd(i, 21) - 0.5) * 30;
      l.push([(u * 2 - 1) * 96 * r * q, y - 5, (11 + rnd(i, 22) * 8) * q + Math.sin(t * 3 + i * 2) * 1.4]);
    }
    l.sort((a, b) => a[1] - b[1]);
    Art.foamHeap(ctx, l, c);
    for (let i = 0; i < 6; i++) {
      const z = ((t / BEAT) * 1 + i * 0.29) % 1;
      ctx.save();
      ctx.globalAlpha *= Math.sin(z * Math.PI);
      oval(ctx, (rnd(i, 23) * 2 - 1) * 90 * r, -10 - z * 34, 4 + (i % 3) * 1.6, undefined, 'rgba(235,245,255,0.6)', 1.8, 0, '#8fa9cc');
      ctx.restore();
    }
  };

  // ---- glue: holds one zombie ----
  Z.glue = (ctx, o) => {
    const p = puddle(ctx, { ...o, r: num(o.r, 0.6) }, '#f0ce4c', '#fdeea0', '#a8842a');
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * p.rx * 0.42,
        h = 20 + Math.sin(p.t * 6 + i * 2) * 5;
      limb(ctx, [x, 2, x + Math.sin(p.t * 3 + i) * 3, -h], 6, '#fdeea0', 2.6);
      oval(ctx, x + Math.sin(p.t * 3 + i) * 3, -h - 3, 5.5, 6, '#fdeea0', 2.4);
    }
  };

  // ---- where the one from the cannon will land: a target that closes, k 0–1 ----
  Z.aim = (ctx, o) => {
    const k = clamp(num(o.k, 0.3)),
      r = num(o.r, 0.5),
      t = num(o.t, 0),
      p = 0.5 + 0.5 * Math.sin(t * 12);
    ctx.globalAlpha *= born(k);
    oval(ctx, 0, 0, 100 * r, 62 * r, 'rgba(255,90,79,' + (0.22 + 0.16 * p) + ')', 0);
    for (const [q, w] of [
      [1, 5],
      [0.55, 4],
    ]) {
      oval(ctx, 0, 0, 100 * r * q, 62 * r * q, null, w + 3.5);
      oval(ctx, 0, 0, 100 * r * q, 62 * r * q, null, w, 0, q === 1 ? '#ff5a4f' : '#ffffff');
    }
    const z = 1 + (1 - k) * 1.5; // the ring that comes down to it
    oval(ctx, 0, 0, 100 * r * z, 62 * r * z, null, 3.5, 0, 'rgba(255,255,255,0.9)');
    for (const a of [0, 1, 2, 3]) {
      const c = Math.cos((a * Math.PI) / 2),
        s = Math.sin((a * Math.PI) / 2);
      limb(ctx, [c * 78 * r, s * 48 * r, c * 122 * r, s * 76 * r], 5, '#ff5a4f', 2.4);
    }
    oval(ctx, 0, 0, 7, 4.5, '#ff5a4f', 2);
  };

  // ---- a splash of paint ----
  Z.paint = (ctx, o) => {
    const k = num(o.k, 0.4),
      r = num(o.r, 1),
      q = out(clamp(k * 1.8));
    ctx.globalAlpha *= 1 - clamp((k - 0.6) / 0.4);
    ctx.save();
    ctx.scale(1, 0.62);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU,
        d = i ? 58 * r * q : 0;
      Art.splat(ctx, Math.cos(a) * d, Math.sin(a) * d, (i ? 26 : 44) * r * q + 1, PAINT[i % 4], i + 3);
    }
    ctx.restore();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU,
        d = 85 * r * q * (0.6 + rnd(i, 4) * 0.6),
        h = Math.sin(clamp(k * 1.3) * Math.PI) * (26 + rnd(i, 5) * 34) * r;
      oval(ctx, Math.cos(a) * d, Math.sin(a) * d * 0.55 - h, 5.5, 6.5, PAINT[i % 4], 2.2);
    }
  };

  // ---- chalk dust of the giant eraser: everybody coughs ----
  Z.dust = (ctx, o) => {
    const t = num(o.t, 0),
      k = num(o.k, 0.4),
      r = num(o.r, 0.6),
      q = born(k);
    ctx.globalAlpha *= gone(k);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + Math.sin(t * 3 + i) * 0.12,
        d = i % 3 ? 62 * r : 20 * r;
      puff(
        ctx,
        Math.cos(a) * d * q,
        -24 + Math.sin(a) * d * 0.62 * q - (i % 2) * 9,
        (17 + (i % 4) * 4) * r * 1.35 * q,
        0.62,
        i % 4 ? '#ffffff' : '#ffe3ec',
      );
    }
  };

  // ---- the cola geyser: columns of foam out of the ground, in one lane ----
  Z.cola = (ctx, o) => {
    const k = clamp(num(o.k, 0.3)),
      r = num(o.r, 1.5),
      q = Math.sin(clamp(k * 1.15) * Math.PI);
    Z.foam(ctx, { ...o, r: r * 0.95, cola: true });
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 66 * r,
        l = [];
      for (let j = 0; j < 6; j++)
        l.push([x + Math.sin(j * 2 + k * 30 + i) * 6, -8 - j * 15 * q, (14 - j * 0.6 + (j === 5 ? 6 : 0)) * q + 1]);
      Art.foamHeap(ctx, l, '#f0d9c0');
    }
  };

  // ---- confetti ----
  Z.confetti = (ctx, o) => {
    const k = clamp(num(o.k, 0.4)),
      r = num(o.r, 1),
      cs = [C.red, C.yellow, C.teal, C.violet, C.pink, C.blue];
    ctx.globalAlpha *= 1 - clamp((k - 0.75) / 0.25);
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = INK;
    for (let i = 0; i < 34; i++) {
      const a = -Math.PI / 2 + (rnd(i, 1) - 0.5) * 2.6,
        v = (80 + rnd(i, 2) * 130) * r,
        x = Math.cos(a) * v * out(k),
        y = Math.min(8, Math.sin(a) * v * out(k) + k * k * 170 * r);
      ctx.save();
      ctx.translate(x, y - 6);
      ctx.rotate(k * 9 + i);
      ctx.scale(1, Math.cos(k * 22 + i * 1.7) * 0.8 + 0.21);
      ctx.fillStyle = cs[i % 6];
      ctx.beginPath();
      if (i % 4) ctx.rect(-5, -3.4, 10, 6.8);
      else ctx.arc(0, 0, 4.4, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  };
  // little hearts and stars where somebody was cured
  Z.cure = (ctx, o) => {
    const k = clamp(num(o.k, 0.3)),
      r = num(o.r, 0.6);
    ctx.globalAlpha *= 1 - clamp((k - 0.7) / 0.3);
    oval(ctx, 0, 0, 110 * r * out(k), 66 * r * out(k), null, 5, 0, '#ff8fc0');
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU,
        d = 80 * r * out(k);
      at(ctx, Math.cos(a) * d, Math.sin(a) * d * 0.5 - 30 - k * 46, Math.sin(k * 9 + i) * 0.4, 0.8 + (i % 3) * 0.25, (g) =>
        i % 3 ? ink(g, HEART, i % 2 ? '#ff8fc0' : '#ffc0dc', 2.2) : star(g, 0, 0, 9, C.gold, 2.2),
      );
    }
  };
})();
