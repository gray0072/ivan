'use strict';

// School Defence — the posts the pupils build: Art.post(ctx, kind, { t, level, mastery, shoot, hp, seed, off, boost }) of
// spec/contracts.md. Every post faces right and fits a cell (100 × 82, up to 125 high), a pupil works it. Each level is
// visibly grander: 1 is home-made, 2 is built, 3 has gold and a joke. `shoot` is 0 just after a shot and 1 at rest.
// A new one: Art.postDraw.<id> = (ctx, o) with o.lv 1–3, o.k = shoot, o.hp, o.t, o.seed all set.

Art.postDraw = {};
Art.postMastery = {}; // id → { a: (ctx, o), b: (ctx, o) }: the whole post with this mastery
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
    puff,
    at,
    figure,
    rnd,
    pick,
    clamp,
    lerp,
    ease,
    out,
    back,
    num,
  } = Art.kit;
  const D = Art.postDraw;
  const METAL = '#6f7a99';
  // the pupil at the post; Art.postAlone(fn) runs a drawing without the pupils (the icons)
  let alone = false;
  const shadow = (...a) => {
    if (!alone) Art.kit.shadow(...a);
  };
  const worker = (ctx, seed, p, more) => {
    if (!alone) Art.worker(ctx, seed, p, more);
  };
  Art.postAlone = (fn) => {
    alone = true;
    try {
      fn();
    } finally {
      alone = false;
    }
  };

  // a pupil that throws by hand: k 0 the thing has just left the hand, 1 ready again
  function throwing(k, t) {
    const f = out(clamp(k / 0.3)),
      r = ease(clamp((k - 0.4) / 0.5)),
      a = lerp(lerp(-1.7, 0.7, f), -2.5, r);
    return {
      near: [-6 + Math.cos(a) * 21, -16 + Math.sin(a) * 21],
      nearBend: r > 0.5 ? -1 : 1,
      far: [lerp(-4, 15, r), lerp(-4, -12, r)],
      lean: lerp(lerp(-0.1, 0.24, f), -0.1, r),
      mood: 'focus',
      head: [0, Math.sin(t * 3) * 0.6, lerp(-0.1, 0.06, r)],
      legs: [
        [9, 0, 0],
        [-8, 0, 0],
      ],
    };
  }
  const idle = (t, seed) => {
    const b = Math.sin(t * 3 + seed);
    return { near: [-9 + b, 3], far: [12, 2], head: [0, b * 0.7, b * 0.03] };
  };
  // a small flag: the mark of the upper levels, silver at 2, gold at 3
  function flag(ctx, x, y, t, c, h = 26) {
    limb(ctx, [x, y, x, y - h], 3.5, METAL, 1.8);
    const w = Math.sin(t * 6) * 2.5;
    const p = new Path2D();
    p.moveTo(x + 1, y - h);
    p.quadraticCurveTo(x - 9, y - h - 4 + w, x - 19, y - h + 2 + w);
    p.lineTo(x - 13, y - h + 7 + w);
    p.lineTo(x - 19, y - h + 13 + w);
    p.quadraticCurveTo(x - 9, y - h + 9 + w, x + 1, y - h + 13);
    p.closePath();
    ink(ctx, p, c, 2.2);
  }
  function wheel(ctx, x, y, r, a = 0, c = C.wood2) {
    oval(ctx, x, y, r, r, c, 2.8);
    oval(ctx, x, y, r * 0.55, r * 0.55, lt(c, 0.3), 1.8);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const b = a + (i * Math.PI) / 3;
      ctx.moveTo(x - Math.cos(b) * r * 0.9, y - Math.sin(b) * r * 0.9);
      ctx.lineTo(x + Math.cos(b) * r * 0.9, y + Math.sin(b) * r * 0.9);
    }
    ctx.stroke();
    oval(ctx, x, y, r * 0.2, undefined, INK, 0);
  }
  // cracks and plasters on a worn thing round (x, y)
  function worn(ctx, x, y, hp, s = 1) {
    if (hp > 0.66) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    line(ctx, 'M-9-9L-3-4L-6 1L2 7', 2.4);
    if (hp < 0.34) {
      line(ctx, 'M4-12L8-5L3 0M-3-4L4-2', 2.2);
      ctx.save();
      ctx.rotate(0.6);
      box(ctx, -9, 6, 18, 6, 2.5, '#ffe0b8', 1.8);
      ctx.restore();
    }
    ctx.restore();
  }
  const CHALKS = ['#ffffff', '#ff8fae', '#ffd24a', '#7fd0f2', '#a7e08a'];
  const chalkStick = (ctx, x, y, a, c, l = 14) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    celBox(ctx, -3, -l, 6, l, 2.2, c, 1.8, 2);
    ctx.restore();
  };

  // ---- the Chalk Thrower ----
  function blackboard(ctx, x, y, w, h, gold, t) {
    limb(ctx, [x - w * 0.36, y + h, x - w * 0.42, 0], 5, C.wood2, 2.4);
    limb(ctx, [x + w * 0.36, y + h, x + w * 0.42, 0], 5, C.wood2, 2.4);
    celBox(ctx, x - w / 2 - 4, y - 4, w + 8, h + 8, 4, gold ? C.gold : C.wood, 4);
    box(ctx, x - w / 2 + 1, y + 1, w - 2, h - 2, 2, C.board, 2.2);
    // a drawing of a zombie, crossed out
    ctx.save();
    ctx.translate(x - w * 0.16, y + h * 0.5);
    const s = h / 46;
    ctx.scale(s, s);
    line(ctx, 'M-11-4C-12-15 12-15 11-3C11 10-10 11-11-4ZM-7-4L-2-3M2-4L7-3M-5 4L5 5', 2.2, 'rgba(255,255,255,0.9)');
    line(ctx, 'M-14 13L15-14', 2.8, '#ff9ab0');
    ctx.restore();
    ctx.save();
    ctx.translate(x + w * 0.3, y + h * 0.5);
    line(ctx, 'M-4-12L-4 8M0-12L0 8M4-12L4 8M-8 6L8-10', 2, 'rgba(255,255,255,0.8)');
    ctx.restore();
  }
  D.chalk = (ctx, o) => {
    const { t, lv, k, hp, seed } = o;
    shadow(ctx, 44, 12, -4, 0);
    if (lv >= 2) blackboard(ctx, -8, lv === 3 ? -98 : -88, lv === 3 ? 72 : 60, lv === 3 ? 52 : 46, lv === 3, t);
    if (lv === 3) {
      ctx.save();
      ctx.translate(-8, -104);
      star(ctx, 0, -7, 11, C.gold, 2.6);
      ctx.restore();
      flag(ctx, -44, -92, t, C.red, 22);
    }
    ctx.save();
    ctx.translate(-20, 0);
    const held = k > 0.6,
      more = { nearHand: held ? (g) => chalkStick(g, 0, 2, 0.6, pick(CHALKS, Math.floor(t), 1)) : null };
    if (lv === 3)
      more.hat = (g) => {
        cel(g, 'M-20-9L-16-28L-8-19L2-34L10-19L20-27L21-9C8-14-8-14-20-9Z', '#fffaf0', 3, 2.6);
        line(g, 'M-14-15L-9-18M-1-17L4-18M12-16L16-18', 1.8, '#c9c0d8');
      };
    worker(ctx, seed, Object.assign({ t }, o.off ? idle(t, seed) : throwing(k, t), o.off ? { mood: 'sad' } : null), more);
    ctx.restore();
    // the box of chalk on its stool, at level 2 a school desk, at level 3 a chalk organ
    const kick = k < 0.25 ? (1 - k / 0.25) * 3 : 0;
    ctx.save();
    ctx.translate(24 - kick, 0);
    if (hp < 0.5) ctx.rotate(0.06);
    if (lv === 1) {
      limb(ctx, [-9, -24, -12, 0], 5, C.wood2, 2.4);
      limb(ctx, [9, -24, 12, 0], 5, C.wood2, 2.4);
      celBox(ctx, -16, -30, 32, 7, 3, C.wood, 2.5);
    } else {
      limb(ctx, [-15, -26, -17, 0], 5, METAL, 2.4);
      limb(ctx, [15, -26, 17, 0], 5, METAL, 2.4);
      celBox(ctx, -21, -33, 42, 9, 3, lv === 3 ? '#edb876' : C.wood, 3);
      if (lv === 3) {
        celBox(ctx, -20, -25, 40, 17, 2, C.red, 4, 2.6);
        star(ctx, 0, -16.5, 6, C.gold, 1.8);
      }
    }
    const y = lv === 1 ? -30 : -33;
    if (lv < 3) {
      for (let i = 0; i < 3 + lv; i++) chalkStick(ctx, -9 + i * (lv === 1 ? 6 : 5), y - 7, -0.25 + i * 0.13, CHALKS[i % 5], 13);
      celBox(ctx, -14, y - 14, 28, 14, 2, C.blue, 3, 2.6);
      ctx.save();
      ctx.translate(0, y - 7);
      star(ctx, 0, 0, 4.5, '#ffffff', 0);
      ctx.restore();
    } else {
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.translate(-14 + i * 6, y - 3);
        ctx.rotate(0.55);
        celBox(ctx, -4, -27 - i * 2.5, 8.5, 28 + i * 2.5, 3, CHALKS[i], 2.4, 2.4);
        ctx.restore();
      }
      celBox(ctx, -19, y - 11, 38, 12, 4, C.gold, 3, 2.6);
      for (const x of [-11, 0, 11]) oval(ctx, x, y - 5, 2, undefined, INK, 0);
      if (k < 0.3) {
        puff(ctx, 34, y - 30, 5 + k * 26, 0.9 - k * 3, '#ffffff');
      }
    }
    worn(ctx, 0, y + 8, hp, 0.8);
    ctx.restore();
  };

  // ---- the Desk Wall ----
  function tippedDesk(ctx, x, y, h, c, hp, trim) {
    ctx.save();
    ctx.translate(x, y);
    limb(ctx, [-3, -h * 0.25, -27, -h * 0.25 + 6], 5.5, METAL, 2.4);
    limb(ctx, [-3, -h * 0.82, -27, -h * 0.82 + 6], 5.5, METAL, 2.4);
    const p = new Path2D();
    p.moveTo(-4, -2);
    p.lineTo(-4, -h + 4);
    p.quadraticCurveTo(-4, -h, 0, -h - 1);
    p.lineTo(16, -h - 5);
    p.quadraticCurveTo(20, -h - 5, 20, -h);
    p.lineTo(20, 2);
    p.quadraticCurveTo(20, 6, 16, 5);
    p.lineTo(0, 1);
    p.quadraticCurveTo(-4, 1, -4, -2);
    p.closePath();
    cel(ctx, p, c, 5);
    inside(ctx, p, () => {
      ctx.strokeStyle = dk(c, 0.2);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(6, -h * 0.9);
      ctx.quadraticCurveTo(10, -h * 0.6, 6, -h * 0.35);
      ctx.moveTo(13, -h * 0.75);
      ctx.quadraticCurveTo(15, -h * 0.45, 12, -h * 0.15);
      ctx.stroke();
    });
    if (trim) {
      celBox(ctx, -6, -h - 6, 28, 11, 3, trim, 3, 2.6);
      celBox(ctx, -6, -6, 28, 11, 3, trim, 3, 2.6);
      for (const v of [-h - 0.5, -0.5]) {
        oval(ctx, 1, v, 1.7, undefined, INK, 0);
        oval(ctx, 15, v, 1.7, undefined, INK, 0);
      }
    }
    worn(ctx, 9, -h * 0.55, hp, 1.1);
    ctx.restore();
  }
  function pencil(ctx, x, y, l, c) {
    ctx.save();
    ctx.translate(x, y);
    celBox(ctx, -5, -l, 10, l, 1, c, 3, 2.4);
    ink(ctx, 'M-5 0L0-13L5 0Z', '#f7d9a8', 0);
    ctx.translate(0, -l);
    ink(ctx, 'M-5 0L0-14L5 0Z', '#f7d9a8', 2.4);
    ink(ctx, 'M-2-8L0-14L2-8Z', INK, 1);
    ctx.restore();
  }
  D.desk = (ctx, o) => {
    const { t, lv, hp, seed } = o,
      shake = o.k < 0.4 ? Math.sin(o.k * 50) * 2 * (1 - o.k / 0.4) : 0;
    shadow(ctx, 46, 12, -2, 0);
    ctx.save();
    ctx.translate(-24, 0);
    worker(ctx, seed, {
      t,
      lean: 0.22,
      near: [21, -12],
      far: [22, -22],
      legs: [
        [4, 0, 0],
        [-14, 0, 0.1],
      ],
      mood: hp < 0.35 ? 'wow' : 'focus',
      head: [0, Math.sin(t * 3) * 0.6, -0.12],
    });
    ctx.restore();
    ctx.translate(shake, 0);
    if (hp < 0.4) ctx.rotate(-0.05);
    if (lv === 1) {
      ctx.save();
      ctx.translate(14, -70);
      ctx.rotate(0.12);
      limb(ctx, [-13, 0, -16, -17], 4.5, METAL, 2);
      limb(ctx, [9, 0, 11, -17], 4.5, METAL, 2);
      if (hp > 0.3) celBox(ctx, -17, -5, 32, 8, 3, C.teal, 3, 2.6);
      ctx.restore();
      tippedDesk(ctx, 10, 0, 66, C.wood, hp);
    } else if (lv === 2) {
      tippedDesk(ctx, -2, -2, 78, dk(C.wood, 0.12), hp);
      tippedDesk(ctx, 20, 0, 62, '#edb876', hp, C.steel);
      if (hp > 0.3) {
        ctx.save();
        ctx.translate(12, -72);
        ctx.rotate(-0.06);
        cel(ctx, 'M-15 0C-19-20-12-27 0-27C12-27 19-20 15 0Z', C.blue, 4, 2.8);
        celBox(ctx, -10, -15, 20, 14, 4, lt(C.blue, 0.2), 3, 2.4);
        line(ctx, 'M-5-27C-5-35 5-35 5-27', 3);
        ctx.restore();
      }
      line(ctx, 'M0 0', 0);
      limb(ctx, [-6, -34, 42, -38], 5, '#f4e3b8', 2.2, 'butt');
    } else {
      const cs = [C.red, C.yellow, C.teal, C.violet, C.orange];
      for (let i = 0; i < 5; i++) if (hp > 0.15 * i) pencil(ctx, -5 + i * 10.5, -8, 72 + (i % 2) * 9, cs[i]);
      tippedDesk(ctx, 22, 0, 58, '#edb876', hp, C.gold);
      celBox(ctx, -14, -46, 34, 38, 4, '#9fb2c8', 5);
      star(ctx, 3, -27, 11, C.gold, 2.4);
      for (const [x, y] of [
        [-9, -41],
        [15, -41],
        [-9, -13],
        [15, -13],
      ])
        oval(ctx, x, y, 2, undefined, INK, 0);
      flag(ctx, -10, -78, t, C.red, 24);
    }
  };

  // ---- the Water Balloon Catapult ----
  function waterBalloon(ctx, x, y, r, c = '#4fb4f0') {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(r / 14, r / 14);
    cel(ctx, 'M0 15C-14 13-17-1-13-8C-8-15 8-15 13-8C17-1 14 13 0 15Z', c, 5, 2.6);
    ink(ctx, 'M-3.5 19L0 14L3.5 19Z', c, 2);
    ink(ctx, 'M4-9C8-8 10-4 9-1C6-2 4-6 4-9Z', '#ffffff', 0);
    ctx.restore();
  }
  const BCOL = ['#4fb4f0', '#ff86a8', '#7d8cf0', '#5fd0b8'];
  D.balloon = (ctx, o) => {
    const { t, lv, k, hp, seed } = o,
      load = clamp((k - 0.45) / 0.35),
      fly = k < 0.12 ? k / 0.12 : 1,
      swing = k < 0.12 ? out(fly) : 1 - ease(clamp((k - 0.2) / 0.5));
    shadow(ctx, 46, 12, -2, 0);
    ctx.save();
    if (lv === 3) ctx.translate(-32, 0);
    else ctx.translate(-26, 0);
    worker(
      ctx,
      seed,
      o.off
        ? { t, ...idle(t, seed), mood: 'sad' }
        : {
            t,
            near: [lerp(8, 15, swing), lerp(-2, -24, swing)],
            far: [17, lerp(-4, -20, swing)],
            lean: lerp(-0.12, 0.12, swing),
            legs: [
              [7, 0, 0],
              [-9, 0, 0],
            ],
            mood: k < 0.4 ? 'happy' : 'focus',
            head: [0, Math.sin(t * 3) * 0.6, 0],
          },
    );
    ctx.restore();
    if (lv === 1) {
      // a big slingshot of two branches and a bicycle tube
      ctx.save();
      ctx.translate(18, 0);
      if (hp < 0.5) ctx.rotate(0.08);
      limb(ctx, [4, -36, 19, -46, 18, -72], 8, dk(C.wood2, 0.12), 2.8);
      const px = lerp(-24, 16, swing),
        py = lerp(-34, -62, swing);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(18, -68);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.strokeStyle = '#e8574c';
      ctx.lineWidth = 3;
      ctx.stroke();
      if (load > 0.05) waterBalloon(ctx, px + 4, py - 3, 12 * load, BCOL[seed % 4]);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-6, -70);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.strokeStyle = '#e8574c';
      ctx.lineWidth = 3;
      ctx.stroke();
      limb(ctx, [0, 0, 1, -38], 9, C.wood2, 2.8);
      limb(ctx, [0, -34, -9, -48, -6, -74], 8, C.wood2, 2.8);
      limb(ctx, [-14, -1, 16, -1], 7, C.wood2, 2.6);
      limb(ctx, [-5, -24, 6, -26], 6, '#f4e3b8', 2.2, 'butt');
      worn(ctx, 0, -14, hp, 0.7);
      ctx.restore();
      ctx.save();
      ctx.translate(39, 0);
      for (const [x, y, i] of [
        [-5, -19, 1],
        [6, -20, 2],
        [0, -25, 3],
      ])
        waterBalloon(ctx, x, y, 7, BCOL[i]);
      cel(ctx, 'M-12-17L12-17L9 1L-9 1Z', C.steel, 3, 2.6);
      line(ctx, 'M-11-11L11-11', 1.8, dk(C.steel));
      ctx.restore();
    } else if (lv === 2) {
      // a catapult of planks on wheels with a soup ladle
      ctx.save();
      ctx.translate(14, 0);
      if (hp < 0.5) ctx.rotate(-0.05);
      const a = lerp(-2.72, -1.15, swing),
        L = 56,
        ax = 6,
        ay = -34,
        tx = ax + Math.cos(a) * L,
        ty = ay + Math.sin(a) * L;
      limb(ctx, [-26, -14, 6, -48], 7, dk(C.wood, 0.15), 2.6);
      limb(ctx, [ax, ay, tx, ty], 8, '#edb876', 2.8);
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(a + Math.PI / 2);
      if (load > 0.05) waterBalloon(ctx, 0, -11, 14 * load, BCOL[(seed + 1) % 4]);
      cel(ctx, 'M-15-8L15-8C15 6-15 6-15-8Z', C.steel, 3, 2.6);
      ctx.restore();
      celBox(ctx, -34, -20, 66, 12, 3, C.wood, 4);
      limb(ctx, [26, -14, 6, -50], 7, C.wood, 2.6);
      oval(ctx, ax, ay, 5, undefined, C.gold, 2.4);
      celBox(ctx, 2, -56, 11, 10, 3, C.red, 2, 2.4);
      wheel(ctx, -22, -8, 11, swing);
      wheel(ctx, 22, -8, 11, swing);
      worn(ctx, 6, -14, hp, 0.7);
      flag(ctx, 30, -20, t, '#dfe8f0', 22);
      ctx.restore();
    } else {
      // a red pump with a glass tank and a brass trumpet
      ctx.scale(0.93, 0.93);
      ctx.translate(-5, 0);
      const kick = k < 0.2 ? (1 - k / 0.2) * 5 : 0,
        sq = k < 0.2 ? 0.06 : 0;
      ctx.save();
      ctx.translate(16 - kick, 0);
      if (hp < 0.5) ctx.rotate(-0.05);
      oval(ctx, -14, -56, 19, 22, '#d8f3fd', 0);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(-14, -56, 19, 22, 0, 0, TAU);
      ctx.clip();
      ctx.fillStyle = C.water;
      ctx.fillRect(-40, -60 + Math.sin(t * 3) * 2 + swing * 8, 60, 50);
      for (let i = 0; i < 4; i++) oval(ctx, -26 + i * 8, -38 - ((t * 14 + i * 9) % 22), 2.2, undefined, '#dff6ff', 0);
      ctx.restore();
      oval(ctx, -14, -56, 19, 22, null, 3);
      ink(ctx, 'M-4-70C0-66 2-60 1-55C-3-58-5-64-4-70Z', '#ffffff', 0);
      celBox(ctx, -22, -82, 16, 8, 3, C.gold, 2.5, 2.6);
      if (!o.off) {
        ctx.save();
        ctx.translate(-14, -72 + Math.sin(t * 3) * 1.5);
        ctx.scale(0.6, 0.6);
        duck(ctx);
        ctx.restore();
      }
      ctx.save();
      ctx.translate(8, -36);
      ctx.rotate(-0.72);
      ctx.scale(1 - sq, 1 + sq * 2);
      celBox(ctx, -6, -11, 36, 22, 4, C.gold, 5);
      cel(ctx, 'M28-11C36-12 42-17 46-20L46 20C42 17 36 12 28 11Z', C.gold, 5);
      if (load > 0.05) waterBalloon(ctx, 48, 0, 17 * load, BCOL[(seed + 2) % 4]);
      oval(ctx, 46, 0, 5, 20, dk(C.gold, 0.35), 2.8);
      ctx.restore();
      cel(ctx, 'M-32-34L26-34C32-34 32-28 30-22L26-10L-30-10Z', C.red, 6);
      oval(ctx, 0, -22, 8, 8, '#ffffff', 2.6);
      ctx.save();
      ctx.translate(0, -22);
      ctx.rotate(-2 + load * 3);
      line(ctx, 'M0 0L0-6', 2.4, C.red);
      ctx.restore();
      wheel(ctx, -20, -9, 12, swing, C.gold);
      wheel(ctx, 18, -9, 12, swing, C.gold);
      worn(ctx, 16, -24, hp, 0.7);
      if (k < 0.35)
        for (let i = 0; i < 5; i++) {
          const q = k / 0.35;
          oval(ctx, 42 + i * 6 + q * 14, -74 - i * 5 + q * q * 26 + (i % 2) * 8, 3 * (1 - q) + 1, undefined, '#9fe0fa', 1.5);
        }
      ctx.restore();
    }
  };
  function duck(ctx) {
    cel(ctx, 'M-14 6C-20-4-14-6-8-3C-6-8-9-18 0-19C10-20 12-10 8-5C16-4 15 8 6 9L-8 9Z', C.yellow, 3, 2.8);
    ink(ctx, 'M8-14L17-12L9-8Z', C.orange, 2.2);
    oval(ctx, 3, -13, 1.9, undefined, INK, 0);
    line(ctx, 'M-7 0C-4 4 1 4 4 1', 2.2, dk(C.yellow, 0.35));
  }

  // ---- the Soapy Floor: lies on the ground, the origin in the middle of the cell's lower part ----
  D.soap = (ctx, o) => {
    const { t, lv, seed } = o,
      k = o.k;
    ctx.translate(0, -20);
    const rx = 46,
      ry = 25;
    ink(
      ctx,
      'M-46 2C-52-14-30-26-10-23C8-32 40-28 44-12C54 2 40 20 16 21C-6 30-40 22-46 2Z',
      lv === 1 ? '#c5ebfa' : lv === 2 ? '#aee4f8' : '#a5dcf7',
      2.8,
      '#5f9fc4',
    );
    ink(ctx, 'M-34 0C-38-12-20-19-6-17C10-22 30-18 32-8C36 4 24 11 8 12C-10 17-32 12-34 0Z', '#e4f7fe', 0);
    if (lv === 3) {
      ctx.save();
      ctx.globalAlpha *= 0.75;
      ['#ffb3c8', '#ffe29a', '#b9efb0', '#a9d0ff'].forEach((c, i) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(-2, -2, 33 - i * 4.5, 14 - i * 2.6, 0, 3.5 + Math.sin(t) * 0.2, 5.9 + Math.sin(t) * 0.2);
        ctx.stroke();
      });
      ctx.restore();
    }
    // suds on the rim, more on every level
    const n = 5 + lv * 3;
    for (let i = 0; i < n; i++) {
      const a = rnd(seed, i) * 0.5 + (i / n) * TAU,
        r = 4 + rnd(seed, i + 30) * 3 + lv * 0.9;
      oval(ctx, Math.cos(a) * rx * 0.86, Math.sin(a) * ry * 0.8, r, r * 0.85, '#ffffff', 1.9, 0, '#7fb4d2');
    }
    if (lv === 1) {
      ctx.save();
      ctx.translate(-4, -4);
      ctx.rotate(-0.2);
      celBox(ctx, -14, -8, 28, 15, 6, C.pink, 4, 2.6);
      line(ctx, 'M-6-2L6-2', 2.2, '#ffd6e2');
      ctx.restore();
    } else if (lv === 2) {
      ctx.save();
      ctx.translate(-16, -4);
      cel(ctx, 'M-12-22L12-22L9 4L-9 4Z', C.teal, 4, 2.6);
      line(ctx, 'M-12-22C-10-36 10-36 12-22', 2.4);
      for (let i = 0; i < 4; i++) oval(ctx, -9 + i * 6, -23 - (i % 2) * 4, 5, undefined, '#ffffff', 1.9, 0, '#7fb4d2');
      ctx.restore();
      ctx.save();
      ctx.translate(16, 2);
      ctx.rotate(0.15);
      celBox(ctx, -12, -7, 24, 13, 5, C.pink, 3, 2.4);
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(-2, -6 + Math.sin(t * 3) * 1.5);
      ctx.scale(1.25, 1.25);
      ctx.rotate(Math.sin(t * 3) * 0.08);
      duck(ctx);
      ink(ctx, 'M-7-20C-6-30 8-30 8-19C3-22-3-22-7-20Z', '#ffffff', 2.2);
      ctx.restore();
    }
    for (let i = 0; i < 1 + lv; i++) {
      const q = ((t / Art.kit.BEAT) * 1 + i * 0.29 + rnd(seed, i + 60)) % 1,
        r = 3 + (i % 3) * 1.8;
      ctx.save();
      ctx.globalAlpha *= Math.sin(q * Math.PI);
      oval(ctx, -30 + i * 20 + Math.sin(q * 6 + i) * 4, -10 - q * 34, r, undefined, 'rgba(225,245,255,0.6)', 1.7, 0, '#6fa8cc');
      oval(ctx, -29 + i * 20 + Math.sin(q * 6 + i) * 4, -11 - q * 34, r * 0.25, undefined, '#fff', 0);
      ctx.restore();
    }
    if (k < 0.5)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU,
          q = k / 0.5;
        oval(
          ctx,
          Math.cos(a) * 40 * q,
          Math.sin(a) * 16 * q - 16 * Math.sin(q * Math.PI),
          4 * (1 - q),
          undefined,
          '#ffffff',
          1.6,
          0,
          '#7fb4d2',
        );
      }
  };

  // ---- the Ball Launcher ----
  const ball = (ctx, x, y, r = 6) => {
    oval(ctx, x, y, r, undefined, '#cfe84a', 2.2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x - r * 1.1, y, r * 0.9, -0.7, 0.7);
    ctx.stroke();
  };
  D.tennis = (ctx, o) => {
    const { t, lv, k, hp, seed } = o,
      kick = k < 0.5 ? 1 - k / 0.5 : 0,
      crank = o.off ? 0 : t * 9;
    shadow(ctx, 46, 12, -2, 0);
    ctx.save();
    ctx.translate(-27, 0);
    worker(
      ctx,
      seed,
      o.off
        ? { t, ...idle(t, seed), mood: 'sad' }
        : {
            t,
            near: [15 + Math.cos(crank) * 5, -11 + Math.sin(crank) * 6],
            far: [17, -15],
            lean: 0.06,
            mood: 'focus',
            head: [0, Math.sin(t * 9) * 0.7, 0],
          },
    );
    ctx.restore();
    ctx.save();
    ctx.translate(14, 0);
    if (hp < 0.5) ctx.rotate(0.05);
    if (lv === 1) {
      // a drainpipe on a stool, a net of balls
      limb(ctx, [-9, -30, -16, 0], 5.5, C.wood2, 2.4);
      limb(ctx, [9, -30, 16, 0], 5.5, C.wood2, 2.4);
      limb(ctx, [-13, -12, 13, -12], 4.5, C.wood2, 2);
      for (const [x, y] of [
        [-9, -56],
        [0, -60],
        [8, -56],
        [-4, -51],
        [5, -50],
      ])
        ball(ctx, x - 4, y);
      cel(ctx, 'M-19-55L11-55L4-40L-12-40Z', '#f0dca8', 3, 2.6);
      line(ctx, 'M-14-54L-8-41M-5-54L-3-41M4-54L1-41', 1.7);
      ctx.save();
      ctx.translate(-kick * 4, -34);
      celBox(ctx, -18, -8, 50, 16, 5, '#b9c4d2', 5);
      celBox(ctx, 26, -10, 9, 20, 3, C.teal, 3);
      oval(ctx, 34, 0, 2.5, 7, INK, 0);
      limb(ctx, [2, -9, 2, 9], 5, C.red, 2, 'butt');
      ctx.restore();
      worn(ctx, -4, -33, hp, 0.7);
    } else if (lv === 2) {
      for (const [x, y] of [
        [-12, -72],
        [-3, -76],
        [6, -74],
        [13, -70],
        [0, -69],
      ])
        ball(ctx, x, y, 6.5);
      cel(ctx, 'M-22-70L22-70L9-48L-9-48Z', C.yellow, 4);
      line(ctx, 'M-14-66L-6-51M0-66L0-51M14-66L6-51', 1.9, dk(C.yellow, 0.3));
      ctx.save();
      ctx.translate(20 - kick * 5, -36);
      celBox(ctx, -6, -10, 27, 20, 4, C.steel, 5);
      celBox(ctx, 16, -13, 10, 26, 4, C.red, 3);
      oval(ctx, 25, 0, 3, 9, INK, 0);
      ctx.restore();
      celBox(ctx, -24, -50, 44, 38, 7, C.teal, 6);
      oval(ctx, -3, -31, 11, 11, '#dff4f1', 2.6);
      ctx.save();
      ctx.translate(-3, -31);
      ctx.rotate(t * 9);
      line(ctx, 'M0-8L0 8M-7-4L7 4M-7 4L7-4', 2.4, dk(C.teal, 0.3));
      ctx.restore();
      wheel(ctx, -14, -8, 10, 0, METAL);
      wheel(ctx, 14, -8, 10, 0, METAL);
      worn(ctx, 9, -22, hp, 0.7);
      flag(ctx, -20, -48, t, '#dfe8f0', 40);
    } else {
      for (const [x, y] of [
        [-16, -84],
        [-6, -89],
        [5, -88],
        [15, -83],
        [-1, -80],
        [9, -79],
      ])
        ball(ctx, x, y, 7);
      cel(ctx, 'M-28-82L26-82L11-56L-13-56Z', C.gold, 5);
      star(ctx, -1, -70, 7, '#ffffff', 2);
      ctx.save();
      ctx.translate(20 - kick * 6, -39);
      for (const y of [-9, 9]) {
        celBox(ctx, -6, y - 7, 32, 14, 4, C.steel, 4, 2.8);
        celBox(ctx, 21, y - 9, 9, 18, 3, C.gold, 3, 2.6);
        oval(ctx, 29, y, 2.4, 6, INK, 0);
      }
      ctx.restore();
      celBox(ctx, -30, -60, 52, 48, 8, C.red, 7);
      for (const [x, d] of [
        [-14, 1],
        [6, -1],
      ]) {
        oval(ctx, x, -37, 10, 10, C.gold, 2.6);
        ctx.save();
        ctx.translate(x, -37);
        ctx.rotate(t * 10 * d);
        line(ctx, 'M0-7L0 7M-6-3.5L6 3.5M-6 3.5L6-3.5', 2.4, dk(C.gold, 0.4));
        ctx.restore();
      }
      celBox(ctx, -24, -23, 40, 7, 3, C.yellow, 2, 2.2);
      for (let i = 0; i < 4; i++) oval(ctx, -17 + i * 9, -19.5, 2, undefined, (Math.floor(t * 6) + i) % 4 === 0 ? '#ffffff' : C.orange, 0);
      wheel(ctx, -18, -8, 11, 0, METAL);
      wheel(ctx, 12, -8, 11, 0, METAL);
      worn(ctx, 14, -52, hp, 0.7);
      flag(ctx, -27, -58, t, C.blue, 44);
    }
    if (kick > 0.4) puff(ctx, 48, lv === 1 ? -36 : -40, 4 + (1 - kick) * 9, kick, '#ffffff');
    ctx.restore();
  };

  // ---- the Book Tower ----
  function book(ctx, x, y, w, h, c, flip) {
    celBox(ctx, x, y - h, w, h, 2.5, c, 3, 2.6);
    ctx.fillStyle = '#fff6dc';
    ctx.fillRect(flip ? x + 1.5 : x + w - 5.5, y - h + 3, 4, h - 6);
    ctx.fillStyle = lt(c, 0.5);
    ctx.fillRect(x + w * 0.3, y - h + h * 0.36, w * 0.36, h * 0.28);
  }
  // the pupil sits on top of the tower (standing would hide the lane above) and drops what is held up; y: the top
  function reader(ctx, o, y, thing) {
    const { t, k, seed } = o,
      held = k > 0.55,
      up = held ? ease(clamp((k - 0.55) / 0.3)) : 0,
      f = out(clamp(k / 0.25)),
      legs = [
        [21, 0, -0.6 + Math.sin(t * 6) * 0.1],
        [12, 1, -0.6 - Math.sin(t * 6) * 0.1],
      ];
    ctx.save();
    ctx.translate(-10, y);
    ctx.scale(0.84, 0.84);
    const p = o.off
      ? { t, ...idle(t, seed), mood: 'sad', dy: 13, legs }
      : {
          t,
          dy: 13,
          legs,
          near: held ? [lerp(8, -4, up), lerp(-6, -44, up)] : [lerp(4, 22, f), lerp(-40, -8, f)],
          far: held ? [lerp(12, 14, up), lerp(-6, -46, up)] : [lerp(16, 26, f), lerp(-42, -10, f)],
          nearBend: held ? -1 : 1,
          lean: held ? -0.06 * up : 0.2 * (1 - f * 0.4),
          mood: k < 0.4 ? 'happy' : 'focus',
          head: [0, up * 1.5, held ? -0.05 : 0.12],
        };
    worker(ctx, seed, p, { last: (g, q) => held && !o.off && at(g, (q.near[0] + q.far[0]) / 2, q.near[1] - 6, -0.06, 1, thing) });
    ctx.restore();
  }
  function heldBook(c) {
    return (g) => {
      celBox(g, -19, -12, 38, 16, 3, c, 4, 2.8);
      g.fillStyle = '#fff6dc';
      g.fillRect(-15, -1.5, 32, 4);
    };
  }
  D.books = (ctx, o) => {
    const { t, lv, hp, seed } = o,
      cs = [C.red, C.teal, C.violet, C.yellow, C.blue, C.orange, C.green];
    shadow(ctx, 44, 12, -4, 0);
    const top = lv === 1 ? -41 : lv === 2 ? -45 : -47,
      cover = lv === 3 ? C.gold : pick(cs, Math.floor(t / 2.5), 3);
    const tilt = hp < 0.5 ? (0.5 - hp) * 0.14 : 0;
    ctx.rotate(-tilt);
    if (lv === 1) {
      const w = [58, 52, 55, 49, 52];
      for (let i = 0; i < 4; i++)
        book(ctx, -31 + (i % 2) * 5 + (hp < 0.5 ? (rnd(i, 3) - 0.5) * 8 : 0), -i * 10.4, w[i], 11.5, cs[i % 7], i % 2);
      book(ctx, 22, 0, 24, 9, C.violet);
      ctx.save();
      ctx.translate(34, -9);
      ctx.rotate(0.08);
      book(ctx, -11, 0, 22, 8, C.yellow, 1);
      ctx.restore();
    } else {
      const W = lv === 2 ? 66 : 74,
        x = -W / 2 - 2;
      if (lv === 2) {
        limb(ctx, [38, 0, 27, top - 4], 5, C.wood2, 2.2);
        limb(ctx, [47, 0, 36, top - 4], 5, C.wood2, 2.2);
        for (let i = 1; i < 6; i++) limb(ctx, [38 - i * 1.9, -i * 10, 47 - i * 1.9, -i * 10], 4, C.wood2, 1.9);
      }
      celBox(ctx, x, top, W, -top, 4, lv === 3 ? '#b0683f' : C.wood, 6);
      const n = 2,
        sh = (-top - 12) / n;
      for (let r = 0; r < n; r++) {
        const y = top + 7 + r * sh;
        box(ctx, x + 6, y, W - 12, sh - 4, 2, '#7a4c3c', 2.2);
        let q = x + 8;
        for (let i = 0; q < x + W - 15; i++) {
          const bw = 6 + rnd(seed + r, i) * 4,
            bh = (sh - 6) * (0.72 + rnd(seed + r, i + 9) * 0.25);
          if (hp < 0.66 && i === 3 + r) {
            q += bw;
            continue;
          }
          celBox(ctx, q, y + sh - 5 - bh, bw, bh, 1.2, cs[(i + r * 3 + seed) % 7], 1.6, 1.9);
          q += bw + 0.6;
        }
      }
      if (lv === 3) {
        celBox(ctx, x - 5, top - 5, W + 10, 9, 3, C.gold, 3, 2.8);
        celBox(ctx, x - 4, -9, W + 8, 9, 2, C.gold, 3, 2.6);
        cat(ctx, x + W - 13, top - 5, t);
        flag(ctx, x + 3, top - 4, t, C.violet, 34);
      }
      worn(ctx, 6, top * 0.45, hp, 0.9);
    }
    reader(ctx, o, top, heldBook(cover));
  };
  // a cat asleep on the tower
  function cat(ctx, x, y, t) {
    const b = Math.sin(t * 3);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 1 + b * 0.03);
    limb(ctx, [-12, -4, -19, 2, -14, 12 + b * 2], 5, '#8d87a8', 2);
    cel(ctx, 'M-15 0C-18-12-6-16 2-14C10-15 18-10 16 0Z', '#8d87a8', 3, 2.4);
    ink(ctx, 'M3-6L4-17L9-13L14-17L16-6C16 2 4 2 3-6Z', '#a39dbd', 2.2);
    line(ctx, 'M6-6C7-4.5 8.5-4.5 9-6M11-6C12-4.5 13.5-4.5 14-6', 1.5);
    ctx.restore();
  }

  // the shared pieces, for art/posts-late.js and art/posts-mastery.js
  Art.postKit = {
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
    pencil,
    waterBalloon,
    duck,
    ball,
    book,
    cat,
    reader,
    heldBook,
    isAlone: () => alone,
  };

  // ---- a post nobody has drawn yet: a pupil with a parcel and a question mark ----
  D.unknown = (ctx, o) => {
    shadow(ctx, 42, 11, -2, 0);
    ctx.save();
    ctx.translate(-24, 0);
    worker(ctx, o.seed, { t: o.t, ...idle(o.t, 1), mood: 'wow' });
    ctx.restore();
    celBox(ctx, -4, -42, 44, 42, 4, C.wood, 6);
    line(ctx, 'M-4-30L40-30', 2.2, dk(C.wood));
    line(ctx, 'M11-24C11-34 26-34 25-24C24-18 18-18 18-13M18-7L18-6.5', 4.5, C.red);
  };

  Art.post = function (ctx, kind, o = {}) {
    const lv = clamp(Math.round(num(o.level, 1)), 1, 3),
      q = Object.assign({}, o, {
        lv,
        t: num(o.t, 0),
        k: clamp(num(o.shoot, 1)),
        hp: clamp(num(o.hp, 1)),
        seed: Math.abs(Math.round(num(o.seed, 1))),
      });
    figure(ctx, false, () => {
      if (q.boost) {
        ctx.save();
        ctx.globalAlpha *= 0.5 + Math.sin(q.t * 12) * 0.2;
        oval(ctx, 0, -2, 47, 15, 'rgba(255,226,90,0.55)', 3, 0, '#ffe45e');
        ctx.restore();
      }
      ctx.save();
      if (kind !== 'soap') ctx.translate(4, 0); // a little to the gate: air between the pupil and the barricade
      const m = q.mastery && Art.postMastery[kind];
      ((m && m[q.mastery]) || D[kind] || D.unknown)(ctx, q);
      ctx.restore();
      if (q.hp < 0.34 && kind !== 'soap' && kind !== 'lantern')
        for (let i = 0; i < 2; i++) {
          const a = ((q.t / Art.kit.BEAT) * 1 + i * 0.5) % 1;
          puff(ctx, 10 + i * 14, -58 - a * 26, 4 + a * 7, 0.55 * (1 - a), '#efe6f2');
        }
      if (q.off) {
        ctx.save();
        ctx.translate(4, -100 + Math.sin(q.t * 3) * 2);
        line(ctx, 'M-14 2C-14-8 0-8 0 1C0 8-9 8-9 2C-9-2-4-2-4 1M6 0L18-9M8-10L17 2', 3.5, C.violet);
        ctx.restore();
      }
      if (q.boost)
        for (let i = 0; i < 3; i++) {
          const a = ((q.t / Art.kit.BEAT) * 3 + i / 3) % 1;
          ctx.save();
          ctx.globalAlpha *= 1 - a;
          ctx.translate(-34 + i * 32, -30 - a * 50);
          ink(ctx, 'M5-15L-9 2L-1 2L-5 15L9-3L1-3Z', '#ffe45e', 2.2);
          ctx.restore();
        }
    });
  };
})();
