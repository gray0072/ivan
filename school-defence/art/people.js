'use strict';

// School Defence — the living: the pupils, the hero (a boy and a girl) and the teachers. Art.pupil, Art.hero, Art.teacher
// of spec/contracts.md, and Art.worker — a pupil in any pose, for the posts (art/posts.js). All face right.
// Bright clothes, big quick eyes: the opposite of the zombies. A teacher: TEACHER_LOOKS.<id>.

const TEACHER_LOOKS = {}; // id → function (o) → the look of a biped (art/body.js)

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
    shadow,
    figure,
    rnd,
    pick,
    clamp,
    lerp,
    ease,
    out,
    num,
  } = Art.kit;
  const SPIKY_HAIR =
    'M-18 2C-25-2-24-9-25-15C-20-14-19-16-20-24C-14-21-12-23-10-30C-5-26-2-26 3-31C5-26 9-26 15-28C15-23 17-21 23-19' +
    'C20-15 21-11 20-6C16-8 13-11 12-14C6-10-3-10-9-12C-11-8-12-3-13 1Z';
  const CURLS_HAIR =
    'M-15 2C-22-2-22-10-18-13C-20-21-11-26-7-23C-4-29 6-29 8-23C15-26 21-19 18-13C21-10 20-8 19-6C16-9 13-9 11-13' +
    'C6-10 2-13 0-11C-4-9-8-12-10-9C-11-5-12-1-12 1Z';
  const HERO_HAIR =
    'M-18 3C-25 0-25-9-24-14C-21-13-20-15-20-22C-15-20-13-22-12-28C-7-25-4-26 1-31C3-27 8-27 14-30C14-25 17-22 24-20' +
    'C21-16 22-10 20-4C17-7 15-10 14-13C9-9 5-10 2-13C-2-8-8-8-11-9C-12-4-12 0-13 3C-15 5-17 5-18 3Z';
  const { biped, steps } = Art.body;

  // ---- the head ----
  const HEAD = 'M-18-3C-18-16-9-21 2-21C13-21 20-14 20-3C20 5 17 12 11 15C6 17.5-3 17.5-8 14C-14 11-18 4-18-3Z';
  // mood: calm happy sad focus wow; L.skin, L.hairBack / hair / face / hat (ctx, p), L.lash
  function head(ctx, L, p) {
    const t = num(p.t, 0),
      sd = num(p.seed, 0),
      m = p.mood || 'calm';
    if (L.hairBack) L.hairBack(ctx, p);
    cel(ctx, HEAD, L.skin, 3.5);
    oval(ctx, -13, 2, 4.2, 5, L.skin, 2.4);
    oval(ctx, -12.5, 2.5, 1.6, 2.4, dk(L.skin, 0.25), 0);
    oval(ctx, -3, 7.5, 4, 2.6, dk(C.blush, 0.02), 0);
    oval(ctx, 16.5, 7, 2.4, 2.4, C.blush, 0);
    const blink = ((t / Art.kit.BEAT) * 1 + rnd(sd, 31)) % 1 > 0.95,
      dx = p.look ? p.look[0] : 0,
      dy = p.look ? p.look[1] : 0;
    if (m === 'happy') line(ctx, 'M-1.5 1C0-4 5-4 6.5 1M10.5 1C11.5-3.5 15.5-3.5 17 1', 2.8);
    else if (blink) line(ctx, 'M-1 0L6.5 0M10.5 0L16.5 0', 2.6);
    else {
      const w = m === 'wow' ? 1.25 : 1;
      for (const [x, r] of [
        [2.8, 3.1],
        [13.2, 2.7],
      ]) {
        oval(ctx, x + dx, dy, r * w, 4.4 * w, INK, 0);
        oval(ctx, x + dx + 1, dy - 1.7, 1.15 * w, 1.4 * w, '#fff', 0);
      }
      if (L.lash) line(ctx, 'M-1-3L-3.5-5M0.5-4.5L-1-7', 1.8);
    }
    const b = L.browC || dk(L.hairC || INK, 0.35);
    if (m === 'sad') line(ctx, 'M-2-7L5-10M11-10L17-7', 2.4, b);
    else if (m === 'focus') line(ctx, 'M-2-8.5C1-8.5 4-7.5 6-6.5M10.5-6.5C12.5-7.5 15-8.5 17-8.5', 2.5, b);
    else line(ctx, 'M-2-8C0-10.5 4-10.5 6-8.5M10.5-8.5C12.5-10.5 15.5-10 17-8', 2.4, b);
    line(ctx, 'M9 3.5C11 3 11.5 5.5 9.5 6', 1.8, Art.kit.mix(L.skin, '#8a3040', 0.5));
    if (m === 'happy') {
      ink(ctx, 'M2 8C6 9.5 11 9 14.5 7C14.5 12 11 14.5 8 14.5C4.5 14.5 2 12 2 8Z', '#8c2f42', 2);
      ink(ctx, 'M4 12.5C6 11 10 11 12 12C10 14.5 6 14.5 4 12.5Z', C.tongue, 0);
    } else if (m === 'sad') line(ctx, 'M4 12.5C6 9.5 11 9.5 13 11.5', 2.3);
    else if (m === 'wow') oval(ctx, 9, 11, 3, 3.6, '#8c2f42', 2);
    else if (m === 'focus') {
      line(ctx, 'M4 10.5C7 11.5 11 11 14 9', 2.3);
      ink(ctx, 'M10.5 10.5C11 14 15 13.5 14 9.5Z', C.tongue, 1.7);
    } else line(ctx, 'M4 9.5C6.5 12 11 11.5 13.5 8.5', 2.3);
    if (L.hair) L.hair(ctx, p);
    if (L.face) L.face(ctx, p);
    if (L.hat) L.hat(ctx, p);
  }
  Art.personHead = head;

  // ---- hair: hairBack is behind the head, hair in front ----
  const HAIR = {
    tuft: (c) => ({
      hair: (ctx) => {
        cel(
          ctx,
          'M-19 0C-24-16-14-26-3-25C-1-31 6-31 6-26C16-28 24-17 20-6C17-9 14-12 13-15C7-11-3-10-9-12C-11-8-12-4-13 0C-15 3-18 3-19 0Z',
          c,
          3,
          2.6,
        );
        line(ctx, 'M-8-19C-2-17 5-18 9-21', 1.8, lt(c, 0.3));
      },
    }),
    spiky: (c) => ({
      hair: (ctx) => cel(ctx, SPIKY_HAIR, c, 3, 2.6),
    }),
    bob: (c) => ({
      hairBack: (ctx) => cel(ctx, 'M-20-6C-26 6-24 16-17 18L6 15L4-10Z', c, 3, 2.6),
      hair: (ctx) => {
        cel(ctx, 'M-21 8C-25-14-15-26 1-26C16-26 23-17 21-5C16-8 13-12 11-16C5-11-3-9-10-9C-11-3-12 4-13 9C-16 11-19 11-21 8Z', c, 3, 2.6);
        line(ctx, 'M-14-15C-8-20 0-21 6-19', 1.8, lt(c, 0.3));
      },
    }),
    tail: (c) => ({
      hairBack: (ctx, p) => {
        const w = Math.sin(num(p.t, 0) * 3) * 3;
        limb(ctx, [-14, -16, -32, -18 + w, -31, 8 + w], 13, c, 2.6);
        oval(ctx, -17, -16, 4, 5, C.red, 2);
      },
      hair: HAIR_CAP(c),
    }),
    braids: (c) => ({
      hairBack: (ctx, p) => {
        const w = Math.sin(num(p.t, 0) * 3) * 1.5;
        limb(ctx, [-15, 0, -22 + w, 10, -19 + w, 20], 9, c, 2.4);
        oval(ctx, -19 + w, 21, 3.5, undefined, C.yellow, 2);
      },
      hair: HAIR_CAP(c),
    }),
    curls: (c) => ({
      hairBack: (ctx) => oval(ctx, -1, -9, 25, 22, c, 2.8),
      hair: (ctx) => {
        cel(ctx, CURLS_HAIR, c, 3, 0);
        line(ctx, 'M19-7C16-9 13-9 11-13C6-10 2-13 0-11C-4-9-8-12-10-9C-11-5-12-1-13 2', 2.4);
        line(ctx, 'M-14-20C-13-24-8-25-7-22M0-25C3-28 8-26 7-22', 1.9, lt(c, 0.3));
      },
    }),
  };
  function HAIR_CAP(c) {
    return (ctx) => {
      cel(ctx, 'M-18 2C-23-14-14-26 1-26C15-26 23-18 21-6C15-9 10-13 7-18C3-12-5-9-12-9C-12-5-12-2-13 1C-15 3-17 3-18 2Z', c, 3, 2.6);
      line(ctx, 'M-13-15C-8-20-1-22 5-21', 1.8, lt(c, 0.3));
    };
  }

  // ---- a pupil ----
  const TORSO = 'M-10 3C-12-5-13-14-9-20C-4-24 6-24 10-19C13-13 11-5 10 3C5 5-5 5-10 3Z';
  const SHIRTS = [C.red, C.yellow, C.blue, C.orange, '#4fb56a', C.pink, C.teal, C.violet];
  const PANTS = ['#4a64a8', '#7a5a9a', '#3f7f8a', '#a35d49', '#5d6782'];
  function pupilLook(seed, more) {
    const sd = num(seed, 1),
      hc = pick(C.hairs, sd, 41),
      cloth = pick(SHIRTS, sd, 43),
      style = pick(Object.keys(HAIR), sd, 42),
      motif = Math.floor(rnd(sd, 45) * 4);
    const gag = Math.floor(rnd(sd, 46) * 13);
    const L = Object.assign(
      {
        leg: 19,
        legW: 10,
        hip: 5,
        pants: pick(PANTS, sd, 44),
        shoe: pick(['#f4f0e6', C.red, C.teal, C.navy], sd, 47),
        torso: TORSO,
        cloth,
        arm: [11, 11],
        armW: 8.5,
        sleeveLen: rnd(sd, 48) > 0.5 ? 2 : 1,
        skin: pick(C.skins, sd, 40),
        near: [-6, -16],
        far: [8, -17],
        neck: [2, -35],
        hand: 'round',
        hairC: hc,
        lash: style === 'bob' || style === 'tail' || style === 'braids',
        shade: 3,
        body: (ctx) => {
          if (motif === 0) inside(ctx, TORSO, () => line(ctx, 'M-16-13L16-13M-16-4L16-4', 4, lt(cloth, 0.75)));
          else if (motif === 1) star(ctx, 2, -10, 5, lt(cloth, 0.8), 0);
          else if (motif === 2) {
            line(ctx, 'M3-20L3 3', 1.9);
            ink(ctx, 'M-5-22L3-15L10-21L8-24L-3-25Z', lt(cloth, 0.7), 2);
          } else {
            ctx.save();
            ctx.translate(2, -10);
            ctx.scale(0.55, 0.55);
            ink(ctx, Art.kit.HEART, lt(cloth, 0.8), 0);
            ctx.restore();
          }
        },
        head: (ctx, p) => head(ctx, L, p),
      },
      HAIR[style](hc),
    );
    // small jokes: a paper plane stuck in the hair, a pencil behind the ear, glasses, a headphone
    const hair = L.hair;
    if (gag === 0)
      L.hair = (ctx, p) => {
        hair(ctx, p);
        ctx.save();
        ctx.translate(-9, -25);
        ctx.rotate(-0.5 + Math.sin(num(p.t, 0) * 3) * 0.05);
        ink(ctx, 'M-9 5L13-4L-1 7Z', C.white, 1.9);
        ink(ctx, 'M-9 5L13-4L-5-3Z', '#e9f1fb', 1.9);
        ctx.restore();
      };
    if (gag === 1)
      L.hair = (ctx, p) => {
        hair(ctx, p);
        limb(ctx, [-19, -2, -4, -9], 4.5, C.yellow, 1.8);
        ink(ctx, 'M-4-11.5L1-10.5L-3-6.5Z', '#f7d9a8', 1.5);
      };
    if (gag === 2)
      L.face = (ctx) => {
        oval(ctx, 2.5, 0, 6.5, 6.5, null, 2, 0, '#3b4a78');
        oval(ctx, 14, 0, 5.5, 6.3, null, 2, 0, '#3b4a78');
        line(ctx, 'M-4-1L-12 0', 2, '#3b4a78');
      };
    if (gag === 3)
      L.hat = (ctx) => {
        line(ctx, 'M-14-4C-20-32 16-36 12-22', 3.5, C.teal);
        oval(ctx, -13, 1, 5, 6.5, C.teal, 2.2);
      };
    return Object.assign(L, more);
  }
  // a pupil in any pose: p of art/body.js + { mood, look, t }; more: changes of the look (nearHand, farHand, hat…)
  Art.worker = function (ctx, seed, p, more) {
    const L = pupilLook(seed, more);
    biped(
      ctx,
      L,
      Object.assign(
        {
          seed,
          near: [-9, 4],
          far: [12, 4],
          mood: 'calm',
          legs: [
            [6, 0, 0],
            [-6, 0, 0],
          ],
        },
        p,
      ),
    );
  };

  Art.pupil = function (ctx, o = {}) {
    const t = num(o.t, 0),
      act = o.act || 'stand',
      sd = num(o.seed, 1),
      k = num(o.k, 0),
      b = Math.sin(t * 3 + sd);
    let p,
      more,
      lift = 0;
    if (act === 'run') {
      const w = t * 2.6 + rnd(sd, 49),
        s = Math.sin(w * TAU);
      p = {
        legs: steps(w, 14, 11),
        dy: -Math.abs(Math.cos(w * TAU)) * 5,
        lean: 0.2,
        near: [2 + s * 13, -7],
        far: [4 - s * 13, -7],
        mood: 'wow',
        head: [0, 0, -0.1],
      };
    } else if (act === 'cheer') {
      const j = Math.abs(Math.sin(t * 6 + sd));
      lift = j * 12;
      p = {
        near: [-21, -31 - j * 3],
        far: [25, -32 - j * 3],
        nearBend: 1,
        farBend: -1,
        mood: 'happy',
        head: [0, 0, b * 0.08],
        legs: [
          [7, 0, j * 0.3],
          [-7, 0, -j * 0.2],
        ],
      };
    } else if (act === 'carry') {
      const w = t * 1.8 + rnd(sd, 49),
        s = Math.sin(w * TAU),
        what = Math.floor(rnd(sd, 50) * 3);
      p = {
        legs: steps(w, 10, 7),
        dy: -Math.abs(Math.cos(w * TAU)) * 3,
        lean: -0.08,
        near: [12, -10 + s],
        far: [18, -10 + s],
        mood: 'focus',
      };
      more = {
        last: (g) => {
          g.save();
          g.translate(17, -14 + s);
          if (what === 0) {
            celBox(g, -11, -20, 25, 21, 2, C.wood, 3);
            line(g, 'M-11-10L14-10M2-20L2 1', 2, dk(C.wood));
          } else if (what === 1) {
            [C.red, C.teal, C.yellow, C.violet].forEach((c, i) => celBox(g, -11 + (i % 2) * 2, -7 - i * 7, 23, 7, 1.5, c, 2, 2.2));
          } else {
            cel(g, 'M-10-16L11-16L8 2L-7 2Z', C.water, 3);
            oval(g, 0, -16, 11, 4, C.pink, 2.2);
          }
          g.restore();
          oval(g, 13, -9 + s, 4.6, undefined, pupilLook(sd).skin, 2.2);
        },
      };
    } else p = { near: [-9 + b, 2], far: [12 + b, 2], dy: b * 0.5, head: [0, b * 0.7, b * 0.04], mood: k > 0.5 ? 'happy' : 'calm' };
    p.t = t;
    figure(ctx, false, () => {
      shadow(ctx, 17 * (1 - lift / 40));
      ctx.translate(0, -lift);
      Art.worker(ctx, sd, p, more);
    });
  };

  // ---- the hero ----
  const JTORSO = 'M-12 3C-14-6-15-16-10-23C-4-27 7-27 12-22C15-15 13-6 12 3C6 6-6 6-12 3Z';
  function heroLook(look) {
    const girl = look === 'girl',
      jacket = girl ? '#8d5fd3' : '#2f7fe0',
      hc = girl ? '#d9622f' : '#5a3526';
    const L = {
      leg: 23,
      legW: 11,
      hip: 6,
      pants: girl ? '#3a4a86' : '#46506e',
      shoe: C.yellow,
      shoeS: 1.15,
      torso: JTORSO,
      cloth: jacket,
      sleeve: '#fff3dc',
      sleeveLen: 2,
      arm: [13, 13],
      armW: 10,
      skin: girl ? '#ffd3ae' : '#f2bd92',
      near: [-7, -18],
      far: [10, -19],
      neck: [3, -41],
      hand: 'round',
      handS: 1.1,
      hairC: hc,
      lash: girl,
      headS: 1.06,
      back: (ctx, p) => {
        const t = num(p.t, 0),
          a = Math.sin(t * 3) * 5,
          b = Math.sin(t * 3 - 1) * 7;
        const d = new Path2D();
        d.moveTo(-4, -27);
        d.bezierCurveTo(-18, -32 + a * 0.4, -26, -18 + a, -44, -26 + b);
        d.lineTo(-40, -17 + b);
        d.lineTo(-46, -11 + b);
        d.bezierCurveTo(-28, -6 + a, -18, -14 + a * 0.4, -4, -17);
        d.closePath();
        cel(ctx, d, C.red, 3);
      },
      body: (ctx) => {
        inside(ctx, JTORSO, () => {
          ctx.fillStyle = '#fff3dc';
          ctx.fillRect(-20, -1.5, 40, 8);
          line(ctx, 'M-20 1.5L20 1.5', 1.8, C.red);
        });
        line(ctx, 'M4-20L4 3', 2);
        star(ctx, -4.5, -11, 5, C.yellow, 1.8);
      },
      over: null,
      head: (ctx, p) => {
        head(ctx, L, p);
      },
      hat: (ctx) => {
        // the goggles pushed up
        line(ctx, 'M-19-9C-10-16 10-18 21-11', 5, '#3f3550');
        for (const x of [2, 14]) {
          oval(ctx, x, -16, 6.8, 5.8, '#ffb52e', 2.4, -0.1);
          oval(ctx, x + 0.5, -16.5, 4.2, 3.4, '#bdeaff', 0, -0.1);
          oval(ctx, x + 2, -17.5, 1.4, 1.2, '#fff', 0);
        }
      },
    };
    if (girl) {
      L.hairBack = (ctx, p) => {
        const t = num(p.t, 0),
          w = Math.sin(t * 3 + 0.5) * 4;
        const d = new Path2D();
        d.moveTo(-8, -24);
        d.bezierCurveTo(-26, -34, -42, -22 + w, -36, 2 + w);
        d.bezierCurveTo(-34, 8 + w, -28, 10 + w, -27, 3 + w);
        d.bezierCurveTo(-29, -10 + w, -22, -14, -12, -12);
        d.closePath();
        cel(ctx, d, hc, 4);
        oval(ctx, -14, -20, 4, 6, C.yellow, 2.2, -0.5);
      };
      L.hair = (ctx) => {
        cel(
          ctx,
          'M-18 4C-24-14-15-27 1-27C16-27 24-18 21-3C18-6 16-11 14-14C9-10 4-11 1-14C-3-9-9-8-12-9C-12-4-12 0-13 4C-15 7-17 7-18 4Z',
          hc,
          3,
          2.6,
        );
        line(ctx, 'M-13-16C-8-22 0-23 6-22', 2, lt(hc, 0.4));
      };
    } else {
      L.hair = (ctx) => {
        cel(ctx, HERO_HAIR, hc, 3, 2.6);
        line(ctx, 'M-14-17C-9-22-1-23 5-22', 2, lt(hc, 0.3));
      };
    }
    // the scarf round the neck, over the jacket and under the chin
    L.over = null;
    const h0 = L.head;
    L.head = (ctx, p) => {
      ctx.save();
      ctx.translate(-3, 17);
      cel(ctx, 'M-13-3C-6 2 8 2 15-3C18 2 15 7 11 8C4 10-6 10-11 7C-15 4-16 0-13-3Z', C.red, 3, 2.6);
      ctx.restore();
      h0(ctx, p);
    };
    return L;
  }

  Art.heroHead = (ctx, o) => heroLook(o.look).head(ctx, { t: num(o.t, 0), seed: 5, mood: o.mood || 'calm' });
  function stone(ctx) {
    cel(ctx, 'M-6 1C-7-4-3-7 1-6C6-6 8-2 6 2C5 6-5 6-6 1Z', '#b7b3c4', 2, 2.2);
  }
  function fork(ctx, a) {
    ctx.rotate(a);
    limb(ctx, [0, 9, 0, -6], 5.5, C.wood2, 2.2);
    limb(ctx, [0, -6, -6, -10, -6, -19], 5, C.wood2, 2.2);
    limb(ctx, [0, -6, 6, -10, 6, -19], 5, C.wood2, 2.2);
    limb(ctx, [0, -5, 0, 1], 3, C.wood2, 0);
  }

  Art.hero = function (ctx, o = {}) {
    const t = num(o.t, 0),
      k = clamp(num(o.throw, 1)),
      mood = o.mood || 'calm',
      aim = clamp(num(o.aim, 0.2), -0.9, 1.1),
      sling = o.weapon === 'slingshot',
      L = heroLook(o.look),
      b = Math.sin(t * 3);
    const p = {
      t,
      mood,
      seed: 5,
      legs: [
        [10, 0, 0],
        [-9, 0, 0],
      ],
      head: [0, b * 0.7, b * 0.02],
      dy: 1 + b * 0.5,
    };
    let lift = 0;
    if (mood === 'happy' && k >= 1) {
      const j = Math.abs(Math.sin(t * 6));
      lift = j * 13;
      p.near = [-25, -36 - j * 3];
      p.far = [30, -36 - j * 3];
      p.nearBend = 1;
      p.farBend = -1;
      p.legs = [
        [9, 0, j * 0.4],
        [-9, 0, -j * 0.3],
      ];
    } else if (mood === 'sad' && k >= 1) {
      p.near = [-7, 6];
      p.far = [12, 6];
      p.lean = 0.08;
      p.head = [2, 3 + b * 0.5, 0.16];
      p.dy = 2;
    } else if (sling) {
      // the fork in front along the aim, the band pulled back; released at k = 0, drawn again by k = 1
      const pull = k < 0.35 ? 0 : ease(clamp((k - 0.35) / 0.5)),
        kick = k < 0.25 ? 1 - k / 0.25 : 0,
        ca = Math.cos(aim * 0.9),
        sa = Math.sin(aim * 0.9);
      p.lean = aim * 0.18 - kick * 0.1 - pull * 0.04;
      p.mood = 'focus';
      p.head[2] = aim * 0.25;
      const A = aim * 0.9 - p.lean,
        cx = Math.cos(A),
        sx = Math.sin(A);
      p.far = [L.far[0] + cx * 25, L.far[1] + sx * 25 - 2 + kick * 3];
      const q = lerp(24, 1, pull);
      p.near = [L.near[0] + 6 + cx * q, L.near[1] - 5 + sx * q];
      p.nearBend = 1;
      p.farBend = 1;
      L.farHand = (g) => {
        fork(g, A * 0.7);
      };
      L.last = (g) => {
        const f = p.far,
          n = p.near,
          a = A * 0.7,
          y = -18;
        const tip = (x) => [f[0] + Math.cos(a) * x - Math.sin(a) * y, f[1] + Math.sin(a) * x + Math.cos(a) * y];
        const u = tip(6),
          v = tip(-6),
          w = Math.sin(k * 60) * 5 * kick;
        g.strokeStyle = '#e8574c';
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(u[0], u[1]);
        if (pull > 0.03) g.lineTo(n[0], n[1] - 1);
        else g.quadraticCurveTo((u[0] + v[0]) / 2 + 8 + w, (u[1] + v[1]) / 2 + 6, v[0], v[1]);
        if (pull > 0.03) g.lineTo(v[0], v[1]);
        g.stroke();
        if (pull > 0.03) {
          oval(g, n[0], n[1] - 1, 4.5, undefined, '#8fe3c4', 1.9);
          oval(g, n[0] + 1.2, n[1] - 2.2, 1.3, undefined, '#fff', 0);
        }
      };
    } else {
      // k 0: the stone has just left the hand; then the follow-through, then ready again, tossing the next one
      if (k < 1) {
        const f = out(clamp(k / 0.3)),
          r = ease(clamp((k - 0.45) / 0.55));
        const a = lerp(lerp(-1.9, 0.9, f), 1.3, r),
          l = 24;
        p.near = [L.near[0] + Math.cos(a) * l * (1 - r * 0.4) + r * 6, L.near[1] + Math.sin(a) * l * (1 - r * 0.2)];
        p.lean = lerp(lerp(-0.1, 0.28, f), 0, r);
        p.far = [lerp(-4, 14, r), lerp(-10, 2, r)];
        p.nearBend = r > 0.5 ? -1 : 1;
        p.farBend = r > 0.5 ? -1 : 1;
        p.legs = [
          [13, 0, 0],
          [-10, -3 * (1 - r), 0.5 * (1 - r)],
        ];
        p.mood = k < 0.7 ? 'focus' : mood;
        p.head[2] = -p.lean * 0.5;
      } else {
        const c = (t * 0.9) % 1,
          h = Math.sin(clamp(c / 0.55) * Math.PI) * 11;
        p.near = [16, -2 + (c > 0.55 && c < 0.7 ? 2 : 0)];
        p.far = [13, 5];
        p.farBend = -1;
        p.nearBend = -1;
        L.nearHand = (g) => {
          g.translate(3, -6 - h);
          g.rotate(h * 0.1);
          stone(g);
        };
        p.look = [0, h > 6 ? -0.5 : 0.5];
      }
    }
    figure(ctx, false, () => {
      shadow(ctx, 20 * (1 - lift / 40));
      ctx.translate(0, -lift);
      biped(ctx, L, p);
    });
  };

  // ---- the teachers ----
  const TT = 'M-14 4C-16-10-17-24-12-33C-5-38 9-38 14-32C18-24 16-10 14 4C7 7-7 7-14 4Z';
  function grown(more) {
    const L = {
      leg: 28,
      legW: 12,
      hip: 7,
      pants: '#566089',
      shoe: '#5a4350',
      torso: TT,
      cloth: '#ffffff',
      arm: [17, 16],
      armW: 11,
      sleeveLen: 2,
      skin: C.skins[1],
      near: [-9, -28],
      far: [11, -29],
      neck: [4, -53],
      hand: 'round',
      handS: 1.15,
      headS: 1.05,
      tall: 110,
      stand: [
        [-10, 0],
        [27, -10],
      ],
      act: [
        [-20, -54],
        [36, -48],
      ],
      head: (ctx, p) => head(ctx, L, p),
    };
    return Object.assign(L, more);
  }
  Art.teacherBase = grown; // for art/teachers-late.js
  const flask = (c) => (ctx, p) => {
    const t = p.t;
    ctx.rotate(Math.sin(t * 3) * 0.08);
    const D = 'M-4-24L4-24L4-13L12 2C13 6 10 8 7 8L-7 8C-10 8-13 6-12 2L-4-13Z';
    ink(ctx, D, '#eaf8ff', 0);
    inside(ctx, D, () => {
      ctx.fillStyle = c;
      ctx.fillRect(-14, -5 + Math.sin(t * 3), 28, 16);
      oval(ctx, -3, 2 - ((t * 9) % 8), 1.8, undefined, lt(c, 0.6), 0);
      oval(ctx, 4, 4 - ((t * 7 + 3) % 8), 1.4, undefined, lt(c, 0.6), 0);
    });
    ink(ctx, D, null, 2.4);
    line(ctx, 'M-6-24L6-24', 3.5);
    for (let i = 0; i < 2; i++) {
      const q = ((t / Art.kit.BEAT) * 1 + i * 0.5) % 1;
      oval(ctx, i * 4 - 2, -28 - q * 12, 2.5 * (1 - q) + 1, undefined, lt(c, 0.4), 1.4);
    }
  };
  TEACHER_LOOKS.chemistry = () =>
    grown({
      cloth: '#fbf7ee',
      skin: C.skins[0],
      hairC: '#a68bd6',
      pants: '#7c5f9c',
      shoe: C.red,
      lash: true,
      torso: 'M-15 14C-17-4-17-24-12-33C-5-38 9-38 14-32C18-24 17-4 16 14C7 17-7 17-15 14Z',
      body: (ctx) => {
        ink(ctx, 'M-4-36L4-22L12-35L9-38L-1-38Z', C.teal, 2.2);
        line(ctx, 'M4-22L4 14', 2);
        box(ctx, -12, -4, 10, 9, 2, '#fbf7ee', 1.9);
        line(ctx, 'M-9-4L-9-9M-6-4L-6-10', 2.4, C.blue);
        oval(ctx, 10, -10, 2.5, 2, '#8fdc7a', 0);
        oval(ctx, 7, 4, 3.5, 2.5, '#8fdc7a', 0);
      },
      hairBack: (ctx) => cel(ctx, 'M-16 8C-32 6-32-8-26-12C-32-24-18-34-10-29C-6-39 10-38 12-30C24-32 30-18 22-10Z', '#a68bd6', 4),
      hair: (ctx) => {
        cel(ctx, 'M-18 0C-24-14-14-26 1-25C15-26 22-17 20-7C15-9 11-12 9-16C3-11-6-10-12-10C-13-5-14-2-18 0Z', '#a68bd6', 3, 2.6);
        limb(ctx, [-14, -30, 4, -40], 4, C.yellow, 1.9);
      },
      face: (ctx) => {
        line(ctx, 'M-14 0L-4 0', 3.2, '#3f7f8a');
        oval(ctx, 3, 0, 7.5, 7.5, 'rgba(160,235,225,0.35)', 2.6, 0, '#3f7f8a');
        oval(ctx, 15, 0, 6, 7.2, 'rgba(160,235,225,0.35)', 2.6, 0, '#3f7f8a');
      },
      farHand: flask('#7be05a'),
    });
  TEACHER_LOOKS.craft = () =>
    grown({
      cloth: '#e0703f',
      skin: C.skins[1],
      hairC: '#8a4b2a',
      pants: '#4d5f86',
      shoe: '#7a5236',
      body: (ctx) => {
        inside(ctx, TT, () => line(ctx, 'M-20-24L20-24M-20-10L20-10M-7-40L-7 10M8-40L8 10', 2.6, '#b94f34'));
        cel(ctx, 'M-12-20L14-20L17 10C6 14-7 14-15 10Z', '#c99a62', 4, 2.6);
        limb(ctx, [-9, -20, -4, -36], 4, '#c99a62', 1.9);
        limb(ctx, [12, -20, 9, -36], 4, '#c99a62', 1.9);
        ink(ctx, 'M-6-8L10-8L9 3L-5 3Z', '#dcb27d', 2);
        limb(ctx, [0, -8, -1, -15], 3.5, C.red, 1.6);
        limb(ctx, [6, -8, 6, -14], 3.5, C.steel, 1.6);
      },
      hair: (ctx) => {
        cel(ctx, 'M-18-1C-23-16-13-26 1-25C14-27 23-17 19-7C16-11 13-13 11-16C4-13-6-14-11-13C-13-8-13-4-14-1Z', '#8a4b2a', 3, 2.6);
        limb(ctx, [-20, -3, -3, -10], 4.5, C.yellow, 1.9);
      },
      face: (ctx) => {
        cel(ctx, 'M-14 2C-15 16-4 26 7 25C17 24 21 14 19 3C17 8 13 6 9 6.5C4 6-1 8-5 7C-10 7-12 5-14 2Z', '#8a4b2a', 3, 2.4);
        ink(ctx, 'M3 11.5C7 13.5 11 13 14 11C14 16 11 17.5 8 17.5C5 17.5 3 15 3 11.5Z', '#fff', 1.9);
      },
      nearHand: (ctx, p) => {
        ctx.rotate(p.act === 'act' ? -0.5 + p.swing * 1.7 : 0.25);
        limb(ctx, [0, 9, 0, -22], 5, C.wood2, 2.2);
        celBox(ctx, -12, -31, 22, 11, 3, C.steel, 3, 2.6);
      },
      act: [
        [24, -50],
        [22, -4],
      ],
      hammer: true,
    });
  TEACHER_LOOKS.pe = () =>
    grown({
      cloth: C.red,
      skin: C.skins[3],
      hairC: '#2d2734',
      pants: C.red,
      shoe: '#fff',
      lash: true,
      body: (ctx) => {
        line(ctx, 'M4-34L4 5', 2);
        limb(ctx, [-13, -30, -13, 1], 4, '#fff', 0);
        ink(ctx, 'M-4-37L4-28L12-36L9-39L-1-39Z', '#ffe3dc', 2.2);
        line(ctx, 'M-2-36C-1-22 7-20 8-16M12-35C12-26 9-20 8-16', 1.7, C.yellow);
        celBox(ctx, 4, -17, 9, 6, 3, C.yellow, 2, 1.9);
      },
      hairBack: (ctx, p) => {
        const w = Math.sin(p.t * 3) * 2;
        limb(ctx, [-12, -17, -28, -22 + w, -28, -4 + w], 13, '#2d2734', 2.6);
      },
      hair: (ctx) => {
        cel(ctx, 'M-18 1C-23-14-14-25 1-25C15-25 22-17 20-7C15-10 10-13 8-17C2-13-6-11-12-11C-13-6-13-2-18 1Z', '#2d2734', 3, 2.6);
        line(ctx, 'M-19-6C-10-15 9-18 21-10', 4.5, C.yellow);
      },
      farHand: (ctx, p) => {
        const s = p.act === 'act' ? 1 + p.swing * 0.35 : 1;
        ctx.translate(6, 10);
        ctx.scale(s, s);
        oval(ctx, 0, 0, 14, 14, C.orange, 3);
        line(ctx, 'M-14 0C-6-3 6-3 14 0M0-14C-3-6-3 6 0 14M-10-10C-3-5-3 5-10 10M10-10C3-5 3 5 10 10', 2);
      },
      act: [
        [6, -16],
        [28, -12],
      ],
    });
  TEACHER_LOOKS.cook = () =>
    grown({
      cloth: '#ffb9c4',
      skin: C.skins[0],
      hairC: '#b8653a',
      pants: '#8a5a7a',
      shoe: '#fff',
      lash: true,
      sleeveLen: 1,
      torso: 'M-17 10C-20-8-19-25-13-33C-5-38 9-38 15-32C21-24 21-8 18 10C8 14-8 14-17 10Z',
      body: (ctx) => {
        cel(ctx, 'M-14-22C-6-18 8-18 16-22L19 10C8 14-8 14-17 10Z', '#fffaf0', 4, 2.6);
        limb(ctx, [-10, -21, -6, -36], 4, '#fffaf0', 1.9);
        limb(ctx, [13, -21, 9, -36], 4, '#fffaf0', 1.9);
        ctx.save();
        ctx.translate(3, -5);
        ctx.scale(0.75, 0.75);
        ink(ctx, Art.kit.HEART, C.red, 2.2);
        ctx.restore();
      },
      hair: (ctx) => {
        cel(
          ctx,
          'M-19 4C-24-12-15-25 1-25C16-25 23-15 20-4C16-7 12-10 10-14C4-10-6-9-12-9C-12-3-13 1-14 4C-16 6-18 6-19 4Z',
          '#b8653a',
          3,
          2.6,
        );
      },
      hat: (ctx) => {
        cel(ctx, 'M-18-11C-30-18-22-34-10-31C-8-40 12-40 14-31C27-32 30-17 20-10C8-16-6-16-18-11Z', '#fffaf0', 4, 2.8);
        line(ctx, 'M-8-18L-10-26M4-19L4-28M14-17L17-25', 1.9, '#d8cfe0');
      },
      nearHand: (ctx, p) => {
        ctx.rotate(p.act === 'act' ? 0.4 : -0.25 + Math.sin(p.t * 3) * 0.06);
        limb(ctx, [0, 9, 0, -24], 5, C.steel, 2.2);
        cel(ctx, 'M-10-32C-10-20 10-20 10-32Z', C.steel, 3, 2.6);
        oval(ctx, 0, -32, 10, 3, C.orange, 2);
      },
      act: [
        [-20, -52],
        [26, -8],
      ],
    });
  // not drawn yet: a teacher behind a class register
  TEACHER_LOOKS.unknown = () =>
    grown({
      cloth: '#8fa0c4',
      hairC: '#6b5548',
      hair: HAIR.tuft('#6b5548').hair,
      farHand: (ctx) => {
        celBox(ctx, -14, -30, 27, 34, 2, C.cream, 3);
        ctx.translate(0, -12);
        line(ctx, 'M-6-8C-6-15 5-15 5-8C5-4 0-4 0 1M0 6L0 6.5', 3.5, C.red);
      },
    });

  Art.teacher = function (ctx, id, o = {}) {
    const L = (TEACHER_LOOKS[id] || TEACHER_LOOKS.unknown)(o),
      t = num(o.t, 0),
      k = clamp(num(o.k, 0)),
      act = o.act || 'stand',
      b = Math.sin(t * 3);
    const p = {
      t,
      act,
      seed: 3,
      mood: 'calm',
      near: [L.stand[0][0] + b, L.stand[0][1] + b],
      far: [L.stand[1][0] + b, L.stand[1][1] - 6 + b],
      legs: [
        [9, 0, 0],
        [-8, 0, 0],
      ],
      dy: b * 0.6,
      head: [0, b * 0.7, b * 0.03],
      farBend: -1,
      swing: 0,
    };
    if (act === 'act') {
      const q = L.hammer ? Math.abs(Math.sin(k * Math.PI * 3)) : Math.sin(clamp(k * 1.2) * Math.PI);
      p.swing = q;
      p.near = [lerp(p.near[0], L.act[0][0], L.hammer ? 1 - q * 0.7 : q), lerp(p.near[1], L.act[0][1], L.hammer ? 1 - q * 0.8 : q)];
      p.far = [lerp(p.far[0], L.act[1][0], q), lerp(p.far[1], L.act[1][1], q)];
      p.nearBend = q > 0.5 && !L.hammer ? -1 : 1;
      p.farBend = -1;
      p.mood = 'happy';
      p.lean = L.hammer ? q * 0.12 : -0.06 * q;
      p.dy = -q * 2;
    }
    figure(ctx, false, () => {
      shadow(ctx, 24);
      biped(ctx, L, p);
    });
  };
})();
