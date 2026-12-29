'use strict';

// School Defence — the masteries of the first six posts (SPEC › Levels and masteries): Art.postMastery.<post>.a / .b, the
// whole post drawn anew, so that the choice is seen at once at 70 × 58 px. Those of the last four posts are in
// art/posts-late.js. After art/posts.js, whose tools (Art.postKit) they use.

(function () {
  const { TAU, INK, C, dk, lt, ink, cel, inside, line, oval, box, celBox, limb, star, puff, at, rnd, clamp, lerp, ease, out, BEAT } =
    Art.kit;
  const M = Art.postMastery;
  const {
    METAL,
    CHALKS,
    BCOL,
    shadow,
    worker,
    throwing,
    idle,
    flag,
    wheel,
    worn,
    chalkStick,
    blackboard,
    tippedDesk,
    waterBalloon,
    ball,
    book,
    reader,
  } = Art.postKit;
  const who = (ctx, o, x, p, more) =>
    at(ctx, x, 0, 0, 1, (g) =>
      worker(g, o.seed, o.off ? { t: o.t, ...idle(o.t, o.seed), mood: 'sad' } : { t: o.t, mood: 'focus', ...p }, more),
    );
  const cranking = (o, more) => {
    const a = o.off ? 0 : o.t * 9;
    return { near: [15 + Math.cos(a) * 5, -13 + Math.sin(a) * 6], far: [17, -16], lean: 0.06, head: [0, Math.sin(a) * 0.7, 0], ...more };
  };
  // a felt eraser: a wooden back and a striped sole
  function eraser(ctx, s = 1) {
    ctx.save();
    ctx.scale(s, s);
    celBox(ctx, -15, -3, 30, 11, 3, '#5d6782', 3, 2.6);
    line(ctx, 'M-8-1L-8 7M0-1L0 7M8-1L8 7', 2, '#8f9bb8');
    celBox(ctx, -14, -11, 28, 9, 3, C.wood, 2.5, 2.6);
    ctx.restore();
  }
  Art.eraser = eraser;

  // ---- chalk: a storm out of a wheel of barrels; a cloud of dust out of a giant eraser ----
  M.chalk = {
    a: (ctx, o) => {
      const { t, k, hp } = o,
        kick = k < 0.3 ? (1 - k / 0.3) * 3 : 0,
        turn = o.off ? 0 : ((t / BEAT) % 1) * 6;
      shadow(ctx, 46, 12, -2, 0);
      who(ctx, o, -28, cranking(o), {
        hat: (g) => {
          cel(g, 'M-20-9L-16-28L-8-19L2-34L10-19L20-27L21-9C8-14-8-14-20-9Z', C.gold, 3, 2.6);
          line(g, 'M-14-15L-9-18M-1-17L4-18M12-16L16-18', 1.8, '#c98a2a');
        },
      });
      at(ctx, 12 - kick, 0, hp < 0.5 ? 0.05 : 0, 1, (g) => {
        limb(g, [-6, -30, -20, 0], 6, METAL, 2.6);
        limb(g, [2, -30, 18, 0], 6, METAL, 2.6);
        // the box that feeds it
        for (let i = 0; i < 5; i++) chalkStick(g, -14 + i * 5, -58, -0.3 + i * 0.15, CHALKS[i], 13);
        celBox(g, -19, -62, 28, 14, 3, C.blue, 3, 2.6);
        at(g, 0, -36, -0.12, 1, (b) => {
          // the barrels go round: chalks as thick as an arm
          const l = [];
          for (let i = 0; i < 6; i++) l.push([Math.sin((i / 6) * TAU + turn), Math.cos((i / 6) * TAU + turn), i]);
          l.sort((p, q) => p[1] - q[1]);
          for (const [y, z, i] of l) if (z > -0.8) celBox(b, 0, y * 11 - 4.5, 38, 9, 3.5, CHALKS[i % 5], 2.5, 2.4);
          celBox(b, 27, -16, 6, 32, 2.5, C.gold, 2.5, 2.6);
          celBox(b, -20, -17, 24, 34, 6, C.red, 5, 3);
          star(b, -8, 0, 8, C.gold, 2.2);
          if (k < 0.3) for (let i = 0; i < 3; i++) puff(b, 44 + i * 3, -9 + i * 9, 4 + k * 22, 0.95 - k * 3, CHALKS[(i + 1) % 5]);
        });
        worn(g, 0, -20, hp, 0.7);
      });
    },
    b: (ctx, o) => {
      const { t, k, hp } = o,
        held = k > 0.55;
      shadow(ctx, 46, 12, -2, 0);
      at(ctx, 2, 0, 0, 1, (g) => blackboard(g, 10, -92, 66, 46, true, t));
      // half of the board is wiped already
      at(ctx, 26, -72, 0, 1, (g) => ink(g, 'M-14-14C-4-18 6-12 12-16L13 10C4 14-6 8-15 13Z', 'rgba(255,255,255,0.35)', 0));
      who(
        ctx,
        o,
        -24,
        { ...throwing(k, t) },
        {
          nearHand: held && !o.off ? (g) => at(g, 0, -9, 0.3, 1.05, eraser) : null,
          // a scarf against the dust
          face: (g) => {
            cel(g, 'M-15 5C-4 9 8 8 20 3C20 11 16 17 10 18C2 20-8 18-12 14Z', C.teal, 3, 2.4);
            line(g, 'M-8 11C0 14 9 13 15 9', 1.8, lt(C.teal, 0.4));
          },
        },
      );
      at(ctx, 24, 0, hp < 0.5 ? 0.06 : 0, 1, (g) => {
        celBox(g, -21, -21, 44, 21, 3, C.wood, 4);
        star(g, 1, -10, 6, C.gold, 1.9);
        at(g, -8, -29, -0.1, 0.86, eraser);
        at(g, 11, -28, 0.12, 0.8, eraser);
        at(g, 1, -43, 0.04, 0.86, eraser);
        worn(g, 4, -10, hp, 0.7);
      });
      // the dust that never settles
      if (!o.off)
        for (let i = 0; i < 4; i++) {
          const q = ((t / BEAT) * 1 + i / 4) % 1;
          puff(ctx, 6 + i * 13 + q * 6, -14 - ((i * 23) % 40) - q * 16, 7 + q * 6, 0.75 * Math.sin(q * Math.PI), '#ffffff');
        }
      if (k < 0.25) puff(ctx, 18, -40, 8 + k * 50, 0.9 - k * 3.5, '#ffffff');
    },
  };

  // ---- the wall: three lockers nobody jumps over; a glove on a spring ----
  M.desk = {
    a: (ctx, o) => {
      const { t, hp } = o,
        s = o.k < 0.4 ? Math.sin(o.k * 50) * 1.5 * (1 - o.k / 0.4) : 0;
      shadow(ctx, 47, 13, 0, 0);
      ctx.translate(s, 0);
      if (hp < 0.4) ctx.rotate(-0.03);
      const H = 104;
      for (let i = 0; i < 3; i++) {
        const x = -38 + i * 26,
          c = i % 2 ? '#4fa8d6' : '#3f8fbd';
        celBox(ctx, x, -H, 26, H - 3, 3, c, 5, 3);
        for (let j = 0; j < 3; j++) line(ctx, `M${x + 7} ${-H + 11 + j * 5}L${x + 19} ${-H + 11 + j * 5}`, 2.2, dk(c, 0.4));
        box(ctx, x + 18, -54, 4, 11, 1.5, C.gold, 1.7);
      }
      // somebody looks out of the middle one
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-10, -76, 22, 62, 2);
      ctx.clip();
      ctx.fillStyle = '#3b3358';
      ctx.fillRect(-12, -78, 30, 80);
      at(ctx, -2, -8, 0, 0.9, (g) =>
        worker(g, o.seed, {
          t,
          near: [-8, 2],
          far: [12, 2],
          mood: o.off ? 'sad' : hp < 0.35 ? 'wow' : 'happy',
          head: [Math.sin(t * 3) * 1.5, 0, 0.05],
        }),
      );
      ctx.restore();
      box(ctx, -10, -76, 22, 62, 2, null, 2.6);
      // its door is open
      cel(ctx, 'M12-77L22-82L22-9L12-14Z', '#6fc0ea', 3, 2.6);
      celBox(ctx, -42, -H - 7, 86, 11, 3, C.gold, 3.5);
      celBox(ctx, -42, -9, 86, 9, 3, C.gold, 3, 2.8);
      at(ctx, -27, -42, 0, 1, (g) => ink(g, Art.kit.HEART, C.pink, 2));
      at(ctx, 33, -30, 0.1, 1, (g) => star(g, 0, 0, 7, C.yellow, 2));
      worn(ctx, 30, -66, hp, 1);
      worn(ctx, -26, -76, hp + 0.2, 0.9);
    },
    b: (ctx, o) => {
      const { t, k, hp } = o,
        go = k < 0.1 ? out(k / 0.1) : 1 - ease(clamp((k - 0.12) / 0.5)),
        sway = Math.sin(t * 6) * 0.8,
        x1 = 22 + go * 44 + sway;
      shadow(ctx, 47, 12, -2, 0);
      who(ctx, o, -27, {
        near: [18, -14],
        far: [20, -24],
        lean: 0.2 - go * 0.3,
        legs: [
          [4, 0, 0],
          [-14, 0, 0.1],
        ],
        mood: go > 0.5 ? 'happy' : 'focus',
        head: [0, 0, -0.1],
      });
      if (hp < 0.4) ctx.rotate(-0.04);
      tippedDesk(ctx, -6, 0, 72, '#edb876', hp, C.steel);
      // the spring
      const n = 6,
        x0 = 13;
      const coil = () => {
        ctx.beginPath();
        ctx.moveTo(x0, -38);
        for (let i = 1; i <= n * 2; i++) ctx.lineTo(lerp(x0, x1, i / (n * 2)), -38 + (i % 2 ? -12 : 12));
        ctx.lineTo(x1, -38);
      };
      coil();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.stroke();
      coil();
      ctx.strokeStyle = '#c3cedb';
      ctx.lineWidth = 3.6;
      ctx.stroke();
      // the boxing glove
      at(ctx, x1 + 3, -38, sway * 0.02, 1, (g) => {
        celBox(g, -5, -13, 10, 26, 3, C.white, 3, 2.8);
        cel(g, 'M4-15C10-23 28-24 33-12C36-2 34 12 26 17C18 20 8 18 4 13Z', C.red, 6, 3);
        cel(g, 'M8-12C10-24 24-22 23-13C22-6 14-6 11-7Z', C.red, 3, 2.6);
        line(g, 'M25-15C28-11 29-6 28 0', 3, '#ffb0a4');
      });
      worn(ctx, 4, -60, hp, 0.8);
    },
  };

  // ---- the catapult: a bucket as big as the pupil; three pots of paint ----
  const POTS = [C.red, C.yellow, '#5fd06a', C.violet];
  function splat(ctx, x, y, r, c, sd) {
    ctx.fillStyle = c;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    // long and short drops all round, joined by soft curves
    const n = 6,
      at2 = (i) => {
        const a = (i / (n * 2)) * TAU,
          q = i % 2 ? r * 0.7 : r * (1 + rnd(sd, i % (n * 2)) * 0.6);
        return [x + Math.cos(a) * q, y + Math.sin(a) * q * 0.9];
      };
    let p = at2(0),
      q = at2(1);
    ctx.moveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    for (let i = 1; i <= n * 2; i++) {
      p = at2(i % (n * 2));
      q = at2((i + 1) % (n * 2));
      ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  }
  Art.splat = splat;
  M.balloon = {
    a: (ctx, o) => {
      const { t, k, hp } = o,
        fly = k < 0.12 ? out(k / 0.12) : 1 - ease(clamp((k - 0.2) / 0.5)),
        a = lerp(-2.2, -1.0, fly),
        load = clamp((k - 0.4) / 0.35),
        L = 60,
        ax = 12,
        ay = -34;
      shadow(ctx, 48, 13, 0, 0);
      at(ctx, 0, 0, hp < 0.5 ? -0.04 : 0, 1, (g) => {
        const tx = ax + Math.cos(a) * L,
          ty = ay + Math.sin(a) * L;
        limb(g, [-16, -14, 12, -48], 8, dk(C.gold, 0.15), 2.8);
        limb(g, [ax, ay, tx, ty], 9, '#edb876', 2.8);
        at(g, tx, ty, a + Math.PI / 2, 1, (b) => {
          if (load > 0.02) {
            b.save();
            b.scale(1, load);
            cel(b, 'M-24-18C-20-31-8-27 0-33C8-27 20-32 24-18Z', C.water, 4, 2.6);
            b.restore();
          }
          cel(b, 'M-26-20L26-20L19 12C10 16-10 16-19 12Z', C.red, 6, 3);
          line(b, 'M-24-11L24-11', 3.4, C.gold);
          star(b, 0, 1, 7, C.gold, 2);
        });
        celBox(g, -30, -21, 68, 13, 3, C.gold, 4);
        limb(g, [32, -14, 12, -50], 8, C.gold, 2.8);
        oval(g, ax, ay, 6, undefined, C.red, 2.6);
        wheel(g, -17, -9, 12, fly, METAL);
        wheel(g, 26, -9, 12, fly, METAL);
        worn(g, 8, -14, hp, 0.7);
      });
      who(ctx, o, -29, {
        near: [lerp(2, 14, fly), lerp(-4, -22, fly)],
        far: [17, lerp(-4, -20, fly)],
        lean: lerp(-0.1, 0.1, fly),
        mood: k < 0.4 ? 'happy' : 'focus',
      });
      if (k < 0.3)
        for (let i = 0; i < 6; i++) {
          const q = k / 0.3;
          oval(ctx, 44 + i * 4 + q * 12, -86 - (i % 3) * 8 + q * q * 30, 5 * (1 - q) + 1, undefined, '#9fe0fa', 1.7);
        }
    },
    b: (ctx, o) => {
      const { t, k, hp } = o,
        kick = k < 0.2 ? (1 - k / 0.2) * 5 : 0,
        load = clamp((k - 0.45) / 0.35),
        n = Math.floor(((t / BEAT) % 1) * 4);
      shadow(ctx, 47, 13, 0, 0);
      for (const [x, y, r, i] of [
        [-40, 3, 7, 0],
        [42, 5, 8, 2],
        [4, 8, 6, 3],
      ])
        splat(ctx, x, y, r, POTS[i], i + 2);
      who(
        ctx,
        o,
        -30,
        { near: [14, -18], far: [18, -26], lean: 0.05, mood: k < 0.4 ? 'happy' : 'focus' },
        {
          // a painter's beret and a dab on the cheek
          hat: (g) => {
            cel(g, 'M-22-12C-30-26-8-34 6-30C22-28 26-18 20-12C8-18-8-18-22-12Z', C.violet, 4, 2.8);
            limb(g, [-2, -30, -1, -36], 4, C.violet, 2);
            oval(g, -4, 7, 4, 3, POTS[2], 0);
            oval(g, 15, 9, 2.5, 2, POTS[1], 0);
          },
        },
      );
      at(ctx, 14 - kick, 0, hp < 0.5 ? -0.05 : 0, 1, (g) => {
        // the pots on top, each with its drips
        for (let i = 0; i < 3; i++) {
          const x = -21 + i * 15;
          celBox(g, x - 8, -62, 16, 19, 2, '#dfe6f0', 3, 2.6);
          ink(
            g,
            `M${x - 8}-62L${x + 8}-62L${x + 8}-55C${x + 7}-50 ${x + 3}-50 ${x + 2}-55C${x + 1}-58 ${x - 2}-48 ${x - 4}-54` +
              `C${x - 5}-57 ${x - 8}-53 ${x - 8}-56Z`,
            POTS[i],
            2,
          );
          oval(g, x, -62, 8, 3, lt(POTS[i], 0.25), 2.2);
        }
        at(g, 8, -36, -0.6, 1, (b) => {
          celBox(b, -6, -11, 36, 22, 4, C.white, 5);
          cel(b, 'M26-12C34-13 40-18 44-20L44 20C40 18 34 13 26 12Z', C.white, 5);
          if (load > 0.05 && !o.off) waterBalloon(b, 46, 0, 17 * load, POTS[n]);
          oval(b, 44, 0, 5, 20, '#8a68c9', 2.8);
          splat(b, 8, -2, 6, POTS[0], 5);
          splat(b, 20, 4, 5, POTS[1], 8);
        });
        cel(g, 'M-32-42L20-42C26-42 28-36 26-28L22-10L-30-10Z', C.white, 6);
        splat(g, -18, -26, 9, POTS[3], 3);
        splat(g, 2, -31, 8, POTS[2], 9);
        splat(g, 14, -19, 7, POTS[0], 7);
        wheel(g, -20, -9, 12, 0, C.gold);
        wheel(g, 16, -9, 12, 0, C.gold);
        worn(g, -4, -24, hp, 0.7);
      });
      if (k < 0.3) for (let i = 0; i < 4; i++) splat(ctx, 52 + i * 5, -66 - i * 7 + k * 60, 6 * (1 - k * 3) + 1, POTS[i], i);
    },
  };

  // ---- the floor: a slide with a sleeping lifebuoy; a tube of glue ----
  M.soap = {
    a: (ctx, o) => {
      const { t, k, seed } = o,
        run = (t / BEAT) * 2;
      ctx.translate(0, -20);
      const MAT = 'M-44-20C-50-23-54-18-52-12L-49 14C-49 20-44 23-39 22L42 22C48 22 52 18 51 12L49-14C49-20 44-23 39-22Z';
      cel(ctx, MAT, '#4aa3ea', 5, 3);
      inside(ctx, MAT, () => {
        ctx.fillStyle = '#7cc4f7';
        ctx.fillRect(-60, -12, 120, 25);
        // arrows that run back to the gate
        for (let i = -1; i < 4; i++) {
          const x = -36 + (i + (run % 1)) * 28;
          at(ctx, x, 0, 0, 1, (g) => line(g, 'M-6-9L6 0L-6 9', 6, '#ffffff'));
        }
        ctx.save();
        ctx.globalAlpha *= 0.6;
        line(ctx, 'M-50-16C-20-12 20-20 52-15M-50 17C-10 13 20 20 52 16', 3, '#dff4ff');
        ctx.restore();
      });
      line(ctx, 'M-50-12L-48 13M49-13L51 13', 5, C.yellow);
      ink(ctx, MAT, null, 3);
      for (let i = 0; i < 11; i++) {
        const lowr = i % 2,
          x = -48 + i * 9.6;
        oval(ctx, x, lowr ? 21 : -21, 5 + rnd(seed, i) * 4, 5 + rnd(seed, i) * 3, '#ffffff', 1.9, 0, '#7fb4d2');
      }
      at(ctx, -30, -13 + Math.sin(t * 3), 0, 1, (g) => {
        oval(g, 0, 0, 13, 9, null, 11);
        oval(g, 0, 0, 13, 9, null, 6, 0, C.red);
        g.setLineDash([8, 9.5]);
        oval(g, 0, 0, 13, 9, null, 6, 0, '#ffffff');
        g.setLineDash([]);
      });
      for (let i = 0; i < 4; i++) {
        const q = ((t / BEAT) * 2 + i * 0.27) % 1;
        ctx.save();
        ctx.globalAlpha *= Math.sin(q * Math.PI);
        oval(ctx, -26 + i * 20, -12 - q * 30, 3 + (i % 3) * 1.6, undefined, 'rgba(225,245,255,0.6)', 1.7, 0, '#6fa8cc');
        ctx.restore();
      }
      if (k < 0.5)
        for (let i = 0; i < 5; i++)
          oval(ctx, 10 + i * 9, -14 - Math.sin(k * TAU) * (10 + (i % 3) * 7), 5 * (1 - k * 2) + 1, undefined, '#ffffff', 1.6, 0, '#7fb4d2');
    },
    b: (ctx, o) => {
      const { t, k } = o,
        grab = k < 0.5 ? Math.sin(k * TAU) : 0,
        w = Math.sin(t * 3) * 1.2;
      ctx.translate(0, -18);
      cel(ctx, 'M-47 2C-52-12-34-24-16-21C-2-30 26-28 36-18C52-14 54 8 38 14C24 24 4 18-8 21C-28 25-44 16-47 2Z', '#f4d65a', 5, 2.8);
      ink(ctx, 'M-33 0C-36-10-20-16-8-13C8-20 28-16 31-7C34 4 18 10 4 9C-12 14-31 10-33 0Z', '#fdeea0', 0);
      // sticky threads that reach up
      for (const [x, h] of [
        [-32, 13],
        [-6, 17],
        [36, 12],
        [18, 9],
      ]) {
        const H = h + grab * 20 + w;
        cel(ctx, `M${x - 7} 4C${x - 3} 0 ${x - 3}-4 ${x - 2.5}-8L${x + 2.5}-8C${x + 3}-4 ${x + 3} 0 ${x + 7} 4Z`, '#f4d65a', 1.5, 0);
        limb(ctx, [x, 0, x, -H], 5, '#fdeea0', 2.4);
        oval(ctx, x, -H - 2, 4.6, 5.2, '#fdeea0', 2.2);
      }
      // the tube, squeezed
      at(ctx, 8, -9, -0.42, 1, (g) => {
        cel(g, 'M-24-13L12-9C18-8 18 8 12 9L-24 13Z', C.white, 4, 2.8);
        ink(g, 'M-17-11.6L2-9.8L2 9.8L-17 11.6Z', C.red, 2.2);
        line(g, 'M-12-5L-3 5M-3-5L-12 5', 3.4, '#ffffff');
        celBox(g, -29, -14, 6, 28, 2, C.steel, 2, 2.4);
        cel(g, 'M15-5L26-3L26 3L15 5Z', C.orange, 2, 2.4);
        oval(g, 29, 1, 4, 4.4, '#fdeea0', 2);
      });
      // a slipper that will never leave
      at(ctx, -27, 7, 0.1, 1, (g) => {
        cel(g, 'M-11 3C-13-3-8-5-3-4C1-13 13-10 13-1C13 4 10 5 5 5L-8 5Z', C.pink, 2.5, 2.4);
        ink(g, 'M-3-4C1-13 13-10 13-1C7-4 2-3-1 1Z', '#ffc2d4', 2);
      });
    },
  };

  // ---- the ball launcher: a cannon for one big ball; two barrels to the lanes beside ----
  const bigBall = (ctx, x, y, r) => {
    oval(ctx, x, y, r, r, '#ffffff', 2.8);
    star(ctx, x, y, r * 0.45, INK, 0, 0.2, 0.8);
    for (let i = 0; i < 5; i++) {
      const a = 0.2 + (i / 5) * TAU - Math.PI / 2;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.4);
      ctx.lineTo(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95);
      ctx.stroke();
    }
  };
  Art.bigBall = bigBall;
  M.tennis = {
    a: (ctx, o) => {
      const { t, k, hp } = o,
        kick = k < 0.4 ? 1 - k / 0.4 : 0,
        load = ease(clamp((k - 0.45) / 0.4));
      shadow(ctx, 48, 13, 0, 0);
      who(
        ctx,
        o,
        -30,
        { near: [12, -10], far: [18, -20], lean: 0.05 - kick * 0.16, mood: kick > 0.3 ? 'happy' : 'focus' },
        { hat: (g) => line(g, 'M-19-8C-10-16 10-18 21-10', 5, C.white) },
      );
      // the balls that wait
      bigBall(ctx, -8, -10, 10);
      at(ctx, 14 - kick * 7, 0, hp < 0.5 ? 0.05 : 0, 1, (g) => {
        at(g, 0, -34, -0.24, 1, (b) => {
          b.scale(1 - kick * 0.08, 1 + kick * 0.08);
          if (load > 0.05) bigBall(b, 40 - (1 - load) * 16, 0, 15);
          const B = 'M-20-15C-30-10-30 10-20 15L36 20C40 14 40-14 36-20Z';
          cel(b, B, C.teal, 7, 3);
          line(b, 'M-12-15L-12 15', 4, lt(C.teal, 0.4));
          celBox(b, 30, -23, 9, 46, 4, C.gold, 4, 2.8);
          oval(b, -27, 0, 5, undefined, C.gold, 2.4);
          star(b, 9, 0, 9, C.gold, 2.4);
        });
        cel(g, 'M-22-10L-6-34L12-34L22-10Z', C.red, 5, 2.8);
        wheel(g, 0, -15, 16, kick, C.gold);
        worn(g, 14, -42, hp, 0.8);
      });
      if (kick > 0.45) for (let i = 0; i < 3; i++) puff(ctx, 56, -56 + i * 9, 5 + (1 - kick) * 16, kick, '#ffffff');
    },
    b: (ctx, o) => {
      const { t, k, hp } = o,
        kick = k < 0.5 ? 1 - k / 0.5 : 0;
      shadow(ctx, 47, 13, 0, 0);
      who(ctx, o, -28, cranking(o));
      at(ctx, 13, 0, hp < 0.5 ? 0.05 : 0, 1, (g) => {
        for (const [x, y] of [
          [-17, -82],
          [-7, -87],
          [4, -86],
          [14, -81],
          [-2, -78],
          [8, -77],
        ])
          ball(g, x, y, 7);
        cel(g, 'M-29-80L25-80L10-54L-14-54Z', C.gold, 5);
        // one barrel looks up the yard, the other down
        for (const [y, a] of [
          [-46, -0.62],
          [-22, 0.5],
        ])
          at(g, 12, y, a, 1, (b) => {
            b.translate(-kick * 6, 0);
            celBox(b, -8, -9, 32, 18, 4, C.steel, 5, 2.8);
            celBox(b, 19, -12, 10, 24, 4, C.orange, 3, 2.8);
            oval(b, 28, 0, 3, 8.5, INK, 0);
            if (kick > 0.4) puff(b, 40, 0, 4 + (1 - kick) * 9, kick, '#ffffff');
          });
        celBox(g, -29, -58, 46, 47, 8, C.violet, 7);
        oval(g, -6, -35, 14, 14, C.gold, 2.8);
        at(g, -6, -35, t * 9, 1, (q) => line(q, 'M0-10L0 10M-9-5L9 5M-9 5L9-5', 2.8, dk(C.gold, 0.4)));
        wheel(g, -18, -8, 11, 0, METAL);
        wheel(g, 8, -8, 11, 0, METAL);
        worn(g, 8, -52, hp, 0.7);
      });
    },
  };

  // ---- the tower: the thickest book of the world; a whole shelf that tips over ----
  M.books = {
    a: (ctx, o) => {
      const { t, hp } = o;
      shadow(ctx, 46, 13, -2, 0);
      ctx.rotate(hp < 0.5 ? -0.05 : 0);
      // two dictionaries lie, one stands
      const tome = (x, y, w, h, c) => {
        celBox(ctx, x, y - h, w, h, 4, c, 5, 3);
        ctx.fillStyle = '#fff6dc';
        ctx.fillRect(x + w - 9, y - h + 5, 7.6, h - 10);
        line(ctx, `M${x + w - 9} ${y - h + 5}L${x + w - 9} ${y - 5}`, 2);
        for (const q of [0.14, 0.3]) line(ctx, `M${x + w * q} ${y - h + 2}L${x + w * q} ${y - 2}`, 3, C.gold);
        star(ctx, x + w * 0.56, y - h / 2, h * 0.27, C.gold, 1.9);
      };
      tome(-42, 0, 80, 24, C.violet);
      tome(-37, -23, 72, 23, C.red);
      reader(ctx, o, -46, (g) => {
        celBox(g, -27, -21, 54, 28, 4, '#3f7f68', 5, 3);
        g.fillStyle = '#fff6dc';
        g.fillRect(-22, -1, 47, 6.4);
        line(g, 'M-22-1L25-1M-20 2.4L24 2.4', 1.6, '#c9b48a');
        for (const x of [-27, 18]) ink(g, `M${x}-21L${x + 9}-21L${x + (x < 0 ? 0 : 9)}-12Z`, C.gold, 1.8);
        star(g, 0, -10, 6.5, C.gold, 1.9);
      });
      at(ctx, 41, 0, 0.13, 1, (g) => {
        celBox(g, -8, -44, 15, 44, 3, C.teal, 4, 2.8);
        line(g, 'M-7-36L6-36M-7-9L6-9', 3, C.gold);
      });
      worn(ctx, 4, -20, hp, 0.9);
    },
    b: (ctx, o) => {
      const { t, k, hp, seed } = o,
        tip = o.off ? 0 : k < 0.14 ? out(k / 0.14) : 1 - ease(clamp((k - 0.25) / 0.35)),
        full = k > 0.55 || k < 0.05,
        cs = [C.red, C.teal, C.yellow, C.blue, C.orange, C.green, C.pink];
      shadow(ctx, 47, 13, 0, 0);
      ctx.rotate(hp < 0.5 ? -0.04 : 0);
      limb(ctx, [34, 0, 30, -60], 6.5, METAL, 2.6);
      limb(ctx, [20, 0, 34, -26], 5, METAL, 2.4);
      who(
        ctx,
        o,
        -24,
        {
          near: [15, -28 + tip * 16],
          far: [20, -24 + tip * 14],
          lean: 0.02 + tip * 0.12,
          mood: tip > 0.3 ? 'happy' : 'focus',
          head: [0, 0, -0.12],
        },
        {},
      );
      // the rope to the shelf
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(-9, -46 + tip * 16);
      ctx.lineTo(-2, -88);
      ctx.stroke();
      ctx.strokeStyle = '#f4e3b8';
      ctx.lineWidth = 2;
      ctx.stroke();
      at(ctx, 30, -60, tip * 0.85, 1, (g) => {
        celBox(g, -38, -36, 7, 38, 2, C.gold, 2.5, 2.6);
        if (full || tip > 0.02) {
          const slide = tip * 7;
          for (let i = 0, x = -30; i < 6; i++) {
            const w = 8 + rnd(seed, i) * 4,
              h = 24 + rnd(seed, i + 9) * 9;
            if (full || k < 0.2) celBox(g, x + slide, -h - 1, w, h, 2, cs[(i + seed) % 7], 2.4, 2.4);
            x += w + 0.4;
          }
        }
        celBox(g, -40, -2, 78, 9, 3, C.gold, 3.5, 2.8);
      });
      oval(ctx, 30, -56, 5, undefined, C.red, 2.4);
      // more books wait below
      for (let i = 0; i < 2; i++) book(ctx, 4 + i * 3, -i * 9, 34, 10, cs[(i + 3) % 7], i);
      if (k < 0.3)
        for (let i = 0; i < 3; i++) at(ctx, 56 + i * 9, -52 + k * 110 - i * 12, k * 7 + i, 1, (g) => book(g, -11, 6, 22, 11, cs[i], 0));
      worn(ctx, 24, -14, hp, 0.7);
    },
  };
})();
