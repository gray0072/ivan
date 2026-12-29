'use strict';

// School Defence — the bosses: the Strongman (a biped of art/body.js with the moves of art/zombie-moves.js) and the
// School Bus (drawn whole). After art/zombie-moves.js. The other four have a file each: art/boss-rockstar.js, -digger.js,
// -circus.js, -mayor.js; those on two legs begin with Art.bossBase of this file.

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
    figure,
    clamp,
    lerp,
    num,
    out,
    at,
    rnd,
    BEAT,
  } = Art.kit;
  const MOUSTACHE =
    'M9 5C4 2-2 4-6 9C-9 12-13 10-12 6C-16 11-11 17-5 14C1 12 5 9 9 8.5C13 9 17 12 22 13C28 14 31 8 27 5C28 9 24 11 22 8.5' +
    'C18 4 13 2 9 5Z';

  // ---- the Strongman: a circus singlet, a curled moustache, bunny slippers; `cast` throws the dumbbell at k 0.72 ----
  const CHEST = 'M-26 8C-31-8-47-38-46-58C-40-76-16-80 2-77C24-80 46-76 50-58C50-38 34-8 29 8C12 14-12 14-26 8Z';
  const SINGLET =
    'M-29 9C-32-6-40-22-42-36C-28-36-22-48-20-80L-9-80C-6-54 14-54 18-80L29-80C30-48 36-38 47-36C44-20 34-6 31 9C12 16-12 16-29 9Z';
  function dumbbell(ctx) {
    limb(ctx, [-26, 0, 26, 0], 9, C.steel, 2.8);
    for (const d of [-1, 1]) {
      celBox(ctx, d * 33 - 6, -20, 12, 40, 4, '#6f6a8a', 4);
      celBox(ctx, d * 43 - 5, -15, 10, 30, 4, '#8a85a8', 3.5);
    }
  }
  ZOMBIE_LOOKS.strongman = (o) =>
    Art.zombieBase(o, {
      tall: 172,
      leg: 37,
      legW: 21,
      hip: 15,
      torso: CHEST,
      shade: 9,
      cloth: C.zskin,
      skin: o.act === 'cured' ? C.skins[1] : C.zskin,
      pants: '#4d5a86',
      shoe: '#ff9db4',
      sole: '#ffd3dd',
      shoeS: 1.6,
      armW: 22,
      arm: [30, 29],
      sleeveLen: 0,
      near: [-36, -56],
      far: [38, -57],
      neck: [16, -88],
      headS: 1.22,
      handS: 2,
      reach: [44, -22],
      stride: 14,
      lift: 8,
      drag: 0.6,
      browC: '#3f3040',
      shoeTop: (ctx) => {
        ink(ctx, 'M-3-7C-11-13-11-20-6-19C-1-18 1-12 1-8Z', '#ffb9c9', 1.7);
        ink(ctx, 'M2-8C-1-16 3-22 7-19C10-16 7-11 5-7Z', '#ffb9c9', 1.7);
        oval(ctx, 7, -4.6, 0.9, undefined, INK, 0);
      },
      body: (ctx) => {
        if (o.act === 'cured') cel(ctx, CHEST, C.skins[1], 9);
        inside(ctx, CHEST, () => {
          cel(ctx, SINGLET, '#f0b84a', 8, 2.8);
          inside(ctx, SINGLET, () => {
            for (const [x, y, r] of [
              [-27, -24, 5],
              [-14, -40, 4],
              [-12, -12, 5],
              [4, -28, 5.5],
              [20, -44, 4],
              [24, -20, 5.5],
              [10, -8, 4.5],
              [36, -30, 4],
              [-22, -58, 3.5],
              [23, -64, 3.5],
              [-28, -4, 4],
            ]) {
              oval(ctx, x, y, r, r * 0.8, '#b5703a', 0, 0.4);
              oval(ctx, x + 1, y - 0.5, r * 0.45, r * 0.35, '#f0b84a', 0);
            }
          });
        });
        ink(ctx, CHEST, null, 3);
        line(ctx, 'M-6-50C-2-44 10-44 15-50', 2.2, dk(C.zskin, 0.35));
        ctx.save();
        ctx.beginPath();
        ctx.rect(-34, -4, 70, 12);
        ctx.clip();
        inside(ctx, CHEST, () => {
          ctx.fillStyle = C.red;
          ctx.fillRect(-40, -4, 90, 12);
        });
        ctx.restore();
        line(ctx, 'M-28-4C-10 1 14 1 31-4M-26 8C-10 13 14 13 29 8', 2.4);
        celBox(ctx, -2, -6, 17, 16, 3, C.gold, 3, 2.6);
        star(ctx, 6.5, 2, 5, '#ffffff', 0);
      },
      hair: (ctx) => {
        line(ctx, 'M2-23C0-31 9-34 12-29C13-25 8-24 8-27', 2.6, '#3f3040');
        ink(ctx, 'M-20-6C-21 0-18 3-14 0L-13-10Z', '#3f3040', 2);
      },
      face: (ctx, p) => {
        const u = Math.sin(p.t * 3) * 0.6;
        ink(ctx, MOUSTACHE, '#3f3040', 1.8);
        line(ctx, 'M0 0', 0);
        if (u > 2) return;
      },
      nearHand: (ctx, p) => {
        if (p.act === 'ko' || p.act === 'cured' || p.act === 'eat' || (p.act === 'cast' && p.k > 0.72)) return;
        ctx.rotate(p.act === 'cast' ? -0.1 : 0.12);
        ctx.translate(2, 4);
        dumbbell(ctx);
      },
      // cured: he lifts a pupil instead of the dumbbell, both are glad
      curedNear: (ctx, p) => {
        const a = Math.sin(p.t * 6);
        ctx.translate(0, -7);
        ctx.scale(-0.92, 0.92);
        Art.worker(ctx, 4, { t: p.t, mood: 'happy', near: [-15, -48 - a * 3], far: [17, -48 + a * 3], lean: a * 0.05, noShadow: true });
      },
      over: (ctx, p) => {
        if (p.act === 'cast' && p.k < 0.72)
          for (let i = 0; i < 3; i++) {
            const a = -2.1 + i * 0.55;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(16 + Math.cos(a) * 44, -92 + Math.sin(a) * 44);
            ctx.lineTo(16 + Math.cos(a) * 54, -92 + Math.sin(a) * 54);
            ctx.stroke();
          }
      },
    });

  // ---- the School Bus: 230 long, 150 high, the front is the face; flags.door: 0–1 how far the door is open ----
  const BODY =
    'M-116-26L-116-116C-116-136-108-143-90-143L58-143C74-143 80-136 83-122L88-86L108-82C118-80 121-74 121-64L121-26' +
    'C121-19 118-16 111-16L-106-16C-113-16-116-19-116-26Z';
  const HEADS = [
    ['granny', 3],
    ['chef', 8],
    ['sleeper', 5],
  ];
  Art.zombieDraw.bus = (ctx, o) => {
    const t = num(o.t, 0),
      act = o.act || 'walk',
      k = clamp(num(o.k, 0)),
      w = num(o.walk, 0),
      hurt = num(o.hurt, 0),
      go = act === 'walk' || act === 'charge',
      cured = act === 'cured',
      ko = act === 'ko';
    const fade = (ko || cured) && !o.solid ? 1 - clamp((k - (cured ? 0.85 : 0.72)) / (cured ? 0.15 : 0.28)) : 1,
      honk = act === 'cast' ? Math.abs(Math.sin(k * Math.PI * 5)) : 0,
      shake = act === 'stumble' || act === 'stun' ? Math.sin(t * 30) * 3 : 0;
    const hop = go ? Math.abs(Math.sin(w * TAU * 2)) * 3 : cured ? Math.abs(Math.sin(t * 6)) * 5 : Math.sin(t * 24) * 0.7,
      door = cured ? 1 : clamp(num(o.flags && o.flags.door, 0)),
      sink = ko ? out(clamp(k * 3)) * 9 : 0;
    if (!o.noShadow) shadow(ctx, 124, 24, -6, 0, 0.22 * fade);
    layer(ctx, [-150, -215, 310, 235], fade, hurt, (g) => {
      const wheel = (x) => {
        g.save();
        g.translate(x, -20 + sink * 0.6);
        if (sink) g.scale(1.08, 0.82);
        oval(g, 0, 0, 21, 21, '#4d4560', 3);
        oval(g, 0, 0, 11, 11, '#cfd6e2', 2.6);
        g.rotate(w * TAU * 1.5);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU;
          oval(g, Math.cos(a) * 6, Math.sin(a) * 6, 1.5, undefined, INK, 0);
        }
        g.restore();
      };
      g.save();
      g.translate(shake, -hop + sink);
      g.rotate(act === 'bang' ? Math.sin(t * 9) * 0.02 + 0.02 : ko ? 0.03 : 0);
      g.scale(1 + honk * 0.03, 1 - honk * 0.04);
      // the exhaust and the body
      if (go)
        for (let i = 0; i < 3; i++) {
          const a = ((t / Art.kit.BEAT) * 2 + i / 3) % 1;
          puff(g, -122 - a * 22, -24 - a * 18, 5 + a * 8, 0.8 * (1 - a), '#e6dfee');
        }
      limb(g, [-108, -20, -124, -20], 7, '#8b88a0', 2.6);
      cel(g, BODY, '#ffc53a', 9);
      inside(g, BODY, () => {
        g.fillStyle = INK;
        g.fillRect(-120, -72, 208, 4);
        g.fillRect(-120, -60, 208, 4);
        g.fillStyle = '#fff0bd';
        g.fillRect(-120, -143, 205, 9);
      });
      // the windows with passengers
      for (let i = 0; i < 3; i++) {
        const x = -104 + i * 41;
        box(g, x, -126, 35, 43, 6, '#5d7f9c', 2.8);
        g.save();
        g.beginPath();
        g.roundRect(x, -126, 35, 43, 6);
        g.clip();
        const L = Art.TOWN[HEADS[i][0]]({ seed: HEADS[i][1], act: cured ? 'cured' : 'walk' });
        L.spots = false;
        g.translate(x + 15, -99 + Math.sin(t * 3 + i * 2) * 1.5 + (i === 0 ? 3 : 0));
        g.rotate(Math.sin(t * 3 + i) * 0.07 - (i === 2 ? 0.25 : 0));
        g.scale(0.72, 0.72);
        L.head(g, {
          t,
          seed: HEADS[i][1],
          eyes: cured ? 'happy' : ko ? 'shut' : i === 2 ? 'shut' : 'sleepy',
          mouth: cured ? 'smile' : i === 2 ? 'yawn' : 'slack',
        });
        g.restore();
        box(g, x, -126, 35, 43, 6, null, 2.8);
      }
      // the door
      const dx = 24;
      box(g, dx - 2, -126, 28, 108, 4, '#5a3f5c', 2.8);
      if (door < 0.98) {
        for (const s of [0, 1]) {
          const ww = 13 * (1 - door * 0.75),
            x = s ? dx + 25 - ww : dx - 1;
          celBox(g, x, -125, ww, 106, 2, '#e08f35', 2.5, 2.4);
          box(g, x + 2.5, -118, Math.max(1, ww - 5), 48, 2, '#a8dcee', 1.8);
        }
      }
      // the driver behind the windscreen
      ink(g, 'M57-128L70-128C74-128 75-125 76-120L82-86L57-86Z', '#a8dcee', 2.8);
      g.save();
      g.clip(Art.kit.P('M57-128L70-128C74-128 75-125 76-120L82-86L57-86Z'));
      g.translate(63, -96 + (honk ? -3 * honk : 0));
      g.scale(0.62, 0.62);
      const Q = Art.TOWN.postman({ seed: 6, act: cured ? 'cured' : 'walk' });
      Q.spots = false;
      Q.hat = (c) => {
        cel(c, 'M-21-10C-25-24-12-31 1-30C15-31 25-24 22-10C10-14-10-14-21-10Z', '#4d5a86', 3, 2.8);
        ink(c, 'M3-12C14-15 24-12 29-6C20-4 10-6 3-12Z', INK, 2.4);
      };
      Q.head(g, {
        t,
        seed: 6,
        eyes: cured ? 'happy' : ko ? 'shut' : honk ? 'wide' : 'sleepy',
        mouth: cured ? 'smile' : honk ? 'o' : 'slack',
      });
      g.restore();
      ink(g, 'M57-128L70-128C74-128 75-125 76-120L82-86L57-86Z', null, 2.8);
      // the face: a headlight with a heavy lid, a bumper mouth with a tongue
      const lid = ko ? 1 : cured || act === 'cast' || act === 'stumble' ? 0 : ((t / BEAT) * 1) % 1 > 0.94 ? 1 : 0.48;
      Art.zface.eye(g, 104, -62, 12.5, lid, [0.8, 0.2], '#f0a92e', act === 'stun' ? 'dizzy' : 'sleepy');
      box(g, 80, -44, 45, 9, 4, '#b8c4d4', 2.6);
      if (cured) {
        // washed and kind: a wide smile, a rosy cheek, no tongue
        ink(g, 'M84-37C94-31 112-31 121-38C121-24 114-17 103-17C92-17 85-25 84-37Z', C.zmouth, 2.6);
        ink(g, 'M88-34C96-30 110-30 118-34L116-28C108-25 98-25 90-28Z', '#ffffff', 0);
        oval(g, 90, -47, 7, 4.5, '#ff8fae', 0);
      } else {
        ink(g, 'M88-35L120-35C120-26 114-22 104-22C94-22 88-27 88-35Z', C.zmouth, 2.6);
        ink(g, 'M92-34L98-34L97-29L93-29Z', C.tooth, 0);
        g.save();
        g.translate(110, -29);
        g.rotate(Math.sin(t * 3) * 0.1);
        ink(g, 'M-6-1C-6-4 6-4 6-1L6 10C6 17-6 17-6 10Z', C.tongue, 2.4);
        line(g, 'M0 0L0 9', 1.7, dk(C.tongue, 0.4));
        g.restore();
      }
      // the sign on the roof, the lamps, the stop arm
      celBox(g, -46, -156, 62, 17, 5, '#ffffff', 3, 2.8);
      line(g, 'M-36-147L-26-147M-20-147L-4-147M2-147L8-147', 4.5, '#6f86a8');
      for (const x of [-98, 62]) {
        const on = Math.floor(t * 6) % 2 === (x > 0 ? 0 : 1);
        oval(g, x, -146, 7, 6, on || honk ? '#ff6a5c' : '#c9483f', 2.6);
      }
      g.save();
      g.translate(-52, -44);
      g.scale(0.55, 0.55);
      const OC = 'M-11-27L11-27L26-12L26 11L11 26L-11 26L-26 11L-26-12Z';
      ink(g, OC, '#e25a50', 4.5);
      line(g, 'M-14 0L14 0', 7, '#ffffff');
      g.restore();
      const hp = num(o.hp, 1);
      if (hp < 0.5 || ko) {
        line(g, 'M-90-50L-82-42L-88-36L-78-28', 2.6);
        box(g, 2, -44, 18, 7, 2.5, '#ffe0b8', 1.8);
      }
      g.restore();
      wheel(-70);
      wheel(66);
      if (cured) {
        // the pupil who is let out at the right stop at last, and flowers on the roof
        Art.worker(g, 5, {
          t,
          x: 37,
          y: 0,
          s: 0.98,
          mood: 'happy',
          near: [-15, -47 - Math.sin(t * 6) * 3],
          far: [16, -47 + Math.sin(t * 6) * 3],
        });
        for (let i = 0; i < 5; i++) {
          const q = (((t / BEAT + i / 5) % 1) + 1) % 1;
          at(g, -90 + i * 42, -120 - q * 74, Math.sin(t * 3 + i) * 0.2, Math.sin(q * Math.PI) * 0.75, (h) => ink(h, HEART, '#ff8fae', 2.6));
        }
      }
      if (honk)
        for (let i = 0; i < 3; i++) {
          g.strokeStyle = '#ffffff';
          g.lineWidth = 5;
          g.globalAlpha = honk;
          g.beginPath();
          g.arc(120, -60, 20 + i * 11, -0.7, 0.7);
          g.stroke();
          g.globalAlpha = 1;
        }
      if (ko || act === 'stun') {
        for (let i = 0; i < 3; i++) {
          const a = (t / Art.kit.BEAT + i / 3) % 1;
          puff(g, 100 + i * 5, -92 - a * 44, 7 + a * 11, 0.8 * (1 - a), '#efe8f4');
        }
        Art.zface.dizzy(g, 0, -170, t, 44, ko ? 2 : 0);
      }
    });
  };

  // the grown-up figure of the bosses on two legs (art/boss-*.js): thin outlines like the others, longer bones
  Art.bossTorso = 'M-19 6C-24-12-25-34-17-50C-8-57 14-57 22-49C29-34 26-12 20 6C8 11-8 11-19 6Z';
  Art.bossBase = (o, more) =>
    Art.zombieBase(o, {
      tall: 165,
      leg: 38,
      legW: 15,
      hip: 10,
      torso: Art.bossTorso,
      shade: 6,
      shoeS: 1.45,
      armW: 14,
      arm: [27, 26],
      near: [-13, -42],
      far: [18, -43],
      neck: [8, -76],
      headS: 1.28,
      handS: 1.55,
      reach: [40, -20],
      stride: 14,
      lift: 8,
      drag: 0.6,
      ...more,
    });
})();
