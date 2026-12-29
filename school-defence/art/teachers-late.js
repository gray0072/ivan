'use strict';

// School Defence — the teachers of the last weeks: physics (hair on end, a lightning ball in the hand; `act`: the power
// surge) and the head teacher (the big brass bell; `act`: rings it for all she is worth). After art/people.js and
// art/posts-late.js (Art.bolt, Art.musicNote). A teacher is a look for Art.teacherBase, see TEACHER_LOOKS in art/people.js.

(function () {
  const { TAU, C, INK, dk, lt, ink, cel, inside, line, oval, box, celBox, limb, star, at } = Art.kit;
  const SHOCK =
    'M-18 1C-24-3-28-8-33-9C-28-13-27-15-31-22C-24-20-22-22-23-31C-17-27-14-28-11-38C-7-31-4-30 2-39C5-31 8-30 15-36C15-28 17-26 25-28' +
    'C22-21 22-18 28-14C23-13 21-10 20-5C16-9 12-11 9-15C3-11-6-10-12-10C-13-5-14-2-18 1Z';

  TEACHER_LOOKS.physics = () =>
    Art.teacherBase({
      cloth: '#f4f1fa',
      skin: C.skins[2],
      hairC: '#e9e6f2',
      pants: '#4a64a8',
      shoe: '#ffc83d',
      torso: 'M-15 13C-17-4-17-24-12-33C-5-38 9-38 14-32C18-24 17-4 16 13C7 16-7 16-15 13Z',
      body: (ctx) => {
        // a waistcoat with a bolt under the open coat, a bow tie, pens
        ink(ctx, 'M-3-37L11-36L10 13L0 14Z', '#ffc83d', 2.2);
        at(ctx, 5, -10, 0, 1, (g) => ink(g, 'M2-9L-5 2L0 2L-2 10L6-2L1-2Z', '#4a64a8', 1.5));
        ink(ctx, 'M4-33L-4-38L-4-28ZM4-33L12-38L12-28Z', '#e8574c', 2);
        oval(ctx, 4, -33, 2.4, undefined, '#e8574c', 1.7);
        line(ctx, 'M-13-13L-5-13', 2);
        limb(ctx, [-11, -14, -11, -20], 2.6, C.blue, 1.3);
        limb(ctx, [-7, -14, -7, -19], 2.6, C.green || '#4fb56a', 1.3);
      },
      hair: (ctx, p) => {
        const j = p && p.act === 'act' ? 1.05 + Math.sin(p.t * 30) * 0.05 : 1;
        ctx.scale(j, j);
        cel(ctx, SHOCK, '#e9e6f2', 4, 2.6);
      },
      face: (ctx) => {
        line(ctx, 'M-14-1L-4 0', 3, '#e8574c');
        oval(ctx, 3, 0, 7.5, 7.5, 'rgba(255,255,255,0.3)', 2.6, 0, '#e8574c');
        oval(ctx, 15, 0, 6, 7.2, 'rgba(255,255,255,0.3)', 2.6, 0, '#e8574c');
        ink(ctx, 'M8 7C3 5-2 8-3 11C2 12 6 11 9 9C12 11 16 11 19 9C17 6 12 5 8 7Z', '#e9e6f2', 1.8);
      },
      farHand: (ctx, p) => {
        const s = p.act === 'act' ? 1 + p.swing * 0.35 : 1,
          a = Math.floor(p.t * 6);
        ctx.translate(2, -4);
        ctx.scale(s, s);
        celBox(ctx, -7, -7, 14, 9, 3, '#4d4560', 2, 2.2);
        if (p.act === 'act') {
          ctx.fillStyle = 'rgba(255,240,140,' + 0.45 * p.swing + ')';
          ctx.beginPath();
          ctx.arc(0, -20, 27, 0, TAU);
          ctx.fill();
        }
        oval(ctx, 0, -20, 14, 14, '#6a58c9', 2.6);
        ctx.lineCap = 'round';
        for (let i = 0; i < 4; i++) {
          const q = (i / 4) * TAU + (a % 3) * 0.5,
            x = Math.cos(q) * 11,
            y = -20 + Math.sin(q) * 11;
          ctx.strokeStyle = i % 2 ? '#bff4ff' : '#fff3a0';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, -20);
          ctx.lineTo(x * 0.5 + (i % 2 ? 2 : -2), -20 + (y + 20) * 0.5 + (a % 2 ? 2 : -2));
          ctx.lineTo(x, y);
          ctx.stroke();
        }
        oval(ctx, 0, -20, 3.4, undefined, '#ffffff', 0);
        oval(ctx, -5, -26, 3, 2, 'rgba(255,255,255,0.7)', 0, -0.6);
      },
      last: (ctx, p) => {
        if (p.act !== 'act' || p.swing < 0.3) return;
        const [x, y] = p.far;
        for (let i = 0; i < 4; i++) {
          const q = -2.6 + i * 0.75,
            r = 34 + p.swing * 14;
          at(ctx, x + Math.cos(q) * r, y - 22 + Math.sin(q) * r, q + 1.57, 0.9 * p.swing, (g) =>
            ink(g, 'M3-10L-6 2L0 2L-3 11L7-3L1-3Z', '#ffe45c', 2),
          );
        }
      },
      act: [
        [-22, -52],
        [39, -36],
      ],
    });

  TEACHER_LOOKS.head = () =>
    Art.teacherBase({
      cloth: '#7a3f78',
      skin: C.skins[3],
      hairC: '#5d5470',
      pants: '#7a3f78',
      shoe: '#4d2f56',
      lash: true,
      sleeveLen: 2,
      torso: 'M-18 16C-20 0-16-10-13-18C-15-26-14-31-11-34C-5-38 9-38 14-32C17-26 15-20 14-16C16-8 20 2 19 16C8 20-8 20-18 16Z',
      body: (ctx) => {
        ink(ctx, 'M-5-36L4-19L13-35L9-38L-1-38Z', '#fff4e2', 2.2);
        line(ctx, 'M4-19L4 16M-15-4C-8-1 10-1 17-4', 2);
        for (let i = 0; i < 5; i++) oval(ctx, -3 + i * 3.6, -31 + Math.sin((i / 4) * Math.PI) * 4.5, 2.3, undefined, '#ffffff', 1.3);
        // a brooch: a tiny owl
        oval(ctx, -9, -19, 4.4, 5, C.gold, 1.8);
        oval(ctx, -10.5, -20, 1.3, undefined, INK, 0);
        oval(ctx, -7.5, -20, 1.3, undefined, INK, 0);
        for (const y of [-11, 4]) oval(ctx, 8, y, 1.9, undefined, C.gold, 1.4);
      },
      hairBack: (ctx) => {
        cel(ctx, 'M-6-24C-14-34-9-45 2-44C13-44 17-33 9-24Z', '#5d5470', 4, 2.6);
        line(ctx, 'M-4-37C1-41 7-40 9-36', 1.8, lt('#5d5470', 0.3));
      },
      hair: (ctx) => {
        cel(ctx, 'M-19 4C-24-12-15-25 1-25C16-25 23-15 20-5C17-13 12-17 6-18C-1-11-8-9-13-8C-13-3-14 1-15 4Z', '#5d5470', 3, 2.6);
        ink(ctx, 'M6-18C1-23-6-25-10-23C-5-19 0-16 2-13Z', '#e9e6f2', 1.6); // one silver lock
        limb(ctx, [-8, -42, 14, -30], 3.2, C.gold, 1.6);
        oval(ctx, -18, 9, 2.8, undefined, C.gold, 1.7);
      },
      face: (ctx) => {
        for (const [x, r] of [
          [3, 7.4],
          [15, 6],
        ])
          ink(ctx, `M${x - r}-3C${x - r}-7 ${x + r}-7 ${x + r}-3C${x + r} 8 ${x - r} 8 ${x - r}-3Z`, 'rgba(255,255,255,0.22)', 2.2, C.gold);
        line(ctx, 'M-14-2L-4-2', 2.4, C.gold);
      },
      farHand: (ctx, p) => {
        const ring = p.act === 'act' ? Math.sin(p.t * 24) * 0.55 * p.swing : Math.sin(p.t * 3) * 0.05;
        ctx.rotate(ring + (p.act === 'act' ? 0 : 0.12));
        const up = p.act === 'act' ? 1 : -1;
        ctx.scale(1, up);
        // the bell: up when it rings, else it hangs
        limb(ctx, [0, 8, 0, -10], 6.5, C.wood2, 2.4);
        oval(ctx, 0, 10, 4.5, undefined, C.wood2, 2.2);
        at(ctx, 0, -10, 0, 1, (g) => {
          g.scale(1, -1);
          oval(g, Math.sin(p.t * 24 + 1) * 5 * (p.act === 'act' ? 1 : 0), 26, 5, undefined, '#8a6a2a', 2.2);
          cel(g, 'M-6-2C2-6 8-2 8 3C9 12 13 17 18 22C10 27-10 27-18 22C-13 17-9 12-8 3C-8 0-8-1-6-2Z', C.gold, 5, 2.8);
          line(g, 'M-13 17C-5 20 5 20 13 17', 2, dk(C.gold, 0.35));
        });
      },
      last: (ctx, p) => {
        if (p.act !== 'act' || p.swing < 0.2) return;
        const [x, y] = p.far;
        ctx.lineCap = 'round';
        for (const [col, w] of [
          [INK, 6.5],
          ['#ffe45c', 3.4],
        ])
          for (const d of [0, 1])
            for (let i = 0; i < 2; i++) {
              ctx.strokeStyle = col;
              ctx.lineWidth = w;
              ctx.beginPath();
              ctx.arc(x + 4, y - 26, 30 + i * 10, -0.35 + (d - 1) * 0.65, 0.4 + (d - 1) * 0.65);
              ctx.stroke();
            }
      },
      act: [
        [-20, -10],
        [40, -38],
      ],
    });
})();
