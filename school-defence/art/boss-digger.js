'use strict';

// School Defence — the Digger, the boss of day 20: a sleepy builder in a small excavator, drawn whole and facing right.
// The bucket hangs in front of the cab like a shield; `cast` digs up what stands in front (k 0–0.4), lifts it high
// (0.4–0.75, flags.load: the id of the post, drawn in the bucket) and throws it over the shoulder (0.75–1); `bang` hits.
// armour under 0.66 and 0.33: dents, plasters. After art/bosses.js.

(function () {
  const {
    TAU,
    INK,
    C,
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
    joint,
    star,
    shadow,
    puff,
    layer,
    at,
    clamp,
    lerp,
    ease,
    out,
    back,
    num,
    rnd,
    BEAT,
  } = Art.kit;
  const YEL = '#ffbf36',
    DARK = '#5d5470';

  // the bucket: the origin at its joint, the mouth to the right and up when turn is 0
  const SCOOP = 'M-14-12L20-22C32-20 34-8 32 6C28 28 0 34-16 20C-24 12-22-4-14-12Z';
  function scoop(ctx, a, load, seed, t) {
    if (load) {
      ctx.save();
      ctx.translate(4, -16);
      ctx.rotate(0.3 + Math.sin(t * 9) * 0.04);
      ctx.scale(0.72, 0.72);
      Art.post(ctx, load, { t, level: 1, seed, off: true, hp: 0.9 });
      ctx.restore();
    }
    cel(ctx, SCOOP, '#aeb9c9', 7, 3);
    inside(ctx, SCOOP, () => {
      line(ctx, 'M-20-2C-6 8 16 6 36-6', 3, '#8794a8');
      if (a < 0.66) ink(ctx, 'M-6 8C0 3 9 6 8 13C4 19-7 17-6 8Z', '#8794a8', 1.9);
      if (a < 0.33) ink(ctx, 'M12-12C18-16 25-11 23-5C18-2 11-5 12-12Z', '#8794a8', 1.9);
    });
    if (a < 0.33) at(ctx, -5, 18, 0.5, 1, (g) => box(g, -11, -3.6, 22, 7.2, 2.6, '#ffe0b8', 1.9));
    // teeth, like a mouth that is always hungry
    for (let i = 0; i < 4; i++) at(ctx, -10 + i * 9.5, -13.4 - i * 2.8, -0.28, 1, (g) => ink(g, 'M-4 1L0-10L4 1Z', '#fffbe6', 2.2));
    oval(ctx, -9, 0, 5, undefined, YEL, 2.4);
  }

  Art.zombieDraw.digger = (ctx, o) => {
    const t = num(o.t, 0),
      act = o.act || 'walk',
      k = clamp(num(o.k, 0)),
      w = num(o.walk, 0),
      a = num(o.armour, 1),
      hurt = num(o.hurt, 0),
      f = o.flags || {},
      go = act === 'walk' || act === 'charge',
      cured = act === 'cured',
      ko = act === 'ko',
      fade = o.solid ? 1 : ko ? 1 - clamp((k - 0.72) / 0.28) : cured ? 1 - clamp((k - 0.85) / 0.15) : 1,
      shake = act === 'stumble' || act === 'stun' ? Math.sin(t * 30) * 2.5 : go ? Math.sin(t * 24) * 0.8 : 0,
      z = ko ? out(clamp(k * 3)) : 0;
    // where the bucket is: [x, y, turn]
    let b = [88, -52 + Math.sin(w * TAU * 2) * 2, -0.12],
      eyes = 'sleepy',
      mouth = 'slack',
      load = null;
    const mixPose = (p, q, v) => p.map((x, i) => lerp(x, q[i], v));
    const REST = [88, -52, -0.12],
      DIG = [92, -24, 0.5],
      HIGH = [46, -162, -0.5],
      THROW = [-34, -158, -2.3];
    if (act === 'bang') {
      const c = t % 1,
        q = c < 0.55 ? ease(c / 0.55) : 1 - out(clamp((c - 0.55) / 0.16));
      b = mixPose([98, -48, 0.25], [66, -112, -0.6], q);
      eyes = c > 0.55 && c < 0.75 ? 'shut' : 'angry';
      mouth = 'grit';
    } else if (act === 'cast') {
      eyes = 'angry';
      if (k < 0.2) b = mixPose(REST, DIG, ease(k / 0.2));
      else if (k < 0.45) b = mixPose(DIG, HIGH, back(clamp((k - 0.2) / 0.25)));
      else if (k < 0.75) b = [HIGH[0] + Math.sin(t * 15) * 2, HIGH[1], HIGH[2]];
      else b = mixPose(HIGH, THROW, out(clamp((k - 0.75) / 0.12)));
      load = k > 0.17 && k < 0.78 ? f.load || 'desk' : null;
      mouth = k > 0.3 ? 'yawn' : 'grit';
    } else if (act === 'stumble' || act === 'stun') {
      b = [94, -30 + Math.sin(t * 24) * 3, 0.4];
      eyes = act === 'stun' ? 'dizzy' : 'wide';
      mouth = 'o';
    } else if (ko) {
      b = mixPose(REST, [100, -20, 0.6], z);
      eyes = z < 1 ? 'dizzy' : 'shut';
      mouth = 'yawn';
    } else if (cured) {
      b = [96, -128 + Math.sin(t * 6) * 5, -0.1];
      eyes = k < 0.25 ? 'wide' : 'happy';
      mouth = k < 0.25 ? 'o' : 'smile';
    }
    if (!o.noShadow) shadow(ctx, 92, 20, 4, 0, 0.22 * fade);
    layer(ctx, [-150, -250, 320, 270], fade, hurt, (g) => {
      // ---- the tracks ----
      const T = 'M-62-26L40-26C54-26 56 0 40 0L-62 0C-78 0-78-26-62-26Z';
      cel(g, T, DARK, 5, 3);
      inside(g, T, () => {
        for (let i = -1; i < 15; i++) {
          const x = -84 + (i + ((w * 2) % 1)) * 10;
          line(g, `M${x}-28L${x + 2}-20M${x + 4} 2L${x + 2}-6`, 2.6, '#8a819f');
        }
      });
      for (const x of [-56, -28, 0, 30]) {
        oval(g, x, -13, 8.5, 8.5, '#cfd6e2', 2.4);
        at(g, x, -13, w * TAU * 2, 1, (h) => line(h, 'M-4 0L4 0M0-4L0 4', 1.9));
      }
      ink(g, T, null, 3);
      g.save();
      g.translate(shake, z * 2 - (go ? Math.abs(Math.sin(w * TAU * 2)) * 2 : 0));
      // the exhaust
      limb(g, [-58, -72, -58, -100], 7, DARK, 2.6, 'butt');
      const smoke = ko || act === 'stun' ? 3 : 2;
      for (let i = 0; i < smoke; i++) {
        const q = ((((t / BEAT) * (go ? 2 : 1) + i / smoke) % 1) + 1) % 1;
        puff(g, -62 - q * 16, -106 - q * 26, 5 + q * 8, 0.85 * (1 - q), ko ? '#cfc6da' : '#e6dfee');
      }
      // ---- the house ----
      celBox(g, -14, -34, 28, 10, 3, DARK, 3, 2.6);
      const H =
        'M-84-40C-84-66-78-78-62-80L-24-82L-20-126C-19-132-15-134-10-134L30-134C36-134 38-131 39-126L46-60' +
        'L46-36C46-32 44-30 40-30L-76-30C-82-30-84-33-84-40Z';
      cel(g, H, YEL, 8, 3);
      inside(g, H, () => {
        // black and yellow at the back, like a wasp
        for (let i = 0; i < 4; i++) ink(g, `M${-90 + i * 14}-28L${-80 + i * 14}-44L${-73 + i * 14}-44L${-83 + i * 14}-28Z`, INK, 0);
        line(g, 'M-90-45L-24-45', 2.6);
      });
      line(g, 'M-72-66L-46-66M-72-58L-46-58', 3, dk(YEL, 0.35));
      ink(g, H, null, 3);
      // the cab with its driver
      const W = 'M-11-125L27-125C29-125 30-124 30-122L36-72C36-69 35-68 33-68L-13-68C-15-68-16-69-16-72Z';
      ink(g, W, cured ? '#c9edf8' : '#9fd3e6', 2.8);
      inside(g, W, () => {
        g.save();
        g.translate(9, -89 + Math.sin(t * 3) * 1.2 + z * 7);
        g.rotate(ko ? 0.22 * z : Math.sin(t * 3 + 1) * 0.05);
        g.scale(0.98, 0.98);
        const L = Art.zombieBase({ seed: 1, act }, { spots: !cured, browC: '#7a5236' });
        // the shoulders in an orange waistcoat
        cel(g, 'M-26 40C-28 20-14 13 0 13C16 13 27 20 27 40Z', C.orange, 4, 2.8);
        line(g, 'M-12 18L-12 40M12 18L12 40', 4, '#fff0a8');
        L.hair = (c) => ink(c, 'M-20-6C-22 0-17 2-13-1L-13-12Z', '#7a5236', 2.2);
        L.face = (c) => ink(c, 'M9 5C4 2-2 4-6 9C0 11 5 10 9 8C13 10 19 10 23 7C20 3 13 2 9 5Z', '#7a5236', 1.9);
        L.hat = (c) => {
          c.translate(1, -11);
          c.rotate(-0.05);
          cel(c, 'M-22 0C-24-23 20-26 24-1Z', C.white, 5, 2.8);
          ink(c, 'M-2-19C1-21 7-21 10-19L12-2L-1-1Z', '#ffffff', 2.2);
          cel(c, 'M-24 0C-10-5 14-6 32 0C28 5-20 6-24 0Z', C.white, 2.5, 2.6);
        };
        L.head(g, { t, seed: 1, eyes, mouth });
        g.restore();
        ink(g, 'M20-130L34-130L26-64L12-64Z', 'rgba(255,255,255,0.28)', 0);
      });
      ink(g, W, null, 2.8);
      // his arms on the levers, a sandwich on the dashboard
      line(g, 'M-24-84L-20-30M-18-52L-10-52', 2.2, dk(YEL, 0.35));
      celBox(g, -20, -142, 58, 10, 4, dk(YEL, 0.12), 3, 2.8);
      // the lamp that turns
      const on = Math.floor(((((t / BEAT) * 6) % 6) + 6) % 6) % 2;
      cel(g, 'M0-142C0-156 16-156 16-142Z', on ? '#ff9a4a' : '#d9702f', 2.5, 2.6);
      oval(g, 41, -52, 6, 7, cured || !ko ? '#fff6c4' : '#b9aec4', 2.6);
      // ---- the arm ----
      const S = [30, -58],
        tx = b[0] - 8,
        ty = b[1],
        j = joint(S[0], S[1], tx, ty, 78, 66, -1);
      limb(g, [S[0], S[1], j.x, j.y], 17, YEL, 3);
      limb(g, [lerp(S[0], j.x, 0.2), lerp(S[1], j.y, 0.2) + 7, lerp(S[0], j.x, 0.72), lerp(S[1], j.y, 0.72) + 5], 5.5, '#cfd6e2', 2.2);
      limb(g, [j.x, j.y, j.hx, j.hy], 13, dk(YEL, 0.1), 3);
      oval(g, j.x, j.y, 7, undefined, DARK, 2.6);
      oval(g, S[0], S[1], 8, undefined, DARK, 2.6);
      at(g, j.hx + 8, j.hy, b[2], 1, (h) => {
        if (cured)
          for (const [x, y, c] of [
            [-2, -18, '#ff8fae'],
            [10, -24, '#ffffff'],
            [21, -26, C.yellow],
          ]) {
            limb(h, [x, 0, x, y], 3.4, '#5a9f45', 1.7);
            for (let i = 0; i < 5; i++) oval(h, x + Math.cos((i / 5) * TAU) * 5, y + Math.sin((i / 5) * TAU) * 5, 4.4, undefined, c, 1.7);
            oval(h, x, y, 3.4, undefined, '#ffe08a', 1.2);
          }
        scoop(h, a, load, num(o.seed, 1), t);
      });
      // what falls out of it, and the "now!" over the bucket
      if (act === 'cast' && k > 0.2 && k < 0.5)
        for (let i = 0; i < 6; i++)
          oval(g, j.hx + (rnd(i, 3) - 0.3) * 50, j.hy + 20 + ((k * 6 + rnd(i, 4)) % 1) * 90, 3.4, undefined, '#a5714e', 1.6);
      if (act === 'cast' && k > 0.42 && k < 0.76)
        for (let i = 0; i < 3; i++) {
          const q = -0.2 - i * 0.55;
          g.strokeStyle = '#ffffff';
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(j.hx + 8 + Math.cos(q) * 46, j.hy + Math.sin(q) * 46);
          g.lineTo(j.hx + 8 + Math.cos(q) * 62, j.hy + Math.sin(q) * 62);
          g.stroke();
        }
      g.restore();
      if (ko || act === 'stun') Art.zface.dizzy(g, 10, -168, t, 34, ko ? 2 : 0);
      if (cured)
        for (let i = 0; i < 5; i++) {
          const q = ((((t / BEAT) * 1 + i / 5) % 1) + 1) % 1;
          star(g, -60 + i * 34, -60 - q * 90, 6 * Math.sin(q * Math.PI) + 0.5, '#ff9ac0', 0, 0, 0.35, 4);
        }
    });
  };
  // for the icon and for who needs only the driver's head
  ZOMBIE_LOOKS.digger = (o) => Art.zombieBase(o, { hat: (c) => cel(c, 'M-22-11C-24-34 20-37 24-12Z', C.white, 5, 2.8) });
})();
