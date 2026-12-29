'use strict';

// School Defence — the school on the left and its barricades. Art.school(ctx, w, h, o) and Art.barricade(ctx, o) of
// spec/contracts.md. The wall with a door for every lane faces the yard; the roof is seen from above, the hero stands on it.
// Art.school: w is the x of the foot of the wall (the x of cell 0, the origin of Art.yard's lanes), h the height of the
// canvas; o: { rows: 5, y0, cell: { w, h }, day, night, rain }. Without y0 and cell the wall fills the height.
// Art.schoolSpot(w, h, o) → { x, y, s }: where the hero's feet are and the scale to draw Art.hero with.

(function () {
  const { TAU, INK, C, dk, lt, ink, cel, inside, line, oval, box, celBox, limb, star, shadow, figure, rnd, clamp, num } = Art.kit;
  const WALL = 96,
    LEAN = 64; // the height of the wall and how far its top is shifted to the left, art units

  function plan(w, h, o) {
    const rows = Array.isArray(o.rows) ? o.rows.length : num(o.rows, 5),
      cell = o.cell || { w: h / (rows + 1.7) / 0.82, h: h / (rows + 1.7) },
      s = cell.w / 100;
    return { rows, s, LH: cell.h / s, W: w / s, Y: num(o.y0, cell.h) / s, H: h / s };
  }
  Art.schoolSpot = function (w, h, o = {}) {
    const p = plan(w, h, o);
    return { x: (p.W - LEAN - 42) * p.s, y: (p.Y + 2.5 * p.LH - WALL + 34) * p.s, s: p.s * 1.12 };
  };

  Art.school = function (ctx, w, h, o = {}) {
    const { rows, s, LH, W, Y, H } = plan(w, h, o),
      D = rows * LH,
      top = Y - WALL,
      night = !!o.night;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.scale(s, s);
    // the shadow at the foot of the wall
    ctx.fillStyle = 'rgba(120,70,110,0.16)';
    ctx.fillRect(W, Y, 13, D);
    const rx = W - LEAN; // the right edge of the roof
    // the roof
    const roof = '#7fa8b8';
    ctx.fillStyle = roof;
    ctx.fillRect(-20, top, rx + 20, D);
    ctx.strokeStyle = dk(roof, 0.16);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let y = top + 38; y < top + D; y += 38) {
      ctx.moveTo(-10, y);
      ctx.lineTo(rx, y);
    }
    for (let i = 0, y = top; y < top + D; y += 38, i++)
      for (let x = (i % 2) * 30 - 10; x < rx; x += 60) {
        ctx.moveTo(x, y);
        ctx.lineTo(x, Math.min(y + 38, top + D));
      }
    ctx.stroke();
    ctx.fillStyle = 'rgba(70,38,92,0.14)';
    ctx.fillRect(rx - 26, top, 14, D);
    // the back edge, the front edge and the edge over the doors: a parapet
    celBox(ctx, -20, top - 9, rx + 24, 14, 3, C.cream, 4);
    celBox(ctx, rx - 13, top - 9, 17, D + 12, 4, C.cream, 4);
    // ---- the wall to the yard, drawn flat: u along the lanes (down the screen), v up ----
    ctx.save();
    ctx.transform(0, 1, -LEAN / WALL, -1, W, Y);
    ctx.fillStyle = C.brick;
    ctx.fillRect(0, 0, D, WALL);
    ctx.strokeStyle = dk(C.brick, 0.2);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let v = 12, r = 0; v < WALL; v += 12, r++) {
      ctx.moveTo(0, v);
      ctx.lineTo(D, v);
      for (let u = (r % 2) * 13; u < D; u += 26) {
        ctx.moveTo(u, v);
        ctx.lineTo(u, v - 12);
      }
    }
    ctx.stroke();
    ctx.fillStyle = C.cream;
    ctx.fillRect(0, WALL - 9, D, 9);
    ctx.fillRect(0, 0, D, 5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(0, WALL - 9, D, 9);
    for (let i = 0; i < rows; i++) {
      const u = i * LH;
      // the frame of the door, the light corridor inside with its lockers
      ctx.fillStyle = C.cream;
      ctx.beginPath();
      ctx.roundRect(u + 9, -2, LH - 18, 82, [0, 0, 16, 16]);
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(u + 16, -2, LH - 32, 74, [0, 0, 11, 11]);
      ctx.clip();
      ctx.fillStyle = '#7a5570';
      ctx.fillRect(u, -2, LH, 90);
      ctx.fillStyle = '#96708a';
      ctx.fillRect(u + 28, -2, LH - 40, 60);
      ctx.fillStyle = '#e9c98f';
      ctx.fillRect(u + 16, 0, LH - 32, 9);
      ctx.restore();
      ctx.beginPath();
      ctx.roundRect(u + 16, -2, LH - 32, 74, [0, 0, 11, 11]);
      ctx.stroke();
      // the number of the door as dots, like on a die
      for (let n = 0; n <= i; n++) {
        ctx.fillStyle = C.red;
        ctx.beginPath();
        ctx.arc(u + LH / 2 + (n - i / 2) * 6.5, 76, 2.3, 0, TAU);
        ctx.fill();
      }
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, D, WALL);
    ctx.restore();
    // ---- the front to the player: x to the left from the corner, v up ----
    ctx.save();
    ctx.transform(-1, 0, -LEAN / WALL, -1, W, Y + D);
    const F = W + 20,
      wall = dk(C.brick, 0.12);
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, F, WALL);
    ctx.strokeStyle = dk(C.brick, 0.32);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let v = 12, r = 0; v < WALL; v += 12, r++) {
      ctx.moveTo(0, v);
      ctx.lineTo(F, v);
      for (let u = (r % 2) * 13; u < F; u += 26) {
        ctx.moveTo(u, v);
        ctx.lineTo(u, v - 12);
      }
    }
    ctx.stroke();
    ctx.fillStyle = dk(C.cream, 0.1);
    ctx.fillRect(0, WALL - 9, F, 9);
    ctx.fillRect(0, 0, F, 10);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(0, WALL - 9, F, 9);
    ctx.strokeRect(0, 0, F, 10);
    for (let i = 0; i < 3; i++) {
      const x = 22 + i * 62;
      ctx.fillStyle = C.cream;
      ctx.beginPath();
      ctx.roundRect(x, 24, 46, 52, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#a8dcee';
      ctx.fillRect(x + 6, 30, 34, 40);
      ctx.fillStyle = '#dcf4fa';
      ctx.beginPath();
      ctx.moveTo(x + 6, 52);
      ctx.lineTo(x + 24, 70);
      ctx.lineTo(x + 36, 70);
      ctx.lineTo(x + 6, 40);
      ctx.fill();
      ctx.strokeRect(x + 6, 30, 34, 40);
      ctx.beginPath();
      ctx.moveTo(x + 23, 30);
      ctx.lineTo(x + 23, 70);
      ctx.stroke();
    }
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, F, WALL);
    ctx.restore();
    roofThings(ctx, rx, top, D, LH);
    // rain and night: the whole building darker, then the lit doors and windows again
    if (night || o.rain) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-20, top - 9 < 0 ? -10 : top - 9);
      ctx.lineTo(rx + 4, top - 9);
      ctx.lineTo(W, Y);
      ctx.lineTo(W, Y + D);
      ctx.lineTo(-20, Y + D);
      ctx.closePath();
      ctx.clip();
      ctx.fillStyle = 'rgba(84,112,160,0.2)';
      if (o.rain) ctx.fillRect(-20, -400, W + 40, H + 800);
      if (night) {
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = '#7c83cc';
        ctx.fillRect(-20, -400, W + 40, H + 800);
      }
      ctx.restore();
    }
    if (night) {
      ctx.save();
      ctx.transform(0, 1, -LEAN / WALL, -1, W, Y);
      for (let i = 0; i < rows; i++) {
        ctx.fillStyle = '#ffd873';
        ctx.beginPath();
        ctx.roundRect(i * LH + 18, 0, LH - 36, 70, [0, 0, 10, 10]);
        ctx.fill();
        ctx.fillStyle = '#ffeeb4';
        ctx.fillRect(i * LH + 28, 0, LH - 46, 50);
      }
      ctx.restore();
      ctx.save();
      ctx.transform(-1, 0, -LEAN / WALL, -1, W, Y + D);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 3; i++) {
        const x = 28 + i * 62;
        ctx.fillStyle = '#ffdf7a';
        ctx.fillRect(x, 30, 34, 40);
        ctx.fillStyle = '#fff3bf';
        ctx.fillRect(x + 20, 30, 10, 40);
        ctx.strokeRect(x, 30, 34, 40);
        ctx.beginPath();
        ctx.moveTo(x + 17, 30);
        ctx.lineTo(x + 17, 70);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  };

  function roofThings(ctx, rx, top, D, LH) {
    // the clock turret at the back
    ctx.save();
    ctx.translate(Math.min(46, rx * 0.42), top + 70);
    shadow(ctx, 36, 9, -8, 0);
    celBox(ctx, -27, -58, 54, 58, 3, C.brick, 7);
    celBox(ctx, -31, -64, 62, 10, 3, C.cream, 4);
    cel(ctx, 'M-36-64L0-98L36-64Z', '#4fa39b', 7);
    oval(ctx, 0, -32, 17, 17, C.white, 3);
    line(ctx, 'M0-32L0-43M0-32L7-28', 3);
    for (let a = 0; a < 4; a++) oval(ctx, Math.sin((a * TAU) / 4) * 12.5, -32 + Math.cos((a * TAU) / 4) * 12.5, 1.3, undefined, INK, 0);
    limb(ctx, [0, -98, 0, -122], 3.5, '#6f7a99', 1.8);
    ink(ctx, 'M1-122C10-126 16-116 26-120L26-105C16-101 10-111 1-107Z', C.yellow, 2.2);
    ctx.restore();
    // an aerial for the radio, a vent, the hero's box with stones, a lost ball, a sleeping cat
    ctx.save();
    ctx.translate(26, top + LH * 1.75 + 14);
    shadow(ctx, 16, 5, -4, 0);
    celBox(ctx, -13, -20, 26, 20, 4, C.steel, 4);
    line(ctx, 'M-7-14L7-14M-7-9L7-9', 2, dk(C.steel));
    limb(ctx, [0, -20, 0, -58], 4, '#6f7a99', 1.9);
    line(ctx, 'M-13-54L13-54M-9-46L9-46M-5-38L5-38', 3);
    oval(ctx, 0, -60, 3.5, undefined, C.red, 1.9);
    ctx.restore();
    ctx.save();
    ctx.translate(24, top + LH * 3.45);
    shadow(ctx, 22, 6, -3, 2);
    ink(ctx, 'M-16 1C-24-2-24-12-14-14C-6-20 12-18 17-9C22-2 18 3 10 3L-10 3Z', '#ffb257', 2.6);
    ink(ctx, 'M8-14L10-22L15-16L21-20L21-10C22-4 10-3 8-10Z', '#ffb257', 2.4);
    line(ctx, 'M12-9C13-8 15-8 15-9M17-10C18-9 20-9 20-10', 1.6);
    line(ctx, 'M-8-15L-7-9M-1-17L0-10', 2.4, '#e08a35');
    limb(ctx, [-14, 0, -4, 5, 6, 2], 5, '#ffb257', 2);
    ctx.restore();
    ctx.save();
    ctx.translate(20, top + LH * 4.4);
    oval(ctx, 0, -8, 9, undefined, C.yellow, 2.4);
    line(ctx, 'M-7-12C-2-9-2-5-7-3M7-13C2-9 2-6 7-4', 1.8, C.white);
    ctx.restore();
    ctx.save();
    ctx.translate(rx - 30, top + LH * 2.5 + 58);
    for (const [x, y, r] of [
      [-10, 0, 6],
      [2, 1, 7],
      [-4, -8, 6],
    ])
      cel(ctx, stones(x, y, r), '#c3bfd0', 2.5, 2.3);
    ctx.restore();
  }
  function stones(x, y, r) {
    const p = new Path2D();
    p.ellipse(x, y, r, r * 0.85, 0.3, 0, TAU);
    return p;
  }

  // ---- a barricade in a doorway: level 0 desks, 1 planks, 2 lockers, 3 steel shutters; hp 0–1 (0: broken) ----
  // Drawn in the wall's own perspective: x to the yard, u along the wall (0 is the lane's foot line, the door is at
  // -56…8), v up. The origin is the foot of the wall on the foot line of the lane (0.86 of its height).
  const at = (x, u, v) => [x - (LEAN / WALL) * v, u - v];
  function poly(ctx, pts, fill, lw = 2.6) {
    ctx.beginPath();
    for (const p of pts) {
      const q = at(p[0], p[1], p[2]);
      ctx.lineTo(q[0], q[1]);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (lw) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  }
  // a box standing against the wall: from u0 to u1, v0 to v1, its face at x, d thick; tilt lifts its far end
  function slab(ctx, x, d, u0, u1, v0, v1, c, tilt = 0) {
    poly(
      ctx,
      [
        [x, u1, v0],
        [x - d, u1, v0],
        [x - d, u1, v1],
        [x, u1, v1],
      ],
      dk(c, 0.34),
    );
    poly(
      ctx,
      [
        [x, u0, v1 + tilt],
        [x - d, u0, v1 + tilt],
        [x - d, u1, v1],
        [x, u1, v1],
      ],
      lt(c, 0.35),
    );
    poly(
      ctx,
      [
        [x, u0, v0 + tilt],
        [x, u1, v0],
        [x, u1, v1],
        [x, u0, v1 + tilt],
      ],
      c,
    );
  }
  // lines on a face: [[u, v, u, v, …], …]
  function marks(ctx, x, list, w, c = INK) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    for (const l of list)
      for (let i = 0; i < l.length; i += 2) {
        const q = at(x, l[i], l[i + 1]);
        if (i) ctx.lineTo(q[0], q[1]);
        else ctx.moveTo(q[0], q[1]);
      }
    ctx.stroke();
  }
  function dot(ctx, x, u, v, r, c) {
    const q = at(x, u, v);
    oval(ctx, q[0], q[1], r, undefined, c, 0);
  }
  const crack = (ctx, x, u, v) =>
    marks(
      ctx,
      x,
      [
        [u, v, u + 7, v - 7, u + 3, v - 13, u + 11, v - 21],
        [u + 7, v - 7, u + 14, v - 8],
      ],
      2.2,
    );

  const LEVELS = [
    (ctx, hp) => {
      // two desks on their side, a chair on top
      if (hp > 0.6) {
        slab(ctx, 6, 12, -44, -16, 62, 68, C.teal);
        marks(
          ctx,
          6,
          [
            [-40, 68, -40, 84],
            [-20, 68, -20, 84],
          ],
          4.5,
        );
        marks(
          ctx,
          6,
          [
            [-40, 69, -40, 83],
            [-20, 69, -20, 83],
          ],
          1.8,
          '#a9b6cc',
        );
      }
      slab(ctx, 9, 9, -57, -25, 0, hp > 0.3 ? 62 : 34, '#edb876', hp < 0.5 ? -6 : 0);
      slab(ctx, 13, 9, -25, 9, 0, 55, C.wood, hp < 0.35 ? 7 : 0);
      marks(
        ctx,
        9,
        [
          [-50, 12, -50, 30],
          [-42, 20, -42, hp > 0.3 ? 46 : 28],
        ],
        1.9,
        dk(C.wood, 0.2),
      );
      marks(
        ctx,
        13,
        [
          [-17, 14, -17, 38],
          [-5, 22, -5, 46],
        ],
        1.9,
        dk(C.wood, 0.25),
      );
      if (hp < 0.66) crack(ctx, 13, -20, 48);
      if (hp < 0.4) crack(ctx, 9, -52, 32);
    },
    (ctx, hp) => {
      // the same, planks nailed over it
      slab(ctx, 8, 9, -57, 9, 0, 58, C.wood);
      marks(
        ctx,
        8,
        [
          [-34, 0, -34, 58],
          [-13, 0, -13, 58],
        ],
        2,
      );
      const P = [
        [10, 22, 0],
        [34, 46, 5],
        [58, 70, -5],
      ];
      P.forEach((p, i) => {
        if (hp > 0.15 + i * 0.25) {
          slab(ctx, 15, 6, -62, 14, p[0], p[1], i % 2 ? '#edb876' : '#d49a58', p[2]);
          for (const u of [-57, 8]) dot(ctx, 15, u, (p[0] + p[1]) / 2 + (u < 0 ? p[2] * 0.9 : 0), 1.9, INK);
        }
      });
      if (hp < 0.66) crack(ctx, 15, -34, 34);
      if (hp < 0.4) crack(ctx, 8, -14, 52);
    },
    (ctx, hp) => {
      // three lockers of the changing room
      for (let i = 0; i < 3; i++) {
        const u = -58 + i * 22.5,
          c = ['#3f8fbd', '#4fa8d6', '#3f8fbd'][i],
          low = hp < 0.35 && i === 1,
          x = low ? 22 : 13 + (hp < 0.6 && i === 2 ? 6 : 0),
          top = low ? 52 : 74;
        slab(ctx, x, 14, u, u + 22.5, 0, top, c);
        marks(
          ctx,
          x,
          [
            [u + 6, top - 9, u + 16, top - 9],
            [u + 6, top - 15, u + 16, top - 15],
            [u + 6, top - 21, u + 16, top - 21],
          ],
          2.2,
          dk(c, 0.4),
        );
        marks(ctx, x, [[u + 17, top - 34, u + 17, top - 42]], 4, C.gold);
        if (i === 0) dot(ctx, x, u + 9, 24, 4, C.pink);
        if (hp < 0.66 && i !== 1) crack(ctx, x, u + 3, 32);
      }
    },
    (ctx, hp) => {
      // a roller shutter with a yellow and black foot
      slab(ctx, 13, 12, -58, 10, 0, 74, '#a9bccf');
      const l = [];
      for (let v = 20; v < 70; v += 9) l.push([-58, v, 10, v]);
      marks(ctx, 13, l, 2.2, '#7488a2');
      marks(ctx, 13, [[-52, 68, -52, 24]], 4, '#dfeaf2');
      for (let i = 0; i < 6; i++)
        poly(
          ctx,
          [
            [13, -58 + i * 11.3, 2],
            [13, -52 + i * 11.3, 2],
            [13, -47 + i * 11.3 > 10 ? 10 : -47 + i * 11.3, 13],
            [13, -53 + i * 11.3, 13],
          ],
          i % 2 ? INK : C.yellow,
          0,
        );
      marks(ctx, 13, [[-58, 14, 10, 14]], 2.4);
      slab(ctx, 17, 16, -61, 13, 74, 87, C.gold);
      for (const u of [-54, -34, -14, 6]) dot(ctx, 17, u, 80.5, 2.2, INK);
      if (hp < 0.66) {
        poly(
          ctx,
          [
            [13, -40, 52],
            [13, -30, 58],
            [13, -22, 50],
            [13, -28, 40],
            [13, -38, 42],
          ],
          '#8296b0',
          2,
        );
      }
      if (hp < 0.4) {
        poly(
          ctx,
          [
            [13, -12, 36],
            [13, -2, 40],
            [13, 3, 30],
            [13, -6, 24],
          ],
          '#8296b0',
          2,
        );
        crack(ctx, 13, -52, 66);
      }
    },
  ];
  Art.barricade = function (ctx, o = {}) {
    const hp = clamp(num(o.hp, 1)),
      level = clamp(Math.round(num(o.level, 0)), 0, 3),
      sd = num(o.seed, 1);
    figure(ctx, false, () => {
      if (hp <= 0) {
        // broken: the boards lie before an open door
        const c = level > 1 ? '#7f9cb8' : C.wood;
        for (let i = 0; i < 5; i++) {
          ctx.save();
          ctx.translate(2 + rnd(sd, i) * 26, -46 + i * 11);
          ctx.rotate(-0.9 + rnd(sd, i + 20) * 1.8);
          celBox(ctx, -13, -4, 26, 8, 2, i % 2 ? c : lt(c, 0.2), 2, 2.4);
          ctx.restore();
        }
        return;
      }
      ctx.translate(-9, 0); // deep in the door: the pupil of the first column needs the room
      ctx.fillStyle = 'rgba(70,38,92,0.18)';
      ctx.beginPath();
      ctx.moveTo(-4, -58);
      ctx.lineTo(20, -58);
      ctx.lineTo(22, 12);
      ctx.lineTo(-4, 12);
      ctx.fill();
      LEVELS[level](ctx, hp);
      if (hp < 0.4) {
        ctx.save();
        ctx.translate(24, 4);
        ctx.rotate(0.5);
        celBox(ctx, -9, -3, 18, 6, 2, level > 1 ? '#9fb2c8' : '#edb876', 2, 2.2);
        ctx.restore();
      }
    });
  };
})();
