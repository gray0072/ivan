'use strict';

// School Defence — the posts of the last weeks: the Static Generator, the School Band, the Foam Volcano, each at
// levels 1–3 and with its two masteries, and the lantern of day 21. The Drone Pad is in art/posts-drone.js. After
// art/posts.js, whose tools (Art.postKit) they use.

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
    star,
    puff,
    at,
    figure,
    rnd,
    clamp,
    lerp,
    ease,
    out,
    num,
    BEAT,
  } = Art.kit;
  const D = Art.postDraw,
    M = Art.postMastery;
  const { METAL, shadow, worker, idle, flag, wheel, worn, waterBalloon, isAlone } = Art.postKit;
  const COPPER = '#e08a4a',
    GLASS = '#cdeef6';

  // a pupil busy with a thing on the right: the hands from the hip, sad and idle while the post is off
  const busy = (o, x, p, more) => {
    const { t, seed } = o;
    at(o.ctx, x, 0, 0, 1, (g) => worker(g, seed, o.off ? { t, ...idle(t, seed), mood: 'sad' } : { t, mood: 'focus', ...p }, more));
  };
  const step = (t, n) => Math.floor((((t / BEAT) % 1) + 1) * n) % n; // which of n pictures of a loop it is
  Object.assign(Art.postKit, { busy, step });

  // ---- the Static Generator ----
  // a lightning between two points; n: which of its shapes
  function bolt(ctx, x1, y1, x2, y2, n, w = 4, c = '#fff6b0') {
    const l = Math.hypot(x2 - x1, y2 - y1),
      nx = -(y2 - y1) / l,
      ny = (x2 - x1) / l,
      k = Math.max(3, Math.round(l / 13));
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (let i = 1; i < k; i++) {
      const q = i / k,
        d = (i % 2 ? 1 : -1) * (3 + rnd(n, i) * 5);
      ctx.lineTo(lerp(x1, x2, q) + nx * d, lerp(y1, y2, q) + ny * d);
    }
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = '#7a5bd6';
    ctx.lineWidth = w + 3.4;
    ctx.stroke();
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.stroke();
  }
  Art.bolt = bolt;
  // whoever works here has the hair standing on end
  const FRIGHT =
    'M-18 1C-23-3-24-7-23-10L-31-13L-23-17L-29-25L-18-23L-19-34L-10-27L-6-38L0-28L8-37L10-27L20-31L18-21' +
    'L28-20L21-13L27-7L20-6' +
    'C16-9 14-11 12-13C6-10-3-10-9-12C-11-8-12-3-13 1Z';
  const frightHair = (o) => {
    const c = Art.kit.pick(C.hairs, o.seed, 41);
    return {
      hairBack: null,
      hair: (g, p) => {
        g.save();
        g.scale(1, 1 + Math.sin(p.t * 12) * 0.035);
        cel(g, FRIGHT, c, 3, 2.6);
        g.restore();
      },
    };
  };
  // the ball that gathers the charge q (0–1)
  function globe(ctx, x, y, r, q, t, c, off) {
    if (!off) {
      ctx.save();
      ctx.globalAlpha *= 0.25 + q * 0.4;
      ctx.fillStyle = '#ffe98a';
      ctx.beginPath();
      ctx.arc(x, y, r + 5 + q * 6 + Math.sin(t * 12) * 1.5, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    oval(ctx, x, y, r, r, c, 0);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.clip();
    ctx.fillStyle = dk(c);
    ctx.beginPath();
    ctx.rect(x - 40, y - 40, 80, 80);
    ctx.arc(x + r * 0.22, y - r * 0.22, r, 0, TAU);
    ctx.fill('evenodd');
    ctx.restore();
    oval(ctx, x, y, r, r, null, 3);
    oval(ctx, x + r * 0.38, y - r * 0.42, r * 0.24, r * 0.17, '#fffdf0', 0, 0.5);
    line(ctx, 'M0 0', 0);
    if (off) return;
    const n = Math.floor(q * 3.99);
    for (let i = 0; i < n; i++) {
      const a = i * 2.3 + step(t, 8) * 1.1;
      bolt(
        ctx,
        x + Math.cos(a) * r,
        y + Math.sin(a) * r,
        x + Math.cos(a + 0.35) * (r + 12),
        y + Math.sin(a + 0.35) * (r + 12),
        i + step(t, 8),
        2,
      );
    }
  }
  // the flash of the shot from the ball up and to the right
  const flash = (ctx, k, x, y, t) => {
    if (k > 0.2) return;
    star(ctx, x, y, 24 * (1 - k * 2), '#fff6b0', 2.4, k * 4, 0.5, 8);
    bolt(ctx, x, y, x + 34, y - 20 - k * 40, Math.floor(k * 40), 5);
    bolt(ctx, x, y, x + 38, y + 12, Math.floor(k * 40) + 3, 4);
  };
  function column(ctx, x, y0, y1, w, t, off, c = GLASS) {
    celBox(ctx, x - w / 2, y1, w, y0 - y1, 3, c, 3, 2.6);
    // the running belt
    for (let i = 0; i < 4; i++) {
      const q = off ? i / 4 : ((((t / BEAT) * 3 + i / 4) % 1) + 1) % 1;
      box(ctx, x - w / 2 + 3, lerp(y0 - 5, y1 + 2, q), w - 6, 3, 1, C.red, 0);
    }
  }
  const lampPost = (ctx, x, y, h, t, off) => {
    limb(ctx, [x, y, x, y - h], 4, METAL, 2);
    oval(ctx, x, y - h - 6, 7, 8, off ? '#b9aec4' : '#fff3b0', 2.4);
    if (!off) line(ctx, `M0 0`, 0);
    box(ctx, x - 4, y - h - 1, 8, 5, 1.5, METAL, 1.8);
  };
  D.static = (ctx, o) => {
    const { t, lv, k, hp } = o,
      q = o.off ? 0 : ease(clamp((k - 0.2) / 0.75)),
      crank = o.off ? 0.6 : t * 9;
    o.ctx = ctx;
    shadow(ctx, 46, 12, -2, 0);
    busy(
      o,
      -27,
      {
        near: [15 + Math.cos(crank) * 6, -10 + Math.sin(crank) * 6],
        far: [17, -14],
        lean: 0.06,
        mood: k < 0.3 ? 'happy' : 'focus',
        head: [0, Math.sin(t * 9) * 0.7, 0],
      },
      frightHair(o),
    );
    ctx.save();
    ctx.translate(17, 0);
    if (hp < 0.5) ctx.rotate(0.05);
    if (lv === 1) {
      // a bicycle wheel on a stool, a jam jar and a doorknob
      limb(ctx, [-12, -24, -16, 0], 5, C.wood2, 2.4);
      limb(ctx, [15, -24, 19, 0], 5, C.wood2, 2.4);
      wheel(ctx, -7, -39, 13, crank * 0.8, '#8a85a8');
      column(ctx, 14, -28, -52, 12, t, o.off);
      globe(ctx, 14, -61, 11, q, t, C.steel, o.off);
      celBox(ctx, -22, -29, 46, 8, 3, C.wood, 3);
      line(ctx, 'M-7-39L14-34', 3, C.red);
      flash(ctx, k, 14, -61, t);
    } else if (lv === 2) {
      column(ctx, 8, -26, -62, 15, t, o.off);
      globe(ctx, 8, -73, 15, q, t, C.steel, o.off);
      celBox(ctx, -22, -28, 48, 28, 5, C.violet, 6);
      oval(ctx, -8, -14, 8.5, 8.5, C.white, 2.4);
      at(ctx, -8, -14, -1.1 + q * 2.2, 1, (g) => line(g, 'M0 1L0-6', 2.4, C.red));
      for (let i = 0; i < 3; i++) box(ctx, 7 + i * 6, -22, 4, 13, 1.5, q > i * 0.33 + 0.1 ? '#ffe45e' : '#5b468f', 1.6);
      limb(ctx, [30, 0, 30, -34], 4.5, METAL, 2.2);
      globe(ctx, 30, -40, 6.5, q * 0.4, t + 1, C.steel, o.off);
      flash(ctx, k, 8, -73, t);
    } else {
      column(ctx, -7, -24, -56, 12, t, o.off, '#fbe4a6');
      column(ctx, 21, -24, -56, 12, t + 0.7, o.off, '#fbe4a6');
      globe(ctx, 21, -65, 12, q, t + 1, C.gold, o.off);
      globe(ctx, -7, -69, 15, q, t, C.gold, o.off);
      if (q > 0.45 && !o.off) bolt(ctx, 7, -72, 11, -68, step(t, 10), 3);
      celBox(ctx, -26, -27, 60, 27, 5, C.red, 6);
      celBox(ctx, -29, -31, 66, 8, 3, C.gold, 3, 2.6);
      for (let i = 0; i < 5; i++)
        oval(ctx, -17 + i * 10.5, -13, 3.6, undefined, !o.off && (step(t, 10) + i) % 5 < 2 ? '#fff3b0' : '#a8413c', 1.8);
      flash(ctx, k, -7, -69, t);
    }
    worn(ctx, 0, -14, hp, 0.7);
    ctx.restore();
  };
  M.static = {
    // the big coil: a tower of copper with a ring that spits lightning to all sides
    a: (ctx, o) => {
      const { t, k, hp } = o,
        q = o.off ? 0 : ease(clamp((k - 0.2) / 0.75));
      o.ctx = ctx;
      shadow(ctx, 47, 13, -1, 0);
      busy(
        o,
        -31,
        { near: [14, -20 + Math.sin(t * 12) * 1.5], far: [17, -26], lean: -0.08, mood: k < 0.3 ? 'wow' : 'happy', head: [0, 0, -0.08] },
        frightHair(o),
      );
      at(ctx, 14, 0, hp < 0.5 ? 0.05 : 0, 1, (g) => {
        celBox(g, -24, -20, 52, 20, 5, '#4d4a7c', 5);
        star(g, 2, -10, 6, C.gold, 1.8);
        for (let i = 0; i < 8; i++) celBox(g, -11 + i * 0.7, -27 - i * 6.4, 26 - i * 1.4, 7, 3.5, i % 2 ? COPPER : lt(COPPER, 0.3), 2, 2.2);
        g.save();
        g.globalAlpha *= 0.3 + q * 0.4;
        oval(g, 2, -86, 38 + Math.sin(t * 12) * 2, 17, '#cdb6ff', 0);
        g.restore();
        cel(g, 'M-28-86C-28-96-10-99 2-99C14-99 32-96 32-86C32-76 14-73 2-73C-10-73-28-76-28-86Z', '#dfe6f2', 6, 3);
        line(g, 'M-15-88C-8-92 12-92 19-88', 2.6, '#8f9bb4');
        if (!o.off)
          for (let i = 0; i < 1 + Math.round(q * 3); i++) {
            const a = [-0.6, 3.6, -1.9, 0.5][i],
              e = 14 + rnd(step(t, 8), i) * 10;
            bolt(
              g,
              2 + Math.cos(a) * 28,
              -86 + Math.sin(a) * 9,
              2 + Math.cos(a) * (28 + e),
              -86 + Math.sin(a) * (9 + e),
              step(t, 8) + i * 5,
              3,
            );
          }
        flash(g, k, 20, -86, t);
        worn(g, 2, -8, hp, 0.7);
      });
    },
    // the magnet: a horseshoe on a crane arm that has already caught a bucket and spoons
    b: (ctx, o) => {
      const { t, k, hp } = o,
        q = o.off ? 0 : ease(clamp((k - 0.2) / 0.75)),
        sway = Math.sin(t * 3) * 0.05;
      o.ctx = ctx;
      shadow(ctx, 47, 13, -1, 0);
      busy(o, -29, { near: [15, -12], far: [18, -16], lean: 0.04, mood: k < 0.3 ? 'happy' : 'focus' }, frightHair(o));
      at(ctx, 14, 0, hp < 0.5 ? 0.05 : 0, 1, (g) => {
        limb(g, [-9, -24, -12, -76, 14, -88], 8, C.steel, 2.8);
        column(g, -9, -22, -46, 15, t, o.off, '#fbe4a6');
        globe(g, -9, -52, 9, q * 0.7, t, C.gold, o.off);
        celBox(g, -24, -26, 44, 26, 5, C.violet, 6);
        star(g, -2, -13, 7, C.gold, 2);
        at(g, 14, -88, sway - 0.35, 1, (m) => {
          line(m, 'M0-2L0 8', 4);
          const H = 'M-17 40L-17 20C-17-1 17-1 17 20L17 40L7 40L7 22C7 10-7 10-7 22L-7 40Z';
          cel(m, H, C.red, 5, 3);
          inside(m, H, () => {
            m.fillStyle = '#eef3f8';
            m.fillRect(-20, 31, 40, 12);
            line(m, 'M-20 31L20 31', 2.4);
          });
          ink(m, H, null, 3);
          if (!o.off)
            for (let i = 0; i < 3; i++) {
              const z = ((((t / BEAT) * 3 + i / 3) % 1) + 1) % 1;
              m.save();
              m.globalAlpha *= Math.sin(z * Math.PI);
              m.strokeStyle = '#8a68c9';
              m.lineWidth = 3;
              m.beginPath();
              m.arc(0, 38, 34 - z * 20, 0.6, Math.PI - 0.6);
              m.stroke();
              m.restore();
            }
          // what it has caught
          at(m, -12, 42, 0.3, 0.5, (b) => {
            cel(b, 'M-13 0L13 0L18 25C6 30-6 30-18 25Z', '#b3c2d2', 5, 4);
            line(b, 'M-15 8L15 8', 3, '#7f91a8');
          });
          at(m, 11, 41, -0.2, 1, (b) => {
            limb(b, [0, 2, 0, 16], 3.4, C.steel, 1.6);
            oval(b, 0, 19, 4, 5, C.steel, 1.8);
          });
        });
        worn(g, 0, -10, hp, 0.7);
      });
      if (k < 0.25) star(ctx, 34, -46, 20 * (1 - k * 3), '#ffe98a', 2.4, k * 5, 0.5, 8);
    },
  };

  // ---- the School Band ----
  function note(ctx, x, y, c, s, two, a) {
    at(ctx, x, y, a || 0, s, (g) => {
      const d = two ? 'M-7 6L-7-11L8-15L8 3' : 'M4 5L4-13C8-12 12-9 10-3';
      line(g, d, 6);
      if (two) oval(g, 4, 4, 5, 3.8, c, 2.4, -0.3);
      oval(g, two ? -11 : 0, 6, 5, 3.8, c, 2.4, -0.3);
      line(g, d, 2.4, c);
    });
  }
  Art.musicNote = note;
  const NOTES = [C.red, C.teal, C.violet, C.orange];
  // notes that fly out of a horn at (x, y) while it plays
  function tune(ctx, o, x, y, up = -1) {
    if (o.off) return;
    const { t, k } = o;
    if (k < 0.45)
      for (let i = 0; i < 4; i++) {
        const q = clamp(k / 0.45 - i * 0.12);
        if (q <= 0 || q >= 1) continue;
        ctx.save();
        ctx.globalAlpha *= 1 - q * q;
        note(ctx, x + q * 34, y + up * (q * 20 + i * 6) + 10, NOTES[i], 0.6 + q * 0.5, i % 2, Math.sin(q * 6 + i) * 0.3);
        ctx.restore();
      }
    else {
      const q = ((((t / BEAT) * 1) % 1) + 1) % 1;
      ctx.save();
      ctx.globalAlpha *= Math.sin(q * Math.PI);
      note(ctx, x + 2 + q * 8, y - 6 - q * 20, NOTES[1], 0.55, true, Math.sin(q * 6) * 0.2);
      ctx.restore();
    }
  }
  // the hat of a drum major
  const shako = (c, plume, gold) => (g, p) => {
    g.translate(1, -14);
    g.rotate(-0.06);
    if (plume) at(g, 1, -26, Math.sin(p.t * 3) * 0.12, 1, (h) => cel(h, 'M-4 2C-12-6-9-20 1-23C10-19 11-6 4 2Z', plume, 3, 2.4));
    cel(g, 'M-17 0L-15-25C-5-29 7-29 17-25L19 0C8-5-7-5-17 0Z', c, 4, 2.8);
    line(g, 'M-16-19C-5-23 7-23 17-19', 3.4, gold);
    star(g, 4, -12, 6, gold, 1.9);
    ink(g, 'M4-3C14-5 22-3 26 2C18 5 9 3 4-3Z', INK, 2);
  };
  // a horn along the x axis, the mouthpiece at 0, 0; l its length, r its bell
  function horn(ctx, l, r, c, sq = 0) {
    ctx.save();
    ctx.scale(1 + sq * 0.12, 1 - sq * 0.1);
    limb(ctx, [0, 0, l * 0.7, 0], 6, c, 2.4);
    limb(ctx, [l * 0.18, 1, l * 0.2, 9, l * 0.32, 10], 4.5, c, 2);
    limb(ctx, [l * 0.3, 10, l * 0.52, 10, l * 0.54, 1], 4.5, c, 2);
    for (let i = 0; i < 3; i++) limb(ctx, [l * (0.26 + i * 0.11), -1, l * (0.26 + i * 0.11), -8], 3.6, C.white, 1.6);
    const p = new Path2D();
    p.moveTo(l * 0.58, -3.5);
    p.quadraticCurveTo(l * 0.86, -4, l, -r);
    p.lineTo(l, r);
    p.quadraticCurveTo(l * 0.86, 4, l * 0.58, 3.5);
    p.closePath();
    cel(ctx, p, c, 3, 2.6);
    oval(ctx, l, 0, r * 0.3, r, dk(c, 0.35), 2.6);
    ctx.restore();
  }
  function drum(ctx, x, y, r, c, rim, sq = 0) {
    at(ctx, x, y, 0, 1, (g) => {
      g.scale(1 + sq * 0.06, 1 - sq * 0.03);
      oval(g, -r * 0.42, 0, r * 0.86, r, dk(c, 0.18), 3);
      oval(g, 0, 0, r, r, rim, 3);
      oval(g, 0, 0, r * 0.8, r * 0.8, '#fff6e2', 2.2);
      star(g, 0, 0, r * 0.45, c, 0);
    });
  }
  const cymbal = (ctx, x, y, a, c = C.gold) =>
    at(ctx, x, y, a, 1, (g) => {
      cel(g, 'M-17 0C-8-6 8-6 17 0C8 4-8 4-17 0Z', c, 2, 2.4);
      oval(g, 0, -3, 4, 3, c, 1.8);
    });
  D.band = (ctx, o) => {
    const { t, lv, k, hp } = o,
      play = o.off ? 0 : k < 0.45 ? 1 : 0,
      puffed = play * Math.abs(Math.sin(k * 26)),
      lift = play ? 0.16 : 0;
    o.ctx = ctx;
    shadow(ctx, 44, 12, -2, 0);
    const c = [C.gold, C.gold, '#ffd75e'][lv - 1],
      coat =
        lv === 1
          ? {}
          : {
              cloth: lv === 2 ? C.red : C.violet,
              body: (g) => {
                line(g, 'M3-20L3 3', 1.9);
                for (const y of [-15, -9, -3]) line(g, `M-5 ${y}L10 ${y}`, 2.4, C.gold);
              },
            };
    const x = lv === 3 ? -14 : -16;
    if (lv === 3) {
      // the drum on the back, a cymbal over it
      at(ctx, -23, -34, hp < 0.5 ? -0.1 : 0, 1, (g) => {
        limb(g, [4, -20, 1, -42], 4, METAL, 2);
        cymbal(g, 1, -42 - puffed * 5, 0.1);
        cymbal(g, 1, -40, -0.05);
        drum(g, 0, 0, 21, C.red, C.gold, puffed);
      });
    }
    if (lv === 2) {
      limb(ctx, [33, -16, 26, 0], 4.5, METAL, 2.2);
      limb(ctx, [20, -16, 40, 0], 4.5, METAL, 2.2);
      drum(ctx, 32, -22, 16, C.blue, C.gold, puffed);
    } else if (lv === 1) {
      // a music stand of a ruler and a broom
      limb(ctx, [32, -34, 32, -3], 4, METAL, 2);
      limb(ctx, [22, 0, 32, -8, 42, 0], 4, METAL, 2);
      at(ctx, 32, -40, 0.12, 1, (g) => {
        celBox(g, -14, -12, 28, 19, 2, C.white, 2.5, 2.6);
        line(g, 'M-9-6L9-6M-9-1L9-1', 1.8, '#9a8fb0');
        oval(g, -4, -3, 2.4, 1.8, INK, 0);
        oval(g, 4, -5, 2.4, 1.8, INK, 0);
      });
    }
    const L = [38, 42, 47][lv - 1],
      R = [14, 15, 19][lv - 1];
    busy(
      o,
      x,
      {
        near: [9, -28 - lift * 14],
        far: [19, -32 - lift * 26],
        nearBend: 1,
        lean: -0.05 - lift * 0.7 + puffed * 0.05,
        mood: play ? 'focus' : 'calm',
        head: [0, 0, -lift * 0.4],
        squash: puffed * 0.05,
        legs: [
          [8, 0, play ? -0.25 * puffed : 0],
          [-7, 0, 0],
        ],
      },
      Object.assign(
        {
          hat: lv > 1 ? shako(lv === 2 ? C.navy : '#fff6e2', lv === 3 ? C.red : null, C.gold) : null,
          last: (g) => {
            if (o.off) return;
            // cheeks full of air, the horn at the mouth
            if (play) oval(g, 8, -29, 5.5, 5, '#ff9c8a', 2);
            at(g, 15, -29, -0.1 - lift * 0.6, 1, (h) => horn(h, L, R, c, puffed));
            oval(g, 21, -28 - lift * 6, 4.6, 4.6, Art.kit.pick(C.skins, o.seed, 40), 2.2);
          },
        },
        coat,
      ),
    );
    if (o.off) at(ctx, 14, -4, 0.1, 1, (g) => horn(g, L * 0.8, R * 0.8, c));
    if (hp < 0.66) worn(ctx, lv === 2 ? 32 : 20, lv === 2 ? -20 : -8, hp, 0.6);
    tune(ctx, o, x + 17 + L, -58 - lift * 34);
  };
  M.band = {
    // the tuba is bigger than the pupil in it
    a: (ctx, o) => {
      const { t, k, hp, seed } = o,
        play = o.off ? 0 : k < 0.45 ? 1 : 0,
        b = play * Math.abs(Math.sin(k * 26));
      o.ctx = ctx;
      shadow(ctx, 47, 13, -1, 0);
      ctx.save();
      if (hp < 0.5) ctx.rotate(-0.04);
      at(ctx, 6, 0, 0, 1, (g) => {
        limb(g, [-24, -30, -34, -60, -4, -64], 11, dk(C.gold, 0.12), 3);
        const p = new Path2D(),
          s = 1 + b * 0.13;
        p.moveTo(8, -40);
        p.bezierCurveTo(8, -66, 6, -76, 2 - 22 * s, -96);
        p.lineTo(4 + 46 * s, -108 + b * 4);
        p.bezierCurveTo(32, -84, 28, -66, 28, -38);
        p.closePath();
        cel(g, p, C.gold, 7, 3);
        g.save();
        g.translate(3 + 11 * s, -102 + b * 2);
        g.rotate(-0.18);
        oval(g, 0, 0, 36 * s, 10 * s, dk(C.gold, 0.35), 3);
        oval(g, 0, 1.5, 25 * s, 5.5 * s, '#7a4a58', 0);
        g.restore();
        line(g, 'M20-52C20-66 24-78 30-88', 3, '#fff2b8');
      });
      busy(
        o,
        -12,
        {
          near: [14, -8],
          far: [20, -26],
          lean: -0.05 + b * 0.04,
          mood: play ? 'wow' : 'calm',
          squash: b * 0.05,
          legs: [
            [9, 0, 0],
            [-9, 0, 0],
          ],
          head: [0, 0, 0],
        },
        {
          cloth: C.violet,
          hat: shako('#fff6e2', C.red, C.gold),
          last: (g) => {
            if (o.off) return;
            if (play) oval(g, 8, -29, 6.5, 6, '#ff9c8a', 2);
            limb(g, [17, -29, 26, -32, 31, -18], 6, C.gold, 2.4);
          },
        },
      );
      // the coils round the pupil's tummy
      at(ctx, 14, -22, 0, 1 + b * 0.04, (g) => {
        oval(g, 0, 0, 22, 19, null, 13);
        oval(g, 0, 0, 22, 19, null, 7.5, 0, C.gold);
        oval(g, 1, -1, 23, 20, null, 2, 0, '#fff2b8');
        for (let i = 0; i < 3; i++) limb(g, [-9 + i * 9, -4 + (play && step(t, 9) % 3 === i ? 3 : 0), -9 + i * 9, 7], 6, C.white, 2.2);
      });
      oval(ctx, 8, -15, 5, 5, Art.kit.pick(C.skins, seed, 40), 2.4);
      worn(ctx, 24, -12, hp, 0.6);
      ctx.restore();
      tune(ctx, o, 26, -116);
    },
    // the drums: sticks in the air
    b: (ctx, o) => {
      const { t, k, hp } = o,
        play = o.off ? 0 : k < 0.45 ? 1 : 0.25,
        s1 = Math.sin(play === 1 ? k * 60 : t * 6),
        hit = Math.max(0, s1) * play,
        hit2 = Math.max(0, -s1) * play;
      o.ctx = ctx;
      shadow(ctx, 48, 13, 0, 0);
      limb(ctx, [-38, 0, -34, -66], 4, METAL, 2);
      cymbal(ctx, -34, -68, -0.15 + hit * 0.2);
      at(ctx, -8, -13, 0, 1, (g) =>
        worker(
          g,
          o.seed,
          o.off
            ? { t, ...idle(t, o.seed), mood: 'sad' }
            : {
                t,
                near: [-20 + hit * 10, -34 + hit * 28],
                far: [26 - hit2 * 4, -38 + hit2 * 26],
                nearBend: 1,
                farBend: -1,
                mood: 'happy',
                lean: 0.05,
                head: [0, hit * 2, s1 * 0.09 * play],
              },
          {
            cloth: C.violet,
            hat: (h) => line(h, 'M-19-8C-10-16 10-18 21-10', 5, C.red),
            nearHand: o.off ? null : (h) => limb(h, [0, 0, -4 + hit * 12, -20 + hit * 26], 4, C.wood, 1.9),
            farHand: o.off ? null : (h) => limb(h, [0, 0, 6 - hit2 * 2, -20 + hit2 * 26], 4, C.wood, 1.9),
          },
        ),
      );
      limb(ctx, [37, -30, 37, 0], 4, METAL, 2);
      limb(ctx, [-26, -18, -34, 0], 4, METAL, 2);
      for (const [x, y, w, c, d] of [
        [-25, -30, 27, C.blue, hit],
        [31, -36, 27, C.orange, hit2],
      ]) {
        celBox(ctx, x - w / 2, y + d * 2, w, 16, 4, c, 3, 2.6);
        oval(ctx, x, y + d * 2, w / 2, 5, '#fff6e2', 2.6);
      }
      drum(ctx, 5, -21, 21, C.red, C.gold, hit);
      cymbal(ctx, 40, -66, 0.15 - hit2 * 0.2);
      limb(ctx, [40, -63, 38, -40], 3.6, METAL, 1.8);
      worn(ctx, 5, -8, hp, 0.6);
      if (play === 1)
        for (let i = 0; i < 3; i++) {
          ctx.save();
          ctx.globalAlpha *= clamp(1 - k * 2);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(8, -24, 30 + i * 10 + k * 26, -0.7, 0.5);
          ctx.stroke();
          ctx.restore();
        }
      tune(ctx, o, 30, -78);
    },
  };

  // ---- the Foam Volcano ----
  const FOAM = '#fff8ff';
  // a heap of foam: bubbles [x, y, r]
  function foam(ctx, all, c = FOAM) {
    const list = all.filter((b) => b[2] > 3);
    for (const [x, y, r] of list) oval(ctx, x, y, r, r * 0.92, INK, 0);
    for (const [x, y, r] of list) oval(ctx, x, y, r - 2.4, r * 0.92 - 2.4, c, 0);
    for (const [x, y, r] of list) if (r > 6) oval(ctx, x + r * 0.3, y - r * 0.35, r * 0.24, r * 0.17, '#ffffff', 0);
  }
  Art.foamHeap = foam;
  // the jet out of a pipe at (x, y): thick while k is small
  function jet(ctx, x, y, k, t, c, s = 1) {
    if (k > 0.55) return;
    const q = Math.sin(clamp(k / 0.55) * Math.PI) * s,
      n = step(t, 12),
      l = [];
    for (let i = 0; i < 6; i++) l.push([x + 3 + i * 7, y + Math.sin(i * 1.9 + n) * 3 + i * i * 0.35, (6 + i * 1.7) * q + 1.5]);
    foam(ctx, l, c);
  }
  const ROCK = '#a9745c';
  const cone = (ctx, w, h, c, seed) => {
    const p =
      `M${-w} 0C${-w * 0.7}-${h * 0.2}-${w * 0.42}-${h * 0.7}-${w * 0.36}-${h}L${w * 0.36}-${h}` +
      `C${w * 0.42}-${h * 0.7} ${w * 0.7}-${h * 0.2} ${w} 0Z`;
    cel(ctx, p, c, 6, 3);
    inside(ctx, p, () => {
      line(
        ctx,
        `M${-w * 0.5} 0C${-w * 0.35}-${h * 0.3}-${w * 0.2}-${h * 0.3}-${w * 0.2}-${h * 0.5}M${w * 0.55} 0` +
          `C${w * 0.4}-${h * 0.2} ${w * 0.3}-${h * 0.3} ${w * 0.26}-${h * 0.46}`,
        2.2,
        dk(c, 0.22),
      );
    });
    return p;
  };
  const drips = (ctx, w, h, c) => {
    ink(
      ctx,
      `M${-w * 0.4}-${h + 2}L${w * 0.4}-${h + 2}L${w * 0.44}-${h * 0.7}` +
        `C${w * 0.42}-${h * 0.5} ${w * 0.24}-${h * 0.5} ${w * 0.22}-${h * 0.72}` +
        `C${w * 0.18}-${h * 0.8} ${w * 0.08}-${h * 0.8} ${w * 0.05}-${h * 0.66}` +
        `C${w * 0.05}-${h * 0.28}-${w * 0.18}-${h * 0.28}-${w * 0.18}-${h * 0.62}` +
        `C-${w * 0.2}-${h * 0.76}-${w * 0.42}-${h * 0.6}-${w * 0.4}-${h + 2}Z`,
      c,
      2.4,
    );
  };
  const top = (t, x, y, s) => [
    [x - 9 * s, y + 1, 6 * s + Math.sin(t * 3) * 0.6],
    [x + 9 * s, y + 1, 6 * s - Math.sin(t * 3) * 0.6],
    [x - 2 * s, y - 5 * s, 8 * s + Math.sin(t * 6) * 0.7],
    [x + 6 * s, y - 5 * s, 6 * s],
  ];
  // a dinosaur of plastic that keeps watch
  function dino(ctx, t, c = C.green) {
    const b = Math.sin(t * 3);
    limb(ctx, [-8, -6, -18, -4, -22, -10], 5.5, c, 2);
    cel(ctx, 'M-11 0C-13-10-7-16 0-16L0-24C0-32 16-32 17-25L17-19L8-18C8-8 8-4 7 0Z', c, 3, 2.4);
    line(ctx, 'M7-21L16-21', 1.8);
    oval(ctx, 7, -26, 1.7, undefined, INK, 0);
    limb(ctx, [6, -12, 12, -11 + b], 3, c, 1.6);
  }
  D.foam = (ctx, o) => {
    const { t, lv, k, hp } = o,
      sq = k < 0.55 ? Math.sin(k * 40) * 0.02 : 0;
    o.ctx = ctx;
    shadow(ctx, 47, 13, 0, 0);
    const pour = Math.sin(t * 3) * 0.1;
    busy(
      o,
      -30,
      { near: [13, -5], far: [25, -31], farBend: 1, lean: 0.03, mood: k < 0.5 ? 'happy' : 'focus', head: [0, 0, 0.03] },
      {
        face: (g) => {
          line(g, 'M-14 0L-4 0', 3, C.teal);
          oval(g, 3, 0, 6.4, 6.6, 'rgba(190,240,255,0.4)', 2.3, 0, C.teal);
          oval(g, 14, 0, 5.4, 6.4, 'rgba(190,240,255,0.4)', 2.3, 0, C.teal);
        },
        farHand: o.off
          ? null
          : (g) =>
              at(g, 5, -4, 0.9 + pour, 1, (b) => {
                ink(b, 'M-6 10L-6-5L-2-9L-2-15L3-15L3-9L7-5L7 10Z', '#eaf8ff', 2.4);
                ink(b, 'M-5 9L-5 0L6-2L6 9Z', '#8fd05f', 0);
              }),
      },
    );
    ctx.save();
    ctx.translate(16, 0);
    if (hp < 0.5) ctx.rotate(0.04);
    ctx.scale(1 + sq, 1 - sq);
    if (lv === 1) {
      // of paper and paste, on a tray
      celBox(ctx, -26, -9, 54, 9, 3, C.wood, 3);
      ctx.translate(0, -8);
      limb(ctx, [4, -20, 28, -26], 8, '#e9e2f0', 2.6, 'butt');
      cone(ctx, 23, 42, ROCK, 1);
      drips(ctx, 23, 42, '#ff9a5c');
      if (!o.off) foam(ctx, top(t, 0, -44, 0.9));
      jet(ctx, 30, -27, k, t);
    } else if (lv === 2) {
      celBox(ctx, -27, -13, 56, 13, 3, C.wood, 4);
      wheel(ctx, -17, -5, 7);
      wheel(ctx, 19, -5, 7);
      ctx.translate(0, -12);
      limb(ctx, [2, -18, 20, -26, 32, -31], 10, C.steel, 2.8);
      cone(ctx, 25, 54, '#8d7a92', 2);
      drips(ctx, 25, 54, C.red);
      celBox(ctx, 26, -40, 8, 18, 3, C.teal, 2.5, 2.6);
      line(ctx, 'M-15-14L6-14', 3, C.steel);
      if (!o.off) foam(ctx, top(t, 0, -57, 1.05));
      jet(ctx, 37, -31, k, t);
      at(ctx, -21, -1, 0, 0.75, (g) => dino(g, t, '#7fa0d8'));
    } else {
      celBox(ctx, -30, -12, 62, 12, 3, C.gold, 4);
      ctx.translate(0, -11);
      limb(ctx, [2, -16, 18, -25, 32, -31], 12, C.gold, 2.8);
      cone(ctx, 28, 60, '#6d5f96', 3);
      drips(ctx, 28, 60, '#ff6f91');
      // the mountain has a face
      const h = k < 0.55;
      for (const x of [-7, 8]) {
        oval(ctx, x, -22, 5.5, 6, C.white, 2.2);
        oval(ctx, x + 1.5, -21, 2.4, undefined, INK, 0);
      }
      if (h) oval(ctx, 2, -9, 5, 4.5, C.zmouth, 2.2);
      else line(ctx, 'M-5-10C-1-6 5-6 9-10', 2.6);
      celBox(ctx, 27, -43, 9, 24, 3, C.red, 3, 2.6);
      if (!o.off) foam(ctx, top(t, 0, -63, 1.2));
      jet(ctx, 40, -31, k, t, FOAM, 1.15);
      at(ctx, -21, -2, 0, 0.9, (g) => dino(g, t));
    }
    ctx.restore();
    worn(ctx, 16, -26, hp, 0.8);
  };
  M.foam = {
    // the geyser: a bottle of cola as tall as the pupil, the mints ready
    a: (ctx, o) => {
      const { t, k, hp } = o,
        go = k < 0.45 ? Math.sin((k / 0.45) * Math.PI) : 0,
        n = step(t, 12);
      o.ctx = ctx;
      shadow(ctx, 47, 13, 0, 0);
      busy(
        o,
        -30,
        { near: [12, -5], far: [23, -34], farBend: 1, lean: go ? -0.12 : 0.03, mood: go ? 'wow' : 'happy' },
        {
          farHand: o.off
            ? null
            : (g) =>
                at(g, 4, -3, 0.3, 1, (b) => {
                  celBox(b, -4, -10, 8, 18, 3, C.teal, 2, 2.2);
                  for (let i = 0; i < 2; i++) oval(b, i * 2 - 1, -13 - i * 5, 4, 2.4, '#ffffff', 1.7);
                }),
        },
      );
      at(ctx, 16, 0, hp < 0.5 ? 0.05 : 0, 1, (g) => {
        const shake = go * Math.sin(k * 90) * 1.5;
        if (go > 0.02) {
          const l = [];
          for (let i = 0; i < 7; i++)
            l.push([
              shake + 2 + i * i * 0.9 + Math.sin(i * 2 + n) * 3,
              -84 - i * 6 * go + Math.max(0, i - 3) * (i - 3) * 2.5,
              (6 + i * 1.5) * go + 2,
            ]);
          foam(g, l, '#f0d9c0');
        }
        g.translate(shake, 0);
        celBox(g, -25, -10, 52, 10, 3, C.gold, 3.5);
        const B = 'M-17-9C-21-22-15-28-15-36C-15-50-6-54-6-66L-6-74L8-74L8-66C8-54 17-50 17-36C17-28 23-22 19-9Z';
        ink(g, B, '#7a3f33', 0);
        inside(g, B, () => {
          g.fillStyle = '#5a2b2b';
          g.fillRect(-24, -56 + Math.sin(t * 3) * 1.5, 50, 50);
          for (let i = 0; i < 6; i++) oval(g, -12 + i * 5, -12 - (((t / BEAT) * 2 + i * 0.27) % 1) * 38, 2, undefined, '#c98a6a', 0);
          g.fillStyle = C.red;
          g.fillRect(-24, -40, 50, 19);
          g.fillStyle = '#ffffff';
          g.fillRect(12, -72, 3, 62);
        });
        // the label: a big X
        line(g, 'M-6-37L6-25M6-37L-6-25', 4.4, '#ffffff');
        ink(g, B, null, 3);
        celBox(g, -8, -79, 18, 8, 2.5, C.white, 2.5, 2.6);
        worn(g, 4, -12, hp, 0.7);
      });
    },
    // the fire extinguisher on wheels, as big as a cannon
    b: (ctx, o) => {
      const { t, k, hp } = o,
        kick = k < 0.55 ? Math.sin((k / 0.55) * Math.PI) : 0;
      o.ctx = ctx;
      shadow(ctx, 47, 13, 0, 0);
      busy(
        o,
        -31,
        { near: [15, -22], far: [20, -30], lean: 0.05 - kick * 0.12, mood: 'focus' },
        {
          hat: (g) => {
            g.translate(0, -12);
            cel(g, 'M-22 1C-24-22 20-26 24-1C12-6-10-6-22 1Z', C.red, 4, 2.8);
            ink(g, 'M-28 2C-14-5 12-7 30-1C20 4-16 7-28 2Z', C.red, 2.4);
            star(g, 5, -12, 6, C.gold, 1.8);
          },
        },
      );
      at(ctx, 9 - kick * 3, 0, hp < 0.5 ? -0.05 : 0, 1, (g) => {
        limb(g, [-14, -60, 8, -82, 26, -52], 6, '#3f3550', 2.4);
        cel(g, 'M-20-12L-20-46C-20-62 14-62 14-46L14-12C14-6-20-6-20-12Z', C.red, 7, 3);
        celBox(g, -11, -70, 16, 13, 3, METAL, 3, 2.6);
        limb(g, [-10, -68, -24, -72], 5, INK, 2);
        celBox(g, -20, -42, 34, 17, 1, C.white, 3, 2.4);
        ink(g, 'M-3-39C5-33 4-28-3-27C-10-28-10-33-6-35C-5-33-4-33-3-39Z', C.orange, 2);
        line(g, 'M9-54L9-18', 3.4, '#ff9d90');
        limb(g, [-14, -9, -26, -30], 5, METAL, 2.4);
        wheel(g, -13, -9, 10, 0, METAL);
        wheel(g, 10, -9, 10, 0, METAL);
        at(g, 25, -48, -0.08, 1, (h) => cel(h, 'M-6-5L6-6L22-14L22 14L6 6L-6 5Z', '#3f3550', 4, 2.8));
        jet(g, 48, -48, k, t, '#eaf7ff', 1.45);
        worn(g, -3, -14, hp, 0.7);
      });
    },
  };

  // ---- the lantern of day 21: a camping lamp on a pole, nobody works it; o.off: not lit ----
  D.lantern = (ctx, o) => {
    const { t, hp } = o,
      a = Math.sin(t * 3) * 0.05,
      f = 1 + Math.sin(t * 12) * 0.03;
    if (!isAlone()) shadow(ctx, 22, 7, -3, 0);
    ctx.save();
    if (hp < 0.5) ctx.rotate(0.07);
    for (const [x, y, r] of [
      [-9, -2, 7],
      [8, -2, 6.5],
      [0, -1, 7.5],
    ])
      cel(ctx, `M${x - r} ${y + 3}C${x - r}-${r + 3} ${x + r}-${r + 3} ${x + r} ${y + 3}Z`, '#b7b3c4', 2, 2.4);
    limb(ctx, [0, -4, 0, -84], 6.5, C.wood2, 2.8);
    limb(ctx, [0, -82, 12, -90, 22, -83], 5, METAL, 2.4);
    at(ctx, 21, -80, a, 1, (g) => {
      if (!o.off) {
        g.fillStyle = 'rgba(255,226,120,0.32)';
        g.beginPath();
        g.arc(0, 22, 34 * f, 0, TAU);
        g.fill();
      }
      line(g, 'M-8 9C-8-3 8-3 8 9', 2.6);
      celBox(g, -11, 7, 22, 7, 3, C.red, 2.5, 2.6);
      box(g, -9, 13, 18, 20, 4, o.off ? '#9aa6bd' : '#fff0a8', 2.8);
      if (!o.off) at(g, 0, 28, 0, f, (h) => ink(h, 'M0-13C6-6 6 2 0 3C-6 2-6-4-2-6C-1-5 0-8 0-13Z', C.orange, 0));
      line(g, 'M-3 14L-3 32M4 14L4 32', 1.7);
      celBox(g, -12, 32, 24, 7, 3, C.red, 2.5, 2.6);
    });
    line(ctx, 'M-3-40L4-37M-3-46L4-43', 2.4, '#f4e3b8');
    ctx.restore();
  };
})();
