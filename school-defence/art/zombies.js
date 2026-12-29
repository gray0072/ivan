'use strict';

// School Defence — the zombies: how each kind looks. Art.zombie(ctx, kind, o) of spec/contracts.md. Drawn facing right and
// mirrored to the left; `o.y` lifts the figure over its shadow, the origin stays on the ground. The gear is on unless its
// flag is `false` (`flags: { pole: false }`) or the armour is 0. Their moves are in art/zombie-moves.js, the faces in
// art/zombie-face.js, the bosses in art/bosses.js. How to add one: the head of art/style.js.

const ZOMBIE_LOOKS = {}; // id → function (o) → the look of a biped (art/body.js) with a scale `s`
Art.zombieDraw = {}; // id → function (ctx, o) for those that are not bipeds

(function () {
  const { TAU, INK, C, dk, lt, ink, cel, inside, line, oval, box, celBox, limb, star, rnd, pick, num } = Art.kit;
  const STOP_HAND =
    'M-8 13C-12 6-14 2-15-1C-15-4-12-4-10-1L-8 2L-8-11C-8-14-4.5-14-4.5-11L-4-3L-3.5-14C-3-17 0.5-17 0.5-14L1-3L2.5-12' +
    'C3-15 6.5-14 6-11L5-2L8-8C9.5-10.5 12-9 11-6C9 2 8 9 6 13Z';

  const TORSO = 'M-12 3C-15-8-15-20-10-27C-4-31 8-31 12-26C16-19 14-8 12.5 3C5 6-5 6-12 3Z';
  // the figure all common zombies share; a look changes what it needs
  //   reach: the hands while walking, stride / lift / drag: the steps, tall: its height with the hat
  function base(o, more) {
    const sd = num(o.seed, 1),
      cured = o.act === 'cured';
    const L = {
      s: 1,
      tall: 95,
      leg: 21,
      legW: 11,
      hip: 6,
      pants: '#6d6f8c',
      shoe: '#5b4a56',
      sole: '#a3929a',
      torso: TORSO,
      cloth: '#e8e6da',
      arm: [14, 14],
      armW: 10,
      sleeveLen: 2,
      skin: cured ? pick(C.skins, sd, 4) : pick([C.zskin, C.zskin2, C.zskin3], sd, 3),
      near: [-6, -21],
      far: [10, -22],
      neck: [4, -45],
      hand: cured ? 'round' : 'zombie',
      reach: [23, -11],
      stride: 9,
      lift: 5,
      drag: 0.35,
      sway: 1,
      head: (ctx, p) => Art.zface.head(ctx, L, p),
    };
    return Object.assign(L, more);
  }
  Art.zombieBase = base;

  // ---- the townspeople: the plain walker, each with an old habit (their clothes are also worn under the gear of others) ----
  function mug(ctx, p) {
    ctx.rotate(Math.sin(p.t * 3) * 0.1);
    line(ctx, 'M8-9C15-10 15 1 8 0', 3);
    celBox(ctx, -7, -13, 15, 17, 3, '#f3f0e6', 3, 2.4);
    ink(ctx, Art.kit.HEART, null, 0);
    ctx.save();
    ctx.translate(0.5, -4.5);
    ctx.scale(0.42, 0.42);
    ink(ctx, Art.kit.HEART, '#c9606a', 0);
    ctx.restore();
    const w = Math.sin(p.t * 3) * 2;
    ctx.globalAlpha *= 0.8;
    ctx.translate(9, 2);
    limb(ctx, [-2, -17, -5 + w, -22, -1, -27], 3, '#fff8ea', 0);
    limb(ctx, [4, -18, 7 + w, -22, 4, -26], 3, '#fff8ea', 0);
  }
  function letter(ctx, p) {
    ctx.rotate(-0.25 + Math.sin(p.t * 3) * 0.1);
    box(ctx, -4, -13, 23, 15, 1.5, C.white, 2.4);
    line(ctx, 'M-4-13L7.5-4L19-13', 2);
    ctx.save();
    ctx.translate(7.5, -5);
    ctx.scale(0.35, 0.35);
    ink(ctx, Art.kit.HEART, C.red, 0);
    ctx.restore();
  }

  const TOWN = {
    // still holds the coffee; the tie has blown over the shoulder
    office: (o) =>
      base(o, {
        cloth: '#e4e6ea',
        pants: '#59607f',
        shoe: '#4b3f4d',
        body: (ctx) => {
          line(ctx, 'M5-20L4 4', 1.8);
          oval(ctx, 9, -5, 1.2, undefined, INK, 0);
          ink(ctx, 'M-2-29L4-22L10-29L14-24L6-19L-4-24Z', C.white, 2);
        },
        over: (ctx, p) => {
          ctx.save();
          ctx.translate(-4, -26);
          ctx.rotate(1.35 + Math.sin(p.t * 3 + 1) * 0.14);
          ctx.scale(1.15, 1.15);
          ink(ctx, 'M-2.5-1L2.5-1L2.5 3L5.5 17L0 23L-5 17L-2.5 3Z', '#b5505c', 2.2);
          line(ctx, 'M-3.5 10L4 7M-4 15L4.5 12', 1.8, '#e59a9f');
          ctx.restore();
        },
        hair: (ctx, p) => {
          const w = Math.sin(p.t * 3) * 1.5;
          ink(ctx, 'M-20-6C-22-15-18-21-13-23C-14-18-14-13-14.5-8C-16-6-18-5-20-6Z', '#6b5548', 2.4);
          line(ctx, 'M-13-21C-6-27 6-28 15-22M-12-19C-4-24 5-25 12-21', 2.4, '#6b5548');
          limb(ctx, [2, -23, 3 + w, -31, 10 + w, -31], 2.4, '#6b5548', 0);
        },
        browC: '#6b5548',
        nearHand: mug,
      }),
    // shakes her bag at the school
    granny: (o) =>
      base(o, {
        cloth: '#a98bb5',
        pants: '#8f7f9d',
        shoe: '#e59aa8',
        sole: '#f7d3d6',
        legW: 9,
        leg: 17,
        hip: 5,
        torso: 'M-14 8C-15-6-15-19-10-26C-4-30 8-30 12-25C15-18 15-6 15 8C6 11-6 11-14 8Z',
        body: (ctx) => {
          inside(ctx, 'M-14 8C-15-6-15-19-10-26C-4-30 8-30 12-25C15-18 15-6 15 8C6 11-6 11-14 8Z', () => {
            for (let i = 0; i < 9; i++)
              oval(ctx, -10 + (i % 3) * 10 + (i > 5 ? 3 : 0), -9 + Math.floor(i / 3) * 7, 1.9, undefined, '#ecd9ec', 0);
          });
          ink(ctx, 'M-15-14C-14-24-8-30 1-30C10-30 14-25 15-15C10-13 6-15 3-19C-1-13-9-11-15-14Z', '#d8a3a8', 2.4);
          oval(ctx, 3, -18, 3, 3, C.gold, 1.8);
        },
        hairBack: (ctx) => {
          cel(ctx, 'M-6-24C-8-33 1-37 7-33C13-29 10-22 5-20Z', '#dcd8e6', 3, 2.6);
          line(ctx, 'M-2-29C1-32 5-31 7-28', 1.8, '#a9a2bd');
        },
        hair: (ctx) => {
          cel(ctx, 'M-21 0C-25-14-16-26 1-26C15-26 23-18 22-9C17-10 13-13 11-18C6-13-5-11-13-10C-14-6-16-2-21 0Z', '#dcd8e6', 3, 2.6);
          line(ctx, 'M-14-15C-8-17-1-18 5-21', 1.8, '#a9a2bd');
        },
        brow: false,
        face: (ctx) => {
          oval(ctx, 0, -3, 10, 9.5, null, 2.6, 0, '#c95f7a');
          oval(ctx, 15.5, -3, 7.5, 8.5, null, 2.6, 0, '#c95f7a');
        },
        nearHand: (ctx, p) => {
          ctx.rotate(Math.sin(p.t * 6) * 0.35);
          line(ctx, 'M-5 3C-7 10 7 10 5 3', 2.6, '#7c4a5a');
          cel(ctx, 'M-10 9C-5 6 5 6 10 9L12 21C5 25-5 25-12 21Z', '#c95f7a', 3, 2.6);
          oval(ctx, 0, 11, 2.4, undefined, C.gold, 1.6);
        },
      }),
    chef: (o) =>
      base(o, {
        cloth: '#f1ede2',
        pants: '#77809b',
        crown: 15,
        body: (ctx) => {
          for (const y of [-19, -12, -5]) {
            oval(ctx, 3, y, 1.5, undefined, INK, 0);
            oval(ctx, 9, y, 1.5, undefined, INK, 0);
          }
          ink(ctx, 'M-4-29L4-23L12-28L13-24L4-19L-6-25Z', '#c96a5c', 2.2);
          oval(ctx, -5, -8, 4, 3, '#d9a56b', 0);
          oval(ctx, -8, -3, 2, 1.6, '#d9a56b', 0);
        },
        brow: false,
        face: (ctx) => ink(ctx, 'M9 5C4 2-3 4-8 10C-2 11 5 10 9 7C13 10 19 9 24 6C20 3 13 2 9 5Z', '#5b4038', 2),
        hat: (ctx, p) => {
          ctx.translate(-1, -15);
          ctx.rotate(-0.14 + Math.sin(p.t * 3 + 1) * 0.03);
          cel(ctx, 'M-15-6C-25-10-25-24-13-25C-11-34 8-35 11-26C22-28 26-14 16-7Z', '#fdf8ec', 5, 2.8);
          line(ctx, 'M-7-10L-8-18M3-10L4-19', 2, '#cfc6d6');
          celBox(ctx, -17, -8, 35, 10, 3, '#fdf8ec', 3, 2.8);
        },
        nearHand: (ctx, p) => {
          ctx.rotate(0.35 + Math.sin(p.t * 3) * 0.06);
          limb(ctx, [0, 8, 0, -20], 5, C.steel, 2.2);
          cel(ctx, 'M-9-28C-9-18 9-18 9-28Z', C.steel, 3, 2.6);
          oval(ctx, 0, -28, 9, 2.6, '#d97f4f', 2);
        },
      }),
    // still delivers
    postman: (o) =>
      base(o, {
        cloth: '#6f8fb8',
        pants: '#565f86',
        shoe: '#4b3f4d',
        body: (ctx) => {
          oval(ctx, 5, -16, 1.7, undefined, C.gold, 0);
          oval(ctx, 5.5, -9, 1.7, undefined, C.gold, 0);
          ink(ctx, 'M-4-29L4-23L12-28L13-24L5-20L-6-25Z', '#8fabce', 2);
          limb(ctx, [9, -26, -8, -2], 5.5, '#a1755a', 2.2);
        },
        back: (ctx, p) => {
          ctx.save();
          ctx.translate(-13, 1);
          ctx.rotate(Math.sin(p.t * 3) * 0.06);
          ctx.save();
          ctx.rotate(-0.25);
          box(ctx, -10, -12, 13, 11, 1, C.white, 2);
          line(ctx, 'M-10-12L-3.5-6L3-12', 1.6);
          ctx.restore();
          cel(ctx, 'M-15-3L11-3L10 12C3 14-6 14-13 12Z', '#b98a62', 3, 2.6);
          ink(ctx, 'M-15-3L11-3C9 5-11 6-15-3Z', '#cc9d72', 2.4);
          ctx.restore();
        },
        hair: (ctx) => ink(ctx, 'M-20-8C-20-3-17 0-13-2L-13-13Z', '#6b5548', 2.2),
        hat: (ctx) => {
          ctx.translate(0, -14);
          ctx.rotate(-0.08);
          cel(ctx, 'M-21 0C-25-13-14-19 0-18C14-19 26-14 22 0C10-4-10-4-21 0Z', '#5674a3', 4, 2.8);
          ink(ctx, 'M3-2C12-4 22-3 27 3C19 5 9 4 3-2Z', '#3d4a70', 2.6);
          ink(ctx, 'M3-15L12-15L12-7L7.5-4L3-7Z', C.gold, 2);
        },
        farHand: letter,
      }),
    // got up too early: the pillow is still on the cheek
    sleeper: (o) =>
      base(o, {
        cloth: '#a3b8dc',
        pants: '#a3b8dc',
        shoe: '#e59aa8',
        sole: '#f7d3d6',
        shoeS: 1.12,
        body: (ctx) => {
          inside(ctx, TORSO, () => line(ctx, 'M-9-32L-9 8M-2-32L-2 8M5-32L5 8M12-32L12 8', 2.4, '#7f98c2'));
          line(ctx, 'M3-28L4 4', 2);
          oval(ctx, 3.5, -18, 1.8, undefined, C.white, 1.4);
          oval(ctx, 4, -8, 1.8, undefined, C.white, 1.4);
        },
        hair: (ctx) => ink(ctx, 'M-20-6C-22-2-17 2-14-2L-12-12Z', '#8d7256', 2.2),
        browC: '#8d7256',
        cheek: (ctx) => line(ctx, 'M-9 6L-5 11M-6 4L-2 9M-10 10L-4 5', 1.6, '#d98f92'),
        hat: (ctx, p) => {
          const w = Math.sin(p.t * 3) * 3;
          cel(ctx, 'M-21-10C-19-26-12-36-1-38C12-37 21-28 22-12Z', '#7f98c2', 4, 2.8);
          inside(ctx, 'M-21-10C-19-26-12-36-1-38C12-37 21-28 22-12Z', () => {
            star(ctx, 8, -25, 4, C.gold, 0);
            star(ctx, -8, -20, 3, C.gold, 0);
          });
          limb(ctx, [-4, -34, -30 + w * 0.4, -42, -31 + w, -18], 10, '#7f98c2', 2.8);
          oval(ctx, -31 + w, -14, 5.5, undefined, C.white, 2.4);
          celBox(ctx, -23, -16, 47, 9, 4.5, C.white, 3, 2.8);
        },
        farHand: (ctx, p) => {
          ctx.translate(2, 6);
          ctx.rotate(Math.sin(p.t * 3) * 0.15);
          cel(ctx, 'M-7 0C-11-6-3-10 1-6C6-9 12-3 8 1C13 7 10 18 1 18C-9 19-11 7-7 0Z', '#c99b6e', 3, 2.4);
          oval(ctx, 0.5, 11, 4.5, 4, '#ecd0a8', 0);
          oval(ctx, -2, 0, 1.4, undefined, INK, 0);
          oval(ctx, 4, 0, 1.4, undefined, INK, 0);
          oval(ctx, 1.5, 3, 2, 1.4, INK, 0);
        },
      }),
    // takes the gnome for a walk
    gardener: (o) =>
      base(o, {
        cloth: '#c58f7a',
        pants: '#6f86a0',
        shoe: '#7c8a5c',
        sole: '#5c6a4a',
        body: (ctx) => {
          inside(ctx, TORSO, () => line(ctx, 'M-16-22L16-22M-16-14L16-14M-8-32L-8 8M6-32L6-14', 2, '#a56f62'));
          cel(ctx, 'M-13 3C-14-4-14-9-13-13L13-13C14-8 13-2 12.5 3C5 6-5 6-13 3Z', '#6f86a0', 3, 2.4);
          limb(ctx, [-8, -13, -7, -27], 5, '#6f86a0', 2);
          limb(ctx, [9, -13, 8, -27], 5, '#6f86a0', 2);
          oval(ctx, -8, -12, 1.8, undefined, C.gold, 1.2);
          oval(ctx, 9, -12, 1.8, undefined, C.gold, 1.2);
        },
        hair: (ctx) => ink(ctx, 'M-20-8C-21-2-17 1-13-1L-13-13Z', '#b98a4e', 2.2),
        hat: (ctx) => {
          ctx.translate(0, -13);
          ctx.rotate(-0.1);
          cel(ctx, 'M-15-3C-16-20 14-22 17-3Z', '#e2c27a', 4, 2.8);
          ink(ctx, 'M-15-4C-5-8 8-8 17-4L17-8C8-12-6-12-15-8Z', '#a65a55', 2);
          cel(ctx, 'M-31 1C-20-6 22-7 33 0C24 6-20 7-31 1Z', '#e2c27a', 2.5, 2.8);
          oval(ctx, 11, -11, 3.5, undefined, C.white, 1.6);
          oval(ctx, 11, -11, 1.5, undefined, C.gold, 0);
        },
        farHand: (ctx, p) => {
          ctx.translate(5, 8);
          ctx.rotate(Math.sin(p.t * 3) * 0.08);
          cel(ctx, 'M-8 11C-10 1-7-5 0-5C7-5 10 1 8 11Z', '#5f86b8', 3, 2.4);
          ink(ctx, 'M-7-5C-7 6 7 6 7-5Z', C.white, 2);
          oval(ctx, 0, -7, 6, 4.5, '#ecc09a', 2);
          oval(ctx, -2, -7, 1, undefined, INK, 0);
          oval(ctx, 3, -7, 1, undefined, INK, 0);
          cel(ctx, 'M-8-8C-5-18 0-24 4-26C6-20 7-14 8-8C3-10-3-10-8-8Z', '#d0524d', 2.5, 2.4);
        },
      }),
  };
  Art.TOWN = TOWN;
  const TOWN_IDS = Object.keys(TOWN),
    whole = (v) => Math.abs(Math.round(num(v, 1)));
  Art.CIRCUS = {}; // the artists of day 25, by o.look: 'acrobat' (a jumper), 'stilts', 'cannon' (walkers); art/zombies-late.js
  ZOMBIE_LOOKS.walker = (o) => (TOWN[o.look] || Art.CIRCUS[o.look] || TOWN[TOWN_IDS[whole(o.seed) % TOWN_IDS.length]])(o);

  ZOMBIE_LOOKS.runner = (o) => {
    const c = pick(['#d2785f', '#5f9fb0', '#8f7cc0'], o.seed, 2);
    return base(o, {
      cloth: c,
      pants: c,
      shoe: '#f1ede2',
      sole: '#e8757a',
      legW: 9.5,
      armW: 8.5,
      leg: 25,
      lean: 0.24,
      stride: 15,
      lift: 12,
      drag: 1,
      pump: true,
      s: 0.95,
      torso: 'M-10 3C-12-8-13-19-8-26C-3-30 6-30 10-25C13-18 11-8 10 3C4 5-4 5-10 3Z',
      near: [-5, -21],
      far: [7, -22],
      neck: [4, -43],
      body: (ctx) => {
        line(ctx, 'M3-28L3 4', 2);
        limb(ctx, [-9, -24, -10, 1], 4, C.white, 0);
        ink(ctx, 'M-3-29L3-25L9-28L9-25L3-22L-4-25Z', lt(c, 0.3), 2);
      },
      hair: (ctx) => {
        cel(ctx, 'M-20-8C-26-22-16-30-10-26C-9-34 2-34 4-28C10-33 18-28 16-20C6-24-8-22-13-12Z', '#8a5a44', 3, 2.6);
      },
      // a sleeping mask pushed up, worn as a headband
      hat: (ctx) => {
        line(ctx, 'M-20-9C-12-15 12-17 21-11', 4.5, '#7a6fb0');
        cel(
          ctx,
          'M-4-23C0-27 5-25 8-23C11-25 17-25 20-21C24-14 18-9 13-10C10-11 8-13 7-14C5-11 1-9-3-11C-8-14-7-20-4-23Z',
          '#8f82c9',
          2.5,
          2.4,
        );
        line(ctx, 'M-2-18C0-15 3-15 5-17M10-17C12-15 15-15 17-18', 1.9);
      },
      browC: '#8a5a44',
    });
  };

  // the bucket: dents and a tilt as it wears off
  const BUCKET = 'M-23 3L-15-27C-6-31 10-31 18-27L26 3C10 8-8 8-23 3Z';
  function bucket(ctx, a, t) {
    ctx.translate(1, -13);
    ctx.rotate(-0.1 + (1 - a) * 0.2 + Math.sin(t * 3) * 0.02);
    cel(ctx, BUCKET, C.steel, 6, 3);
    inside(ctx, BUCKET, () => {
      line(ctx, 'M-24-7C-6-2 10-2 26-7M-20-19C-6-15 8-15 24-19', 2, '#7f91a8');
      line(ctx, 'M14-24L19-3', 4.5, '#eef6f8');
      if (a < 0.7) ink(ctx, 'M-8-22C-2-25 3-20 1-15C-4-12-10-16-8-22Z', '#8496ad', 1.8);
      if (a < 0.4) {
        ink(ctx, 'M4-9C9-13 15-10 14-5C10-2 4-4 4-9Z', '#8496ad', 1.8);
        line(ctx, 'M-14 4L-10-6L-13-12', 2);
      }
    });
    ink(ctx, 'M-24.5 2C-8 7 10 7 27 2L27.5 6C10 12-8 12-25 6Z', lt(C.steel, 0.3), 2.6);
    line(ctx, 'M-23 4C-27 24 0 24 4 9', 2.4, '#7d8ca3');
  }
  // where a bucket or a helmet was: a bump with a plaster
  function plaster(ctx) {
    cel(ctx, 'M-10-21C-9-31 5-33 7-22Z', '#c7a0a8', 3, 2.4);
    ctx.save();
    ctx.translate(-2, -26);
    ctx.rotate(0.6);
    box(ctx, -6, -2.2, 12, 4.4, 2, '#ffe0b8', 1.5);
    ctx.restore();
  }
  Art.zombiePlaster = plaster;
  Art.zombieTorso = TORSO;
  ZOMBIE_LOOKS.bucket = (o) => {
    const L = TOWN[['gardener', 'office', 'sleeper'][whole(o.seed) % 3]](o),
      a = num(o.armour, 1),
      has = a > 0 && o.act !== 'cured' && (!o.flags || o.flags.bucket !== false);
    L.farHand = null;
    if (has) {
      L.tall = 105;
      L.crown = 17;
      L.hat = (ctx, p) => bucket(ctx, a, p.t);
      L.brow = false;
    } else L.hat = plaster;
    return L;
  };

  ZOMBIE_LOOKS.jumper = (o) => {
    if (o.look === 'acrobat' && Art.CIRCUS.acrobat) return Art.CIRCUS.acrobat(o);
    return Art.jumperLook(o);
  };
  Art.jumperLook = (o) => {
    const has = !o.flags || o.flags.pole !== false;
    return base(o, {
      cloth: '#e8b04f',
      pants: '#c9604f',
      bare: true,
      shoe: '#f1ede2',
      sole: '#c9604f',
      sleeveLen: 0,
      leg: 24,
      legW: 10,
      stride: has ? 13 : 9,
      lift: has ? 9 : 5,
      drag: 0.8,
      lean: has ? 0.1 : 0,
      hasPole: has,
      torso: 'M-10 3C-12-8-13-18-9-27C-6-24-1-22 3-23C7-22 10-24 11-27C15-18 12-8 11 3C4 6-4 6-10 3Z',
      body: (ctx) => {
        ink(ctx, 'M-12-11C-4-8 5-8 13-11L12.5-5C4-2-4-2-12-5Z', '#c9604f', 2);
        box(ctx, -4, -21, 13, 10, 1, C.white, 1.8);
        star(ctx, 2.5, -16, 3.6, '#c9604f', 0);
      },
      hair: (ctx) => {
        cel(ctx, 'M-20-4C-24-20-12-28 2-27C16-27 23-19 21-10C14-20 0-20-8-17C-12-14-13-9-14-4Z', '#5b4a63', 3, 2.6);
        limb(ctx, [4, -27, 6, -33, 12, -29], 2.6, '#5b4a63', 0);
      },
      face: (ctx) => ink(ctx, 'M9 5C6 3 2 4-1 8C4 8.5 7 8 9 7C12 8.5 16 8 19 6.5C16 3.5 12 3 9 5Z', '#5b4a63', 1.6),
      nearHand: (ctx, p) => {
        if (!has || p.act === 'ko' || p.act === 'cured') return;
        ctx.rotate(p.pole === undefined ? -0.32 : p.pole);
        limb(ctx, [-34, 0, 48, 0], 5.5, '#f0dca8', 2.4);
        ctx.fillStyle = '#c9604f';
        for (const x of [-26, -14, 26, 38]) ctx.fillRect(x, -1.6, 5, 3.2);
      },
      browC: '#5b4a63',
    });
  };

  // the road sign a zombie hides behind
  const OCTA = 'M-11-27L11-27L26-12L26 11L11 26L-11 26L-26 11L-26-12Z';
  function roadSign(ctx, a) {
    limb(ctx, [0, 40, 0, -10], 6, '#b8c4cf', 2.6);
    ctx.save();
    ctx.translate(0, -26);
    cel(ctx, OCTA, C.white, 4);
    ctx.save();
    ctx.scale(0.82, 0.82);
    cel(ctx, OCTA, '#e25a50', 5, 0);
    ctx.restore();
    // an open hand: stop
    ink(ctx, STOP_HAND, C.white, 0);
    if (a < 0.66) line(ctx, 'M-26-6L-15-10L-11-20M12 25L9 16L17 10', 2.2);
    if (a < 0.33) {
      ink(ctx, 'M27-12L15-10L17-18L13-26Z', '#7a6b86', 2.2);
      line(ctx, 'M-2-26L3-14L-3-5L5 6L2 14', 2.2);
    }
    ctx.restore();
  }
  ZOMBIE_LOOKS.sign = (o) => {
    const f = o.flags || {},
      a = num(o.armour, 1),
      has = a > 0 && f.sign !== false,
      down = !!f.signDown;
    return base(o, {
      cloth: '#e2a04a',
      pants: '#6a7391',
      shoe: '#6b5a4e',
      arm: [14, 15],
      gripped: has,
      body: (ctx) => {
        inside(ctx, TORSO, () => {
          ctx.fillStyle = '#f3efc0';
          ctx.fillRect(-20, -13, 40, 6);
          ctx.fillRect(-20, -3, 40, 5);
        });
        line(ctx, 'M3-24L3 4', 2);
        line(ctx, 'M-14-13L14-13M-14-7L14-7', 1.4);
      },
      hair: (ctx) => ink(ctx, 'M-20-6C-21 0-17 2-13-1L-13-12Z', '#5a4a44', 2.2),
      hat: (ctx) => {
        ctx.translate(0, -12);
        ctx.rotate(-0.06);
        cel(ctx, 'M-21 0C-23-22 20-25 24-1Z', '#f0b23f', 5, 2.8);
        ink(ctx, 'M-1-18C2-20 6-20 9-18L11-2L-1-1Z', '#f9cf6b', 2.2);
        cel(ctx, 'M-24 0C-10-5 14-6 32 0C28 5-20 6-24 0Z', '#f0b23f', 2.5, 2.6);
      },
      last: (ctx, p) => {
        if (!has || p.act === 'ko' || p.act === 'cured' || p.act === 'eat') return;
        const h = p.near;
        ctx.save();
        ctx.translate(h[0] + 4, h[1]);
        if (down) {
          ctx.translate(4, 16);
          ctx.rotate(1.3);
        } else ctx.rotate(p.signTilt || 0);
        roadSign(ctx, a);
        ctx.restore();
        Art.body.hand(ctx, h[0] + 1, h[1] + (down ? 6 : 12), L_HAND, base(o).skin);
      },
    });
  };
  const L_HAND = 'round';

  // the small one that sits on another's shoulders and later runs on its own
  ZOMBIE_LOOKS.rider = (o) =>
    base(o, {
      s: 0.68,
      cloth: pick(['#e08a8f', '#7fb0c9'], o.seed, 6),
      pants: '#7a7396',
      shoe: '#e59a5c',
      sole: C.white,
      sleeveLen: 1,
      bare: true,
      leg: 17,
      headS: 1.12,
      stride: 13,
      lift: 11,
      drag: 1,
      lean: 0.14,
      wild: true,
      neck: [3, -43],
      body: (ctx) => {
        inside(ctx, TORSO, () => line(ctx, 'M-18-17L18-17M-18-6L18-6', 4.5, C.white));
      },
      hair: (ctx) => ink(ctx, 'M-20-6C-22 2-17 4-13 0L-13-12ZM17-14C20-13 22-9 21-5L16-9Z', '#c98a4a', 2.4),
      hat: (ctx, p) => {
        const D = 'M-21-8C-23-31 21-33 23-9C9-14-8-13-21-8Z';
        cel(ctx, D, '#6fa7c9', 4, 2.8);
        inside(ctx, D, () => ink(ctx, 'M-6-32L6-32L10-6L-8-6Z', '#e8b04f', 1.8));
        ink(ctx, 'M12-12C20-15 29-12 32-7C24-6 16-7 12-12Z', '#e8757a', 2.4);
        limb(ctx, [1, -26, 1, -33], 4, C.steel, 2);
        ctx.save();
        ctx.translate(1, -34);
        ctx.scale(Math.cos(p.t * 15), 1);
        ink(ctx, 'M0 0C6-6 16-5 17 0C15 4 5 4 0 0C-6-6-16-5-17 0C-15 4-5 4 0 0Z', '#e8757a', 2.2);
        ctx.restore();
        oval(ctx, 1, -34, 2.6, undefined, C.gold, 1.8);
      },
    });

  const WIDE = 'M-20 5C-27-10-27-26-19-37C-9-43 14-43 21-36C29-25 27-9 21 5C9 10-9 10-20 5Z';
  // the big brother who gives a ride
  ZOMBIE_LOOKS.piggy = (o) => {
    const has = !o.flags || o.flags.rider !== false;
    return base(o, {
      tall: has ? 145 : 100,
      crown: has ? 6 : 0,
      leg: 20,
      legW: 14,
      hip: 10,
      torso: WIDE,
      cloth: '#8fae8a',
      pants: '#75698a',
      armW: 13,
      arm: [16, 16],
      near: [-14, -28],
      far: [16, -29],
      neck: [10, -47],
      reach: [30, -16],
      stride: 9,
      handS: 1.15,
      holds: has,
      body: (ctx) => {
        inside(ctx, WIDE, () => line(ctx, 'M-30-26C-10-20 10-20 30-26M-30-12C-10-6 10-6 30-12', 4.5, '#d3dcb4'));
      },
      back: (ctx, p) => {
        if (!has) return;
        ctx.save();
        ctx.translate(-15, -44 + Math.sin(p.w * TAU * 2) * 1.5);
        rider(ctx, o, p);
        ctx.restore();
      },
      hair: (ctx) => cel(ctx, 'M-20-2C-25-20-12-28 2-28C16-28 24-19 22-9C16-15 8-17 0-16C-8-15-13-12-14-3Z', '#6b5548', 3, 2.6),
      browC: '#6b5548',
    });
  };
  function rider(ctx, o, p) {
    const L = ZOMBIE_LOOKS.rider(Object.assign({}, o, { seed: num(o.seed, 1) + 3 }));
    ctx.save();
    ctx.scale(0.74, 0.74);
    ctx.rotate(-0.05 + Math.sin(p.w * TAU) * 0.06);
    const q = Object.assign({}, p, {
      dx: 0,
      dy: 15,
      lean: 0,
      hatDown: 0,
      legs: [
        [22, 8, 0.3],
        [16, 10, 0.3],
      ],
      near: [8, -46 + Math.sin(p.t * 6) * 3],
      far: [27, -40 - Math.sin(p.t * 6) * 3],
      head: [0, 0, Math.sin(p.t * 3) * 0.08],
    });
    Art.body.biped(ctx, L, q);
    ctx.restore();
  }

  // a furniture mover: broad and polite
  const BROAD = 'M-24 6C-32-10-38-34-31-50C-20-62 22-63 35-51C42-36 36-10 28 6C12 12-10 12-24 6Z';
  ZOMBIE_LOOKS.big = (o) =>
    base(o, {
      tall: 124,
      leg: 26,
      legW: 18,
      hip: 13,
      torso: BROAD,
      shade: 8,
      cloth: '#e0d3b8',
      pants: '#64789a',
      shoe: '#7a5a48',
      shoeS: 1.35,
      armW: 18,
      arm: [24, 23],
      sleeveLen: 1,
      near: [-25, -42],
      far: [28, -43],
      neck: [12, -65],
      reach: [42, -20],
      stride: 11,
      lift: 5,
      handS: 1.7,
      body: (ctx) => {
        cel(ctx, 'M-25 6C-29-4-31-14-32-22C-10-15 18-15 36-23C35-12 32-2 28 6C12 12-10 12-25 6Z', '#64789a', 6, 2.6);
        limb(ctx, [-20, -20, -17, -54], 8, '#64789a', 2.4);
        limb(ctx, [26, -21, 21, -55], 8, '#64789a', 2.4);
        oval(ctx, -20, -18, 3, undefined, C.gold, 1.8);
        oval(ctx, 26, -19, 3, undefined, C.gold, 1.8);
        box(ctx, -7, -14, 24, 14, 3, '#7389ab', 2.2);
        ink(ctx, 'M-1-14L-1-24L4-24L4-14M7-14L9-22L13-21L11-14', C.gold, 1.8);
      },
      hair: (ctx) => ink(ctx, 'M-20-6C-21 0-17 2-13-1L-13-12Z', '#6b5548', 2.2),
      hat: (ctx) => {
        ctx.translate(0, -12);
        cel(ctx, 'M-21 0C-25-17 20-22 23-1C8-6-8-5-21 0Z', '#c9604f', 4, 2.8);
        ink(ctx, 'M5-5C14-8 26-6 32 1C22 3 11 1 5-5Z', '#a94a45', 2.6);
      },
      browC: '#6b5548',
    });

  // somebody nobody has drawn yet: a zombie with a sheet of paper over the head and a question mark on it
  ZOMBIE_LOOKS.unknown = (o) =>
    base(o, {
      cloth: '#cfc6d6',
      pants: '#8f86a5',
      hat: (ctx) => {
        cel(ctx, 'M-22-28L20-31L25 12L-20 16Z', '#fff0d2', 5, 2.8);
        ctx.translate(2, 0);
        ctx.scale(-1, 1);
        line(ctx, 'M-7-13C-7-23 9-23 8-13C7-7 1-7 1-1M1 6L1 6.5', 4.5, '#c95f7a');
      },
    });
})();
