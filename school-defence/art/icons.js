'use strict';

// School Defence — the small pictures of the interface: Art.icon(ctx, id, size), Art.iconEl(id, size) of
// spec/contracts.md. A zombie and a teacher are shown by the head, a post by its thing, an upgrade by a sign of its own.
// ICON_VIEW.<id> = { box: [x, y, w, h] in art units that is fitted into the square, draw: (ctx) => {…} }.
// An id that is not here falls back to the figure's head or thing, then to a question mark. Last of the drawings in art/.

const ICON_VIEW = {};

(function () {
  const { TAU, INK, C, HEART, dk, lt, ink, cel, inside, line, oval, box, celBox, limb, star, figure, num } = Art.kit;
  const OPEN_HAND =
    'M-6 13C-10 4-9-2-7-6C-6-10-2-9-2-5L-2-15C-2-19 4-19 4-15L5-7L6-15C7-19 12-18 11.5-14L11-6L14-11C16-14 20-12 19-8' +
    'C18 0 17 8 12 15C7 20-2 19-6 13Z';
  const T = 0.4; // the moment a figure is frozen at
  const V = (id, bounds, draw) => {
    ICON_VIEW[id] = { box: bounds, draw };
  };

  // ---- heads ----
  const zhead = (kind, o, p, bounds, after, before) =>
    V(kind, bounds, (ctx) => {
      const q = Object.assign({ seed: 3, act: 'walk', armour: 1, flags: {} }, o);
      ctx.scale(-1, 1);
      const L = ZOMBIE_LOOKS[kind](q);
      if (before) before(ctx, L);
      L.head(ctx, Object.assign({ t: T, seed: q.seed, w: 0 }, p));
      if (after) after(ctx, L);
    });
  zhead('walker', { look: 'office', seed: 2 }, null, [-24, -33, 47, 59]);
  zhead('runner', { seed: 1 }, { t: 0.9 }, [-24, -34, 48, 60]);
  zhead('bucket', { seed: 4 }, null, [-31, -46, 60, 72]);
  zhead('jumper', { seed: 2 }, null, [-30, -47, 63, 83], null, (ctx) => {
    ctx.save();
    ctx.translate(-2, -6);
    ctx.rotate(-0.95);
    limb(ctx, [-44, 0, 44, 0], 7, '#f0dca8', 2.8);
    ctx.fillStyle = '#c9604f';
    for (const x of [-36, -24, 22, 34]) ctx.fillRect(x, -2, 6, 4);
    ctx.restore();
  });
  zhead('rider', { seed: 2 }, null, [-34, -40, 58, 66]);
  zhead('big', { seed: 2 }, null, [-34, -32, 58, 58]);
  zhead('strongman', { seed: 2 }, null, [-34, -36, 62, 60]);
  V('sign', [-33, -38, 65, 97], (ctx) => {
    ctx.scale(-1, 1);
    const o = { seed: 3, flags: {}, armour: 1 },
      L = ZOMBIE_LOOKS.sign(o);
    ctx.save();
    ctx.translate(-6, -4);
    L.head(ctx, { t: T, seed: 3 });
    ctx.restore();
    ctx.save();
    ctx.translate(11, 26);
    ctx.scale(0.72, 0.72);
    L.last(ctx, { near: [-4, 0], act: 'walk', signTilt: 0.06 });
    ctx.restore();
  });
  V('piggy', [-36, -62, 70, 88], (ctx) => {
    ctx.scale(-1, 1);
    const r = ZOMBIE_LOOKS.rider({ seed: 6 }),
      b = ZOMBIE_LOOKS.piggy({ seed: 3, flags: {} });
    ctx.save();
    ctx.translate(-12, -30);
    ctx.scale(0.74, 0.74);
    r.head(ctx, { t: T, seed: 6 });
    ctx.restore();
    ctx.translate(6, 0);
    b.head(ctx, { t: T, seed: 3 });
  });
  V('bus', [-126, -164, 252, 168], (ctx) => {
    ctx.scale(-1, 1);
    Art.zombieDraw.bus(ctx, { t: T, act: 'stand', noShadow: true });
  });
  const thead = (id, bounds, after) =>
    V(id, bounds, (ctx) => {
      const L = TEACHER_LOOKS[id]({});
      if (after) after(ctx, L, 0);
      L.head(ctx, { t: T, seed: 3, mood: 'happy' });
    });
  thead('chemistry', [-34, -44, 66, 66]);
  thead('craft', [-27, -31, 54, 58]);
  thead('pe', [-38, -29, 64, 52]);
  thead('cook', [-31, -42, 62, 62]);
  for (const g of ['boy', 'girl'])
    V(g, [-32, -36, 62, 64], (ctx) => {
      const o = { t: T, look: g, throw: 1, mood: 'happy' };
      Art.heroHead(ctx, o);
    });

  // ---- the posts: the thing without the pupil ----
  const post = (id, level, bounds) =>
    V(id, bounds, (ctx) => {
      Art.postAlone(() => Art.postDraw[id](ctx, { t: T, lv: level, level, k: 1, shoot: 1, hp: 1, seed: 2 }));
    });
  V('chalk', [-22, -31, 44, 38], (ctx) => {
    const c = ['#ffffff', '#ff8fae', '#ffd24a', '#7fd0f2', '#a7e08a'];
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.translate(-12 + i * 6, -8);
      ctx.rotate(-0.26 + i * 0.13);
      celBox(ctx, -4, -19, 8, 22, 3, c[i], 2, 2.4);
      ctx.restore();
    }
    celBox(ctx, -19, -13, 38, 18, 3, C.blue, 4);
    star(ctx, 0, -4, 6.5, '#ffffff', 0);
  });
  post('desk', 1, [-24, -92, 62, 100]);
  post('balloon', 1, [-50, -96, 100, 100]);
  post('soap', 1, [-52, -58, 106, 62]);
  post('tennis', 1, [-50, -96, 100, 100]);
  post('books', 1, [-36, -56, 88, 58]);

  // ---- what is counted ----
  V('parts', [-20, -20, 40, 40], (ctx) => {
    ctx.save();
    ctx.rotate(0.7);
    celBox(ctx, -4.5, -17, 9, 32, 2, '#c3cedb', 3, 2.6);
    line(ctx, 'M-4-4L4-7M-4 1L4-2M-4 6L4 3M-4 11L4 8', 1.8, '#7f8da5');
    celBox(ctx, -10, -20, 20, 9, 3, '#c3cedb', 3, 2.6);
    ctx.restore();
    ctx.save();
    ctx.translate(-6, 7);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) ctx.lineTo(Math.cos((i / 6) * TAU) * 12, Math.sin((i / 6) * TAU) * 12);
    ctx.closePath();
    ctx.fillStyle = C.gold;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.stroke();
    oval(ctx, 0, 0, 5, 5, dk(C.gold, 0.5), 2.4);
    ctx.restore();
  });
  V('heart', [-12.5, -12.5, 25, 25], (ctx) => {
    ctx.translate(0, 0.5);
    cel(ctx, HEART, C.red, 2.2, 2.2);
    oval(ctx, 4.5, -5, 2.4, 1.7, '#ffffff', 0, 0.5);
  });
  V('heartEmpty', [-12.5, -12.5, 25, 25], (ctx) => {
    ctx.translate(0, 0.5);
    ink(ctx, HEART, '#b9aec4', 2.2);
  });
  V('star', [-14, -14, 28, 28], (ctx) => {
    star(ctx, 0, 0.8, 12.5, C.gold, 2.6, 0, 0.5);
    star(ctx, 0.8, 0, 6.5, '#ffe694', 0, 0, 0.5);
  });
  V('starEmpty', [-14, -14, 28, 28], (ctx) => star(ctx, 0, 0.8, 12.5, '#cfc4d4', 2.6, 0, 0.5));
  V('vaccine', [-20, -24, 40, 44], (ctx) => {
    const D = 'M-9-12L9-12L9 12C9 17 5 18 0 18C-5 18-9 17-9 12Z';
    ink(ctx, D, '#eefaff', 0);
    inside(ctx, D, () => {
      ctx.fillStyle = '#ff8fc0';
      ctx.fillRect(-12, -4, 24, 26);
      ctx.fillStyle = '#ffc0dc';
      ctx.fillRect(3, -4, 3.5, 20);
    });
    ink(ctx, D, null, 2.8);
    celBox(ctx, -11, -21, 22, 10, 3, C.teal, 3, 2.8);
    ctx.save();
    ctx.translate(-0.5, 6);
    ctx.scale(0.55, 0.55);
    ink(ctx, HEART, '#ffffff', 0);
    ctx.restore();
  });

  // ---- the school ----
  const plank = (ctx, y, a, c) => {
    ctx.save();
    ctx.translate(0, y);
    ctx.rotate(a);
    celBox(ctx, -23, -6, 46, 12, 3, c, 3, 2.8);
    oval(ctx, -18, 0, 1.7, undefined, INK, 0);
    oval(ctx, 18, 0, 1.7, undefined, INK, 0);
    ctx.restore();
  };
  V('planks', [-26, -24, 52, 48], (ctx) => {
    box(ctx, -17, -22, 34, 44, 5, '#7a5570', 2.8);
    plank(ctx, 12, -0.16, '#d49a58');
    plank(ctx, -11, 0.18, '#edb876');
    plank(ctx, 1, -0.05, C.wood);
  });
  V('lockers', [-24, -26, 48, 52], (ctx) => {
    for (const x of [-21, 0]) {
      celBox(ctx, x, -23, 21, 46, 3, x ? '#4fa8d6' : '#3f8fbd', 4, 2.8);
      line(ctx, x ? 'M5-16L16-16M5-11L16-11' : 'M-16-16L-5-16M-16-11L-5-11', 2.2, '#24567a');
      box(ctx, x + 14, -1, 3.5, 9, 1.5, C.gold, 1.6);
    }
  });
  V('shutters', [-26, -26, 52, 52], (ctx) => {
    celBox(ctx, -20, -14, 40, 38, 2, '#a9bccf', 4, 2.8);
    line(ctx, 'M-19-6L19-6M-19 1L19 1M-19 8L19 8', 2.2, '#7488a2');
    ctx.save();
    ctx.beginPath();
    ctx.rect(-20, 14, 40, 10);
    ctx.clip();
    ctx.fillStyle = C.yellow;
    ctx.fillRect(-20, 14, 40, 10);
    ctx.fillStyle = INK;
    for (let x = -26; x < 24; x += 12) {
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x + 6, 14);
      ctx.lineTo(x + 12, 14);
      ctx.lineTo(x + 6, 24);
      ctx.fill();
    }
    ctx.restore();
    box(ctx, -20, 14, 40, 10, 1, null, 2.4);
    celBox(ctx, -24, -23, 48, 12, 4, C.gold, 3, 2.8);
  });
  const room = (n) => (ctx) => {
    celBox(ctx, -17, -24, 34, 47, 4, C.cream, 3, 2.8);
    celBox(ctx, -12, -19, 24, 42, 3, '#4fb56a', 4, 2.6);
    oval(ctx, 7, 4, 2.2, undefined, C.gold, 1.6);
    ctx.save();
    ctx.translate(-0.5, -8);
    ctx.scale(0.75, 0.75);
    ink(ctx, HEART, C.red, 2.6);
    ctx.restore();
    if (n > 1) {
      ctx.save();
      ctx.translate(-0.5, 10);
      ctx.scale(0.75, 0.75);
      ink(ctx, HEART, C.red, 2.6);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(18, 14);
    oval(ctx, 0, 0, 9, undefined, C.gold, 2.6);
    line(ctx, 'M-4.5 0L4.5 0M0-4.5L0 4.5', 3);
    ctx.restore();
  };
  V('room1', [-20, -26, 48, 52], room(1));
  V('room2', [-20, -26, 48, 52], room(2));
  const coin = (ctx, x, y, r) => {
    oval(ctx, x, y, r, undefined, C.gold, 2.6);
    oval(ctx, x, y, r * 0.55, undefined, '#ffe38a', 1.8, 0, '#c98a2a');
  };
  V('pocket', [-24, -24, 48, 48], (ctx) => {
    coin(ctx, -3, -13, 8);
    coin(ctx, 8, -11, 7);
    cel(ctx, 'M-19-6L19-6C21 8 18 21 0 21C-18 21-21 8-19-6Z', C.blue, 5, 2.8);
    line(ctx, 'M-15-0.5L15-0.5M-15 5C-14 13-8 16 0 16C8 16 14 13 15 5', 1.9, '#bcdcff');
  });
  V('fund', [-27, -25, 54, 48], (ctx) => {
    coin(ctx, 1, -17, 7);
    limb(ctx, [-10, 12, -11, 19], 8, '#f28aa6', 2.6);
    limb(ctx, [9, 12, 10, 19], 8, '#f28aa6', 2.6);
    cel(ctx, 'M-21 3C-21-10-10-14 1-14C10-14 14-11 17-6L23-5L23 6L16 9C12 16-2 17-10 15C-17 13-21 9-21 3Z', '#ff9db4', 5, 2.8);
    ink(ctx, 'M6-13L13-19L15-9Z', '#ff9db4', 2.4);
    oval(ctx, 12, -3, 1.8, undefined, INK, 0);
    line(ctx, 'M-5-9L6-9', 3);
    line(ctx, 'M-21 2C-27 0-24-6-22-3', 2.4);
  });
  V('workshop', [-24, -24, 48, 48], (ctx) => {
    ctx.save();
    ctx.rotate(0.75);
    limb(ctx, [0, 20, 0, -8], 7, C.red, 2.8);
    cel(ctx, 'M-10-13C-10-20-6-23-4-23L-4-15L4-15L4-23C8-22 10-18 10-13C10-7 5-4 0-4C-5-4-10-7-10-13Z', C.steel, 3, 2.8);
    ctx.restore();
    ctx.save();
    ctx.rotate(-0.75);
    limb(ctx, [0, 20, 0, -10], 6.5, C.wood2, 2.8);
    celBox(ctx, -12, -20, 23, 11, 3, C.steel, 3, 2.8);
    ctx.restore();
  });
  V('receipts', [-23, -25, 46, 50], (ctx) => {
    cel(ctx, 'M-14-22L14-22L14 21L9 17L4 21L0 17L-5 21L-9 17L-14 21Z', '#fffaf0', 4, 2.8);
    line(ctx, 'M-8-14L8-14M-8-8L3-8', 2.6, '#9a8fb0');
    line(ctx, 'M7 2C6-3-5-4-7 3M-7 3L-9-2M-7 3L-2 2M-7 7C-5 12 6 12 7 6M7 6L9 11M7 6L2 7', 2.6, '#3f9a4c');
  });
  V('bell', [-22, -25, 44, 48], (ctx) => {
    oval(ctx, 0, 15, 5, 5, dk(C.gold, 0.4), 2.6);
    cel(ctx, 'M-17 12C-13 6-13 0-12-7C-11-16-6-20 0-20C6-20 11-16 12-7C13 0 13 6 17 12Z', C.gold, 5, 2.8);
    oval(ctx, 0, -21, 3, undefined, C.gold, 2.4);
    line(ctx, 'M6-13C8-9 8-4 8 0', 2.6, '#fff2b8');
  });
  V('mop', [-23, -26, 46, 52], (ctx) => {
    ctx.save();
    ctx.rotate(0.35);
    limb(ctx, [0, 8, 0, -24], 6, C.wood, 2.8);
    cel(ctx, 'M-8 5L8 5C15 12 15 19 13 23C9 20 7 24 4 23C1 20-2 24-5 23C-8 20-11 23-14 21C-15 16-13 10-8 5Z', '#f6f1e4', 4, 2.6);
    line(ctx, 'M-4 10L-6 18M2 10L2 19M7 10L10 18', 1.8, '#b9b0c4');
    box(ctx, -9, 2, 18, 6, 2.5, C.red, 2.6);
    ctx.restore();
  });
  V('lamps', [-24, -26, 48, 52], (ctx) => {
    ctx.fillStyle = 'rgba(255,226,110,0.6)';
    ctx.beginPath();
    ctx.arc(0, -10, 20, 0, TAU);
    ctx.fill();
    limb(ctx, [0, 20, 0, 2], 6, '#6f7a99', 2.8);
    celBox(ctx, -10, 17, 20, 7, 2, '#6f7a99', 2, 2.6);
    oval(ctx, 0, -10, 12, 12, '#fff3b8', 2.8);
    celBox(ctx, -8, 0, 16, 5, 2, '#6f7a99', 2, 2.4);
    oval(ctx, 4, -14, 3, 2.4, '#ffffff', 0);
  });

  // ---- the hero ----
  V('slingshot', [-24, -26, 48, 52], (ctx) => {
    ctx.rotate(0.2);
    const b = 'M-13-18C-10 0 10 0 13-18';
    line(ctx, b, 7);
    line(ctx, b, 3.5, C.red);
    limb(ctx, [0, 22, 0, 2], 8, C.wood2, 2.8);
    limb(ctx, [0, 4, -12, -2, -13, -19], 7.5, C.wood2, 2.8);
    limb(ctx, [0, 4, 12, -2, 13, -19], 7.5, C.wood2, 2.8);
    limb(ctx, [0, 6, 0, 1], 4.5, C.wood2, 0);
    oval(ctx, 0, -4.5, 5.5, undefined, '#b7b3c4', 2.4);
  });
  V('hands', [-25, -24, 50, 48], (ctx) => {
    line(ctx, 'M-22-10L-11-10M-24 0L-13 0M-22 10L-11 10', 3.5, '#ff9440');
    cel(ctx, OPEN_HAND, '#ffd9b8', 4, 2.8);
    box(ctx, -5, 14, 17, 8, 3, C.blue, 2.6);
  });
  V('marbles', [-23, -21, 46, 42], (ctx) => {
    for (const [x, y, r, c] of [
      [-9, 6, 11, '#7fe0c4'],
      [10, 7, 10, '#ff9ab4'],
      [1, -9, 10, '#8fb8ff'],
    ]) {
      oval(ctx, x, y, r, undefined, c, 2.8);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(r / 10, r / 10);
      line(ctx, 'M-5 4C-3-3 3-1 4-6', 3, dk(c, 0.35));
      ctx.restore();
      oval(ctx, x + r * 0.35, y - r * 0.4, r * 0.25, undefined, '#ffffff', 0);
    }
  });
  V('ricochet', [-25, -24, 50, 46], (ctx) => {
    ctx.setLineDash([5, 5]);
    line(ctx, 'M-21-17L-2 11L15-10', 4, '#ff9440');
    ctx.setLineDash([]);
    celBox(ctx, -14, 12, 25, 8, 3, '#a9bccf', 2.5, 2.8);
    oval(ctx, 16, -12, 7, undefined, '#7fe0c4', 2.8);
    oval(ctx, 18.5, -14.5, 1.9, undefined, '#fff', 0);
    oval(ctx, -21, -17, 3, undefined, INK, 0);
  });
  V('bigshot', [-24, -23, 48, 46], (ctx) => {
    star(ctx, 0, 0, 23, '#ffe27a', 2.8, 0.2, 0.66, 10);
    ctx.translate(0, 1);
    Art.shotDraw.chestnut(ctx, { t: 0, still: true });
  });

  // ---- the last weeks: what comes from the gate from day 10 on, the bosses, what is built against them ----
  zhead('floater', { seed: 2 }, null, [-24, -55, 47, 81]);
  zhead('rubber', { seed: 2 }, null, [-32, -32, 70, 58]);
  zhead('football', { seed: 2 }, null, [-33, -36, 60, 62]);
  zhead('rockstar', { seed: 1 }, { eyes: 'sleepy' }, [-43, -59, 77, 98]);
  zhead('circus', { seed: 1 }, null, [-36, -55, 66, 81]);
  zhead('mayor', { seed: 1, phase: 2 }, null, [-32, -57, 64, 84]);
  zhead('acrobat', { seed: 2 }, null, [-26, -29, 49, 56]);
  zhead('stilts', { seed: 2 }, null, [-28, -57, 59, 83]);
  zhead('cannon', { seed: 2 }, null, [-26, -31, 52, 58]);
  const whole = (ctx, kind) => Art.zombie(ctx, kind, { t: T, act: 'walk', walk: 0.1, seed: 2, armour: 1, flags: {}, noShadow: true });
  V('shouter', [-79, -107, 101, 110], (ctx) => whole(ctx, 'shouter'));
  V('cart', [-84, -96, 104, 98], (ctx) => whole(ctx, 'cart'));
  V('digger', [-123, -157, 210, 159], (ctx) => whole(ctx, 'digger'));
  post('static', 1, [-7, -82, 64, 87]);
  post('foam', 1, [-12, -64, 59, 67]);
  post('lantern', 1, [-18, -92, 72, 96]);
  V('drone', [-47, -77, 98, 52], (ctx) => Art.drone(ctx, { t: T, k: 0, y: 0.6, noShadow: true }));
  // the band: a drum with its sticks
  V('band', [-26, -35, 53, 60], (ctx) => {
    limb(ctx, [6, -14, 21, -31], 4, C.wood, 2.2);
    limb(ctx, [-6, -14, -21, -31], 4, C.wood, 2.2);
    for (const d of [-1, 1]) oval(ctx, d * 5, -13, 4, undefined, C.wood, 2);
    const D = 'M-24-7L-22 17C-14 25 14 25 22 17L24-7Z';
    cel(ctx, D, C.red, 5, 2.8);
    inside(ctx, D, () => line(ctx, 'M-24-2L-12 21L0-1L12 21L24-2', 2.6, '#ffe694'));
    ink(ctx, D, null, 2.8);
    oval(ctx, 0, -7, 24, 8, '#fffaf0', 2.8);
  });
  // the masteries: the post's id with a or b
  const MASTERY = {
    chalk: [
      [-13, -73, 67, 78],
      [-27, -98, 82, 103],
    ],
    desk: [
      [-44, -113, 91, 116],
      [-38, -80, 100, 88],
    ],
    balloon: [
      [-59, -117, 100, 122],
      [-51, -82, 131, 98],
    ],
    soap: [
      [-55, -67, 114, 78],
      [-50, -47, 102, 53],
    ],
    tennis: [
      [-20, -67, 91, 70],
      [-19, -96, 77, 101],
    ],
    books: [
      [-44, -48, 100, 51],
      [-12, -98, 83, 104],
    ],
    static: [
      [-29, -114, 92, 117],
      [-17, -94, 87, 97],
    ],
    band: [
      [-28, -136, 89, 140],
      [-54, -98, 114, 102],
    ],
    drone: [
      [-16, -75, 67, 84],
      [-15, -100, 85, 110],
    ],
    foam: [
      [-11, -81, 57, 84],
      [-22, -76, 81, 80],
    ],
  };
  for (const id in MASTERY)
    for (const m of ['a', 'b'])
      V(id + m, MASTERY[id][m === 'a' ? 0 : 1], (ctx) =>
        Art.postAlone(() => Art.postMastery[id][m](ctx, { t: T, lv: 3, level: 3, mastery: m, k: 1, shoot: 1, hp: 1, seed: 2 })),
      );
  thead('physics', [-37, -43, 69, 62]);
  thead('head', [-23, -46, 46, 66]);
  V('helicopter', [-115, -72, 254, 124], (ctx) => Art.helicopter(ctx, { t: 0.05, k: 0 }));
  V('medal', [-29, -8, 57, 85], (ctx) => Art.medal(ctx, { t: 1 }));
  for (const l of ['easy', 'medium', 'hard']) V('medal-' + l, [-29, -8, 57, 85], (ctx) => Art.medal(ctx, { t: 1, level: l }));

  // teachers' upgrades: the head with a badge: 1 stronger (an arrow up), 2 sooner (a clock)
  for (const id of ['chemistry', 'craft', 'pe', 'cook', 'physics', 'head'])
    for (const n of [1, 2])
      V(id + n, [-26, -26, 52, 52], (ctx) => {
        ctx.save();
        ctx.translate(-26, -26);
        one(ctx, id, 47);
        ctx.restore();
        ctx.save();
        ctx.translate(15, 15);
        oval(ctx, 0, 0, 10, undefined, n === 1 ? '#7fd05f' : '#ffffff', 2.6);
        line(ctx, n === 1 ? 'M0 5L0-5M-4.5-1L0-5.5L4.5-1' : 'M0-5L0 0L4 2', 3);
        ctx.restore();
      });

  function question(ctx) {
    celBox(ctx, -20, -20, 40, 40, 8, C.cream, 4, 2.8);
    line(ctx, 'M-7-5C-7-14 8-14 7-5C6 0 0 0 0 5M0 11L0 11.5', 4.5, '#c95f7a');
  }
  function one(ctx, id, size) {
    let v = ICON_VIEW[id];
    if (!v) {
      const z =
        typeof ZOMBIE_LOOKS !== 'undefined' && Object.prototype.hasOwnProperty.call(ZOMBIE_LOOKS, id) && id !== 'unknown' ? id : null;
      if (z)
        v = {
          box: [-32, -48, 64, 72],
          draw: (g) => {
            g.scale(-1, 1);
            ZOMBIE_LOOKS[z]({ seed: 3, flags: {}, armour: 1 }).head(g, { t: T, seed: 3 });
          },
        };
      else if (TEACHER_LOOKS[id] && id !== 'unknown')
        v = { box: [-34, -42, 66, 66], draw: (g) => TEACHER_LOOKS[id]({}).head(g, { t: T, seed: 3, mood: 'happy' }) };
      else if (Art.postDraw[id] && id !== 'unknown')
        v = {
          box: [-50, -96, 100, 100],
          draw: (g) => Art.postAlone(() => Art.postDraw[id](g, { t: T, lv: 1, level: 1, k: 1, shoot: 1, hp: 1, seed: 2 })),
        };
      else v = { box: [-22, -22, 44, 44], draw: question };
    }
    const b = v.box,
      s = size / Math.max(b[2], b[3]);
    figure(ctx, false, () => {
      ctx.translate((size - b[2] * s) / 2 - b[0] * s, (size - b[3] * s) / 2 - b[1] * s);
      ctx.scale(s, s);
      v.draw(ctx);
    });
  }
  Art.icon = one;
  Art.iconEl = function (id, size) {
    const r = Math.max(1, Math.min(4, window.devicePixelRatio || 1)),
      c = document.createElement('canvas');
    c.width = c.height = Math.round(size * r);
    c.style.width = c.style.height = size + 'px';
    const g = c.getContext('2d');
    g.scale(c.width / size, c.height / size);
    one(g, id, size);
    return c;
  };
  Art.ICON_IDS = Object.keys(ICON_VIEW).concat(['nothing']);
})();
