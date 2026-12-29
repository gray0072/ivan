'use strict';

// School Defence — the Drone Pad at levels 1–3 and with its two masteries, and the drone itself in the air (Art.drone,
// drawn by the render over the field). After art/posts-late.js.

(function () {
  const { TAU, INK, C, dk, lt, ink, cel, inside, line, oval, box, celBox, limb, star, at, figure, clamp, ease, num } = Art.kit;
  const D = Art.postDraw,
    M = Art.postMastery;
  const { METAL, shadow, flag, worn, busy, step } = Art.postKit;

  // ---- the Drone Pad ----
  const remote = (two) => (g) => {
    g.translate(5, 1);
    limb(g, [4, -6, 8, -19], 2.4, METAL, 1.5);
    oval(g, 8, -20, 2.5, undefined, C.red, 1.6);
    if (two) {
      limb(g, [-6, -6, -9, -18], 2.4, METAL, 1.5);
      oval(g, -9, -19, 2.5, undefined, C.yellow, 1.6);
    }
    celBox(g, -11, -7, 22, 13, 4, two ? C.gold : '#5d6782', 3, 2.4);
    oval(g, -5, -1, 3, undefined, C.red, 1.6);
    oval(g, 5, -1, 3, undefined, C.teal, 1.6);
  };
  // goggles over the eyes, a smile under them
  const visor = (g) => {
    line(g, 'M-17-3L-6-2', 4.6, '#3f3550');
    celBox(g, -4, -8, 25, 14, 5, '#3f3550', 2, 2.4);
    ink(g, 'M0-5L17-5L16 2L1 2Z', '#7fe0f2', 0);
    ink(g, 'M11-5L15-5L10 2L6 2Z', '#d8fbff', 0);
  };
  // the landing place, seen from the side and a little from above
  function pad(ctx, x, y, w, c, ring, t, off, lights) {
    at(ctx, x, y, 0, 1, (g) => {
      oval(g, 0, 7, w, w * 0.36, dk(c, 0.3), 3);
      g.fillStyle = dk(c, 0.3);
      g.fillRect(-w + 1.4, 0, w * 2 - 2.8, 7);
      line(g, `M${-w} 0L${-w} 7M${w} 0L${w} 7`, 3);
      oval(g, 0, 0, w, w * 0.36, c, 3);
      oval(g, 0, 0, w * 0.7, w * 0.25, null, 3, 0, ring);
      g.save();
      g.scale(1, 0.4);
      line(g, 'M-8-14L-8 14M8-14L8 14M-8 0L8 0', 6, ring);
      g.restore();
      for (let i = 0; i < lights; i++) {
        const a = (i / lights) * TAU + 0.35;
        oval(g, Math.cos(a) * w * 0.88, Math.sin(a) * w * 0.32, 2.6, 2, !off && (step(t, 12) + i) % 3 === 0 ? '#fff3b0' : C.red, 1.4);
      }
    });
  }
  const waterBag = (ctx, x, y, s, c = '#9fdcf5') =>
    at(ctx, x, y, 0, s, (g) => {
      cel(g, 'M-10-9L10-9C16 5 11 14 0 14C-11 14-16 5-10-9Z', c, 4, 2.6);
      ink(g, 'M-11-9L-7-15L-2-11L3-16L7-11L11-14L10-8Z', lt(c, 0.5), 2.2);
    });
  D.drone = (ctx, o) => {
    const { t, lv, k, hp } = o;
    o.ctx = ctx;
    shadow(ctx, 47, 12, 0, 0);
    if (lv === 3) {
      // a dish on a mast that turns
      limb(ctx, [36, -10, 36, -58], 5, METAL, 2.4);
      at(ctx, 36, -64, -0.5 + Math.sin(t * 3) * 0.25, 1, (g) => {
        limb(g, [0, 0, 15, 0], 3, METAL, 1.6);
        cel(g, 'M2-18C-12-12-12 12 2 18C6 8 6-8 2-18Z', C.gold, 4, 2.8);
        oval(g, 16, 0, 3, undefined, C.red, 1.8);
      });
    }
    if (lv === 2) flag(ctx, 42, -8, t, '#ff9a5c', 46);
    busy(
      o,
      -28,
      {
        near: [10, -13 + Math.sin(t * 12) * 0.8],
        far: [15, -13],
        lean: -0.05,
        mood: k < 0.3 ? 'happy' : 'calm',
        head: [0, 0, -0.14 + Math.sin(t * 3) * 0.07],
      },
      {
        face: visor,
        nearHand: remote(false),
      },
    );
    if (lv === 1) {
      pad(ctx, 21, -11, 25, '#d9a56a', '#fff6e2', t, o.off, 0);
      waterBag(ctx, 14, -15, 0.8);
      waterBag(ctx, 27, -13, 0.9, '#ff9fbd');
    } else if (lv === 2) {
      pad(ctx, 20, -11, 28, '#8fa3b8', C.yellow, t, o.off, 7);
      celBox(ctx, 6, -31, 26, 17, 3, C.teal, 3, 2.6);
      waterBag(ctx, 13, -36, 0.75);
      waterBag(ctx, 25, -36, 0.75, '#ff9fbd');
      celBox(ctx, 6, -31, 26, 10, 3, C.teal, 3, 2.6);
    } else {
      pad(ctx, 18, -11, 31, C.gold, '#ffffff', t, o.off, 9);
      celBox(ctx, 2, -36, 30, 22, 4, C.red, 4, 2.8);
      star(ctx, 17, -25, 7, C.gold, 1.9);
      for (const [x, c] of [
        [8, '#9fdcf5'],
        [18, '#ff9fbd'],
        [27, '#b7ec9a'],
      ])
        waterBag(ctx, x, -43, 0.7, c);
      box(ctx, 1, -39, 32, 6, 2.5, C.gold, 2.4);
    }
    worn(ctx, 20, -10, hp, 0.7);
  };
  M.drone = {
    // two pads, one over the other
    a: (ctx, o) => {
      const { t, k, hp } = o;
      o.ctx = ctx;
      shadow(ctx, 47, 12, 0, 0);
      busy(
        o,
        -30,
        {
          near: [10, -14 + Math.sin(t * 12) * 0.8],
          far: [16, -14],
          lean: -0.05,
          mood: k < 0.3 ? 'happy' : 'focus',
          head: [0, 0, -0.14 + Math.sin(t * 6) * 0.09],
        },
        { face: visor, nearHand: remote(true) },
      );
      at(ctx, 17, 0, hp < 0.5 ? 0.04 : 0, 1, (g) => {
        for (const x of [-20, 20]) limb(g, [x, -14, x, -52], 5, METAL, 2.4);
        pad(g, 0, -11, 31, C.gold, '#ffffff', t, o.off, 9);
        waterBag(g, -9, -17, 0.8, '#ff9fbd');
        waterBag(g, 8, -16, 0.85);
        pad(g, 0, -55, 27, C.teal, '#ffffff', t + 0.5, o.off, 7);
        waterBag(g, -8, -60, 0.8);
        waterBag(g, 9, -59, 0.8, '#b7ec9a');
        worn(g, 4, -10, hp, 0.7);
      });
    },
    // the net: a butterfly net as big as a pupil and a coil of rope
    b: (ctx, o) => {
      const { t, k, hp } = o,
        w = Math.sin(t * 3) * 0.05;
      o.ctx = ctx;
      shadow(ctx, 47, 12, 0, 0);
      at(ctx, 33, -8, 0.1 + w, 1, (g) => {
        limb(g, [0, 0, 0, -62], 5.5, C.wood2, 2.4);
        cel(g, 'M-20-80C-20-60-12-40 4-38C16-40 20-60 20-80Z', '#fff3d6', 3, 2.6);
        inside(g, 'M-20-80C-20-60-12-40 4-38C16-40 20-60 20-80Z', () =>
          line(g, 'M-26-60L-2-90M-22-46L16-90M-12-36L30-82M2-34L32-66M26-60L2-90M22-46L-16-90M12-36L-30-82', 2, '#b9956a'),
        );
        oval(g, 0, -80, 21, 8, null, 7);
        oval(g, 0, -80, 21, 8, null, 3.4, 0, C.red);
      });
      busy(
        o,
        -29,
        { near: [10, -13 + Math.sin(t * 12) * 0.8], far: [15, -13], lean: -0.05, mood: k < 0.3 ? 'happy' : 'calm', head: [0, 0, -0.14] },
        { face: visor, nearHand: remote(false) },
      );
      pad(ctx, 17, -11, 30, C.gold, '#ffffff', t, o.off, 9);
      at(ctx, 12, -18, 0, 1, (g) => {
        for (let i = 0; i < 3; i++) {
          oval(g, 0, -i * 6, 14, 6, null, 7.5);
          oval(g, 0, -i * 6, 14, 6, null, 3.6, 0, i % 2 ? '#fff3d6' : '#d9b27a');
        }
      });
      worn(ctx, 26, -8, hp, 0.7);
    },
  };

  // ---- the drone in the air: { t, k: 0 the bag has just fallen – 1 the next one hangs ready, y: its height in cells over
  // the ground (the shadow stays there), net: carries the net, second: the other colour, off: it hangs its head } ----
  Art.drone = function (ctx, o = {}) {
    const t = num(o.t, 0),
      k = clamp(num(o.k, 1)),
      y = num(o.y, 1.35),
      c = o.second ? C.teal : C.red,
      hop = k < 0.3 ? Math.sin((k / 0.3) * Math.PI) * 7 : 0;
    figure(ctx, false, () => {
      if (!o.noShadow) Art.kit.shadow(ctx, 25, 7, -4, 0, 0.18);
      ctx.translate(0, -y * ART_CELL_H - hop + Math.sin(t * 3) * 2.5);
      ctx.rotate(Math.sin(t * 3 + 1) * 0.05 + 0.03);
      const arm = (x, yy, far) => {
        limb(ctx, [0, -4, x, yy], 5.5, far ? dk(METAL, 0.25) : METAL, 2.4);
        limb(ctx, [x, yy + 2, x, yy - 7], 5, far ? dk(METAL, 0.25) : METAL, 2.2);
        const w = Math.abs(Math.cos(t * 39 + x));
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath();
        ctx.ellipse(x, yy - 9, 18, 4.4, 0, 0, TAU);
        ctx.fill();
        line(ctx, 'M0 0', 0);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(x - 17 * w, yy - 9);
        ctx.lineTo(x + 17 * w, yy - 9);
        ctx.stroke();
        oval(ctx, x, yy - 9, 2.4, undefined, C.gold, 1.4);
      };
      arm(-21, -13, true);
      arm(23, -13, true);
      // the claws and what they hold
      const load = ease(clamp((k - 0.35) / 0.4)),
        open = k < 0.4 ? 1 - k / 0.4 : 0;
      limb(ctx, [-8, 8, -12 - open * 5, 17], 3.6, METAL, 1.9);
      limb(ctx, [8, 8, 12 + open * 5, 17], 3.6, METAL, 1.9);
      if (load > 0.05) {
        if (o.net)
          at(ctx, 0, 14 + load * 8, 0, load, (g) => {
            cel(g, 'M-13-6C-20 8-10 17 0 17C10 17 20 8 13-6Z', '#fff3d6', 4, 2.6);
            inside(g, 'M-13-6C-20 8-10 17 0 17C10 17 20 8 13-6Z', () =>
              line(g, 'M-18 0L2 20M-12-8L14 18M0-8L20 10M18 0L-2 20M12-8L-14 18M0-8L-20 10', 2, '#b9956a'),
            );
          });
        else waterBag(ctx, 0, 14 + load * 9, load, o.second ? '#ff9fbd' : '#9fdcf5');
      }
      arm(-29, -5, false);
      arm(31, -5, false);
      cel(ctx, 'M-24-2C-24-13-12-16 0-16C12-16 24-13 24-2C24 7 13 10 0 10C-13 10-24 7-24-2Z', c, 5, 3);
      line(ctx, 'M-17 4C-8 8 8 8 17 4', 2.2, lt(c, 0.5));
      // one big friendly eye
      oval(ctx, 7, -3, 9, 8.5, C.white, 2.6);
      oval(ctx, 9 + Math.sin(t * 3) * 1.6, -2 + (k < 0.3 ? 2.5 : 0), 4.4, 4.6, INK, 0);
      oval(ctx, 10.5 + Math.sin(t * 3) * 1.6, -4 + (k < 0.3 ? 2.5 : 0), 1.6, undefined, '#fff', 0);
      limb(ctx, [-12, -13, -14, -24], 2.6, METAL, 1.6);
      oval(ctx, -14, -25, 3, undefined, step(t, 6) % 2 ? '#fff3b0' : C.yellow, 1.7);
    });
  };
})();
