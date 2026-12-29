'use strict';

// School Defence — the Circus, the boss of day 25: the Ringmaster beside his cannon (drawn together, facing right).
// `cast`: k 0–0.7 the fuse burns and the cannon swells (the warning), at 0.7 it fires (the flying one is a walker with
// look 'cannon' and act 'fly'); flags.empty: nobody sits in the barrel. The artists are in art/zombies-late.js.
// After art/bosses.js.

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
    BEAT,
  } = Art.kit;

  const COAT = 'M-22 24C-24-4-27-32-18-50C-8-57 14-57 23-49C31-32 27-14 24 2L12 2L6-6C2 6-6 18-22 24Z';
  ZOMBIE_LOOKS.circus = (o) => {
    const cured = o.act === 'cured';
    return Art.bossBase(o, {
      tall: 178,
      crown: 34,
      torso: COAT,
      cloth: '#d9434a',
      pants: '#f4efe4',
      shoe: '#3f3550',
      browC: '#2f2a40',
      shoeTop: (ctx) => celBox(ctx, -7, -21, 12, 15, 2, '#3f3550', 2.5, 2.2),
      body: (ctx) => {
        // the white shirt, the waistcoat, the golden frogs
        ink(ctx, 'M-1-54L8-30L20-51Z', C.white, 2.2);
        ink(ctx, 'M2-30L18-34L22-3L12 2L6-6L0-2Z', C.gold, 2.2);
        for (const y of [-24, -14]) oval(ctx, 11, y, 1.9, undefined, INK, 0);
        ink(ctx, 'M9-45L-1-52L0-39ZM9-45L20-51L19-38Z', '#3f3550', 2);
        for (const y of [-34, -23, -12]) limb(ctx, [-15, y, -4, y + 2], 4.4, C.gold, 1.7);
        line(ctx, 'M-19 20C-8 16-2 6 2-5', 3, C.gold);
      },
      over: (ctx) => {
        for (const [x, y] of [
          [-15, -47],
          [22, -47],
        ]) {
          cel(ctx, `M${x - 9} ${y}C${x - 8} ${y - 9} ${x + 8} ${y - 9} ${x + 9} ${y}Z`, C.gold, 2.5, 2.2);
          line(ctx, `M${x - 6} ${y + 1}L${x - 6} ${y + 5}M${x} ${y + 1}L${x} ${y + 6}M${x + 6} ${y + 1}L${x + 6} ${y + 5}`, 2.4, C.gold);
        }
      },
      hair: (ctx) => cel(ctx, 'M-20-8C-27 0-25 9-18 10C-14 6-13 0-13-6Z', '#2f2a40', 2, 2.4),
      // the moustache is waxed and has its own opinion
      face: (ctx, p) => {
        const u = Math.sin(p.t * 3) * 0.08;
        for (const s of [-1, 1])
          at(ctx, 9, 6, u * s, 1, (g) => {
            g.scale(s, 1);
            ink(g, 'M0-1C6-3 12 1 16 4C21 7 25 2 22-3C27 0 27 9 20 10C12 11 5 7 0 3Z', '#2f2a40', 1.8);
          });
      },
      hat: (ctx, p) => {
        ctx.translate(0, -17);
        ctx.rotate(-0.12 + Math.sin(p.t * 3) * 0.02);
        cel(ctx, 'M-15 0L-18-31C-6-36 10-36 21-31L17 0Z', '#3f3550', 5, 3);
        inside(ctx, 'M-15 0L-18-31C-6-36 10-36 21-31L17 0Z', () => {
          ctx.fillStyle = '#d9434a';
          ctx.fillRect(-20, -11, 44, 9);
          line(ctx, 'M-20-11L24-11', 2);
        });
        ink(ctx, 'M-15 0L-18-31C-6-36 10-36 21-31L17 0Z', null, 3);
        star(ctx, 2, -20, 6.5, C.gold, 1.8);
        cel(ctx, 'M-27 1C-20-7 18-8 29-1C22 6-18 7-27 1Z', '#3f3550', 2.5, 2.8);
      },
      nearHand: (ctx, p) => {
        if (p.act === 'ko' || p.act === 'eat') return;
        // the stick with a golden ball
        at(ctx, 2, 0, p.act === 'cast' ? -0.35 : 0.5, 1, (g) => {
          limb(g, [0, 20, 0, -34], 4.6, '#3f3550', 2.2);
          oval(g, 0, -37, 5.5, undefined, C.gold, 2.2);
        });
      },
      curedNear: (ctx) => {
        // a bunch of paper flowers out of the sleeve
        limb(ctx, [0, 6, 0, -14], 4, '#5a9f45', 1.9);
        for (const [x, y, c] of [
          [-8, -18, C.red],
          [8, -18, C.yellow],
          [0, -26, '#8fb8ff'],
        ]) {
          oval(ctx, x, y, 8, undefined, c, 2.3);
          oval(ctx, x, y, 2.8, undefined, '#fff6dc', 1.3);
        }
      },
      pose: (p) => {
        if (p.act === 'walk') {
          p.near = [36, -34 + Math.sin(p.w * TAU) * 3];
          p.far = [36, -8];
        }
        if (cured) p.lift = 0;
      },
    });
  };

  // ---- the cannon: the origin on the ground under its axle; load: who looks out ----
  const TUBE = 'M-34-20C-48-14-48 14-34 20L52 27C57 18 57-18 52-27Z';
  function cannon(ctx, o, k, fire, boom) {
    const { t } = o,
      swell = fire > 0 && !boom ? 1 + fire * 0.07 + Math.sin(t * 24) * 0.02 * fire : 1,
      kick = boom ? (1 - boom) * 16 : 0;
    at(ctx, 0, -44, -0.62, 1, (g) => {
      g.translate(-kick, 0);
      // the one who is next: only a helmet and very worried eyes
      if (!boom && !(o.flags && o.flags.empty) && o.act !== 'ko') {
        at(g, 60 + Math.sin(t * 3) * 1.5, -1, 0.62, 0.92, (h) => {
          const L = Art.CIRCUS.cannon({ seed: 2, act: o.act === 'cured' ? 'cured' : 'walk' });
          L.head(h, {
            t,
            seed: 2,
            eyes: o.act === 'cured' ? 'happy' : 'wide',
            mouth: o.act === 'cured' ? 'smile' : fire > 0 ? 'grit' : 'o',
          });
        });
      }
      g.save();
      g.scale(boom ? 1 - (1 - boom) * 0.12 : 1, swell);
      cel(g, TUBE, '#4a63c0', 9, 3);
      inside(g, TUBE, () => {
        for (const [x, y, r] of [
          [-28, 6, 5],
          [-14, -9, 6.5],
          [2, 8, 6],
          [18, -9, 6],
          [33, 6, 7],
        ])
          star(g, x, y, r, '#ffe27a', 0, x);
      });
      ink(g, TUBE, null, 3);
      celBox(g, 44, -31, 12, 62, 5, '#d9434a', 5, 3);
      celBox(g, -14, -23.5, 8, 47, 3, C.gold, 3, 2.6);
      g.restore();
      // the fuse
      if (o.act !== 'ko' && o.act !== 'cured' && !boom) {
        const l = 26 - fire * 21;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 5;
        const p = new Path2D();
        p.moveTo(-32, -19);
        p.quadraticCurveTo(-37, -19 - l * 0.8, -44, -19 - l);
        ctx.stroke(p);
        ctx.strokeStyle = '#f4e3b8';
        ctx.lineWidth = 2.2;
        ctx.stroke(p);
        if (fire > 0) {
          star(ctx, -44, -20 - l, 13 + Math.sin(t * 30) * 3, '#ffb03a', 2.2, t * 6, 0.45, 7);
          star(ctx, -44, -20 - l, 6, '#ffffff', 0, -t * 6, 0.5, 6);
        }
      }
    });
    cel(ctx, 'M-32-12L-15-46L15-46L34-12Z', '#f4efe4', 6, 3);
    line(ctx, 'M-18-38L-24-13M0-44L0-13M17-38L25-13', 5, '#d9434a');
    ink(ctx, 'M-32-12L-15-46L15-46L34-12Z', null, 3);
    celBox(ctx, -40, -17, 80, 9, 3, C.gold, 3, 2.8);
    for (const x of [-26, 27]) {
      oval(ctx, x, -12, 13, 13, '#d9434a', 3);
      oval(ctx, x, -12, 7.5, 7.5, '#f4efe4', 2.2);
      star(ctx, x, -12, 6, C.gold, 1.4);
    }
    if (boom > 0 && boom < 0.95) {
      const q = boom;
      at(ctx, 62, -92, 0, 1, (g) => {
        g.save();
        g.globalAlpha *= 1 - q;
        star(g, 0, 0, 30 + q * 44, '#ffb03a', 3.5, q, 0.6, 11);
        star(g, 0, 0, 18 + q * 26, '#fff3b0', 0, -q, 0.6, 9);
        g.restore();
        for (let i = 0; i < 4; i++) puff(g, Math.cos(i * 1.6) * (16 + q * 44), Math.sin(i * 1.6) * (12 + q * 34), 12 + q * 6, 1 - q);
      });
      at(ctx, 70, -96, 0.5, 0.8, (g) => Art.zoneDraw.confetti(g, { k: 0.12 + q * 0.6, r: 0.9 }));
    }
  }
  Art.circusCannon = cannon;

  Art.zombieDraw.circus = (ctx, o) => {
    const act = o.act || 'walk',
      k = clamp(num(o.k, 0)),
      hurt = num(o.hurt, 0),
      t = num(o.t, 0),
      q = { ...o, t, act },
      fade = o.solid ? 1 : act === 'ko' ? 1 - clamp((k - 0.72) / 0.28) : act === 'cured' ? 1 - clamp((k - 0.85) / 0.15) : 1,
      fire = act === 'cast' ? clamp(k / 0.7) : 0,
      boom = act === 'cast' && k >= 0.7 ? (k - 0.7) / 0.3 + 0.001 : 0;
    if (!o.noShadow) {
      shadow(ctx, 54, 14, 40, 0, 0.2 * fade);
      shadow(ctx, 34, 10, -62, 0, 0.2 * fade);
    }
    layer(ctx, [-150, -260, 320, 280], fade, hurt, (g) => {
      at(g, -58, 0, 0, 1, () =>
        Art.zombieBiped(g, ZOMBIE_LOOKS.circus(q), { ...q, hurt: 0, solid: true, noShadow: true, y: 0, flags: q.flags }),
      );
      at(g, 46, 0, 0, 1, () => cannon(g, q, k, fire, boom));
      if (act === 'cured')
        at(g, 74, -150, 0, 0.8, () => Art.zoneDraw.confetti(g, { k: 0.2 + 0.4 * (((((t / BEAT) * 1) % 1) + 1) % 1), r: 1 }));
    });
  };
})();
