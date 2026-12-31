'use strict';

// Starglass — the Cinderwrights: the Kiln Newt, the Bellowsman and the Stoker, the Slag Ox and the Crucible Ox (session 7a; the Cinder Newt is in
// art/units/hired.js). Our own design: clay, soot and brass round something that still glows. Drawn with the brush of art/units.js.
(() => {
  const { sin, PI, max, abs } = Math, path = (d) => new Path2D(d), HOT = '#ffb35c', WHITE = '#ffe6a6', EMBER = '#f07a3c', CLAY = '#a35a4a', SOOT = '#4a3440', BRASS = '#c99a54';
  const flame = (b, x, y, k, T, col = '#ff9a4c') => b.at(x, y, sin(T * 5 + x) * 0.05, () => { b.glow(0, -14, 40, col, 0.55); b.part('M-12,2 C-18,-14 -4,-20 -6,-40 C8,-30 16,-14 11,2 C6,8 -8,8 -12,2 Z', EMBER, { edge: 3, line: 1.4 }); b.flat('M-5,1 C-8,-9 0,-12 0,-24 C7,-16 8,-6 5,1 C2,5 -3,5 -5,1 Z', WHITE); }, k, k * (1 + 0.1 * sin(T * 9 + x)));

  // ── the Kiln Newt: grown so hot that it needs chimneys ──
  UNIT_ART.kilnNewt = { h: 142, w: 164, fall: 'sleep', draw(b, a) {
    const w = sin(a.T * 2.2) * 4, x = a.s * 14, run = a.m;
    const foot = (X, p, far) => { const q = a.ph + p, fx = X + run * sin(q) * 10, fy = -run * max(0, sin(q + 1.4)) * 7, c = far ? '#6e3a3c' : CLAY; b.limb(X, -22, fx, fy - 5, 15, c, 11); for (const k of [-5, 1, 7]) b.ball(fx + k, fy - 2.6, 3.4, c, { line: 1.2 }); };
    foot(-26, 0.4, true); foot(28, PI + 0.4, true);
    const tail = path('M-24,-28 C-60,-16 -82,-38 -68,-62 C-60,-76 -72,-88 ' + (-62 + w) + ',-98'); b.line(tail, '#3c2030', 21); b.line(tail, '#8c4a42', 17); b.line(tail, HOT, 2, 0.6);
    flame(b, -62 + w, -98, 1.12, a.T); flame(b, -76 + w * 0.6, -84, 0.6, a.T + 2);
    // chimneys of its own along the back: each puffs in its turn
    [[-26, -50, 15], [-8, -56, 21], [12, -54, 17]].forEach(([X, Y, h], i) => { const q = (a.T * 0.45 + i / 3) % 1; b.fade((1 - q) * 0.5, () => b.ball(X - 2 - q * 9, Y - h - 6 - q * 24, 4 + q * 7, '#b9aec6', { line: 0 })); b.part(path('M' + (X - 6) + ',' + (Y + 12) + ' L' + (X - 5) + ',' + (Y - h) + ' L' + (X + 5) + ',' + (Y - h) + ' L' + (X + 6) + ',' + (Y + 12) + ' Z'), '#7a4a4c', { edge: 3 }); b.part(path('M' + (X - 7) + ',' + (Y - h + 4) + ' L' + (X - 7) + ',' + (Y - h - 2) + ' L' + (X + 7) + ',' + (Y - h - 2) + ' L' + (X + 7) + ',' + (Y - h + 4) + ' Z'), SOOT, { edge: 1.6 }); b.ball(X, Y - h - 2, 4, HOT, { ry: 1.8, line: 0 }); });
    b.part('M-48,-28 C-40,-56 -6,-60 24,-52 C42,-48 52,-34 44,-22 C24,-9 -26,-8 -48,-28 Z', '#8c4a42', { edge: 7, top: 0.12 });
    b.glow(-4, -30, 34, HOT, 0.32); b.line('M-34,-36 L-22,-26 L-11,-38 L1,-24 L14,-38 L27,-28', HOT, 4); b.line('M-34,-36 L-22,-26 L-11,-38 L1,-24 L14,-38 L27,-28', WHITE, 1.5); b.line('M-30,-20 C-14,-13 12,-13 30,-19', HOT, 2, 0.7);
    b.at(40 + x, -40, a.s * 0.2 + a.b * 0.02, () => {
      for (const [r, l] of [[-0.8, 20], [-1.25, 25], [-1.7, 22], [-2.1, 16]]) b.at(-8, -7, r, () => { b.limb(0, 0, l, 0, 6, EMBER, 4); b.ball(l, 0, 4.4, WHITE, { line: 1 }); });
      b.part('M-13,-13 C2,-27 31,-22 42,-5 C46,7 33,14 13,14 C-4,14 -15,5 -13,-13 Z', CLAY, { edge: 5, top: 0.15 }); b.line('M16,7 C28,9 38,5 42,0', '#4a2430', 2.6); if (a.s > 0.2) { b.glow(44, 2, 26, HOT, 0.7); }
      b.ball(13, -14, 7.4, '#fff0cf', { edge: 2 }); b.ball(15, -14, 3.4, '#3a1c2c', { line: 0 }); b.ball(16, -15.4, 1.2, '#ffffff', { line: 0 }); b.line('M4,-23 C10,-27 18,-26 22,-21', '#6e3a3c', 3.4);
    });
    foot(-36, PI, false); foot(34, 0, false);
  } };

  // ── the Bellowsman: from the hips to the chin he is one large bellows ──
  function blower(b, a, stoker) {
    const LEATHER = stoker ? '#7c4a58' : '#8f5a50', COAT = stoker ? '#4c4668' : '#5f5a7c', run = a.m, puff = a.b * 0.05 - a.q * 0.3 + a.s * 0.1, bob = run * abs(sin(a.ph)) * 3;
    const leg = (x, p, far) => { const q = a.ph + p, X = x + run * sin(q) * 12, Y = -run * max(0, sin(q + 1.4)) * 8, c = far ? b.tone(COAT, -0.25) : COAT; b.limb(x, -34, X, Y - 9, 16, c, 13); b.part(path('M' + (X - 9) + ',' + (Y - 12) + ' L' + (X + 5) + ',' + (Y - 12) + ' C' + (X + 17) + ',' + (Y - 9) + ' ' + (X + 18) + ',' + Y + ' ' + (X + 14) + ',' + Y + ' L' + (X - 9) + ',' + Y + ' Z'), SOOT, { edge: 3 }); };
    leg(-9, 0.4, true);
    b.at(0, -30 - bob, a.s * 0.12 - a.q * 0.06, () => {
      if (stoker) {      // the basket of coals on his back
        b.glow(-38, -58, 44, HOT, 0.5); b.part('M-56,-66 L-50,-22 L-24,-22 L-20,-66 Z', '#5a4a5e', { edge: 4 }); for (const y of [-54, -42, -31]) b.line(path('M-54,' + y + ' L-22,' + y), BRASS, 2); for (const [x, y, r] of [[-48, -68, 7], [-37, -73, 8], [-27, -68, 6.4]]) b.ball(x, y, r, '#5a2c34', { edge: 2 }); for (const [x, y] of [[-46, -69], [-36, -75], [-29, -70]]) b.ball(x, y, 2.8, WHITE, { line: 0 }); flame(b, -38, -76, 0.6, a.T, '#ffa65c');
      }
      // the bellows: two boards and the folds between them, wider with every breath
      const W = 31 * (1 + puff), H = 66;
      b.part(path('M' + (-W * 0.86) + ',0 C' + (-W * 1.18) + ',' + (-H * 0.3) + ' ' + (-W * 1.18) + ',' + (-H * 0.7) + ' ' + (-W * 0.8) + ',' + -H + ' L' + (W * 0.8) + ',' + -H + ' C' + (W * 1.2) + ',' + (-H * 0.7) + ' ' + (W * 1.2) + ',' + (-H * 0.3) + ' ' + (W * 0.86) + ',0 Z'), LEATHER, { edge: 7, top: 0.14 });
      for (let i = 1; i < 6; i++) { const y = -H * i / 6, k = 1 + 0.13 * sin(PI * i / 6); b.line(path('M' + (-W * 0.92 * k) + ',' + y + ' C' + (-W * 0.3) + ',' + (y + 5) + ' ' + (W * 0.3) + ',' + (y + 5) + ' ' + (W * 0.92 * k) + ',' + y), b.tone(LEATHER, -0.4), 3); b.line(path('M' + (-W * 0.8 * k) + ',' + (y - 3) + ' C' + (-W * 0.3) + ',' + (y + 2) + ' 0,' + (y + 2) + ' ' + (W * 0.2) + ',' + (y + 1)), b.tone(LEATHER, 0.3), 1.6, 0.7); }
      for (const [y, h] of [[4, 9], [-H - 5, 9]]) { b.part(path('M' + (-W * 0.96) + ',' + y + ' L' + (-W * 0.9) + ',' + (y - h) + ' L' + (W * 0.9) + ',' + (y - h) + ' L' + (W * 0.96) + ',' + y + ' Z'), '#b07a54', { edge: 3 }); for (const k of [-0.7, -0.25, 0.25, 0.7]) b.ball(W * k, y - h / 2, 1.8, BRASS, { line: 1 }); }
      // the head: goggles, a scarf that was red once, and hair like a brush
      b.at(4, -H - 12, a.b * 0.03 - a.q * 0.1 + a.s * 0.14, () => {
        b.part('M-19,2 C-22,-8 18,-10 21,0 C18,9 -16,10 -19,2 Z', stoker ? '#c8584a' : '#b86a4c', { edge: 3 }); b.part(path('M-15,2 C-26,8 -30,16 ' + (-34 + a.b * 2) + ',14 C-30,22 -20,18 -11,8 Z'), stoker ? '#c8584a' : '#b86a4c', { edge: 2 });
        b.part('M-13,-3 C-17,-22 -6,-32 4,-31 C15,-31 21,-20 18,-5 C10,1 -5,1 -13,-3 Z', '#dba58c', { edge: 4 });
        b.part('M-14,-15 C-18,-31 -4,-41 8,-37 C15,-39 22,-31 19,-25 C8,-28 -2,-26 -14,-15 Z', stoker ? '#e0673c' : SOOT, { edge: 3 }); if (stoker) flame(b, -2, -36, 0.4, a.T + 1);
        b.line('M-14,-17 L18,-18', SOOT, 3); for (const x of [2, 14]) { b.ball(x, -17, 6.6, BRASS, { edge: 2 }); b.ball(x, -17, 4.2, a.q > 0.3 ? WHITE : '#7fc0cc', { line: 0 }); } b.line('M5,-6 C9,-4 13,-5 15,-7', '#7a3f3c', 2);
      });
      // the pipe, and what comes out of it
      b.at(W * 0.7, -30, -0.1 + a.q * 0.1 - a.s * 0.5, () => {
        b.part('M-10,-9 L18,-7 L34,-12 L34,12 L18,7 L-10,9 Z', BRASS, { edge: 4, top: 0.25 }); for (const x of [2, 18]) b.line(path('M' + x + ',-8 L' + x + ',8'), '#7c5a34', 2.4); b.ball(34, 0, 6, '#3a1c2c', { ry: 11, line: 1.6 });
        const k = max(0, a.q - 0.25) / 0.75; b.glow(36, 0, 18 + k * 30, HOT, 0.4 + k * 0.5); if (k > 0) b.fade(k, () => { b.part('M34,-9 C56,-18 74,-14 92,-4 C98,0 94,6 86,6 C70,14 52,16 34,9 Z', EMBER, { edge: 3, line: 0 }); b.flat('M36,-5 C52,-9 66,-6 78,0 C66,7 52,8 36,5 Z', WHITE); });
        if (stoker) { b.part('M-6,-14 L12,-17 L26,-23 L28,-13 L12,-9 L-6,-7 Z', b.tone(BRASS, -0.12), { edge: 3 }); b.ball(28, -18, 3.4, '#3a1c2c', { ry: 5.6, line: 1.2 }); }
      });
      b.joint(-W * 0.4, -H + 6, W * 0.9, -24, -0.24, 13, COAT); b.ball(W * 0.94, -23, 7.4, '#dba58c', { edge: 2 }); b.ball(W * 1.1, -36, 6.6, '#dba58c', { edge: 2 });
    });
    leg(11, PI, false);
  }
  UNIT_ART.bellowsman = { h: 158, w: 124, fall: 'sleep', draw(b, a) { blower(b, a, false); } };
  UNIT_ART.stoker = { h: 170, w: 138, fall: 'sleep', draw(b, a) { blower(b, a, true); } };

  // ── the Slag Ox: what was poured away behind the forge got up one evening and wanted hay ──
  function ox(b, a, crucible) {
    const ROCK = crucible ? '#5a4a66' : '#5c5470', DARK = '#3a3450', PALE = '#8a80a2', run = a.m, bob = a.b * 1.4 + run * abs(sin(a.ph * 0.6)) * 4, lit = 0.65 + 0.35 * sin(a.T * 1.9);
    const seam = (d, w = 3.4) => { b.line(d, '#b8442c', w + 2.4, 0.8); b.line(d, HOT, w); b.line(d, WHITE, w * 0.4, lit); };
    const plate = (d, col, o = {}) => b.part(d, col, { edge: o.edge || 5, top: 0.16, line: 2, ...o });
    const leg = (x, p, far) => { const q = a.ph * 0.6 + p, X = x + run * sin(q) * 17 + a.s * 6, Y = -run * max(0, sin(q + 1.4)) * 11, c = far ? DARK : ROCK; b.limb(x, -56 - bob, X, Y - 14, 32, c, 25); b.line(path('M' + (X - 11) + ',' + (Y - 28) + ' L' + (X + 2) + ',' + (Y - 24) + ' L' + (X + 12) + ',' + (Y - 30)), HOT, 2.4, far ? 0.4 : 0.9); plate(path('M' + (X - 16) + ',' + (Y - 15) + ' L' + (X + 14) + ',' + (Y - 15) + ' L' + (X + 19) + ',' + Y + ' L' + (X - 17) + ',' + Y + ' Z'), far ? '#2c2740' : DARK, { edge: 3 }); };
    leg(-42, 0.5, true); leg(44, PI + 0.5, true);
    b.at(-78, -100 - bob, sin(a.T * 1.6) * 0.16 - a.s * 0.3, () => { b.line('M0,0 C-20,8 -26,28 -20,48', DARK, 8); b.line('M0,0 C-20,8 -26,28 -20,48', ROCK, 5); flame(b, -20, 60, 0.55, a.T); });
    b.at(0, -bob, a.s * 0.05, () => {
      b.glow(-6, -88, 96, '#ff9a4c', 0.3);
      plate('M-84,-66 C-92,-112 -56,-140 -8,-140 C36,-142 74,-128 78,-92 C80,-58 52,-40 0,-40 C-48,-40 -78,-44 -84,-66 Z', '#4a3046', { edge: 9 });
      // the plates: they lie loose on what is still liquid under them
      plate('M-82,-74 L-84,-104 L-62,-128 L-40,-120 L-44,-84 L-60,-68 Z', ROCK); plate('M-36,-122 L-6,-142 L22,-138 L24,-100 L-6,-92 L-38,-96 Z', PALE, { edge: 6 }); plate('M28,-136 L60,-126 L76,-104 L66,-82 L32,-90 L28,-102 Z', ROCK);
      plate('M-54,-64 L-40,-88 L-8,-86 L-2,-54 L-30,-44 L-52,-48 Z', DARK); plate('M4,-86 L28,-92 L60,-78 L58,-54 L30,-42 L4,-50 Z', ROCK); seam('M-60,-68 L-42,-84 L-38,-96 L-36,-120', 2.6); seam('M-6,-90 L0,-56', 2.6); seam('M26,-134 L27,-96 L62,-82', 2.6);
      for (const [x, y] of [[-66, -108], [-14, -124], [46, -116], [24, -66]]) b.line(path('M' + (x - 7) + ',' + (y + 4) + ' L' + x + ',' + (y - 3) + ' L' + (x + 9) + ',' + (y + 1)), '#c4bcd8', 1.8, 0.6);
      if (crucible) {      // the pot it carries, and never spills
        b.glow(-8, -164, 60, HOT, 0.7); plate('M-50,-162 C-48,-138 -34,-130 -8,-130 C18,-130 32,-138 34,-162 Z', '#8a5a4c', { edge: 6 }); b.ball(-8, -163, 43, '#6e4640', { ry: 10, edge: 3 }); b.ball(-8, -164, 36, HOT, { ry: 7, line: 0 }); b.flat(path('M-34,-164 C-20,' + (-170 + a.b * 1.6) + ' 6,' + (-170 - a.b * 1.6) + ' 18,-165 C4,-160 -18,-160 -34,-164 Z'), WHITE); for (const x of [-38, 22]) b.ball(x, -148, 3.4, BRASS, { line: 1 });
        for (let i = 0; i < 4; i++) { const q = (a.T * 0.5 + i / 4) % 1; b.fade(1 - q, () => b.ball(-26 + i * 12 + sin(i * 3 + a.T) * 3, -170 - q * 30, 2.4, WHITE, { line: 0 })); }
      } else for (let i = 0; i < 3; i++) { const q = (a.T * 0.3 + i / 3) % 1; b.fade((1 - q) * 0.4, () => b.ball(-40 + i * 32 - q * 10, -142 - q * 30, 5 + q * 9, '#b9aec6', { line: 0 })); }
      // the head, low, with a ring of horn round it like the handle of a kettle
      b.at(74 + a.s * 12, -84, a.b * 0.03 + a.s * 0.42 - run * 0.05, () => {
        const horn = crucible ? '#e8c07c' : '#d8c8b8'; b.line('M-8,-26 C-34,-52 -20,-82 12,-78 C40,-74 48,-48 30,-28', '#4a3a48', 13); b.line('M-8,-26 C-34,-52 -20,-82 12,-78 C40,-74 48,-48 30,-28', horn, 9); b.line('M-14,-42 C-20,-60 -8,-74 10,-73', '#fff4dc', 2.4, 0.7);
        plate('M-24,-28 L4,-38 L34,-28 L48,2 L40,24 L18,30 L-8,18 L-24,0 Z', ROCK, { edge: 7 }); plate('M-14,-30 L4,-40 L26,-30 L20,-14 L-4,-14 Z', PALE, { edge: 4 }); plate('M20,6 L46,2 L40,24 L18,30 L10,18 Z', DARK, { edge: 4 }); seam('M-18,-8 L-2,-12 L18,-10 L24,4', 2.2);
        b.ball(14, -4, 5.4, '#2a1c30', { line: 0 }); b.ball(15, -5, 2.8, WHITE, { line: 0 }); b.glow(15, -5, 14, HOT, 0.6); b.ball(39, 14, 3, '#2a1c30', { line: 0 }); b.fade(0.5 + 0.5 * a.b, () => b.ball(50 + a.b * 4, 16, 6, '#d8d0e4', { line: 0 }));
        b.part('M-22,-22 C-38,-26 -44,-14 -40,-8 C-32,-6 -26,-10 -20,-14 Z', DARK, { edge: 2 });
      });
    });
    leg(-54, PI, false); leg(34, 0, false);
  }
  UNIT_ART.slagOx = { h: 184, w: 204, fall: 'stop', draw(b, a) { ox(b, a, false); } };
  UNIT_ART.crucibleOx = { h: 204, w: 206, fall: 'stop', draw(b, a) { ox(b, a, true); } };
})();
