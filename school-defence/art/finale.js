'use strict';

// School Defence — the end of the story: the helicopter with the vaccine (Art.helicopter, the origin in the middle of its
// body, flying to the left like the wind; o: { t, k: how much it sprays 0–1, right: true turns it }) and the medal
// (Art.medal, the origin where the ribbon hangs; o: { t, level: 'easy' | 'medium' | 'hard' }). The pink rain itself is
// Art.rain with { vaccine: true } of art/weather.js. Used by the last day, the ending, the calendar.

(function () {
  const { TAU, INK, C, HEART, dk, lt, ink, cel, inside, line, oval, box, celBox, limb, star, at, num, clamp, figure, BEAT } = Art.kit;

  Art.helicopter = function (ctx, o = {}) {
    const t = num(o.t, 0),
      k = clamp(num(o.k, 0)),
      BODY = 'M-66-14C-66-34-40-46-8-46C26-46 44-32 50-16L118-24C124-24 124-14 118-13L52 6C44 22 26 30-4 30C-44 30-66 10-66-14Z';
    figure(ctx, !!o.right, () => {
      ctx.translate(0, Math.sin(t * 3) * 3);
      ctx.rotate(-0.05 + Math.sin(t * 3 + 1) * 0.02);
      // the spray: under the belly, fans out
      if (k > 0.02)
        for (let i = 0; i < 18; i++) {
          const q = ((((t / BEAT) * 4 + i * 0.382) % 1) + 1) % 1,
            x = -34 + ((i * 7) % 6) * 13;
          ctx.save();
          ctx.globalAlpha *= k * (1 - q);
          oval(ctx, x + (x + 4) * q * 0.9 + q * 16, 50 + q * 62, 3 + q * 3.4, 4 + q * 4, i % 3 ? '#ff9fc8' : '#ffd0e6', 1.8, 0, '#c9467f');
          ctx.restore();
        }
      // the skids and the nozzles
      for (const x of [-34, 18]) limb(ctx, [x, 26, x + 2, 46], 5, '#6f7a99', 2.4);
      limb(ctx, [-60, 40, -52, 47, 34, 47], 5.5, '#6f7a99', 2.6);
      celBox(ctx, -42, 27, 66, 11, 4, C.steel, 3, 2.6);
      for (let i = 0; i < 5; i++) celBox(ctx, -39 + i * 13, 36, 8, 8, 2, '#ff8fc0', 2, 2.2);
      // the tail rotor
      cel(ctx, 'M104-22L112-52L126-52L122-20Z', '#ff8fc0', 4, 2.8);
      at(ctx, 120, -34, t * 21, 1, (g) => {
        g.fillStyle = 'rgba(255,255,255,0.45)';
        g.beginPath();
        g.arc(0, 0, 19, 0, TAU);
        g.fill();
        line(g, 'M-18 0L18 0M0-18L0 18', 3.4);
      });
      oval(ctx, 120, -34, 4, undefined, C.gold, 2);
      cel(ctx, BODY, '#fffaf0', 9, 3);
      inside(ctx, BODY, () => {
        ctx.fillStyle = '#ff8fc0';
        ctx.fillRect(-80, 2, 220, 14);
        line(ctx, 'M-80 2L140 2M-80 16L140 16', 2.2);
      });
      ink(ctx, BODY, null, 3);
      // the cabin: the scientist waves
      const W = 'M-62-16C-60-32-40-41-16-41L-14-4L-58-4C-61-8-62-12-62-16Z';
      ink(ctx, W, '#a8dcee', 0);
      inside(ctx, W, () => {
        const L = {
          skin: C.skins[3],
          hairC: '#eceaf2',
          hair: (g) =>
            cel(g, 'M-19 0C-27-14-14-27 1-25C16-28 26-16 20-6C15-11 10-13 7-17C2-12-6-10-12-10C-13-5-14-2-19 0Z', '#eceaf2', 3, 2.6),
          face: (g) => {
            oval(g, 3, 0, 6.6, 6.6, null, 2.2, 0, '#3f7f8a');
            oval(g, 14, 0, 5.6, 6.4, null, 2.2, 0, '#3f7f8a');
          },
        };
        at(ctx, -36, -14, 0.04 * Math.sin(t * 3), 0.82, (g) => {
          g.scale(-1, 1);
          cel(g, 'M-24 34C-24 18-12 14 0 14C14 14 24 20 24 34Z', '#ffffff', 3, 2.6);
          Art.personHead(g, L, { t, seed: 2, mood: 'happy' });
        });
        const a = Math.sin(t * 9) * 0.3;
        limb(ctx, [-24, 2, -21, -10, -20 + a * 14, -26], 7.5, '#ffffff', 2.4);
        oval(ctx, -20 + a * 14, -28, 4.4, undefined, C.skins[3], 2.2);
      });
      ink(ctx, W, null, 2.8);
      ink(ctx, 'M-54-22C-50-29-42-34-34-36L-42-22Z', 'rgba(255,255,255,0.6)', 0);
      // a big bottle of vaccine for a door
      at(ctx, 14, -16, 0, 1, (g) => {
        const D = 'M-15-15L15-15L15 11C15 17 8 18 0 18C-8 18-15 17-15 11Z';
        ink(g, D, '#eefaff', 0);
        inside(g, D, () => {
          g.fillStyle = '#ff8fc0';
          g.fillRect(-18, -7 + Math.sin(t * 6) * 1.2, 36, 34);
        });
        ink(g, D, null, 2.6);
        celBox(g, -17, -22, 34, 8, 3, C.teal, 2.5, 2.6);
        at(g, 0, 5, 0, 0.75, (h) => ink(h, HEART, '#ffffff', 0));
      });
      // the big rotor
      limb(ctx, [-8, -46, -8, -60], 7, '#6f7a99', 2.6);
      const w = Math.abs(Math.cos(t * 27));
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.beginPath();
      ctx.ellipse(-8, -62, 104, 9, 0, 0, TAU);
      ctx.fill();
      limb(ctx, [-8 - 100 * w, -62, -8 + 100 * w, -62], 6, '#4d4560', 2);
      oval(ctx, -8, -63, 6.5, 5.5, C.gold, 2.6);
    });
  };

  const METALS = { easy: ['#8fd07a', '#4f9a4c'], medium: ['#d9e2ee', '#8fa0b8'], hard: ['#ffc83d', '#c98a1e'] };
  Art.medal = function (ctx, o = {}) {
    const m = METALS[o.level] || METALS.hard,
      t = num(o.t, 0),
      shine = ((((t / BEAT) * 1) % 1) + 1) % 1;
    figure(ctx, false, () => {
      ctx.rotate(Math.sin(t * 3) * 0.04);
      cel(ctx, 'M-20-6L-4-6L7 26L-6 32Z', C.red, 4, 2.8);
      cel(ctx, 'M20-6L4-6L-7 26L6 32Z', C.blue, 4, 2.8);
      line(ctx, 'M-13-5L0 28', 2.6, '#ffd7c9');
      line(ctx, 'M13-5L2 24', 2.6, '#cfe4ff');
      // a cog of a rim, a star, a small smile
      star(ctx, 0, 47, 27, m[0], 3, 0, 0.88, 14);
      oval(ctx, 0, 47, 19.5, undefined, lt(m[0], 0.35), 2.4, 0, m[1]);
      star(ctx, 0, 46, 15.5, m[0], 2.4, 0, 0.52);
      oval(ctx, -3.4, 45, 1.5, 2.1, INK, 0);
      oval(ctx, 3.4, 45, 1.5, 2.1, INK, 0);
      line(ctx, 'M-3.6 50C-1.6 52.4 1.6 52.4 3.6 50', 1.8);
      if (shine < 0.35) at(ctx, 14, 33, shine * 4, Math.sin((shine / 0.35) * Math.PI), (g) => star(g, 0, 0, 9, '#ffffff', 0, 0, 0.3, 4));
    });
  };
})();
