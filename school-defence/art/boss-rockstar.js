'use strict';

// School Defence — the Rock Star, the boss of day 15. `cast`: k 0–0.8 the guitar goes up over the head (the warning: a
// stone now stops the chord), 0.8–1 the chord; flags.playing: plays on while walking (the 4 s of the song).
// After art/bosses.js (Art.bossBase).

(function () {
  const { TAU, INK, C, HEART, dk, lt, ink, cel, inside, line, oval, box, celBox, limb, star, at, clamp, lerp, ease, out, back, num, BEAT } =
    Art.kit;

  // the guitar, a star with a neck along x; the origin where the strumming hand is
  const AXE = 'M-34-22L-15-13L-6-27L2-9L22-6L6 5L10 25L-9 13L-30 24L-22 4Z';
  function guitar(ctx, t, ring) {
    limb(ctx, [8, 0, 74, 0], 8, C.wood2, 2.8);
    for (let i = 0; i < 6; i++) line(ctx, `M${24 + i * 8}-3.4L${24 + i * 8} 3.4`, 1.5, '#f4e3b8');
    cel(ctx, 'M70-7L92-12L97 1L88 9L70 6Z', C.red, 3, 2.8);
    for (const [x, y] of [
      [78, -12],
      [87, -14],
      [80, 11],
      [89, 11],
    ])
      oval(ctx, x, y, 2.6, undefined, C.steel, 1.6);
    cel(ctx, AXE, C.red, 6, 3);
    ctx.save();
    ctx.translate(-5, -1);
    ctx.scale(0.6, 0.6);
    ink(ctx, AXE, C.yellow, 0);
    ctx.restore();
    box(ctx, -12, -6, 6, 12, 2, INK, 0);
    box(ctx, 0, -6, 6, 12, 2, INK, 0);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const y of [-2.4, 0, 2.4]) {
      ctx.moveTo(-18, y);
      ctx.quadraticCurveTo(24, y + (ring ? Math.sin(t * 39 + y) * 3.4 : 0), 74, y * 0.8);
    }
    ctx.stroke();
  }
  Art.guitar = guitar;

  const VEST = Art.bossTorso;
  ZOMBIE_LOOKS.rockstar = (o) => {
    const cured = o.act === 'cured',
      playing = !!(o.flags && o.flags.playing),
      HAIR = '#ff6fa8';
    return Art.bossBase(o, {
      tall: 172,
      crown: 34,
      cloth: '#4a3f63',
      pants: '#57507a',
      shoe: '#8d5fd3',
      sole: '#f3c84a',
      sleeveLen: 1,
      browC: '#c23f7a',
      shoeTop: (ctx) => star(ctx, 1, -4, 3, C.gold, 0),
      back: (ctx, p) => {
        // the fringe of the jacket flies behind
        for (let i = 0; i < 4; i++) limb(ctx, [-17, -34 + i * 9, -27 - Math.sin(p.t * 3 + i) * 3, -27 + i * 9], 4.5, '#6a5b8a', 1.8);
      },
      body: (ctx) => {
        // a shirt with a skull that yawns, the jacket open over it
        ink(ctx, 'M-4-52L-3 8L17 8L20-50Z', '#f1ede2', 2.2);
        at(ctx, 8, -22, 0, 1, (g) => {
          ink(g, 'M-7-4C-8-14 9-14 8-4C8 0 5 1 5 4L-4 4C-4 1-7 0-7-4Z', '#8f86a5', 0);
          oval(g, -2.6, -4, 2.2, undefined, '#f1ede2', 0);
          oval(g, 4, -4, 2.2, undefined, '#f1ede2', 0);
          line(g, 'M-3 1L4 1', 1.6, '#f1ede2');
        });
        ink(ctx, 'M-4-54L-10-38L-3-30L-4-52ZM20-52L25-37L18-30L19-50Z', '#6a5b8a', 2.2);
        for (const [x, y] of [
          [-14, -46],
          [-18, -34],
          [-19, -21],
          [24, -44],
        ])
          star(ctx, x, y, 3.2, '#dfe6f0', 0);
        // the belt
        inside(ctx, VEST, () => {
          ctx.fillStyle = INK;
          ctx.fillRect(-30, -2, 60, 8);
        });
        star(ctx, 7, 2, 6.5, C.gold, 2);
      },
      over: (ctx, p) => {
        // the strap
        if (p.guitar !== 'up') limb(ctx, [15, -49, -6, -22], 4.5, C.gold, 1.9);
      },
      hairBack: (ctx, p) => {
        const w = Math.sin(p.t * 3) * 3;
        limb(ctx, [-14, 2, -26 + w, 14, -22 + w, 31], 12, dk(HAIR, 0.2), 2.6);
      },
      // a quiff like a wave, with a lightning in it
      hair: (ctx, p) => {
        ctx.save();
        ctx.translate(-4, -12);
        ctx.rotate(Math.sin(p.t * 3 + 1) * 0.04);
        cel(
          ctx,
          'M-18 12C-30 0-31-17-20-26C-20-38-4-46 8-42C22-50 42-42 42-28C48-22 42-12 33-14C35-22 28-26 23-22' +
            'C28-12 22-4 10-6C0-6-10 0-18 12Z',
          HAIR,
          6,
          3,
        );
        line(ctx, 'M-14-18C-8-28 4-33 14-30M22-34C28-36 34-33 35-28', 2.4, lt(HAIR, 0.5));
        ink(ctx, 'M6-36L-7-19L1-19L-5-7L11-23L3-23L11-35Z', '#ffe45e', 2);
        ctx.restore();
      },
      // the star painted round one eye, an earring
      cheek: (ctx) => star(ctx, 0, -3, 17, cured ? '#ffd9e6' : '#8d5fd3', 0, 0.1, 0.55),
      face: (ctx) => {
        oval(ctx, -15, 10, 3.4, undefined, C.gold, 1.8);
      },
      pose: (p) => {
        p.guitar = 'hip';
        const strum = Math.sin(p.t * (playing || cured ? 21 : 6));
        const hold = (dy) => {
          p.near = [6 + strum * 2, -14 + strum * 5 + dy];
          p.far = [48, -36 + dy];
          p.nearBend = 1;
          p.farBend = 1;
        };
        if (p.act === 'cast') {
          const up = back(clamp(p.k / 0.28));
          if (p.k < 0.8) {
            p.guitar = 'up';
            p.near = [lerp(4, -10, up), lerp(-14, -98, up)];
            p.far = [lerp(46, 40, up), lerp(-36, -86, up)];
            p.farBend = -1;
            p.lean = -0.1 * up;
            p.eyes = 'wide';
            p.mouth = 'grit';
            p.legs = [
              [20, 0, 0],
              [-16, 0, 0],
            ];
          } else {
            p.guitar = 'play';
            hold(4);
            p.legs = [
              [28, 0, 0],
              [-20, -2, 0.5],
            ];
            p.dy = 9;
            p.lean = -0.24;
            p.eyes = 'happy';
            p.mouth = 'yawn';
            p.head = [-2, 0, -0.22];
          }
        } else if (p.act === 'walk' || p.act === 'charge') {
          hold(0);
          if (playing) {
            p.guitar = 'play';
            p.head[2] += Math.sin(p.t * 12) * 0.16;
            p.mouth = 'yawn';
          }
        } else if (p.act === 'cured') {
          hold(0);
          p.guitar = 'play';
          p.lift = 0;
          p.head[2] = Math.sin(p.t * 6) * 0.12;
          p.legs = [
            [16, 0, 0],
            [-14, 0, Math.max(0, Math.sin(p.t * 6)) * 0.4],
          ];
        } else if (p.act === 'ko') p.guitar = 'lap';
        else if (p.act === 'bang') p.guitar = 'smash';
      },
      last: (ctx, p) => {
        const t = p.t,
          loud = p.guitar === 'play';
        if (p.guitar === 'up') {
          at(ctx, p.near[0], p.near[1], -1.36 + Math.sin(t * 21) * 0.05, 1, (g) => {
            g.translate(-46, 0);
            // it glows and gathers lightning
            g.save();
            g.globalAlpha *= 0.55;
            star(g, 100, 0, 44 + Math.sin(t * 21) * 5, '#fff0a0', 0, t * 3, 0.55, 10);
            g.restore();
            g.translate(92, 0);
            g.scale(-1, 1);
            guitar(g, t, true);
          });
          Art.body.hand(ctx, p.near[0], p.near[1], 'zombie', o.act === 'cured' ? C.skins[0] : C.zskin, 1.55);
          if (p.k > 0.2)
            for (let i = 0; i < 3; i++) {
              const a = -2.5 + i * 0.85;
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 5;
              ctx.beginPath();
              ctx.moveTo(p.near[0] + 5 + Math.cos(a) * 56, p.near[1] - 48 + Math.sin(a) * 50);
              ctx.lineTo(p.near[0] + 5 + Math.cos(a) * 72, p.near[1] - 48 + Math.sin(a) * 66);
              ctx.stroke();
            }
          return;
        }
        if (p.guitar === 'lap') at(ctx, 24, -12, 0.18, 1, (g) => guitar(g, 0));
        else if (p.guitar === 'smash')
          at(ctx, (p.near[0] + p.far[0]) / 2, p.near[1] - 6, -1.1 + (p.near[1] + 60) * 0.022, 1, (g) => {
            g.scale(-1, 1);
            g.translate(-60, 0);
            guitar(g, 0);
          });
        else {
          at(ctx, 8, -13, -0.46, 1, (g) => guitar(g, t, loud));
          Art.body.hand(ctx, p.near[0], p.near[1], cured ? 'round' : 'zombie', L0(o).skin, 1.55);
        }
        if (loud) {
          const cs = ['#ffe45e', '#ff8fc0', '#8fdcff'];
          for (let i = 0; i < 4; i++) {
            const q = ((((t / BEAT) * 3 + i / 4) % 1) + 1) % 1;
            ctx.save();
            ctx.globalAlpha *= Math.sin(q * Math.PI);
            Art.musicNote(ctx, 46 + q * 48, -50 - q * 34 + (i % 2) * 30, cs[i % 3], 1 + q * 0.7, i % 2, Math.sin(q * 6 + i) * 0.4);
            ctx.restore();
          }
        }
        if (cured) at(ctx, 40, -96 + Math.sin(t * 3) * 3, 0.15, 1, (g) => ink(g, HEART, '#ff8fc0', 2.2));
      },
    });
  };
  const L0 = (o) => Art.zombieBase(o);
})();
