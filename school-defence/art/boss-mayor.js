'use strict';

// School Defence — the Mayor, the boss of day 30, in three parts (o.phase):
//   1 a parade float with loudspeakers behind a wall of balloons; flags.balloons: how many are left, 0–8 (default 8)
//   2 on foot with a speech without an end and the microphone he has bitten; `cast`: the speech (all of k)
//   3 dawn: tired, the hat bent; flags.cure 0–1: how far the vaccine has got (the green goes, hearts come)
// `cured`: a kind mayor with the medal. After art/bosses.js; the medal is Art.medal (art/finale.js).

(function () {
  const {
    TAU,
    INK,
    C,
    HEART,
    mix,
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
    rnd,
    BEAT,
  } = Art.kit;
  const BLUE = '#4d5f9e',
    SASH = '#e9505a';

  function mic(ctx) {
    // a piece is bitten off
    limb(ctx, [0, 12, 0, -8], 6, '#4b4560', 2.4);
    const D = 'M-9-13C-10-21-5-23 1-22C0-19 4-19 4-16C7-17 7-13 9.5-13C8-6-8-6-9-13Z';
    cel(ctx, D, '#b8c1d0', 3, 2.6);
    inside(ctx, D, () => line(ctx, 'M-10-20L10-8M-10-12L4-4M-4-24L12-14M10-20L-10-8', 1.5, '#7f8aa0'));
  }

  const COAT = 'M-21 22C-25-6-26-34-17-50C-8-57 14-57 22-49C29-34 28-6 23 22C10 28-8 28-21 22Z';
  ZOMBIE_LOOKS.mayor = (o) => {
    const ph = num(o.phase, 2),
      tired = ph === 3 && o.act !== 'cured',
      cured = o.act === 'cured',
      cure = tired ? clamp(num(o.flags && o.flags.cure, 0)) : 0,
      skin = cured ? C.skins[0] : mix(C.zskin2, C.skins[0], Math.round(cure * 10) / 10);
    return Art.bossBase(o, {
      tall: 182,
      crown: tired ? 14 : 34,
      torso: COAT,
      cloth: BLUE,
      pants: '#59607f',
      shoe: '#3f3550',
      skin,
      spots: cure < 0.5,
      browC: '#d8d3e2',
      // the hair at the sides is white and stands up
      hair: (ctx) => {
        cel(ctx, 'M-19-9C-30-9-33 1-25 4C-27 11-17 13-14 6L-13-9Z', '#eceaf2', 2.5, 2.4);
        cel(ctx, 'M18-12C27-15 31-7 25-4C25 0 20 0 19-4Z', '#eceaf2', 2, 2.2);
        if (tired) line(ctx, 'M-3-23C-6-31 2-33 1-27M5-23C6-30 13-31 11-25', 2.6, '#eceaf2');
      },
      face: (ctx) => {
        // big side whiskers and a monocle
        ink(ctx, 'M9 5C4 2-3 4-8 8C-12 6-14 8-13 12C-8 15 3 13 9 8C14 13 23 14 27 9C27 5 24 5 22 7C19 4 13 2 9 5Z', '#eceaf2', 1.9);
        oval(ctx, 15, -4, 9, 9.4, null, 2.4, 0, C.gold);
        line(ctx, 'M22 2C26 10 24 18 18 22', 1.8, C.gold);
      },
      hat: (ctx, p) => {
        if (cured) return;
        ctx.translate(tired ? -8 : 0, -17);
        ctx.rotate((tired ? -0.42 : 0.1) + Math.sin(p.t * 3) * 0.02);
        const H = tired ? 'M-15 0C-20-10-12-14-18-24C-6-31 12-29 19-23C13-14 21-8 17 0Z' : 'M-15 0L-17-35C-6-39 10-39 20-35L17 0Z';
        cel(ctx, H, '#3b3658', 5, 3);
        inside(ctx, H, () => {
          ctx.fillStyle = C.gold;
          ctx.fillRect(-22, -10, 46, 8);
          line(ctx, 'M-22-10L24-10', 2);
          if (!tired) line(ctx, 'M12-34L10-13', 3.4, '#6f6996');
        });
        ink(ctx, H, null, 3);
        cel(ctx, 'M-27 1C-20-7 18-8 29-1C22 6-18 7-27 1Z', '#3b3658', 2.5, 2.8);
      },
      body: (ctx, p) => {
        ink(ctx, 'M0-54L9-32L20-51Z', C.white, 2.2);
        line(ctx, 'M9-32L10 25', 2.2);
        for (const y of [-18, -5]) oval(ctx, 16, y, 2.4, undefined, C.gold, 1.5);
        if (tired) at(ctx, 10, -40, 0.35, 1, (g) => ink(g, 'M-4-2L4-2L3 4L7 20L1 25L-5 20L-3 4Z', C.red, 2.2));
        else ink(ctx, 'M9-45L0-51L1-39ZM9-45L19-50L18-38Z', C.red, 2);
        // the sash and the chain of office
        inside(ctx, COAT, () => {
          ctx.lineCap = 'butt';
          limb(ctx, tired ? [-20, -30, 0, -2, 30, 16] : [-22, -46, 28, 6], 13, SASH, 2.6, 'butt');
          limb(ctx, tired ? [-20, -30, 0, -2, 30, 16] : [-22, -46, 28, 6], 4.4, C.gold, 0, 'butt');
          ctx.lineCap = 'round';
        });
        const w = Math.sin(p.t * 3) * 1.4;
        for (let i = 0; i < 7; i++) {
          const a = i / 6;
          oval(ctx, lerp(-15, 21, a), -46 + Math.sin(a * Math.PI) * 21 + w * Math.sin(a * Math.PI), 3.3, undefined, C.gold, 1.6);
        }
        at(ctx, 3, -18 + w, 0, 1, (g) => star(g, 0, 0, 8.5, C.gold, 2.2));
        ink(ctx, COAT, null, 3);
      },
      nearHand: (ctx, p) => {
        if (p.act === 'ko' || p.act === 'eat' || tired) return;
        at(ctx, 4, -2, p.act === 'cast' ? 0.1 : -0.3, 1, mic);
      },
      farHand: (ctx, p) => {
        if (p.act === 'ko' || p.act === 'eat' || p.act === 'bang' || tired) return;
        // the speech: page after page after page
        const w = Math.sin(p.t * 3) * 4,
          q = new Path2D(),
          l = p.act === 'cast' ? 78 : 52;
        q.moveTo(-9, -12);
        q.lineTo(14, -14);
        q.bezierCurveTo(16 + w, l * 0.3, 10 - w, l * 0.6, 17 + w, l);
        q.lineTo(-7 + w, l + 2);
        q.bezierCurveTo(-13 - w, l * 0.6, -6 + w, l * 0.3, -9, -12);
        q.closePath();
        cel(ctx, q, C.white, 3, 2.6);
        for (let i = 0; i < l / 10 - 1; i++)
          line(ctx, `M${-3 + Math.sin(i + p.t * 3) * 1.4} ${-4 + i * 10}L${9 - (i % 3) * 3} ${-5 + i * 10}`, 2.2, '#9a8fb0');
      },
      curedNear: (ctx, p) => {
        // the medal for the hero
        at(ctx, 2, 14, Math.sin(p.t * 3) * 0.1, 0.72, (g) => Art.medal(g, { t: p.t }));
      },
      pose: (p) => {
        if (cured) {
          p.lift = 0;
          p.near = [-32, -86];
          return;
        }
        if (p.act === 'walk' && !tired) {
          p.near = [30, -46 + Math.sin(p.w * TAU) * 2];
          p.far = [38, -46];
          p.farBend = 1;
        } else if (p.act === 'cast') {
          const q = back(clamp(p.k / 0.15)),
            s = Math.sin(p.t * 12);
          p.near = [lerp(30, 33, q), lerp(-46, -62, q) + s * 1.2];
          p.nearBend = 1;
          p.far = [lerp(38, 52, q), lerp(-46, -92, q) + s * 2];
          p.lean = -0.13 * q;
          p.eyes = 'wide';
          p.mouth = s > -0.2 ? 'yawn' : 'grit';
          p.head = [0, s, -0.08];
          p.speech = q;
        } else if (tired) {
          p.lean += 0.1;
          p.sleepy = 1;
          if (p.act === 'walk') {
            p.near = [6 + Math.sin(p.w * TAU) * 6, 8];
            p.far = [30 - Math.sin(p.w * TAU) * 6, 6];
            p.head = [4, 3, 0.16];
            p.mouth = cure > 0.6 ? 'smile' : 'yawn';
            if (cure > 0.6) p.eyes = 'sleepy';
          }
        }
      },
      last: (ctx, p) => {
        if (p.speech) speech(ctx, p.t, 62, -104, p.speech);
        if (tired)
          for (let i = 0; i < Math.round(cure * 6); i++) {
            const q = ((((p.t / BEAT) * 1 + i / 6) % 1) + 1) % 1;
            ctx.save();
            ctx.globalAlpha *= Math.sin(q * Math.PI);
            at(ctx, -26 + i * 13 + Math.sin(q * 6 + i) * 5, -40 - q * 70, 0, 0.7 + (i % 2) * 0.3, (g) =>
              ink(g, HEART, i % 2 ? '#ff8fc0' : '#ffc0dc', 2.2),
            );
            ctx.restore();
          }
      },
    });
  };
  // a bubble full of words nobody understands, and the waves of the loudspeaker
  function speech(ctx, t, x, y, q) {
    for (let i = 0; i < 3; i++) {
      const v = ((((t / BEAT) * 3 + i / 3) % 1) + 1) % 1;
      ctx.save();
      ctx.globalAlpha *= Math.sin(v * Math.PI) * q;
      for (const [c, w] of [
        [INK, 7.5],
        ['#ffe45e', 4],
      ]) {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.ellipse(x - 14 + v * 22, y + 16, 8 + v * 8, 18 + v * 18, 0, -1.1, 1.1);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // ---- part 1: the float ----
  const LAYOUT = [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
    [0, 2],
    [1, 2],
    [0.5, 3],
    [1.3, 2.9],
  ];
  const COLOURS = [C.red, C.yellow, '#4fa8f0', '#ff8fc0', '#5fc97a', '#9a78dc', C.orange, '#4fc7bd'];
  function balloon(ctx, x, y, r, c, w) {
    at(ctx, x, y, w * 0.05, r / 20, (g) => {
      ink(g, 'M-4 25L0 19L4 25Z', c, 2.2);
      cel(g, 'M0 21C-18 17-23 2-19-9C-13-23 13-23 19-9C23 2 18 17 0 21Z', c, 6, 2.8);
      ink(g, 'M7-14C12-12 15-7 14-2C10-4 7-8 7-14Z', '#fffdf4', 0);
    });
  }
  function wall(g, n, t) {
    for (let i = 0; i < n; i++) {
      const [cx, cy] = LAYOUT[i],
        wob = Math.sin(t * 3 + i * 1.3) * 2;
      balloon(g, 84 + cx * 32 + wob + (cy % 2) * 6, -30 - cy * 36 + wob * 0.4, 21, COLOURS[i], wob);
    }
  }
  Art.mayorBalloons = wall; // the wall alone, for the night: (ctx, how many, t)
  function speaker(ctx, x, y, s, beat) {
    at(ctx, x, y, 0, s, (g) => {
      celBox(g, -20, -50, 40, 50, 4, '#4b4560', 5, 3);
      for (const [yy, r] of [
        [-35, 9],
        [-15, 13],
      ]) {
        oval(g, 0, yy, r * (1 + beat * 0.1), undefined, '#8a85a8', 2.6);
        oval(g, 0, yy, r * 0.45 * (1 + beat * 0.3), undefined, INK, 0);
      }
    });
  }
  Art.zombieDraw.mayor = (ctx, o) => {
    const ph = num(o.phase, 1);
    if (ph !== 1) return Art.zombieBiped(ctx, ZOMBIE_LOOKS.mayor({ ...o, phase: ph }), o);
    const t = num(o.t, 0),
      act = o.act || 'walk',
      k = clamp(num(o.k, 0)),
      w = num(o.walk, 0),
      f = o.flags || {},
      n = Math.max(0, Math.min(8, Math.round(num(f.balloons, 8)))),
      ko = act === 'ko',
      cured = act === 'cured',
      loud = act === 'cast',
      fade = o.solid ? 1 : ko ? 1 - clamp((k - 0.72) / 0.28) : cured ? 1 - clamp((k - 0.85) / 0.15) : 1,
      go = act === 'walk' || act === 'charge',
      beat = loud ? Math.abs(Math.sin(t * 12)) : Math.abs(Math.sin(t * 3)) * 0.35,
      shake = act === 'stumble' || act === 'stun' ? Math.sin(t * 30) * 3 : 0;
    if (!o.noShadow) shadow(ctx, 122, 23, -4, 0, 0.22 * fade);
    layer(ctx, [-160, -265, 330, 290], fade, num(o.hurt, 0), (g) => {
      g.save();
      g.translate(shake, go ? -Math.abs(Math.sin(w * TAU * 2)) * 2 : 0);
      // loudspeakers at the back
      speaker(g, -86, -108, 1, beat);
      speaker(g, -86, -58, 1.12, beat);
      speaker(g, -46, -58, 0.86, beat);
      // a banner on two poles over it all
      for (const x of [-60, 52]) limb(g, [x, -60, x, -214], 5, C.gold, 2.4);
      const sag = Math.sin(t * 3) * 2,
        B = new Path2D();
      B.moveTo(-62, -214);
      B.quadraticCurveTo(-4, -202 + sag, 54, -214);
      B.lineTo(54, -190);
      B.quadraticCurveTo(-4, -178 + sag, -62, -190);
      B.closePath();
      cel(g, B, C.white, 4, 2.8);
      for (let i = 0; i < 5; i++)
        at(g, -42 + i * 19, -198 + Math.sin(((i + 0.8) / 5.6) * Math.PI) * 5.6 + sag * 0.5, 0, 1, (h) =>
          i % 2 ? ink(h, 'M0 6C-4 3-7 1-7-3C-7-6-2-7 0-4C2-7 7-6 7-3C7 1 4 3 0 6Z', SASH, 0) : star(h, 0, 0, 6.5, BLUE, 0),
        );
      // the mayor behind the desk
      const q = {
        ...o,
        t,
        phase: 2,
        act: ko ? 'ko' : cured ? 'cured' : loud ? 'cast' : act === 'stumble' || act === 'stun' ? act : 'stand',
        flags: {},
        hurt: 0,
        solid: true,
        noShadow: true,
        y: 0,
      };
      if (q.act === 'stand') q.act = 'walk';
      q.walk = 0.1 + Math.sin(t * 3) * 0.03;
      at(g, -6, ko ? -56 : -62, 0, 0.84, () => Art.zombieBiped(g, ZOMBIE_LOOKS.mayor(q), q));
      cel(g, 'M-34-56L-30-98L24-98L28-56Z', C.wood, 5, 3);
      celBox(g, -36, -104, 66, 10, 3, C.gold, 3, 2.8);
      star(g, -3, -78, 10, C.gold, 2.2);
      // ---- the platform and its skirt ----
      const S =
        'M-116-60L108-60L108-18C101-10 94-10 87-18C80-10 72-10 65-18C58-10 50-10 43-18C36-10 28-10 21-18C14-10 6-10-1-18' +
        'C-8-10-16-10-23-18C-30-10-38-10-45-18C-52-10-60-10-67-18C-74-10-82-10-89-18C-96-10-108-10-116-18Z';
      for (const x of [-80, -8, 72]) {
        oval(g, x, -12, 12, 12, '#4d4560', 3);
        at(g, x, -12, w * TAU * 1.5, 1, (h) => {
          oval(h, 0, 0, 6, 6, '#cfd6e2', 2);
          line(h, 'M-5 0L5 0M0-5L0 5', 1.6);
        });
      }
      cel(g, S, BLUE, 6, 3);
      inside(g, S, () => {
        for (let i = 0; i < 6; i++) ink(g, `M${-112 + i * 40}-62L${-92 + i * 40}-34L${-72 + i * 40}-62Z`, i % 2 ? C.white : C.yellow, 2);
      });
      ink(g, S, null, 3);
      celBox(g, -120, -66, 232, 10, 4, C.gold, 3.5, 3);
      for (let i = 0; i < 9; i++)
        oval(g, -106 + i * 26, -61, 3, undefined, (Math.floor(((((t / BEAT) * 6) % 6) + 6) % 6) + i) % 3 === 0 ? '#ffffff' : C.orange, 1.4);
      g.restore();
      // ---- the wall of balloons in front ----
      wall(g, n, t);
      if (n < 8 && n > 0) line(g, 'M96-10L92-1', 2.2, C.red);
      if (loud)
        for (const [x, y] of [
          [-112, -140],
          [-112, -90],
        ])
          for (let i = 0; i < 3; i++) {
            const v = ((((t / BEAT) * 3 + i / 3) % 1) + 1) % 1;
            g.save();
            g.globalAlpha *= Math.sin(v * Math.PI);
            g.strokeStyle = '#ffffff';
            g.lineWidth = 5;
            g.beginPath();
            g.arc(x + 4, y, 10 + v * 26, Math.PI - 0.8, Math.PI + 0.8);
            g.stroke();
            g.restore();
          }
      if (cured) at(g, 0, -180, 0, 1, () => Art.zoneDraw.confetti(g, { k: 0.25 + 0.35 * (((((t / BEAT) * 1) % 1) + 1) % 1), r: 1.1 }));
      if (ko)
        for (let i = 0; i < 3; i++) {
          const v = ((((t / BEAT) * 1 + i / 3) % 1) + 1) % 1;
          puff(g, -96 + i * 6, -160 - v * 40, 7 + v * 11, 0.8 * (1 - v), '#efe8f4');
        }
    });
  };
})();
